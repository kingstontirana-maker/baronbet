'use strict';
// Tickets are the same when they hold the same events and markets; order and outcome do not
// matter, adding or removing a match does.
function ticketsByCombination(rows){
  const tickets=new Map();
  for(const row of rows){
    if(!tickets.has(Number(row.bet_id)))tickets.set(Number(row.bet_id),{userId:Number(row.user_id),pairs:[]});
    tickets.get(Number(row.bet_id)).pairs.push(JSON.stringify([String(row.game_id),String(row.market_id||row.market||'').trim()]));
  }
  for(const ticket of tickets.values())ticket.key=JSON.stringify(ticket.pairs.sort());
  return tickets;
}
// For each ticket, its line of accounts from the partner down to the player, each with how many
// times that ticket was played by the players under it (for the player: by themselves).
function countTicketChains(rows,accounts){
  const tickets=ticketsByCombination(rows),byId=new Map(accounts.map(a=>[Number(a.id),a])),lines=new Map(),counts=new Map();
  const line=userId=>{
    if(!lines.has(userId)){
      const out=[];let id=userId;
      while(byId.has(id)&&out.length<20&&!out.some(a=>Number(a.id)===id)){const a=byId.get(id);if(a.role==='center')break;out.unshift(a);id=Number(a.business_parent_id??a.parent_id);}
      lines.set(userId,out);
    }
    return lines.get(userId);
  };
  for(const ticket of tickets.values()){
    if(!counts.has(ticket.key))counts.set(ticket.key,new Map());
    const count=counts.get(ticket.key);
    for(const a of line(ticket.userId))count.set(Number(a.id),(count.get(Number(a.id))||0)+1);
  }
  return new Map([...tickets].map(([id,ticket])=>[id,line(ticket.userId).map(a=>({id:Number(a.id),username:a.username,role:a.role,count:counts.get(ticket.key).get(Number(a.id))}))]));
}
function loadTicketChains(tickets,all){
  if(!tickets.length)return new Map();
  // Only tickets that share a match with the listed ones can be the same ticket.
  const ids=tickets.map(b=>Number(b.id)),rows=all(`SELECT b.id AS bet_id,b.user_id,s.game_id,s.market_id,s.market FROM bets b JOIN bet_selections s ON s.bet_id=b.id WHERE b.id IN (SELECT bet_id FROM bet_selections WHERE game_id IN (SELECT game_id FROM bet_selections WHERE bet_id IN (${ids.map(()=>'?').join(',')}))) ORDER BY b.id,s.id`,ids);
  return countTicketChains(rows,all('SELECT id,username,role,parent_id,business_parent_id FROM users'));
}
module.exports={countTicketChains,loadTicketChains};
