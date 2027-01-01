'use strict';
// A person can settle a ticket by hand, and money moves at once. Before it does, the choice is
// held against the provider's data: refused when the match is still to be played, the data says
// otherwise or the match result can be typed instead, and read back with the amount when there is
// nothing to hold it against. The provider can be wrong, so the Center always has the last word:
// what an operator is refused, the Center does with a written reason.
const {startMs}=require('./stuck-tickets'),systemBets=require('./system-bets');
const NAMES={won:'fituese',lost:'e humbur',void:'e kthyer',half_won:'gjysmë fituese',half_lost:'gjysmë e humbur'};
const refuse=(message,code='RESULT_CONFLICT')=>{throw Object.assign(Error(message),{status:409,code});};
function exception(why,{role,reason}={}){
 if(role!=='center')refuse(why+' Vetëm Qendra mund ta bëjë këtë, me arsye të shkruar.');
 if(String(reason||'').trim().length<5)refuse(why+' Shkruaj arsyen që të vazhdosh.','RESULT_REASON');
}
module.exports=function({all,verdict,offer,typable=()=>false,clock=Date.now}){
 const name=s=>[s.home_team,s.away_team].filter(Boolean).join(' – ')+' · '+String(s.market||'').trim()+' · '+String(s.selection||'').trim();
 // What is known about one leg: its proven status, or whether it is still to be played.
 async function look(s){
  let v=null;try{v=await verdict(s);}catch(_){}
  if(v?.outcome)return {status:v.outcome.status,score:v.score||v.half};
  if(v?.finished)return {reason:v.reason};
  let start=null;try{start=startMs(JSON.parse(s.placed_info||'null')?.start);}catch(_){}
  if(start&&start>clock())return {open:'nuk ka nisur ende',ahead:true};
  let place=null;try{place=await offer(String(s.game_id));}catch(_){}
  if(place==null)return {reason:'furnizuesi nuk u përgjigj tani, ndeshja mund të jetë ende në lojë'};
  return place==='live'?{open:'po luhet ende'}:place==='prematch'?{open:'nuk ka nisur ende',ahead:true}:{reason:v?.reason||'nuk ka të dhëna'};
 }
 const said=(s,k)=>`Furnizuesi tregon se zgjedhja është ${NAMES[k.status]}${k.score?' ('+k.score.home+'-'+k.score.away+')':''}: ${name(s)}.`;
 // Compares one leg with the wanted status; returns a note when a person has to confirm.
 function compare(s,k,status,by){
  if(status==='void'){
   if(k.open)exception(`Ndeshja ${k.open}, ndaj zgjedhja nuk kthehet: ${name(s)}.`,by);
   else if(k.status&&k.status!=='void')exception(said(s,k),by);
   return k.open?`Ndeshja ${k.open}: ${name(s)}.`:k.status?k.status==='void'?null:said(s,k):`Pa verifikim nga furnizuesi (${k.reason}): ${name(s)}.`;
  }
  if(k.open){const why=`Ndeshja ${k.open}, ndaj zgjedhja nuk mund të zbardhet: ${name(s)}.`;exception(why,by);return why;}
  if(k.status&&k.status!==status){exception(said(s,k),by);return said(s,k);}
  // One typed result settles every ticket of the match alike, by the rules of each market.
  if(!k.status&&typable(s))exception(`Kjo ndeshje pret rezultatin: shkruaje te Bileta → Problem dhe zgjedhja zbardhet vetë sipas rregullave: ${name(s)}.`,by);
  return k.status?null:`Pa verifikim nga furnizuesi (${k.reason}): ${name(s)}.`;
 }
 async function leg(betId,selectionId,status,by){
  if(!NAMES[status]&&status!=='pending')return [];
  const s=all('SELECT * FROM bet_selections WHERE id=? AND bet_id=?',[selectionId,betId])[0];if(!s)return [];
  if(status==='pending'){
   if(!NAMES[s.result_status])return [];
   const k=await look(s);if(k.status===s.result_status)exception(`Zgjedhja është zbardhur sipas furnizuesit (${NAMES[k.status]}): ${name(s)}.`,by);
   return [`Zgjedhja kthehet në pritje dhe nuk zbardhet më vetë: ${name(s)}.`];
  }
  return [compare(s,await look(s),status,by)].filter(Boolean);
 }
 async function ticket(betId,status,by){
  const bet=all('SELECT system_size FROM bets WHERE id=?',[betId])[0],legs=all('SELECT * FROM bet_selections WHERE bet_id=? ORDER BY id',[betId]);if(!bet||!legs.length)return [];
  const known=await Promise.all(legs.map(look));
  if(status==='won')return legs.map((s,i)=>s.result_status==='void'||bet.system_size&&s.result_status==='lost'&&known[i].status==='lost'?null:compare(s,known[i],NAMES[s.result_status]?s.result_status:'won',by)).filter(Boolean);
  if(status!=='lost'||!bet.system_size&&known.some(k=>k.status==='lost'))return [];
  const notes=[],against=why=>{exception(why,by);notes.push(why);};
  const open=known.findIndex(k=>k.open);if(open>=0)against(`Ndeshja ${known[open].open}, ndaj bileta nuk mund të zbardhet: ${name(legs[open])}.`);
  // A system whose proven legs already win a line is not lost, whatever the rest did.
  if(bet.system_size&&systemBets.settle(legs.map((s,i)=>{const st=known[i].status||'lost',odd=Number(s.odd);return {status:st,factor:st==='won'?odd:st==='void'?1:st==='half_won'?(odd+1)/2:st==='half_lost'?0.5:0};}),Number(bet.system_size),1)?.status!=='lost')against('Furnizuesi tregon se sistemi ka të paktën një kombinim fitues.');
  if(!bet.system_size&&known.every(k=>k.status))against('Furnizuesi tregon se asnjë zgjedhje e kësaj bilete nuk ka humbur.');
  return [...notes,...legs.map((s,i)=>known[i].status||known[i].open?null:compare(s,known[i],'lost',by))].filter(Boolean);
 }
 // Returning the stake of an accepted ticket is free only before its first match begins.
 async function cancel(betId,by){
  const bet=all('SELECT status FROM bets WHERE id=?',[betId])[0];if(bet?.status!=='accepted')return;
  const legs=all('SELECT * FROM bet_selections WHERE bet_id=? ORDER BY id',[betId]),known=await Promise.all(legs.map(look)),i=known.findIndex(k=>k.status==='lost'),n=i<0?known.findIndex(k=>!k.ahead):i;
  if(n<0)return;const k=known[n],s=legs[n];
  exception((k.status?said(s,k):k.open?`Ndeshja ${k.open}: ${name(s)}.`:`Ndeshja ka nisur ose ka mbaruar: ${name(s)}.`)+' Anulimi do t\'i kthente lojtarit shumën e bastit.',by);
 }
 return {leg,ticket,cancel};
};
// Called once the amount is known and before anything is written.
module.exports.confirm=function({notes,confirmed,payout,adjustment}){
 if(!notes?.length||confirmed!=null&&confirmed!==''&&Number(confirmed)===payout)return;
 throw Object.assign(Error(notes.slice(0,4).join('\n')+`\n\n${!adjustment?'Balanca e lojtarit nuk ndryshon.':(adjustment>0?"Do t'i paguhen lojtarit ":"Do t'i hiqen lojtarit ")+Math.abs(adjustment).toFixed(2)+' €.'} Ta vazhdoj?`),{status:409,code:'RESULT_CONFIRM',payout});
};
