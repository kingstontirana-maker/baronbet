'use strict';
// What the Center reads under "Rregullat e tregjeve": every market, how it is settled and an
// example. The results of the examples are computed by the engine itself, never typed here.
const rules=require('./settlement-markets'),{explain}=require('./settlement-explain');
const prematchOptions=require('./settlement-options.json');
const ev=(type_id,team,value,minute,game_status)=>({type_id:String(type_id),team:String(team),value:String(value),minute,game_status:String(game_status)});
// Half time 1-0, final 1-2; corners 2-1 and 3-4; yellow cards 1-2, one red card for the guest.
const timeline=[ev(2,1,1,'05:00',1),ev(1,1,1,'12:00',1),ev(40,1,1,'Danny Welbeck',1),ev(2,2,2,'20:00',1),ev(4,1,1,'30:00',1),ev(2,1,3,'40:00',1),ev(5,0,0,'1-0',2),
 ev(1,2,2,'60:00',3),ev(40,2,2,'Haji Wright',3),ev(2,1,4,'61:00',3),ev(2,2,5,'62:00',3),ev(4,2,2,'63:00',3),ev(3,2,1,'70:00',3),ev(4,2,3,'71:00',3),ev(2,2,6,'75:00',3),ev(2,2,7,'80:00',3),ev(1,2,3,'92:00',3),ev(40,2,3,'Haji Wright',3),ev(6,0,0,'1-2',255)];
const example={text:'Pushimi 1-0, finali 1-2. Golat: vendasi 12\', mysafiri 60\' dhe 92\'. Kornet: pushimi 2-1, finali 3-4. Kartona të verdhë 1-2, një i kuq për mysafirin.',score:{home:1,away:2},timeline};
const G={main:'Rezultati',goals:'Golat',halves:'Pjesët',combo:'Kombinimet',order:'Radha e golave dhe lojtarët',corners:'Kornet',cards:'Kartonat',none:'Pa zbardhje automatike'};
const list=[];
// where: P prematch, L live. options: "option" or "option~line".
const add=(group,where,names,text,options='',extra={})=>list.push({group:G[group],where:where==='P'?'Prematch':where==='L'?'Live':'Prematch + Live',names:[].concat(names),text,options:options?options.split(' ; '):[],...extra});
const half1='Zbardhet sapo mbaron pjesa e parë.';

add('main','PL','Rezultat Final','Rezultati në fund të ndeshjes: 1 fiton vendasi, X barazim, 2 fiton mysafiri.','1 ; 2');
add('main','P','Dopio Shans','Fiton kur del njëri nga dy rezultatet e zgjedhura (1X, 12 ose X2).','X2 ; 1X');
add('main','L','DopioShans Live','Fiton kur del njëri nga dy rezultatet e zgjedhura (1X, 12 ose X2).','X2 ; 1X');
add('main','PL','Fitore/Fitore','Skuadra e zgjedhur duhet të fitojë. Barazimi kthen shumën.','2 ; 1');
add('main','P','Vendasi basti ndahet (Home no bet)','Luhet X ose 2. Nëse fiton vendasi, shuma kthehet.','2 ; X');
add('main','P','Udhetuesi basti ndahet (Away no bet)','Luhet 1 ose X. Nëse fiton mysafiri, shuma kthehet.','1');
add('main','P','Handikap','Vija i shtohet vendasit; mysafiri merr të kundërtën. "2 -0.5" do të thotë mysafiri me +0.5. Diferenca zero kthen shumën; vijat .25 dhe .75 ndahen në dy gjysma basti.','2 -0.5~-0.5 ; 2 1~1 ; 1 0.75~0.75');
add('main','L','Handikap Aziatik','Numërohen vetëm golat e shënuar PAS bastit: rezultati në momentin e bastit konsiderohet 0-0. Vija i takon vendasit, mysafiri merr të kundërtën. Biletat e vjetra pa rezultat të ruajtur mbeten në pritje.','2 -0.5~-0.5 ; 1 0~0',{id:'6664',placed:'1-0',note:'Basti u vendos në 1-0'});
add('main','PL','Handikap Europian','Avantazhi (p.sh. 1:0) i shtohet rezultatit final dhe pastaj shihet 1, X ose 2.','X 1:0~1:0 ; 2 1:0~1:0');
add('main','PL','Rezultati i Sakte','Rezultati final duhet të jetë saktësisht ai i zgjedhur.','1:2 ; 0:2',{live:'Rezultati Sakte Live'});
add('main','P','Disa rezultatet te sakta','Fiton kur rezultati final është njëri nga ata të listuar.','1:2, 1:3 or 1:4 ; 1:0, 2:0 or 3:0');
add('main','P',['Pritesi Fiton','Udhetuesi Fiton'],'Dy zgjedhje: skuadra fiton, ose nuk fiton (dopio shans i kundërt).','1X ; 2');
add('main','P','Nje nga skuadrat fiton ndeshjen','12 fiton kur ka fitues, X kur ndeshja mbyllet barazim.','12 ; X');

