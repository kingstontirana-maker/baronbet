const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const catalog=require('./settlement-catalog'),rules=require('./settlement-markets');
const source=fs.readFileSync('server.js','utf8'),ctx={marketRules:rules};vm.createContext(ctx);
vm.runInContext(source.slice(source.indexOf('function norm('),source.indexOf('let settlementRunning=')),ctx);
const built=catalog.build((sel,m)=>ctx.evaluateSelection(sel,ctx.buildStats(m.timeline,m.score),{finished:true,score:m.score},m.timeline));
test('every settlement rule is explained to the Center',()=>{
 const shown=new Set(catalog.list.flatMap(m=>[...m.names,...(m.live?[m.live]:[])]).map(n=>rules.key(n).replace(/ /g,'')));
 assert.deepEqual(rules.names().filter(n=>!shown.has(n.replace(/ /g,''))),[]);
});
test('the examples are settled by the engine and manual markets are really manual',()=>{
 const open=[];
 for(const m of built.markets){
  if(!m.auto){for(const n of m.names)assert.equal(ctx.marketFamily({market:n,market_id:'1'}).replace(/^(extra_time|penalty_shootout)_winner$/,'unknown'),'unknown',n);continue;}
  assert(m.examples.length,m.names[0]);for(const e of m.examples)if(e.result==='pending')open.push(m.names[0]+' '+e.option);
  assert(m.examples.some(e=>e.result!=='pending'),m.names[0]);
 }
 assert.deepEqual(open,['Shenon Gol Lojtari Torp, Victor','Shenon golin e pare Lojtari Wright, Haji','Shenon golin e fundit Lojtari Welbeck, Danny','Total Kartona Lart 3.5']);
});
test('every name in a shared row, and the live name, is settled by the same engine',()=>{
 for(const m of catalog.list.filter(m=>m.group!=='Pa zbardhje automatike'))for(const n of m.names)assert.notEqual(ctx.marketFamily({market:n,market_id:m.id||'1'}),'unknown',n);
 const seen=new Map(require('./artifacts/settlement-market-analysis.json').markets.map(m=>[rules.key(m.name),m.id]));
 for(const m of catalog.list.filter(m=>m.live)){const id=seen.get(rules.key(m.live));assert(id,m.live);assert.notEqual(ctx.marketFamily({market:m.live,market_id:id}),'unknown',m.live);}
});
