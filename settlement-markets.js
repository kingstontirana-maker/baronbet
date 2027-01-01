'use strict';
// Settlement rules by market name. The provider numbers prematch markets differently from the
// live ones, so the name decides, and only a name listed here is settled.
// A rule answers true (won), false (lost), 'void' (stake back), a list of the two halves of a
// quarter line, or null when the match data does not prove the result.
const norm=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[’`]/g,"'").replace(/\s+/g,' ').trim();
const key=v=>norm(v).replace(/ live$/,'').replace(/\s*([/&|])\s*/g,'$1').replace(/\s*-\s*/g,'-');
const scoreOf=v=>{const m=String(v??'').trim().match(/^(\d+)\s*[-:]\s*(\d+)$/);return m?{home:+m[1],away:+m[2]}:null;};

// ---- Reading the option the player chose ----
const sideOf=s=>({'1':'1','x':'x','2':'2',pritesi:'1',barazim:'x',barazimi:'x',udhetuesi:'2',home:'1',draw:'x',away:'2'})[norm(s)]??null;
const yes=s=>{const v=norm(s);return ['po','yes','gol','gg','g','kg'].includes(v)?true:['jo','no','jogol','jo gol','jg','nkg'].includes(v)?false:null;};
const chance=s=>{const v=norm(s).split('').sort().join('');return ['1x','2x','12'].includes(v)?v:null;};
// "0-2", "3+", "7 +", "4"
function range(s){const v=norm(s).replace(/\s/g,'');let m=v.match(/^(\d+)\+$/);if(m)return n=>n>=+m[1];m=v.match(/^(\d+)-(\d+)$/);if(m)return n=>n>=+m[1]&&n<=+m[2];m=v.match(/^(\d+)$/);return m?n=>n===+m[1]:null;}
function overUnder(sel){
  const m=norm(sel.selection).match(/^(lart|over|poshte|under)\s*([+-]?\d+(?:[.,]\d+)?)?$/);if(!m)return null;
  const raw=m[2]??String(sel.special_value??'').trim();if(raw==='')return null;
  const line=Number(raw.replace(',','.'));return Number.isFinite(line)?{over:m[1]==='lart'||m[1]==='over',line}:null;
}
const parts=(s,by)=>{const p=String(s??'').split(by).map(x=>x.trim());return p.length===2&&p[0]&&p[1]?p:null;};

// ---- Outcomes ----
const winner=g=>g.home>g.away?'1':g.home<g.away?'2':'x';
const total=g=>g.home+g.away;
const both=g=>g.home>0&&g.away>0;
const has=(want,cond)=>want==null||cond==null?null:want===cond;
const inChance=(c,g)=>c===null?null:c.includes(winner(g));
const all=(...v)=>v.includes(null)||v.includes(undefined)?null:v.every(Boolean);
const compare=d=>d>0?true:d<0?false:'void';
// Quarter lines are two equal bets on the neighbouring lines.
function quarter(diff,line){if(!Number.isInteger(line*4))return null;return Number.isInteger(line*2)?compare(diff+line):[compare(diff+line-0.25),compare(diff+line+0.25)];}
const totalLine=n=>s=>{const o=overUnder(s);return o?o.over?quarter(n,-o.line):quarter(-n,o.line):null;};
// The line belongs to the home team; the guest gets its opposite.
function handicap(sel,g){
  const m=norm(sel.selection).match(/^([12])(?:\s*([+-]?\d+(?:[.,]\d+)?))?$/);if(!m)return null;
  const raw=m[2]??String(sel.special_value??'').trim();if(raw==='')return null;
  const line=Number(raw.replace(',','.'));if(!Number.isFinite(line))return null;
  return m[1]==='1'?quarter(g.home-g.away,line):quarter(g.away-g.home,-line);
}
function europeanHandicap(sel,g){
  const m=norm(sel.selection).match(/^([12x])(?:\s*(\d+:\d+))?$/),line=m&&scoreOf(m[2]??sel.special_value);
  return line?m[1]===winner({home:g.home+line.home,away:g.away+line.away}):null;
}
const oddEven=n=>s=>{const v=norm(s.selection),odd=v==='tek'||v==='odd',even=v==='cift'||v==='even';return odd||even?odd===(n%2===1):null;};
const result=g=>s=>{const w=sideOf(s.selection);return w&&w===winner(g);};
const chanceOf=g=>s=>inChance(chance(s.selection),g);
const noDraw=g=>s=>{const w=sideOf(s.selection);return w==='1'||w==='2'?winner(g)==='x'?'void':w===winner(g):null;};
const yesNo=cond=>s=>has(yes(s.selection),cond);
const rangeOf=n=>s=>{const r=range(s.selection);return r&&r(n);};
const more=(a,b,first,second)=>s=>{const v=norm(s.selection),w=first.includes(v)?1:second.includes(v)?-1:['barazim','x'].includes(v)?0:null;return w===null?null:w===Math.sign(a-b);};
const halves=(a,b)=>more(a,b,['pjesen e 1re','pj1'],['pjesen e 2te','pj2']);
// 1, "S'ka gol", 2 for the nth or last goal.
function scorerSide(goal){return s=>{const v=norm(s.selection);const m=v.match(/^([12])(?: 1)?$/);if(m)return !!goal&&goal.team===(m[1]==='1'?'home':'away');return /^s'?ka(?: gol)?(?: \d+)?$/.test(v)||v==='none'?!goal:null;};}
function exactScore(g,otherWhen){return s=>{const v=norm(s.selection),x=scoreOf(v);return x?x.home===g.home&&x.away===g.away:/^(te tjera|other)$/.test(v)?otherWhen(g):null;};}
const halfOther=g=>g.home>2||g.away>2;
const combine=(by,left,right)=>s=>{const p=parts(s.selection,by);return p&&all(left(p[0]),right(p[1]));};
const is=g=>v=>{const w=sideOf(v);return w&&w===winner(g);};
const isChance=g=>v=>inChance(chance(v),g);
const isBoth=g=>v=>has(yes(v),both(g));
const isTotal=n=>v=>{const r=range(v);return r&&r(n);};
const htft=(ht,ft,v)=>{const p=parts(v,/[-/]/);return p&&all(is(ht)(p[0]),is(ft)(p[1]));};
const words=v=>norm(v).replace(/\./g,'').split(/[\s,-]+/).filter(Boolean).sort().join(' ');

// Every rule receives the facts of the match and returns a function of the selection.
const F='full',H='first';
const RULES={};
const rule=(names,period,make,needs)=>{for(const n of [].concat(names))RULES[key(n)]={period,make,needs};};
// Goals: whole match and each half
rule('Dopio Shans',F,f=>chanceOf(f.ft));rule('DopioShans',F,f=>chanceOf(f.ft));
rule('Gol/JoGol',F,f=>yesNo(both(f.ft)));
rule(['Rezultati Pjesës së Parë'],H,f=>result(f.ht));rule('Rezultati Pjesës së Dytë',F,f=>result(f.sh));
rule('Dopio Shans ne P1',H,f=>chanceOf(f.ht));rule('Dopio Shans - Pjesa 1rë',H,f=>chanceOf(f.ht));rule('Dopio Shans - Pjesa 2të',F,f=>chanceOf(f.sh));
rule('Fitore/Fitore - Pjesa 1rë',H,f=>noDraw(f.ht));rule('Fitore - Fitore Pjesa e 2të',F,f=>noDraw(f.sh));
rule('Vendasi basti ndahet (Home no bet)',F,f=>s=>{const w=sideOf(s.selection);return w==='x'||w==='2'?winner(f.ft)==='1'?'void':w===winner(f.ft):null;});
rule('Udhetuesi basti ndahet (Away no bet)',F,f=>s=>{const w=sideOf(s.selection);return w==='x'||w==='1'?winner(f.ft)==='2'?'void':w===winner(f.ft):null;});
rule('Handikap',F,f=>s=>handicap(s,f.ft));rule('Handikap - Pjesa 1rë',H,f=>s=>handicap(s,f.ht));rule('Handikap Aziatik Pjesa 2-të',F,f=>s=>handicap(s,f.sh));
rule('Handikap Europian - Pjesa 1rë',H,f=>s=>europeanHandicap(s,f.ht));rule('Handikap Europian Pjesa 2-të',F,f=>s=>europeanHandicap(s,f.sh));
rule('Gol-Jo Gol në Pjesën e 1rë',H,f=>yesNo(both(f.ht)));rule('Gol-Jo Gol në Pjesën e 2të',F,f=>yesNo(both(f.sh)));
rule('Tek/Cift Pjesa e 1rë',H,f=>oddEven(total(f.ht)));rule('Tek/Cift Pjesa e 2të',F,f=>oddEven(total(f.sh)));
rule('Pritesi Tek/Cift',F,f=>oddEven(f.ft.home));rule('Udhetuesi Tek/Cift',F,f=>oddEven(f.ft.away));
rule('Numri i Golave Pritesi',F,f=>totalLine(f.ft.home));rule('Numri i Golave Udhetuesi',F,f=>totalLine(f.ft.away));
rule('Sa gola shenon Pritesi ne Pjesen e 1re',H,f=>totalLine(f.ht.home));rule('Sa gola shenon Udhetuesi ne Pjesen e 1re',H,f=>totalLine(f.ht.away));
rule('Sa gola shenon Pritesi ne Pjesen e 2te',F,f=>totalLine(f.sh.home));rule('Sa gola shenon Udhetuesi ne Pjesen e 2te',F,f=>totalLine(f.sh.away));
rule('Lart/Poshte Gola Aziatik ne Pjesen 1',H,f=>totalLine(total(f.ht)));rule('Lart/Poshte Gola Aziatik ne Pjesen 2',F,f=>totalLine(total(f.sh)));
// One name, two forms: "Lart 1.5" and "1-2".
rule('Sa Gola Shënohen në Pjesën e 2të',F,f=>s=>overUnder(s)?totalLine(total(f.sh))(s):rangeOf(total(f.sh))(s));
rule('Sasia Golave në Pjesën e 1rë',H,f=>rangeOf(total(f.ht)));rule('Sasia e Golave Përfundimtare',F,f=>rangeOf(total(f.ft)));
rule('Shuma e Saktë e Golave në Ndeshje',F,f=>s=>{const top=String(s.special_value??'').match(/^(\d+)\+$/);return top&&norm(s.selection)===top[1]?total(f.ft)>=+top[1]:rangeOf(total(f.ft))(s);});
rule('Pritesi multigola',F,f=>rangeOf(f.ft.home));rule('Udhetuesi multigola',F,f=>rangeOf(f.ft.away));
rule('Rezultati i Sakte i Pjeses se 1re',H,f=>exactScore(f.ht,halfOther));rule('Rezultat i Sakte Pjesa - 2të',F,f=>exactScore(f.sh,halfOther));
rule('Disa rezultatet te sakta',F,f=>s=>{const list=norm(s.selection).split(/,| or /).map(x=>scoreOf(x));return list.length>1&&list.every(Boolean)?list.some(x=>x.home===f.ft.home&&x.away===f.ft.away):null;});
rule('Rezultat i Sakte Pjesa 1/Final',F,f=>s=>{const p=norm(s.selection).split(' ');if(p.length!==2)return null;const at=(v,g)=>{const x=scoreOf(v);return v==='4plus'?total(g)>=4:x?x.home===g.home&&x.away===g.away:null;};return all(at(p[0],f.ht),at(p[1],f.ft));});
// Half time / full time; the live form is called "Pjesa pare / Pjesa dyte" (proved by its odds).
rule(['Pjesa Parë/Rezultat Final','Pjesa pare / Pjesa dyte'],F,f=>s=>htft(f.ht,f.ft,s.selection));
rule('45/90 & Numri i Golave në Ndeshje',F,f=>combine('/',v=>htft(f.ht,f.ft,v),isTotal(total(f.ft))));
rule('45/90 & Numri i Golave në Pjesën e Parë',F,f=>combine('/',v=>htft(f.ht,f.ft,v),isTotal(total(f.ht))));
rule('45/90 & Numri i sakte i golave',F,f=>s=>{const m=norm(s.selection).match(/^(\d+\+?) (\S+)$/);return m&&all(isTotal(total(f.ft))(m[1]),htft(f.ht,f.ft,m[2]));});
// Combinations
rule('Rezultat Final & Nr i Golave në Ndeshje',F,f=>combine('/',is(f.ft),isTotal(total(f.ft))));
rule('Rezultat Final/Gol-Jo Gol',F,f=>combine('/',is(f.ft),isBoth(f.ft)));
rule('Dopio Shans me Kombinime',F,f=>combine('_',isChance(f.ft),isTotal(total(f.ft))));
rule('Dopio Shans & Gol/JGol',F,f=>combine('_',isChance(f.ft),isBoth(f.ft)));
rule('Dopio shans(koha e plote) & Gol/JoGol Pj1',F,f=>combine('/',isChance(f.ft),isBoth(f.ht)));
rule('Dopio shans(koha e plote) & Gol/JoGol Pj2',F,f=>combine('/',isChance(f.ft),isBoth(f.sh)));
rule('Dopio shans Pj1 & Gol/JoGol',H,f=>combine('/',isChance(f.ht),isBoth(f.ht)));
rule('Dopio shans Pj2 & Gol/JoGol',F,f=>combine('/',isChance(f.sh),isBoth(f.sh)));
rule('RP1/RP2 & Gol/JoGol',F,f=>combine('/',isBoth(f.ht),isBoth(f.sh)));
rule('RP1 & Gol/Jo Gol',H,f=>combine('/',is(f.ht),isBoth(f.ht)));rule('RP2 & Gol/Jo Gol',F,f=>combine('/',is(f.sh),isBoth(f.sh)));
rule('Gol-jo Gol/Totali golave',F,f=>combine('/',isBoth(f.ft),isTotal(total(f.ft))));
rule('Gol/JoGol - Shuma golave 3.5',F,f=>combine('|',isBoth(f.ft),isTotal(total(f.ft))));
for(const [name,side] of [['Fiton Pritesi','1'],['Barazim','x'],['Fiton Udhetuesi','2']]){
  const won=f=>winner(f.ft)===side;
  rule(name+' ose Gol/JoGol',F,f=>yesNo(won(f)||both(f.ft)));
  rule(name+' ose 3+',F,f=>yesNo(won(f)||total(f.ft)>=3));
  rule([name+' ose 0-2Gola',name+' ose 0-2 Gola'],F,f=>yesNo(won(f)||total(f.ft)<=2));
  rule(name+(side==='x'?' pa gola':' pa pesuar gol')+' ose njeri nga ekipet perfundon pa pesuar gol',F,f=>yesNo(won(f)||!both(f.ft)));
}
rule('Nje nga skuadrat fiton ndeshjen',F,f=>s=>norm(s.selection)==='12'?winner(f.ft)!=='x':norm(s.selection)==='x'?winner(f.ft)==='x':null);
rule(['Pritesi Fiton','Udhetuesi Fiton'],F,f=>s=>{const v=norm(s.selection);return v.length===2?inChance(chance(v),f.ft):is(f.ft)(v);});
rule('Pritesi fiton me zero',F,f=>yesNo(f.ft.home>0&&f.ft.away===0));rule('Udhetuesi fiton me zero',F,f=>yesNo(f.ft.away>0&&f.ft.home===0));
for(const [name,side,team] of [['Pritesi','1','home'],['Udhetuesi','2','away']]){
  rule(name+' fiton te dy pjeset',F,f=>yesNo(winner(f.ht)===side&&winner(f.sh)===side));
  rule(name+' fiton nje nga pjeset',F,f=>yesNo(winner(f.ht)===side||winner(f.sh)===side));
  rule(name+' shenon ne te dy pjeset',F,f=>yesNo(f.ht[team]>0&&f.sh[team]>0));
  rule('Pjesa qe shenon me shume gola '+name,F,f=>halves(f.ht[team],f.sh[team]));
}
rule('Në Cilën Pjesë do të Shënohen më Shumë Gola',F,f=>halves(total(f.ht),total(f.sh)));
// Order of goals
rule('Cila Skuadër Shënon Golin e 1rë',F,f=>scorerSide(f.goals[0]),'goals');
rule('Cila Skuadër Shënon Golin e fundit',F,f=>scorerSide(f.goals.at(-1)),'goals');
rule('Goli i Pare ne Pjese te Pare',H,f=>scorerSide(f.goals.find(g=>g.half===1)),'goals');
const minuteOf=g=>Math.min(g.minute,g.half===1?45:90); // added time belongs to the 45th / 90th minute
rule(['Koha e shenimit te Golit 1re (10 minuta)','Koha e shenimit te Golit 1re (15 minuta)'],F,f=>s=>{const m=norm(s.selection).match(/^(\d+)-(\d+)(?: 1)?$/),g=f.goals[0];if(!m)return null;if(!g)return false;if(!g.minute)return null;const at=minuteOf(g);return at>=+m[1]&&at<=+m[2];},'goals');
rule('Ka Gol/Nuk ka gol 0-29',F,f=>s=>{const g=f.goals[0];if(g&&(!g.minute||g.minute===30))return null;return has(yes(s.selection),!!g&&g.half===1&&g.minute<30);},'goals');
// Goalscorers. A player who is not on the list may not have played at all, which the
// provider does not say, so only a named scorer is settled.
const player=pick=>f=>s=>{const goals=pick(f.goals),want=words(s.selection);return want.includes(' ')&&goals.some(g=>g&&g.player&&words(g.player)===want)?true:null;};
rule(['Shenon Gol Lojtari','Shenon gol gjate ndeshjes Lojtari'],F,player(g=>g),'goals');rule('Shenon golin e pare Lojtari',F,player(g=>[g[0]]),'goals');rule('Shenon golin e fundit Lojtari',F,player(g=>[g.at(-1)]),'goals');
// Corners
const C='corners';
rule(['Rezultat final me Korne','Rezultat Final Korne'],F,f=>result(f.corners.ft),C);
rule(['Rezultati i pjeses se pare Korne','Rezultati P1 Korne'],H,f=>result(f.corners.ht),C);
rule('Handikap Aziatik Kornet',F,f=>s=>handicap(s,f.corners.ft),C);rule('Handika Aziatik Korne Pj1',H,f=>s=>handicap(s,f.corners.ht),C);
// Whether equal corners lose or return the stake is not known, so a draw goes to the operator.
rule('Shenon me shume korne',F,f=>s=>{const w=sideOf(s.selection),r=winner(f.corners.ft);return w&&(r!=='x'||w==='x')?w===r:null;},C);
rule('Total Korne',F,f=>totalLine(total(f.corners.ft)),C);rule('Total Korne Pj1',H,f=>totalLine(total(f.corners.ht)),C);
rule('Shuma total e korneve',F,f=>rangeOf(total(f.corners.ft)),C);rule('Tek/Cift Korne',F,f=>oddEven(total(f.corners.ft)),C);
rule('45/90 Korne',F,f=>s=>htft(f.corners.ht,f.corners.ft,s.selection),C);
rule('Ne cilen pjese do behen me shume korne',F,f=>halves(total(f.corners.ht),total(f.corners.sh)),C);
rule('Godet kornen e fundit',F,f=>scorerSide(f.corners.list.at(-1)),C);
rule('Godet kornen e fundit ne Pj1',H,f=>scorerSide(f.corners.list.filter(c=>c.half===1).at(-1)),C);
// Cards. Books differ on how a red card counts, so with a red card on the pitch the market is
// settled only when every way of counting gives the same answer.
const K='cards';
const anyCount=(cards,make)=>s=>{
  let out;for(let h=0;h<=2;h++)for(let a=0;a<=2;a++){const r=make({home:cards.yellow.home+h*cards.red.home,away:cards.yellow.away+a*cards.red.away})(s);if(out===undefined)out=r;else if(JSON.stringify(out)!==JSON.stringify(r))return null;}
  return out;
};
rule('Rezultat final me Kartona',F,f=>anyCount(f.cards.ft,result),K);rule('Rezultati i pjeses se pare me Kartona',H,f=>anyCount(f.cards.ht,result),K);
rule('Total Kartona',F,f=>anyCount(f.cards.ft,g=>totalLine(total(g))),K);rule('Total Kartona Pj1',H,f=>anyCount(f.cards.ht,g=>totalLine(total(g))),K);
rule('Numri i sakte i Kartonave',F,f=>anyCount(f.cards.ft,g=>rangeOf(total(g))),K);
rule('Numri i sakte i Kartonave Pritesi',F,f=>anyCount(f.cards.ft,g=>rangeOf(g.home)),K);rule('Numri i sakte i Kartonave Udhetuesi',F,f=>anyCount(f.cards.ft,g=>rangeOf(g.away)),K);
rule('Lart/Poshtë Kartona',F,f=>anyCount(f.cards.ft,g=>totalLine(total(g))),K);
rule('Te dy ekipet marrin Kartona te Kuq',F,f=>yesNo(f.cards.ft.red.home>0&&f.cards.ft.red.away>0),K);
rule('Merr Karton te kuq',F,f=>yesNo(total(f.cards.ft.red)>0),K);
rule('Pritesi kartona te kuq',F,f=>yesNo(f.cards.ft.red.home>0),K);rule('Udhetuesi kartona te kuq',F,f=>yesNo(f.cards.ft.red.away>0),K);
rule('Kartona te kuq Pj1',H,f=>yesNo(total(f.cards.ht.red)>0),K);rule('Kartona te kuq udhetuesi Pj1',H,f=>yesNo(f.cards.ht.red.away>0),K);

// Live Asian handicaps count only the goals scored after the bet: at 1-3 the provider still
// prices "1 0" and "2 0" evenly. Prematch ones start from 0-0.
function liveHandicap(sel){
  const m=key(sel.market);if(!/^handikap aziatik(?: pjesa 1-?re?)?$/.test(m)&&m!=='asian handicap')return null;
  if(sel.acceptance_type==='prematch'||(Number(sel.market_id)>0&&Number(sel.market_id)<6000))return null;
  return /pjesa/.test(m)?H:F;
}
function placedScore(sel){try{return scoreOf(JSON.parse(sel.placed_info||'null')?.score);}catch(_){return null;}}
function evaluateLiveHandicap(sel,f,period){
  const end=period===H?f.ht:f.ft,placed=placedScore(sel);
  const rest=p=>p.home>end.home||p.away>end.away?null:handicap(sel,{home:end.home-p.home,away:end.away-p.away});
  if(placed)return rest(placed);
  // Older tickets do not say the score: settle when it makes no difference.
  if(total(end)===0)return rest({home:0,away:0});
  if(!f.goals)return null;
  const run={home:0,away:0},seen=[rest(run)];
  for(const g of f.goals.filter(g=>period===F||g.half===1)){run[g.team]++;seen.push(rest(run));}
  return seen.every(x=>JSON.stringify(x)===JSON.stringify(seen[0]))?seen[0]:null;
}

// Markets with a minute in their name. The timeline gives whole minutes, so an event in the very
// minute of the border could be on either side of it: then both answers must be the same.
const sameEitherWay=(events,border,answer)=>{if(events.some(e=>!e.minute))return null;const sure=answer(events.filter(e=>!border(e))),wide=answer(events);return sure===wide?sure:null;};
const NTH={pare:1,dyte:2,trete:3,katert:4,peste:5};
function timed(market){
  const k=key(market);let m;
  if((m=k.match(/^rf-(\d+)min$/))){const at=+m[1];
    return {period:F,needs:'goals',make:f=>s=>{const w=sideOf(s.selection);return w&&sameEitherWay(f.goals.filter(g=>minuteOf(g)<=at),g=>minuteOf(g)===at,l=>w===winner({home:l.filter(g=>g.team==='home').length,away:l.filter(g=>g.team==='away').length}));}};}
  if((m=k.match(/^l\/p(g|k) (\d+)-(\d+)$/))){const from=+m[2],to=+m[3],corners=m[1]==='k';
    return {period:F,needs:corners?C:'goals',make:f=>s=>{const o=overUnder({selection:s.selection,special_value:String(s.special_value??'').trim()||'0.5'});if((corners?f.corners.list:f.goals).some(e=>!e.minute))return null;return o&&sameEitherWay((corners?f.corners.list:f.goals).filter(e=>minuteOf(e)>=from&&minuteOf(e)<=to),e=>minuteOf(e)===from||minuteOf(e)===to,l=>o.over?compare(l.length-o.line):compare(o.line-l.length));}};}
  if((m=k.match(/^goli i (pare|dyte|trete|katert|peste)(?: i (pritesit|udhetuesit))? (?:shenohet )?perpara min\. ?(\d+):00$/))){const n=NTH[m[1]],team=m[2]&&(m[2]==='pritesit'?'home':'away'),at=+m[3];
    return {period:F,needs:'goals',make:f=>s=>{const g=f.goals.filter(g=>!team||g.team===team)[n-1];return g&&(!g.minute||minuteOf(g)===at)?null:has(yes(s.selection),!!g&&minuteOf(g)<at);}};}
  return null;
}

// Statistics the provider never sends after the match.
const NO_DATA=/faull|offside|goditje|gjuajtje|rivenie|r\. anesore|penall|autogol|zevendes|gjuatje|gol perpara|kualifikohet|shtese|metoda e fitores|menyra e (?:fitores|golit)/;
const dataMissing=market=>NO_DATA.test(norm(market));
function find(sel){
  const live=liveHandicap(sel);if(live)return {period:live,live:true};
  if(String(sel.market_id)==='6663')return RULES[key('Pjesa pare / Pjesa dyte')];
  if(String(sel.market_id)==='6660')return null; // the live last corner has its own rule in server.js
  return Object.hasOwn(RULES,key(sel.market))?RULES[key(sel.market)]:timed(sel.market);
}

// ---- Facts from the provider's timeline ----
function facts(timeline,score,half){
  const f={ft:score,ht:half,sh:score&&half?{home:score.home-half.home,away:score.away-half.away}:null,goals:null,corners:null,cards:null};
  if(f.sh&&(f.sh.home<0||f.sh.away<0))return null;
  if(!Array.isArray(timeline)||!timeline.length)return f;
  const playing=timeline.filter(e=>['1','2','3','4'].includes(String(e.type_id)));
  if(playing.some(e=>!['1','3'].includes(String(e.game_status))))return null; // extra time
  const list=id=>timeline.filter(e=>String(e.type_id)===id).map(e=>({team:String(e.team)==='1'?'home':String(e.team)==='2'?'away':null,half:String(e.game_status)==='1'?1:2,minute:parseInt(e.minute,10)||0,n:Number(e.value)||0,text:String(e.minute??'')})).sort((a,b)=>a.n-b.n);
  // The provider numbers events of one kind; a gap means one of them is missing.
  const complete=l=>l.length>0&&l.every((e,i)=>e.team&&e.n===i+1);
  const count=(l,h)=>({home:l.filter(e=>e.team==='home'&&(!h||e.half===h)).length,away:l.filter(e=>e.team==='away'&&(!h||e.half===h)).length});
  const goals=list('1'),end=score||half,g=count(goals);
  if(end&&g.home===end.home&&g.away===end.away&&(!goals.length||complete(goals))){const scorers=list('40');f.goals=goals.map(x=>({...x,player:scorers.find(s=>s.n===x.n&&s.team===x.team)?.text||null}));}
  const corners=list('2');
  if(complete(corners))f.corners={list:corners,ft:count(corners),ht:count(corners,1),sh:count(corners,2)};
  const yellow=list('4'),red=list('3');
  if((yellow.length||red.length)&&(!yellow.length||complete(yellow))&&(!red.length||complete(red))){const at=h=>({yellow:count(yellow,h),red:count(red,h)});f.cards={ft:at(),ht:at(1)};}
  // Totals typed by a person (match-details.js): counts without an order, so rules that ask which
  // corner came last find no list and leave the bet open.
  const typed=timeline.find(e=>e.type_id==='typed');
  if(typed?.corners)f.corners={list:null,...typed.corners};
  if(typed?.cards)f.cards=typed.cards;
  return f;
}
function outcome(answer,odd){
  if(answer===null||answer===undefined)return null;
  if(Array.isArray(answer)){const [a,b]=answer;if(a===b)return outcome(a,odd);if(a!=='void'&&b!=='void')return null;return a===true||b===true?{status:'half_won',factor:(odd+1)/2}:{status:'half_lost',factor:0.5};}
  return answer==='void'?{status:'void',factor:1}:answer?{status:'won',factor:odd}:{status:'lost',factor:0};
}
// score: final result, or null while only the first half is over.
function evaluate(sel,{timeline,score,half}){
  const r=find(sel),odd=Number(sel.odd);if(!r||!(odd>1))return null;
  const usable=f=>f&&(!r.needs||f[r.needs]);
  let f=score?facts(timeline,score,half):null;
  // First-half markets settle at the interval, without waiting for the final result.
  if(r.period===H){if(!half)return null;if(!usable(f))f=facts(timeline.filter(e=>['1','2'].includes(String(e.game_status))),null,half);}
  if(!f)return null;
  if(r.live)return outcome(evaluateLiveHandicap(sel,f,r.period),odd);
  if(r.needs&&!f[r.needs])return null;
  let answer;try{answer=r.make(f)(sel);}catch(e){if(e instanceof TypeError)return null;throw e;} // a half that is not known yet
  return outcome(answer,odd);
}
// The parts of a match a bet depends on beyond the final score; null when the market has no rule here.
function needs(sel){
  const r=find(sel);if(!r)return null;
  const k=key(sel.market),out=[];
  if(r.live){if(!placedScore(sel))out.push('goals');}else if(r.needs)out.push(r.needs);
  if(k.startsWith('godet kornen'))out.push('order');
  if(r.period===H||/pjes|\bpj?[12]\b|45\/90|rp[12]/.test(k))out.push('half');
  return /^l\/pk /.test(k)?[]:out; // corners by the minute are not typed
}
module.exports={needs,owns:sel=>!!find(sel),period:sel=>find(sel)?.period||null,evaluate,dataMissing,isLiveHandicap:sel=>!!liveHandicap(sel),scoreAtBet:placedScore,facts,norm,key,names:()=>Object.keys(RULES)};
