'use strict';
const {STUCK,LEG}=require('./stuck-tickets');
// Every filter of the tickets page, turned into SQL. The page shows a part of the tickets at a
// time, so filtering and totals are computed here over all of them, never in the browser.
const fail=message=>{throw Object.assign(Error(message),{status:400});};
// Search ignores case and the Albanian ë and ç, on both sides.
const fold=column=>`lower(replace(replace(replace(replace(COALESCE(${column},''),'ë','e'),'Ë','e'),'ç','c'),'Ç','c'))`;
const pattern=value=>'%'+value.toLowerCase().replace(/ë/g,'e').replace(/ç/g,'c').replace(/[\\%_]/g,c=>'\\'+c)+'%';
const like=column=>`${fold(column)} LIKE ? ESCAPE '\\'`;
const leg=condition=>`EXISTS(SELECT 1 FROM bet_selections s WHERE s.bet_id=b.id AND ${condition})`;
const LEGS='(SELECT COUNT(*) FROM bet_selections s WHERE s.bet_id=b.id)';
const STATUSES=['pending','accepted','won','lost','cancelled','rejected','void'];
const KINDS={prematch:`${LEGS}>0 AND NOT ${leg("s.acceptance_type<>'prematch'")}`,live:`${LEGS}>0 AND NOT ${leg("s.acceptance_type<>'live'")}`,mixed:`${leg("s.acceptance_type='live'")} AND ${leg("s.acceptance_type='prematch'")}`};
const FORMS={single:`b.system_size IS NULL AND ${LEGS}=1`,multi:`b.system_size IS NULL AND ${LEGS}>1`,system:'b.system_size IS NOT NULL'};
const DECISIONS={auto:'b.accepted_at IS NOT NULL AND b.accepted_by IS NULL',operator:'b.accepted_by IS NOT NULL',autorefused:"b.status='rejected' AND b.rejection IS NOT NULL",offer:'EXISTS(SELECT 1 FROM bet_offers o WHERE o.bet_id=b.id)'};
const SORTS={new:'b.id DESC',old:'b.id ASC',stake:'b.stake DESC,b.id DESC',win:'b.potential_win DESC,b.id DESC',odds:'b.total_odds DESC,b.id DESC'};
const RANGES={stake:'b.stake',odds:'b.total_odds',win:'b.potential_win',legs:LEGS};

// branches: {sql,params} limiting which accounts a branch search may look at.
function ticketFilter(query,branches){
 const where=[],params=[],text=key=>{const v=query[key];return typeof v==='string'?v.trim().slice(0,120):'';};
 const add=(sql,...values)=>{where.push('('+sql+')');params.push(...values);};
 const choice=(key,options)=>{const v=text(key);if(!v)return;if(!Object.hasOwn(options,v))fail('Filtër i pavlefshëm: '+key+'.');add(options[v]);};
 const status=text('status');if(status==='stuck')add(STUCK);else if(status)add('b.status=?',STATUSES.includes(status)?status:'');
 const q=text('q');if(q)add([like('b.ticket_code'),like('u.username'),'CAST(b.id AS TEXT)=?'].join(' OR '),pattern(q),pattern(q),q.replace(/^t-/i,''));
 const branch=text('branch');if(branch)add(`EXISTS(SELECT 1 FROM users a WHERE a.id IN (b.agent_id,b.manager_id,b.supermanager_id,b.senior_id,b.administrator_id,b.partner_id) AND ${like('a.username')} AND ${branches.sql})`,pattern(branch),...branches.params);
 choice('kind',KINDS);choice('form',FORMS);choice('decision',DECISIONS);
 const sport=text('sport');if(sport)add(leg("COALESCE(NULLIF(s.sport_id,''),'1')=?"),sport);
 const match=text('match');if(match)add(leg([like('s.home_team'),like('s.away_team'),like("s.home_team||' - '||s.away_team"),like('s.league')].join(' OR ').replace(/^(.*)$/s,'($1)')),...Array(4).fill(pattern(match.replace(/\s*[–-]\s*/,' - '))));
 const market=text('market');if(market)add(leg(`(${like('s.market')} OR ${like('s.selection')})`),pattern(market),pattern(market));
 for(const [name,column] of Object.entries(RANGES))for(const [end,op] of [['Min','>='],['Max','<=']]){
  const raw=text(name+end);if(!raw)continue;const n=Number(raw.replace(',','.'));if(!Number.isFinite(n))fail('Numër i pavlefshëm: '+raw+'.');add(`${column}${op}?`,n);
 }
 const by=text('dateBy')==='settled'?'b.settled_at':'b.created_at';
 for(const [key,op] of [['from','>='],['to','<=']]){const raw=text(key);if(!raw)continue;const d=new Date(raw);if(!Number.isFinite(d.getTime()))fail('Datë e pavlefshme.');add(`datetime(${by})${op}datetime(?)`,d.toISOString());}
 const whole=(key,standard,max)=>{const n=Number(text(key)||standard);return Number.isInteger(n)&&n>=0?Math.min(n,max):standard;};
 return {sql:where.join(' AND ')||'1=1',params,order:SORTS[text('sort')]||SORTS.new,limit:whole('limit',500,500)||500,offset:whole('offset',0,1e9)};
}

