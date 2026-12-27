'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),vm=require('vm');
const {ticketFilter,mount}=require('./ticket-filters');

async function site(){
 const SQL=await require('sql.js')(),db=new SQL.Database();
 db.run(`CREATE TABLE users(id INTEGER,username TEXT,role TEXT);CREATE TABLE bet_offers(bet_id INTEGER);
 CREATE TABLE bets(id INTEGER,user_id INTEGER,agent_id INTEGER,manager_id INTEGER,supermanager_id INTEGER,senior_id INTEGER,administrator_id INTEGER,partner_id INTEGER,ticket_code TEXT,stake REAL,total_odds REAL,potential_win REAL,payout REAL,status TEXT,accepted_by INTEGER,accepted_at TEXT,rejection TEXT,system_size INTEGER,created_at TEXT,settled_at TEXT);
 CREATE TABLE bet_selections(id INTEGER PRIMARY KEY,bet_id INTEGER,game_id TEXT,home_team TEXT,away_team TEXT,league TEXT,market TEXT,selection TEXT,sport_id TEXT,acceptance_type TEXT);
 INSERT INTO users VALUES(1,'arben','user'),(2,'besa','user'),(3,'agjenti_x','agent'),(4,'agjenti_y','agent'),(5,'partneri','partner');
 INSERT INTO bets VALUES(1,1,3,NULL,NULL,NULL,NULL,5,'T-1',10,2,20,0,'pending',NULL,NULL,NULL,NULL,'2026-12-01 10:00:00',NULL),
 (2,1,3,NULL,NULL,NULL,NULL,5,'T-2',50,3,150,150,'won',9,'2026-12-02',NULL,NULL,'2026-12-02 10:00:00','2026-12-05T10:00:00.000Z'),
 (3,2,4,NULL,NULL,NULL,NULL,5,'T-3',100,6,600,0,'rejected',NULL,NULL,'market',2,'2026-12-03T10:00:00.000Z','2026-12-03T10:01:00.000Z'),
 (4,2,4,NULL,NULL,NULL,NULL,5,'T_4',5,1.5,7.5,0,'accepted',NULL,'2026-12-04',NULL,NULL,'2026-12-04 10:00:00',NULL);
 INSERT INTO bet_offers VALUES(1);
 INSERT INTO bet_selections(bet_id,game_id,home_team,away_team,league,market,selection,sport_id,acceptance_type) VALUES(1,'a','Tirana','Vllaznia','Superliga','Rezultat Final','1','1','prematch'),
 (2,'b','Arsenal','Chelsea','Premier League','Total Gola','Mbi 2.5',NULL,'live'),(2,'a','Tirana','Vllaznia','Superliga','Rezultat Final','X','1','prematch'),
 (3,'c','Lakers','Bulls','NBA','Fitues','1','2','live'),(3,'d','Nets','Heat','NBA','Fitues','2','2','live'),(3,'e','Suns','Jazz','NBA','Fitues','2','2','live'),(4,'f','Këlcyra','Përmeti','Kategoria e Parë','Të dyja shënojnë','Po','1','prematch')`);
 const all=(q,a=[])=>{const s=db.prepare(q);s.bind(a);const r=[];while(s.step())r.push(s.getAsObject());s.free();return r;},routes={};
 const scopes={center:[1,2,3,4,5],agent:[3,1]};
 mount({get:(url,fn)=>{routes[url]=fn;}},{all,get:(q,a)=>all(q,a)[0],guard:(p,fn)=>{assert.equal(p,'bets.view');return [fn];},scope:(u,c)=>({sql:`${c} IN (${scopes[u.role].map(()=>'?')})`,params:scopes[u.role]})});
 return (query={},role='center',url='/api/admin/bets')=>{let out;routes[url]({user:{role},query},{json:v=>{out=v;}});return out;};
}

