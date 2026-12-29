'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
async function fixture(){
 const SQL=await require('sql.js')(),db=new SQL.Database();let saves=0;
 const run=(sql,args=[])=>db.run(sql,args),all=(sql,args=[])=>{const s=db.prepare(sql);s.bind(args);const rows=[];while(s.step())rows.push(s.getAsObject());s.free();return rows;},get=(...args)=>all(...args)[0];
 const tx=fn=>{db.run('BEGIN');const out=fn();db.run('COMMIT');saves++;return out;};
 run('CREATE TABLE bets(id INTEGER PRIMARY KEY,status TEXT)');run('CREATE TABLE bet_selections(id INTEGER PRIMARY KEY,bet_id INTEGER,result_status TEXT,sport_id TEXT)');
 const alerts=require('./platform-alerts')({run,all,get,tx,now:()=>new Date().toISOString()});let matches=[];
 const sweep=require('./alert-sweep')({get,alerts,waiting:()=>matches,known:s=>s.market==='Rezultat Final'});
 return {run,get,alerts,sweep,saves:()=>saves,wait:list=>{matches=list;},open:()=>alerts.snapshot().alerts.filter(a=>!a.acknowledged_at).map(a=>a.issue_key).sort()};
}
const match={gameId:'31',home:'Woking FC',away:'Yeovil Town',league:'National League',placed:'2026-12-27 21:59:06',start:'2026-12-28 16:00:00',tickets:36};
test('one notification per match without a result, closed when the result arrives, new if it is missing again',async()=>{
 const f=await fixture();f.wait([match]);f.sweep();
 assert.deepEqual(f.open(),['no-result:31']);
 const a=f.alerts.snapshot().alerts[0];assert.match(a.title,/Woking FC – Yeovil Town/);assert.equal(JSON.parse(a.details).tickets,36);
 const before=f.saves();for(let i=0;i<20;i++)f.sweep();assert.equal(f.saves(),before,'an unchanged problem is not saved again');
 f.wait([]);f.sweep();assert.deepEqual(f.open(),[]);
 f.run('UPDATE platform_alerts SET updated_at=?',[new Date(Date.now()-61000).toISOString()]);
 f.wait([match]);f.sweep();assert.deepEqual(f.open(),['no-result:31']);
});
test('only problems that are over are closed',async()=>{
 const f=await fixture(),r=(key,code,d={})=>f.alerts.report(key,code,key,d);
 f.run("INSERT INTO bets VALUES(1,'accepted'),(2,'won'),(3,'lost')");
 f.run("INSERT INTO bet_selections VALUES(1,1,'pending','1'),(2,1,'won','1'),(3,2,'won','1'),(4,3,'pending','1'),(5,1,'pending','2')");
 for(const id of [1,2,3,4,99])r('selection:'+id,'settlement_unresolved');
 r('held:1','settlement_held');r('held:3','settlement_held');r('identity:1','missing_timeline_identity');
 r('settlement:1','settlement_error');r('settlement:2','settlement_error');
 r('settled-wrong:3','settled_differently',{given:'won'});r('settled-wrong:2','settled_differently',{given:'lost'});
 r('unknown-market:1','unknown_market',{market:'Rezultat Final'});r('unknown-market:8978','unknown_market',{market:'Rez. Final Offside'});
 r('sport:2','unsupported_sport');r('sport:7','unsupported_sport');r('casino:x','casino_review');r('new-tournament:5','new_tournament');
 r('api:Outgoing:GET:a/b','api_failure');r('api:Outgoing:GET:a/c','api_failure');
 f.run("UPDATE platform_alerts SET updated_at=? WHERE issue_key IN ('api:Outgoing:GET:a/b','casino:x','held:1')",[new Date(Date.now()-4*3600000).toISOString()]);
 const before=f.saves();f.sweep();assert.equal(f.saves()-before,1,'all closed in one save');
 assert.deepEqual(f.open(),['api:Outgoing:GET:a/c','casino:x','held:1','new-tournament:5','selection:1','settled-wrong:3','settlement:1','sport:2','unknown-market:8978']);
});
test('a live connection that comes back within a minute is not reported; one that stays down is, once, and closes on return',()=>{
 const source=require('fs').readFileSync('server.js','utf8'),from=source.indexOf('let liveDown=null'),code=source.slice(from,source.indexOf('function connectUpstream(){',from));
 const said=[],timers=[],live=new Function('setTimeout','clearTimeout','reportAnomaly','platformAlerts','state',code.replace(/upstreamConnected/g,'state.on')+'return {liveLost,liveBack};')
  ((fn,ms)=>{assert.equal(ms,60000);const t={fn};timers.push(t);return t;},t=>{if(t)t.fn=null;},key=>said.push('down '+key),{resolve:key=>said.push('back '+key)},{on:false});
 live.liveLost();live.liveLost('retry');assert.equal(timers.length,1);live.liveBack();assert.equal(timers[0].fn,null);assert.deepEqual(said,['back live-socket']);
 live.liveLost();timers[1].fn();live.liveBack();assert.deepEqual(said.slice(1),['down live-socket','back live-socket']);
});
