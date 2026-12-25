'use strict';
// RTI (real time information): what the provider says about a match. The full provider
// response is kept from the moment a ticket is placed; while the ticket waits, the same data
// is read live and a changed score means a goal since the ticket was placed.
const fs=require('fs'),path=require('path'),zlib=require('zlib');
// Sports where one score change decides a market: football, hockey, floorball, bandy, futsal.
// In basketball, tennis and the like the score moves all the time, so it says nothing there.
const GOAL_SPORTS=new Set(['1','4','7','15','29']);
const EVENTS={1:'goal',2:'corner',3:'red',4:'yellow',5:'half',6:'end',40:'scorer'};
// Fields that belong to one market row; everything else describes the match.
const MARKET_FIELDS=new Set(['id','odd','market_id','market','mainCategory','mainCategoryID','market_option','market_category_id','special_value','nr_of_columns','type_of_column','market_order','market_option_id']);
const text=v=>v==null?'':String(v).trim();
const rowsOf=data=>Array.isArray(data)?data.flat(2).filter(r=>r&&typeof r==='object'):data&&typeof data==='object'?[data]:[];
function scoreOf(value){const m=text(value).match(/^(\d+)\s*[-:]\s*(\d+)$/);return m?m[1]+'-'+m[2]:null;}
function parseEvents(list){
 const events=[],scorers=new Map();
 for(const part of text(list).split(';')){
  const [type,team,count,id,period,...rest]=part.split(',');if(!type)continue;
  const kind=EVENTS[type]||'other',value=rest.join(',').trim();
  // A scorer row repeats the id of its goal behind the prefix "40".
  if(kind==='scorer'){scorers.set(text(id).replace(/^40/,''),value);continue;}
  events.push({kind,type:text(type),team:team==='1'?'home':team==='2'?'away':'',count:Number(count)||0,id:text(id),period:text(period),minute:value});
 }
 return events.map(e=>e.kind==='goal'&&scorers.has(e.id)?{...e,player:scorers.get(e.id)}:e);
}
// The compact form kept in the database for every selection.
function describe(data,at=new Date().toISOString()){
 const rows=rowsOf(data);if(!rows.length)return null;const r=rows[0];
 return {at,home:text(r.home_team),away:text(r.away_team),league:text(r.league_name??r.league),score:scoreOf(r.result),result:text(r.result),minute:text(r.current_minute),status:text(r.api_status),start:text(r.game_date),events:r.result_list==null?null:text(r.result_list),markets:rows.filter(x=>x.id!=null&&Number(x.odd)>1).length};
}
function matchFields(data){const r=rowsOf(data)[0];return r?Object.fromEntries(Object.entries(r).filter(([k,v])=>!MARKET_FIELDS.has(k)&&k!=='result_list'&&v!=null&&text(v)!=='')):{};}
function marketRows(data){return rowsOf(data).filter(r=>r.id!=null).map(r=>({key:[r.market_id,r.market_option_id??r.id,text(r.special_value)].join('|'),id:text(r.id),market:text(r.market),option:text(r.market_option),special:text(r.special_value),odd:Number(r.odd)||0}));}
const parse=value=>{try{return value?JSON.parse(value):null;}catch(_){return null;}};
// 'goal' when the score differs from the one at placement, 'unknown' when it cannot be checked.
function scoreVerdict({sportId,live,placed,now}){
 if(!live)return null;const sport=text(sportId);if(sport&&!GOAL_SPORTS.has(sport))return null;
 if(placed?.score&&now?.score)return placed.score===now.score?null:'goal';
 return placed?.score||sport==='1'?'unknown':null;
}
// Markets decided by corners: "Lart/Poshtë Korne", "Godet kornen e…", "Gara e Korneve", "L/PK 50-60".
const isCornerMarket=market=>/korn|corner|\bl\/pk\b/i.test(text(market));
// Corners the provider lists, or null when its event list is missing for a moment.
function cornersOf(info){
 if(!info||info.events==null||(!info.events&&info.score&&info.score!=='0-0'))return null;
 return parseEvents(info.events).filter(e=>e.kind==='corner');
}
const cornerScore=list=>list?list.filter(c=>c.team==='home').length+'-'+list.filter(c=>c.team==='away').length:null;
// 'corner' when one is listed that was not there at placement; a shorter list is not trusted.
function cornerVerdict({market,live,placed,now}){
 if(!live||!isCornerMarket(market))return null;
 const before=cornersOf(placed),after=cornersOf(now);if(!before||!after)return 'unknown';
 const known=new Set(before.map(c=>c.id)),ids=new Set(after.map(c=>c.id));
 if(after.some(c=>!known.has(c.id)))return 'corner';
 return before.some(c=>!ids.has(c.id))?'unknown':null;
}
// Whether one score has a goal the other does not know yet; a lower score never counts.
function isAhead(a,b){const x=scoreOf(a)?.split('-').map(Number),y=scoreOf(b)?.split('-').map(Number);return !!x&&!!y&&(x[0]>y[0]||x[1]>y[1]);}
// Scores the provider pushes over its live connection, usually before its pages show them.
function createPushedScores({ttlMs=60000,clock=Date.now}={}){
 const known=new Map();
 return {
  set(gameId,value,minute=''){const score=scoreOf(value);if(!score)return;known.delete(gameId);known.set(gameId,{score,minute:text(minute),at:clock()});if(known.size>5000)known.delete(known.keys().next().value);},
  get(gameId){const p=known.get(String(gameId));return p&&clock()-p.at<ttlMs?p:null;},
  // The match as described, moved forward when a pushed goal is not in it yet.
  freshest(gameId,info){const p=this.get(gameId);return info?.score&&p&&isAhead(p.score,info.score)?{...info,score:p.score,result:p.score,minute:p.minute||info.minute}:info;},
  clear(){known.clear();}
 };
}
function createTicketRti({dir,run,all,get}){
 const columns=all('PRAGMA table_info(bet_selections)').map(c=>c.name);
 for(const name of ['placed_info','decided_info'])if(!columns.includes(name))run('ALTER TABLE bet_selections ADD COLUMN '+name+' TEXT');
 const file=(betId,gameId)=>path.join(dir,Number(betId)+'-'+String(gameId).replace(/\D/g,'')+'.json.gz');
 // Inside the placement transaction: the match as the provider described it at that moment.
 function savePlaced(betId,details){
  const at=new Date().toISOString();
  for(const [gameId,data] of details){const info=describe(data,at);if(info)run('UPDATE bet_selections SET placed_info=? WHERE bet_id=? AND game_id=?',[JSON.stringify(info),betId,String(gameId)]);}
 }
 // After it: the complete response, compressed (about 3 KB) and outside the database.
 async function saveSnapshots(betId,details){
  try{await fs.promises.mkdir(dir,{recursive:true});for(const [gameId,data] of details)if(data)await fs.promises.writeFile(file(betId,gameId),zlib.gzipSync(JSON.stringify(data)),{flag:'wx'});}
  catch(e){if(e.code!=='EEXIST')console.error('Ticket snapshot:',e.message);}
 }
 async function snapshot(betId,gameId){try{return JSON.parse(zlib.gunzipSync(await fs.promises.readFile(file(betId,gameId))));}catch(_){return null;}}
 // The match at the moment the ticket was accepted or refused.
 function saveDecided(betId,infos){for(const [gameId,info] of infos||[])if(info)run('UPDATE bet_selections SET decided_info=? WHERE bet_id=? AND game_id=?',[JSON.stringify(info),betId,String(gameId)]);}
 async function read(bet,{matchRows,markets=false,freshest=(_,info)=>info}){
  const legs=all('SELECT id,game_id,market_id,coef_id,market,selection,special_value,odd,current_odd,acceptance_type,home_team,away_team,league,placed_info,decided_info FROM bet_selections WHERE bet_id=? ORDER BY id',[bet.id]);
  const ids=[...new Set(legs.map(s=>String(s.game_id)))],open=['pending','accepted'].includes(bet.status);
  let reason='';if(bet.rejection){const log=get("SELECT details FROM audit_log WHERE target_type='bet' AND target_id=? AND action IN ('ticket_goal_rejected','ticket_corner_rejected','ticket_market_closed_rejected') ORDER BY id DESC LIMIT 1",[bet.id]);reason=parse(log?.details)?.reason||'';}
  const matches=await Promise.all(ids.map(async gameId=>{
   const own=legs.filter(s=>String(s.game_id)===gameId),first=own[0];
   const data=open?await matchRows(gameId).catch(()=>null):null,stored=markets?await snapshot(bet.id,gameId):null;
   const now=freshest(gameId,describe(data)),placed=parse(first.placed_info),decided=parse(first.decided_info),shown=now||decided||placed;
   const out={gameId,live:first.acceptance_type!=='prematch',home:shown?.home||first.home_team||'',away:shown?.away||first.away_team||'',league:shown?.league||first.league||'',placed,decided,now,
    goal:!!(placed?.score&&shown?.score&&placed.score!==shown.score),
    corner:own.some(s=>cornerVerdict({market:s.market,live:s.acceptance_type!=='prematch',placed,now:shown})==='corner'),
    corners:own.some(s=>isCornerMarket(s.market))?{placed:cornerScore(cornersOf(placed)),now:cornerScore(cornersOf(now)),decided:cornerScore(cornersOf(decided))}:null,events:parseEvents(shown?.events),fields:matchFields(data),
    legs:own.map(s=>({id:Number(s.id),market:s.market,selection:s.selection,odd:Number(s.odd),currentOdd:s.current_odd==null?null:Number(s.current_odd)}))};
   if(markets){
    const before=marketRows(stored),after=marketRows(data),nowBy=new Map(after.map(m=>[m.key,m])),known=new Set(before.map(m=>m.key));
    const mine=new Set(own.map(s=>String(s.coef_id||'')).filter(Boolean));
    out.markets=[...before.map(m=>({...m,placedOdd:m.odd,odd:data?nowBy.get(m.key)?.odd??0:null})),...after.filter(m=>!known.has(m.key)).map(m=>({...m,placedOdd:null}))].map(({key,id,...m})=>({...m,mine:mine.has(id)}));
   }
   return out;
  }));
  return {id:Number(bet.id),status:bet.status,rejection:bet.rejection||null,reason,open,matches};
 }
 return {savePlaced,saveSnapshots,saveDecided,snapshot,read};
}
module.exports={createTicketRti,createPushedScores,isAhead,describe,parseEvents,scoreOf,scoreVerdict,cornerVerdict,cornersOf,cornerScore,isCornerMarket,marketRows,GOAL_SPORTS};
