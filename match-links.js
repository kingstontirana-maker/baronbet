'use strict';
// The provider gives a match a new number when it goes live, and only the live one leads to its
// result. This links the match of an open prematch ticket to its live match, so the ticket settles
// by itself. Money depends on it: both teams, the kind of team and the kick-off must agree and
// only one live match may fit; otherwise nothing is linked and the ticket waits for a person.
const {startMs}=require('./stuck-tickets');
const EARLY=20*60000,LATE=45*60000;
const SHORT={utd:'united',man:'manchester',sheff:'sheffield',wolves:'wolverhampton',bodoe:'bodo',st:'saint',ath:'athletic',atl:'atletico',dep:'deportivo',int:'internacional',univ:'universidad',nottm:'nottingham'};
const FILLER=new Set('fc sc cf cp afc ac as cd ca cs ss ssc us ud sd fk sk nk pfc bk if ff sv vfb vfl tsv fsv rc rcd cr sa club de da do la el al the of and'.split(' '));
// Words shared by many clubs: they never show on their own that two names are one team.
const COMMON=new Set('united city town real athletic atletico sporting deportivo county rovers wanderers racing union national nacional saint dynamo dinamo sport sports'.split(' '));
const plain=v=>String(v??'').replace(/[øØ]/g,'o').replace(/[ıİ]/g,'i').replace(/ß/g,'ss').replace(/[æÆ]/g,'ae').replace(/[łŁ]/g,'l').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/['’`.]/g,'');
function team(name,league=''){
 const text=plain(name).replace(/^psg\b/,'paris saint germain').replace(/^qpr\b/,'queens park rangers').replace(/^athletic club$/,'athletic bilbao'),all=text.split(/[^a-z0-9]+/).filter(Boolean),kind=new Set();
 if(/\(w\)|\bwomen\b|\bfemin/.test(text+' ')||/\(w\)|\bwomen\b|\bfemin|\bfrauen\b/.test(plain(league)))kind.add('women');
 if(/\b(?:reserves?|youth|juniors?|primavera|junioren)\b/.test(plain(league)))kind.add('second');
 for(const w of plain(league).split(/[^a-z0-9]+/))if(/^u\d\d$/.test(w))kind.add(w);
 for(const w of all){if(/^u\d\d$/.test(w))kind.add(w);if(/^(ii|b|reserves?|res)$/.test(w))kind.add('second');}
 const words=all.filter(w=>!/^(w|women|u\d\d|ii|b|reserves?|res|\d+)$/.test(w)).map(w=>SHORT[w]||w),own=words.filter(w=>!FILLER.has(w));
 return {kind:[...kind].sort().join(),words:new Set(own.length?own:words)};
}
// One name contains the whole other one. Sharing a word is not enough: Man Utd is not Man City.
function alike(a,b){
 if(a.kind!==b.kind||!a.words.size||!b.words.size)return false;
 const [small,big]=a.words.size<=b.words.size?[a,b]:[b,a],shared=[...small.words].filter(w=>big.words.has(w));
 return shared.length===small.words.size&&(small.words.size===big.words.size||shared.some(w=>!COMMON.has(w)));
}
// match: {home,away,league,start}; live: rows of the provider's live list.
function findLive(match,live){
 const h=team(match.home,match.league),a=team(match.away,match.league),fits=live.filter(g=>{
  const start=startMs(g.game_date+' '+g.game_time);if(!start||start<match.start-EARLY||start>match.start+LATE)return false;
  return alike(h,team(g.home_team,g.league))&&alike(a,team(g.away_team,g.league));
 });
 return fits.length===1?fits[0]:null;
}
module.exports=function({all,get,run,tx,clock=Date.now}){
 run('CREATE TABLE IF NOT EXISTS match_links(game_id TEXT PRIMARY KEY,live_id TEXT NOT NULL,api_id TEXT NOT NULL,live_name TEXT,linked_at TEXT NOT NULL)');
 let last=0;
 // Called with every live list; looks at the open tickets at most twice a minute.
 function look(rows){
  if(clock()-last<30000)return [];last=clock();
  const live=rows.filter(g=>g&&g.current_minute!=null&&/^\d+$/.test(String(g.id??''))&&/^\d+$/.test(String(g.api_id??''))&&String(g.sport_id??'1')==='1');if(!live.length)return [];
  const open=new Map();
  for(const s of all(`SELECT DISTINCT s.game_id,s.home_team,s.away_team,s.league,s.placed_info FROM bet_selections s JOIN bets b ON b.id=s.bet_id WHERE b.status IN ('pending','accepted') AND s.result_status='pending' AND s.acceptance_type='prematch' AND COALESCE(s.sport_id,'1')='1' AND s.placed_info IS NOT NULL AND s.game_id NOT IN (SELECT game_id FROM event_identities)`)){
   if(open.has(s.game_id))continue;let start=null;try{start=startMs(JSON.parse(s.placed_info)?.start);}catch(_){}
   if(start&&start<=clock()+EARLY&&start>=clock()-6*3600000)open.set(s.game_id,{home:s.home_team,away:s.away_team,league:s.league,start});
  }
  const links=[];for(const [id,match] of open){const g=findLive(match,live);if(g&&String(g.id)!==id)links.push({id,g,match});}
  // One live match cannot stand for two different ones.
  const sure=links.filter(l=>links.filter(x=>x.g===l.g).length===1);
  if(sure.length)tx(()=>{for(const {id,g,match} of sure){
   run('INSERT OR REPLACE INTO match_links(game_id,live_id,api_id,live_name,linked_at) VALUES(?,?,?,?,?)',[id,String(g.id),String(g.api_id),g.home_team+' - '+g.away_team,new Date(clock()).toISOString()]);
   run('INSERT OR IGNORE INTO event_identities(game_id,api_id,sport_id) VALUES(?,?,?)',[id,String(g.api_id),'1']);
   run("UPDATE bet_selections SET game_api_id=? WHERE game_id=? AND COALESCE(game_api_id,'')=''",[String(g.api_id),id]);
   run('INSERT INTO audit_log(actor_id,action,target_type,target_id,details) VALUES(?,?,?,?,?)',[null,'match_linked_live','match',Number(id),JSON.stringify({prematch:match.home+' - '+match.away,live:g.home_team+' - '+g.away_team,liveId:String(g.id),apiId:String(g.api_id)})]);
  }});
  return sure.map(l=>l.id);
 }
 return {look,liveId:id=>get('SELECT live_id FROM match_links WHERE game_id=?',[String(id)])?.live_id||null};
};
Object.assign(module.exports,{findLive,alike,team,COMMON});
