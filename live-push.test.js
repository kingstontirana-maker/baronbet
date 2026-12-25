'use strict';
// End to end over the provider's live connection: how fast a waiting ticket is refused.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('fs'),os=require('os'),path=require('path'),net=require('net'),http=require('http'),crypto=require('crypto');
const {spawn}=require('child_process'),{Server:WebSocketServer}=require('ws');

test('what the provider pushes refuses waiting tickets in real time',async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'euro97-push-')),games=[201,202,203,204];
 const state=Object.fromEntries(games.map(id=>[id,{score:'0-0',events:'',odd:2,hang:false}]));
 const provider=http.createServer((req,res)=>{
  res.setHeader('Content-Type','application/json');const id=req.url.match(/^\/ajax\/livegame\/(\d+)/)?.[1],g=state[id];
  if(g?.hang)return; // never answers
  res.end(JSON.stringify(g?[{id:id+'01',market_option_id:id+'01',odd:g.odd,market_id:'1',market_option:'Home',market:id==='202'?'Gara e Korneve':'Fulltime Result',home_team:'A',away_team:'B',result:g.score,current_minute:'31:00',result_list:g.events}]:req.url.includes('livegames')?games.map(id=>({id,sport_id:1,current_minute:'10:00',game_api_id:id,league_id:700,league:'L'})):[]));
 });
 const sockets=new Set(),wss=new WebSocketServer({server:provider});
 wss.on('connection',ws=>{sockets.add(ws);ws.send('0'+JSON.stringify({sid:'s',upgrades:[],pingInterval:25000,pingTimeout:20000}));ws.send('40');ws.on('message',m=>{if(String(m)[0]==='2')ws.send('3');});});
 const push=(type,data)=>{for(const ws of sockets)ws.send('42'+JSON.stringify([type,data]));};
 await new Promise(r=>provider.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+provider.address().port;
 const s=net.createServer();await new Promise(r=>s.listen(0,'127.0.0.1',r));const port=s.address().port;await new Promise(r=>s.close(r));
 const child=spawn(process.execPath,['server.js'],{cwd:__dirname,env:{...process.env,PORT:String(port),DB_FILE:path.join(dir,'test.db'),CENTER_PASSWORD:'Test-only-root-917!',DISABLE_UPSTREAM:'false',VBET_BASE:url,LIVE_SOCKET_URL:url},stdio:['ignore','pipe','pipe']});
 let output='';child.stdout.on('data',b=>output+=b);child.stderr.on('data',b=>output+=b);const streams=new AbortController();
 t.after(async()=>{streams.abort();child.kill();await new Promise(r=>child.exitCode!==null?r():child.once('exit',r));for(const ws of sockets)ws.terminate();provider.closeAllConnections();await new Promise(r=>provider.close(r));fs.rmSync(dir,{recursive:true,force:true});});
 const base='http://127.0.0.1:'+port,sleep=n=>new Promise(r=>setTimeout(r,n));
 for(let i=0;i<300;i++){if(child.exitCode!==null)throw Error(output);try{if((await fetch(base+'/api/health')).ok)break;}catch{}await sleep(100);}
 for(let i=0;i<50&&!sockets.size;i++)await sleep(100);assert.ok(sockets.size,'connected to the live provider');
 const api=async(u,token,method='GET',body)=>{const r=await fetch(base+u,{method,headers:{'Content-Type':'application/json','Idempotency-Key':crypto.randomUUID(),...(token?{Authorization:'Bearer '+token}:{})},body:body&&JSON.stringify(body)}),d=await r.json();return {status:r.status,...d};};
 const login=async(username,password='Fixture-password!')=>(await api('/api/auth/login',null,'POST',{username,password})).token;
 const root=await login('center','Test-only-root-917!');let parentId=1,player;
 for(const role of ['partner','admin','senior','manager','agent','user']){player=(await api('/api/accounts',root,'POST',{role,username:role+'_i',password:'Fixture-password!',parentId})).user;parentId=player.id;}
 await api('/api/staff/'+player.id+'/credit',root,'POST',{direction:'credit',amount:500});
 const operator=(await api('/api/accounts',root,'POST',{role:'operator',username:'operator_i',password:'Fixture-password!'})).user;
 await api('/api/center/accounts/'+operator.id+'/permissions',root,'PUT',{permissions:['bets.view','bets.accept']});
 const user=await login('user_i'),op=await login('operator_i'),heard=[];
 const stream=await fetch(base+'/api/notifications/stream?token='+op,{signal:streams.signal});
 (async()=>{const d=new TextDecoder();let b='';for await(const x of stream.body){b+=d.decode(x,{stream:true});let i;while((i=b.indexOf('\n\n'))>=0){const m=b.slice(0,i);b=b.slice(i+2);const type=m.match(/^event: (.*)/)?.[1];if(type)heard.push({type,at:Date.now(),data:JSON.parse(m.match(/data: (.*)/)[1])});}}})().catch(()=>{});
 const place=id=>api('/api/bets',user,'POST',{stake:10,selections:[{gameId:String(id),coefId:id+'01',marketId:'1',selection:'Home',odd:2}]});
 const gone=async(id,from,limit=8000)=>{while(Date.now()-from<limit){const e=heard.find(e=>e.type==='ticket-gone'&&e.data.betId===id);if(e)return e.at-from;await sleep(5);}throw Error('ticket '+id+' still waiting');};
 const took={};

 const a=(await place(201)).betId;await sleep(300);assert.ok(heard.some(e=>e.type==='ticket-new'&&e.data.betId===a),'the operator hears of the ticket');
 // The page still says 0-0; only the push knows about the goal.
 let at=Date.now();push('new-live-game',{id:201,result:'1-0',game_time:'31:05',sport_id:1});took.goal=await gone(a,at);
 const late=await place(201);assert.equal(late.status,409);assert.equal(late.code,'GOAL_JUST_SCORED','the old price is no longer sold');

 const c=(await place(202)).betId;await sleep(300);state[202].events='2,1,1,501,1,31:10;';at=Date.now();push('new-coefs',{coefs:[],game_id:202,current_result:'0-0'});took.corner=await gone(c,at);
 const m=(await place(203)).betId;await sleep(300);state[203].odd=0;at=Date.now();push('new-coefs',{coefs:[],game_id:203,current_result:'0-0'});took.market=await gone(m,at);

 // Without any push, and while another match of the provider hangs, polling still finds it.
 const h=(await place(204)).betId;state[204].hang=true;state[202].events='';const p=(await place(202)).betId;assert.ok(p,'placed while another match hangs');await sleep(500);
 state[202].events='2,1,1,502,1,32:10;';at=Date.now();took.polled=await gone(p,at);
 assert.equal((await api('/api/my-bets/'+h,user).catch(()=>({})))?.bet?.status??'pending','pending');
 console.log('ms',JSON.stringify(took));
 assert.ok(took.goal<300&&took.corner<500&&took.market<500&&took.polled<2500,JSON.stringify(took));
});
