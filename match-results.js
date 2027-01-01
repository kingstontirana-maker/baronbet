'use strict';
// A match the provider never closed, typed once by a person: the score and, when known, goals,
// corners and cards. The settlement engine then settles every ticket it proves by the usual rules;
// what was not typed stays open and can be added later.
const {LEG}=require('./stuck-tickets'),details=require('./match-details');
const PREFIX='manual-',CLOSED=['won','lost','void','half_won','half_lost'];
module.exports=function({all,get,run,tx,now,evaluate=()=>null,needs=()=>[],provable=()=>true}){
 run('CREATE TABLE IF NOT EXISTS match_results(game_id TEXT PRIMARY KEY,home INTEGER NOT NULL,away INTEGER NOT NULL,half_home INTEGER,half_away INTEGER,entered_by INTEGER,entered_at TEXT NOT NULL)');
 if(!all('PRAGMA table_info(match_results)').some(c=>c.name==='details'))run('ALTER TABLE match_results ADD COLUMN details TEXT');
 const known=r=>{try{const d=JSON.parse(r.details||'null');if(d)return d;}catch(_){}return {ft:{home:Number(r.home),away:Number(r.away)},ht:r.half_home==null?null:{home:Number(r.half_home),away:Number(r.half_away)},goals:null,corners:null,order:null,cards:null};};
 const saved=id=>{const r=get('SELECT * FROM match_results WHERE game_id=?',[String(id)]);return r&&known(r);};
 // The typed match, written the way the provider writes one.
 function timeline(key){
  if(!String(key).startsWith(PREFIX))return undefined;
  const d=saved(String(key).slice(PREFIX.length));return d&&details.timeline(d);
 }
 const COLUMNS='s.game_id gameId,MIN(s.home_team) home,MIN(s.away_team) away,MIN(s.league) league,MIN(b.created_at) placed,MAX(s.placed_info) info,MAX(s.event_time) time,COUNT(DISTINCT b.id) tickets';
 const read=rows=>rows.map(({info,...m})=>{let start=null;try{start=JSON.parse(info||'null')?.start||null;}catch(_){}return {...m,tickets:Number(m.tickets),start};});
 // Finished football matches without a score that hold tickets back.
 const waiting=(where='1=1',params=[])=>read(all(`SELECT ${COLUMNS} FROM stuck_selections x JOIN bet_selections s ON s.id=x.selection_id JOIN bets b ON b.id=s.bet_id
  WHERE b.status='accepted' AND x.whole=0 AND x.score IS NULL AND COALESCE(s.manual_result,'')<>'pending' AND COALESCE(NULLIF(s.sport_id,''),'1')='1' AND ${LEG} AND NOT EXISTS (SELECT 1 FROM event_identities e WHERE e.game_id=s.game_id AND e.api_id='${PREFIX}'||s.game_id) AND ${where} GROUP BY s.game_id ORDER BY MIN(b.created_at) DESC`,params));
 const legs=id=>all("SELECT s.* FROM bet_selections s JOIN bets b ON b.id=s.bet_id WHERE s.game_id=? AND b.status='accepted' AND s.result_status='pending' AND COALESCE(s.manual_result,'')<>'pending' ORDER BY s.bet_id,s.id",[id]);
 // Matches with a typed score whose open tickets need something that was not typed.
 const partial=(where='1=1',params=[])=>read(all(`SELECT ${COLUMNS} FROM match_results r JOIN event_identities e ON e.game_id=r.game_id AND e.api_id='${PREFIX}'||r.game_id JOIN bet_selections s ON s.game_id=r.game_id JOIN bets b ON b.id=s.bet_id
  WHERE b.status='accepted' AND s.result_status='pending' AND COALESCE(s.manual_result,'')<>'pending' AND ${where} GROUP BY s.game_id ORDER BY MIN(b.created_at) DESC`,params)).map(m=>{
   const d=saved(m.gameId),gaps=details.missing(d);return {...m,saved:d,missing:[...new Set(legs(m.gameId).flatMap(s=>needs(s)))].filter(n=>gaps.includes(n))};}).filter(m=>m.missing.length);
 // For the page: with what the open bets of each match depend on, and the players they name.
 function list(){
  const seen=new Set();
  return [...waiting(),...partial()].filter(m=>!seen.has(m.gameId)&&seen.add(m.gameId)).map(m=>{
   const count={},players=new Set();for(const s of legs(m.gameId)){for(const n of needs(s))count[n]=(count[n]||0)+1;if(/lojtar/i.test(s.market||''))players.add(String(s.selection||'').trim());}
   return {...m,needs:count,players:[...players].filter(Boolean)};});
 }
 function open(id){
  const m=waiting('s.game_id=?',[id])[0]||partial('s.game_id=?',[id])[0];
  if(!m)throw Object.assign(Error('Kjo ndeshje nuk pret më rezultat. Rifresko faqen.'),{status:409});
  return m;
 }
 // Whether typing (more of) the match would settle this bet, so that nobody has to guess it.
 function awaits(s){
  const id=String(s.game_id);if(!provable(s))return false;
  if(waiting('s.game_id=?',[id]).length)return true;
  const own=needs(s);return partial('s.game_id=?',[id]).some(m=>m.missing.some(n=>own.includes(n)));
 }
 // What the typed data would do to each open bet. Nothing is written.
 function plan(id,d){
  const rows=details.timeline(d),gaps=details.missing(d);
  // Bets paid from this same typed match: more data may add to them, never contradict them. Bets
  // settled some other way are only pointed out, so that an old mistake cannot block the truth.
  const conflicts=[],typed=s=>get("SELECT 1 x FROM audit_log WHERE action='auto_selection_settled' AND target_type='bet_selection' AND target_id=? AND details LIKE ? LIMIT 1",[s.id,'%"apiGameId":"'+PREFIX+id+'"%']);
  for(const s of all("SELECT s.* FROM bet_selections s JOIN bets b ON b.id=s.bet_id WHERE s.game_id=? AND COALESCE(s.manual_result,'')='' AND b.status NOT IN ('rejected','cancelled')",[id]))if(CLOSED.includes(s.result_status)){
   const v=evaluate(s,rows);if(!v||v.status===s.result_status)continue;
   conflicts.push({betId:Number(s.bet_id),market:s.market,selection:s.selection,given:s.result_status,status:v.status});
   if(typed(s))throw Object.assign(Error('Këto të dhëna nuk përputhen me biletën T-'+s.bet_id+' ('+s.market+' · '+s.selection+'), e cila është zbardhur tashmë. Nuk u ndryshua asgjë.'),{status:409});}
  return {conflicts,bets:legs(id).map(s=>{const v=evaluate(s,rows);return {betId:Number(s.bet_id),market:s.market,selection:[s.selection,s.special_value].filter(Boolean).join(' '),status:v?.status||null,missing:v?[]:needs(s).filter(n=>gaps.includes(n))};})};
 }
 function preview(body){const id=String(body?.gameId??''),d=details.build(body);open(id);return {score:d.ft.home+'-'+d.ft.away,half:d.ht?d.ht.home+'-'+d.ht.away:null,...plan(id,d)};}
 function save(actor,body){
  const id=String(body?.gameId??''),d=details.build(body);
  return tx(()=>{
   const m=open(id);plan(id,d);
   run('INSERT OR REPLACE INTO match_results(game_id,home,away,half_home,half_away,entered_by,entered_at,details) VALUES(?,?,?,?,?,?,?,?)',[id,d.ft.home,d.ft.away,d.ht?.home??null,d.ht?.away??null,actor.id,now(),JSON.stringify(d)]);
   run("INSERT INTO event_identities(game_id,api_id,sport_id) VALUES(?,?,'1') ON CONFLICT(game_id) DO UPDATE SET api_id=excluded.api_id",[id,PREFIX+id]);
   run('INSERT INTO audit_log(actor_id,action,target_type,target_id,details) VALUES(?,?,?,?,?)',[actor.id,'match_result_entered','match',Number(id)||null,JSON.stringify({match:m.home+' - '+m.away,score:d.ft.home+'-'+d.ft.away,half:d.ht?d.ht.home+'-'+d.ht.away:null,tickets:m.tickets,goals:d.goals,corners:d.corners,order:d.order,cards:d.cards})]);
   return {ok:true,tickets:m.tickets};
  });
 }
 return {timeline,waiting,awaits,list,preview,save};
};
module.exports.PREFIX=PREFIX;
