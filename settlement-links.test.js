'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const MIN=60000,KICK=Date.parse('2026-12-21T20:00:00Z'); // 21:00 in Albania
async function site(){
 const db=new (await require('sql.js')()).Database(),run=(q,a)=>db.run(q,a),get=(q,a)=>all(q,a)[0]||null,all=(q,a=[])=>{const s=db.prepare(q);s.bind(a);const r=[];while(s.step())r.push(s.getAsObject());s.free();return r;};
 run("CREATE TABLE bets(id INTEGER,status TEXT,created_at TEXT);CREATE TABLE bet_selections(id INTEGER PRIMARY KEY,bet_id INTEGER,game_id TEXT,home_team TEXT,away_team TEXT,league TEXT,market TEXT,sport_id TEXT,result_status TEXT DEFAULT 'pending',manual_result TEXT,placed_info TEXT,game_api_id TEXT,acceptance_type TEXT);CREATE TABLE event_identities(game_id TEXT,api_id TEXT);CREATE TABLE live_matches(live_id TEXT,start TEXT)");
 const alerts=require('./platform-alerts')({run,get,all,tx:f=>f(),now:()=>new Date().toISOString()}),s={t:KICK+30*MIN,rows:{},alerts,run,all};let n=0;
 s.bet=(game,x={})=>{const id=++n;run('INSERT INTO bets VALUES(?,?,?)',[id,x.status||'accepted',x.placed||'2026-12-21 10:00:00']);run('INSERT INTO bet_selections(bet_id,game_id,home_team,away_team,market,sport_id,manual_result,placed_info,game_api_id,acceptance_type) VALUES(?,?,?,?,?,?,?,?,?,?)',[id,game,'A'+game,'B',x.market||'1X2',x.sport||'1',x.manual||null,x.start===null?null:JSON.stringify({start:x.start||'2026-12-21 21:00:00'}),x.api||'',x.live?'live':'prematch']);};
 const links=require('./settlement-links')({all,numbers:id=>({ids:['1','live'].includes(id)?['1','live']:[id]}),timeline:async id=>{if(s.rows[id]==='down')throw Error('x');return s.rows[id]??null;},finished:r=>r.includes('end'),auto:l=>l.market==='1X2'?null:'Market pa rregull',alerts,clock:()=>s.t});
 s.look=async()=>{const d=await links.run();return Object.fromEntries(d.matches.map(m=>[m.gameId,m.state]));};s.links=links;s.told=()=>alerts.unresolved().map(a=>a.issue_key);return s;
}
test('each match that has begun says whether it settles by itself',async()=>{
 const s=await site();s.bet('1',{api:'10'});s.bet('live',{live:true});s.rows[10]=['corner'];
 s.bet('2');s.bet('3',{api:'30'});s.bet('3',{api:'30',market:'Ofsajd'});s.rows[30]=['goal'];s.bet('4',{api:'40',market:'Ofsajd'});s.rows[40]=['goal'];s.bet('5',{api:'50'});s.bet('12',{api:'50'});s.bet('12',{api:'50',market:'Ofsajd'});s.rows[50]=['goal','end'];s.bet('6',{sport:'2',api:'60'});s.bet('7',{api:'70'});
 s.bet('8',{start:'2026-12-21 23:00:00'});s.bet('9',{start:'2026-12-20 21:00:00'});s.bet('10',{status:'pending'});s.bet('11',{api:'10',manual:'pending'});
 assert.deepEqual(await s.look(),{1:'on',2:'off',3:'part',4:'part',5:'ended',6:'off',7:'wait',11:'part',12:'part'});
 const d=s.links.state();assert.equal(d.later,1);assert.equal(d.matches[0].state,'off','what needs a person comes first');
 const m=d.matches.find(x=>x.gameId==='1');assert.deepEqual([m.tickets,m.bets],[2,2],'prematch and live tickets are one match');assert.match(d.matches.find(x=>x.gameId==='3').reason,/^1 nga 2/);
 assert.deepEqual(s.told().sort(),['link:2','link:6']);
});
test('a match gets time to connect, then is told once and closed when it connects',async()=>{
 const s=await site();s.bet('1');s.t=KICK+2*MIN;assert.deepEqual(await s.look(),{1:'wait'});assert.deepEqual(s.told(),[]);
 s.t=KICK+6*MIN;assert.deepEqual(await s.look(),{1:'off'});await s.look();assert.deepEqual(s.told(),['link:1']);assert.equal(s.all('SELECT occurrences n FROM platform_alerts')[0].n,1);
 s.run("INSERT INTO event_identities VALUES('1','10')");assert.deepEqual(await s.look(),{1:'wait'});assert.deepEqual(s.told(),[]);s.rows[10]=['corner'];assert.deepEqual(await s.look(),{1:'on'});
 s.run("UPDATE bet_selections SET result_status='won'");assert.deepEqual(await s.look(),{});
});
test('connected without any data is trusted only until half-time has passed',async()=>{
 const s=await site();s.bet('1',{api:'10'});for(const r of [[],null,'down']){s.rows[10]=r;s.t=KICK+50*MIN;assert.deepEqual(await s.look(),{1:'wait'});s.t=KICK+61*MIN;assert.deepEqual(await s.look(),{1:'off'});}
 s.t=KICK+5*60*MIN;assert.deepEqual(await s.look(),{});assert.deepEqual(s.told(),[],'from then on it is in the Problem tab');
});
test('a live ticket without a kick-off proves the match has begun',async()=>{
 const s=await site();s.bet('1',{live:true,start:null,placed:'2026-12-21 20:20:00',api:'10'});s.bet('2',{start:null});s.rows[10]=['goal'];assert.deepEqual(await s.look(),{1:'on'});
});
