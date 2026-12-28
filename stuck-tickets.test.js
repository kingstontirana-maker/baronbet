'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const create=require('./stuck-tickets'),{mount}=require('./ticket-filters');
async function site(){
 const SQL=await require('sql.js')(),db=new SQL.Database();
 db.run(`CREATE TABLE users(id INTEGER,username TEXT,role TEXT);INSERT INTO users VALUES(1,'arben','user'),(2,'besa','user');
 CREATE TABLE bets(id INTEGER PRIMARY KEY,user_id INTEGER,status TEXT,stake REAL DEFAULT 1,total_odds REAL,potential_win REAL,payout REAL,system_size INTEGER);
 CREATE TABLE bet_selections(id INTEGER PRIMARY KEY,bet_id INTEGER,game_id TEXT,home_team TEXT,away_team TEXT,acceptance_type TEXT DEFAULT 'prematch',result_status TEXT DEFAULT 'pending',manual_result TEXT,placed_info TEXT)`);
 const run=(q,a)=>a?db.run(q,a):db.run(q),all=(q,a=[])=>{const s=db.prepare(q);s.bind(a);const r=[];while(s.step())r.push(s.getAsObject());s.free();return r;};
 const world={time:Date.now(),offers:{},verdicts:{},writes:0,asked:0};
 const stuck=create({all,run,tx:f=>{world.writes++;return f();},clock:()=>world.time,offer:async id=>{world.asked++;return id in world.offers?world.offers[id]:'';},verdict:async s=>world.verdicts[s.game_id]||{finished:false,reason:'Ndeshja nuk ka të dhëna te furnizuesi'}});
 const routes={};mount({get:(u,f)=>{routes[u]=f;}},{all,get:(q,a)=>all(q,a)[0],guard:(p,f)=>[f],scope:(u,c)=>u.role==='agent'?{sql:c+'=?',params:[1]}:{sql:'1=1',params:[]}});
 const call=(url,query={},role='center')=>{let out;routes[url]({user:{role},query},{json:v=>{out=v;}});return out;};
 return {run,all,world,scan:stuck.scan,list:(role)=>call('/api/admin/bets',{status:'stuck'},role),count:role=>call('/api/admin/bets/stuck',{},role).count,
  age:m=>run("UPDATE stuck_selections SET ended_at=strftime('%Y-%m-%dT%H:%M:%fZ','now',?) WHERE ended_at IS NOT NULL",['-'+m+' minutes'])};
}
test('a finished match shows its ticket after ten minutes, with the reason',async()=>{
 const s=await site();s.run("INSERT INTO bets(id,user_id,status) VALUES(1,1,'accepted'),(2,2,'accepted');INSERT INTO bet_selections(id,bet_id,game_id,acceptance_type) VALUES(1,1,'a','live'),(2,1,'b','prematch'),(3,2,'c','live')");
 Object.assign(s.world.offers,{a:'live',b:'prematch',c:'live'});await s.scan();s.age(60);assert.equal(s.count(),0);
 s.world.verdicts.a={finished:true,score:{home:2,away:1},outcome:null,reason:'Furnizuesi nuk e dërgon këtë statistikë'};await s.scan();
 assert.equal(s.count(),0);s.age(9);assert.equal(s.count(),0);s.age(11);assert.equal(s.count(),1);
 const {bets,total}=s.list();assert.deepEqual([bets.map(b=>b.id),total],[[1],1]);
 const [a,b]=bets[0].selections;assert.deepEqual([a.stuck.reason,a.stuck.score,!!a.stuck.since,b.stuck],['Furnizuesi nuk e dërgon këtë statistikë','2-1',true,undefined]);
 assert.equal(s.count('agent'),1);s.run("UPDATE bets SET user_id=2 WHERE id=1");assert.equal(s.count('agent'),0);
 s.run("UPDATE bet_selections SET result_status='won' WHERE id=1");assert.equal(s.count(),0);
});
test('a match gone from the offer counts as over; no answer and a future start do not',async()=>{
 const s=await site(),soon=new Date(Date.now()+864e5).toISOString().slice(0,19).replace('T',' ');
 s.run("INSERT INTO bets(id,user_id,status) VALUES(1,1,'accepted'),(2,1,'accepted'),(3,1,'accepted'),(4,1,'lost'),(5,1,'pending');INSERT INTO bet_selections(id,bet_id,game_id) VALUES(1,1,'gone'),(2,2,'down'),(3,3,'later'),(4,4,'gone'),(5,5,'gone')");
 s.run('UPDATE bet_selections SET placed_info=? WHERE id=3',[JSON.stringify({start:soon})]);s.world.offers.down=null;
 await s.scan();s.age(11);const ids=s.list().bets.map(b=>b.id);assert(ids.includes(1));assert.deepEqual(ids,[1]);
 assert.match(s.list().bets.find(b=>b.id===1).selections[0].stuck.reason,/rezultatin final/);
 assert.equal(s.list().bets.find(b=>b.id===1).selections[0].stuck.since,null);
});
test('an unanswered provider changes nothing, and a match that returns is taken off',async()=>{
 const s=await site();s.run("INSERT INTO bets(id,user_id,status) VALUES(1,1,'accepted');INSERT INTO bet_selections(id,bet_id,game_id) VALUES(1,1,'x')");
 await s.scan();s.age(11);assert.equal(s.count(),1);const {writes,asked}=s.world;
 await s.scan();assert.deepEqual([s.world.writes,s.world.asked],[writes,asked]);
 s.world.offers.x='live';s.world.time+=11*60000;await s.scan();assert.equal(s.count(),0);
});
test('manual, unmarked and unclosed tickets each say why',async()=>{
 const s=await site();s.run("INSERT INTO bets(id,user_id,status) VALUES(1,1,'accepted'),(2,1,'accepted'),(3,1,'accepted');INSERT INTO bet_selections(id,bet_id,game_id,result_status,manual_result) VALUES(1,1,'m','pending','pending'),(2,2,'n','pending',NULL),(3,3,'n','won',NULL)");
 s.world.verdicts.n=s.world.verdicts.m={finished:true,score:{home:0,away:0},outcome:{status:'won'},reason:''};
 await s.scan();s.age(11);const why=Object.fromEntries(s.list().bets.map(b=>[b.id,b.selections[0].stuck.reason]));
 assert.match(why[1],/me dorë/);assert.match(why[2],/ende/);assert.match(why[3],/nuk u mbyll/);
 s.run("UPDATE bets SET status='won'");await s.scan();assert.equal(s.count(),0);assert.equal(s.all('SELECT * FROM stuck_selections').length,0);
});
test('provider times are Albanian, summer and winter',()=>{
 assert.equal(new Date(create.startMs('2026-12-28 23:00:26')).toISOString(),'2026-12-28T22:00:00.000Z');assert.equal(new Date(create.startMs('2026-07-01 20:30')).toISOString(),'2026-07-01T18:30:00.000Z');assert.equal(create.startMs('23:00'),null);
});
