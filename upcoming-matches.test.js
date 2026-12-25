'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const source=fs.readFileSync('public/euro07.bet/vbet/user/build/main.js','utf8');
const cut=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)));
const ctx=vm.createContext({Intl,Date,esc:String,oddHtml:()=>'',parseOdds:o=>o||{},homeExtras:{main:[],featured:[]}});
vm.runInContext(cut('function upcomingHtml(','function renderSportsHome(')+cut('function feedClock(','function render(data,reset=true)'),ctx);
const game=(id,date,time,more={})=>({id,game_date:date,game_time:time,home_team:'H'+id,away_team:'A'+id,league:'Liga',odd:{1:{odd:2}},...more});
const night=new Date('2026-12-25T22:50:00Z'); // 23:50 in Berlin
test('just before midnight the matches of the next day are listed, in order',()=>{
  const rows=[game(3,'2026-12-27','09:00'),game(2,'2026-12-26','13:30:00'),game(1,'2026-12-25','23:55:00'),game(0,'2026-12-25','23:00:00'),game(4,'2026-12-26','16:00',{current_minute:'12'}),game(5,'2026-12-26','16:00',{league:'Specials'})];
  assert.equal(ctx.upcomingMatches(rows,night).map(g=>g.id).join(),'1,2,3');
  const html=ctx.upcomingHtml(rows,night);assert.match(html,/Sot <span>25-12.*H1.*Nesër <span>26-12.*H2.*27-12.*H3/s);assert.doesNotMatch(html,/H0|H4|H5/);
});
test('a nearly empty feed is filled with the main matches, without repeats',()=>{
  const far=[game(1,'2999-01-01','10:00'),game(7,'2999-01-02','10:00'),game(8,'2999-01-02','10:00',{odd:null})];ctx.homeExtras={main:far,featured:[far[1]]};
  assert.equal(ctx.fillUpcoming([game(1,'2999-01-01','10:00')]).map(g=>g.id).join(),'1,7');
  assert.equal(ctx.fillUpcoming(Array.from({length:30},(_,i)=>game(i+10,'2999-01-01','10:00'))).length,30);
});
