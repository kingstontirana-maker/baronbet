'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {startMs}=require('./stuck-tickets');
const now0=startMs('2026-12-29 23:30:00');
const live=(id,home,away,extra={})=>({id,api_id:15300000+id,sport_id:1,current_minute:'05:00',home_team:home,away_team:away,league:'England Premier League',game_date:'2026-12-29',game_time:'21:15:10',...extra});
const ended=(score,half)=>[{type_id:'5',game_status:'2',minute:half},{type_id:'6',game_status:'255',minute:score}];
async function site(){
 const SQL=await require('sql.js')(),db=new SQL.Database(),run=(q,a)=>a?db.run(q,a):db.run(q),all=(q,a=[])=>{const s=db.prepare(q);s.bind(a);const r=[];while(s.step())r.push(s.getAsObject());s.free();return r;},get=(q,a)=>all(q,a)[0]||null;
 run(`CREATE TABLE event_identities(game_id TEXT PRIMARY KEY,api_id TEXT NOT NULL,sport_id TEXT);CREATE TABLE audit_log(actor_id INTEGER,action TEXT,target_type TEXT,target_id INTEGER,details TEXT);
 CREATE TABLE bets(id INTEGER PRIMARY KEY,status TEXT DEFAULT 'accepted',created_at TEXT DEFAULT '2026-12-28 12:00:00');
 CREATE TABLE bet_selections(id INTEGER PRIMARY KEY,bet_id INTEGER,game_id TEXT,home_team TEXT,away_team TEXT,league TEXT,sport_id TEXT DEFAULT '1',acceptance_type TEXT DEFAULT 'prematch',result_status TEXT DEFAULT 'pending',manual_result TEXT,placed_info TEXT,event_time TEXT,game_api_id TEXT DEFAULT '')`);
 const count={tx:0},tx=f=>{count.tx++;return f();},now=()=>new Date(now0).toISOString(),answers={};
 require('./stuck-tickets')({all,run,tx,verdict:async()=>null,offer:async()=>null});
 require('./match-links')({all,get,run,tx,clock:()=>now0});const results=require('./match-results')({all,get,run,tx,now});
 const make=()=>require('./match-diary')({all,get,run,tx,now,waiting:results.waiting,timeline:async id=>answers[id]??null,clock:()=>now0});
 const ticket=(id,game,home,away,start='2026-12-29 21:15:00',league='Premier League')=>{run('INSERT INTO bets(id) VALUES(?)',[id]);run('INSERT INTO bet_selections(id,bet_id,game_id,home_team,away_team,league,placed_info) VALUES(?,?,?,?,?,?,?)',[id,id,game,home,away,league,start&&JSON.stringify({start})]);run('INSERT INTO stuck_selections(selection_id,ended_at) VALUES(?,?)',[id,'2020-01-01T00:00:00.000Z']);};
 return {run,all,get,count,answers,make,diary:make(),ticket};
}
test('the diary keeps every live football match once, across restarts',async()=>{
 const s=await site(),rows=[live(1,'Everton','Man City'),live(2,'A','B',{sport_id:5}),live(3,'C','D',{current_minute:null}),live(4,'E','F',{api_id:null})];
 assert.equal(s.diary.remember(rows),1);assert.equal(s.diary.remember(rows),0);assert.equal(s.make().remember(rows),0);assert.equal(s.count.tx,1);
 assert.deepEqual(s.all('SELECT live_id,api_id,home,away,start FROM live_matches'),[{live_id:'1',api_id:'15300001',home:'Everton',away:'Man City',start:'2026-12-29 21:15:10'}]);
 s.run("UPDATE live_matches SET seen_at='2026-10-01T00:00:00.000Z'");s.diary.remember([live(9,'G','H')]);assert.deepEqual(s.all('SELECT live_id FROM live_matches').map(r=>r.live_id),['9']);
});
test('candidates are the likely matches of that time, best first, with the final score',async()=>{
 const s=await site();s.ticket(1,'500','Everton FC','Manchester City');s.ticket(2,'600','Kairat Almaty','CS Universitatea Craiova',null);
 s.diary.remember([live(1,'Everton','Man Utd'),live(2,'Everton','Man City'),live(3,'Leeds','Fulham'),live(4,'Everton (W)','Man City (W)'),live(5,'Everton','Man City',{game_date:'2026-12-25'}),live(6,'Kairat','U Craiova 1948')]);
 s.answers[15300002]=ended('1-2','0-1');
 const list=await s.diary.candidates('500');assert.deepEqual(list.map(c=>[c.liveId,c.score,c.half]),[['2','1-2','0-1'],['1',null,null]]);
 assert.deepEqual((await s.diary.candidates('500','leeds')).map(c=>c.liveId),['3']);assert.deepEqual((await s.diary.candidates('600')).map(c=>c.liveId),['6']);
 await assert.rejects(s.diary.candidates('777'),/nuk pret/);
});
test('choosing a match gives its result number to the tickets, only with a final result',async()=>{
 const s=await site();s.ticket(1,'500','Everton FC','Manchester City');s.ticket(2,'501','Everton','Manchester City');s.diary.remember([live(2,'Everton','Man City'),live(5,'Everton','Man City',{game_date:'2026-12-25'})]);
 await assert.rejects(s.diary.link({id:7},{gameId:'500',liveId:'2'}),/rezultatin final/);await assert.rejects(s.diary.link({id:7},{gameId:'500',liveId:'99'}),/ditar/);
 s.answers[15300002]=ended('1-2','0-1');s.answers[15300005]=ended('0-0','0-0');await assert.rejects(s.diary.link({id:7},{gameId:'500',liveId:'5'}),/kohën/);
 assert.equal(s.get('SELECT COUNT(*) n FROM event_identities').n,0);
 assert.equal((await s.diary.link({id:7},{gameId:'500',liveId:'2'})).score,'1-2');
 assert.equal(s.get("SELECT api_id FROM event_identities WHERE game_id='500'").api_id,'15300002');assert.equal(s.get('SELECT game_api_id FROM bet_selections WHERE id=1').game_api_id,'15300002');assert.equal(s.get('SELECT actor_id FROM audit_log').actor_id,7);
 await assert.rejects(s.diary.link({id:7},{gameId:'501',liveId:'2'}),/tashmë/);assert.deepEqual(await s.diary.candidates('501'),[]);
});
