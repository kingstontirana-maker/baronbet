const {test}=require('node:test'),assert=require('node:assert/strict');
test('the settlement check separates right, wrong, open and unproved results without changing anything',async()=>{
 const rows=['won','lost','pending','won','pending','pending'].map((result_status,i)=>({id:i+1,bet_id:i+1,game_id:String(i+1),market:'M',selection:'1',odd:2,result_status,ticket_status:'accepted'}));
 const verdicts={1:{finished:true,outcome:{status:'won'}},2:{finished:true,outcome:{status:'won'},score:{home:1,away:0}},3:{finished:true,outcome:{status:'lost'}},4:{finished:true,reason:'x'},5:{finished:true,reason:'y'},6:{finished:false}};
 let args,why='';const check=require('./settlement-check')({all:(sql,a)=>{assert(/^SELECT/.test(sql));if(/audit_log/.test(sql))return why?[{details:JSON.stringify({reason:why})}]:[];args=a;return rows;},verdict:async s=>verdicts[s.id]});
 const out=await check.page({days:'500',cursor:'-3'});
 assert.deepEqual(args.slice(0,2),[0,'-90 days']);assert.deepEqual(out.counts,{ok:1,wrong:1,open:2,unproved:1,playing:1});
 assert.deepEqual(out.items.map(i=>[i.selectionId,i.kind,i.expected]),[[5,'open',null],[4,'unproved',null],[3,'open','lost'],[2,'wrong','won']]);assert.equal(out.items[3].score,'1-0');assert.equal(out.next,null);
 why='furnizuesi gaboi';const own=(await check.page()).items.find(i=>i.selectionId===2);assert.deepEqual([own.kind,own.expected],['unproved',null]);assert.match(own.reason,/Qendra: furnizuesi gaboi/);
});
test('a corrected system ticket pays its winning lines',async()=>{
 const SQL=await require('sql.js')(),db=new SQL.Database();
 db.run("CREATE TABLE users(id INTEGER,balance REAL);CREATE TABLE bets(id INTEGER,user_id INTEGER,status TEXT,stake REAL,payout REAL,settled_at TEXT,system_size INTEGER);CREATE TABLE bet_selections(id INTEGER,bet_id INTEGER,odd REAL,result_status TEXT);CREATE TABLE wallet_transactions(user_id INTEGER,type TEXT,amount REAL,balance_after REAL,bet_id INTEGER,note TEXT);CREATE TABLE audit_log(actor_id INTEGER,action TEXT,target_type TEXT,target_id INTEGER,details TEXT);INSERT INTO users VALUES(1,100);INSERT INTO bets VALUES(1,1,'accepted',27,0,NULL,2);INSERT INTO bet_selections VALUES(1,1,2,'won'),(2,1,2,'won'),(3,1,2,'pending')");
 const run=(q,a=[])=>db.run(q,a),all=(q,a=[])=>{const s=db.prepare(q);s.bind(a);const r=[];while(s.step())r.push(s.getAsObject());s.free();return r;},get=(q,a)=>all(q,a)[0];
 const service=require('./selection-status')({run,all,get,tx:f=>f(),now:()=>'now',money:n=>Math.round(n*100)/100});
 service.update(1,3,'lost',{id:9});assert.equal(get('SELECT status FROM bets').status,'won');assert.equal(get('SELECT balance FROM users').balance,136);
 service.update(1,3,'void',{id:9});assert.equal(get('SELECT balance FROM users').balance,172,'9 x (4 + 2 + 2)');
 service.update(1,2,'lost',{id:9});assert.equal(get('SELECT balance FROM users').balance,118);
});
