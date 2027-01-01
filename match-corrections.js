'use strict';
// The provider sent a wrong result: the Center types the right match once, and every ticket on it
// is settled again by the usual rules. First the whole plan is shown, with each player's money;
// it is written only with a reason, and only if nothing changed since it was shown.
const crypto=require('crypto');
const details=require('./match-details'),{PREFIX}=require('./match-results'),{outcomeOf}=require('./selection-status'),{startMs}=require('./stuck-tickets');
const CLOSED=['won','lost','void','half_won','half_lost'],SHOW=30;
const fail=(m,status=400)=>{throw Object.assign(Error(m),{status});};
module.exports=function({all,get,run,tx,now,money,evaluate,timeline,offer=async()=>null}){
 const real=v=>{const s=String(v||'');return s&&!s.startsWith(PREFIX)?s:null;};
 const marks=list=>list.map(()=>'?').join();
 // A match has one number before kick-off and another while live; its tickets may be on both.
 function numbers(gameId){
  const ids=new Set([String(gameId)]),apis=new Set();
  for(let size=-1;size!==ids.size+apis.size;){
   size=ids.size+apis.size;const i=[...ids];
   for(const r of all(`SELECT api_id a FROM event_identities WHERE game_id IN (${marks(i)}) UNION SELECT game_api_id FROM bet_selections WHERE game_id IN (${marks(i)}) UNION SELECT api_id FROM match_links WHERE game_id IN (${marks(i)}) OR live_id IN (${marks(i)})`,[...i,...i,...i,...i]))if(real(r.a))apis.add(real(r.a));
   const a=[...apis];
   for(const r of all(`SELECT live_id g FROM match_links WHERE game_id IN (${marks(i)}) UNION SELECT game_id FROM match_links WHERE live_id IN (${marks(i)})`+(a.length?` UNION SELECT game_id FROM event_identities WHERE api_id IN (${marks(a)}) UNION SELECT game_id FROM bet_selections WHERE game_api_id IN (${marks(a)})`:''),[...i,...i,...a,...a]))if(r.g)ids.add(String(r.g));
  }
  return {ids:[...ids],apis:[...apis]};
 }
 const LIVE="b.status IN ('accepted','won','lost','void')",FOOTBALL="COALESCE(NULLIF(s.sport_id,''),'1')='1'";
 const legs=ids=>all(`SELECT s.* FROM bet_selections s JOIN bets b ON b.id=s.bet_id WHERE s.game_id IN (${marks(ids)}) AND ${LIVE} AND ${FOOTBALL} ORDER BY s.bet_id,s.id`,ids);
 const typed=ids=>{for(const id of ids){if(get('SELECT 1 x FROM event_identities WHERE game_id=? AND api_id=?',[id,PREFIX+id])){const r=get('SELECT details,home,away,half_home,half_away FROM match_results WHERE game_id=?',[id]);if(r){try{const d=JSON.parse(r.details||'null');if(d)return d;}catch(_){}return {ft:{home:Number(r.home),away:Number(r.away)},ht:r.half_home==null?null:{home:Number(r.half_home),away:Number(r.half_away)},goals:null,corners:null,order:null,cards:null};}}}return null;};
 // What is held to be true about the match now: typed by a person, or sent by the provider.
 async function known(n){
  const mine=typed(n.ids);if(mine)return {source:'typed',data:mine};
  for(const api of n.apis){const d=details.read(await timeline(api));if(d)return {source:'provider',data:d};}
  return {source:null,data:null};
 }
 const startOf=info=>{try{return JSON.parse(info||'null')?.start||null;}catch(_){return null;}};
 const score=d=>d?.ft?d.ft.home+'-'+d.ft.away:null;
 async function search(q=''){
  q=String(q).trim().slice(0,80);const ticket=q.match(/^t-?(\d+)$/i),like='%'+q.replace(/[\\%_]/g,'\\$&')+'%',seen=new Set(),out=[];
  const rows=all(`SELECT s.game_id gameId,MIN(s.home_team) home,MIN(s.away_team) away,MIN(s.league) league,MAX(s.placed_info) info,MIN(b.created_at) placed,MAX(b.created_at) latest FROM bet_selections s JOIN bets b ON b.id=s.bet_id WHERE ${LIVE} AND ${FOOTBALL} AND ${ticket?'b.id=?':"(s.home_team LIKE ? ESCAPE '\\' OR s.away_team LIKE ? ESCAPE '\\' OR s.home_team||' '||s.away_team LIKE ? ESCAPE '\\')"} GROUP BY s.game_id ORDER BY latest DESC LIMIT 200`,ticket?[Number(ticket[1])]:[like,like,'%'+like.slice(1,-1).split(/\s*[–-]\s+|\s+/).join('%')+'%']);
  for(const {info,latest,...m} of rows){
   if(seen.has(m.gameId))continue;const n=numbers(m.gameId);n.ids.forEach(id=>seen.add(id));
   const start=startOf(info);if(startMs(start)>Date.now())continue; // still to be played
   out.push({...m,start,n,tickets:new Set(legs(n.ids).map(s=>s.bet_id)).size});if(out.length===SHOW)break;
  }
  return Promise.all(out.map(async({n,...m})=>{const k=await known(n);return {...m,score:score(k.data),source:k.source};}));
 }
 function match(gameId){
  const n=numbers(gameId),list=legs(n.ids);if(!list.length)fail('Kjo ndeshje nuk ka bileta për t\'u korrigjuar.',404);
  const s=list.find(s=>String(s.game_id)===String(gameId))||list[0];
  return {n,list,head:{gameId:String(gameId),home:s.home_team,away:s.away_team,league:s.league,start:startOf(s.placed_info),tickets:new Set(list.map(x=>x.bet_id)).size}};
 }
 async function open(gameId){
  const {n,list,head}=match(gameId),k=await known(n);let playing=false;
  for(const id of n.ids)if(await offer(id)==='live'){playing=true;break;}
  return {...head,saved:k.data,source:k.source,playing,players:[...new Set(list.filter(s=>/lojtar/i.test(s.market||'')).map(s=>String(s.selection||'').trim()).filter(Boolean))]};
 }
 // What would change, for every bet, ticket and player. Nothing is written.
 function plan(gameId,d,byHand){
  const {n,list,head}=match(gameId),rows=details.timeline(d),changes=new Map(),hand=[],open=[],kept=[];let same=0;
  const told=new Map(),decided=id=>{if(!told.has(id))told.set(id,!!get("SELECT 1 x FROM audit_log WHERE action='ticket_settled' AND target_type='bet' AND target_id=? LIMIT 1",[id]));return told.get(id);};
  for(const s of list){
   const v=evaluate(s,rows),from=s.result_status,item={betId:Number(s.bet_id),selectionId:Number(s.id),market:String(s.market||'').trim(),selection:[s.selection,s.special_value].filter(Boolean).join(' '),from,to:v?.status||null};
   if(!v){(CLOSED.includes(from)?kept:open).push(item);continue;}
   if(v.status===from){same++;continue;}
   if(!byHand&&(s.manual_result||decided(s.bet_id))){hand.push(item);continue;}
   if(!changes.has(item.betId))changes.set(item.betId,[]);changes.get(item.betId).push(item);
  }
  const balance=new Map(),tickets=[];
  for(const [betId,items] of changes){
   const bet=get('SELECT b.*,u.username,u.balance user_balance FROM bets b JOIN users u ON u.id=b.user_id WHERE b.id=?',[betId]),to=new Map(items.map(i=>[i.selectionId,i.to]));
   const next=outcomeOf(bet,all('SELECT id,odd,result_status FROM bet_selections WHERE bet_id=? ORDER BY id',[betId]).map(s=>({odd:s.odd,result_status:to.get(Number(s.id))||s.result_status})),money);
   const paid=Number(bet.payout||0),adjustment=money(next.payout-paid),user=Number(bet.user_id);
   balance.set(user,money((balance.get(user)??Number(bet.user_balance))+adjustment));
   tickets.push({betId,userId:user,username:bet.username,from:{status:bet.status,payout:paid},to:next,adjustment,items});
  }
  const moved=tickets.filter(t=>t.adjustment),sum=f=>money(moved.filter(f).reduce((n,t)=>n+Math.abs(t.adjustment),0));
  const out={...head,score:score(d),half:d.ht?d.ht.home+'-'+d.ht.away:null,tickets:tickets,same,hand,open,kept,give:sum(t=>t.adjustment>0),take:sum(t=>t.adjustment<0),
   negative:[...balance].filter(([,b])=>b<0).map(([id,b])=>({username:tickets.find(t=>t.userId===id).username,balance:b}))};
  out.key=crypto.createHash('sha256').update(JSON.stringify([d,!!byHand,tickets.map(t=>[t.betId,t.from,t.to,t.items.map(i=>[i.selectionId,i.from,i.to])]),hand.length])).digest('hex').slice(0,24);
  return {out,n};
 }
 const preview=body=>plan(body?.gameId,details.build(body),body?.byHand===true).out;
 async function save(actor,body){
  const reason=String(body?.reason||'').trim().slice(0,300);if(reason.length<5)fail('Shkruaj arsyen e korrigjimit.');
  const d=details.build(body),before=score((await known(numbers(body?.gameId))).data);
  return tx(()=>{
   const {out,n}=plan(body.gameId,d,body.byHand===true);
   if(out.key!==body.key)fail('Biletat ndryshuan ndërkohë. Nuk u ndryshua asgjë: shikoji edhe një herë.',409);
   for(const id of new Set(legs(n.ids).map(s=>String(s.game_id)))){
    // The provider's number stays on the tickets, so both halves of the match are still found together.
    if(n.apis[0])run("UPDATE bet_selections SET game_api_id=? WHERE game_id=? AND COALESCE(game_api_id,'')=''",[n.apis[0],id]);
    run('INSERT OR REPLACE INTO match_results(game_id,home,away,half_home,half_away,entered_by,entered_at,details) VALUES(?,?,?,?,?,?,?,?)',[id,d.ft.home,d.ft.away,d.ht?.home??null,d.ht?.away??null,actor.id,now(),JSON.stringify(d)]);
    run("INSERT INTO event_identities(game_id,api_id,sport_id) VALUES(?,?,'1') ON CONFLICT(game_id) DO UPDATE SET api_id=excluded.api_id",[id,PREFIX+id]);
   }
   const log=(action,type,id,x)=>run('INSERT INTO audit_log(actor_id,action,target_type,target_id,details) VALUES(?,?,?,?,?)',[actor.id,action,type,id,JSON.stringify(x)]);
   for(const t of out.tickets){
    for(const i of t.items){run('UPDATE bet_selections SET result_status=?,manual_result=NULL WHERE id=?',[i.to,i.selectionId]);log('selection_corrected','bet_selection',i.selectionId,{betId:t.betId,previous:i.from,status:i.to,score:out.score});}
    if(t.from.status!==t.to.status||t.adjustment)run('UPDATE bets SET status=?,payout=?,settled_at=? WHERE id=?',[t.to.status,t.to.payout,t.to.status==='accepted'?null:now(),t.betId]);
    if(t.adjustment){
     const balance=money(Number(get('SELECT balance FROM users WHERE id=?',[t.userId]).balance)+t.adjustment);run('UPDATE users SET balance=? WHERE id=?',[balance,t.userId]);
     run('INSERT INTO wallet_transactions(user_id,type,amount,balance_after,bet_id,note) VALUES(?,?,?,?,?,?)',[t.userId,t.adjustment>0?'payout':'adjustment',t.adjustment,balance,t.betId,'Match result correction']);
    }
    log('ticket_corrected','bet',t.betId,{previousStatus:t.from.status,previousPayout:t.from.payout,status:t.to.status,payout:t.to.payout,adjustment:t.adjustment});
   }
   log('match_result_corrected','match',Number(body.gameId)||null,{match:out.home+' - '+out.away,from:before,to:out.score,half:out.half,reason,tickets:out.tickets.length,give:out.give,take:out.take,byHand:body.byHand===true});
   return {ok:true,score:out.score,tickets:out.tickets.length,give:out.give,take:out.take};
  });
 }
 return {numbers,search,open,preview,save};
};
