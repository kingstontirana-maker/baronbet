'use strict';
// A second opinion on a finished match, from a source that allows it (TheSportsDB). It is only
// compared with our own result. What the source cannot prove is left out.
const details=require('./match-details'),{startMs}=require('./stuck-tickets'),{team,alike}=require('./match-links');
const DAY=86400000,KEEP=5*60000,SHOW=3;
const whole=v=>/^\d+$/.test(String(v??''))?Number(v):null;
const day=ms=>new Date(ms).toISOString().slice(0,10);
const plain=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\b(FC|AFC|CF|SC|FK|SK|AC|CD|UD|MG|SP)\b/g,' ').replace(/\s+/g,' ').trim();
module.exports=function({all,key='',request=fetch,clock=Date.now}){
 const cache=new Map(),fail=(m,status=400)=>{throw Object.assign(Error(m),{status});};
 // The key is part of the address, so neither the address nor the raw error is ever shown or logged.
 async function ask(path){
  const old=cache.get(path);if(old&&clock()-old.at<KEEP)return old.data;
  let r;try{r=await request('https://www.thesportsdb.com/api/v1/json/'+encodeURIComponent(key)+'/'+path,{signal:AbortSignal.timeout(8000)});}catch(_){fail('TheSportsDB nuk u përgjigj. Provo përsëri pas pak.',502);}
  if(r.status===429)fail('TheSportsDB ka arritur kufirin e kërkesave. Provo përsëri pas një minute.',429);
  let data=null;if(r.ok)try{data=await r.json();}catch(_){}if(!data||typeof data!=='object')fail('TheSportsDB nuk e pranoi kërkesën. Kontrollo çelësin SPORTSDB_KEY.',502);
  if(cache.size>200)cache.clear();cache.set(path,{at:clock(),data});return data;
 }
 function ticket(gameId){
  const s=all("SELECT s.home_team home,s.away_team away,s.league,s.placed_info,b.created_at placed FROM bet_selections s JOIN bets b ON b.id=s.bet_id WHERE s.game_id=? AND COALESCE(NULLIF(s.sport_id,''),'1')='1' ORDER BY b.id LIMIT 1",[String(gameId??'')])[0];
  if(!s)fail('Ndeshja nuk u gjet.',404);let start=null;try{start=JSON.parse(s.placed_info||'null')?.start;}catch(_){}
  return {...s,start:startMs(start)||null,placed:Date.parse(String(s.placed).replace(' ','T').replace(/Z?$/,'Z'))};
 }
 // Goals count only when every one of them is there; a list cut short would settle bets wrongly.
 function known(e,timeline,stats){
  const home=whole(e.intHomeScore),away=whole(e.intAwayScore),body={home,away};
  const goals=(timeline||[]).filter(t=>t.strTimeline==='Goal'&&!/missed|cancel|disallow/i.test(t.strTimelineDetail||'')).map(t=>({team:t.strHome==='Yes'?'1':t.strHome==='No'?'2':'',minute:String(whole(t.intTime)??''),player:/own/i.test(t.strTimelineDetail||'')?'':String(t.strPlayer||'').trim()})).sort((a,b)=>a.minute-b.minute);
  if(goals.length===home+away&&goals.every(g=>g.minute))try{const d=details.build({...body,goals});Object.assign(body,{halfHome:d.ht.home,halfAway:d.ht.away,goals});}catch(_){}
  const c=(stats||[]).find(s=>/^corner( kick)?s$/i.test(s.strStat||'')),corners=c&&{home:whole(c.intHome),away:whole(c.intAway)};
  if(corners&&corners.home!==null&&corners.away!==null)body.corners=corners;
  return body;
 }
 async function find(gameId){
  const m=ticket(gameId),out={enabled:!!key,source:'TheSportsDB',match:null};if(!key)return out;
  const h=team(m.home,m.league),a=team(m.away,m.league),seen=new Map();
  // Around the kick-off; when that is unknown, the first such match after the first ticket.
  const near=e=>{const t=Date.parse(e.dateEvent+'T12:00:00Z');return m.start?Math.abs(t-Date.parse(day(m.start)+'T12:00:00Z'))<=DAY:t>=m.placed-DAY&&t<=m.placed+14*DAY;};
  const take=list=>{for(const e of Array.isArray(list)?list:[])if(e?.strSport==='Soccer'&&near(e)&&alike(h,team(e.strHomeTeam,e.strLeague))&&alike(a,team(e.strAwayTeam,e.strLeague)))seen.set(e.idEvent,e);};
  const days=m.start?[day(m.start)]:[day(m.placed),day(m.placed+DAY)],tried=new Set();
  const search=async(home,away,dates)=>{for(const d of dates){const q='searchevents.php?e='+encodeURIComponent(`${home}_vs_${away}`.replace(/\s+/g,'_'))+(d?'&d='+d:'');if(seen.size||tried.has(q))continue;tried.add(q);take((await ask(q)).event);}};
  // The source may call a team by another name: it is asked for its own one.
  const own=async(name,t)=>(((await ask('searchteams.php?t='+encodeURIComponent(plain(name).replace(/\s+/g,'_')))).teams)||[]).find(x=>x?.strSport==='Soccer'&&alike(t,team(x.strTeam,x.strLeague)))?.strTeam||plain(name);
  await search(plain(m.home),plain(m.away),days);
  if(!seen.size){const [oh,oa]=[await own(m.home,h),await own(m.away,a)];await search(oh,oa,[...days,'']);}
  for(const d of days)if(!seen.size)take((await ask(`eventsday.php?d=${d}&s=Soccer`)).events);
  const found=[...seen.values()].sort((x,y)=>x.dateEvent<y.dateEvent?-1:1).slice(0,SHOW),e=found[0];if(!e)return out;
  // Two such matches in the same days: a person has to tell them apart.
  if(found.length>1)return {...out,unclear:true};
  const match={home:e.strHomeTeam,away:e.strAwayTeam,league:e.strLeague,date:e.dateEvent,score:null,data:null,why:null},status=String(e.strStatus||'');
  if(whole(e.intHomeScore)===null||whole(e.intAwayScore)===null)match.why='nuk ka ende rezultat';
  else{
   match.score=e.intHomeScore+'-'+e.intAwayScore;
   if(/^(AET|PEN|AP)$/i.test(status)||whole(e.intHomeScoreExtra)!==null||whole(e.intAwayScoreExtra)!==null)match.why='pati kohë shtesë, prandaj ky nuk është rezultati i 90 minutave';
   else if(!/^(FT|Match Finished)$/i.test(status))match.why='ndeshja nuk shënohet si e mbaruar';
   else{const id=encodeURIComponent(e.idEvent),extra=p=>ask(p).catch(()=>{match.partial=true;return {};});const [t,s]=await Promise.all([extra('lookuptimeline.php?id='+id),extra('lookupeventstats.php?id='+id)]);match.data=known(e,t.timeline,s.eventstats);}
  }
  return {...out,match};
 }
 return {find};
};
