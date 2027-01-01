'use strict';
// After a match with tickets ends, its result is held against other sources. Nothing is settled or
// changed from here: when they disagree the Center is told, and a person decides who is right.
const {startMs}=require('./stuck-tickets'),{team,alike}=require('./match-links');
const MINUTE=60000,HOUR=60*MINUTE,ENDS=105*MINUTE,LATE=150*MINUTE,WINDOW=48*HOUR,AGAIN=30*MINUTE,KEEP=30*MINUTE,NEAR=3*HOUR,PER_RUN=60;
// OpenLigaDB: open data kept by volunteers. Only these competitions, by the names our provider uses.
const LEAGUES=[[/^(germany )?bundesliga( i| 1)?$/,'bl1'],[/^(germany )?(bundesliga (ii|2)|2\.? bundesliga)$/,'bl2'],[/^(germany )?3\.? liga$/,'bl3'],[/^(germany )?dfb[ -]pokal$/,'dfb'],[/^(england )?premier league$/,'pl'],[/^(netherlands )?eredivisie$/,'ere'],[/^(uefa )?champions league$/,'ucl'],[/^(uefa )?europa league$/,'uel']];
function leagueCode(name,start){
 const text=String(name||'').toLowerCase().replace(/^.* - /,'').replace(/\s+/g,' ').trim(),code=LEAGUES.find(([r])=>r.test(text))?.[1];if(!code)return null;
 const d=new Date(start),season=d.getUTCMonth()>=6?d.getUTCFullYear():d.getUTCFullYear()-1;
 return (code==='uel'?code+season:code)+'/'+season;
}
function openLiga({request=fetch,clock=Date.now}={}){
 const cache=new Map();
 async function league(code){
  const old=cache.get(code);if(old&&clock()-old.at<KEEP)return old.rows;
  let rows=null;try{const r=await request('https://api.openligadb.de/getmatchdata/'+code,{headers:{'User-Agent':'match-result-check/1.0'},signal:AbortSignal.timeout(15000)});if(r.ok)rows=await r.json();}catch(_){}
  // A source that is down is left alone for a while too.
  rows=Array.isArray(rows)?rows:null;cache.set(code,{at:clock(),rows});return rows;
 }
 return {name:'OpenLigaDB',async find(m){
  const code=leagueCode(m.league,m.start),rows=code&&await league(code);if(!rows)return null;
  const h=team(m.home,m.league),a=team(m.away,m.league);
  // A team plays once at that hour, so one sure name is enough (Bayern München is Bayern Munich).
  const fits=rows.filter(g=>Math.abs(Date.parse(g.matchDateTimeUTC)-m.start)<=NEAR&&(alike(h,team(g.team1?.teamName))||alike(a,team(g.team2?.teamName))));
  const g=fits.length===1&&fits[0].matchIsFinished===true?fits[0]:null;if(!g)return null;
  const of=kind=>{const r=(g.matchResults||[]).find(x=>x.resultTypeKind===kind);return r&&Number.isInteger(r.pointsTeam1)&&Number.isInteger(r.pointsTeam2)?{home:r.pointsTeam1,away:r.pointsTeam2}:null;},ft=of('After90Minutes');if(!ft)return null;
  let home=0,away=0;const order=[];for(const x of (g.goals||[]).filter(x=>!x.isOvertime)){order.push(x.scoreTeam1>home?'1':'2');home=x.scoreTeam1;away=x.scoreTeam2;}
  return {ft,ht:of('HalfTime'),order:home===ft.home&&away===ft.away&&order.length===home+away?order:null,corners:null};
 }};
}
// Needs the key of a paid plan; without it this source is not used at all.
function sportsDb(source){
 return {name:'TheSportsDB',async find(m){
  const d=(await source.find(m.gameId).catch(()=>null))?.match?.data;if(!d)return null;
  return {ft:{home:d.home,away:d.away},ht:d.goals?{home:d.halfHome,away:d.halfAway}:null,order:d.goals?d.goals.map(g=>g.team):null,corners:d.corners||null};
 }};
}
const text=g=>g?g.home+'-'+g.away:'mungon',same=(a,b)=>!!a&&!!b&&a.home===b.home&&a.away===b.away;
// Only what both sides know is compared. Sources count a corner differently; two or more is a mistake.
function differences(ours,theirs){
 const out=[],add=(what,a,b)=>out.push({what,ours:a,theirs:b});
 if(!ours?.ft)return [{what:'Rezultati final',ours:text(null),theirs:text(theirs.ft)}];
 if(!same(ours.ft,theirs.ft))add('Rezultati final',text(ours.ft),text(theirs.ft));
 if(ours.ht&&theirs.ht&&!same(ours.ht,theirs.ht))add('Pjesa e parë',text(ours.ht),text(theirs.ht));
 if(same(ours.ft,theirs.ft)&&ours.goals&&theirs.order){const mine=ours.goals.map(g=>g.team).join(' ');if(mine!==theirs.order.join(' '))add('Radha e golave',mine,theirs.order.join(' '));}
 const c=ours.corners?.ft,t=theirs.corners;if(c&&t&&Math.max(Math.abs(c.home-t.home),Math.abs(c.away-t.away))>=2)add('Kornet',text(c),text(t));
 return out;
}
module.exports=function({all,run,corrections,sources,report,resolve,clock=Date.now}){
 run('CREATE TABLE IF NOT EXISTS match_checks(game_id TEXT PRIMARY KEY,state TEXT NOT NULL,sources TEXT NOT NULL,told TEXT NOT NULL,asked_at INTEGER NOT NULL)');
 // A live ticket may not carry the kick-off; the diary of live matches does.
 const diary=!!all("SELECT 1 x FROM sqlite_master WHERE type='table' AND name='live_matches'")[0],kickOff=id=>diary&&startMs(all('SELECT start FROM live_matches WHERE live_id=? OR live_id IN (SELECT live_id FROM match_links WHERE game_id=?) LIMIT 1',[String(id),String(id)])[0]?.start)||null;
 let running=false;const start=info=>{try{return startMs(JSON.parse(info||'null')?.start)||null;}catch(_){return null;}};
 const saved=id=>{const r=all('SELECT * FROM match_checks WHERE game_id=?',[String(id)])[0];return r&&{...r,found:JSON.parse(r.sources)};};
 // Matches with tickets that ended in the last two days, and every difference still open.
 function due(){
  const t=clock(),seen=new Set(),out=[];
  for(const s of all("SELECT s.game_id gameId,MIN(s.home_team) home,MIN(s.away_team) away,MIN(s.league) league,MAX(s.placed_info) info FROM bet_selections s JOIN bets b ON b.id=s.bet_id WHERE b.status IN ('accepted','won','lost','void') AND COALESCE(NULLIF(s.sport_id,''),'1')='1' AND (datetime(b.created_at)>=datetime(?,'-30 days') OR s.game_id IN (SELECT game_id FROM match_checks WHERE state='differs')) GROUP BY s.game_id ORDER BY s.game_id",[new Date(t).toISOString()])){
   if(seen.has(s.gameId))continue;const at=start(s.info)||kickOff(s.gameId),old=saved(s.gameId);if(!at||t<at+ENDS||(t>at+WINDOW&&old?.state!=='differs'))continue;
   corrections.numbers(s.gameId).ids.forEach(id=>seen.add(id));out.push({gameId:s.gameId,home:s.home,away:s.away,league:s.league,start:at,old});
  }
  return out;
 }
 async function check(m){
  const ours=(await corrections.open(m.gameId)).saved,old=m.old,t=clock();// Our own result may still be on its way.
  if(!ours?.ft&&t<m.start+LATE)return null;
  let found=old?.found||[],asked=Number(old?.asked_at||0);
  // Once a source agreed it is not asked again; our own side is still compared every time.
  const settled=found.length>0&&found.every(f=>!differences(ours,f.data).length);
  if(!settled&&t-asked>=AGAIN&&t<=m.start+WINDOW){
   asked=t;const fresh=[];for(const s of sources){const data=await s.find(m).catch(()=>null)||found.find(f=>f.source===s.name)?.data;if(data)fresh.push({source:s.name,data});}
   found=fresh;
  }
  const wrong=found.flatMap(f=>differences(ours,f.data).map(d=>({source:f.source,...d}))),state=!found.length?'none':wrong.length?'differs':'same',told=wrong.length?JSON.stringify(wrong):'';
  // Told once for each different finding, so a notification the Center removed does not come back.
  if(wrong.length&&told!==old?.told)report('compare:'+m.gameId,'result_mismatch',(ours?.ft?'Rezultat i ndryshëm: ':'Rezultati që na mungon u gjet: ')+m.home+' – '+m.away,{gameId:m.gameId,league:m.league,ours:text(ours?.ft),differences:wrong});
  if(!wrong.length&&old?.told)resolve('compare:'+m.gameId);
  if(!old||old.state!==state||old.told!==told||asked!==Number(old.asked_at))run('INSERT OR REPLACE INTO match_checks(game_id,state,sources,told,asked_at) VALUES(?,?,?,?,?)',[String(m.gameId),state,JSON.stringify(found),told,asked]);
  return {...m,old:undefined,ours,state,found,wrong};
 }
 async function runAll(){
  if(running)return [];running=true;const out=[];
  try{for(const m of due().sort((a,b)=>Number(a.old?.asked_at||0)-Number(b.old?.asked_at||0)||b.start-a.start).slice(0,PER_RUN)){const r=await check(m);if(r)out.push(r);}}
  finally{running=false;}
  return out;
 }
 // For the list of matches: who agreed with the result, or what differs.
 const state=id=>{for(const n of corrections.numbers(id).ids){const r=saved(n);if(r&&r.state!=='none')return {state:r.state,sources:r.found.map(f=>f.source)};}return null;};
 return {run:runAll,state};
};
Object.assign(module.exports,{openLiga,sportsDb,differences,leagueCode});
