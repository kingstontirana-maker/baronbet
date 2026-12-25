'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('fs'),path=require('path'),vm=require('vm');

const source=fs.readFileSync(path.join(__dirname,'public','backoffice.js'),'utf8');
const slice=(from,to)=>source.slice(source.indexOf(from),source.indexOf(to));
const desk=vm.runInNewContext(slice('function operatorTicketKind(','function selectionStatusButtons(')+slice('const DESK_FILTERS=','let operatorDesk=null;')+';({DESK_FILTERS,DESK_DEFAULT_FILTERS,deskPanels,deskMatches,deskMode,deskSpans,deskStatus})');
const odds=vm.runInNewContext(slice('function oddsNow(','function operatorTicketCard(')+';({oddsNow})');
const ticket=(types,extra={})=>({id:7,ticket_code:'T-7',username:'arben',agent_username:'agjent',supermanager_username:'dega',stake:50,potential_win:300,status:'pending',selections:types.map(acceptanceType=>({acceptanceType,home:'Arsenal',away:'Chelsea',league:'Premier League'})),...extra});
const plain=value=>JSON.parse(JSON.stringify(value));

test('every pending ticket lands in exactly one of the default panels, mixed ones in Live',()=>{
 const [prematch,live]=desk.deskPanels(null);
 assert.deepEqual([prematch.mode,live.mode],['prematch','live']);
 for(const [types,mode] of [[['prematch'],'prematch'],[['live'],'live'],[['live','prematch'],'live'],[['unknown'],'live'],[[],'live']]){
  const b=ticket(types);assert.equal(desk.deskMatches(b,prematch),mode==='prematch',types.join());assert.equal(desk.deskMatches(b,live),mode==='live',types.join());
 }
});

test('only filters that are in the panel are applied',()=>{
 const panel=(filters,values)=>({mode:'both',filters,...values}),b=ticket(['prematch','prematch']);
 for(const [key,hit,miss] of [['type',{type:'multi'},{type:'single'}],['stake',{min:'50',max:'50'},{min:'51'}],['owner',{owner:'ARB'},{owner:'tjeter'}],['branch',{branch:'dega'},{branch:'x'}],['code',{code:'t-7'},{code:'t-8'}],['match',{match:'chelsea'},{match:'inter'}],['minWin',{minWin:'300'},{minWin:'301'}],['currency',{currency:'EUR'},{currency:'USD'}]]){
  assert.equal(desk.deskMatches(b,panel([key],hit)),true,key);assert.equal(desk.deskMatches(b,panel([key],miss)),false,key);
  assert.equal(desk.deskMatches(b,panel([],miss)),true,key+' removed from the panel');
 }
 assert.equal(desk.deskMatches(ticket(['live','live','live'],{system_size:2}),panel(['type'],{type:'system'})),true);
 assert.equal(desk.deskMatches(b,panel(['acceptMax','alert'],{acceptMax:'1',alert:'1'})),true,'the group limit and the signal never hide a ticket');
});

test('panels saved by the previous version keep working; damaged ones are repaired',()=>{
 const [old,odd]=desk.deskPanels([{id:'a',name:'VIP',mode:'both',filters:['type','search','type','nope'],search:'arben'},{id:'b',mode:'constructor'},null,'x']);
 assert.deepEqual(plain([old.name,old.mode,old.filters,old.owner]),['VIP','both',['type','owner','rti'],'arben']);
 assert.deepEqual(plain([odd.name,odd.mode,odd.filters]),['Panel','both',['rti']],'RTI reaches panels saved before it existed');
 assert.deepEqual(plain(desk.deskPanels([{id:'a',filters:['type'],rtiKnown:true}])[0].filters),['type'],'a removed RTI stays removed');
 assert.equal(desk.deskPanels([]).length,2);
});

