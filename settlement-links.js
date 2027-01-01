'use strict';
// From kick-off on: is every match with open tickets connected to its result, so that the engine
// settles it by itself? It only looks and tells; a match that is not connected gets a notification.
const {startMs}=require('./stuck-tickets');
const MINUTE=60000,GRACE=5*MINUTE,SILENT=60*MINUTE,PLAYING=4*60*MINUTE;
const ORDER={off:0,part:1,wait:2,on:3,ended:4};
// auto(sel): null when the engine settles this bet by itself, otherwise why not.
module.exports=function({all,numbers,timeline,finished,auto,alerts,clock=Date.now}){
 let last={at:null,matches:[],later:0},running=null;
 const info=s=>{try{return JSON.parse(s.placed_info||'null')||{};}catch(_){return {};}};
 const diary=!!all("SELECT 1 x FROM sqlite_master WHERE type='table' AND name='live_matches'")[0];
 const seenLive=ids=>diary?startMs(all(`SELECT start FROM live_matches WHERE live_id IN (${ids.map(()=>'?').join()}) ORDER BY start DESC LIMIT 1`,ids)[0]?.start):null;
 const utc=v=>Date.parse(String(v).replace(' ','T').replace(/(Z|[+-]\d\d:?\d\d)?$/,z=>z||'Z'));
 function groups(){
  const byId=new Map(),out=[];
  for(const s of all("SELECT s.*,b.created_at placed_at FROM bet_selections s JOIN bets b ON b.id=s.bet_id WHERE b.status='accepted' AND s.result_status='pending' ORDER BY s.id")){const id=String(s.game_id);if(!byId.has(id))byId.set(id,[]);byId.get(id).push(s);}
  // The same match may be on tickets under its prematch and its live number.
  while(byId.size){const [id]=byId.keys(),ids=[...new Set([id,...numbers(id).ids])],legs=ids.flatMap(i=>byId.get(i)||[]);ids.forEach(i=>byId.delete(i));out.push({id,ids,legs});}
  return out;
 }
 async function judge({id,ids,legs}){
  const t=clock(),s=legs[0],live=legs.filter(l=>l.acceptance_type==='live'),planned=legs.map(l=>startMs(info(l).start)).find(Boolean);
  // A live ticket proves that the match had begun when it was placed.
  const start=seenLive(ids)||planned||(live.length?Math.min(...live.map(l=>utc(l.placed_at))):null);
  if(!start)return null;if(start>t)return {later:1};if(t>start+PLAYING)return null; // older ones are in the Problem tab
  const m={gameId:id,home:s.home_team,away:s.away_team,league:s.league,start:new Date(start).toISOString(),tickets:new Set(legs.map(l=>l.bet_id)).size,bets:legs.length,hand:[]};
  const hand=new Map();for(const l of legs){const why=l.manual_result==='pending'?'U kthye në pritje me dorë':auto(l);if(why){const key=String(l.market||'').trim()+'|'+why,h=hand.get(key)||{market:String(l.market||'').trim(),why,bets:0};h.bets++;hand.set(key,h);}}
  m.hand=[...hand.values()];const byHand=m.hand.reduce((n,h)=>n+h.bets,0);
  if(legs.every(l=>String(l.sport_id??'1')!=='1'&&String(l.sport_id??'')!==''))return {...m,state:'off',reason:'Ky sport nuk ka zbardhje automatike'};
  const api=all(`SELECT api_id a FROM event_identities WHERE game_id IN (${ids.map(()=>'?').join()}) AND COALESCE(api_id,'')<>''`,ids)[0]?.a||legs.find(l=>l.game_api_id)?.game_api_id;
  if(!api)return t<start+GRACE?{...m,state:'wait',reason:'Sapo filloi: po lidhet'}:{...m,state:'off',reason:'Nuk u gjet te ndeshjet live: nuk zbardhet vetë'};
  let rows=null;try{rows=await timeline(String(api));}catch(_){}
  const events=Array.isArray(rows)&&rows.length>0;
  // Before the first corner, card or goal there is nothing to receive; after half-time there must be.
  if(!events)return t<start+SILENT?{...m,state:'wait',reason:'U lidh, por ende pa asnjë ngjarje nga furnizuesi'}:{...m,state:'off',reason:'U lidh, por furnizuesi nuk po dërgon të dhëna'};
  if(byHand===legs.length)return {...m,state:'part',reason:'Ndeshja është e lidhur, por këto baste vendosen me dorë'};
  const over=finished(rows);
  if(over&&!byHand)return {...m,state:'ended',reason:'Mbaroi: po zbardhet'};
  return byHand?{...m,state:'part',reason:(over?'Mbaroi: ':'')+(legs.length-byHand)+' nga '+legs.length+' baste zbarden vetë, '+byHand+' me dorë'}:{...m,state:'on',reason:'Zbardhet vetë'};
 }
 async function look(){
  const found=[],queue=groups();let later=0;
  await Promise.all(Array.from({length:4},async()=>{for(let g;(g=queue.shift());){const r=await judge(g);if(r?.later)later++;else if(r)found.push(r);}}));
  found.sort((a,b)=>ORDER[a.state]-ORDER[b.state]||(a.start<b.start?1:-1));
  const off=found.filter(m=>m.state==='off'),keys=new Set(off.map(m=>'link:'+m.gameId)),before=new Set(last.matches.filter(m=>m.state==='off').map(m=>m.gameId));
  for(const m of off)if(!before.has(m.gameId))alerts.report('link:'+m.gameId,'match_not_connected','Nuk zbardhet vetë: '+m.home+' – '+m.away,{gameId:m.gameId,league:m.league,tickets:m.tickets,reason:m.reason});
  alerts.resolveAll(alerts.unresolved().filter(a=>a.issue_key.startsWith('link:')&&!keys.has(a.issue_key)).map(a=>a.issue_key));
  last={at:new Date(clock()).toISOString(),matches:found,later};return last;
 }
 const run=()=>running||=look().finally(()=>{running=null;});
 return {run,state:()=>last};
};
