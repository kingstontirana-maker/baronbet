'use strict';
// The final score of a match the provider never sent, typed once by a person. The settlement engine
// then settles every ticket of that match by the usual rules; corners, cards and scorers stay open,
// because a score does not prove them.
const {LEG}=require('./stuck-tickets');
const PREFIX='manual-';
const row=(type_id,minute,game_status)=>({type:type_id==='6'?'End of the match':'End of the first half',type_id,team:'0',value:'0',game_status,minute});
const whole=v=>{const n=typeof v==='string'&&v.trim()!==''?Number(v):v;return Number.isInteger(n)&&n>=0&&n<=30?n:null;};
module.exports=function({all,get,run,tx,now}){
 run('CREATE TABLE IF NOT EXISTS match_results(game_id TEXT PRIMARY KEY,home INTEGER NOT NULL,away INTEGER NOT NULL,half_home INTEGER,half_away INTEGER,entered_by INTEGER,entered_at TEXT NOT NULL)');
 // The typed score, written the way the provider writes the end of a match.
 function timeline(key){
  if(!String(key).startsWith(PREFIX))return undefined;
  const r=get('SELECT * FROM match_results WHERE game_id=?',[String(key).slice(PREFIX.length)]);if(!r)return null;
  return [...(r.half_home==null?[]:[row('5',r.half_home+'-'+r.half_away,'2')]),row('6',r.home+'-'+r.away,'255')];
 }
 // Finished football matches without a score that hold tickets back.
 const waiting=(where='1=1',params=[])=>all(`SELECT s.game_id gameId,MIN(s.home_team) home,MIN(s.away_team) away,MIN(s.league) league,MIN(b.created_at) placed,MAX(s.placed_info) info,MAX(s.event_time) time,COUNT(DISTINCT b.id) tickets FROM stuck_selections x JOIN bet_selections s ON s.id=x.selection_id JOIN bets b ON b.id=s.bet_id
  WHERE b.status='accepted' AND x.whole=0 AND x.score IS NULL AND COALESCE(s.manual_result,'')<>'pending' AND COALESCE(NULLIF(s.sport_id,''),'1')='1' AND ${LEG} AND ${where} GROUP BY s.game_id ORDER BY MIN(b.created_at) DESC`,params).map(({info,...m})=>{let start=null;try{start=JSON.parse(info||'null')?.start||null;}catch(_){}return {...m,tickets:Number(m.tickets),start};});
 function save(actor,body){
  const fail=(m,status=400)=>{throw Object.assign(Error(m),{status});},id=String(body?.gameId??'');
  const home=whole(body?.home),away=whole(body?.away),given=[body?.halfHome,body?.halfAway].filter(v=>v!=null&&v!=='').length,hh=whole(body?.halfHome),ha=whole(body?.halfAway);
  if(home===null||away===null)fail('Shkruaj rezultatin final me numra.');
  if(given&&(hh===null||ha===null))fail('Shkruaj të dy numrat e pushimit, ose lëri bosh të dy.');
  if(given&&(hh>home||ha>away))fail('Rezultati i pushimit nuk mund të jetë më i madh se ai final.');
  return tx(()=>{
   const m=waiting('s.game_id=?',[id])[0];if(!m)fail('Kjo ndeshje nuk pret më rezultat. Rifresko faqen.',409);
   run('INSERT OR REPLACE INTO match_results(game_id,home,away,half_home,half_away,entered_by,entered_at) VALUES(?,?,?,?,?,?,?)',[id,home,away,given?hh:null,given?ha:null,actor.id,now()]);
   run("INSERT INTO event_identities(game_id,api_id,sport_id) VALUES(?,?,'1') ON CONFLICT(game_id) DO UPDATE SET api_id=excluded.api_id",[id,PREFIX+id]);
   run('INSERT INTO audit_log(actor_id,action,target_type,target_id,details) VALUES(?,?,?,?,?)',[actor.id,'match_result_entered','match',Number(id)||null,JSON.stringify({match:m.home+' - '+m.away,score:home+'-'+away,half:given?hh+'-'+ha:null,tickets:m.tickets})]);
   return {ok:true,tickets:m.tickets};
  });
 }
 return {timeline,waiting,save};
};
