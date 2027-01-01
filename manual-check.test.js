'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const make=require('./manual-check');
async function site(){
 const SQL=await require('sql.js')(),db=new SQL.Database(),run=(q,a)=>a?db.run(q,a):db.run(q),all=(q,a=[])=>{const s=db.prepare(q);s.bind(a);const r=[];while(s.step())r.push(s.getAsObject());s.free();return r;},get=(q,a)=>all(q,a)[0]||null;
 run(`CREATE TABLE audit_log(actor_id INTEGER,action TEXT,target_type TEXT,target_id INTEGER,details TEXT);CREATE TABLE users(id INTEGER,balance REAL);CREATE TABLE wallet_transactions(user_id INTEGER,type TEXT,amount REAL,balance_after REAL,bet_id INTEGER,note TEXT);INSERT INTO users VALUES(1,100);
 CREATE TABLE bets(id INTEGER PRIMARY KEY,user_id INTEGER DEFAULT 1,status TEXT DEFAULT 'accepted',stake REAL DEFAULT 10,payout REAL DEFAULT 0,settled_at TEXT,system_size INTEGER);
 CREATE TABLE bet_selections(id INTEGER PRIMARY KEY,bet_id INTEGER,game_id TEXT,home_team TEXT DEFAULT 'A',away_team TEXT DEFAULT 'B',market TEXT DEFAULT 'Rezultat Final',selection TEXT DEFAULT '1',odd REAL DEFAULT 2,result_status TEXT DEFAULT 'pending',manual_result TEXT,placed_info TEXT)`);
 const facts={},places={},waits=new Set(),legs=(bet,...games)=>{run('INSERT INTO bets(id) VALUES(?)',[bet]);games.forEach((g,i)=>run('INSERT INTO bet_selections(id,bet_id,game_id) VALUES(?,?,?)',[bet*10+i,bet,g]));};
 const check=make({all,verdict:async s=>facts[s.game_id]??{finished:false,reason:'pa të dhëna'},offer:async id=>places[id]??'',typable:s=>waits.has(s.game_id),clock:()=>Date.parse('2026-12-29T12:00:00Z')});
 const status=require('./selection-status')({all,get,run,tx:f=>f(),now:()=>'now',money:n=>Math.round(n*100)/100,check:check.leg});
 let handler;status.mount({post:(p,g,h)=>handler=h},null);
 const press=(id,leg,to,confirm,by={role:'center'})=>new Promise(r=>{let code=200;const res={status:c=>(code=c,res),json:b=>r({code,...b,http:code,error:b.error,reply:b.code})};handler({params:{id,selectionId:leg},body:{status:to,confirm,reason:by.reason},user:{id:7,role:by.role}},res);});
 return {run,get,all,facts,places,waits,legs,check,press,balance:()=>get('SELECT balance FROM users').balance};
}
const op={role:'operator',reason:'gabim'},center={role:'center',reason:'furnizuesi gaboi'};
const won={finished:true,outcome:{status:'won'},score:{home:1,away:0}},lost={finished:true,outcome:{status:'lost'},score:{home:0,away:1}};
test('a leg cannot be given a result the provider contradicts or while it is played',async()=>{
 const s=await site();s.legs(1,'lost');s.legs(2,'live');s.legs(3,'later');s.legs(4,'won');s.facts.lost=lost;s.facts.won=won;s.places.live='live';s.run("UPDATE bet_selections SET placed_info=? WHERE game_id='later'",[JSON.stringify({start:'2026-12-29 21:15:00'})]);
 for(const [id,why] of [[1,/tregon se zgjedhja është e humbur \(0-1\)/],[2,/po luhet ende/],[3,/nuk ka nisur/]]){const r=await s.press(id,id*10,'won',undefined,op);assert.equal(r.reply,'RESULT_CONFLICT');assert.match(r.error,why);assert.equal((await s.press(id,id*10,'won',20,op)).reply,'RESULT_CONFLICT');assert.equal((await s.press(id,id*10,'won',20)).reply,'RESULT_REASON');}
 assert.equal(s.balance(),100);assert.equal(s.get("SELECT COUNT(*) n FROM bet_selections WHERE result_status<>'pending'").n,0);
 assert.equal((await s.press(4,40,'won')).payout,20);assert.equal(s.balance(),120);for(const to of ['lost','pending'])assert.equal((await s.press(4,40,to,undefined,op)).reply,'RESULT_CONFLICT');assert.equal(s.balance(),120);
});
test('without provider data the amount is confirmed first, and only when money moves',async()=>{
 const s=await site();s.legs(1,'none');s.legs(2,'none','none2');s.legs(3,'none');
 const ask=await s.press(1,10,'won');assert.equal(ask.reply,'RESULT_CONFIRM');assert.match(ask.error,/pa të dhëna[\s\S]*20\.00 €/);assert.equal(s.balance(),100);
 assert.equal((await s.press(1,10,'won',19)).reply,'RESULT_CONFIRM');assert.equal((await s.press(1,10,'won',20)).http,200);assert.equal(s.balance(),120);
 assert.equal((await s.press(2,20,'won')).reply,'RESULT_CONFIRM');assert.equal((await s.press(2,20,'won',0)).http,200);assert.equal((await s.press(2,21,'won')).reply,'RESULT_CONFIRM');assert.match((await s.press(3,30,'lost')).error,/Balanca e lojtarit nuk ndryshon/);assert.equal((await s.press(3,30,'lost',0)).http,200);assert.equal((await s.press(3,30,'void')).reply,'RESULT_CONFIRM');
});
test('a whole ticket is held against every leg',async()=>{
 const s=await site();s.legs(1,'won','lost');s.legs(2,'won','live');s.legs(3,'won','none');s.legs(4,'won','won');s.facts.won=won;s.facts.lost=lost;s.places.live='live';
 await assert.rejects(s.check.ticket(1,'won'),/e humbur/);await assert.rejects(s.check.ticket(2,'won'),/luhet/);assert.equal((await s.check.ticket(3,'won')).length,1);assert.deepEqual(await s.check.ticket(4,'won'),[]);
 assert.deepEqual(await s.check.ticket(1,'lost'),[]);await assert.rejects(s.check.ticket(2,'lost'),/luhet/);await assert.rejects(s.check.ticket(4,'lost'),/asnjë zgjedhje/);assert.equal((await s.check.ticket(3,'lost')).length,1);
 // T-253: a leg marked won against the provider stops the ticket from being paid.
 s.run("UPDATE bet_selections SET result_status='won' WHERE bet_id=1");await assert.rejects(s.check.ticket(1,'won'),/e humbur/);
 s.run("UPDATE bet_selections SET result_status='void' WHERE id=11");assert.deepEqual(await s.check.ticket(1,'won'),[]);
});

