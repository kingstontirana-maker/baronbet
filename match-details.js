'use strict';
// What a person knows about a finished match, checked and written the way the provider writes it.
// Everything beyond the final score is optional: what is left out stays unknown, never zero.
const fail=m=>{throw Object.assign(Error(m),{status:400});};
const blank=v=>v==null||String(v).trim()==='';
const whole=(v,max=30)=>{const n=typeof v==='string'&&v.trim()!==''?Number(v):v;return Number.isInteger(n)&&n>=0&&n<=max?n:null;};
const sum=g=>g.home+g.away;
// Two numbers that belong together, or null when both were left out.
function pair(a,b,max,name){
 if(blank(a)&&blank(b))return null;
 const home=whole(a,max),away=whole(b,max);if(home===null||away===null)fail(name+': shkruaj të dy numrat, ose lëri bosh të dy.');
 return {home,away};
}
function stat(v,max,name){
 const ft=pair(v?.home,v?.away,max,name),ht=pair(v?.halfHome,v?.halfAway,max,name+' në pjesën e parë');
 if(ht&&!ft)fail(name+': shkruaj edhe numrin për gjithë ndeshjen.');
 if(ht&&(ht.home>ft.home||ht.away>ft.away))fail(name+': pjesa e parë nuk mund të ketë më shumë se gjithë ndeshja.');
 return ft&&{ft,ht,sh:ht&&{home:ft.home-ht.home,away:ft.away-ht.away}};
}
// "67", "45+2", "90+4": added time belongs to its own half.
function minute(v){
 const m=String(v).trim().replace(/['’]$/,'').match(/^(\d{1,2})(?:\s*\+\s*(\d{1,2}))?$/),at=m&&+m[1];
 if(!m||at<1||at>90||m[2]&&at!==45&&at!==90)fail('Minuta "'+String(v).slice(0,10)+'" nuk është e saktë. Shkruaje si 67 ose 45+2.');
 return {at:at+(+m[2]||0),half:at<=45?1:2};
}
function goalList(rows,ft,ht){
 if(!Array.isArray(rows)||!rows.some(g=>!blank(g?.team)||!blank(g?.minute)||!blank(g?.player)))return sum(ft)?null:[];
 if(rows.length!==sum(ft))fail('Numri i golave në listë nuk përputhet me rezultatin final.');
 const out=rows.map((g,i)=>{
  const team=String(g?.team??'');if(!['1','2'].includes(team))fail('Zgjidh skuadrën për golin '+(i+1)+'.');
  const when=blank(g.minute)?null:minute(g.minute);if(!when&&!ht)fail('Shkruaj minutën e golit '+(i+1)+' ose rezultatin e pjesës së parë.');
  return {team,minute:when?.at||0,typed:blank(g.minute)?'':String(g.minute).trim(),half:when?.half||(i<sum(ht)?1:2),player:String(g.player??'').trim().slice(0,60)};
 });
 const count=(t,h)=>out.filter(g=>g.team===t&&(!h||g.half===h)).length;
 if(count('1')!==ft.home||count('2')!==ft.away)fail('Golat e skuadrave nuk përputhen me rezultatin final.');
 if(ht&&(count('1',1)!==ht.home||count('2',1)!==ht.away))fail('Golat e pjesës së parë nuk përputhen me rezultatin e pjesës së parë.');
 let last=null;for(const g of out){if(last&&(g.half<last.half||g.half===last.half&&g.minute&&last.minute&&g.minute<last.minute))fail('Shkruaji golat sipas radhës që u shënuan.');last=g.minute||!last||g.half>last.half?g:last;}
 return out;
}
function cornerOrder(text,corners){
 if(blank(text))return null;
 const list=String(text).replace(/[\s,;-]/g,'').split('');if(list.some(c=>c!=='1'&&c!=='2'))fail('Radha e korneve shkruhet vetëm me 1 dhe 2.');
 if(!corners?.ht)fail('Për radhën e korneve duhen edhe kornet e pjesës së parë.');
 const same=(l,g)=>l.filter(c=>c==='1').length===g.home&&l.filter(c=>c==='2').length===g.away;
 if(!same(list,corners.ft)||!same(list.slice(0,sum(corners.ht)),corners.ht))fail('Radha e korneve nuk përputhet me numrin e tyre.');
 return list;
}
function build(body){
 const home=whole(body?.home),away=whole(body?.away);if(home===null||away===null)fail('Shkruaj rezultatin final me numra.');
 const ft={home,away};let ht=pair(body?.halfHome,body?.halfAway,30,'Rezultati i pjesës së parë');
 if(ht&&(ht.home>home||ht.away>away))fail('Rezultati i pjesës së parë nuk mund të jetë më i madh se ai final.');
 const goals=goalList(body.goals,ft,ht);
 // With every goal known, the half-time score is known too.
 if(!ht&&goals)ht={home:goals.filter(g=>g.team==='1'&&g.half===1).length,away:goals.filter(g=>g.team==='2'&&g.half===1).length};
 const corners=stat(body.corners,60,'Kornet'),order=cornerOrder(body.corners?.order,corners);
 const yellow=stat(body.yellow,30,'Kartonët e verdhë'),red=stat(body.red,12,'Kartonët e kuq');
 if(!yellow!==!red)fail('Shkruaj edhe kartonët e verdhë, edhe të kuqtë (0 kur nuk pati).');
 if(yellow&&!yellow.ht!==!red.ht)fail('Për pjesën e parë shkruaj edhe kartonët e verdhë, edhe të kuqtë, ose asnjërin.');
 const cards=yellow&&{ft:{yellow:yellow.ft,red:red.ft},ht:yellow.ht&&{yellow:yellow.ht,red:red.ht}};
 return {ft,ht,goals,corners,order,cards};
}
const row=(type,type_id,team,value,game_status,minute)=>({type,type_id,team,value:String(value),game_status,minute});
const status=half=>half===1?'1':'3',score=g=>g.home+'-'+g.away;
function timeline({ft,ht,goals,corners,order,cards}){
 const out=[];
 (goals||[]).forEach((g,i)=>{out.push(row('Goal','1',g.team,i+1,status(g.half),g.minute?g.minute+':00':''));if(g.player)out.push(row('Scorer','40',g.team,i+1,status(g.half),g.player));});
 (order||[]).forEach((team,i)=>out.push(row('Corner','2',team,i+1,status(i<sum(corners.ht)?1:2),'')));
 if(ht)out.push(row('End of the first half','5','0',0,'2',score(ht)));
 // Totals without an order of events: the rules read them as counts and nothing more.
 if(corners&&!order||cards)out.push({...row('Typed totals','typed','0',0,'255',''),corners:order?null:corners,cards});
 out.push(row('End of the match','6','0',0,'255',score(ft)));
 return out;
}
// The other way round: what the provider sent, as the form shows it. Parts that do not agree with
// themselves are left out, for the person to fill in.
function read(rows){
 if(!Array.isArray(rows)||!rows.length)return null;
 const of=(id,t,h)=>rows.filter(e=>String(e.type_id)===id&&['1','2'].includes(String(e.team))&&(!t||String(e.team)===t)&&(!h||String(e.game_status)==='1')),two=v=>{const m=String(v??'').match(/^(\d+)-(\d+)$/);return m?{home:+m[1],away:+m[2]}:null;};
 const end=rows.filter(e=>String(e.type_id)==='6').pop(),ft=two(end?.minute);if(!ft)return null;
 const when=e=>{const n=Math.max(1,parseInt(e.minute,10)||0),first=String(e.game_status)==='1';return !/^\d/.test(String(e.minute??''))?'':first?n>45?'45+'+(n-45):String(n):n>90?'90+'+(n-90):String(Math.max(46,n));};
 const g=(x,part)=>({home:x.home,away:x.away,...(part?{halfHome:part.home,halfAway:part.away}:{})});
 const count=(id,h)=>({home:of(id,'1',h).length,away:of(id,'2',h).length}),body={home:ft.home,away:ft.away},ht=two(rows.find(e=>String(e.type_id)==='5'&&String(e.game_status)==='2')?.minute);
 const parts=[ht&&{halfHome:ht.home,halfAway:ht.away},
  {goals:of('1').sort((a,b)=>a.value-b.value).map(e=>({team:String(e.team),minute:when(e),player:rows.find(s=>String(s.type_id)==='40'&&String(s.value)===String(e.value)&&String(s.team)===String(e.team))?.minute||''}))},
  of('2').length&&{corners:{...g(count('2'),count('2',1)),order:of('2').sort((a,b)=>a.value-b.value).map(e=>String(e.team)).join(' ')}},
  (of('3').length||of('4').length)&&{yellow:g(count('4'),count('4',1)),red:g(count('3'),count('3',1))}];
 let out=build(body);for(const part of parts)if(part)try{out=build(Object.assign(body,part));}catch(_){for(const k of Object.keys(part))delete body[k];}
 return out;
}
// Which parts the match still lacks.
const missing=d=>['half','goals','corners','order','cards'].filter(k=>!d[k==='half'?'ht':k]);
module.exports={build,timeline,read,missing};
