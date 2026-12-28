'use strict';
// Accepted tickets whose match is over but which are still not settled, and why. Watches every
// open selection: a match is over when the provider sent its final result, or when it is gone from
// both the live and the upcoming offer after its start. It only reports; it never settles anything.
const WAIT_MINUTES=10,WORKERS=4,RECHECK_MS=10*60000,MATCH_MS=150*60000;
// One ticket appears once its match has been over for WAIT_MINUTES. Read against the current
// statuses, so a ticket settled a moment ago is gone at once.
const LEG=`x.ended_at IS NOT NULL AND datetime(x.ended_at)<=datetime('now','-${WAIT_MINUTES} minutes') AND (s.result_status='pending' OR x.whole=1)`;
const STUCK=`b.status='accepted' AND b.id IN (SELECT s.bet_id FROM stuck_selections x JOIN bet_selections s ON s.id=x.selection_id WHERE ${LEG})`;
const NO_RESULT='Furnizuesi nuk ka dërguar rezultatin final: ndeshja mund të jetë shtyrë ose ndërprerë';

// The provider writes match times in Albanian time.
function startMs(text){
 const m=String(text||'').match(/^(\d{4})-(\d\d)-(\d\d)[ T](\d\d):(\d\d)/);if(!m)return null;
 const utc=Date.UTC(+m[1],m[2]-1,+m[3],+m[4],+m[5]),p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Tirane',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(utc).map(x=>[x.type,x.value]));
 return utc-(Date.UTC(+p.year,p.month-1,+p.day,+p.hour,+p.minute)-utc);
}
function why(sel,v){
 if(sel.whole)return 'Të gjitha zgjedhjet kanë rezultat, por bileta nuk u mbyll: gabim gjatë zbardhjes';
 if(sel.manual_result==='pending')return 'U kthye në pritje me dorë: motori nuk e prek më';
 if(!v)return 'Furnizuesi nuk u përgjigj';
 if(v.outcome)return 'Rezultati dihet, por motori nuk e ka shënuar ende';
 return v.finished||/automatike/.test(v.reason)?v.reason:NO_RESULT;
}

// verdict(sel): what the provider's data says; offer(gameId): 'live', 'prematch', '' (gone) or null (no answer).
module.exports=function({all,run,tx,verdict,offer,clock=Date.now}){
 run('CREATE TABLE IF NOT EXISTS stuck_selections(selection_id INTEGER PRIMARY KEY,seen_live INTEGER NOT NULL DEFAULT 0,ended_at TEXT,exact INTEGER NOT NULL DEFAULT 0,whole INTEGER NOT NULL DEFAULT 0,reason TEXT,score TEXT)');
 const askedAt=new Map();let scanning=false;
 const open=()=>[...all(`SELECT s.*,0 whole FROM bet_selections s JOIN bets b ON b.id=s.bet_id WHERE b.status='accepted' AND s.result_status='pending' ORDER BY s.id`),
  ...all(`SELECT s.*,1 whole FROM bet_selections s JOIN bets b ON b.id=s.bet_id WHERE b.status='accepted' AND s.id=(SELECT MIN(id) FROM bet_selections WHERE bet_id=b.id) AND NOT EXISTS(SELECT 1 FROM bet_selections p WHERE p.bet_id=b.id AND p.result_status='pending')`)];
 async function game(legs,known){
  const start=legs.map(s=>{try{return startMs(JSON.parse(s.placed_info||'null')?.start);}catch(_){return null;}}).find(Boolean),out=[];
  let place;const id=String(legs[0].game_id);
  for(const s of legs){
   const old=known.get(Number(s.id)),row={id:Number(s.id),seen:old?.seen_live||(s.acceptance_type==='live'?1:0),ended:old?.ended_at||null,exact:old?.exact||0,whole:s.whole,reason:old?.reason||null,score:old?.score||null};
   if(!s.whole&&start&&start>clock()&&s.acceptance_type!=='live')continue;
   let v=null;if(!s.whole)try{v=await verdict(s);}catch(_){}
   let over=s.whole||v?.finished?true:null;
   if(over===null){
    // A match already known as gone is asked again only now and then, in case it comes back.
    if(place===undefined){const last=askedAt.get(id);place=old?.ended_at&&last&&clock()-last<RECHECK_MS?null:await offer(id);if(place!==null){askedAt.delete(id);askedAt.set(id,clock());if(askedAt.size>5000)askedAt.delete(askedAt.keys().next().value);}}
    if(place==='live')row.seen=1;
    // Until it is linked to its live match, a prematch match is simply absent while it is played.
    over=place===null?null:place===''&&!(start&&s.acceptance_type!=='live'&&!row.seen&&clock()<start+MATCH_MS);
   }
   if(over===false){row.ended=null;row.exact=0;}
   else if(over&&!row.ended){row.ended=new Date(clock()).toISOString();row.exact=old&&row.seen&&!s.whole?1:0;}
   if(row.ended){row.reason=why(s,v);row.score=v?.score?v.score.home+'-'+v.score.away:null;}else{row.reason=null;row.score=null;}
   out.push(row);
  }
  return out;
 }
 async function scan(){
  if(scanning)return;scanning=true;
  try{
   const legs=open(),known=new Map(all('SELECT * FROM stuck_selections').map(r=>[Number(r.selection_id),r])),matches=new Map(),rows=[];
   for(const s of legs){const id=s.whole?'ticket-'+s.bet_id:String(s.game_id);if(!matches.has(id))matches.set(id,[]);matches.get(id).push(s);}
   const queue=[...matches.values()];
   await Promise.all(Array.from({length:WORKERS},async()=>{for(let own;(own=queue.shift());)try{rows.push(...await game(own,known));}catch(e){console.error('Stuck tickets:',e.message);}}));
   const ids=new Set(legs.map(s=>Number(s.id))),gone=[...known.keys()].filter(id=>!ids.has(id));
   const changed=rows.filter(r=>{const k=known.get(r.id);return !k||Number(k.seen_live)!==r.seen||k.ended_at!==r.ended||Number(k.exact)!==r.exact||Number(k.whole)!==Number(r.whole)||k.reason!==r.reason||k.score!==r.score;});
   if(gone.length||changed.length)tx(()=>{
    for(const id of gone)run('DELETE FROM stuck_selections WHERE selection_id=?',[id]);
    for(const r of changed)run('INSERT OR REPLACE INTO stuck_selections(selection_id,seen_live,ended_at,exact,whole,reason,score) VALUES(?,?,?,?,?,?,?)',[r.id,r.seen,r.ended,r.exact,r.whole,r.reason,r.score]);
   });
  }finally{scanning=false;}
 }
 return {scan};
};
Object.assign(module.exports,{STUCK,LEG,WAIT_MINUTES,startMs});
