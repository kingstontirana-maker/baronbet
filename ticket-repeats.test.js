const {test}=require('node:test'),assert=require('node:assert/strict');
const {countTicketChains}=require('./ticket-repeats');
const users=[{id:1,username:'root',role:'center'},{id:2,username:'partner',role:'partner',parent_id:1},{id:3,username:'agentA',role:'agent',parent_id:2},{id:4,username:'agentB',role:'agent',parent_id:9,business_parent_id:2},{id:10,username:'u10',role:'user',parent_id:3},{id:20,username:'u20',role:'user',parent_id:4}];
// What the player themselves played: the last account of every line.
const countTicketRepeats=rows=>new Map([...countTicketChains(rows,users)].map(([id,line])=>[id,line.at(-1).count]));
const selection=(bet_id,user_id,game_id='100',choice='1',line='')=>({bet_id,user_id,game_id,market_id:'6575',selection:choice,special_value:line});
test('same event and market count across outcomes and all tickets, independently per user',()=>{
  const counts=countTicketRepeats([selection(1,10),selection(2,10),selection(3,20),selection(4,10),selection(5,10),selection(6,10,'100','2'),selection(7,10,'101')]);
  assert.deepEqual([...counts.values()],[5,5,1,5,5,5,1]);
});
test('adding a match changes the full ticket while order and outcome changes do not',()=>{
  const counts=countTicketRepeats([selection(1,10),selection(1,10,'200'),selection(2,10,'200'),selection(2,10),selection(3,10),selection(4,10,'100','1','0.5'),selection(5,10,'100','1','1.5')]);
  assert.deepEqual([...counts.values()],[2,2,3,3,3]);
});
test('different markets are separate and one ticket counts once per event and market',()=>{
  const other={...selection(3,10),market_id:'6780'};
  const counts=countTicketRepeats([selection(1,10),selection(1,10,'100','2'),selection(2,10),other]);
  assert.deepEqual([...counts.values()],[1,1,1]);
});
test('nine identical tickets followed by a ticket with another match restart at one',()=>{
  const rows=Array.from({length:9},(_,i)=>selection(i+1,10));
  rows.push(selection(10,10),selection(10,10,'200'));
  const counts=countTicketRepeats(rows);
  for(let id=1;id<=9;id++)assert.equal(counts.get(id),9);
  assert.equal(counts.get(10),1);
});
test('every account above the player counts the same ticket across all its players',()=>{
  const chains=countTicketChains([selection(1,10),selection(2,10),selection(3,20),selection(4,20,'200')],users),line=id=>chains.get(id).map(a=>a.username+' '+a.count);
  assert.deepEqual(line(1),['partner 3','agentA 2','u10 2'],'the Center is left out');
  assert.deepEqual(line(3),['partner 3','agentB 1','u20 1']);
  assert.deepEqual(line(4),['partner 1','agentB 1','u20 1']);
});
