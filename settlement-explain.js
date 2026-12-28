'use strict';
// Explains one option of one market to the Center: when it wins, loses, is refunded or is
// split in halves. The words are written here; the example results come from the engine.
const rules=require('./settlement-markets');
const {norm,key}=rules;

// ---- A condition in words, with its opposite ----
const and=(a,b)=>({t:a.t+' DHE '+b.t,f:a.f+', OSE '+b.f});
const or=(a,b)=>({t:a.t+', OSE '+b.t,f:a.f+' DHE '+b.f});
const not=c=>({t:c.f,f:c.t});
const inScope=(c,where)=>where?{t:c.t+where,f:c.f+where}:c;
const PLACE={full:'',first:' në pjesën e parë',second:' në pjesën e dytë'};
const TEAM={'1':'vendasi','2':'mysafiri'},OTHER={'1':'mysafiri','2':'vendasi'};
const side=s=>({'1':'1','x':'x','2':'2',pritesi:'1',barazim:'x',udhetuesi:'2'})[norm(s)];
const yes=s=>['po','gg','g','gol','kg'].includes(norm(s))||norm(s)==='1';
const RESULT={
 goals:{'1':{t:'fiton vendasi',f:'del barazim ose fiton mysafiri'},x:{t:'del barazim',f:'fiton njëra nga skuadrat'},'2':{t:'fiton mysafiri',f:'del barazim ose fiton vendasi'}},
 kornere:{'1':{t:'vendasi ka më shumë kornere',f:'mysafiri ka po aq ose më shumë kornere'},x:{t:'skuadrat kanë numër të barabartë kornerësh',f:'njëra skuadër ka më shumë kornere'},'2':{t:'mysafiri ka më shumë kornere',f:'vendasi ka po aq ose më shumë kornere'}},
 kartona:{'1':{t:'vendasi ka më shumë kartona',f:'mysafiri ka po aq ose më shumë kartona'},x:{t:'skuadrat kanë numër të barabartë kartonash',f:'njëra skuadër ka më shumë kartona'},'2':{t:'mysafiri ka më shumë kartona',f:'vendasi ka po aq ose më shumë kartona'}}
};
const result=(s,unit='goals',where='')=>inScope(RESULT[unit][side(s)],where);
const CHANCE={'1x':{t:'fiton vendasi ose del barazim',f:'fiton mysafiri'},'12':{t:'fiton njëra nga skuadrat',f:'del barazim'},'2x':{t:'fiton mysafiri ose del barazim',f:'fiton vendasi'}};
const chance=(s,where='')=>inScope(CHANCE[norm(s).split('').sort().join('')],where);
const both=(s,where='')=>{const c=inScope({t:'shënojnë të dyja skuadrat',f:'të paktën njëra skuadër nuk shënon'},where);return yes(s)?c:not(c);};
const WORDS={gola:'gol',kornere:'korner',kartona:'karton'};
const n=(count,unit)=>count+' '+(count===1?WORDS[unit]||unit:unit);
const have=who=>who?who+' ka':'ka';
const none=(who,unit)=>who?who+' nuk ka asnjë '+WORDS[unit]:'nuk ka asnjë '+WORDS[unit];
const atLeast=(k,unit,who)=>k<=0?have(who)+' çdo numër '+unit:have(who)+' '+k+' ose më shumë '+unit;
const atMost=(k,unit,who)=>k<=0?none(who,unit):have(who)+' '+k+' ose më pak '+unit;
const exactly=(k,unit,who)=>k===0?none(who,unit):have(who)+' saktësisht '+n(k,unit);
function range(s,unit='gola',who='',where=''){
 const v=norm(s).replace(/\s|gola?/g,'');let m=v.match(/^(\d+)\+$/),c;
 if(m)c={t:atLeast(+m[1],unit,who),f:atMost(m[1]-1,unit,who)};
 else if((m=v.match(/^(\d+)-(\d+)$/)))c=+m[1]===0?{t:atMost(+m[2],unit,who),f:atLeast(+m[2]+1,unit,who)}:{t:have(who)+' nga '+m[1]+' deri në '+m[2]+' '+unit,f:+m[1]===1?none(who,unit)+', ose ka më shumë se '+m[2]:have(who)+' më pak se '+m[1]+' ose më shumë se '+m[2]+' '+unit};
 else c={t:exactly(+v,unit,who),f:have(who)+' çdo numër tjetër '+(unit==='gola'?'golash':unit==='kornere'?'kornerësh':'kartonash')};
 return inScope(c,where);
}
const plain=c=>({won:c.t,lost:c.f});
const oddEven=(s,unit,who,where)=>{const odd=/^(tek|odd)$/.test(norm(s));const c={t:(who?'numri i golave të '+(who==='vendasi'?'vendasit':'mysafirit'):'shuma e '+unit)+where+' është '+(odd?'tek (1, 3, 5…)':'çift (0, 2, 4…)'),f:'numri është '+(odd?'çift (0, 2, 4…)':'tek (1, 3, 5…)')};return plain(c);};

