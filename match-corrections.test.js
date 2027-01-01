'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const details=require('./match-details'),money=n=>Math.round((Number(n)+Number.EPSILON)*100)/100;
// The provider's version: 2-1, while the match really ended 1-1.
const e=(type_id,team,value,game_status,minute)=>({type:'',type_id,team,value,game_status,minute});
const WRONG=[e('1','1','1','1','23:10'),e('40','1','1','1','Barkley, Ross'),e('2','2','1','1','30:00'),e('5','0','0','2','1-0'),e('1','2','2','3','52:00'),e('2','1','2','3','60:00'),e('4','2','1','3','70:00'),e('1','1','3','3','93:20'),e('6','0','0','255','2-1')];
const RIGHT={gameId:'pre',home:1,away:1,halfHome:1,halfAway:0,goals:[{team:'1',minute:'23',player:'Barkley, Ross'},{team:'2',minute:'52'}]};
async function site(){
 const SQL=await require('sql.js')(),db=new SQL.Database(),run=(q,a)=>a?db.run(q,a):db.run(q),all=(q,a=[])=>{const s=db.prepare(q);s.bind(a);const r=[];while(s.step())r.push(s.getAsObject());s.free();return r;},get=(q,a)=>all(q,a)[0]||null;
 run(`CREATE TABLE event_identities(game_id TEXT PRIMARY KEY,api_id TEXT NOT NULL,sport_id TEXT);CREATE TABLE audit_log(actor_id INTEGER,action TEXT,target_type TEXT,target_id INTEGER,details TEXT);CREATE TABLE users(id INTEGER,username TEXT,balance REAL);CREATE TABLE wallet_transactions(user_id INTEGER,type TEXT,amount REAL,balance_after REAL,bet_id INTEGER,note TEXT);INSERT INTO users VALUES(1,'ana',100),(2,'beni',5);
 CREATE TABLE bets(id INTEGER PRIMARY KEY,user_id INTEGER DEFAULT 1,status TEXT DEFAULT 'accepted',stake REAL DEFAULT 10,payout REAL DEFAULT 0,settled_at TEXT,system_size INTEGER,created_at TEXT DEFAULT '2026-12-25 22:00:00');
 CREATE TABLE bet_selections(id INTEGER PRIMARY KEY,bet_id INTEGER,game_id TEXT,home_team TEXT DEFAULT 'Everton FC',away_team TEXT DEFAULT 'Manchester City',league TEXT,market TEXT,market_id TEXT DEFAULT '1',selection TEXT,special_value TEXT,odd REAL DEFAULT 2,sport_id TEXT DEFAULT '1',result_status TEXT DEFAULT 'pending',manual_result TEXT,placed_info TEXT,event_time TEXT,game_api_id TEXT DEFAULT '')`);
 const tx=f=>{run('BEGIN');try{const r=f();run('COMMIT');return r;}catch(x){run('ROLLBACK');throw x;}},now=()=>'now';
 require('./match-links')({all,get,run,tx});require('./stuck-tickets')({all,run,tx,verdict:async()=>null,offer:async()=>null});
 const ctx={marketRules:require('./settlement-markets'),systemBets:require('./system-bets'),all,get,run,tx,now,money,console,setInterval,clearInterval};vm.createContext(ctx);
 const src=fs.readFileSync('server.js','utf8');vm.runInContext(src.slice(src.indexOf('const TIMELINE_TTL_MS'),src.indexOf('// ---- Euro07 real-time live feed ----')),ctx);ctx.fetchFinalGame=async()=>null;
 ctx.matchResults=require('./match-results')({all,get,run,tx,now,evaluate:ctx.evaluateTyped,needs:ctx.selectionNeeds});
 const feed=ctx.fetchTimeline;ctx.fetchTimeline=async id=>String(id)==='77'?WRONG:String(id).startsWith('manual-')?feed(id):null;
 // Prematch number 'pre' and live number 'live' are one match.
 run("INSERT INTO event_identities VALUES('pre','77','1'),('live','77','1')");run("INSERT INTO match_links VALUES('pre','live','77','','')");
 const bet=(id,legs,x={})=>{run('INSERT INTO bets(id,user_id,system_size) VALUES(?,?,?)',[id,x.user||1,x.system||null]);legs.forEach(([market,selection,game='pre',odd=2],i)=>run('INSERT INTO bet_selections(id,bet_id,game_id,market,selection,odd,game_api_id) VALUES(?,?,?,?,?,?,?)',[id*10+i,id,game,market,selection,odd,game==='other'?'':'77']));};
 const fixes=require('./match-corrections')({all,get,run,tx,now,money,evaluate:ctx.evaluateTyped,timeline:id=>ctx.fetchTimeline(id)});
 const statuses=()=>all('SELECT status FROM bets ORDER BY id').map(b=>b.status),balance=(id=1)=>get('SELECT balance FROM users WHERE id=?',[id]).balance;
 return {run,all,get,ctx,bet,fixes,statuses,balance,settle:()=>ctx.settleAcceptedBets(),apply:(body,extra={})=>fixes.save({id:7},{...body,reason:'furnizuesi gaboi',key:fixes.preview(body).key,...extra})};
}
test('the form starts from what the provider sent, and reads back the same',()=>{
 const d=details.read(WRONG);assert.deepEqual([d.ft,d.ht],[{home:2,away:1},{home:1,away:0}]);assert.deepEqual(d.goals.map(g=>[g.team,g.typed,g.player]),[['1','23','Barkley, Ross'],['2','52',''],['1','90+3','']]);assert.deepEqual(d.order,['2','1']);assert.equal(d.cards.ft.yellow.away,1);
 assert.deepEqual({...details.read(details.timeline(d)),cards:d.cards},d);
 // A contradicting part is left out instead of spoiling the rest; no final score, no form.
 const odd=details.read(WRONG.filter(x=>x.value!=='2'||x.type_id!=='1'));assert.equal(odd.goals,null);assert.deepEqual(odd.ft,{home:2,away:1});assert.equal(odd.corners.ft.home,1);assert.equal(details.read(WRONG.slice(0,-1)),null);
});
test('one correction settles every ticket of the match again, prematch and live, and moves only the difference',async()=>{
 const s=await site();s.bet(1,[['Rezultat Final','1']]);s.bet(2,[['Rezultat Final','X','live',3]]);s.bet(3,[['Rezultat Final','1'],['Rezultat Final','1','other']]);s.bet(4,[['Gol/JoGol','GG']]);s.bet(5,[['Rezultat Final','1'],['Rezultat Final','X'],['Gol/JoGol','GG']],{system:2});s.bet(6,[['Total Korne','Lart 1.5']]);s.bet(7,[['Rezultat Final','1','other']]);s.bet(8,[['Rezultat Final','1']],{user:2});
 await s.settle();assert.deepEqual(s.statuses(),['won','lost','accepted','won','won','won','accepted','won']);assert.equal(s.balance(),173.33);s.run('UPDATE users SET balance=5 WHERE id=2');
 const p=s.fixes.preview(RIGHT);assert.equal(s.statuses()[0],'won','a preview writes nothing');assert.equal(s.get('SELECT COUNT(*) n FROM match_results').n,0);
 assert.deepEqual(p.tickets.map(t=>[t.betId,t.to.status,t.adjustment]),[[1,'lost',-20],[2,'won',30],[3,'lost',0],[5,'won',0],[8,'lost',-20]]);assert.deepEqual([p.give,p.take],[30,40]);assert.deepEqual(p.negative,[{username:'beni',balance:-15}]);assert.deepEqual(p.kept.map(k=>k.betId),[6],'corners were not typed, so they stay');
 const done=await s.apply(RIGHT);assert.deepEqual([done.tickets,done.give,done.take],[5,30,40]);
 assert.deepEqual(s.statuses(),['lost','won','lost','won','won','won','accepted','lost']);assert.equal(s.balance(),183.33);assert.equal(s.balance(2),-15);
 assert.equal(s.get('SELECT SUM(amount) n FROM wallet_transactions').n,73.33+20+30-40);
 // From now on the typed match is the result: the engine and the checks agree with it, and doing it twice moves nothing.
 await s.settle();assert.equal(s.balance(),183.33);assert.equal((await s.ctx.selectionVerdict(s.get('SELECT * FROM bet_selections WHERE id=20'))).outcome.status,'won');
 assert.deepEqual(s.fixes.preview(RIGHT).tickets,[]);assert.match(s.get("SELECT details FROM audit_log WHERE action='match_result_corrected'").details,/"from":"2-1","to":"1-1".*furnizuesi gaboi/);
 // And it can be corrected back.
 await s.apply({...RIGHT,home:2,goals:[...RIGHT.goals,{team:'1',minute:'90+3'}]});assert.deepEqual(s.statuses(),['won','lost','lost','won','won','won','accepted','won'].map((x,i)=>i===2?'accepted':x));assert.equal(s.balance(),173.33);
});
test('results given by hand stay unless asked for, and a changed plan is never written',async()=>{
 const s=await site();s.bet(1,[['Rezultat Final','1']]);s.bet(2,[['Rezultat Final','1']]);s.bet(3,[['Rezultat Final','1']]);await s.settle();
 s.run("UPDATE bet_selections SET manual_result='won' WHERE bet_id=1");s.run("INSERT INTO audit_log(action,target_type,target_id) VALUES('ticket_settled','bet',2)");
 const p=s.fixes.preview(RIGHT);assert.deepEqual(p.hand.map(h=>h.betId),[1,2]);assert.deepEqual(p.tickets.map(t=>t.betId),[3]);assert.equal(s.fixes.preview({...RIGHT,byHand:true}).tickets.length,3);
 await assert.rejects(s.fixes.save({id:7},{...RIGHT,key:p.key}),/arsyen/);await assert.rejects(s.fixes.save({id:7},{...RIGHT,byHand:true,reason:'furnizuesi gaboi',key:p.key}),/ndryshuan/);
 s.bet(4,[['Rezultat Final','1']]);await assert.rejects(s.fixes.save({id:7},{...RIGHT,reason:'furnizuesi gaboi',key:p.key}),/ndryshuan/);assert.equal(s.balance(),160);assert.equal(s.get('SELECT COUNT(*) n FROM match_results').n,0);
 await s.apply(RIGHT);assert.deepEqual(s.statuses(),['won','won','lost','lost']);assert.equal(s.balance(),140);
 await s.apply({...RIGHT,byHand:true});assert.deepEqual(s.statuses(),['lost','lost','lost','lost']);assert.equal(s.balance(),100);
});
test('a match is found by team or ticket, once for both of its numbers',async()=>{
 const s=await site();s.bet(1,[['Rezultat Final','1']]);s.bet(2,[['Rezultat Final','1','live']]);s.bet(3,[['Rezultat Final','1','other']]);s.run("UPDATE bet_selections SET home_team='Leeds',away_team='100% Roma' WHERE bet_id=3");s.run("INSERT INTO bets(id,status) VALUES(4,'pending')");s.run("INSERT INTO bet_selections(id,bet_id,game_id,home_team) VALUES(40,4,'later','Milan')");
 for(const q of ['everton','City','T-2','Everton FC – Manchester City']){const r=await s.fixes.search(q);assert.equal(r.length,1,q);assert.deepEqual([r[0].tickets,r[0].score,r[0].source],[2,'2-1','provider']);}
 assert.equal((await s.fixes.search('')).length,2);assert.deepEqual((await s.fixes.search('0%')).map(m=>m.away),['100% Roma']);assert.deepEqual(await s.fixes.search('milan'),[]);
 const o=await s.fixes.open('live');assert.deepEqual([o.source,o.tickets,o.saved.goals.length],['provider',2,3]);await assert.rejects(s.fixes.open('none'),/nuk ka bileta/);
});
