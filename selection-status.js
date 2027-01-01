'use strict';
const systemBets=require('./system-bets'),{confirm}=require('./manual-check');
// Status and payout of a ticket from the results of its selections.
function outcomeOf(bet,selections,money){
 const done=s=>['won','lost','void','half_won','half_lost'].includes(s.result_status);
 const factor=s=>s.result_status==='won'?Number(s.odd):s.result_status==='void'?1:s.result_status==='half_won'?(Number(s.odd)+1)/2:s.result_status==='half_lost'?0.5:0;
 if(bet.system_size){
  // A system pays its winning lines; one lost leg does not lose the ticket.
  const out=systemBets.settle(selections.map(s=>done(s)?{status:s.result_status,factor:factor(s)}:null),Number(bet.system_size),Number(bet.stake));
  return {status:out?out.status:'accepted',payout:out?out.payout:0};
 }
 const complete=selections.every(done),status=selections.some(s=>s.result_status==='lost')?'lost':complete?(selections.every(s=>s.result_status==='void')?'void':'won'):'accepted';
 return {status,payout:complete&&status!=='lost'?money(Number(bet.stake)*money(selections.reduce((n,s)=>n*factor(s),1))):0};
}
module.exports=function({all,get,run,tx,now,money,check=async()=>[]}){
 if(!all('PRAGMA table_info(bet_selections)').some(c=>c.name==='manual_result'))run('ALTER TABLE bet_selections ADD COLUMN manual_result TEXT');
 function update(betId,selectionId,status,actor,notes=[],confirmed=null,reason=''){
  if(!['won','pending','lost','void','half_won','half_lost'].includes(status))throw Error('Status i pavlefshëm.');
  return tx(()=>{
   const bet=get('SELECT * FROM bets WHERE id=?',[betId]);
   if(!bet||!['pending','accepted','won','lost','void'].includes(bet.status))throw Error('Bileta nuk mund të ndryshohet.');
   const selection=get('SELECT * FROM bet_selections WHERE id=? AND bet_id=?',[selectionId,betId]);
   if(!selection)throw Error('Përzgjedhja nuk u gjet në këtë biletë.');
   run('UPDATE bet_selections SET result_status=?,manual_result=? WHERE id=? AND bet_id=?',[status,status,selectionId,betId]);
   let ticketStatus=bet.status,payout=Number(bet.payout||0),adjustment=0;
   if(bet.status==='pending')confirm({notes,confirmed,payout,adjustment});
   if(bet.status!=='pending'){
    const selections=all('SELECT odd,result_status FROM bet_selections WHERE bet_id=?',[betId]);
    ({status:ticketStatus,payout}=outcomeOf(bet,selections,money));
    adjustment=money(payout-Number(bet.payout||0));
    confirm({notes,confirmed,payout,adjustment});
    if(adjustment){
     const user=get('SELECT balance FROM users WHERE id=?',[bet.user_id]);
     const balance=money(Number(user.balance)+adjustment);
     run('UPDATE users SET balance=? WHERE id=?',[balance,bet.user_id]);
     run('INSERT INTO wallet_transactions(user_id,type,amount,balance_after,bet_id,note) VALUES(?,?,?,?,?,?)',[bet.user_id,adjustment>0?'payout':'adjustment',adjustment,balance,betId,'Manual selection result correction']);
    }
    run('UPDATE bets SET status=?,payout=?,settled_at=? WHERE id=?',[ticketStatus,payout,ticketStatus==='accepted'?null:now(),betId]);
   }
   run('INSERT INTO audit_log(actor_id,action,target_type,target_id,details) VALUES(?,?,?,?,?)',[actor.id,'selection_status_changed','bet_selection',selectionId,JSON.stringify({betId,previous:selection.result_status,status,previousTicketStatus:bet.status,ticketStatus,payout,adjustment,...(reason?{reason}:{}),...(notes.length?{notes}:{})})]);
   return {status,ticketStatus,payout,adjustment};
  });
 }
 function mount(app,guard){app.post('/api/operator/tickets/:id/selections/:selectionId/status',guard,async(req,res)=>{try{const id=Number(req.params.id),leg=Number(req.params.selectionId),reason=String(req.body.reason||'').trim().slice(0,300),notes=await check(id,leg,req.body.status,{role:req.user.role,reason});res.json({ok:true,...update(id,leg,req.body.status,req.user,notes,req.body.confirm,reason)});}catch(e){res.status(e.status||400).json({error:e.message,code:e.code,payout:e.payout});}});}
 return {update,mount};
};
module.exports.outcomeOf=outcomeOf;
