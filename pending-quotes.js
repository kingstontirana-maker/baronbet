'use strict';
// Re-quotes pending tickets against the provider. The ticket's own odds are never changed
// here: only the player changes them, by accepting an operator offer. The market price is
// kept in bet_selections.current_odd (0 = market closed) as information for the operator.
// A market seen closed in two checks at least confirmMs apart is handed to onClosed; a feed
// that did not answer never counts as closed.
module.exports=function({all,get,run,tx,validateSelections,onClosed=()=>{},confirmMs=3000,clock=Date.now}){
  if(!all('PRAGMA table_info(bet_selections)').some(c=>c.name==='current_odd'))run('ALTER TABLE bet_selections ADD COLUMN current_odd REAL');
  const active=new Map(),closedSince=new Map(),checkedAt=new Map();
  async function quote(id){
    if(active.has(id))return active.get(id);
    const work=(async()=>{
      const selections=all('SELECT id,game_id AS gameId,coef_id AS coefId,market_id AS marketId,selection,odd,special_value AS specialValue,acceptance_type AS acceptanceType FROM bet_selections WHERE bet_id=? ORDER BY id',[id]);
      const check=await validateSelections(selections.map(s=>({...s,odd:Number(s.odd)>1?Number(s.odd):1.01})));
      const changes=[];let invalid=false,closedPick=null;checkedAt.set(id,clock());
      tx(()=>{
        if(get('SELECT status FROM bets WHERE id=?',[id])?.status!=='pending')return;
        for(const s of selections){
          const matches=x=>String(x.gameId)===String(s.gameId)&&String(x.coefId||'')===String(s.coefId||'')&&String(x.selection)===String(s.selection);
          const gone=check.invalid.find(matches),closed=!!gone,changed=check.changed.find(matches);
          if(gone?.closed)closedPick??=String(s.selection);
          const current=closed?(gone.closed?0:null):Number(changed?.newOdd??s.odd);
          if(closed)invalid=true;
          else if(current!==Number(s.odd))changes.push({betId:id,selectionId:Number(s.id),selection:String(s.selection),odd:Number(s.odd),currentOdd:current});
          run('UPDATE bet_selections SET current_odd=? WHERE id=?',[current,s.id]);
        }
      });
      if(closedPick===null)closedSince.delete(id);
      else if(!closedSince.has(id))closedSince.set(id,clock());
      else if(clock()-closedSince.get(id)>=confirmMs){closedSince.delete(id);onClosed(id,closedPick);}
      return {invalid,changes,closed:closedPick!==null};
    })();
    active.set(id,work);
    try{return await work;}finally{active.delete(id);}
  }
  async function refresh({userId=null,id=null}={}){
    let sql="SELECT id FROM bets WHERE status='pending'";const args=[];
    if(userId!=null){sql+=' AND user_id=?';args.push(userId);}
    if(id!=null){sql+=' AND id=?';args.push(id);}
    const results=await Promise.all(all(sql,args).map(b=>quote(Number(b.id))));
    return {invalid:results.some(r=>r.invalid),closed:results.some(r=>r.closed),changes:results.flatMap(r=>r.changes)};
  }
  // Runs without anyone watching: re-checks the tickets no page has refreshed lately.
  let sweeping=false;
  async function sweep(idleMs=4000){
    if(sweeping)return;sweeping=true;
    try{
      const ids=all("SELECT id FROM bets WHERE status='pending'").map(b=>Number(b.id)),pending=new Set(ids);
      for(const map of [checkedAt,closedSince])for(const id of map.keys())if(!pending.has(id))map.delete(id);
      await Promise.allSettled(ids.filter(id=>clock()-(checkedAt.get(id)??-Infinity)>=idleMs).map(quote));
    }finally{sweeping=false;}
  }
  return {refresh,sweep};
};
