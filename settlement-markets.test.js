const {test}=require('node:test'),assert=require('node:assert/strict');
const rules=require('./settlement-markets');
const ev=(type_id,team,value,minute,game_status)=>({type_id:String(type_id),team:String(team),value:String(value),minute,game_status:String(game_status)});
// 1-0 at half time, 1-2 at the end. Corners 2-1 / 3-4, yellow cards 1-2, one red for the guest.
const timeline=[ev(2,1,1,'05:00',1),ev(1,1,1,'12:00',1),ev(40,1,1,'Danny Welbeck',1),ev(2,2,2,'20:00',1),ev(4,1,1,'30:00',1),ev(2,1,3,'40:00',1),ev(5,0,0,'1-0',2),
 ev(1,2,2,'60:00',3),ev(40,2,2,'Haji Wright',3),ev(2,1,4,'61:00',3),ev(2,2,5,'62:00',3),ev(4,2,2,'63:00',3),ev(3,2,1,'70:00',3),ev(4,2,3,'71:00',3),ev(2,2,6,'75:00',3),ev(2,2,7,'80:00',3),ev(1,2,3,'92:00',3),ev(6,0,0,'1-2',255)];
const settle=(market,selection,special_value='',extra={},events=timeline)=>rules.evaluate({market_id:'1',market,selection,special_value,odd:3,acceptance_type:'prematch',...extra},{timeline:events,score:{home:1,away:2},half:{home:1,away:0}})?.status??null;