add('goals','PL','Numri i Golave në Ndeshje','Të gjithë golat e ndeshjes kundrejt vijës. Me vijë të plotë (p.sh. 3) numri i barabartë kthen shumën.','Lart 2.5~2.5 ; Poshte 2.5~2.5');
add('goals','PL','Lart/Poshtë Gola Aziatikë','Të gjithë golat e ndeshjes. Vijat .25 dhe .75 ndahen në dy gjysma: gjysma mund të fitojë, të humbë ose të kthehet.','Lart 2.75~2.75 ; Poshte 3~3');
add('goals','P','Numri i Golave Pritesi','Vetëm golat e vendasit kundrejt vijës.','Poshte 1.5~1.5');
add('goals','P','Numri i Golave Udhetuesi','Vetëm golat e mysafirit kundrejt vijës.','Lart 1.5~1.5');
add('goals','L','Sa Gola do shenohen nga ekipi vendas','Vetëm golat e vendasit kundrejt vijës.','Lart 1.5~1.5',{id:'6763'});
add('goals','L','Sa Gola do shenohen nga ekipi udhetues','Vetëm golat e mysafirit kundrejt vijës.','Lart 1.5~1.5',{id:'6759'});
add('goals','L','Nr-Gola Pritesi','Numri i saktë i golave të vendasit; 3+ do të thotë tre ose më shumë.','1 Gol ; 3+ Gola',{id:'6812'});
add('goals','L','Nr-Gola Udhetuesi','Numri i saktë i golave të mysafirit; 3+ do të thotë tre ose më shumë.','2 Gola ; 0 Gola',{id:'6813'});
add('goals','P',['Pritesi multigola','Udhetuesi multigola'],'Golat e asaj skuadre duhet të jenë brenda intervalit të zgjedhur.','1-2 ; 4+');
add('goals','P','Sasia e Golave Përfundimtare','Të gjithë golat e ndeshjes duhet të jenë brenda intervalit.','2-3 ; 7+');
add('goals','P','Shuma e Saktë e Golave në Ndeshje','Numri i saktë i golave të ndeshjes.','4 ; 2');
add('goals','PL','Gol/JoGol','GG (Gol, Po) fiton kur shënojnë të dyja skuadrat; JG (Jo Gol, Jo) kur të paktën njëra nuk shënon.','GG ; JG',{live:'Gol Jo Gol Live'});
add('goals','PL','Tek/Cift','Shuma e golave të ndeshjes: tek ose çift. Zero gola është çift.','Tek ; Cift');
add('goals','P',['Pritesi Tek/Cift','Udhetuesi Tek/Cift'],'Vetëm golat e asaj skuadre: tek ose çift. Zero gola është çift.','Tek ; Cift');
add('goals','P',['Pritesi fiton me zero','Udhetuesi fiton me zero'],'Po fiton kur skuadra fiton pa pësuar gol.','Po ; Jo');

