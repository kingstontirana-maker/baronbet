'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const guard=require('./settlement-guard'),{doubt,WAIT_MS}=guard;
const e=(type_id,team,value,game_status,minute)=>({type_id,team,value,game_status,minute});
const good=()=>[e('1','1','1','1','20:00'),e('5','0','0','2','1-0'),e('2','2','1','3','70:00'),e('1','2','2','3','80:00'),e('6','0','0','255','1-1')];
const swap=(i,x)=>good().map((v,n)=>n===i?x:v),drop=i=>good().filter((_,n)=>n!==i);
test('data that contradicts itself is never used',()=>{
 assert.equal(doubt(good()),null);assert.equal(doubt(good().slice(0,2),'half'),null);
 for(const [t,why] of [[null,/ngjarjet/],[[],/ngjarjet/],[swap(4,e('6','0','0','255','2-1')),/rezultatin final/],[drop(3),/rezultatin final/],[drop(1),/pushimit/],[swap(1,e('5','0','0','2','0-0')),/pjesës së parë/],[[...good(),e('6','0','0','255','1-2')],/dy rezultate finale/],[[...good(),e('5','0','0','2','1-1')],/pushimi/],[[...good(),e('2','1','2','4','100:00')],/shtesë/],[[e('2','1','1','1','31:00'),e('5','0','0','2','0-0'),e('6','0','0','255','0-0')],/minutës 60/],[good().slice(0,4),/rezultatin final/]])assert.match(doubt(t),why);
});
async function site(){
 const SQL=await require('sql.js')(),db=new SQL.Database(),run=(q,a)=>a?db.run(q,a):db.run(q),all=(q,a=[])=>{const s=db.prepare(q);s.bind(a);const r=[];while(s.step())r.push(s.getAsObject());s.free();return r;},get=(q,a)=>all(q,a)[0]||null;
 run(`CREATE TABLE event_identities(game_id TEXT PRIMARY KEY,api_id TEXT NOT NULL,sport_id TEXT);CREATE TABLE audit_log(actor_id INTEGER,action TEXT,target_type TEXT,target_id INTEGER,details TEXT,created_at TEXT DEFAULT CURRENT_TIMESTAMP);CREATE TABLE users(id INTEGER,balance REAL);CREATE TABLE wallet_transactions(user_id INTEGER,type TEXT,amount REAL,balance_after REAL,bet_id INTEGER,note TEXT);INSERT INTO users VALUES(1,100);INSERT INTO event_identities VALUES('9','77','1'),('8','78',NULL);
 CREATE TABLE bets(id INTEGER PRIMARY KEY,user_id INTEGER DEFAULT 1,status TEXT DEFAULT 'accepted',stake REAL DEFAULT 10,payout REAL,settled_at TEXT,system_size INTEGER);
 CREATE TABLE bet_selections(id INTEGER PRIMARY KEY,bet_id INTEGER,game_id TEXT,market TEXT,market_id TEXT DEFAULT '1',selection TEXT,special_value TEXT,odd REAL DEFAULT 2,sport_id TEXT,acceptance_type TEXT DEFAULT 'prematch',result_status TEXT DEFAULT 'pending',manual_result TEXT,placed_info TEXT,game_api_id TEXT DEFAULT '')`);
 const world={time:Date.parse('2026-12-29T22:00:00Z'),timeline:good()},reports=[];
 const source=fs.readFileSync('server.js','utf8'),ctx={require,marketRules:require('./settlement-markets'),systemBets:require('./system-bets'),matchResults:null,matchDiary:null,settlementGuard:null,all,get,run,tx:f=>f(),now:()=>new Date().toISOString(),money:n=>Math.round(n*100)/100,console,setInterval,clearInterval};vm.createContext(ctx);
 vm.runInContext(source.slice(source.indexOf('const TIMELINE_TTL_MS'),source.indexOf('// ---- Euro07 real-time live feed ----')),ctx);ctx.fetchFinalGame=async()=>null;ctx.fetchTimeline=async()=>world.timeline;ctx.reportAnomaly=(key,code,t,d)=>reports.push([code,d.reason||d.expected]);
 const bet=(id,market,selection,info=null,game='9')=>{run('INSERT INTO bets(id) VALUES(?)',[id]);run('INSERT INTO bet_selections(id,bet_id,game_id,market,selection,placed_info) VALUES(?,?,?,?,?,?)',[id,id,game,market,selection,info]);};
 const g=guard({all,get,run,verdict:s=>ctx.selectionVerdict(s),report:ctx.reportAnomaly,clock:()=>world.time});
 return {run,all,get,ctx,bet,world,reports,on:()=>ctx.settlementGuard=g,guard:g,status:()=>all('SELECT status FROM bets ORDER BY id').map(b=>b.status),settle:()=>ctx.settleAcceptedBets()};
}
test('nothing is paid until the same data has stood for five minutes',async()=>{
 const s=await site();s.bet(1,'Rezultat Final','X');s.bet(2,'Rezultat Final','1');s.bet(3,'Rezultat Final','X',null,'8');
 await s.settle();assert.deepEqual(s.status(),['accepted','accepted','accepted']);s.on();
 await s.settle();s.world.time+=WAIT_MS-1000;await s.settle();assert.equal(s.status()[0],'accepted');
 // A late goal is cancelled: the clock starts again and the corrected result is the one paid.
 s.world.timeline=[...drop(3).slice(0,3),e('6','0','0','255','1-0')];s.world.time+=2000;await s.settle();assert.equal(s.status()[0],'accepted');
 s.world.time+=WAIT_MS;await s.settle();assert.deepEqual(s.status(),['lost','won','accepted']);assert.equal(s.get('SELECT balance FROM users').balance,120);
});
test('a contradiction or an impossibly early end waits for a person, with the reason',async()=>{
 const s=await site();s.on();s.bet(1,'Rezultat Final','X');s.world.timeline=drop(3);await s.settle();s.world.time+=WAIT_MS*3;await s.settle();assert.deepEqual(s.status(),['accepted']);assert.match(s.reports[0][1],/Golat/);
 const verdict=()=>s.ctx.selectionVerdict(s.get('SELECT * FROM bet_selections WHERE id=1'));assert.equal((await verdict()).outcome,null);assert.match((await verdict()).reason,/Golat/);
 s.world.timeline=good();s.run('UPDATE bet_selections SET placed_info=?',[JSON.stringify({start:'2026-12-29 22:00:00'})]);s.world.time=Date.parse('2026-12-29T22:10:00Z');
 await s.settle();s.world.time+=6*3600000;await s.settle();await s.settle();assert.deepEqual(s.status(),['accepted']);assert.match((await verdict()).reason,/shumë herët/);
});
test('a result corrected after payment is reported, never changed by itself',async()=>{
 const s=await site();s.on();s.bet(1,'Rezultat Final','X');await s.settle();s.world.time+=WAIT_MS;await s.settle();assert.deepEqual(s.status(),['won']);assert.equal(await s.guard.recheck(),0);
 s.world.timeline=[...drop(3).slice(0,3),e('6','0','0','255','1-0')];assert.equal(await s.guard.recheck(),1);assert.deepEqual(s.reports.at(-1),['settled_differently','lost']);assert.deepEqual(s.status(),['won']);
 // A result given by hand is held against the provider in the same way.
 s.run("DELETE FROM audit_log");s.run("UPDATE bet_selections SET manual_result='won'");assert.equal(await s.guard.recheck(),0);s.run("INSERT INTO audit_log(action,target_type,target_id) VALUES('selection_status_changed','bet_selection',1)");assert.equal(await s.guard.recheck(),1);
 s.run("INSERT INTO audit_log(action,target_type,target_id,details) VALUES('selection_status_changed','bet_selection',1,'{\"reason\":\"furnizuesi gaboi\"}')");assert.equal(await s.guard.recheck(),0,'a decision of the Center is not a mistake');
 s.run("UPDATE bet_selections SET manual_result='void',result_status='void'");assert.equal(await s.guard.recheck(),0);
});
