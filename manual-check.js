'use strict';
// A person can settle a ticket by hand, and money moves at once. Before it does, the choice is
// held against the provider's data: refused when the match is still to be played or the data says
// otherwise, and read back with the amount when there is nothing to hold it against.
const {startMs}=require('./stuck-tickets');
const NAMES={won:'fituese',lost:'e humbur',void:'e kthyer',half_won:'gjysmë fituese',half_lost:'gjysmë e humbur'};
const refuse=message=>{throw Object.assign(Error(message),{status:409,code:'RESULT_CONFLICT'});};
module.exports=function({all,verdict,offer,clock=Date.now}){
 const name=s=>[s.home_team,s.away_team].filter(Boolean).join(' – ')+' · '+String(s.market||'').trim()+' · '+String(s.selection||'').trim();
 // What is known about one leg: its proven status, or whether it is still to be played.
 async function look(s){
  let v=null;try{v=await verdict(s);}catch(_){}
  if(v?.outcome)return {status:v.outcome.status,score:v.score||v.half};
  if(v?.finished)return {reason:v.reason};
  let start=null;try{start=startMs(JSON.parse(s.placed_info||'null')?.start);}catch(_){}
  if(start&&start>clock())return {open:'nuk ka nisur ende'};
  let place=null;try{place=await offer(String(s.game_id));}catch(_){}
  if(place==null)return {reason:'furnizuesi nuk u përgjigj tani, ndeshja mund të jetë ende në lojë'};
  return place==='live'?{open:'po luhet ende'}:place==='prematch'?{open:'nuk ka nisur ende'}:{reason:v?.reason||'nuk ka të dhëna'};
 }
 const said=(s,k)=>`Furnizuesi tregon se zgjedhja është ${NAMES[k.status]}${k.score?' ('+k.score.home+'-'+k.score.away+')':''}: ${name(s)}.`;
 // Compares one leg with the wanted status; returns a note when a person has to confirm.
 function compare(s,k,status){
  if(status==='void')return k.open?`Ndeshja ${k.open}: ${name(s)}.`:k.status?k.status==='void'?null:said(s,k):`Pa verifikim nga furnizuesi (${k.reason}): ${name(s)}.`;
  if(k.open)refuse(`Ndeshja ${k.open}, ndaj zgjedhja nuk mund të zbardhet: ${name(s)}.`);
  if(k.status&&k.status!==status)refuse(said(s,k)+' Nuk u ndryshua asgjë.');
  return k.status?null:`Pa verifikim nga furnizuesi (${k.reason}): ${name(s)}.`;
 }
 async function leg(betId,selectionId,status){
  if(!NAMES[status])return [];
  const s=all('SELECT * FROM bet_selections WHERE id=? AND bet_id=?',[selectionId,betId])[0];if(!s)return [];
  return [compare(s,await look(s),status)].filter(Boolean);
 }
 async function ticket(betId,status){
  const bet=all('SELECT system_size FROM bets WHERE id=?',[betId])[0],legs=all('SELECT * FROM bet_selections WHERE bet_id=? ORDER BY id',[betId]);if(!bet||!legs.length)return [];
  const known=await Promise.all(legs.map(look));
  if(status==='won')return legs.map((s,i)=>s.result_status==='void'||bet.system_size&&s.result_status==='lost'&&known[i].status==='lost'?null:compare(s,known[i],NAMES[s.result_status]?s.result_status:'won')).filter(Boolean);
  if(status!=='lost'||!bet.system_size&&known.some(k=>k.status==='lost'))return [];
  const open=known.findIndex(k=>k.open);if(open>=0)refuse(`Ndeshja ${known[open].open}, ndaj bileta nuk mund të zbardhet: ${name(legs[open])}.`);
  if(!bet.system_size&&known.every(k=>k.status))refuse('Furnizuesi tregon se asnjë zgjedhje e kësaj bilete nuk ka humbur. Nuk u ndryshua asgjë.');
  return legs.map((s,i)=>known[i].status?null:compare(s,known[i],'lost')).filter(Boolean);
 }
 return {leg,ticket};
};
// Called once the amount is known and before anything is written.
module.exports.confirm=function({notes,confirmed,payout,adjustment}){
 if(!adjustment||!notes?.length||confirmed!=null&&confirmed!==''&&Number(confirmed)===payout)return;
 throw Object.assign(Error(notes.slice(0,4).join('\n')+`\n\n${adjustment>0?"Do t'i paguhen lojtarit ":"Do t'i hiqen lojtarit "}${Math.abs(adjustment).toFixed(2)} €. Ta vazhdoj?`),{status:409,code:'RESULT_CONFIRM',payout});
};