add('halves','P','Rezultati Pjesës së Parë','Rezultati vetëm i pjesës së parë. '+half1,'1 ; X');
add('halves','L','Rezultati Pjesa I','Rezultati vetëm i pjesës së parë. '+half1,'1 ; X',{id:'6576'});
add('halves','PL','Rezultati Pjesës së Dytë','Vetëm golat e pjesës së dytë: finali minus pushimi.','2 ; X',{live:'Rezultati i Pjeses se Dyte'});
add('halves','P','Dopio Shans - Pjesa 1rë','Dopio shans vetëm për pjesën e parë. '+half1,'1X ; X2');
add('halves','P','Dopio Shans - Pjesa 2të','Dopio shans vetëm për golat e pjesës së dytë.','X2 ; 1X');
add('halves','P','Fitore/Fitore - Pjesa 1rë','Skuadra duhet të fitojë pjesën e parë; barazimi kthen shumën. '+half1,'1 ; 2');
add('halves','P','Fitore - Fitore Pjesa e 2të','Skuadra duhet të fitojë pjesën e dytë; barazimi kthen shumën.','2 ; 1');
add('halves','P','Handikap - Pjesa 1rë','Si Handikap, vetëm me golat e pjesës së parë. '+half1,'1 -0.5~-0.5 ; 1 -1~-1');
add('halves','L','Handikap Aziatik Pjesa 1-rë','Vetëm golat e pjesës së parë të shënuar PAS bastit. '+half1,'2 -0.5~-0.5 ; 1 0~0',{id:'6689',placed:'1-0',note:'Basti u vendos në 1-0'});
add('halves','P','Handikap Aziatik Pjesa 2-të','Si Handikap, vetëm me golat e pjesës së dytë.','2 0.5~0.5 ; 1 2~2');
add('halves','P','Handikap Europian - Pjesa 1rë','Avantazhi i shtohet rezultatit të pjesës së parë. '+half1,'X 0:1~0:1 ; 1 1:0~1:0');
add('halves','L','Handikap Live Pjesa Pare (0:1)','Avantazhi i shtohet rezultatit të pjesës së parë. '+half1,'X 0:1~0:1 ; 1 0:1~0:1',{id:'9099'});
add('halves','P','Handikap Europian Pjesa 2-të','Avantazhi i shtohet vetëm golave të pjesës së dytë.','2 1:0~1:0 ; X 1:0~1:0');
add('halves','PL','Sa Gola Shënohen në Pjesën e 1rë','Golat e pjesës së parë kundrejt vijës. '+half1,'Poshte 1.5~1.5 ; Lart 1.5~1.5');
add('halves','P','Sa Gola Shënohen në Pjesën e 2të','Golat e pjesës së dytë kundrejt vijës ose intervalit.','Lart 1.5~1.5 ; 4+');
add('halves','P','Sasia Golave në Pjesën e 1rë','Golat e pjesës së parë duhet të jenë brenda intervalit. '+half1,'1-2 ; 0');
add('halves','P',['Sa gola shenon Pritesi ne Pjesen e 1re','Sa gola shenon Udhetuesi ne Pjesen e 1re'],'Golat e asaj skuadre në pjesën e parë kundrejt vijës. '+half1,'Lart 0.5~0.5');
add('halves','P',['Sa gola shenon Pritesi ne Pjesen e 2te','Sa gola shenon Udhetuesi ne Pjesen e 2te'],'Golat e asaj skuadre në pjesën e dytë kundrejt vijës.','Lart 0.5~0.5');
add('halves','PL','Lart/Poshte Gola Aziatik ne Pjesen 1','Golat e pjesës së parë; vijat .25 dhe .75 ndahen në dy gjysma. '+half1,'Lart 0.75~0.75 ; Lart 1~1',{live:'Lart/Poshtë Gola Aziatikë në Pjesën e 1rë'});
add('halves','P','Lart/Poshte Gola Aziatik ne Pjesen 2','Golat e pjesës së dytë; vijat .25 dhe .75 ndahen në dy gjysma.','Lart 1.75~1.75 ; Lart 2~2');
add('halves','PL','Gol-Jo Gol në Pjesën e 1rë','A shënojnë të dyja skuadrat në pjesën e parë. Te butonat 1/2: 1 = Gol, 2 = Jo Gol. '+half1,'Jo ; Po',{live:'Gol JoGol Pjesa 1 Live'});
add('halves','PL','Gol-Jo Gol në Pjesën e 2të','A shënojnë të dyja skuadrat në pjesën e dytë. Te butonat 1/2: 1 = Gol, 2 = Jo Gol.','JG ; GG',{live:'Gol / Jo Gol Ne P2'});
add('halves','P','Tek/Cift Pjesa e 1rë','Shuma e golave të pjesës së parë: tek ose çift. '+half1,'Tek ; Cift');
add('halves','P','Tek/Cift Pjesa e 2të','Shuma e golave të pjesës së dytë: tek ose çift.','Cift ; Tek');
add('halves','PL','Rezultati i Sakte i Pjeses se 1re','Rezultati i saktë në pushim. "Të tjera" fiton kur një skuadër ka 3 ose më shumë gola. '+half1,'1:0 ; Te Tjera',{live:'Rezultati Sakte Pjesa 1 Live'});
add('halves','P','Rezultat i Sakte Pjesa - 2të','Rezultati i saktë vetëm i pjesës së dytë. "Other" fiton kur një skuadër ka 3 ose më shumë gola.','0:2 ; other');
add('halves','P','Pjesa Parë/Rezultat Final','E para është rezultati në pushim, e dyta rezultati final. Duhen të dyja.','1/2 ; 2/2');
add('halves','L','Pjesa pare / Pjesa dyte','Pushim / Final: e para është rezultati në pushim, e dyta rezultati final i ndeshjes.','1-2 ; X-2',{id:'6663'});
add('halves','P','Rezultat i Sakte Pjesa 1/Final','Rezultati i saktë në pushim dhe në fund. "4plus" do të thotë 4 ose më shumë gola gjithsej.','1-0 1-2 ; 1-0 4plus');
add('halves','P','Në Cilën Pjesë do të Shënohen më Shumë Gola','Krahasohen golat e pjesës së parë me të dytën.','Pjesen e 2te ; Barazim');
add('halves','P',['Pjesa qe shenon me shume gola Pritesi','Pjesa qe shenon me shume gola Udhetuesi'],'Krahasohen golat e asaj skuadre në dy pjesët.','Pjesen e 1re ; Pjesen e 2te');
add('halves','P',['Pritesi fiton te dy pjeset','Udhetuesi fiton te dy pjeset'],'Skuadra duhet të fitojë veçmas pjesën e parë dhe të dytën.','Jo ; Po');
add('halves','P',['Pritesi fiton nje nga pjeset','Udhetuesi fiton nje nga pjeset'],'Mjafton që skuadra të fitojë njërën pjesë.','Po ; Jo');
add('halves','P',['Pritesi shenon ne te dy pjeset','Udhetuesi shenon ne te dy pjeset'],'Skuadra duhet të shënojë në secilën pjesë.','Jo ; Po');
add('halves','L','Shenon Pritesi ne P1/P2','Vendasi duhet të shënojë në secilën pjesë.','Jo ; Po',{id:'6816'});
add('halves','L','Shenon Udhetuesi ne P1/P2','Mysafiri duhet të shënojë në secilën pjesë.','Jo ; Po',{id:'6817'});
add('halves','L','Shenon Pritesi ne P2','Vendasi duhet të shënojë në pjesën e dytë.','Jo ; Po',{id:'6818'});
add('halves','L','Shenon Udhetuesi ne P2','Mysafiri duhet të shënojë në pjesën e dytë.','Po ; Jo',{id:'6819'});

