'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const goal=(home,min,player,detail='Normal Goal')=>({strTimeline:'Goal',strTimelineDetail:detail,strHome:home,intTime:min,strPlayer:player});
const EVENT={idEvent:'5',strSport:'Soccer',strHomeTeam:'Chelsea',strAwayTeam:'Aston Villa',strLeague:'English Premier League',dateEvent:'2026-12-21',intHomeScore:'1',intAwayScore:'2',strStatus:'FT'};
const TIMES=[goal('No','37','Alysson'),goal('No','9','Alysson'),goal('Yes','45','X','Missed Penalty'),goal('Yes','70','McGinn','Own Goal')];
function source(x={}){
 const asked=[],rows=[{home:'Chelsea FC',away:'Aston Villa',league:'Premier League',placed_info:x.start===null?null:JSON.stringify({start:x.start||'2026-12-21 21:00:00'}),placed:'2026-12-20 10:00:00'}];
 const request=async url=>{asked.push(url);if(x.status)return {ok:false,status:x.status};const d=url.includes('timeline')?{timeline:x.timeline??TIMES}:url.includes('stats')?{eventstats:[{strStat:'Corner Kicks',intHome:'4',intAway:'6'}]}:url.includes('searchteams')?{teams:x.teams||null}:url.includes('search')?{event:x.only&&!url.includes(x.only)?null:x.events===undefined?[{...EVENT,...x.event}]:x.events}:{events:x.day||[]};return {ok:true,status:200,json:async()=>d};};
 return {asked,find:()=>require('./match-sources')({all:()=>x.none?[]:rows,key:x.key??'secret-key',request}).find('1')};
}
test('a finished match fills the score, the half, the goals and the corners',async()=>{
 const r=await source().find();assert.equal(r.match.score,'1-2');
 assert.deepEqual(r.match.data,{home:1,away:2,halfHome:0,halfAway:2,goals:[{team:'2',minute:'9',player:'Alysson'},{team:'2',minute:'37',player:'Alysson'},{team:'1',minute:'70',player:''}],corners:{home:4,away:6}},'a missed penalty is no goal and an own goal has no scorer');
 assert.ok(!JSON.stringify(r).includes('secret-key'));
});
test('goals that are not all there are left out',async()=>{const d=(await source({timeline:TIMES.slice(0,2)}).find()).match.data;assert.deepEqual(d,{home:1,away:2,corners:{home:4,away:6}})});
test('extra time, unfinished and unplayed matches never fill the form',async()=>{
 for(const event of [{strStatus:'AET'},{strStatus:'PEN'},{intHomeScoreExtra:'2'},{strStatus:'2H'},{strStatus:'ABD'},{strStatus:''},{intHomeScore:null}]){const m=(await source({event}).find()).match;assert.equal(m.data,null,JSON.stringify(event));assert.ok(m.why);}
});
test('only the same teams around the same day count',async()=>{
 for(const event of [{dateEvent:'2026-12-24'},{strHomeTeam:'Chelsea U21'},{strHomeTeam:'Aston Villa',strAwayTeam:'Chelsea'},{strSport:'Basketball'}])assert.equal((await source({event}).find()).match,null,JSON.stringify(event));
 assert.equal((await source({event:{dateEvent:'2026-12-22'}}).find()).match.score,'1-2');assert.equal((await source({events:null,day:[EVENT]}).find()).match.score,'1-2');
 assert.equal((await source({only:'&d=2026-12-21'}).find()).match.score,'1-2');
 // The source's own name is used only when it is clearly the same team.
 const named=strTeam=>source({only:'_vs_'+strTeam.replace(/ /g,'_'),teams:[{strTeam,strSport:'Soccer'}],event:{strAwayTeam:strTeam}}).find();
 assert.equal((await named('Aston de Villa')).match?.score,'1-2');assert.equal((await named('Leeds United')).match,null);
 assert.equal((await source({start:null}).find()).match.score,'1-2');assert.equal((await source({start:null,event:{dateEvent:'2026-12-01'}}).find()).match,null);
 assert.equal((await source({events:[EVENT,{...EVENT,idEvent:'6',dateEvent:'2026-12-22'}]}).find()).unclear,true);
});
test('without a key nothing is asked; a failing source says so without the key',async()=>{
 const off=source({key:''}),r=await off.find();assert.deepEqual([r.enabled,r.match,off.asked.length],[false,null,0]);
 await assert.rejects(source({status:429}).find(),e=>e.status===429&&!/secret/.test(e.message));await assert.rejects(source({status:403}).find(),/SPORTSDB_KEY/);await assert.rejects(source({none:true}).find(),/nuk u gjet/);
});