test('filter rows always fill the full width',()=>{
 for(let n=1;n<=Object.keys(desk.DESK_FILTERS).length;n++){
  const spans=desk.deskSpans(n);assert.equal(spans.length,n);assert.equal(spans.reduce((a,b)=>a+b,0)%12,0,n+' filters');
 }
 assert.deepEqual(plain(desk.deskSpans(8)),Array(8).fill(3));assert.deepEqual(plain(desk.deskSpans(5)),[4,4,4,6,6]);
});

test('Latest Tickets shows an open offer as its own status',()=>{
 assert.deepEqual(plain(desk.deskStatus({status:'pending',offer:{status:'pending'}})),['offer','Ofertë']);
 assert.equal(desk.deskStatus({status:'pending',offer:{status:'rejected'}})[0],'pending');
 assert.deepEqual(plain(desk.deskStatus({status:'rejected',rejection:'market'})),['auto','Refuzuar automatikisht']);
 for(const s of ['accepted','won','lost','rejected','cancelled'])assert.equal(desk.deskStatus({status:s})[0],s);
});

test('a moved or closed market is shown beside the odds the player took',()=>{
 const now=(taken,current)=>{const r=odds.oddsNow(taken,current);return r&&r.state+' '+r.text;};
 assert.equal(now(2,1.85),'down ▼ 1.85');assert.equal(now(2,2.2),'up ▲ 2.20');assert.equal(now(2,0),'closed Mbyllur');
 assert.equal(now(2,2),null);assert.equal(now(2,null),null,'not checked yet');
});

test('the card shows the last three of the hierarchy with their counts',()=>{
 const card=vm.runInNewContext("const labels={},can=()=>false,esc=String,date=String,money=String;"+slice('function operatorTicketKind(','function selectionStatusButtons(')+slice('function oddsNow(','// ---- Operator ticket desk')+';operatorTicketCard');
 const chain=['partner','admin','senior','manager','agent','user'].map((role,i)=>({username:role+'X',role,count:6-i}));
 const shown=html=>[...html.matchAll(/<span>(\w+)<\/span><b class="(\w*)">(\d+)<\/b>/g)].map(m=>m[1]+' '+m[3]);
 assert.deepEqual(shown(card(ticket(['live'],{chain}),new Map())),['managerX 3','agentX 2','userX 1']);
 assert.deepEqual(shown(card(ticket(['live'],{chain:chain.slice(-2)}),new Map())),['agentX 2','userX 1']);
});

test('RTI is a button in the corner of the card, only in panels that have it',()=>{
 const esc=v=>String(v??'').replace(/</g,'&lt;'),ctx={esc,labels:{},can:()=>false,date:String,money:String};
 const {operatorTicketCard:card,rtiHtml}=vm.runInNewContext(slice('function operatorTicketKind(','function selectionStatusButtons(')+slice('function oddsNow(','// ---- Operator ticket desk')+';({operatorTicketCard,rtiHtml})',ctx);
 assert.match(card(ticket(['live']),new Map(),Infinity,true),/<button type="button" class="od-rti" data-desk="rti" data-id="7"/);
 assert.doesNotMatch(card(ticket(['live']),new Map()),/od-rti/);
 const info=(score,minute)=>({at:'2026-12-25T15:00:00Z',score,minute,markets:80});
 const html=rtiHtml({id:7,status:'pending',open:true,reason:'',matches:[{gameId:'1',live:true,home:'<b>A',away:'B',league:'L',goal:true,placed:info('0-0','30:00'),now:info('1-0','31:10'),events:[{kind:'goal',team:'home',minute:'31:00',player:'Broja'}],fields:{api_status:'1',nje_fushe_e_re:'x'},legs:[{id:1,market:'Rezultat',selection:'1',odd:2,currentOdd:1.4}],markets:[{market:'Rezultat',option:'1',special:'',odd:1.4,placedOdd:2,mine:true}]}]},true);
 for(const part of ['0-0','1-0','31:10','Gol · Broja','Rezultati ndryshoi','nje_fushe_e_re','2.00','1.40','is-moved'])assert.ok(html.includes(part),part);
 assert.ok(!html.includes('<b>A'),'provider text is escaped');
});