const bothParts='Duhet të dalin të dyja pjesët e zgjedhjes: ';
add('combo','P','Rezultat Final & Nr i Golave në Ndeshje',bothParts+'rezultati final dhe numri i golave të ndeshjes.','2/3+ ; 2/0-2');
add('combo','PL','Rezultat Final/Gol-Jo Gol',bothParts+'rezultati final dhe Gol/Jo Gol.','2/Gol ; 2/JoGol',{live:'Rezultat Final/Gol-Gol'});
add('combo','L',['Rezultati Final Gola 3+','Rezultati Final Gola 4+'],bothParts+'rezultati final dhe të paktën 3 gola (4 te "Gola 4+").','2|3+ ; 1|3+');
add('combo','P','Dopio Shans me Kombinime',bothParts+'dopio shansi final dhe numri i golave.','X2_3+ ; 1X_2+');
add('combo','P','Dopio Shans & Gol/JGol',bothParts+'dopio shansi final dhe Gol/Jo Gol.','X2_Gol ; X2_JoGol');
add('combo','P','Dopio shans(koha e plote) & Gol/JoGol Pj1',bothParts+'dopio shansi final dhe Gol/Jo Gol në pjesën e parë.','X2/JoGol ; X2/Gol');
add('combo','P','Dopio shans(koha e plote) & Gol/JoGol Pj2',bothParts+'dopio shansi final dhe Gol/Jo Gol në pjesën e dytë.','X2/JoGol ; X2/Gol');
add('combo','P','Dopio shans Pj1 & Gol/JoGol',bothParts+'dopio shansi dhe Gol/Jo Gol, të dyja për pjesën e parë. '+half1,'1X/JoGol ; X2/JoGol');
add('combo','P','Dopio shans Pj2 & Gol/JoGol',bothParts+'dopio shansi dhe Gol/Jo Gol, të dyja për pjesën e dytë.','X2/JoGol ; 1X/JoGol');
add('combo','P','RP1/RP2 & Gol/JoGol',bothParts+'Gol/Jo Gol në pjesën e parë dhe Gol/Jo Gol në të dytën.','JG/ JG ; GG / JG');
add('combo','P','RP1 & Gol/Jo Gol',bothParts+'rezultati i pjesës së parë dhe Gol/Jo Gol në atë pjesë. '+half1,'Pritesi/JoGol ; Barazim/ Gol');
add('combo','P','RP2 & Gol/Jo Gol',bothParts+'rezultati i pjesës së dytë dhe Gol/Jo Gol në atë pjesë.','2/JoGol ; 2/Gol');
add('combo','P','Gol-jo Gol/Totali golave',bothParts+'Gol/Jo Gol dhe numri i golave të ndeshjes.','Gol/3+ ; JoGol/3+');
add('combo','P','Gol/JoGol - Shuma golave 3.5',bothParts+'Gol me 4+ gola, ose Jo Gol me 0-3 gola.','Gol|4+ ; JoGol|0-3');
add('combo','P','45/90 & Numri i Golave në Ndeshje',bothParts+'pushim/final dhe golat e gjithë ndeshjes.','1-2/3+ ; 1-2/4+');
add('combo','P','45/90 & Numri i Golave në Pjesën e Parë',bothParts+'pushim/final dhe golat e pjesës së parë.','1-2/1+ ; 1-2/2+');
add('combo','P','45/90 & Numri i sakte i golave',bothParts+'numri i saktë i golave të ndeshjes dhe pushim/final.','3 1/2 ; 2 1/X');
for(const [n,w] of [['Fiton Pritesi','fiton vendasi'],['Barazim','ndeshja mbyllet barazim'],['Fiton Udhetuesi','fiton mysafiri']]){
 add('combo','P',n+' ose Gol/JoGol','Po fiton kur '+w+', ose kur shënojnë të dyja skuadrat. Mjafton njëra.','Po ; Jo');
 add('combo','P',n+' ose 3+','Po fiton kur '+w+', ose kur ka 3 gola a më shumë. Mjafton njëra.','Po ; Jo');
 add('combo','P',n+(n==='Fiton Pritesi'?' ose 0-2Gola':' ose 0-2 Gola'),'Po fiton kur '+w+', ose kur ka 0 deri 2 gola. Mjafton njëra.','Po ; Jo');
 add('combo','P',n+(n==='Barazim'?' pa gola':' pa pesuar gol')+' ose njeri nga ekipet perfundon pa pesuar gol','Po fiton kur '+w+', ose kur të paktën njëra skuadër nuk pëson gol. Mjafton njëra.','Po ; Jo');
}

