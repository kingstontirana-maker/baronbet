'use strict';
// Compares every result already given to a selection with the provider's final data, and lists
// the finished matches that are still open. It only reports: a correction is always a person's click.
const DONE=new Set(['won','lost','void','half_won','half_lost']);
const {decided}=require('./settlement-guard');
const PAGE=120,WORKERS=5;
module.exports=function({all,verdict}){
 async function page({days=7,cursor=0}={}){
  days=Math.min(90,Math.max(1,Number(days)||7));cursor=Math.max(0,Number(cursor)||0);
  const rows=all(`SELECT s.*,b.status ticket_status,b.created_at placed_at,b.system_size,u.username FROM bet_selections s JOIN bets b ON b.id=s.bet_id LEFT JOIN users u ON u.id=b.user_id
   WHERE b.status IN ('accepted','won','lost','void') AND s.id>? AND datetime(b.created_at)>=datetime('now',?) ORDER BY s.id LIMIT ?`,[cursor,'-'+days+' days',PAGE]);
  const counts={ok:0,wrong:0,open:0,unproved:0,playing:0},items=[],matches=new Map();
  for(const s of rows){const id=String(s.game_id);if(!matches.has(id))matches.set(id,[]);matches.get(id).push(s);}
  const queue=[...matches.values()];
  await Promise.all(Array.from({length:WORKERS},async()=>{
   for(let own;(own=queue.shift());)for(const s of own){
    let v;try{v=await verdict(s);}catch(_){v={finished:false,reason:'Furnizuesi nuk u përgjigj'};}
    const given=DONE.has(s.result_status),own=given&&v.outcome&&v.outcome.status!==s.result_status?decided(all,s):'',expected=own?null:v.outcome?.status||null;if(own)v={...v,reason:'Vendosur nga Qendra: '+own};
    const kind=expected?(!given?'open':expected===s.result_status?'ok':'wrong'):given?'unproved':v.finished?'open':'playing';
    counts[kind]++;if(kind==='ok'||kind==='playing')continue;
    items.push({kind,betId:Number(s.bet_id),selectionId:Number(s.id),username:s.username||'',match:[s.home_team,s.away_team].filter(Boolean).join(' - '),market:String(s.market||'').trim(),selection:String(s.selection||'').trim(),odd:Number(s.odd),placedAt:s.placed_at,ticketStatus:s.ticket_status,current:s.result_status,expected,manual:!!s.manual_result,score:v.score?v.score.home+'-'+v.score.away:null,half:v.half?v.half.home+'-'+v.half.away:null,reason:expected?'':v.reason||''});
   }
  }));
  items.sort((a,b)=>b.selectionId-a.selectionId);
  return {days,checked:rows.length,counts,items,next:rows.length===PAGE?Number(rows[rows.length-1].id):null};
 }
 function mount(app,guard){app.get('/api/center/settlement-check',guard,async(req,res)=>{try{res.set('Cache-Control','no-store');res.json(await page(req.query));}catch(e){res.status(500).json({error:'Kontrolli i zbardhjes dështoi.'});}});}
 return {page,mount};
};
