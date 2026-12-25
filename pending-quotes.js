'use strict';
const {describe,scoreVerdict,cornerVerdict,cornersOf,cornerScore,isCornerMarket}=require('./ticket-rti');
// Watches pending tickets against the provider. The ticket's own odds are never changed here:
// only the player changes them, by accepting an operator offer. The market price is kept in
// bet_selections.current_odd (0 = market closed) as information for the operator.
// A goal since the ticket was placed, a corner when it plays a corner market, or a closed
// market is handed to onRefuse the first time
// it is seen. A feed that did not answer is neither: it only blocks acceptance meanwhile.
module.exports=function({all,get,run,tx,validateSelections,onRefuse=()=>{},clock=Date.now}){
  if(!all('PRAGMA table_info(bet_selections)').some(c=>c.name==='current_odd'))run('ALTER TABLE bet_selections ADD COLUMN current_odd REAL');
  const active=new Map(),checkedAt=new Map();
  const parse=v=>{try{return v?JSON.parse(v):null;}catch(_){return null;}};
  async function check(id,fresh){
    const legs=all('SELECT id,game_id AS gameId,coef_id AS coefId,market_id AS marketId,market,selection,odd,special_value AS specialValue,acceptance_type AS acceptanceType,sport_id AS sportId,home_team AS home,away_team AS away,placed_info,current_odd FROM bet_selections WHERE bet_id=? ORDER BY id',[id]);
    const result=await validateSelections(legs.map(({placed_info,current_odd,sportId,...s})=>({...s,odd:Number(s.odd)>1?Number(s.odd):1.01})),fresh?{detailMs:0,feedMs:2000}:{detailMs:1000,feedMs:4000});
    checkedAt.set(id,clock());
    if(get('SELECT status FROM bets WHERE id=?',[id])?.status!=='pending')return {invalid:false,closed:false,changes:[],refused:null,current:[],infos:new Map()};
    const changes=[],writes=[],infos=new Map();let invalid=false,closed=null,goal=null,corner=null;
    for(const s of legs){
      const matches=x=>String(x.gameId)===String(s.gameId)&&String(x.coefId||'')===String(s.coefId||'')&&String(x.selection)===String(s.selection);
      const gone=result.invalid.find(matches),changed=result.changed.find(matches),now=describe(result.details?.get(String(s.gameId)));
      const name=[now?.home||s.home,now?.away||s.away].filter(Boolean).join(' – ')||'Ndeshja '+s.gameId;
      const current=gone?(gone.closed?0:null):Number(changed?.newOdd??s.odd);
      if(gone){invalid=true;if(gone.closed)closed??='Tregu u mbyll: '+name+' · '+[s.market,s.selection].filter(Boolean).join(' ');}
      else if(current!==Number(s.odd))changes.push({betId:id,selectionId:Number(s.id),selection:String(s.selection),odd:Number(s.odd),currentOdd:current});
      if(current!==(s.current_odd==null?null:Number(s.current_odd)))writes.push(['UPDATE bet_selections SET current_odd=? WHERE id=?',[current,s.id]]);
      const placed=parse(s.placed_info),live=s.acceptanceType!=='prematch';if(now)infos.set(String(s.gameId),now);
      // Tickets placed before the score was recorded are watched from the first check on.
      const noScore=!placed?.score&&!!now?.score,noCorners=live&&isCornerMarket(s.market)&&!cornersOf(placed)&&!!cornersOf(now);
      const base=noScore?{...now,...(cornersOf(placed)?{events:placed.events}:{})}:noCorners?{...placed,events:now.events}:placed;
      if(noScore||noCorners)writes.push(['UPDATE bet_selections SET placed_info=? WHERE id=?',[JSON.stringify(base),s.id]]);
      const verdict=scoreVerdict({sportId:result.sports?.get(String(s.gameId))??s.sportId,live,placed:base,now}),kicked=cornerVerdict({market:s.market,live,placed:base,now});
      if(verdict==='goal')goal??='Gol pas vendosjes: '+name+' '+placed.score+' → '+now.score+(now.minute?' ('+now.minute+')':'');
      else if(verdict==='unknown'||kicked==='unknown')invalid=true;
      if(kicked==='corner')corner??='Korner pas vendosjes: '+name+' '+cornerScore(cornersOf(base))+' → '+cornerScore(cornersOf(now))+(now.minute?' ('+now.minute+')':'');
    }
    if(writes.length)tx(()=>{for(const w of writes)run(...w);});
    const refused=goal?{kind:'goal',reason:goal}:corner?{kind:'corner',reason:corner}:closed?{kind:'market',reason:closed}:null;
    if(refused)onRefuse(id,refused,infos);
    return {invalid:invalid||!!refused,closed:!!closed,changes,refused,current:result.current,infos};
  }
  // Background checks of the same ticket share one run; a fresh one never reuses older data.
  function quote(id,fresh=false){
    if(fresh)return check(id,true);
    if(!active.has(id)){const work=check(id,false).finally(()=>active.delete(id));active.set(id,work);}
    return active.get(id);
  }
  async function refresh({userId=null,id=null,fresh=false}={}){
    let sql="SELECT id FROM bets WHERE status='pending'";const args=[];
    if(userId!=null){sql+=' AND user_id=?';args.push(userId);}
    if(id!=null){sql+=' AND id=?';args.push(id);}
    const results=await Promise.all(all(sql,args).map(b=>quote(Number(b.id),fresh)));
    return {invalid:results.some(r=>r.invalid),closed:results.some(r=>r.closed),refused:results.find(r=>r.refused)?.refused||null,changes:results.flatMap(r=>r.changes),current:results.flatMap(r=>r.current),infos:results.length===1?results[0].infos:new Map()};
  }
  // Runs without anyone watching: re-checks the tickets no page has refreshed lately.
  let sweeping=false;
  async function sweep(idleMs=1500){
    if(sweeping)return;sweeping=true;
    try{
      const ids=all("SELECT id FROM bets WHERE status='pending'").map(b=>Number(b.id)),pending=new Set(ids);
      for(const id of checkedAt.keys())if(!pending.has(id))checkedAt.delete(id);
      await Promise.allSettled(ids.filter(id=>clock()-(checkedAt.get(id)??-Infinity)>=idleMs).map(id=>quote(id)));
    }finally{sweeping=false;}
  }
  return {refresh,sweep};
};