add('order','P','Cila Skuadër Shënon Golin e 1rë','Skuadra që shënon golin e parë. Pa gola fiton "S\'ka Gol".','1~1 ; 2~1');
add('order','L',['Shenon golin e pare (skuadra)','Shenon golin e dyte (skuadra)','Shenon golin e trete (skuadra)','Shenon golin e katert (skuadra)','Shenon golin e peste (skuadra)'],'Skuadra që shënon golin me atë radhë (i parë, i dytë, i tretë…) në gjithë ndeshjen. "S\'ka Gol" fiton kur ai gol nuk vjen.','1 ; S\'ka Gol');
add('order','L',['Shenon Golin e 2 Pjesa1','Shenon Golin e 1 Pjesa1','Shenon Golin e 3 Pjesa1'],'Skuadra që shënon golin me atë radhë brenda pjesës së parë. "S\'ka Gol" fiton kur ai gol nuk vjen. '+half1,'S\'ka Gol ; 1');
add('order','P','Cila Skuadër Shënon Golin e fundit','Skuadra që shënon golin e fundit të ndeshjes.','2 ; 1');
add('order','P','Goli i Pare ne Pjese te Pare','Skuadra që shënon golin e parë brenda pjesës së parë. '+half1,'1 1~1 ; S\'ka 1~1');
add('order','P',['Koha e shenimit te Golit 1re (10 minuta)','Koha e shenimit te Golit 1re (15 minuta)'],'Minuta e golit të parë duhet të jetë brenda intervalit. Minutat shtesë llogariten si 45 ose 90. Pa gola, humbet.','31-40 1~1');
add('order','P','Ka Gol/Nuk ka gol 0-29','KG fiton kur ka gol deri në minutën 29. Goli në minutën 30 mbetet për operatorin.','KG ; NKG');
add('order','P','Shenon Gol Lojtari','Fiton kur emri është te golashënuesit. Kur nuk është, mbetet për operatorin, sepse furnizuesi nuk tregon nëse lojtari ka luajtur.','Welbeck, Danny ; Torp, Victor');
add('order','P','Shenon golin e pare Lojtari','Fiton kur lojtari shënon golin e parë. Përndryshe mbetet për operatorin.','Welbeck, Danny ; Wright, Haji');
add('order','P','Shenon golin e fundit Lojtari','Fiton kur lojtari shënon golin e fundit. Përndryshe mbetet për operatorin.','Wright, Haji ; Welbeck, Danny');