function mount(app,{all,get,guard,scope}){
 const branches=user=>['center','operator'].includes(user.role)?{sql:'1=1',params:[]}:scope(user,'a.id');
 app.get('/api/admin/bets',...guard('bets.view',(req,res)=>{
  const s=scope(req.user,'b.user_id'),f=ticketFilter(req.query,branches(req.user)),params=[...s.params,...f.params],from=`FROM bets b JOIN users u ON u.id=b.user_id WHERE ${s.sql} AND ${f.sql}`;
  const bets=all(`SELECT b.*,u.username ${from} ORDER BY ${f.order} LIMIT ? OFFSET ?`,[...params,f.limit,f.offset]),legs=new Map(bets.map(b=>[Number(b.id),[]]));
  if(bets.length)for(const row of all(`SELECT *,game_id AS gameId,home_team AS home,away_team AS away FROM bet_selections WHERE bet_id IN (${bets.map(()=>'?').join(',')}) ORDER BY id`,bets.map(b=>b.id)))legs.get(Number(row.bet_id)).push(row);
  // Which selections hold a ticket back, and why.
  if(req.query.status==='stuck'&&bets.length)for(const x of all(`SELECT s.bet_id,x.* FROM stuck_selections x JOIN bet_selections s ON s.id=x.selection_id WHERE ${LEG} AND s.bet_id IN (${bets.map(()=>'?').join(',')})`,bets.map(b=>b.id))){const l=legs.get(Number(x.bet_id)).find(s=>Number(s.id)===Number(x.selection_id));if(l)l.stuck={reason:x.reason,score:x.score,since:x.exact?x.ended_at:null,whole:!!x.whole};}
  const sums=get(`SELECT COUNT(*) total,COALESCE(SUM(b.stake),0) stake,COALESCE(SUM(b.potential_win),0) win,COALESCE(SUM(b.payout),0) payout ${from}`,params);
  res.json({bets:bets.map(b=>({...b,selections:legs.get(Number(b.id))})),...sums});
 }));
 app.get('/api/admin/bets/stuck',...guard('bets.view',(req,res)=>{const s=scope(req.user,'b.user_id');res.json({count:Number(get(`SELECT COUNT(*) n FROM bets b WHERE ${s.sql} AND ${STUCK}`,s.params).n)});}));
 // Suggestions for the text filters and the sports that really have tickets.
 app.get('/api/admin/bets/options',...guard('bets.view',(req,res)=>{
  const s=scope(req.user,'b.user_id'),a=branches(req.user),column=(name,limit)=>all(`SELECT s.${name} v FROM bet_selections s JOIN bets b ON b.id=s.bet_id WHERE ${s.sql} AND s.${name}<>'' GROUP BY 1 ORDER BY COUNT(*) DESC LIMIT ${limit}`,s.params).map(r=>r.v);
  const ids=new Set(all(`SELECT DISTINCT b.agent_id a,b.manager_id b,b.supermanager_id c,b.senior_id d,b.administrator_id e,b.partner_id f FROM bets b WHERE ${s.sql}`,s.params).flatMap(r=>Object.values(r)).filter(v=>v!=null).map(Number));
  res.json({branches:all(`SELECT a.id,a.username,a.role FROM users a WHERE ${a.sql} ORDER BY a.username`,a.params).filter(u=>ids.has(Number(u.id))).map(({username,role})=>({username,role})),leagues:column('league',300),markets:column('market',300),sports:[...new Set(all(`SELECT DISTINCT COALESCE(NULLIF(s.sport_id,''),'1') v FROM bet_selections s JOIN bets b ON b.id=s.bet_id WHERE ${s.sql}`,s.params).map(r=>String(r.v)))].sort((x,y)=>x-y)});
 }));
}
module.exports={ticketFilter,mount};
