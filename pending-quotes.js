'use strict';
const {describe,scoreVerdict,cornerVerdict,cornersOf,cornerScore,isCornerMarket,isAhead}=require('./ticket-rti');
// Watches pending tickets against the provider. The ticket's own odds are never changed here:
// only the player changes them, by accepting an operator offer. The market price is kept in
// bet_selections.current_odd (0 = market closed) as information for the operator.
// A goal since the ticket was placed, a corner when it plays a corner market, or a closed
// market is handed to onRefuse the first time
// it is seen. pushed holds the scores the provider sends by itself; push() acts on them at once. A feed that did not answer is neither: it only blocks acceptance meanwhile.
module.exports=function({all,get,run,tx,validateSelections,onRefuse=()=>{},pushed={get:()=>null,freshest:(_,info)=>info},sportOf=()=>null,clock=Date.now}){
  if(!all('PRAGMA table_info(bet_selections)').some(c=>c.name==='current_odd'))run('ALTER TABLE bet_selections ADD COLUMN current_odd REAL');
  const active=new Map(),checkedAt=new Map();
  const parse=v=>{try{return v?JSON.parse(v):null;}catch(_){return null;}};
  const goalReason=(name,placed,now)=>'Gol pas vendosjes: '+name+' '+placed.score+' → '+now.score+(now.minute?' ('+now.minute+')':'');
  async function check(id,fresh){
    const legs=all('SELECT id,game_id AS gameId,coef_id AS coefId,market_id AS marketId,market,selection,odd,special_value AS specialValue,acceptance_type AS acceptanceType,sport_id AS sportId,home_team AS home,away_team AS away,placed_info,current_odd FROM bet_selections WHERE bet_id=? ORDER BY id',[id]);
    const result=await validateSelections(legs.map(({placed_info,current_odd,sportId,...s})=>({...s,odd:Number(s.odd)>1?Number(s.odd):1.01})),fresh?{detailMs:0,feedMs:2000}:{detailMs:700,feedMs:4000});
    checkedAt.set(id,clock());
    if(get('SELECT status FROM bets WHERE id=?',[id])?.status!=='pending')return {invalid:false,closed:false,changes:[],refused:null,current:[],infos:new Map()};
    const changes=[],prices=[],writes=[],infos=new Map();let invalid=false,closed=null,goal=null,corner=null;
    for(const s of legs){
      const matches=x=>String(x.gameId)===String(s.gameId)&&String(x.coefId||'')===String(s.coefId||'')&&String(x.selection)===String(s.selection);
      const gone=result.invalid.find(matches),changed=result.changed.find(matches),now=pushed.freshest(String(s.gameId),describe(result.details?.get(String(s.gameId))));
      const name=[now?.home||s.home,now?.away||s.away].filter(Boolean).join(' – ')||'Ndeshja '+s.gameId;
      const current=gone?(gone.closed?0:null):Number(changed?.newOdd??s.odd);
      if(gone){invalid=true;if(gone.closed)closed??='Tregu u mbyll: '+name+' · '+[s.market,s.selection].filter(Boolean).join(' ');}
      else if(current!==Number(s.odd))changes.push({betId:id,selectionId:Number(s.id),selection:String(s.selection),odd:Number(s.odd),currentOdd:current});
      if(current!==(s.current_odd==null?null:Number(s.current_odd)))prices.push(['UPDATE bet_selections SET current_odd=? WHERE id=?',[current,s.id]]);
      const placed=parse(s.placed_info),live=s.acceptanceType!=='prematch';if(now)infos.set(String(s.gameId),now);
      // Tickets placed before the score was recorded are watched from the first check on.
      const noScore=!placed?.score&&!!now?.score,noCorners=live&&isCornerMarket(s.market)&&!cornersOf(placed)&&!!cornersOf(now);
      const base=noScore?{...now,...(cornersOf(placed)?{events:placed.events}:{})}:noCorners?{...placed,events:now.events}:placed;
      if(noScore||noCorners)writes.push(['UPDATE bet_selections SET placed_info=? WHERE id=?',[JSON.stringify(base),s.id]]);
      const verdict=scoreVerdict({sportId:result.sports?.get(String(s.gameId))??s.sportId,live,placed:base,now}),kicked=cornerVerdict({market:s.market,live,placed:base,now});
      if(verdict==='goal')goal??=goalReason(name,placed,now);
      else if(verdict==='unknown'||kicked==='unknown')invalid=true;
      if(kicked==='corner')corner??='Korner pas vendosjes: '+name+' '+cornerScore(cornersOf(base))+' → '+cornerScore(cornersOf(now))+(now.minute?' ('+now.minute+')':'');
    }
    // The market price is only information: it is saved with the next real change.
    for(const p of prices)run(...p);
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
  // The provider pushed something about a match: a goal refuses its tickets without asking
  // anyone; anything else (prices, a closed market, a corner) is checked right away.
  const rechecks=new Map();
  function recheck(id){
    if(rechecks.has(id)){rechecks.set(id,true);return;}
    rechecks.set(id,false);quote(id,true).catch(()=>{}).finally(()=>{const again=rechecks.get(id);rechecks.delete(id);if(again)recheck(id);});
  }
  function push(gameId){
    gameId=String(gameId);const p=pushed.get(gameId);
    const legs=all("SELECT s.bet_id AS betId,s.sport_id AS sportId,s.acceptance_type AS type,s.home_team AS home,s.away_team AS away,s.placed_info FROM bet_selections s JOIN bets b ON b.id=s.bet_id WHERE s.game_id=? AND b.status='pending'",[gameId]);
    for(const id of new Set(legs.map(s=>Number(s.betId)))){
      const s=legs.find(x=>Number(x.betId)===id),placed=parse(s.placed_info),now=p&&placed&&{...placed,at:new Date(clock()).toISOString(),score:p.score,result:p.score,minute:p.minute||''};
      if(now&&isAhead(now.score,placed.score)&&scoreVerdict({sportId:s.sportId??sportOf(gameId),live:s.type!=='prematch',placed,now})==='goal'){
        const name=[placed.home||s.home,placed.away||s.away].filter(Boolean).join(' – ')||'Ndeshja '+gameId;
        onRefuse(id,{kind:'goal',reason:goalReason(name,placed,now)},new Map([[gameId,now]]));
      }else recheck(id);
    }
    return legs.length>0;
  }
  // Runs without anyone watching. Live tickets are due first; one slow match holds up nobody.
  async function sweep(liveMs=800,prematchMs=2500){
    const rows=all("SELECT b.id,EXISTS(SELECT 1 FROM bet_selections s WHERE s.bet_id=b.id AND s.acceptance_type<>'prematch') AS live FROM bets b WHERE b.status='pending'"),pending=new Set(rows.map(b=>Number(b.id)));
    for(const id of checkedAt.keys())if(!pending.has(id))checkedAt.delete(id);
    await Promise.allSettled(rows.filter(b=>!active.has(Number(b.id))&&clock()-(checkedAt.get(Number(b.id))??-Infinity)>=(Number(b.live)?liveMs:prematchMs)).map(b=>quote(Number(b.id))));
  }
  return {refresh,sweep,push};
};