test('prematch markets are settled by their own name and period',()=>{
 for(const [market,selection,line,status] of [
  ['Dopio Shans','X2','','won'],['Dopio Shans','1X','','lost'],['Gol/JoGol','GG','','won'],['Rezultati Pjesës së Parë','1','','won'],['Rezultati Pjesës së Dytë','2','','won'],
  ['Pjesa Parë/Rezultat Final','1/2','','won'],['Pjesa Parë/Rezultat Final','2/2','','lost'],['Rezultat i Sakte Pjesa 1/Final','1-0 1-2','','won'],['Rezultat i Sakte Pjesa 1/Final','1-0 4plus','','lost'],
  ['Handikap','2 -0.5','-0.5','won'],['Handikap','2 1','1','void'],['Handikap','2 0.75','0.75','half_won'],['Handikap','1 0.75','0.75','half_lost'],['Handikap','1 1.25','1.25','half_won'],
  ['Handikap Europian Pjesa 2-të','X 1:0','1:0','lost'],['Handikap Europian Pjesa 2-të','2 1:0','1:0','won'],
  ['Vendasi basti ndahet (Home no bet)','2','','won'],['Udhetuesi basti ndahet (Away no bet) ','1','','void'],['Fitore/Fitore - Pjesa 1rë','1','','won'],
  ['Numri i Golave Pritesi','Poshte 1.5','1.5','won'],['Numri i Golave Udhetuesi','Lart 2.5','2.5','lost'],['Pritesi Tek/Cift','Tek','','won'],['Udhetuesi Tek/Cift','Cift','','won'],
  ['Sasia e Golave Përfundimtare','2-3','','won'],['Sasia e Golave Përfundimtare','7+','','lost'],['Sa Gola Shënohen në Pjesën e 2të','Lart 1.5','1.5','won'],['Sa Gola Shënohen në Pjesën e 2të','1-2','','won'],
  ['Rezultat Final & Nr i Golave në Ndeshje','2/3+','','won'],['Rezultat Final/Gol-Jo Gol','2/JoGol','','lost'],['Dopio Shans me Kombinime','2X_0-3','','won'],['45/90 & Numri i Golave në Ndeshje','1-2/4+','','lost'],
  ['45/90 & Numri i sakte i golave','3  1/2','','won'],['Disa rezultatet te sakta','1:2, 1:3 or 1:4','','won'],['RP1/RP2 & Gol/JoGol','JG/ JG','','won'],['RP1 & Gol/Jo Gol','Pritesi/JoGol','','won'],
  ['Fiton Pritesi ose Gol/JoGol','Po','','won'],['Barazim ose 0-2 Gola','Po','','lost'],['Udhetuesi Fiton','1X','','lost'],['Udhetuesi  fiton nje nga pjeset','Po','','won'],['Pritesi shenon ne te dy pjeset','Jo','','won'],
  ['Në Cilën Pjesë do të Shënohen më Shumë Gola','Pjesen e 2te','','won'],['Cila Skuadër Shënon Golin e 1rë','1','1','won'],['Cila Skuadër Shënon Golin e fundit','1','','lost'],
  ['Koha e shenimit te Golit 1re (10 minuta)','11-20 1','1','won'],['Ka Gol/ Nuk ka gol 0-29','NKG','','lost'],['Rezultati i Sakte i Pjeses se 1re','Te Tjera','','lost']
 ])assert.equal(settle(market,selection,line),status,market+' / '+selection+' '+line);
});
test('corner and card markets never use the goals',()=>{
 for(const [market,selection,line,status] of [
  ['Rezultat final me Korne','2','','won'],['Rezultat Final Korne','1','','lost'],['Rezultati i pjeses se pare Korne','1','','won'],['Handikap Aziatik Kornet','1 1.5','1.5','won'],['Tek/Cift Korne','Odd','','won'],
  ['Total Korne','Lart 6.5','6.5','won'],['Shuma total e korneve','0-7','','won'],['45/90 Korne','1/2','','won'],['Godet kornen e fundit','2','','won'],['Godet kornen e fundit ne Pj1','1','','won'],
  ['Merr Karton te kuq','Po','','won'],['Pritesi kartona te kuq','Jo','','won'],['Rezultat final me Kartona','2','','won'],['Total Kartona','Lart 2.5','2.5','won'],['Total Kartona Pj1','Poshte 1.5','1.5','won'],
  ['Total Kartona','Lart 3.5','3.5',null] // three yellow and one red: depends on how the red one counts
 ])assert.equal(settle(market,selection,line),status,market+' / '+selection);
 const without=timeline.filter(e=>!['2','3','4'].includes(e.type_id));
 assert.equal(settle('Total Korne','Poshte 9.5','9.5',{},without),null,'no corner events is not zero corners');
 assert.equal(settle('Merr Karton te kuq','Jo','',{},without),null);
 assert.equal(settle('Total Korne','Poshte 9.5','9.5',{},timeline.filter(e=>!(e.type_id==='2'&&e.value==='3'))),null,'a missing corner is noticed');
});
test('a named scorer wins; anyone else stays for the operator because he may not have played',()=>{
 assert.equal(settle('Shenon Gol Lojtari','Welbeck, Danny'),'won');assert.equal(settle('Shenon golin e fundit Lojtari','Welbeck, Danny'),null);
 assert.equal(settle('Shenon golin e pare Lojtari','Welbeck, Danny'),'won');assert.equal(settle('Shenon Gol Lojtari','Torp, Victor'),null);
});
test('live Asian handicaps count from the score when the bet was placed',()=>{
 const live=(selection,line,score)=>settle('Handikap Aziatik',selection,line,{market_id:'6664',acceptance_type:'live',placed_info:score&&JSON.stringify({score})});
 assert.equal(live('1 0','0','0-0'),'lost');assert.equal(live('1 0','0','1-2'),'void','no goal after the bet');
 assert.equal(live('2 -0.5','-0.5','1-0'),'won');assert.equal(live('1 +0.5','+0.5','1-1'),'lost');
 assert.equal(live('1 0','0',null),null,'an old ticket without the score is not guessed');
 assert.equal(live('2 +2.5','+2.5',null),'lost','unless every possible score gives the same result');
});
test('markets without provider data, extra time and unknown options stay open',()=>{
 for(const m of ['Rezultat Final me Faulle','Rez. Final Offside','Lart/Poshte Gjuajtje per gol','L/P R. Anesore P1','Skuadra qe kualifikohet','A do te kete penallti gjate ndeshjes?','Do te kete Autogol?']){assert.equal(rules.owns({market_id:'1',market:m}),false,m);assert(rules.dataMissing(m),m);}
 assert.equal(settle('Dopio Shans','XX'),null);assert.equal(settle('Handikap','1 abc'),null);
 assert.equal(settle('Dopio Shans','X2','',{},[...timeline,ev(1,1,4,'110:00',4)]),null);
 assert.equal(rules.evaluate({market:'Rezultati Pjesës së Parë',selection:'1',odd:2},{timeline:timeline.slice(0,7),score:null,half:{home:1,away:0}}).status,'won','settles at the interval');
 assert.equal(rules.evaluate({market:'Rezultati Pjesës së Dytë',selection:'1',odd:2},{timeline:timeline.slice(0,7),score:null,half:{home:1,away:0}}),null);
});
test('the goal rules in server.js do not pick up other statistics',()=>{
 const fs=require('fs'),vm=require('vm'),source=fs.readFileSync('server.js','utf8'),ctx={marketRules:rules};vm.createContext(ctx);
 vm.runInContext(source.slice(source.indexOf('function norm('),source.indexOf('let settlementRunning=')),ctx);
 for(const m of ['Rezultat Final me Faulle','Shkon ne shtese & Total Gola','Lart/Poshte Offside Alternative'])assert.equal(ctx.marketFamily({market_id:'8979',market:m}),'unknown',m);
 const result=(market_id,market,selection,special_value)=>ctx.evaluateSelection({market_id,market,selection,special_value,odd:2,acceptance_type:'prematch'},ctx.buildStats(timeline,{home:1,away:2}),{finished:true,score:{home:1,away:2}},timeline)?.status;
 assert.equal(result('937','Rezultat final me Korne','1'),'lost');assert.equal(result('1','Rezultat Final','2'),'won');assert.equal(result('19','Handikap Europian','X 1:0','1:0'),'won');
 assert.equal(result('48','Numri i Golave në Ndeshje','Lart 2.5','2.5'),'won');assert.equal(result('10','Dopio Shans','12'),'won');assert.equal(result('6663','Pjesa pare / Pjesa dyte','1-2'),'won');
});
