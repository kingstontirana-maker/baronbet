'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {describe,parseEvents,scoreVerdict,scoreOf}=require('./ticket-rti');

test('provider events are read with their scorer',()=>{
 const events=parseEvents('1,2,1,333662534,1,09:00;40,2,1,40333662534,1,Alysson Edward;4,1,2,333665567,1,36:00;5,0,0,333667013,2,0-2;3,2,1,333669711,3,55:00;');
 assert.deepEqual(events.map(e=>[e.kind,e.team,e.minute,e.player]),[['goal','away','09:00','Alysson Edward'],['yellow','home','36:00',undefined],['half','','0-2',undefined],['red','away','55:00',undefined]]);
 assert.deepEqual(parseEvents(null),[]);
});
test('a match is described from its first market row, suspended ones included',()=>{
 const row={home_team:'A',away_team:'B',result:'2 - 1',current_minute:'70:01',league_name:'L',result_list:''};
 assert.deepEqual([describe([[{...row,id:1,odd:'1.5'},{...row,id:2,odd:0}]]).score,describe([[{...row,id:1,odd:'1.5'},{...row,id:2,odd:0}]]).markets],['2-1',1]);
 assert.deepEqual([describe([{...row,id:null,odd:null}]).score,describe([{...row,id:null,odd:null}]).markets],['2-1',0]);
 assert.equal(describe([]),null);assert.equal(describe(null),null);assert.equal(scoreOf('6-4 3-2'),null);
});
test('only sports with goals are judged by the score, and a missing score is never a goal',()=>{
 const v=(sportId,placed,now,live=true)=>scoreVerdict({sportId,live,placed:placed&&{score:placed},now:now&&{score:now}});
 assert.equal(v('1','0-0','1-0'),'goal');assert.equal(v('1','1-0','0-0'),'goal','a cancelled goal changes the match too');
 assert.equal(v('1','0-0','0-0'),null);assert.equal(v('4','0-0','0-1'),'goal');assert.equal(v(null,'0-0','0-1'),'goal','unknown sport: the safe side');
 assert.equal(v('2','50-48','52-48'),null);assert.equal(v('5','1-0','1-1'),null);
 assert.equal(v('1','0-0',null),'unknown');assert.equal(v('1',null,null),'unknown');assert.equal(v(null,null,null),null);
 assert.equal(v('1','0-0','1-0',false),null);
});
