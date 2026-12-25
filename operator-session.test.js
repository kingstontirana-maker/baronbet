'use strict';
// An operator is never signed out by time or by a server restart; other staff still are.
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),os=require('os'),path=require('path'),net=require('net'),{spawn}=require('child_process'),{DatabaseSync}=require('node:sqlite');
test('operator sessions renew with use and survive a restart',async t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'euro97-operator-')),file=path.join(dir,'test.db');
  const s=net.createServer();await new Promise(r=>s.listen(0,'127.0.0.1',r));const port=s.address().port;await new Promise(r=>s.close(r));
  const base='http://127.0.0.1:'+port,DAY=86400000;let child,output='';
  const start=async()=>{child=spawn(process.execPath,['server.js'],{cwd:__dirname,env:{...process.env,PORT:String(port),DB_FILE:file,CENTER_PASSWORD:'Test-only-root-917!',DISABLE_UPSTREAM:'true',REVOKE_ALL_SESSIONS_ON_START:''},stdio:['ignore','pipe','pipe']});
    child.stdout.on('data',b=>output+=b);child.stderr.on('data',b=>output+=b);
    for(let i=0;i<150;i++){if(child.exitCode!==null)throw Error(output);try{if((await fetch(base+'/api/health')).ok)return;}catch{}await new Promise(r=>setTimeout(r,100));}throw Error('Startup timeout: '+output);};
  const stop=async()=>{if(child.exitCode===null&&child.signalCode===null){const done=new Promise(r=>child.once('exit',r));child.kill();await done;}
    const lease=file+'.writer-lock';if(fs.existsSync(lease)){const old=new Date(Date.now()-60000);fs.utimesSync(lease,old,old);}};
  t.after(async()=>{await stop();fs.rmSync(dir,{recursive:true,force:true});});
  const api=async(url,token,body,expected=200)=>{const r=await fetch(base+url,{method:body?'POST':'GET',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:body&&JSON.stringify(body)});const d=await r.json();assert.equal(r.status,expected,url+' '+JSON.stringify(d));return d;};
  const login=async(username,password='Fixture-password!')=>(await api('/api/auth/login',null,{username,password})).token;
  const expiry=async token=>Date.parse((await api('/api/sessions',token)).sessions.find(x=>x.current).expires_at)-Date.now();
  await start();
  let root=await login('center','Test-only-root-917!');
  const operator=(await api('/api/accounts',root,{role:'operator',username:'op_t',password:'Fixture-password!',parentId:1},201)).user;
  await api('/api/accounts',root,{role:'partner',username:'partner_t',password:'Fixture-password!',parentId:1},201);
  const token=await login('op_t'),partner=await login('partner_t');
  assert(await expiry(token)>29*DAY);assert(await expiry(partner)<=30*60000);
  await stop();
  const db=new DatabaseSync(file);db.prepare('UPDATE sessions SET expires_at=? WHERE token=?').run(new Date(Date.now()+60000).toISOString(),token);db.close();
  await start();
  await api('/api/me',token);assert(await expiry(token)>29*DAY,'use renews the session');
  await api('/api/me',partner,undefined,401);
  root=await login('center','Test-only-root-917!');
  await api('/api/accounts/'+operator.id+'/logout',root,{});await api('/api/me',token,undefined,401);
  const again=await login('op_t');await api('/api/auth/logout',again,{});await api('/api/me',again,undefined,401);
});