test('returning a stake against the rules takes the Center and a written reason',async()=>{
 const s=await site();s.legs(1,'lost');s.legs(2,'live');s.legs(3,'ahead','ahead2');s.legs(4,'ahead','live');s.legs(5,'none');s.facts.lost=lost;s.places.live='live';s.places.ahead=s.places.ahead2='prematch';
 const center={role:'center'},why={role:'center',reason:'bast pas golit'},code=e=>p=>p.code===e;
 for(const id of [1,2,4,5]){await assert.rejects(s.check.cancel(id,op),code('RESULT_CONFLICT'));await assert.rejects(s.check.cancel(id,center),code('RESULT_REASON'));await s.check.cancel(id,why);}
 await s.check.cancel(3,{role:'operator'});await assert.rejects(s.check.cancel(1,center),/e humbur \(0-1\)/);
 assert.equal((await s.press(1,10,'void',undefined,op)).reply,'RESULT_CONFLICT');assert.equal((await s.press(1,10,'void')).reply,'RESULT_REASON');
 assert.equal((await s.press(1,10,'void',undefined,why)).reply,'RESULT_CONFIRM');assert.equal((await s.press(1,10,'void',10,why)).http,200);assert.match(s.get('SELECT details FROM audit_log').details,/bast pas golit/);assert.equal(s.balance(),110);
});
test('a match that waits for its result is typed once, not guessed bet by bet',async()=>{
 const s=await site();s.legs(1,'old');s.waits.add('old');
 for(const to of ['won','lost']){assert.match((await s.press(1,10,to,0)).error,/pret rezultatin/);await assert.rejects(s.check.ticket(1,to),/pret rezultatin/);}
 assert.equal((await s.press(1,10,'void')).reply,'RESULT_CONFIRM','an abandoned match can still be returned');
});
test('a system with a proven winning line cannot be marked lost',async()=>{
 const s=await site();s.legs(1,'won','won2','lost');s.run('UPDATE bets SET system_size=2');s.facts.won=s.facts.won2=won;s.facts.lost=lost;
 await assert.rejects(s.check.ticket(1,'lost'),/kombinim fitues/);s.facts.won2=lost;assert.deepEqual(await s.check.ticket(1,'lost'),[]);
});

test('the Center has the last word over the provider, in writing and with the amount confirmed',async()=>{
 const s=await site();s.legs(1,'lost');s.legs(2,'won','won2');s.legs(3,'live');s.legs(4,'old');s.facts.lost=lost;s.facts.won=s.facts.won2=won;s.places.live='live';s.waits.add('old');
 for(const id of [1,3,4]){assert.equal((await s.press(id,id*10,'won',undefined,center)).reply,'RESULT_CONFIRM');assert.equal((await s.press(id,id*10,'won',20,center)).http,200);}
 assert.equal(s.balance(),160);assert.match(s.get('SELECT details FROM audit_log').details,/furnizuesi gaboi/);
 await assert.rejects(s.check.ticket(2,'lost',op),e=>e.code==='RESULT_CONFLICT');await assert.rejects(s.check.ticket(2,'lost',{role:'center'}),e=>e.code==='RESULT_REASON');assert.equal((await s.check.ticket(2,'lost',center)).length,1);
});