// ---- Lines: classify every whole number, then name the borders ----
const one=d=>d>0?'won':d<0?'lost':'void';
function lineOutcome(diff,line){if(Number.isInteger(line*2))return one(diff+line);const a=one(diff+line-.25),b=one(diff+line+.25);return a===b?a:a==='won'||b==='won'?'half_won':'half_lost';}
function borders(from,to,outcome,say){const out={};for(const status of ['won','half_won','void','half_lost','lost']){const hit=[];for(let d=from;d<=to;d++)if(outcome(d)===status)hit.push(d);if(hit.length)out[status]=hit[0]===from&&hit.at(-1)===to?say.any:hit.at(-1)===to?say.min(hit[0]):hit[0]===from?say.max(hit.at(-1)):say.is(hit[0]);}return out;}
const lineOf=(s,special)=>{const m=norm(s).match(/([+-]?\d+(?:\.\d+)?)$/);return Number(m?m[1]:special);};
function totalLine(s,special,unit,who,where){
 const over=/^(lart|over)/.test(norm(s)),line=lineOf(s,special);
 return borders(0,40,d=>over?lineOutcome(d,-line):lineOutcome(-d,line),{any:'në çdo rast tjetër',min:k=>atLeast(k,unit,who)+where,max:k=>atMost(k,unit,who)+where,is:k=>exactly(k,unit,who)+where});
}
const GOAL_GAP=who=>({any:'në çdo rast tjetër',
 min:k=>k>1?who+' fiton me '+k+' ose më shumë gola diferencë':k===1?who+' fiton':k===0?who+' fiton ose del barazim':who+' fiton, barazon ose humb me jo më shumë se '+n(-k,'gola')+' diferencë',
 max:k=>k<-1?who+' humb me '+(-k)+' ose më shumë gola diferencë':k===-1?who+' humb':k===0?who+' humb ose del barazim':who+' humb, barazon ose fiton me jo më shumë se '+n(k,'gola')+' diferencë',
 is:k=>k===0?'del barazim':who+(k>0?' fiton':' humb')+' me saktësisht '+n(Math.abs(k),'gola')+' diferencë'});
const CORNER_GAP=who=>({any:'në çdo rast tjetër',
 min:k=>k>0?who+' ka të paktën '+n(k,'kornere')+' më shumë se kundërshtari':k===0?who+' ka po aq ose më shumë kornere se kundërshtari':who+' ka më së shumti '+n(-k,'kornere')+' më pak se kundërshtari',
 max:k=>k<0?who+' ka të paktën '+n(-k,'kornere')+' më pak se kundërshtari':k===0?who+' ka po aq ose më pak kornere se kundërshtari':who+' ka më së shumti '+n(k,'kornere')+' më shumë se kundërshtari',
 is:k=>k===0?'skuadrat kanë numër të barabartë kornerësh':who+' ka saktësisht '+n(Math.abs(k),'kornere')+(k>0?' më shumë':' më pak')});
const suffixed=(say,where)=>({any:say.any,min:k=>say.min(k)+where,max:k=>say.max(k)+where,is:k=>say.is(k)+where});
function handicap(s,special,where,gap=GOAL_GAP){const team=norm(s)[0],line=lineOf(norm(s).slice(1),special);return borders(-20,20,d=>lineOutcome(d,team==='1'?line:-line),suffixed(gap(TEAM[team]),where));}
function european(s,special,where){const m=String(special||norm(s).slice(2)).match(/(\d+):(\d+)/),shift=m[1]-m[2],w=side(norm(s)[0]);return borders(-20,20,d=>{const r=d+shift;return (w==='1'?r>0:w==='2'?r<0:r===0)?'won':'lost';},{...suffixed(GOAL_GAP('vendasi'),where)});}

