'use strict';
// Every live football match with its names and result number, kept whether or not it has tickets:
// the provider forgets both as soon as a match ends. When a prematch ticket was not linked by
// itself, a person picks its match here and the engine settles it from the provider's own data.
const {startMs}=require('./stuck-tickets'),{team,alike,COMMON}=require('./match-links');
const KEEP_DAYS=60,BEFORE=60*60000,AFTER=72*60*60000,SHOW=6;
const digits=v=>/^\d+$/.test(String(v??''));
const shares=(a,b)=>[...a.words].some(w=>w.length>=4&&!COMMON.has(w)&&b.words.has(w));
module.exports=function({all,get,run,tx,now,waiting,timeline,clock=Date.now}){
 run('CREATE TABLE IF NOT EXISTS live_matches(live_id TEXT PRIMARY KEY,api_id TEXT NOT NULL,home TEXT NOT NULL,away TEXT NOT NULL,league TEXT,start TEXT NOT NULL,seen_at TEXT NOT NULL)');
 const known=new Set(all('SELECT live_id FROM live_matches').map(r=>r.live_id));
 // Called with every live list; writes only matches it has not met before.
 function remember(rows){
  const fresh=new Map();
  for(const g of rows){const id=String(g?.id??'');if(g&&g.current_minute!=null&&digits(id)&&digits(g.api_id)&&String(g.sport_id??'')==='1'&&g.home_team&&g.away_team&&!known.has(id)&&startMs(g.game_date+' '+g.game_time))fresh.set(id,g);}
  if(!fresh.size)return 0;
  tx(()=>{
   for(const [id,g] of fresh)run('INSERT OR IGNORE INTO live_matches(live_id,api_id,home,away,league,start,seen_at) VALUES(?,?,?,?,?,?,?)',[id,String(g.api_id),String(g.home_team),String(g.away_team),String(g.league??''),g.game_date+' '+g.game_time,now()]);
   run('DELETE FROM live_matches WHERE seen_at<?',[new Date(clock()-KEEP_DAYS*86400000).toISOString()]);
  });
  for(const id of fresh.keys())known.add(id);
  return fresh.size;
 }
 const fail=(m,status=400)=>{throw Object.assign(Error(m),{status});};
 const match=id=>waiting('s.game_id=?',[String(id??'')])[0]||fail('Kjo ndeshje nuk pret më rezultat. Rifresko faqen.',409);
 // Played around the ticket's kick-off or, when that is unknown, after its first ticket.
 function inTime(m,entry){
  const t=startMs(entry.start),start=startMs(m.start);if(start)return t>=start-BEFORE&&t<=start+AFTER;
  const placed=Date.parse(String(m.placed).replace(' ','T').replace(/Z?$/,'Z'));return t>=placed-BEFORE;
 }
 async function result(entry){
  const rows=await timeline(entry.api_id);if(!Array.isArray(rows))return null;
  const at=(type,status)=>{const v=rows.find(e=>String(e.type_id)===type&&String(e.game_status)===status)?.minute;return /^\d+-\d+$/.test(String(v??''))?v:null;},score=at('6','255');
  return score?{score,half:at('5','2')}:null;
 }
 async function candidates(gameId,search=''){
  const m=match(gameId),h=team(m.home,m.league),a=team(m.away,m.league),words=[...team(search).words],start=startMs(m.start);
  const list=all('SELECT * FROM live_matches').filter(e=>inTime(m,e)&&!taken(e.live_id,gameId)).map(e=>{
   const eh=team(e.home,e.league),ea=team(e.away,e.league),side=(x,y)=>alike(x,y)?3:x.kind===y.kind&&shares(x,y)?1:0;
   return {...e,rank:side(h,eh)+side(a,ea),found:words.length>0&&words.every(w=>[...eh.words,...ea.words].some(x=>x.startsWith(w)))};
  }).filter(e=>words.length?e.found:e.rank>0).sort((x,y)=>y.rank-x.rank||(start?Math.abs(startMs(x.start)-start)-Math.abs(startMs(y.start)-start):startMs(x.start)-startMs(y.start))).slice(0,SHOW);
  return Promise.all(list.map(async e=>({liveId:e.live_id,home:e.home,away:e.away,league:e.league,start:e.start,...(await result(e)||{score:null,half:null})})));
 }
 const taken=(liveId,gameId)=>get('SELECT game_id FROM match_links WHERE live_id=? AND game_id<>?',[String(liveId),String(gameId)]);
 async function link(actor,{gameId,liveId}={}){
  const entry=get('SELECT * FROM live_matches WHERE live_id=?',[String(liveId??'')]);if(!entry)fail('Ndeshja nuk është në ditar.',404);
  const end=await result(entry);if(!end)fail('Furnizuesi nuk e ka dërguar rezultatin final të kësaj ndeshjeje.',409);
  return tx(()=>{
   const id=String(gameId??''),m=match(id);if(!inTime(m,entry))fail('Kjo ndeshje nuk u luajt në kohën e biletave.');if(taken(entry.live_id,id))fail('Kjo ndeshje është lidhur tashmë me një tjetër.',409);
   run('INSERT OR REPLACE INTO match_links(game_id,live_id,api_id,live_name,linked_at) VALUES(?,?,?,?,?)',[id,entry.live_id,entry.api_id,entry.home+' - '+entry.away,now()]);
   run("INSERT INTO event_identities(game_id,api_id,sport_id) VALUES(?,?,'1') ON CONFLICT(game_id) DO UPDATE SET api_id=excluded.api_id",[id,entry.api_id]);
   run("UPDATE bet_selections SET game_api_id=? WHERE game_id=? AND result_status='pending'",[entry.api_id,id]);
   run('INSERT INTO audit_log(actor_id,action,target_type,target_id,details) VALUES(?,?,?,?,?)',[actor.id,'match_linked_diary','match',Number(id)||null,JSON.stringify({prematch:m.home+' - '+m.away,live:entry.home+' - '+entry.away,liveId:entry.live_id,apiId:entry.api_id,score:end.score,tickets:m.tickets})]);
   return {ok:true,tickets:m.tickets,...end};
  });
 }
 return {remember,candidates,link};
};
