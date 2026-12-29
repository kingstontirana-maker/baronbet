'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('fs'),os=require('os'),path=require('path'),net=require('net'),http=require('http'),crypto=require('crypto');
const {spawn}=require('child_process');

// Settling by hand, as the page does it: the amount is read back before money moves.
const byHand=api=>async(url,token,status)=>{const ask=await api(url,token,'POST',{status},null);if(ask.code!=='RESULT_CONFIRM'){assert(ask.ok,JSON.stringify(ask));return ask;}return api(url,token,'POST',{status,confirm:ask.payout});};
test('ticket integrity: odds, payouts and the live safety delay',async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'euro97-integrity-'));
 // Live provider fixture: one "Home" price per game, movable during the test.
 const feed={down:false,ended:false,suspended:null},corners={111:'2,1,1,501,1,09:00;',112:'2,1,1,501,1,09:00;'},scores={111:'0-0',112:'0-0',108:'0-0',109:'0-0',110:'0-0'},odds={111:2,112:2,108:2,109:2,110:2,105:2,106:2,107:2,100:2,101:1.55,102:1.37,103:1.91,104:3};
 const games=Object.keys(odds).map(id=>({id,current_minute:'10:00',sport_id:scores[id]?1:undefined,game_api_id:id,league_id:700,league:'Fixture League'}));
 const provider=http.createServer((req,res)=>{
  res.setHeader('Content-Type','application/json');
  const detail=req.url.match(/^\/ajax\/livegame\/(\d+)/);
  if(feed.ended&&/^\/ajax\/(?:live|prematch)game\//.test(req.url))return res.end('[]');
  if(detail&&feed.down){res.statusCode=500;return res.end('oops');}
  if(detail&&feed.suspended===detail[1])return res.end(JSON.stringify([{id:null,odd:null,market_id:null,home_team:'A',away_team:'B'}]));
  res.end(JSON.stringify(detail?[{id:detail[1]+'01',market_option_id:detail[1]+'01',odd:odds[detail[1]],market_id:'1',market_option:'Home',market:detail[1]==='111'?'Lart/Poshtë Korne':'Fulltime Result',...(scores[detail[1]]?{home_team:'A'+detail[1],away_team:'B',result:scores[detail[1]],current_minute:'31:00',api_status:1,result_list:scores[detail[1]]==='1-0'?'1,1,1,77,1,31:00;40,1,1,4077,1,Broja;':corners[detail[1]]??''}:{})}]:games));
 });
 await new Promise(r=>provider.listen(0,'127.0.0.1',r));
 const socket=net.createServer();await new Promise(r=>socket.listen(0,'127.0.0.1',r));const port=socket.address().port;await new Promise(r=>socket.close(r));
 const child=spawn(process.execPath,['server.js'],{cwd:__dirname,env:{...process.env,PORT:String(port),DB_FILE:path.join(dir,'test.db'),CENTER_PASSWORD:'Test-only-root-917!',DISABLE_UPSTREAM:'true',VBET_BASE:'http://127.0.0.1:'+provider.address().port,LIVE_ACCEPT_DELAY_SECONDS:'1'},stdio:['ignore','pipe','pipe']});
 let output='';child.stdout.on('data',b=>output+=b);child.stderr.on('data',b=>output+=b);
 t.after(async()=>{child.kill();await new Promise(r=>child.exitCode!==null?r():child.once('exit',r));await new Promise(r=>provider.close(r));fs.rmSync(dir,{recursive:true,force:true});});
 const base='http://127.0.0.1:'+port;
 for(let i=0;i<300;i++){if(child.exitCode!==null)throw Error(output);try{if((await fetch(base+'/api/health')).ok)break;}catch{}await new Promise(r=>setTimeout(r,100));if(i===299)throw Error('Startup timeout: '+output);}
 async function api(url,token,method='GET',body,expected=200){
  const response=await fetch(base+url,{method,headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{}),...(url==='/api/bets'||url.endsWith('/credit')?{'Idempotency-Key':crypto.randomUUID()}:{})},body:body===undefined?undefined:JSON.stringify(body)});
  const data=await response.json();if(expected!==null)assert.equal(response.status,expected,`${method} ${url}: ${JSON.stringify(data)}`);return data;
 }
 const login=async(username,password='Fixture-password!')=>(await api('/api/auth/login',null,'POST',{username,password})).token;
 const root=await login('center','Test-only-root-917!');
 let parentId=1,player;
 for(const role of ['partner','admin','senior','manager','agent','user']){player=(await api('/api/accounts',root,'POST',{role,username:role+'_i',password:'Fixture-password!',parentId},201)).user;parentId=player.id;}
 await api(`/api/staff/${player.id}/credit`,root,'POST',{direction:'credit',amount:500});
 const operator=(await api('/api/accounts',root,'POST',{role:'operator',username:'operator_i',password:'Fixture-password!'},201)).user;
 await api('/api/center/accounts/'+operator.id+'/permissions',root,'PUT',{permissions:['bets.view','bets.accept','bets.settle','bets.offer_odds']});
 const [user,op]=[await login('user_i'),await login('operator_i')];
 const leg=id=>({gameId:String(id),coefId:id+'01',marketId:'1',selection:'Home',odd:odds[id]});
 const place=(ids,stake=10)=>api('/api/bets',user,'POST',{stake,selections:ids.map(leg)});
 const ticket=async id=>(await api('/api/my-bets/'+id,user)).bet;
 const balance=async()=>(await api('/api/me',user)).user.balance;

 await t.test('a moved market never rewrites the ticket; it is accepted at the odds it was placed with',async()=>{
  const {betId}=await place([100]);
  odds[100]=2.5;await new Promise(r=>setTimeout(r,1100)); // background answers are shared for a second
  let b=await ticket(betId);assert.equal(b.status,'pending');assert.equal(b.total_odds,2);assert.equal(b.potential_win,20);
  const listed=(await api('/api/operator/tickets?status=pending',op)).tickets.find(x=>x.id===betId);
  assert.equal(listed.selections[0].currentOdd,2.5,'operator sees the market price');
  await api(`/api/operator/tickets/${betId}/accept`,op,'POST',{});
  b=await ticket(betId);assert.equal(b.status,'accepted');assert.equal(b.total_odds,2);assert.equal(b.potential_win,20);
  odds[100]=2;
 });

 const settled=async(id,ms=20000)=>{const end=Date.now()+ms;for(;;){const b=await ticket(id);if(b.status!=='pending'||Date.now()>end)return b;await new Promise(r=>setTimeout(r,400));}};
 await t.test('a closed or suspended market refuses the waiting ticket by itself',async()=>{
  const before=(await api('/api/me',user)).user;
  for(const [id,close] of [[105,()=>{odds[105]=0;}],[106,()=>{feed.suspended='106';}]]){
   const {betId}=await place([id]);close();
   const b=await settled(betId);assert.equal(b.status,'rejected');assert.equal(b.rejection,'market');
   assert.ok(!(await api('/api/operator/tickets?status=pending',op)).tickets.some(x=>x.id===betId),'gone from the operator panels');
   const latest=(await api('/api/operator/tickets?recent=1',op)).tickets.find(x=>x.id===betId);assert.deepEqual([latest.status,latest.rejection],['rejected','market']);
   for(const q of ['','?status=rejected','?paginated=1'])assert.ok(!(await api('/api/my-bets'+q,user)).bets.some(x=>x.id===betId),'not in My Bets '+q);
  }
  feed.suspended=null;const after=(await api('/api/me',user)).user;
  assert.deepEqual([after.balance,after.reserved_balance],[before.balance,before.reserved_balance],'the stake is free again');
 });

 await t.test('a goal refuses the waiting ticket although market and price stay the same',async()=>{
  const before=(await api('/api/me',user)).user,{betId}=await place([108]);await new Promise(r=>setTimeout(r,300));
  const files=fs.readdirSync(path.join(dir,'ticket-snapshots')).filter(f=>f.startsWith(betId+'-'));assert.deepEqual(files,[betId+'-108.json.gz']);
  let [rti]=(await api('/api/operator/tickets-rti?ids='+betId+'&markets='+betId,op)).tickets;
  assert.deepEqual([rti.matches[0].placed.score,rti.matches[0].now.score,rti.matches[0].goal],['0-0','0-0',false]);
  assert.deepEqual(rti.matches[0].markets.map(m=>[m.option,m.placedOdd,m.odd,m.mine]),[['Home',2,2,true]]);
  scores[108]='1-0';
  const refused=await api('/api/operator/tickets/'+betId+'/accept',op,'POST',{},409);assert.match(refused.error,/Gol pas vendosjes: A108 – B 0-0 → 1-0/);
  const b=await ticket(betId);assert.deepEqual([b.status,b.rejection],['rejected','goal']);
  assert.ok(!(await api('/api/my-bets',user)).bets.some(x=>x.id===betId));
  [rti]=(await api('/api/operator/tickets-rti?ids='+betId,op)).tickets;
  assert.deepEqual([rti.open,rti.matches[0].placed.score,rti.matches[0].decided.score,rti.matches[0].events[0].player],[false,'0-0','1-0','Broja']);assert.match(rti.reason,/Gol pas/);
  const swept=(await place([109])).betId;scores[109]='0-1';const started=Date.now();
  assert.equal((await settled(swept)).rejection,'goal');assert.ok(Date.now()-started<6000,'without anyone pressing anything');
  const offered=(await place([110])).betId,sel=(await ticket(offered)).selections[0];
  await api(`/api/operator/tickets/${offered}/offer`,op,'POST',{offers:[{id:sel.id,odd:1.8}]});scores[110]='1-0';
  await api(`/api/my-bets/${offered}/offer-response`,user,'POST',{accept:true},409);assert.equal((await ticket(offered)).rejection,'goal');
  const after=(await api('/api/me',user)).user;assert.deepEqual([after.balance,after.reservedBalance],[before.balance,before.reservedBalance]);
  await api('/api/operator/tickets-rti?ids='+betId,user,'GET',undefined,403);
  for(const id of [108,109,110])scores[id]='0-0';
 });

 await t.test('a new corner refuses a waiting corner ticket and leaves the others',async()=>{
  const played=(await place([111])).betId,other=(await place([112])).betId;
  for(const id of [111,112])corners[id]=null; // the provider drops its event list for a moment
  await api(`/api/operator/tickets/${played}/accept`,op,'POST',{},409);assert.equal((await ticket(played)).status,'pending');
  for(const id of [111,112])corners[id]='2,1,1,501,1,09:00;2,2,2,502,1,31:00;';
  const refused=await api(`/api/operator/tickets/${played}/accept`,op,'POST',{},409);assert.match(refused.error,/Korner pas vendosjes: A111 – B 1-0 → 1-1/);
  assert.equal((await ticket(played)).rejection,'corner');assert.ok(!(await api('/api/my-bets',user)).bets.some(x=>x.id===played));
  const [rti]=(await api('/api/operator/tickets-rti?ids='+played,op)).tickets;assert.deepEqual([rti.matches[0].corner,rti.matches[0].corners.placed,rti.matches[0].corners.decided],[true,'1-0','1-1']);
  await api(`/api/operator/tickets/${other}/accept`,op,'POST',{});assert.equal((await ticket(other)).status,'accepted');
 });

 await t.test('a provider that does not answer never refuses a ticket',async()=>{
  const {betId}=await place([107]);feed.down=true;
  assert.equal((await settled(betId,9000)).status,'pending');
  feed.down=false;await api(`/api/operator/tickets/${betId}/accept`,op,'POST',{});
  assert.equal((await ticket(betId)).status,'accepted');
 });

 await t.test('a player accepting the Center offer accepts the ticket without a second review',async()=>{
  const {betId}=await place([104]);
  const before=await balance();
  const sel=(await ticket(betId)).selections[0];
  await api(`/api/operator/tickets/${betId}/offer`,op,'POST',{offers:[{id:sel.id,odd:2.5}]});
  const out=await api(`/api/my-bets/${betId}/offer-response`,user,'POST',{accept:true});
  assert.equal(out.status,'accepted');
  const b=await ticket(betId);assert.equal(b.status,'accepted');assert.equal(b.total_odds,2.5);assert.equal(b.potential_win,25);
  assert.equal(await balance(),before-10,'the stake is taken once, at acceptance');
  assert.equal((await api('/api/operator/tickets?status=pending',op)).tickets.some(x=>x.id===betId),false,'nothing left for the Center');
 });
 await t.test('settled payout equals the potential win shown on the ticket',async()=>{
  const {betId,potentialWin,totalOdds}=await place([101,102,103]);
  assert.deepEqual([totalOdds,potentialWin],[4.06,40.6]); // 1.55 x 1.37 x 1.91 = 4.0558...
  await api(`/api/operator/tickets/${betId}/accept`,op,'POST',{});feed.ended=true;
  const before=await balance();
  for(const s of (await ticket(betId)).selections)await byHand(api)(`/api/operator/tickets/${betId}/selections/${s.id}/status`,op,'won');
  const b=await ticket(betId);
  assert.equal(b.status,'won');assert.equal(b.payout,40.6,'not the unrounded 40.56');
  assert.equal(Math.round((await balance()-before)*100)/100,40.6);feed.ended=false;
 });

 await t.test('manual "won" is computed from the selections and refuses a lost leg',async()=>{
  const {betId}=await place([101,102,103]);
  await api(`/api/operator/tickets/${betId}/accept`,op,'POST',{});feed.ended=true;
  const [first]=(await ticket(betId)).selections;
  await byHand(api)(`/api/operator/tickets/${betId}/selections/${first.id}/status`,op,'lost');
  // The selection correction already settled the ticket as lost; a center "won" correction
  // must go through the selections, not overwrite them.
  const refused=await api(`/api/operator/tickets/${betId}/settle`,root,'POST',{status:'won'},400);
  assert.match(refused.error,/përzgjedhje të humbur/);
  await byHand(api)(`/api/operator/tickets/${betId}/selections/${first.id}/status`,op,'pending');
  const settled=await byHand(api)(`/api/operator/tickets/${betId}/settle`,op,'won');
  assert.equal(settled.payout,40.6);
  assert.ok((await ticket(betId)).selections.every(s=>s.result_status==='won'));feed.ended=false;
 });

 await t.test('live tickets are auto-accepted only after the safety delay re-check',async()=>{
  const config=await api('/api/operator/ticket-acceptance',op);
  config.rules.live.enabled=true;
  await api('/api/operator/ticket-acceptance',op,'PUT',{rules:config.rules,version:config.version});
  const waitFor=async(id,status)=>{for(let i=0;i<50;i++){const b=await ticket(id);if(b.status===status)return b;await new Promise(r=>setTimeout(r,100));}return ticket(id);};

  const before=await balance();
  const ok=await place([104]);
  assert.equal(ok.status,'pending','not accepted before the delay');
  assert.equal((await ticket(ok.betId)).status,'pending');
  assert.equal((await waitFor(ok.betId,'accepted')).status,'accepted');
  assert.equal(Math.round((before-await balance())*100)/100,10);

  const scored=await place([108]);scores[108]='1-0'; // the price has not moved yet
  assert.equal((await waitFor(scored.betId,'rejected')).rejection,'goal');

  const moved=await place([104]);
  odds[104]=3.4; // e.g. a goal the feed had not yet suspended
  await new Promise(r=>setTimeout(r,2000));
  assert.equal((await ticket(moved.betId)).status,'pending','moved market goes to the operator');
  const listed=(await api('/api/operator/tickets?status=pending',op)).tickets.find(x=>x.id===moved.betId);
  assert.match(listed.autoReviewReason,/ndryshuan gjatë vonesës/);
 });
});
