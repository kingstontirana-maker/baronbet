'use strict';
// The last check before money moves. A ticket that waits can still be settled; one settled wrongly
// has already been paid. So a result counts only when the provider's data agrees with itself, has
// stayed the same for a while, and came at a time when the match could really have ended.
const WAIT_MS=5*60000,SHORTEST_MS=95*60000,RECHECK_HOURS=48;
const type=(e,...ids)=>ids.includes(String(e.type_id));
const status=e=>String(e.game_status);
const score=v=>/^\d+-\d+$/.test(String(v??''))?String(v):null;
const counted=goals=>[1,2].map(t=>goals.filter(e=>String(e.team)===String(t)).length).join('-');
// Why the data of a match cannot be trusted, or null. phase: 'half' judges the first half alone.
function doubt(timeline,phase='full'){
 if(!Array.isArray(timeline)||!timeline.length)return 'Furnizuesi nuk ka dërguar ngjarjet e ndeshjes';
 const goals=timeline.filter(e=>type(e,'1')),halves=timeline.filter(e=>type(e,'5')&&status(e)==='2').map(e=>score(e.minute));
 if(halves.some(h=>!h)||new Set(halves).size>1)return 'Furnizuesi ka dërguar dy rezultate pushimi të ndryshme';
 if(halves.length&&counted(goals.filter(e=>status(e)==='1'))!==halves[0])return 'Golat e pjesës së parë nuk përputhen me rezultatin e pushimit';
 if(phase==='half')return halves.length?null:'Mungon rezultati i pushimit';
 const ends=timeline.filter(e=>type(e,'6')).map(e=>score(e.minute));
 if(!ends.length)return 'Furnizuesi nuk ka dërguar rezultatin final';
 if(ends.some(e=>!e)||new Set(ends).size>1)return 'Furnizuesi ka dërguar dy rezultate finale të ndryshme';
 if(!halves.length)return 'Mungon rezultati i pushimit';
 const played=timeline.filter(e=>type(e,'1','2','3','4'));
 if(played.some(e=>!['1','3'].includes(status(e))))return 'Ndeshja pati kohë shtesë: kontrollo rezultatin e 90 minutave';
 if(counted(goals)!==ends[0])return 'Golat nuk përputhen me rezultatin final';
 if(played.length&&Math.max(...played.map(e=>parseInt(e.minute,10)||0))<60)return 'Ngjarjet ndalen para minutës 60: ndeshja mund të jetë ndërprerë';
 return null;
}
// Everything that can decide a bet; the order of the events does not matter.
const mark=(timeline,phase)=>JSON.stringify(timeline.filter(e=>phase==='full'||['1','2'].includes(status(e))).map(e=>[e.type_id,e.team,e.value,e.game_status,e.minute].join('|')).sort());
// The reason the Center wrote when it gave this result against the provider, or ''.
function decided(all,s){
 const last=all("SELECT details FROM audit_log WHERE (action IN ('auto_selection_settled','selection_status_changed') AND target_type='bet_selection' AND target_id=?) OR (action='ticket_settled' AND target_type='bet' AND target_id=?) ORDER BY rowid DESC LIMIT 1",[s.id,s.bet_id])[0];
 try{return String(JSON.parse(last?.details||'null')?.reason||'');}catch(_){return '';}
}
module.exports=function({all,get,run,verdict,report,resolve=()=>{},clock=Date.now}){
 run('CREATE TABLE IF NOT EXISTS result_seen(api_id TEXT NOT NULL,phase TEXT NOT NULL,first_at INTEGER NOT NULL,PRIMARY KEY(api_id,phase))');
 const marks=new Map();let checking=false;
 const early=(id,start)=>{const first=start&&get("SELECT first_at FROM result_seen WHERE api_id=? AND phase='full'",[id])?.first_at;return first&&Number(first)<start+SHORTEST_MS?'Ndeshja mbaroi shumë herët: mund të jetë ndërprerë':null;};
 // What a person typed is that person's word: nothing to compare it with.
 const typed=id=>String(id).startsWith('manual-');
 function why(id,timeline,phase,start){return typed(id)?null:doubt(timeline,phase)||(phase==='full'?early(String(id),start):null);}
 // {ok} when the result may be used now; {reason} when a person has to look; neither while waiting.
 function ready(id,timeline,phase='full',start=null){
  if(typed(id))return {ok:true};id=String(id);
  const wrong=doubt(timeline,phase);if(wrong){marks.delete(id+phase);return {ok:false,reason:wrong};}
  run('INSERT OR IGNORE INTO result_seen(api_id,phase,first_at) VALUES(?,?,?)',[id,phase,clock()]);
  if(phase==='full'){const soon=early(id,start);if(soon)return {ok:false,reason:soon};}
  const now=mark(timeline,phase),known=marks.get(id+phase);
  if(!known||known.mark!==now){marks.delete(id+phase);marks.set(id+phase,{mark:now,at:clock()});if(marks.size>5000)marks.delete(marks.keys().next().value);return {ok:false};}
  return {ok:clock()-known.at>=WAIT_MS};
 }
 // The provider may correct a match after the tickets were paid: compare again for two days.
 async function recheck(){
  if(checking)return 0;checking=true;let wrong=0;
  try{
   for(const s of all(`SELECT s.* FROM bet_selections s JOIN bets b ON b.id=s.bet_id WHERE COALESCE(s.manual_result,'')<>'pending' AND s.result_status IN ('won','lost','void','half_won','half_lost') AND b.status IN ('accepted','won','lost','void') AND (s.id IN (SELECT target_id FROM audit_log WHERE action IN ('auto_selection_settled','selection_status_changed') AND target_type='bet_selection' AND datetime(created_at)>=datetime('now','-${RECHECK_HOURS} hours')) OR b.id IN (SELECT target_id FROM audit_log WHERE action='ticket_settled' AND target_type='bet' AND datetime(created_at)>=datetime('now','-${RECHECK_HOURS} hours')))`)){
    // The Center decided against the provider, in writing: that is the result, not a mistake.
    if(s.manual_result==='void'||decided(all,s))continue;
    let v;try{v=await verdict(s);}catch(_){continue;}
    const key='settled-wrong:'+s.id;
    if(v?.outcome&&v.outcome.status!==s.result_status){wrong++;report(key,'settled_differently','Rezultati i furnizuesit ndryshoi pas zbardhjes',{betId:Number(s.bet_id),selectionId:Number(s.id),gameId:s.game_id,market:s.market,selection:s.selection,given:s.result_status,expected:v.outcome.status,score:v.score});}
    else if(v?.outcome)resolve(key);
   }
  }finally{checking=false;}
  return wrong;
 }
 return {ready,why,recheck};
};
Object.assign(module.exports,{doubt,decided,WAIT_MS,SHORTEST_MS});
