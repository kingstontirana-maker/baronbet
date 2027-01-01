'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const compare=require('./match-compare'),{openLiga,differences,leagueCode}=compare;
const START=Date.parse('2026-12-21T20:00:00Z'),HOUR=3600000,g=(home,away)=>({home,away});
const GAME={matchDateTimeUTC:'2026-12-21T20:00:00Z',team1:{teamName:'FC Bayern München'},team2:{teamName:'SV Werder Bremen'},matchIsFinished:true,matchResults:[{resultTypeKind:'HalfTime',pointsTeam1:1,pointsTeam2:0},{resultTypeKind:'After90Minutes',pointsTeam1:1,pointsTeam2:1},{resultTypeKind:'AfterExtraTime',pointsTeam1:2,pointsTeam2:1}],goals:[{scoreTeam1:1,scoreTeam2:0},{scoreTeam1:1,scoreTeam2:1},{scoreTeam1:2,scoreTeam2:1,isOvertime:true}]};
const MATCH={gameId:'1',home:'Bayern Munich',away:'Werder Bremen',league:'Germany Bundesliga I',start:START};
test('only the competitions the open source covers are asked for, in the right season',()=>{
 const c=n=>leagueCode(n,START);assert.deepEqual(['Premier League','England Premier League','Germany Bundesliga I','Germany Bundesliga II','Netherlands Eredivisie','UEFA Champions League','International Clubs - UEFA Europa League'].map(c),['pl/2026','pl/2026','bl1/2026','bl2/2026','ere/2026','ucl/2026','uel2026/2026']);
 for(const n of ['Jamaica Premier League','England Premier League 2','Iraq Premier League','Austria Bundesliga','UEFA Champions League Women','',null])assert.equal(c(n),null,String(n));assert.equal(leagueCode('Premier League',Date.parse('2027-02-01')),'pl/2026');
});
test('the open source gives the 90 minutes, and only for the one sure match',async()=>{
 const find=async(x={},m={},rows)=>openLiga({request:async()=>({ok:true,json:async()=>rows||[{...GAME,...x}]})}).find({...MATCH,...m});
 assert.deepEqual(await find(),{ft:g(1,1),ht:g(1,0),order:['1','2'],corners:null});
 for(const r of [find({matchIsFinished:false}),find({matchResults:[]}),find({matchDateTimeUTC:'2026-12-22T20:00:00Z'}),find({},{home:'Union Berlin',away:'Mainz'}),find({},{league:'Spain La Liga'}),find({},{},[GAME,GAME])])assert.equal(await r,null);
 assert.equal((await find({goals:GAME.goals.slice(0,1)})).order,null,'goals that are not all there prove no order');
 let n=0,t=0;const down=openLiga({request:async()=>{n++;throw Error('x');},clock:()=>t});assert.equal(await down.find(MATCH),null);await down.find(MATCH);assert.equal(n,1);t=31*60000;await down.find(MATCH);assert.equal(n,2);
});
test('only what both sides know is compared',()=>{
 const ours={ft:g(2,1),ht:g(1,0),goals:[{team:'1'},{team:'2'},{team:'1'}],corners:{ft:g(5,4)}},what=t=>differences(ours,t).map(d=>d.what+' '+d.ours+' '+d.theirs);
 assert.deepEqual(what({ft:g(2,1),ht:null,order:null,corners:null}),[]);assert.deepEqual(what({ft:g(2,1),ht:g(1,0),order:['1','2','1'],corners:g(5,5)}),[]);
 assert.deepEqual(what({ft:g(1,1),ht:g(0,0),order:['1','2']}),['Rezultati final 2-1 1-1','Pjesa e parë 1-0 0-0']);assert.deepEqual(what({ft:g(2,1),order:['2','1','1'],corners:g(5,7)}),['Radha e golave 1 2 1 2 1 1','Kornet 5-4 5-7']);
 assert.deepEqual(differences(null,{ft:g(1,0)}),[{what:'Rezultati final',ours:'mungon',theirs:'1-0'}]);
});
async function site(ours,theirs){
 const db=new (await require('sql.js')()).Database(),run=(q,a)=>db.run(q,a),all=(q,a=[])=>{const s=db.prepare(q);s.bind(a);const r=[];while(s.step())r.push(s.getAsObject());s.free();return r;};
 run("CREATE TABLE bets(id INTEGER,status TEXT,created_at TEXT);CREATE TABLE bet_selections(id INTEGER,bet_id INTEGER,game_id TEXT,home_team TEXT,away_team TEXT,league TEXT,sport_id TEXT,placed_info TEXT);CREATE TABLE match_links(game_id TEXT,live_id TEXT);CREATE TABLE live_matches(live_id TEXT,start TEXT)");
 const s={ours,theirs,asked:0,t:START+2*HOUR,told:[],closed:[]},bet=(id,game='1',status='won',start='2026-12-21 21:00:00')=>{run('INSERT INTO bets VALUES(?,?,?)',[id,status,'2026-12-20 10:00:00']);run('INSERT INTO bet_selections VALUES(?,?,?,?,?,?,?,?)',[id,id,game,'Bayern Munich','Werder Bremen','Germany Bundesliga I','1',start&&JSON.stringify({start})]);};
 const make=()=>compare({all,run,clock:()=>s.t,corrections:{numbers:id=>({ids:['1','live'].includes(id)?['1','live']:[id]}),open:async()=>({saved:s.ours})},sources:[{name:'Burimi',find:async()=>{s.asked++;return s.theirs;}}],report:(key,code,title,d)=>s.told.push([key,code,title,d.differences.length]),resolve:k=>s.closed.push(k)});
 return Object.assign(s,{run,all,bet,make,checks:make()});
}
test('a difference is told once, a correction closes it, agreement says nothing',async()=>{
 const s=await site({ft:g(2,1)},{ft:g(1,1)});s.bet(1);s.bet(2,'live');
 assert.equal((await s.checks.run()).length,1,'both numbers of a match are one check');assert.deepEqual(s.told,[['compare:1','result_mismatch','Rezultat i ndryshëm: Bayern Munich – Werder Bremen',1]]);assert.deepEqual(s.checks.state('live'),{state:'differs',sources:['Burimi']});
 await s.checks.run();assert.equal(s.asked,1,'the source is not asked at every round');s.t+=HOUR;await s.make().run();assert.deepEqual([s.asked,s.told.length],[2,1],'not told again, not even after a restart');
 // Long after the match, a correction by the Center still closes the notification.
 s.t+=80*HOUR;s.ours={ft:g(1,1)};await s.checks.run();assert.deepEqual(s.closed,['compare:1']);assert.equal(s.checks.state('1').state,'same');assert.equal(s.asked,2);assert.equal(s.all("SELECT status FROM bets")[0].status,'won','no ticket is touched');
});
test('the provider changing its result later is noticed without asking the source again',async()=>{
 const s=await site({ft:g(1,1)},{ft:g(1,1)});s.bet(1);await s.checks.run();assert.equal(s.told.length,0);s.t+=5*HOUR;s.ours={ft:g(2,1)};await s.checks.run();assert.equal(s.told.length,1);
});
test('matches still playing, without a kick-off or without an accepted ticket are left alone; a missing result is told later',async()=>{
 const s=await site(null,{ft:g(1,1)});s.bet(1);s.bet(2,'x','won',null);s.bet(3,'y','pending');s.t=START+HOUR;assert.equal((await s.checks.run()).length,0);
 s.t=START+2*HOUR;assert.equal((await s.checks.run()).length,0);assert.equal(s.asked,0);s.t=START+3*HOUR;await s.checks.run();assert.equal(s.told[0][2],'Rezultati që na mungon u gjet: Bayern Munich – Werder Bremen');
 s.run("INSERT INTO live_matches VALUES('x','2026-12-21 21:00:00')");assert.equal((await s.checks.run()).length,2,'the diary knows the kick-off');
});