const HT={'1':{t:'vendasi është përpara në pushim',f:'vendasi nuk është përpara në pushim'},x:{t:'pushimi është barazim',f:'pushimi nuk është barazim'},'2':{t:'mysafiri është përpara në pushim',f:'mysafiri nuk është përpara në pushim'}};
const FT={'1':{t:'vendasi fiton ndeshjen',f:'vendasi nuk e fiton ndeshjen'},x:{t:'ndeshja mbyllet barazim',f:'ndeshja nuk mbyllet barazim'},'2':{t:'mysafiri fiton ndeshjen',f:'mysafiri nuk e fiton ndeshjen'}};
const htft=v=>{const [a,b]=v.trim().split(/[-/]/);return and(HT[side(a)],FT[side(b)]);};
const compare=(what,a,b,s)=>{const v=norm(s),w=/^(pjesen e 1re|pj1)$/.test(v)?1:/^(pjesen e 2te|pj2)$/.test(v)?2:0;return plain(w===1?{t:a+' ka më shumë '+what+' se '+b,f:b+' ka po aq ose më shumë '+what}:w===2?{t:b+' ka më shumë '+what+' se '+a,f:a+' ka po aq ose më shumë '+what}:{t:'të dyja pjesët kanë po aq '+what,f:'njëra pjesë ka më shumë '+what});};
const ORD={pare:1,'1re':1,dyte:2,trete:3,katert:4,peste:5};
const nth=(s,ordinal,what,where)=>{const v=norm(s);if(/^s'?ka|^none/.test(v))return {won:ordinal===1||ordinal==='i fundit'?'nuk ka asnjë '+what+where:what+'i i '+ordinal+'-të nuk vjen'+where,lost:ordinal===1||ordinal==='i fundit'?'ka të paktën një '+what+where:what+'i i '+ordinal+'-të vjen'+where};
 const label=ordinal==='i fundit'?what+'in e fundit':ordinal===1?what+'in e parë':what+'in e '+ordinal+'-të',verb=what==='gol'?'shënon':'godet';return {won:TEAM[v[0]]+' '+verb+' '+label+where,lost:OTHER[v[0]]+' '+verb+' '+label+where+(what==='gol'?', ose ai gol nuk vjen':''),...(what==='korner'&&ordinal!=='i fundit'?{open:'korneri i '+ordinal+'-të nuk goditet fare: vendos operatori'}:{})};};
const yesNo=(s,t,f)=>plain(yes(s)?{t,f}:{t:f,f:t});
const split=(s,by)=>{const i=s.indexOf(by);return [s.slice(0,i).trim(),s.slice(i+1).trim()];};

// ---- Which words belong to which market ----
const firstHalf=k=>/pjesa (?:1|i$|pare)|pjesen e 1|pjesen 1|pjesa e 1|pjeses se (?:pare|1re)|pjese te pare|pjesa1|pj1|\bp1\b|rp1/.test(k);
const secondHalf=k=>/pjesa(?: e)? 2|pjesa-2|pjesen(?: e)? 2|pjeses se dyte|pj2|\bp2\b|rp2/.test(k);
const FIRST=PLACE.first,SECOND=PLACE.second;
function words(name,s,special=''){
 const k=key(name),v=norm(s),place=/45\/90|rp1\/rp2|p1\/p2|koha e plote/.test(k)?'':firstHalf(k)?FIRST:secondHalf(k)?SECOND:'',cornerPlace=firstHalf(k)?FIRST:'';let m;
 if(/lojtari/.test(k)){const what=/pare/.test(k)?'golin e parë':/fundit/.test(k)?'golin e fundit':'një gol në ndeshje';return {won:'emri i lojtarit është te golashënuesit për '+what,open:'emri nuk është aty: operatori kontrollon nëse lojtari ka luajtur, pastaj e vendos humbëse ose rimbursim'};}
 // Markets with a minute in their name
 const TIE={open:'ngjarja vjen pikërisht në minutën e kufirit dhe e ndryshon rezultatin: vendos operatori'};
 if((m=k.match(/^rf-(\d+)min$/)))return {...plain({'1':{t:'vendasi është përpara në minutën '+m[1],f:'në minutën '+m[1]+' është barazim ose mysafiri përpara'},x:{t:'në minutën '+m[1]+' është barazim',f:'në minutën '+m[1]+' njëra skuadër është përpara'},'2':{t:'mysafiri është përpara në minutën '+m[1],f:'në minutën '+m[1]+' është barazim ose vendasi përpara'}}[side(s)]),...TIE};
 if((m=k.match(/^l\/p(g|k) (\d+)-(\d+)$/))){const what=m[1]==='k'?'korner':'gol',when=' midis minutës '+m[2]+' dhe '+m[3],c={t:'ka të paktën një '+what+when,f:'nuk ka asnjë '+what+when};return {...plain(/^lart/.test(v)?c:not(c)),...TIE};}
 if((m=k.match(/^goli i (\w+)(?: i (pritesit|udhetuesit))? (?:shenohet )?perpara min\. ?(\d+):00$/))){const g='goli i '+({pare:'parë',dyte:'dytë',trete:'tretë',katert:'katërt',peste:'pestë'})[m[1]]+(m[2]?m[2]==='pritesit'?' i vendasit':' i mysafirit':'');return {...yesNo(s,g+' vjen para minutës '+m[3],g+' vjen më vonë ose nuk vjen'),open:g+' vjen pikërisht në minutën '+m[3]+': vendos operatori'};}
 if(k==='shenon me shume korne')return {won:TEAM[v]+' ka më shumë kornere',lost:OTHER[v]+' ka më shumë kornere',open:'numër i barabartë kornerësh: vendos operatori'};
 if(k==='te dy ekipet marrin kartona te kuq')return yesNo(s,'secila skuadër merr karton të kuq','të paktën njëra skuadër nuk merr karton të kuq');
 // Combinations first: their names contain the names of the simple markets.
 if(k.startsWith('45/90 korne')){const c=v.split('/');return plain(and(result(c[0],'kornere',FIRST),result(c[1],'kornere',' në fund të ndeshjes')));}
 if(/^45\/90&numri i golave/.test(k)){const [a,b]=split(s,'/');return plain(and(htft(a),range(b,'gola','',/pjesen/.test(k)?FIRST:'')));}
 if(/^45\/90&numri i sakte/.test(k)){m=v.match(/^(\S+) (\S+)$/);return plain(and(range(m[1]),htft(m[2])));}
 if(/^pjesa pare\/(rezultat final|pjesa dyte)$/.test(k))return plain(htft(v));
 if(k==='rezultat i sakte pjesa 1/final'){const [a,b]=v.split(' '),say=(x,t)=>x==='4plus'?{t:'ka 4 ose më shumë gola gjithsej '+t,f:'ka 3 ose më pak gola '+t}:{t:'rezultati '+t+' është '+x,f:'rezultati '+t+' është tjetër'};return plain(and(say(a,'në pushim'),say(b,'në fund')));}
 if(k==='rezultat final&nr i golave ne ndeshje'){const [a,b]=split(s,'/');return plain(and(result(a),range(b)));}
 if(/^rezultat final\/gol/.test(k)){const [a,b]=split(s,s.includes('|')?'|':'/');return plain(and(result(a),both(b)));}
 if(/^rezultati final gola/.test(k)){const [a,b]=split(s,'|');return plain(and(result(a),range(b)));}
 if(k==='dopio shans me kombinime'){const [a,b]=split(s,'_');return plain(and(chance(a),range(b)));}
 if(k==='dopio shans&gol/jgol'){const [a,b]=split(s,'_');return plain(and(chance(a),both(b)));}
 if(k.startsWith('dopio shans(koha e plote)')){const [a,b]=split(s,'/');return plain(and(chance(a,' në ndeshje'),both(b,/pj1/.test(k)?FIRST:SECOND)));}
 if(/^dopio shans pj[12]&/.test(k)){const [a,b]=split(s,'/');return plain(and(chance(a,place),both(b,place)));}
 if(k.startsWith('rp1/rp2')){const [a,b]=split(s,'/');return plain(and(both(a,FIRST),both(b,SECOND)));}
 if(/^rp[12]&/.test(k)){const [a,b]=split(s,'/');return plain(and(result(a,'goals',place),both(b,place)));}
 if(k==='gol-jo gol/totali golave'||k.startsWith('gol/jogol-shuma')){const [a,b]=split(s,s.includes('|')?'|':'/');return plain(and(both(a),range(b)));}
 if((m=k.match(/^(fiton pritesi|barazim|fiton udhetuesi)(.*?) ose (.+)$/))){const a=RESULT.goals[m[1]==='barazim'?'x':m[1].endsWith('pritesi')?'1':'2'];
  const b=/^gol/.test(m[3])?both('po'):/^njeri/.test(m[3])?{t:'të paktën njëra skuadër nuk pëson gol',f:'shënojnë të dyja skuadrat'}:range(m[3]);const c=or(a,b);return plain(yes(s)?c:not(c));}
 // Halves against each other
 if(k.startsWith('ne cilen pjese do te shenohen'))return compare('gola','pjesa e parë','pjesa e dytë',s);
 if(k.startsWith('ne cilen pjese do behen'))return compare('kornere','pjesa e parë','pjesa e dytë',s);
 if(k.startsWith('pjesa qe shenon'))return compare(k.endsWith('pritesi')?'gola të vendasit':'gola të mysafirit','pjesa e parë','pjesa e dytë',s);
 const who=/^pritesi|pritesi(?: |$)|ekipi vendas/.test(k)?'vendasi':/udhetues/.test(k)?'mysafiri':'';
 if(/fiton te dy pjeset$/.test(k))return yesNo(s,who+' fiton pjesën e parë DHE pjesën e dytë','ka të paktën një pjesë që '+who+' nuk e fiton');
 if(/fiton nje nga pjeset$/.test(k))return yesNo(s,who+' fiton të paktën njërën pjesë',who+' nuk fiton asnjërën pjesë');
 if(/shenon ne te dy pjeset$|p1\/p2$/.test(k))return yesNo(s,who+' shënon në pjesën e parë DHE në pjesën e dytë','ka të paktën një pjesë ku '+who+' nuk shënon');
 if(/^shenon (pritesi|udhetuesi) ne p2$/.test(k))return yesNo(s,who+' shënon në pjesën e dytë',who+' nuk shënon në pjesën e dytë');
 if(/fiton me zero$/.test(k)){const lose=who==='vendasi'?'mysafiri':'vendasi';return yesNo(s,who+' fiton dhe '+lose+' nuk shënon','barazim, humbje e '+(who==='vendasi'?'vendasit':'mysafirit')+', ose '+lose+' shënon');}
 // Corners and cards
 if(/karton/.test(k)){
  if(/te kuq/.test(k)){const t=who?who+' merr karton të kuq':'ka të paktën një karton të kuq',f=who?who+' nuk merr karton të kuq':'nuk ka asnjë karton të kuq';return yesNo(s,t+cornerPlace,f+cornerPlace);}
  if(/numri i sakte/.test(k))return plain(range(s,'kartona',who));
  return /^total|^lart/.test(k)?totalLine(s,special,'kartona','',cornerPlace):plain(result(s,'kartona',cornerPlace));
 }
 if((m=k.match(/^godet kornen e (\w+)/)))return nth(s,m[1]==='fundit'?'i fundit':ORD[m[1]],'korner',cornerPlace);
 if(k==='gara e korneve'){const c=v.split(' ')[1]||special,w=v[0];return plain(w==='x'?{t:'asnjë skuadër nuk arrin '+c+' kornere',f:'njëra skuadër arrin '+c+' kornere'}:{t:TEAM[w]+' arrin i pari '+c+' kornere',f:OTHER[w]+' arrin i pari '+c+' kornere, ose nuk i arrin askush'});}
 if(/korne/.test(k)){
  if(/^handika/.test(k))return handicap(s,special,cornerPlace,CORNER_GAP);
  if(/tek\/cift/.test(k))return oddEven(s,'kornerëve','',cornerPlace);
  if(/^shuma/.test(k))return plain(range(s,'kornere'));
  if(/^sakte/.test(v))return plain(range(v.replace(/\D/g,''),'kornere','',cornerPlace));
  return /^(lart|total)/.test(k)?totalLine(s,special,'kornere','',cornerPlace):plain(result(s,'kornere',cornerPlace));
 }
 // Goals one after another
 if((m=k.match(/golin e (\w+)(?: pjesa1)?/))&&/shenon/.test(k))return nth(s,m[1]==='fundit'?'i fundit':ORD[m[1]]||Number(m[1]),'gol',place);
 if(k.startsWith('goli i pare'))return nth(s,1,'gol',FIRST);
 if(k.startsWith('koha e shenimit')){m=v.match(/^(\d+)-(\d+)/);return {won:'goli i parë vjen nga minuta '+m[1]+' deri në '+m[2]+(m[2]==='45'||(+m[1]<=45&&+m[2]>45)?' (edhe në minutat shtesë të pjesës së parë)':m[2]==='90'?' (edhe në minutat shtesë)':''),lost:'goli i parë vjen në një minutë tjetër, ose ndeshja mbyllet 0-0'};}
 if(k.startsWith('ka gol/'))return {...yesNo(s,'goli i parë vjen deri në minutën 29','nuk ka gol deri në minutën 30'),open:'goli i parë vjen pikërisht në minutën 30: vendos operatori'};
 // Results
 if(k==='fitore/fitore'||/^fitore/.test(k)){const w=v[0];return {won:TEAM[w]+' fiton'+place,void:'barazim'+place,lost:TEAM[w]+' humb'+place};}
 if(/home no bet/.test(k))return {won:RESULT.goals[side(s)].t,void:'fiton vendasi',lost:v==='x'?'fiton mysafiri':'del barazim'};
 if(/away no bet/.test(k))return {won:RESULT.goals[side(s)].t,void:'fiton mysafiri',lost:v==='x'?'fiton vendasi':'del barazim'};
 if(/^handikap (europian|live)/.test(k))return european(s,special,place);
 if(/^handikap aziatik( pjesa 1.*)?$/.test(k))return handicap(s,special,(place||'')+' (vetëm golat pas bastit)');
 if(/^handikap/.test(k))return handicap(s,special,place);
 if(k==='disa rezultatet te sakta'){const list=norm(s).replace(/ or /g,', ').split(',').map(x=>x.trim().replace(':','-'));return {won:'rezultati final është '+list.slice(0,-1).join(', ')+' ose '+list.at(-1),lost:'del çdo rezultat tjetër'};}
 if(/sakte/.test(k)&&/rezultat/.test(k)){if(/^(te tjera|other)$/.test(v))return {won:'njëra skuadër shënon 3 ose më shumë gola'+place,lost:'asnjë skuadër nuk shënon më shumë se 2 gola'+place};return {won:'rezultati'+(place||' final')+' është saktësisht '+v.replace(':','-'),lost:'del çdo rezultat tjetër'};}
 if(/^dopio ?shans/.test(k))return plain(chance(s,place));
 if(/tek\/cift/.test(k))return oddEven(s,'golave',who,place);
 if(/gol ?-?\/? ?jo ?gol/.test(k))return plain(both(s,place));
 if(k==='nje nga skuadrat fiton ndeshjen')return plain(v==='12'?CHANCE['12']:RESULT.goals.x);
 if(/^(pritesi|udhetuesi) fiton$/.test(k))return plain(v.length===2?chance(s):result(s));
 if(/^(lart|poshte)/.test(v))return totalLine(s,special,'gola',who,place);
 if(/gola|multigola/.test(k))return plain(range(/^\d\+$/.test(special)?special:s,'gola',who,place));
 return plain(result(s,'goals',place));
}

// ---- Example matches for the engine ----
const ev=(type_id,team,value,minute,game_status)=>({type_id:String(type_id),team:String(team),value:String(value),minute,game_status:String(game_status)});
function match({h1=[0,0],h2=[0,0],order,minute,corners,corners2,cornerOrder,yellow,red}){
 const t=[];let g=0,c=0,y=0,r=0;const many=(count,f)=>{for(let i=0;i<count;i++)f();};
 const goal=(team,half,at)=>t.push(ev(1,team,++g,at||(half===1?'20:00':'70:00'),half===1?1:3)),corner=(team,half)=>t.push(ev(2,team,++c,half===1?'10:00':'60:00',half===1?1:3));
 if(order)h1=[order.filter(x=>x==='1').length,order.filter(x=>x==='2').length];if(minute){h1=minute.half===1?[1,0]:[0,0];h2=minute.half===2?[1,0]:[0,0];}
 for(const [list,half] of [[h1,1],[h2,2]]){if(half===2)t.push(ev(5,0,0,h1.join('-'),2));if(order&&half===1){order.forEach(x=>goal(x,1));}else [1,2].forEach(team=>many(list[team-1],()=>goal(team,half,minute?.at)));
  const cs=half===1?corners:corners2;if(cs)[1,2].forEach(team=>many(cs[team-1],()=>corner(team,half)));if(half===1){cornerOrder?.forEach(x=>corner(x,1));if(yellow)[1,2].forEach(team=>many(yellow[team-1],()=>t.push(ev(4,team,++y,'15:00',1))));if(red)[1,2].forEach(team=>many(red[team-1],()=>t.push(ev(3,team,++r,'16:00',1))));}}
 const score={home:h1[0]+h2[0],away:h1[1]+h2[1]};t.push(ev(6,0,0,score.home+'-'+score.away,255));return {timeline:t,score};
}
const grid=(max,f)=>{const out=[];for(let a=0;a<=max;a++)for(let b=0;b<=max;b++)out.push({at:[a,b],...f(a,b)});return out;};
const pairs=max=>{const out=[];for(let a=0;a<=max;a++)for(let b=0;b<=max;b++)for(let c=0;c<=max;c++)for(let d=0;d<=max;d++)if(a+b+c+d<=6)out.push([a,b,c,d]);return out;};
const orders=max=>{let level=[[]],out=[[]];for(let i=0;i<max;i++){level=level.flatMap(x=>[[...x,'1'],[...x,'2']]);out=out.concat(level);}return out;};
const named=list=>list.length?list.map(x=>TEAM[x]).join(', '):'';
const SCENES={
 ft:()=>grid(8,(a,b)=>({label:a+'-'+b,match:match({h2:[a,b]})})),first:()=>grid(5,(a,b)=>({label:a+'-'+b,match:match({h1:[a,b]})})),second:()=>grid(5,(a,b)=>({label:a+'-'+b,match:match({h1:[1,0],h2:[a,b]})})),
 both:()=>pairs(3).map(([a,b,c,d])=>({at:[a,b,c,d],label:`${a}-${b} → ${a+c}-${b+d}`,match:match({h1:[a,b],h2:[c,d]})})),
 corners:()=>grid(12,(a,b)=>({label:a+'-'+b,match:match({corners2:[a,b]})})).filter(x=>x.at[0]+x.at[1]),corners1:()=>grid(8,(a,b)=>({label:a+'-'+b,match:match({corners:[a,b]})})).filter(x=>x.at[0]+x.at[1]),
 corners2:()=>pairs(3).filter(p=>p.some(Boolean)).map(([a,b,c,d])=>({at:[a,b,c,d],label:`${a}-${b} → ${a+c}-${b+d}`,match:match({corners:[a,b],corners2:[c,d]})})),
 cards:()=>grid(7,(a,b)=>({label:a+'-'+b,match:match({yellow:[a,b]})})).filter(x=>x.at[0]+x.at[1]).concat(
  [[1,0],[0,1]].flatMap(([c,d])=>grid(7,(a,b)=>({y:[a,b]})).map(x=>[...x.y,c,d])).filter(([a,b])=>a+b).map(([a,b,c,d])=>({at:[a,b,c,d],mixed:true,label:`${a}-${b} + të kuq ${c}-${d}`,match:match({yellow:[a,b],red:[c,d]})}))),red:()=>grid(2,(a,b)=>({label:a+'-'+b,match:match({yellow:[1,1],red:[a,b]})})),
 order:()=>orders(5).map(o=>({at:[o.length],label:named(o)||'pa gola',match:match({order:o})})),cornerOrder:()=>orders(5).slice(1).map(o=>({at:[o.length],label:named(o),match:match({cornerOrder:o})})),
 minute:()=>[...[1,5,10,11,15,16,20,21,29,30,31,40,41,45].map(x=>[x,1]),[47,1],...[46,50,51,60,61,70,71,75,76,80,81,90,93].map(x=>[x,2])].map(([x,half])=>({at:[x],label:'min. '+(x===47?'45+2':x>90?'90+'+(x-90):x),match:match({minute:{at:x+':00',half}})})).concat({at:[0],label:'0-0',match:match({})})
};
const TITLE={ft:'Rezultati final',first:'Rezultati në pushim',second:'Vetëm golat e pjesës së dytë',both:'Pushim → final',corners:'Kornere (vendasi-mysafiri)',corners1:'Kornere në pjesën e parë',corners2:'Kornere: pushim → final',cards:'Kartona të verdhë (vendasi-mysafiri)',red:'Kartona të kuq (vendasi-mysafiri)',order:'Golat me radhë',cornerOrder:'Kornerët me radhë',minute:'Goli i parë'};
function sceneOf(name){
 const k=key(name);
 if(/lojtari|gara e korneve|^rf-\d|^l\/p[gk] |perpara min/.test(k))return null;
 if(/45\/90 korne|behen me shume korne/.test(k))return 'corners2';if(/godet kornen/.test(k))return 'cornerOrder';
 if(/korne/.test(k))return firstHalf(k)?'corners1':'corners';if(/te kuq/.test(k))return 'red';if(/karton/.test(k))return 'cards';
 if(/45\/90|rp1\/rp2|koha e plote|p1\/p2|pjesa pare\/|pjesa 1\/final|cilen pjese|pjesa qe shenon|te dy pjeset|nje nga pjeset/.test(k))return 'both';
 if(/koha e shenimit|ka gol\//.test(k))return 'minute';if(/golin e|goli i pare/.test(k))return 'order';
 return firstHalf(k)?'first':secondHalf(k)?'second':'ft';
}
// Prefer matches right at the border between two outcomes, then the most ordinary ones.
function pick(all,status,max=8){
 const own=all.filter(x=>x.result===status),near=x=>all.some(y=>y.result!==status&&x.at.length===y.at.length&&x.at.reduce((s,v,i)=>s+Math.abs(v-y.at[i]),0)===1);
 const rank=x=>(near(x)?0:3)+(x.mixed?20:0)+x.at.reduce((a,b)=>a+b,0);
 const best=own.map(x=>[rank(x),x]).sort((a,b)=>a[0]-b[0]).slice(0,max).map(x=>x[1]);
 return {list:all.filter(x=>best.includes(x)).map(x=>x.label),more:own.length>max};
}
const cache={};
// settle(selection, match) is the engine and returns the outcome or null.
async function explain(row,settle){
 const name=row.name,scene=sceneOf(name),scenes=scene?cache[scene]||=SCENES[scene]():[];
 const options=[];
 for(const [option,line=''] of row.options){
  if(options.length%4===3)await new Promise(setImmediate); // other requests go first
  const text=words(name,option,line),seen=scenes.map(s=>({...s,result:settle({market:name,market_id:row.id,acceptance_type:row.live?'live':'prematch',selection:option,special_value:line,odd:2,placed_info:row.placed?'{"score":"0-0"}':null},s.match)?.status||'open'}));
  // Without any corner or card the provider may simply not have followed them.
  const missing=/^corner|^cards/.test(scene||'')?['won','lost'].filter(k=>text[k]&&!seen.some(x=>x.result===k)):[];
  for(const k of missing){text.open=text[k]+': vendos operatori';delete text[k];}
  if(scene==='cards'&&!text.open)text.open='ka karton të kuq dhe rezultati ndryshon sipas mënyrës si numërohet: vendos operatori';
  const cases=['won','half_won','void','half_lost','lost','open'].filter(k=>text[k]).map(k=>({result:k,text:text[k],examples:scene?pick(seen,k):null}));
  options.push({option,cases,impossible:!!scene&&!!text.won&&!seen.some(x=>x.result==='won'),results:[...new Set(seen.map(x=>x.result))]});
 }
 return {name,scene:scene?TITLE[scene]:'',options};
}
module.exports={explain,words,sceneOf};