const cornerNote=' Nëse furnizuesi nuk ka dërguar asnjë korner, mbetet për operatorin.';
add('corners','P',['Rezultat final me Korne','Rezultat Final Korne'],'Kush ka më shumë kornere në gjithë ndeshjen.'+cornerNote,'2 ; 1');
add('corners','P',['Rezultati i pjeses se pare Korne','Rezultati P1 Korne'],'Kush ka më shumë kornere në pjesën e parë. '+half1,'1 ; X');
add('corners','P','Handikap Aziatik Kornet','Si Handikap, por me kornere. Vija i takon vendasit.','1 1.5~1.5 ; 1 -0.5~-0.5');
add('corners','P','Handika Aziatik Korne Pj1','Si Handikap, me kornerët e pjesës së parë. '+half1,'1 -0.5~-0.5 ; 2 -0.5~-0.5');
add('corners','P','Total Korne','Të gjithë kornerët e ndeshjes kundrejt vijës.'+cornerNote,'Lart 6.5~6.5 ; Poshte 6.5~6.5');
add('corners','L','Lart/Poshtë Korne','Të gjithë kornerët e ndeshjes kundrejt vijës.'+cornerNote,'Lart 6.5~6.5 ; Poshte 6.5~6.5',{id:'6615'});
add('corners','L','Lart/Poshtë Korne Totali','Lart, Poshtë ose numri i saktë i kornerëve të ndeshjes.','Sakte 7 ; Lart 7.5',{id:'6784'});
add('corners','P','Total Korne Pj1','Kornerët e pjesës së parë kundrejt vijës. '+half1,'Poshte 3.5~3.5 ; Lart 3.5~3.5');
add('corners','L',['Lart/Poshtë Korne Pjesa 1-rë','Lart/Poshtë Korne Totali Pjesa 1-rë'],'Kornerët e pjesës së parë kundrejt vijës. '+half1,'Lart 2.5~2.5 ; Poshte 2.5~2.5');
add('corners','P','Shuma total e korneve','Kornerët e ndeshjes duhet të jenë brenda intervalit.','7+ ; 13+');
add('corners','P','Tek/Cift Korne','Shuma e kornerëve të ndeshjes: tek (Odd) ose çift (Even).','Odd ; Even');
add('corners','P','45/90 Korne','Kush ka më shumë kornere në pushim dhe kush në fund.','1/2 ; 2/2');
add('corners','P','Ne cilen pjese do behen me shume korne','Krahasohen kornerët e pjesës së parë me të dytën.','Pj2 ; Pj1');
add('corners','L','Shenon me shume korne','Skuadra me më shumë kornere në gjithë ndeshjen. Kur janë të barabarta, vendos operatori.','2 ; 1');
add('corners','L',['L/PK 50-60','L/PK 60-70'],'A goditet korner midis atyre minutave: Lart fiton me të paktën një. Vlen për çdo interval. Korneri pikërisht në minutën e kufirit e lë për operatorin, kur e ndryshon rezultatin.','Lart ; Poshte');
add('order','L',['L/PG 10-20','L/PG 70-80'],'A ka gol midis atyre minutave: Lart fiton me të paktën një. Vlen për çdo interval. Goli pikërisht në minutën e kufirit e lë për operatorin, kur e ndryshon rezultatin.','Lart ; Poshte');
add('order','L',['RF-50Min','RF-70Min'],'Rezultati në atë minutë. Vlen për çdo minutë. Goli pikërisht në atë minutë e lë për operatorin, kur e ndryshon rezultatin.','1 ; 2');
add('order','L',['Goli i Pare Shenohet perpara min. 40:00','Goli i Dyte Shenohet perpara min. 80:00','Goli i Dyte i Pritesit perpara min. 70:00'],'Po fiton kur ai gol vjen para minutës së shkruar. Vlen për çdo minutë. Goli pikërisht në atë minutë mbetet për operatorin.','Po ; Jo');
add('halves','L','Dopio Shans ne P1','Fiton kur pjesa e parë mbyllet me njërin nga dy rezultatet e zgjedhura. '+half1,'1X ; X2');
add('order','L','Shenon gol gjate ndeshjes Lojtari','Fiton kur lojtari është te golashënuesit. Nëse nuk është, vendos operatori, sepse mund të mos ketë luajtur.','Danny Welbeck');
add('corners','PL','Godet kornen e fundit','Skuadra që godet kornerin e fundit të ndeshjes.','2 ; 1');
add('corners','P','Godet kornen e fundit ne Pj1','Skuadra që godet kornerin e fundit të pjesës së parë. '+half1,'1 ; 2');
add('corners','L',['Godet kornen e dyte','Godet kornen e trete','Godet kornen e katert','Godet kornen e peste'],'Skuadra që godet kornerin me atë radhë. Nëse ai korner nuk goditet, mbetet për operatorin.','2 ; 1');
add('corners','L','Gara e Korneve','Skuadra që arrin e para numrin e kornerëve (3, 5, 7, 9). X fiton kur nuk e arrin asnjëra.','1 3~3 ; X 5~5',{id:'6654'});

