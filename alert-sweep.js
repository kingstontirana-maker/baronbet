'use strict';
// Keeps the Center's notifications equal to what is wrong right now: one per finished match without
// a result (the same list as the Problem tab), and closes each one whose problem is over.
const QUIET_MS=3*3600000; // open incidents are written again every hour, so silence this long means it stopped
const COMES_AND_GOES=new Set(['api_failure','settlement_error','settlement_worker_error','internal_error']);
module.exports=function({get,alerts,waiting,known,clock=Date.now}){
 const leg=id=>get('SELECT s.result_status,b.status FROM bet_selections s JOIN bets b ON b.id=s.bet_id WHERE s.id=?',[Number(id)]);
 const settled=id=>{const s=leg(id);return !s||s.result_status!=='pending'||s.status!=='accepted';};
 function over(a,matches){
  const [kind,...rest]=a.issue_key.split(':'),id=rest.join(':');let d={};try{d=JSON.parse(a.details);}catch(_){}
  if(COMES_AND_GOES.has(a.code)&&clock()-Date.parse(a.updated_at)>QUIET_MS)return true;
  switch(kind){
   case 'identity':return true; // reported per bet, even before kick-off; replaced by no-result
   case 'no-result':return !matches.has(id);
   case 'selection':case 'held':case 'score':return settled(id);
   case 'settlement':return get('SELECT status FROM bets WHERE id=?',[Number(id)])?.status!=='accepted';
   case 'settled-wrong':{const s=leg(id);return !s||(!!d.given&&s.result_status!==d.given);} // corrected by hand
   case 'unknown-market':return !!d.market&&known({market_id:id,market:d.market});
   case 'sport':return !get("SELECT 1 x FROM bet_selections s JOIN bets b ON b.id=s.bet_id WHERE b.status='accepted' AND s.result_status='pending' AND s.sport_id=? LIMIT 1",[id]);
  }
  return false;
 }
 return function sweep(){
  const list=waiting(),matches=new Set(list.map(m=>String(m.gameId)));
  for(const m of list)alerts.report('no-result:'+m.gameId,'match_without_result','Ndeshje pa rezultat: '+m.home+' – '+m.away,{gameId:m.gameId,league:m.league,start:m.start||'',tickets:m.tickets});
  alerts.resolveAll(alerts.unresolved().filter(a=>over(a,matches)).map(a=>a.issue_key));
 };
};
Object.assign(module.exports,{QUIET_MS});