test('every filter keeps exactly its own tickets',async()=>{
 const call=await site(),ids=q=>call(q).bets.map(b=>b.id);
 for(const [query,expected] of [
  [{},[4,3,2,1]],[{status:'won'},[2]],[{status:'nope'},[]],[{q:'ARB'},[2,1]],[{q:'t-3'},[3]],[{q:'4'},[4]],[{q:'_'},[4]],[{q:'%'},[]],
  [{branch:'agjenti_x'},[2,1]],[{branch:'partneri'},[4,3,2,1]],[{kind:'prematch'},[4,1]],[{kind:'live'},[3]],[{kind:'mixed'},[2]],
  [{form:'single'},[4,1]],[{form:'multi'},[2]],[{form:'system'},[3]],[{decision:'auto'},[4]],[{decision:'operator'},[2]],[{decision:'autorefused'},[3]],[{decision:'offer'},[1]],
  [{sport:'2'},[3]],[{sport:'1'},[4,2,1]],[{match:'tirana – vllaznia'},[2,1]],[{match:'nba'},[3]],[{match:'kelcyra'},[4]],[{match:'KËLCYRA'},[4]],[{market:'mbi 2.5'},[2]],[{market:'te dyja shenojne'},[4]],
  [{stakeMin:'10',stakeMax:'50'},[2,1]],[{oddsMin:'2,5'},[3,2]],[{winMax:'20'},[4,1]],[{legsMin:'3'},[3]],[{legsMax:'1'},[4,1]],
  [{from:'2026-12-02T00:00:00.000Z',to:'2026-12-03T23:59:59.999Z'},[3,2]],[{dateBy:'settled',from:'2026-12-04T00:00:00.000Z'},[2]],
  [{sort:'old'},[1,2,3,4]],[{sort:'stake'},[3,2,1,4]],[{sort:'win'},[3,2,1,4]],[{sort:'odds'},[3,2,1,4]],[{q:'arben',kind:'mixed',stakeMin:'60'},[]],[{q:['x']},[4,3,2,1]]
 ])assert.deepEqual(ids(query),expected,JSON.stringify(query));
});
test('totals cover all matching tickets while the page holds a part',async()=>{
 const call=await site(),first=call({limit:'3'}),second=call({limit:'3',offset:'3'});
 assert.deepEqual([first.bets.length,first.total,first.stake,first.win,first.payout],[3,4,165,777.5,150]);assert.deepEqual(second.bets.map(b=>b.id),[1]);
 assert.equal(first.bets[1].selections.length,3);assert.equal(first.bets[1].selections[0].home,'Lakers');
 assert.deepEqual([call({q:'zzz'}).total,call({q:'zzz'}).stake],[0,0]);
});
test('a filter never opens other branches, nor reveals who is above',async()=>{
 const call=await site();
 assert.deepEqual(call({},'agent').bets.map(b=>b.id),[2,1]);assert.equal(call({q:'besa'},'agent').total,0);
 assert.equal(call({branch:'partneri'},'agent').total,0);assert.equal(call({branch:'agjenti_x'},'agent').total,2);
 const options=call({},'agent','/api/admin/bets/options');assert.deepEqual(options,{branches:[{username:'agjenti_x',role:'agent'}],leagues:['Superliga','Premier League'],markets:['Rezultat Final','Total Gola'],sports:['1']});
 assert.deepEqual(call({},'center','/api/admin/bets/options').sports,['1','2']);
});
test('damaged filter values are refused',()=>{
 for(const q of [{kind:'constructor'},{form:'x'},{stakeMin:'abc'},{from:'nesër'}])assert.throws(()=>ticketFilter(q,{sql:'1=1',params:[]}),e=>e.status===400,JSON.stringify(q));
 const f=ticketFilter({limit:'99999',offset:'-4',sort:'toString;'},{sql:'1=1',params:[]});assert.deepEqual([f.limit,f.offset],[500,0]);
});
test('named periods and chips of the page',()=>{
 const source=fs.readFileSync(path.join(__dirname,'public','backoffice.js'),'utf8'),page=vm.runInNewContext(source.slice(source.indexOf('const BET_SPORTS='),source.indexOf('async function betsPage('))+';({betPeriod,betChips})');
 const day=(name,from,to)=>Object.values(page.betPeriod(name,from,to,new Date(2026,11,27,15))).map(v=>v&&new Date(v).toLocaleDateString('en-CA'));
 assert.deepEqual([day('today'),day('yesterday'),day('week'),day('lastweek'),day('month'),day('lastmonth')],[['2026-12-27','2026-12-27'],['2026-12-26','2026-12-26'],['2026-12-21','2026-12-27'],['2026-12-14','2026-12-20'],['2026-12-01','2026-12-27'],['2026-11-01','2026-11-30']]);
 assert.deepEqual(day(''),['','']);assert.deepEqual(day('custom','2026-12-03',''),['2026-12-03','']);
 assert.deepEqual([...page.betChips({q:'arb',stakeMin:'10',oddsMin:'2',oddsMax:'3',kind:'live',period:'today',sort:'win'}).map(c=>c.text)],['Vendosur: Sot','Bileta ose lojtari: arb','Lloji: Live','Shuma: nga 10 €','Koeficienti: 2 – 3']);
});