const redNote=' Kur ka karton të kuq, zbardhet vetëm nëse rezultati është i njëjtë në çdo mënyrë numërimi.';
add('cards','P',['Rezultat final me Kartona'],'Kush ka më shumë kartona në ndeshje.'+redNote,'2 ; 1');
add('cards','P','Rezultati i pjeses se pare me Kartona','Kush ka më shumë kartona në pjesën e parë. '+half1,'1 ; X');
add('cards','P','Total Kartona','Të gjithë kartonat e ndeshjes kundrejt vijës.'+redNote,'Lart 2.5~2.5 ; Lart 3.5~3.5');
add('cards','P','Total Kartona Pj1','Kartonat e pjesës së parë kundrejt vijës. '+half1,'Lart 0.5~0.5 ; Lart 1.5~1.5');
add('cards','P',['Numri i sakte i Kartonave'],'Numri i saktë i kartonave të ndeshjes.'+redNote,'8 ; 2');
add('cards','P',['Numri i sakte i Kartonave Pritesi','Numri i sakte i Kartonave Udhetuesi'],'Numri i saktë i kartonave të asaj skuadre.'+redNote,'0-1 ; 4+');
add('cards','L','Lart/Poshtë Kartona','Të gjithë kartonat e ndeshjes kundrejt vijës.'+redNote,'Lart 2.5~2.5 ; Poshte 2.5~2.5');
add('cards','P','Te dy ekipet marrin Kartona te Kuq','Po fiton kur secila skuadër merr të paktën një karton të kuq.','Po ; Jo');
add('cards','P','Merr Karton te kuq','Po fiton kur ka të paktën një karton të kuq në ndeshje.','Po ; Jo');
add('cards','P',['Pritesi kartona te kuq','Udhetuesi kartona te kuq'],'Po fiton kur ajo skuadër merr karton të kuq.','Jo ; Po');
add('cards','P',['Kartona te kuq Pj1','Kartona te kuq udhetuesi Pj1'],'Po fiton kur ka karton të kuq në pjesën e parë. '+half1,'Po');

const manual='Furnizuesi nuk e dërgon këtë të dhënë pas ndeshjes, prandaj rezultatin e vendos operatori.';
add('none','P',['Rezultat Final me Faulle','Rezultati me Faulla i pjeses se pare','Rezultati me Faulle i pjeses se dyte','Lart/Posht Faulla (Alternative)','L/P Faulla P1','L/P Faulla P2'],'Faullet. '+manual);
add('none','P',['Rez. Final Offside','Rezultati me Offside i pjeses se pare','Rezultati me Offside i pjeses se dyte','Lart/Poshte Offside Alternative','L/P Offside P1','L/P Offside P2'],'Offside. '+manual);
add('none','P',['RF goditje per gol','Rezultati me Goditje per Gol i pjeses se pare','Rezultati me Goditje per Gol i pjeses se dyte','Lart/Poshte Gjuajtje per gol','Lart/Poshte Gjuajtje per gol P1','Lart/Poshte Gjuajtje per gol P2'],'Goditjet për gol. '+manual);
add('none','P',['RF rivenie anesore','Rezultati me Rivenie Anesore i pjeses se pare','Lart/Poshte Rivenie Anesore (Alternative)','L/P R. Anesore P1','Rivenie ansore perpara faullit'],'Rivëniet anësore. '+manual);
add('none','P',['A do te kete penallti gjate ndeshjes?','Ka penallti ne pjese te pare','Ka penallti ne pjese te dyte','Gjuan penalltine e parë','Do te kete Autogol?','Gol perpara zevendesimit','Gol perpara kornes'],'Penalltitë, autogolat dhe ngjarjet e veçanta. '+manual);
add('none','PL',['Skuadra qe kualifikohet','A do te kete kohe shtese?','A do shkoje ndeshja me penallti?','Shkon ne shtese & Total Gola','Metoda e Fitores'],'Kualifikimi, shtesat dhe penalltitë. '+manual);
add('none','L',['Fitohet Loja ne Shtese','Fitohet Loja mbas Penalltive','Menyra e Fitores'],'Shtesat dhe penalltitë. '+manual);

