'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const links=require('./match-links'),results=require('./match-results'),rules=require('./settlement-markets'),{startMs}=require('./stuck-tickets');
const at=startMs('2026-12-26 16:00:00');
const live=(home,away,extra={})=>({id:9,api_id:77,sport_id:1,current_minute:'01:00',home_team:home,away_team:away,league:'England Premier League',game_date:'2026-12-26',game_time:'16:00:20',...extra});
const find=(home,away,rows,league='Premier League')=>links.findLive({home,away,league,start:at},rows);
test('the live match is recognised under the shorter names the provider uses there',()=>{
 for(const [a,b,c,d] of [['Chelsea FC','Aston Villa','Chelsea','Aston Villa'],['Tottenham Hotspur','AFC Bournemouth','Tottenham','Bournemouth'],['Everton FC','Manchester City','Everton','Man City'],['Newcastle United','Arsenal FC','Newcastle','Arsenal'],['Bodoe/Glimt','Atletico Madrid','Bodo/Glimt','Atletico Madrid'],['Juventus Turin','NEC Nijmegen','Juventus','NEC Nijmegen'],['Real Betis Seville','Getafe CF','Real Betis','Getafe'],['Levante UD','Athletic Bilbao','Levante','Athletic Club'],['Inter Milano','Liverpool FC','Inter','Liverpool'],['FC Famalicao','Académico Viseu','Famalicao','Academico Viseu'],['Sheffield United','West Ham United','Sheff Utd','West Ham'],['SL Benfica','Sporting CP','Benfica','Sporting']])
  assert(find(a,b,[live('Reading','Peterborough'),live(c,d)])?.home_team===c,a+' '+b);
});
test('another team, another kind of team, another time or two candidates are never linked',()=>{
 const no=(rows,h='Everton FC',a='Manchester City',l)=>assert.equal(find(h,a,rows,l),null);
 no([live('Everton','Man Utd')]);no([live('Man City','Everton')]);no([live('Everton U21','Man City U21')]);no([live('Everton (W)','Man City (W)')]);no([live('Everton','Leeds')]);
 no([live('Everton','Man City',{game_time:'19:00:00'})]);no([live('Everton','Man City',{game_date:'2026-12-27'})]);no([live('Everton','Man City'),live('Everton FC','Man City')]);
 no([live('Oud-Heverlee Leuven','Roma')],'Oud-Heverlee Leuven','AS Roma','UEFA Champions League Women');no([live('Bristol City','Leeds United')],'Stoke City','West Ham United');
});
async function site(){
 const SQL=await require('sql.js')(),db=new SQL.Database(),run=(q,a)=>a?db.run(q,a):db.run(q),all=(q,a=[])=>{const s=db.prepare(q);s.bind(a);const r=[];while(s.step())r.push(s.getAsObject());s.free();return r;},get=(q,a)=>all(q,a)[0]||null;
 run(`CREATE TABLE event_identities(game_id TEXT PRIMARY KEY,api_id TEXT NOT NULL,sport_id TEXT);CREATE TABLE audit_log(actor_id INTEGER,action TEXT,target_type TEXT,target_id INTEGER,details TEXT);CREATE TABLE users(id INTEGER,balance REAL);CREATE TABLE wallet_transactions(user_id INTEGER,type TEXT,amount REAL,balance_after REAL,bet_id INTEGER,note TEXT);INSERT INTO users VALUES(1,100);
 CREATE TABLE bets(id INTEGER PRIMARY KEY,user_id INTEGER DEFAULT 1,status TEXT DEFAULT 'accepted',stake REAL DEFAULT 10,payout REAL,settled_at TEXT,system_size INTEGER,created_at TEXT DEFAULT '2026-12-25 22:00:00');
 CREATE TABLE bet_selections(id INTEGER PRIMARY KEY,bet_id INTEGER,game_id TEXT,home_team TEXT,away_team TEXT,league TEXT,market TEXT,market_id TEXT DEFAULT '1',selection TEXT,special_value TEXT,odd REAL DEFAULT 2,sport_id TEXT DEFAULT '1',acceptance_type TEXT DEFAULT 'prematch',result_status TEXT DEFAULT 'pending',manual_result TEXT,placed_info TEXT,event_time TEXT,game_api_id TEXT DEFAULT '')`);
 const tx=f=>f(),now=()=>new Date().toISOString(),world={time:at+60000};
 const linker=links({all,get,run,tx,clock:()=>world.time}),results_=results({all,get,run,tx,now,evaluate:(...a)=>world.ctx.evaluateTyped(...a),needs:s=>world.ctx.selectionNeeds(s)});
 require('./stuck-tickets')({all,run,tx,verdict:async()=>null,offer:async()=>null});
 const leg=(id,market,selection,game='pre',extra='')=>{run('INSERT INTO bets(id) VALUES(?)',[id]);run('INSERT INTO bet_selections(id,bet_id,game_id,home_team,away_team,league,market,selection,placed_info) VALUES(?,?,?,?,?,?,?,?,?)',[id,id,game,'Everton FC','Manchester City','Premier League',market,selection,extra||JSON.stringify({start:'2026-12-26 16:00:00'})]);};
 const source=fs.readFileSync('server.js','utf8'),ctx={marketRules:rules,systemBets:require('./system-bets'),matchResults:results_,all,get,run,tx,now,money:n=>Math.round(n*100)/100,console,setInterval,clearInterval};vm.createContext(ctx);world.ctx=ctx;
 vm.runInContext(source.slice(source.indexOf('const TIMELINE_TTL_MS'),source.indexOf('// ---- Euro07 real-time live feed ----')),ctx);ctx.fetchFinalGame=async()=>null;
 return {run,all,get,leg,world,linker,results:results_,ctx};
}
test('an open prematch ticket takes over the result number once its match is live',async()=>{
 const s=await site();s.leg(1,'Rezultat Final','1');
 assert.deepEqual(s.linker.look([live('Everton','Man City',{id:3300001,api_id:15300001})]),['pre']);
 assert.equal(s.get('SELECT api_id FROM event_identities').api_id,'15300001');assert.equal(s.get('SELECT game_api_id FROM bet_selections').game_api_id,'15300001');assert.equal(s.linker.liveId('pre'),'3300001');
 s.world.time+=31000;assert.deepEqual(s.linker.look([live('Everton','Man City',{id:3300002,api_id:15300002})]),[]);
});
test('one typed score settles every ticket it proves, and only those',async()=>{
 const s=await site();s.leg(1,'Rezultat Final','1');s.leg(2,'Gol/JoGol','GG');s.leg(3,'Rezultati Pjesës së Parë','1');s.leg(4,'Total Korne','Lart 8.5');s.leg(5,'Cila Skuadër Shënon Golin e 1rë','1');s.leg(6,'Dopio Shans','1X');s.leg(7,'Total Kartona','Lart 3.5');s.leg(8,'Shenon Gol Lojtari','Barkley, Ross');s.leg(9,'Rezultat Final','1','other');
 assert.throws(()=>s.results.save({id:5},{gameId:'pre',home:2,away:1}),/nuk pret/);
 for(let i=1;i<=9;i++)s.run('INSERT INTO stuck_selections(selection_id,ended_at) VALUES(?,?)',[i,'2026-12-26T18:00:00.000Z']);
 for(const bad of [{home:'',away:1},{home:1.5,away:0},{home:-1,away:0},{home:1,away:0,halfHome:1},{home:1,away:0,halfHome:2,halfAway:0}])assert.throws(()=>s.results.save({id:5},{gameId:'pre',...bad}));
 assert.deepEqual(s.results.waiting().map(m=>[m.gameId,m.tickets]),[['pre',8],['other',1]].sort((a,b)=>s.results.waiting().findIndex(m=>m.gameId===a[0])-s.results.waiting().findIndex(m=>m.gameId===b[0])));
 s.results.save({id:5},{gameId:'pre',home:'2',away:'1',halfHome:'0',halfAway:'0'});await s.ctx.settleAcceptedBets();
 assert.deepEqual(s.all('SELECT status FROM bets ORDER BY id').map(b=>b.status),['won','won','lost','accepted','accepted','won','accepted','accepted','accepted']);
 assert.equal(s.get('SELECT balance FROM users').balance,160);await s.ctx.settleAcceptedBets();assert.equal(s.get('SELECT balance FROM users').balance,160);
});
const stuck=(s,n)=>{for(let i=1;i<=n;i++)s.run('INSERT OR IGNORE INTO stuck_selections(selection_id,ended_at) VALUES(?,?)',[i,'2026-12-26T18:00:00.000Z']);};
const FULL={gameId:'pre',home:2,away:1,halfHome:1,halfAway:0,goals:[{team:'1',minute:'23',player:'Barkley, Ross'},{team:'2',minute:'52'},{team:'1',minute:'90+3'}],corners:{home:6,away:4,halfHome:2,halfAway:3,order:'1 2 2 1 2 1 1 1 2 1'},yellow:{home:1,away:3,halfHome:0,halfAway:1},red:{home:0,away:0,halfHome:0,halfAway:0}};
const LEGS=[['Rezultat Final','1','won'],['Cila Skuadër Shënon Golin e 1rë','1','won'],['Cila Skuadër Shënon Golin e fundit','2','lost'],['Shenon Gol Lojtari','Barkley, Ross','won'],['Koha e shenimit te Golit 1re (10 minuta)','21-30','won'],['Total Korne','Lart 9.5','won'],['Total Korne Pj1','Lart 5.5','lost'],['Godet kornen e fundit','1','won'],['Rezultat final Korne','2','lost'],['45/90 Korne','2/1','won'],['Total Kartona','Lart 3.5','won'],['Total Kartona Pj1','Lart 1.5','lost'],['Merr Karton te kuq','Jo','won'],['Shenon Gol Lojtari','Dikush, Tjeter',null],['L/PK 50-60','Lart',null]];
test('a match typed with all its data settles goals, scorers, corners and cards',async()=>{
 const s=await site();LEGS.forEach(([m,x],i)=>s.leg(i+1,m,x));stuck(s,LEGS.length);
 const listed=s.results.list()[0];assert.equal(listed.gameId,'pre');assert.equal(listed.needs.order,1);assert.equal(listed.needs.cards,3);assert.deepEqual(listed.players,['Barkley, Ross','Dikush, Tjeter']);
 const plan=s.results.preview(FULL);assert.equal(plan.score,'2-1');assert.deepEqual(plan.bets.map(b=>b.status),LEGS.map(l=>l[2]));
 assert.equal(s.get('SELECT COUNT(*) n FROM match_results').n,0,'a preview writes nothing');assert.equal(s.get('SELECT balance FROM users').balance,100);
 s.results.save({id:5},FULL);await s.ctx.settleAcceptedBets();
 assert.deepEqual(s.all('SELECT status FROM bets ORDER BY id').map(b=>b.status),LEGS.map(l=>l[2]||'accepted'),'the engine does exactly what the preview said');
 assert.deepEqual(s.results.list(),[],'nothing more to type');
});
test('what was not typed stays open, can be added later, and never contradicts a paid bet',async()=>{
 const s=await site();s.leg(1,'Rezultat Final','1');s.leg(2,'Total Korne','Lart 9.5');s.leg(3,'Godet kornen e fundit','1');s.leg(4,'Total Korne Pj1','Lart 3.5');s.leg(5,'Total Kartona','Poshte 1.5');s.leg(6,'L/PG 50-60','Poshte');stuck(s,6);
 const status=()=>s.all('SELECT status FROM bets ORDER BY id').map(b=>b.status),score={gameId:'pre',home:2,away:1};
 assert.deepEqual(s.results.preview(score).bets.map(b=>[b.status,b.missing.join()]),[['won',''],[null,'corners'],[null,'corners,order'],[null,'corners,half'],[null,'cards'],[null,'goals']]);
 s.results.save({id:5},score);await s.ctx.settleAcceptedBets();assert.deepEqual(status(),['won','accepted','accepted','accepted','accepted','accepted']);
 const [m]=s.results.list();assert.equal(m.saved.ft.home,2);assert.deepEqual([...m.missing].sort(),['cards','corners','goals','half','order']);
 assert.throws(()=>s.results.save({id:5},{...score,home:0}),/T-1/);
 // One settled some other way is pointed out and does not stand in the way.
 s.leg(7,'Rezultat Final','2');s.run("UPDATE bet_selections SET result_status='won' WHERE id=7");s.run("UPDATE bets SET status='won' WHERE id=7");assert.deepEqual(s.results.preview(score).conflicts.map(c=>[c.betId,c.given,c.status]),[[7,'won','lost']]);
 // Corners of the whole match only, goals in order but without a minute.
 const more={...score,halfHome:1,halfAway:1,goals:[{team:'1'},{team:'2'},{team:'1'}],corners:{home:6,away:4},yellow:{home:0,away:0},red:{home:0,away:0}};
 s.results.save({id:5},more);await s.ctx.settleAcceptedBets();assert.deepEqual(status().slice(0,6),['won','won','accepted','accepted','won','accepted'],'no order, no half, no minute: those stay open');
 assert.equal(s.get('SELECT balance FROM users').balance,160);
});
test('typed data that cannot be true is refused',async()=>{
 const s=await site();s.leg(1,'Rezultat Final','1');stuck(s,1);const no=(change,why)=>assert.throws(()=>s.results.preview({...FULL,...change}),why);
 no({goals:FULL.goals.slice(1)},/Numri i golave/);no({goals:FULL.goals.map(g=>({...g,team:'1'}))},/skuadrave/);no({goals:[FULL.goals[1],FULL.goals[0],FULL.goals[2]]},/pjesës së parë|radhës/);no({goals:FULL.goals.map((g,i)=>i?g:{...g,minute:'95'})},/Minuta/);
 no({goals:FULL.goals.map((g,i)=>i?g:{...g,team:''})},/Zgjidh/);no({goals:[{...FULL.goals[0]},{team:'2',minute:'80'},{team:'1',minute:'70'}]},/radhës/);no({halfHome:0},/pjesës së parë/);
 no({corners:{home:6}},/dy numrat/);no({corners:{home:6,away:4,halfHome:7,halfAway:0}},/pjesa e parë/);no({corners:{...FULL.corners,order:'12'}},/Radha/);no({corners:{home:6,away:4,order:FULL.corners.order}},/pjesës së parë/);
 no({red:{}},/kartonët/i);no({yellow:{home:1,away:3}},/pjesën e parë/i);no({home:-1},/rezultatin final/);
 // The half-time score follows from the goals.
 assert.equal(s.results.preview({...FULL,halfHome:'',halfAway:''}).half,'1-0');
 // An extra-time minute of the first half belongs to the first half.
 assert.equal(s.results.preview({...FULL,halfHome:'',halfAway:'',goals:FULL.goals.map((g,i)=>i===1?{...g,minute:'45+2'}:g)}).half,'1-1');
});
const T=text=>text.split(' ; ').map(e=>{const [type,team,value,game_status,minute]=e.split('/');return {type,team,value,game_status,minute,type_id:({Goal:'1',Corner:'2','Yellow card':'4','End of the first half':'5','End of the match':'6'})[type]||'40'};});
const famalicao=T('Corner/1/1/1/25:00 ; Corner/1/2/1/36:00 ; Goal/1/1/1/48:00 ; End of the first half/0/0/2/1-0 ; Corner/2/3/3/49:00 ; Corner/2/4/3/58:00 ; Corner/1/5/3/69:00 ; Goal/1/2/3/75:00 ; Goal/2/3/3/79:00 ; Corner/1/6/3/85:00 ; Goal/1/4/3/94:00 ; End of the match/0/0/255/3-1');
const napoli=T('End of the first half/0/0/2/0-0 ; Goal/2/1/3/46:00 ; Goal/1/2/3/52:00 ; Yellow card/1/1/3/73:00 ; Yellow card/2/2/3/92:00 ; End of the match/0/0/255/1-1 ; Yellow card/2/3/3/94:00');
test('markets with a minute in their name settle from the timeline',()=>{
 const run=(timeline,score,half,market,selection,special_value='')=>rules.evaluate({market,selection,special_value,market_id:'7000',acceptance_type:'live',odd:2},{timeline,score,half})?.status||null;
 const f=(m,s,v)=>run(famalicao,{home:3,away:1},{home:1,away:0},m,s,v),n=(m,s,v)=>run(napoli,{home:1,away:1},{home:0,away:0},m,s,v);
 for(const [got,want] of [[f('RF-70Min','1'),'won'],[f('RF-50Min','X'),'lost'],[f('RF-75Min','1'),'won'],[f('RF-79Min','1'),'won'],[f('L/PG 50-60','Lart'),'lost'],[f('L/PG 50-60','Poshte'),'won'],[f('L/PG 75-79','Lart'),null],[f('L/PK 50-60','Lart'),'won'],[f('L/PK 36-48','Lart'),null],
  [f('Goli i Dyte Shenohet perpara min. 50:00','Po'),'lost'],[f('Goli i Dyte i Pritesit perpara min. 70:00','Jo'),'won'],[f('Goli i Dyte i Udhetuesit perpara min. 80:00','Po'),'lost'],[f('Goli i Dyte Shenohet perpara min. 75:00','Po'),null],[f('Goli i Pare Shenohet perpara min. 50:00','Po'),'won'],[f('Shenon me shume korne','2'),'lost'],
  [n('RF-50Min','1'),'lost'],[n('RF-46Min','2'),null],[n('RF-46Min','1'),'lost'],[n('Goli i Pare Shenohet perpara min. 40:00','Po'),'lost'],[n('Lart/Poshtë Kartona','Lart 3.5','3.5'),'lost'],[n('Dopio Shans ne P1','X2'),'won'],[n('L/PK 50-60','Lart'),null],[n('Menyra e Golit te 2-te','Gjuajtje'),null]])assert.equal(got,want);
 assert(rules.dataMissing('Menyra e Golit te 2-te')&&rules.dataMissing('Lart/Poshte Gjuatje per Gol Pritesi')&&!rules.dataMissing('Goli i Pare Shenohet perpara min. 40:00'));
});
test('the bare row the provider keeps after a match is not a match being played',async()=>{
 const source=fs.readFileSync('server.js','utf8'),bare={home_team:'Sutton United',away_team:'Southend United',result:null,current_minute:null,game_api_id:72740996,game_date:'2026-12-28 16:00:00',api_status:null,id:null,odd:null};
 const ask=async answers=>{const ctx={matchLinks:null,encodeURIComponent,proxy:async p=>{const a=answers[/livegame/.test(p)?'live':'prematch'];if(a===null)throw Error('down');return {status:200,text:JSON.stringify(a)};}};vm.createContext(ctx);vm.runInContext(source.slice(source.indexOf('async function matchOffer('),source.indexOf('let settlementRunning=')),ctx);return ctx.matchOffer('3311266');};
 assert.equal(await ask({live:[[bare]],prematch:[]}),'');assert.equal(await ask({live:[[{...bare,current_minute:'45:00',api_status:2}]],prematch:[]}),'live');assert.equal(await ask({live:[[{...bare,id:5}]],prematch:[]}),'live');
 assert.equal(await ask({live:[[bare]],prematch:[[{id:'584302423',game_id:'3311266'}]]}),'prematch');assert.equal(await ask({live:[],prematch:null}),null);assert.equal(await ask({live:[],prematch:[]}),'');
});