// Every option of the live markets; the prematch ones are listed in settlement-options.json.
const lines=(from,to,step,make)=>{const out=[];for(let x=from;x<=to+1e-9;x+=step)out.push(...make(Number(x.toFixed(2))));return out;};
const overUnder=(from,to)=>lines(from,to,1,x=>[['Lart '+x,String(x)],['Poshte '+x,String(x)]]);
const asian=max=>lines(-max,max,.25,x=>{const l=(x>0?'+':'')+x;return [['1 '+l,l],['2 '+l,l]];});
const plain=(...o)=>o.map(x=>[x]);
const exactCorners=(from,to)=>lines(from,to,1,x=>[['Lart '+(x+.5),String(x+.5)],['Sakte '+x,''],['Poshte '+(x-.5),String(x-.5)]]);
function liveOptions(name){
 const k=rules.key(name);let m;
 if(/^rf-/.test(k))return plain('1','X','2');if(/^l\/p[gk] /.test(k))return plain('Lart','Poshte');if(/kartona$/.test(k))return overUnder(1.5,7.5);if(k==='shenon me shume korne')return plain('1','2');
 if(/^dopio ?shans/.test(k))return plain('1X','12','X2');
 if(k==='handikap aziatik')return asian(3);if(/^handikap aziatik pjesa/.test(k))return asian(1.5);
 if(/^sa gola do shenohen/.test(k))return overUnder(.5,7.5);if(/^nr-gola/.test(k))return plain('0 Gola','1 Gol','2 Gola','3+ Gola');
 if(/^handikap live/.test(k)){const l=name.match(/\((\d:\d)\)/)[1];return ['1','X','2'].map(x=>[x+' '+l,l]);}
 if(k==='pjesa pare/pjesa dyte')return ['1','X','2'].flatMap(a=>['1','X','2'].map(b=>[a+'-'+b]));
 if((m=k.match(/^rezultati final gola (\d)\+$/)))return plain('1|'+m[1]+'+','X|'+m[1]+'+','2|'+m[1]+'+');
 if(/^shenon golin e \w+/.test(k))return plain('1',"S'ka Gol",'2');if(/^godet kornen/.test(k))return plain('1','2');
 if(k==='gara e korneve')return ['3','5','7','9'].flatMap(x=>['1','X','2'].map(w=>[w+' '+x,x]));
 if(/korne totali pjesa/.test(k))return exactCorners(2,8);if(/korne totali/.test(k))return exactCorners(3,15);if(/korne pjesa/.test(k))return overUnder(1.5,8.5);if(/korne$/.test(k))return overUnder(2.5,16.5);
 if(/^rezultati pjesa i$/.test(k))return plain('1','X','2');
 return plain('Po','Jo');
}
// One row for every market name.
const rows=list.flatMap(m=>m.group===G.none?[{...m}]:m.names.map(name=>{
 const live=m.where==='Live',options=/Lojtari/.test(name)?[['Emri i lojtarit']]:live?liveOptions(name):prematchOptions[rules.key(name)]||[['Po'],['Jo']];
 return {...m,names:m.live?[name,m.live]:[name],detail:{name,id:m.id||(live?'6000':'1'),live,placed:!!m.placed,options}};
}));

// settle(selection, match) is the engine: it returns the outcome or null.
function build(settle){
 const run=(market,m,option)=>{const [selection,line='']=option.split('~');
  const out=settle({market,market_id:m.id||(m.where==='Live'?'6000':'1'),acceptance_type:m.where==='Live'?'live':'prematch',selection,special_value:line,odd:2,placed_info:m.placed?JSON.stringify({score:m.placed}):null},example);
  return {option:selection,result:out?.status||'pending'};};
 // A row made from a shared one takes its own options when the shared example is not one of them.
 const own=m=>{const shown=m.options.map(o=>run(m.names[0],m,o));return m.group===G.none||shown.some(e=>e.result!=='pending')?shown:m.detail.options.slice(0,3).map(o=>run(m.names[0],m,o.join('~')));};
 return {example:example.text,groups:Object.values(G),markets:rows.map((m,id)=>({id,group:m.group,where:m.where,names:m.names,text:m.text,note:m.note||'',auto:m.group!==G.none,combinations:m.detail?m.detail.options.length:0,examples:own(m)}))};
}
function mount(app,guard,settle){
 let ready;const details=new Map();
 app.get('/api/center/settlement-rules',guard,(req,res)=>res.json(ready||=build(settle)));
 // Computed on the first look at a market, then kept.
 app.get('/api/center/settlement-rules/:id',guard,async(req,res)=>{try{const id=Number(req.params.id),row=rows[id];if(!row?.detail)return res.status(404).json({error:'Tregu nuk u gjet.'});if(!details.has(id))details.set(id,explain(row.detail,settle));const {name,scene,options}=await details.get(id);res.json({name,scene,text:row.text,where:row.where,options:options.map(({results,...o})=>o)});}catch(e){details.delete(Number(req.params.id));res.status(500).json({error:'Shpjegimi i tregut dështoi.'});}});
}
module.exports={build,mount,list,rows,key:rules.key};
