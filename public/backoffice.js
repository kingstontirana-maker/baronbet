localStorage.removeItem('sportsbook_token'); // Discard legacy persistent credentials.
'use strict';

const $=id=>document.getElementById(id);
const esc=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const paths={grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',users:'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M22 21v-2a4 4 0 0 0-3-3.87 M16 3.13a4 4 0 0 1 0 7.75',shield:'M12 22s9-4 9-11V5l-9-3-9 3v6c0 7 9 11 9 11 M8 12l3 3 5-6',tree:'M12 3v6 M5 14v-5h14v5 M3 14h4v5H3z M17 14h4v5h-4z M10 1h4v4h-4z',ticket:'M4 3h16v6a3 3 0 0 0 0 6v6H4v-6a3 3 0 0 0 0-6V3 M13 6v2 M13 11v2 M13 16v2',live:'M2 12h4l3-8 6 16 3-8h4',risk:'M12 3 2 21h20L12 3 M12 9v5 M12 18h.01',wallet:'M3 6h17v15H3V6 M3 6V3h14v3 M16 11h6v6h-6z M18 14h.01',chart:'M3 3v18h18 M7 16v-5 M12 16V7 M17 16V4',key:'M14 4a6 6 0 1 0 0 12 6 6 0 0 0 0-12 M9 14l-7 7 M3 20l-1-3 M6 17l-1-3 M16 8h.01',audit:'M6 3h12v18H6z M9 7h6 M9 11h6 M9 15h4',settings:'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M12 2v3 M12 19v3 M2 12h3 M19 12h3 M5 5l2 2 M17 17l2 2 M5 19l2-2 M17 7l2-2',arrow:'M5 12h14 M14 7l5 5-5 5',plus:'M12 5v14 M5 12h14',refresh:'M20 7V3l-4 4 M20 7a8 8 0 1 0 0 10 M20 3h-4',calendar:'M4 5h16v16H4z M4 10h16 M8 3v4 M16 3v4',clock:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18 M12 7v5l3 2',search:'M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14 M15 15l6 6',check:'M5 12l4 4L19 6',server:'M3 3h18v7H3z M3 14h18v7H3z M6 6h.01 M6 17h.01',logout:'M9 3H3v18h6 M9 12h12 M17 8l4 4-4 4',
 dashboard:'M3 3h7v9H3z M14 3h7v5h-7z M14 12h7v9h-7z M3 16h7v5H3z',
 football:'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20 M12 7.5l4 2.9-1.5 4.7h-5L8 10.4z M12 7.5V2.6 M16 10.4l4.6-1.6 M14.5 15.1l2.8 4 M9.5 15.1l-2.8 4 M8 10.4 3.4 8.8',
 ticketCheck:'M4 3h16v6a3 3 0 0 0 0 6v6H4v-6a3 3 0 0 0 0-6V3 M8.5 12l2.5 2.5 4.5-5',
 briefcase:'M3 7h18v13H3z M8 7V4h8v3 M3 13h18 M11 13v2h2v-2',
 idcard:'M3 5h18v14H3z M9 9a2 2 0 1 0 0 4 2 2 0 0 0 0-4 M5.5 17a3.5 3.5 0 0 1 7 0 M15 10h3 M15 14h3',
 bell:'M6 9a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8 M10.3 21a2 2 0 0 0 3.4 0',
 monitor:'M2 4h20v13H2z M8 21h8 M12 17v4 M5 11h3l2-4 3 7 2-3h4',
 broadcast:'M12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4 M7.8 7.8a6 6 0 0 0 0 8.4 M16.2 7.8a6 6 0 0 1 0 8.4 M4.9 4.9a10 10 0 0 0 0 14.2 M19.1 4.9a10 10 0 0 1 0 14.2',
 dice:'M4 4h16v16H4z M8.5 7.3a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4 M15.5 7.3a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4 M12 10.8a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4 M8.5 14.3a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4 M15.5 14.3a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4',
 spade:'M12 3C9 7 4 9.5 4 13.5a3.5 3.5 0 0 0 6.5 1.8L9 21h6l-1.5-5.7A3.5 3.5 0 0 0 20 13.5C20 9.5 15 7 12 3',
 rules:'M9 3h6v3H9z M7 4.5H5V21h14V4.5h-2 M8 11l1.5 1.5L12 10 M14 11h3 M8 16l1.5 1.5L12 15 M14 16h3',
 sliders:'M4 6h9 M17 6h3 M15 4v4 M4 12h3 M11 12h9 M9 10v4 M4 18h11 M19 18h1 M17 16v4',
 lock:'M5 11h14v10H5z M8 11V7a4 4 0 0 1 8 0v4 M12 15v2.5',
 history:'M3 12a9 9 0 1 0 3-6.7 M3 4v5h5 M12 7v5l3.5 2'};
const icon=name=>`<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[name]||paths.grid}"/></svg>`;
const labels={center:'Qendra',operator:'Operator',partner:'Partner',admin:'Administrator',senior:'Senior',supermanager:'Senior (legacy)',manager:'Manager',agent:'Agjent',user:'User'};
const children={center:['partner','operator'],partner:['admin'],admin:['senior'],senior:['manager'],supermanager:['manager'],manager:['agent'],agent:['user']};
const statusLabels={active:'Aktiv',disabled:'Çaktivizuar',suspended:'Pezulluar',locked:'Kyçur',archived:'Arkivuar',blocked:'Bllokuar',pending:'Në pritje',accepted:'Pranuar',won:'Fituar',lost:'Humbur',void:'Void',cancelled:'Anuluar',rejected:'Refuzuar'};
const limitLabels={max_bet:'Basti maksimal',max_payout:'Pagesa maksimale',max_exposure:'Ekspozimi maksimal',max_users:'Numri maksimal i userëve',max_agents:'Numri maksimal i agjentëve',max_managers:'Numri maksimal i managerëve'};
const money=value=>new Intl.NumberFormat('de-DE',{style:'currency',currency:'EUR',maximumFractionDigits:2}).format(Number(value)||0);
const number=value=>new Intl.NumberFormat('de-DE').format(Number(value)||0);
function date(value){if(!value)return '—';const raw=String(value),d=new Date(raw.includes('T')?raw:raw.replace(' ','T')+'Z');return Number.isNaN(d.getTime())?raw:d.toLocaleString('sq-AL',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'});}
const badge=value=>`<span class="badge ${Object.hasOwn(statusLabels,value)?value:''}"><i class="status-dot"></i>${esc(statusLabels[value]||value)}</span>`;
const button=(label,action,kind='',symbol='')=>`<button type="button" class="button ${kind}" data-action="${esc(action)}">${symbol?icon(symbol):''}${esc(label)}</button>`;
const link=(label,route,kind='',symbol='')=>`<a class="button ${kind}" href="#/${route}">${symbol?icon(symbol):''}${esc(label)}</a>`;
const accountLink=u=>`<a class="account-cell" href="#/account/${u.id}/profile"><span class="account-initial">${esc(u.username.slice(0,2).toUpperCase())}</span><span><strong>${esc(u.username)}</strong><span class="subline">#${u.id}</span></span></a>`;
const empty=(title='Nuk ka të dhëna',detail='Regjistrimet do të shfaqen këtu sapo të jenë të disponueshme.')=>`<div class="empty-state">${icon('grid')}<strong>${esc(title)}</strong>${esc(detail)}</div>`;
function table(rows,columns){return rows.length?`<div class="table-wrap"><table><thead><tr>${columns.map(([label])=>`<th scope="col">${esc(label)}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${columns.map(([,render])=>`<td>${render(row)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:empty();}
function panel(title,subtitle,body,action=''){return `<section class="panel"><div class="panel-heading"><div><h2>${esc(title)}</h2>${subtitle?`<p>${esc(subtitle)}</p>`:''}</div>${action}</div>${body}</section>`;}
const metric=(label,value,note,symbol,highlight=false)=>`<article class="metric${highlight?' highlight':''}">${highlight?'<span class="accent-line"></span>':''}<div class="metric-label">${esc(label)}<span class="metric-icon">${icon(symbol)}</span></div><div class="metric-value">${esc(value)}</div><p class="metric-note">${esc(note)}</p></article>`;
let me,permissions=new Set(),routeVersion=0,routeAbort=null,routeTimer=null,currentRoute='',rangeState={preset:'today',from:'',to:''};
const pendingTransfers=new Map();
const can=permission=>permissions.has(permission);
let sessionToken=sessionStorage.getItem('sportsbook_token')||'';
const modules=[
  {key:'dashboard',title:'Pasqyra e platformës',nav:'Pasqyra',description:'Një pamje e qartë e aktivitetit, financave dhe rrjetit tuaj.',icon:'dashboard',permission:'reports.view',group:'PËRMBLEDHJA'},
  {key:"sport-competitions",title:"Sport & Competitions",nav:"Sport & Competitions",description:"Organizimi i turnamenteve dhe kufizimet për bastet.",icon:"football",center:true,group:"MENAXHIMI"},
  {key:'ticket-accept',title:'Ticket Accept',nav:'Ticket Accept',description:'Biletat në pritje · Prematch dhe Live',icon:'ticketCheck',permission:'bets.view',operator:true},
  {key:'user-management',title:'User Management',nav:'User Management',description:'Llogaritë, stafi dhe struktura e rrjetit në një vend.',icon:'users',permission:'users.view',center:true,group:'MENAXHIMI'},
  {key:'partners',title:'Partnerët',nav:'Partnerët',description:'Menaxhoni partnerët dhe hyni në rrjetin e secilit.',icon:'briefcase',permission:'users.view',center:true,group:'MENAXHIMI I RRJETIT'},
  {key:'operators',title:'Operatorët e Qendrës',nav:'Operatorët',description:'Llogaritë e stafit operacional dhe akseset e tyre.',icon:'shield',permission:'users.view',center:true},
  {key:'accounts',title:'Llogaritë',nav:'Llogaritë',description:'Llogaritë brenda strukturës suaj, të organizuara sipas rolit.',icon:'idcard',permission:'users.view'},
  {key:'network',title:'Hierarkia e rrjetit',nav:'Rrjeti',description:'Eksploroni marrëdhëniet dhe strukturën e çdo dege.',icon:'tree',permission:'users.view'},
  {key:'bets',title:'Menaxhimi i biletave',nav:'Biletat',description:'Kontrolloni biletat, propozoni koeficientë dhe administroni rezultatet.',icon:'ticket',permission:'bets.view',group:'OPERACIONET'},
  {key:'notifications',title:'Njoftimet e platformës',nav:'Njoftime',description:'Probleme të identifikuara automatikisht dhe historiku i tyre.',icon:'bell',center:true},
  {key:'api-monitor',title:'API Monitor',nav:'API Monitor',description:'Live requests, response times and connection health.',icon:'monitor',center:true},
  {key:'live',title:'Monitorimi live',nav:'Live',description:'Ndeshjet aktive dhe gjendja e furnizimit me të dhëna.',icon:'broadcast',permission:'bets.view'},
  {key:'risk',title:'Risk & ekspozim',nav:'Risk Management',description:'Monitoroni detyrimet e hapura dhe përqendrimin e ekspozimit.',icon:'risk',permission:'risk.view'},
  {key:'finance',title:'Financat',nav:'Financat',description:'Balancat, transferimet dhe historiku financiar në një vend.',icon:'wallet',permission:'wallet.view',group:'FINANCA & RAPORTIM'},
  {key:'casino',title:'Casino',nav:'Casino',description:'Seancat e lojërave slot, GGR dhe seancat që kërkojnë verifikim.',icon:'dice',center:true},
  {key:'poker',title:'Poker',nav:'Poker',description:'Seancat e poker-it (klorpoker), transferimet dhe seancat që kërkojnë verifikim.',icon:'spade',center:true},
  {key:'reports',title:'Raportet',nav:'Raportet',description:'Analizoni rezultatet e platformës për periudhën e zgjedhur.',icon:'chart',permission:'reports.view'},
  {key:'permissions',title:'Rolet & permissions',nav:'Permissions',description:'Përcaktoni saktësisht çfarë mund të bëjë çdo llogari.',icon:'key',permission:'permissions.manage',center:true,group:'ADMINISTRIMI'},
  {key:'platform-rules',title:'Rregullat e lojës',nav:'Rregullat e lojës',description:'Kombinimet e lejuara në një biletë dhe koha maksimale në pritje.',icon:'rules',center:true},
  {key:'audit',title:'Regjistri i auditimit',nav:'Audit Logs',description:'Historiku i veprimeve administrative dhe ndryshimeve financiare.',icon:'history',permission:'audit.view'},
  {key:'configuration',title:'Konfigurimi i pranimit',nav:'Konfigurime',description:'Rregulla të veçanta për pranimin automatik të biletave Live dhe Prematch.',icon:'sliders',operator:true,permission:'bets.accept'},
  {key:'security',title:'Siguria e llogarisë',nav:'Siguria',description:'Menaxhoni fjalëkalimin, kontrolloni sesionet dhe hyrjet tuaja.',icon:'lock'}
];
const allowed=m=>(!m.permission||can(m.permission))&&(!m.center||me.role==='center')&&(!m.operator||me.role==='operator');
function notice(text,error=false){$('message').textContent=text;$('message').className='notice'+(error?' error':'');$('message').hidden=!text;}
// While the server restarts (every deploy, ~30-60 s) the proxy answers 502/503/504 without JSON,
// or the connection drops. Reads and idempotent writes wait for it instead of showing an error.
const RESTART_WAIT=[1,2,3,4,5,5,5,8,8,10,10,10,10];
let restartNotice=false;
async function api(url,method='GET',body,key,signal){
  const retryable=method==='GET'||!!key;
  let response;
  for(let attempt=0;;attempt++){
    let restarting=false;
    try{
      response=await fetch(url,{method,headers:{Authorization:'Bearer '+sessionToken,'Content-Type':'application/json',...(key?{'Idempotency-Key':key}:{})},body:body===undefined?undefined:JSON.stringify(body),signal});
      restarting=[502,503,504].includes(response.status)&&!/json/i.test(response.headers.get('content-type')||'');
    }catch(error){if(error.name==='AbortError'||signal?.aborted||!retryable)throw error;restarting=true;}
    if(!restarting||!retryable||attempt>=RESTART_WAIT.length)break;
    if(!restartNotice){restartNotice=true;notice('Serveri po rifillon për një përditësim. Po rilidhem automatikisht…');}
    await new Promise((resolve,reject)=>{const t=setTimeout(resolve,RESTART_WAIT[attempt]*1000);signal?.addEventListener('abort',()=>{clearTimeout(t);reject(Object.assign(Error('aborted'),{name:'AbortError'}));},{once:true});});
  }
  if(restartNotice&&response&&response.status<500){restartNotice=false;notice('');}
  if(!response)throw Error('Serveri nuk po përgjigjet. Kontrollo lidhjen dhe provo përsëri.');
  const data=await SportsbookApi.readJson(response);
  if(!response.ok){if(response.status===401){document.body.style.visibility='hidden';location.replace('/');sessionStorage.removeItem('sportsbook_token');sessionToken='';}throw Object.assign(Error(data.error||'Kërkesa dështoi.'),{code:data.code,data});}return data;
}
// Accepting never rewrites the player's odds: if the market moved, the operator either
// confirms the player's original odds or cancels and sends an offer instead.
async function acceptTicket(id,{bulk=false}={}){
  try{return await api('/api/operator/tickets/'+id+'/accept','POST',{});}
  catch(error){
    if(error.code!=='ODDS_CHANGED'||bulk)throw error;
    const list=(error.data.changes||[]).map(c=>`• ${c.selection}: ${Number(c.odd).toFixed(2)} → tani ${Number(c.currentOdd).toFixed(2)}`).join('\n');
    if(!confirm(`Koeficientët e tregut kanë ndryshuar që kur u vendos bileta:\n${list}\n\nTë pranohet me koeficientët origjinalë të lojtarit?\n(Anulo për të dërguar një ofertë.)`))throw Error('Bileta nuk u pranua: koeficientët kanë ndryshuar.');
    return api('/api/operator/tickets/'+id+'/accept','POST',{confirmOdds:true});
  }
}
function showDialog(title,body,eyebrow='MENAXHIMI'){$('dialog').classList.remove('offer-dialog','params-dialog');$('dialogTitle').textContent=title;$('dialogEyebrow').textContent=eyebrow;$('dialogBody').innerHTML=body;$('dialogMessage').hidden=true;if(!$('dialog').open)$('dialog').showModal();}
function bindForm(id,handler){const form=$(id);if(!form)return;form.onsubmit=async e=>{e.preventDefault();const buttons=[...form.querySelectorAll('button')];buttons.forEach(b=>b.disabled=true);try{await handler(new FormData(form));}catch(error){if($('dialog').open){$('dialogMessage').textContent=error.message;$('dialogMessage').hidden=false;}else notice(error.message,true);}finally{buttons.forEach(b=>b.disabled=false);}};}
function dateRange(){if(rangeState.preset==='all')return '';if(rangeState.preset==='custom'){if(!rangeState.from||!rangeState.to)return '';return '?'+new URLSearchParams({from:new Date(rangeState.from+'T00:00:00').toISOString(),to:new Date(rangeState.to+'T23:59:59.999').toISOString()});}const start=new Date(),end=new Date();start.setHours(0,0,0,0);end.setHours(23,59,59,999);const k=rangeState.preset;if(k==='yesterday'){start.setDate(start.getDate()-1);end.setDate(end.getDate()-1);}if(k==='week'||k==='lastweek'){start.setDate(start.getDate()-((start.getDay()+6)%7));if(k==='lastweek'){end.setTime(start.getTime()-1);start.setDate(start.getDate()-7);}}if(k==='month'||k==='lastmonth'){start.setDate(1);if(k==='lastmonth'){end.setTime(start.getTime()-1);start.setMonth(start.getMonth()-1);}}return '?'+new URLSearchParams({from:start.toISOString(),to:end.toISOString()});}
function periodBar(){return `<div class="period-bar"><div class="period-tabs" aria-label="Periudha">${[['today','Sot'],['yesterday','Dje'],['week','Këtë javë'],['lastweek','Javën e kaluar'],['month','Këtë muaj'],['lastmonth','Muajin e kaluar'],['all','Gjithë periudha'],['custom','Zgjidh datat']].map(([k,label])=>`<button data-period="${k}" class="${rangeState.preset===k?'active':''}" aria-pressed="${rangeState.preset===k}">${label}</button>`).join('')}</div><span class="period-meta">${icon('calendar')}${esc(new Date().toLocaleDateString('sq-AL',{day:'numeric',month:'long',year:'numeric'}))}</span></div><form id="customRange" class="custom-range" ${rangeState.preset==='custom'?'':'hidden'}><label>Nga<input name="from" type="date" value="${esc(rangeState.from)}" required></label><label>Deri<input name="to" type="date" value="${esc(rangeState.to)}" required></label><button class="button primary">Apliko</button></form>`;}
function bindPeriod(){document.querySelectorAll('[data-period]').forEach(b=>b.onclick=()=>{rangeState.preset=b.dataset.period;if(rangeState.preset==='custom'){$('customRange').hidden=false;document.querySelectorAll('[data-period]').forEach(x=>x.classList.toggle('active',x===b));}else renderRoute();});bindForm('customRange',async f=>{if(f.get('from')>f.get('to'))throw Error('Data fillestare duhet të jetë para datës përfundimtare.');rangeState={preset:'custom',from:f.get('from'),to:f.get('to')};await renderRoute();});}
function tabs(items,active){return `<nav class="tabs" aria-label="Nënfaqet">${items.map(([key,title,url])=>`<a class="tab ${key===active?'active':''}" href="#/${url}" ${key===active?'aria-current="page"':''}>${esc(title)}</a>`).join('')}</nav>`;}
function accountColumns(){return [['LLOGARIA',accountLink],['ROLI',u=>`<span class="role-badge">${esc(labels[u.role])}</span>`],['STATUSI',u=>badge(u.status)],['BALANCA',u=>u.balance===undefined?'—':`<strong>${money(u.balance)}</strong>`],['PRINDI',u=>'#'+(u.businessParentId??u.parentId??'—')],['',u=>`<a class="table-action" href="#/account/${u.id}/profile">Detajet ${icon('arrow')}</a>`]];}
function betColumns(){return [['BILETA',b=>`<a href="#/ticket/${b.id}"><strong>${esc(b.ticket_code||'T-'+b.id)}</strong></a><span class="subline">${esc(date(b.created_at))}</span>`],['LOJTARI',b=>esc(b.username||'#'+b.user_id)],['SHUMA',b=>money(b.stake)],['KOEFICIENTI',b=>Number(b.total_odds||0).toFixed(2)],['FITIMI I MUNDSHËM',b=>`<strong>${money(b.potential_win)}</strong>`],['STATUSI',b=>badge(b.status)],['',b=>`<a class="table-action" href="#/ticket/${b.id}">Hap ${icon('arrow')}</a>`]];}
const transactionColumns=[['ID / DATA',r=>`<strong>#${r.id}</strong><span class="subline">${esc(date(r.created_at))}</span>`],['LLOGARIA',r=>esc(r.username||'#'+r.user_id)],['LLOJI',r=>`<span class="role-badge">${esc(r.type)}</span>`],['SHUMA',r=>`<strong class="${r.amount>=0?'positive':'negative'}">${r.amount>0?'+':''}${money(r.amount)}</strong>`],['PARA',r=>money(r.balance_before)],['PAS',r=>money(r.balance_after)],['REFERENCA',r=>esc(r.reference||'—')]];
function navigation(){let group='';$('navigation').innerHTML=modules.filter(allowed).filter(m=>me.role!=='operator'||['ticket-accept','configuration','bets','security'].includes(m.key)).filter(m=>me.role!=='center'||!['partners','operators','accounts','network'].includes(m.key)).map(m=>{const heading=me.role!=='center'&&m.group&&m.group!==group?`<div class="nav-group">${esc(m.group)}</div>`:'';if(m.group)group=m.group;return heading+`<a class="nav-item" href="#/${m.key}" data-nav="${m.key}">${icon(m.icon)}<span>${m.nav}</span>${m.key==='bets'?'<span class="nav-count" id="pendingBadge" hidden></span>':''}</a>`;}).join('');$('search').hidden=me.role==='operator'||!can('users.view');}
function heading(title,description,eyebrow='CONTROL CENTER',actions=''){$('title').textContent=title;$('description').textContent=description;$('eyebrow').textContent=eyebrow;$('breadcrumb').textContent=title;$('pageActions').innerHTML=actions;document.title=title+' · EURO97';}

async function dashboardPage(ctx,reports=false){
  const [d,bets]=await Promise.all([ctx.get('/api/'+(reports?'reports':'dashboard')+dateRange()),!reports&&can('bets.view')?ctx.get('/api/admin/bets?status=pending'):Promise.resolve({bets:[]})]);if(!ctx.valid())return;
  const total=Number(d.totalBets)||0,segments=[['Në pritje',Number(d.pendingBets)||0,'#d3b379'],['Pranuar',Number(d.openBets)||0,'#6d8eaf'],['Fituar',Number(d.wonBets)||0,'#6ba896'],['Humbur',Number(d.lostBets)||0,'#b5beca'],['Të tjera',Math.max(0,total-(Number(d.pendingBets)||0)-(Number(d.openBets)||0)-(Number(d.wonBets)||0)-(Number(d.lostBets)||0)),'#e0e5ec']];let cursor=0;const gradient=segments.map(([,value,color])=>{const from=cursor;cursor+=total?value/total*100:0;return `${color} ${from}% ${cursor}%`;}).join(',');
  const distribution=`<div class="distribution"><div class="donut" role="img" aria-label="${total} bileta gjithsej" style="background:${total?'conic-gradient('+gradient+')':'#eef1f5'}"><div class="donut-center"><strong>${number(total)}</strong><small>BILETA GJITHSEJ</small></div></div><div class="legend">${segments.map(([name,value,color])=>`<div class="legend-row"><i style="background:${color}"></i>${name}<b>${number(value)}</b></div>`).join('')}</div>`;
  const metrics=`<div class="metrics">${metric('Qarkullimi total',money(d.turnover),'Për periudhën e zgjedhur','chart')}${metric('Pagesat e biletave',money(d.payouts),'Pagesa të regjistruara','wallet')}${metric('GGR',money(d.ggr),'Stake − payouts · vetëm won / lost','chart',true)}${metric('Ekspozimi i hapur',money(d.exposure),'Bileta pending dhe accepted në periudhë','shield')}</div>`;
  const counts=`<div class="network-summary">${['partner','admin','senior','manager','agent','user'].map(role=>`<a class="network-count" href="#/accounts?role=${role}"><strong>${number((d.counts[role]||0)+(role==='senior'?(d.counts.supermanager||0):0))}</strong><span>${labels[role]}</span></a>`).join('')}</div>`;
  const reportRows=[['Bileta gjithsej',number(total)],['Në pritje',number(d.pendingBets)],['Pranuar / të hapura',number(d.openBets)],['Fituar',number(d.wonBets)],['Humbur',number(d.lostBets)],['Void',number(d.voidBets)],['Qarkullimi',money(d.turnover)],['Pagesat',money(d.payouts)],['GGR i biletave të përfunduara',money(d.ggr)]];
  const recent=panel('Biletat në pritje','Radha aktuale për shqyrtim',table(bets.bets.slice(0,5),betColumns().filter((_,i)=>[0,1,2,5,6].includes(i))),`<a class="text-link" href="#/bets?status=pending">Shiko të gjitha ${icon('arrow')}</a>`);
  const overview=panel('Gjendja e rrjetit','Gjendja aktuale e llogarive',`<div class="panel-body"><div class="overview-row"><span>Userë aktivë</span><strong>${number(d.activeUsers)}</strong></div><div class="overview-row"><span>Balanca totale</span><strong>${money(d.totalBalances)}</strong></div><div class="overview-row"><span>Operatorë të Qendrës</span><strong>${number(d.counts.operator)}</strong></div><div class="overview-row"><span>Aksesi juaj</span><strong>${esc(labels[me.role])}</strong></div></div>`);
  ctx.commit(periodBar()+metrics+(reports?`<div class="grid-two">${panel('Përmbledhja e periudhës','Agregim i të gjitha biletave brenda scope-it',table(reportRows,[['TREGUESI',r=>esc(r[0])],['VLERA',r=>`<strong>${esc(r[1])}</strong>`]]))}${panel('Shpërndarja e biletave','Sipas statusit në periudhën e zgjedhur',distribution)}</div>`:`<div class="grid-two">${recent}${panel('Shpërndarja e biletave','Statuset për periudhën e zgjedhur',distribution)}</div>`)+panel('Rrjeti juaj','Struktura aktuale e platformës',counts,can('users.view')?'<a class="text-link" href="#/network">Eksploro rrjetin →</a>':'')+(reports?'':`<div class="grid-two grid-equal">${overview}${panel('Qendra e operacioneve','Shkoni drejtpërdrejt te moduli përkatës',`<div class="panel-body">${[['finance','wallet','Financat','Balanca dhe transferime','wallet.view'],['risk','shield','Risk Management','Ekspozimi dhe detyrimet','risk.view'],['audit','audit','Auditimi','Historiku i veprimeve','audit.view']].filter(x=>can(x[4])).map(([url,symbol,title,description])=>`<a class="overview-row" href="#/${url}"><span>${title}<small class="subline"> · ${description}</small></span>${icon(symbol)}</a>`).join('')}</div>`)}</div>`));
  bindPeriod();if($('pendingBadge')){$('pendingBadge').textContent=number(bets.bets.length);$('pendingBadge').hidden=reports||!bets.bets.length;}
}

async function accountsPage(ctx,kind,query){
  const {users}=await ctx.get('/api/accounts');if(!ctx.valid())return;
  const fixedRole=kind==='partners'?'partner':kind==='operators'?'operator':null,role= fixedRole||query.get('role')||'';
  const rows=fixedRole?users.filter(u=>u.role===fixedRole):users;
  $('pageActions').innerHTML=button('Rifresko','refresh','','refresh')+(can('users.create')?button(kind==='partners'?'Partner i ri':kind==='operators'?'Operator i ri':'Llogari e re','create','primary','plus'):'');
  ctx.commit(`<div class="metrics">${metric('Llogari gjithsej',number(rows.length),'Në këtë seksion','users')}${metric('Aktive',number(rows.filter(u=>u.status==='active').length),'Llogari të aktivizuara','check')}${metric('Të kufizuara',number(rows.filter(u=>u.status!=='active').length),'Pezulluar, bllokuar ose arkivuar','shield')}${metric('Balanca',can('wallet.view')?money(rows.reduce((n,u)=>n+Number(u.balance||0),0)):'—','Gjendja aktuale','wallet')}</div>`+panel(kind==='partners'?'Lista e partnerëve':kind==='operators'?'Stafi i Qendrës':'Direktoria e llogarive','Zgjidhni një llogari për të hapur faqen e saj.',`<div class="toolbar"><input id="accountFilter" aria-label="Filtro llogaritë" placeholder="Kërko username ose ID…">${fixedRole?'':`<select id="roleFilter" aria-label="Filtro sipas rolit"><option value="">Të gjitha rolet</option>${Object.entries(labels).filter(([k])=>k!=='center').map(([k,label])=>`<option value="${k}" ${k===role?'selected':''}>${label}</option>`).join('')}</select>`}<select id="statusFilter" aria-label="Filtro sipas statusit"><option value="">Të gjitha statuset</option>${['active','suspended','disabled','locked','blocked','archived'].map(s=>`<option value="${s}">${statusLabels[s]}</option>`).join('')}</select><span class="result-count" id="rowCount"></span></div><div id="accountRows"></div>`));
  function filter(){const q=$('accountFilter').value.trim().toLowerCase(),r=$('roleFilter')?.value||fixedRole,s=$('statusFilter').value;const visible=rows.filter(u=>(!q||u.username.toLowerCase().includes(q)||String(u.id)===q)&&(!r||u.role===r||(r==='senior'&&u.role==='supermanager'))&&(!s||u.status===s));$('rowCount').textContent=visible.length+' llogari';$('accountRows').innerHTML=table(visible,accountColumns());}
  $('accountFilter').oninput=filter;if($('roleFilter'))$('roleFilter').onchange=filter;$('statusFilter').onchange=filter;filter();
  const create=document.querySelector('[data-action="create"]');if(create)create.onclick=()=>createAccount(users,fixedRole);
}
function filterManagedUsers(users,state){
  const byId=new Map(users.map(u=>[String(u.id),u]));
  const inBranch=u=>{
    if(!state.branch)return true;
    const seen=new Set();let current=u;
    while(current&&!seen.has(String(current.id))){
      const id=String(current.id);if(id===state.branch)return true;seen.add(id);
      current=byId.get(String(current.businessParentId??current.parentId));
    }
    return false;
  };
  const q=state.q.trim().toLowerCase();
  return users.filter(u=>(!q||String(u.username).toLowerCase().includes(q)||String(u.id)===q)&&
    (!state.role||u.role===state.role||(state.role==='senior'&&u.role==='supermanager'))&&
    (!state.status||u.status===state.status)&&inBranch(u)).sort((a,b)=>state.sort==='balance'?Number(b.balance||0)-Number(a.balance||0):state.sort==='newest'?Number(b.id)-Number(a.id):String(a.username).localeCompare(String(b.username)));
}
function managedTreeUsers(users,matches){
  const byId=new Map(users.map(u=>[String(u.id),u])),shown=new Set();
  for(const user of matches){let current=user;while(current&&!shown.has(String(current.id))){shown.add(String(current.id));current=byId.get(String(current.businessParentId??current.parentId));}}
  return users.filter(u=>shown.has(String(u.id)));
}
async function userManagementPage(ctx,query){
  const {users}=await ctx.get('/api/accounts');if(!ctx.valid())return;
  const state={q:query.get('q')||'',role:query.get('role')||'',status:query.get('status')||'',branch:query.get('branch')||'',sort:query.get('sort')||'name',view:query.get('view')==='tree'?'tree':'list',page:Math.max(1,Number(query.get('page'))||1)};
  const byId=new Map(users.map(u=>[String(u.id),u])),pageSize=25;
  $('pageActions').innerHTML=button('Rifresko','refresh','','refresh')+(can('users.create')?button('Llogari e re','create','primary','plus'):'');
  ctx.commit(`<div class="metrics">${metric('Llogari gjithsej',number(users.length),'Të gjitha llogaritë në rrjet','users')}${metric('Aktive',number(users.filter(u=>u.status==='active').length),'Llogari të aktivizuara','check')}${metric('Të kufizuara',number(users.filter(u=>u.status!=='active').length),'Pezulluar, bllokuar ose arkivuar','shield')}${metric('Balanca totale',can('wallet.view')?money(users.reduce((n,u)=>n+Number(u.balance||0),0)):'—','Gjendja e llogarive','wallet')}</div>`+
    panel('Llogaritë dhe rrjeti','Kërkoni një llogari, filtroni një degë ose eksploroni hierarkinë.',
    `<div class="management-roles" role="group" aria-label="Filtra të shpejtë sipas rolit">${[['','Të gjithë'],...Object.entries(labels).filter(([r])=>r!=='center'&&r!=='supermanager')].map(([r,label])=>`<button class="button ${state.role===r?'primary':''}" data-management-role="${r}">${esc(label)} <span>${number(r?users.filter(u=>u.role===r||(r==='senior'&&u.role==='supermanager')).length:users.length)}</span></button>`).join('')}</div>
    <div class="toolbar management-filters"><input id="accountFilter" value="${esc(state.q)}" aria-label="Kërko llogaritë" placeholder="Kërko username ose ID…"><select id="roleFilter" aria-label="Roli"><option value="">Të gjitha rolet</option>${Object.entries(labels).filter(([r])=>r!=='center').map(([r,l])=>`<option value="${r}" ${state.role===r?'selected':''}>${esc(l)}</option>`).join('')}</select><select id="statusFilter" aria-label="Statusi"><option value="">Të gjitha statuset</option>${Object.entries(statusLabels).filter(([s])=>['active','suspended','disabled','locked','blocked','archived'].includes(s)).map(([s,l])=>`<option value="${s}" ${state.status===s?'selected':''}>${esc(l)}</option>`).join('')}</select><select id="branchFilter" aria-label="Dega e rrjetit"><option value="">I gjithë rrjeti</option>${users.filter(u=>!['user','operator'].includes(u.role)).map(u=>`<option value="${u.id}" ${state.branch===String(u.id)?'selected':''}>${esc(u.username)} · ${esc(labels[u.role])}</option>`).join('')}</select><select id="accountSort" aria-label="Renditja">${[['name','Emri A–Z'],['newest','Më të rejat'],...(can('wallet.view')?[['balance','Balanca më e lartë']]:[])].map(([k,l])=>`<option value="${k}" ${state.sort===k?'selected':''}>${l}</option>`).join('')}</select><button class="button" id="resetManagement">Pastro filtrat</button></div>
    <div class="management-viewbar"><span class="result-count" id="rowCount" aria-live="polite"></span><div role="group" aria-label="Pamja e llogarive"><button class="button" data-management-view="list">${icon('users')} Lista</button><button class="button" data-management-view="tree">${icon('tree')} Rrjeti</button></div><div id="treeControls"><button class="button" id="expandTree">Zgjero të gjitha</button><button class="button" id="collapseTree">Mbyll të gjitha</button></div></div><div id="accountRows"></div><div class="panel-body" id="tree" hidden></div><div class="management-pagination" id="managementPagination"></div>`));
  const actions=u=>`<div class="management-actions"><a class="table-action" href="#/account/${u.id}/profile">Profili</a>${can('wallet.view')?`<a class="table-action" href="#/account/${u.id}/finance">Financat</a>`:''}${can('users.edit')?`<a class="table-action" href="#/account/${u.id}/limits">Limitet</a>`:''}${u.role!=='user'?`<a class="table-action" href="#/account/${u.id}/permissions">Akseset</a>`:''}${can('users.password.reset')?`<a class="table-action" href="#/account/${u.id}/security">Siguria</a>`:''}${!['user','operator'].includes(u.role)?`<button class="table-action" data-management-branch="${u.id}">Shiko degën</button>`:''}</div>`;
  const columns=accountColumns().slice(0,4).concat([['PRINDI',u=>{const id=u.businessParentId??u.parentId,parent=byId.get(String(id));return parent?`<a href="#/account/${parent.id}/profile">${esc(parent.username)}<span class="subline">#${parent.id}</span></a>`:id?'#'+esc(id):'—';}],['VEPRIMET',actions]]);
  function draw(){
    const visible=filterManagedUsers(users,state),pages=Math.max(1,Math.ceil(visible.length/pageSize));state.page=Math.min(state.page,pages);
    $('rowCount').textContent=visible.length+' nga '+users.length+' llogari';
    $('accountRows').hidden=state.view!=='list';$('tree').hidden=state.view!=='tree';$('treeControls').hidden=state.view!=='tree';
    document.querySelectorAll('[data-management-view]').forEach(b=>{b.classList.toggle('primary',b.dataset.managementView===state.view);b.setAttribute('aria-pressed',String(b.dataset.managementView===state.view));});
    document.querySelectorAll('[data-management-role]').forEach(b=>{b.classList.toggle('primary',b.dataset.managementRole===state.role);b.setAttribute('aria-pressed',String(b.dataset.managementRole===state.role));});
    if(state.view==='tree'){$('tree').innerHTML=visible.length?HierarchyTree(managedTreeUsers(users,visible)):empty('Nuk ka rezultate','Provoni të ndryshoni filtrat.');$('managementPagination').innerHTML='';}
    else{$('accountRows').innerHTML=table(visible.slice((state.page-1)*pageSize,state.page*pageSize),columns);$('managementPagination').innerHTML=`<span>Faqja ${state.page} / ${pages}</span><button class="button" data-management-page="-1" ${state.page===1?'disabled':''}>← Para</button><button class="button" data-management-page="1" ${state.page===pages?'disabled':''}>Pas →</button>`;}
    const params=new URLSearchParams();for(const [k,v] of Object.entries(state))if(v&&!(k==='page'&&v===1)&&!(k==='sort'&&v==='name')&&!(k==='view'&&v==='list'))params.set(k,String(v));
    currentRoute='user-management'+(params.size?'?'+params:'');history.replaceState(null,'','#/'+currentRoute);
  }
  const filter=()=>{Object.assign(state,{q:$('accountFilter').value,role:$('roleFilter').value,status:$('statusFilter').value,branch:$('branchFilter').value,sort:$('accountSort').value,page:1});draw();};
  $('accountFilter').oninput=filter;for(const id of ['roleFilter','statusFilter','branchFilter','accountSort'])$(id).onchange=filter;
  $('resetManagement').onclick=()=>{$('accountFilter').value=$('roleFilter').value=$('statusFilter').value=$('branchFilter').value='';$('accountSort').value='name';filter();};
  $('content').onclick=e=>{
    const role=e.target.closest('[data-management-role]'),view=e.target.closest('[data-management-view]'),branch=e.target.closest('[data-management-branch]'),page=e.target.closest('[data-management-page]');
    if(role){$('roleFilter').value=role.dataset.managementRole;filter();}
    if(view){state.view=view.dataset.managementView;draw();}
    if(branch){$('branchFilter').value=branch.dataset.managementBranch;$('accountFilter').value=$('roleFilter').value=$('statusFilter').value='';filter();}
    if(page&&!page.disabled){state.page+=Number(page.dataset.managementPage);draw();}
  };
  $('expandTree').onclick=()=>$('tree').querySelectorAll('.tree-node').forEach(d=>d.open=true);
  $('collapseTree').onclick=()=>$('tree').querySelectorAll('.tree-node').forEach(d=>d.open=false);
  document.querySelector('[data-action="create"]')?.addEventListener('click',()=>createAccount(users,state.role||null));
  draw();
}
function createAccount(users,fixedRole){
  const parents=(me.role==='center'?[me,...users]:[me]).filter(u=>u.status==='active'&&children[u.role]?.length&&(!fixedRole||children[u.role].includes(fixedRole)));
  showDialog(fixedRole==='operator'?'Krijo operator':fixedRole==='partner'?'Krijo partner':'Krijo llogari',`<form id="createAccount" class="form-grid"><label>Username<input name="username" minlength="3" maxlength="32" pattern="[a-zA-Z0-9_.-]{3,32}" autocomplete="off" required placeholder="p.sh. partner_tirana"></label><label>Fjalëkalimi<input name="password" type="password" minlength="6" autocomplete="new-password" required placeholder="Të paktën 6 karaktere"></label><label>Llogaria prind<select name="parentId" id="newParent">${parents.map(u=>`<option value="${u.id}">${esc(u.username)} · ${labels[u.role]}</option>`).join('')}</select></label><label>Roli<select name="role" id="newRole"></select></label><p class="form-note full">${fixedRole==='operator'?'Operatori krijohet pa permissions. Caktoni akseset te nënfaqja Permissions e llogarisë.':'Llogaria e re trashëgon scope-in dhe kufijtë e degës së zgjedhur.'}</p><div class="form-actions full"><button class="button primary" ${parents.length?'':'disabled'}>Krijo llogarinë</button><button type="button" class="button" data-close-dialog>Anulo</button></div></form>`);
  const update=()=>{const parent=parents.find(u=>u.id===Number($('newParent').value));$('newRole').innerHTML=(fixedRole?[fixedRole]:children[parent?.role]||[]).map(r=>`<option value="${r}">${labels[r]}</option>`).join('');};$('newParent').onchange=update;update();
  bindForm('createAccount',async f=>{const d=await api('/api/accounts','POST',{username:f.get('username'),password:f.get('password'),parentId:Number(f.get('parentId')),role:f.get('role')});$('dialog').close();location.hash='/account/'+d.user.id+(fixedRole==='operator'?'/permissions':'/profile');});
}

function HierarchyTree(users){const ids=new Set(users.map(u=>u.id));const node=(u,seen)=>{if(seen.has(u.id))return '';const path=new Set([...seen,u.id]),kids=users.filter(x=>(x.businessParentId??x.parentId)===u.id);return `<details class="tree-node ${kids.length?'':'leaf'}" open><summary><strong>${esc(u.username)}</strong><span class="role-badge">${esc(labels[u.role])}</span><span class="tree-end">${badge(u.status)}<span>${kids.length} child</span>${u.balance===undefined?'':`<span>${money(u.balance)}</span>`}<a href="#/account/${u.id}/profile">Hap →</a></span></summary>${kids.map(x=>node(x,path)).join('')}</details>`;};return `<div class="tree-root">${users.filter(u=>!ids.has(u.businessParentId??u.parentId)).map(u=>node(u,new Set())).join('')||empty('Rrjeti është bosh','Krijoni llogarinë e parë për të filluar.')}</div>`;}
async function networkPage(ctx){const {users}=await ctx.get('/api/network');if(!ctx.valid())return;ctx.commit(panel('Pema e llogarive',users.length+' llogari në scope-in tuaj',`<div class="toolbar"><input id="treeSearch" placeholder="Kërko në rrjet…" aria-label="Kërko në rrjet"><button class="button" id="expandTree">Zgjero të gjitha</button><button class="button" id="collapseTree">Mbyll të gjitha</button></div><div class="panel-body" id="tree">${HierarchyTree(users)}</div>`));$('expandTree').onclick=()=>document.querySelectorAll('.tree-node').forEach(d=>d.open=true);$('collapseTree').onclick=()=>document.querySelectorAll('.tree-node').forEach(d=>d.open=false);$('treeSearch').oninput=()=>{const q=$('treeSearch').value.trim().toLowerCase();if(!q){$('tree').innerHTML=HierarchyTree(users);return;}const shown=new Set();for(const u of users.filter(u=>u.username.toLowerCase().includes(q)||String(u.id)===q)){let current=u;while(current&&!shown.has(current.id)){shown.add(current.id);current=users.find(x=>x.id===(current.businessParentId??current.parentId));}}$('tree').innerHTML=HierarchyTree(users.filter(u=>shown.has(u.id)));$('tree').querySelectorAll('.tree-node').forEach(node=>node.open=true);};}

async function accountPage(ctx,id,tab='profile'){
  const {user:u,limits}=await ctx.get('/api/accounts/'+id);if(!ctx.valid())return;
  heading(u.username,labels[u.role]+' · Llogaria #'+u.id,'MENAXHIMI I LLOGARISË',link('Kthehu te llogaritë',me.role==='center'?'user-management':u.role==='partner'?'partners':u.role==='operator'?'operators':'accounts','','users'));
  const items=[['profile','Profili'],...(can('users.edit')?[['limits','Limitet']]:[]),...(can('wallet.view')?[['finance','Financat']]:[]),...(can('bets.view')?[['bets','Biletat']]:[]),...(me.role==='center'&&u.role!=='user'?[['permissions','Permissions']]:[]),...(me.role==='center'&&u.role==='operator'?[['partners','Partnerët']]:[]),...(can('users.password.reset')?[['security','Siguria']]:[])];
  if(!items.some(x=>x[0]===tab))throw Error('Kjo nënfaqe nuk është e disponueshme.');
  const shell=`<div class="account-banner"><span class="account-initial">${esc(u.username.slice(0,2).toUpperCase())}</span><div><h2>${esc(u.username)}</h2><p>${esc(labels[u.role])} · ID #${u.id} · Prindi #${u.businessParentId??u.parentId??'—'}</p></div>${badge(u.status)}</div>`+tabs(items.map(([k,l])=>[k,l,`account/${id}/${k}`]),tab);
  if(tab==='profile'){
    ctx.commit(shell+panel('Informacioni i llogarisë','Të dhënat bazë dhe gjendja e llogarisë.',`<div class="panel-body"><dl class="details-list"><div><dt>Roli</dt><dd>${esc(labels[u.role])}</dd></div><div><dt>Balanca</dt><dd>${u.balance===undefined?'—':money(u.balance)}</dd></div><div><dt>Balanca e disponueshme</dt><dd>${u.availableBalance===undefined?'—':money(u.availableBalance)}</dd></div></dl>${can('users.edit')?`<form id="editAccount" class="form-stack"><label>Username<input name="username" value="${esc(u.username)}" minlength="3" maxlength="32" required></label><div><button class="button primary">Ruaj ndryshimet</button></div></form>`:''}</div>`)+(can('users.block')?panel('Statusi i llogarisë','Ndryshimi zbatohet edhe në aksesin e strukturës poshtë saj.',`<div class="panel-body"><form id="accountStatus" class="form-stack"><label>Statusi<select name="status">${['active','disabled','suspended','locked','blocked','archived'].map(s=>`<option value="${s}" ${u.status===s?'selected':''}>${statusLabels[s]}</option>`).join('')}</select></label><div><button class="button">Përditëso statusin</button></div></form></div>`):''));
    bindForm('editAccount',async f=>{await api('/api/accounts/'+id,'PATCH',{username:f.get('username')});await renderRoute();notice('Profili u përditësua.');});
    bindForm('accountStatus',async f=>{await api('/api/accounts/'+id+'/status','POST',{status:f.get('status')});await renderRoute();notice('Statusi u përditësua.');});return;
  }
  if(tab==='limits'){ctx.commit(shell+panel('Kufijtë e llogarisë','Limitet efektive trashëgohen nga niveli sipër.',`<div class="panel-body"><form id="accountLimits"><div class="form-grid">${Object.entries(limits).map(([k,v])=>`<label>${esc(limitLabels[k]||k)}<input name="${k}" type="number" min="0" step="${['max_users','max_agents','max_managers'].includes(k)?'1':'0.01'}" value="${v}" required><small>${['max_users','max_agents','max_managers'].includes(k)?'Numër llogarish':'Vlera në EUR'}</small></label>`).join('')}</div><div class="form-actions"><button class="button primary">Ruaj limitet</button></div></form></div>`));bindForm('accountLimits',async f=>{await api('/api/accounts/'+id+'/limits','PUT',Object.fromEntries([...f].map(([k,v])=>[k,Number(v)])));await renderRoute();notice('Limitet u ruajtën.');});return;}
  if(tab==='finance'){const {transactions}=await ctx.get('/api/accounts/'+id+'/transactions');if(!ctx.valid())return;ctx.commit(shell+`<div class="metrics">${metric('Balanca',money(u.balance),'Gjendja e llogarisë','wallet')}${metric('E disponueshme',money(u.availableBalance),'Për përdorim ose transferim','wallet')}${metric('E rezervuar',money(u.reservedBalance),'Bileta në pritje','ticket')}</div>`+panel('Transaksionet e llogarisë','Deri në 500 regjistrimet më të fundit.',table(transactions,transactionColumns),can('wallet.credit')||can('wallet.debit')?button('Transferim','account-transfer','primary','plus'):''));document.querySelector('[data-action="account-transfer"]')?.addEventListener('click',()=>transferDialog([u],u.id));return;}
  if(tab==='bets'){const {bets}=await ctx.get('/api/admin/users/'+id+'/bets');if(ctx.valid())ctx.commit(shell+panel('Biletat e llogarisë','Biletat që i përkasin drejtpërdrejt kësaj llogarie.',table(bets,betColumns())));return;}
  if(tab==='partners'){const d=await ctx.get('/api/center/operators/'+id+'/partners');if(!ctx.valid())return;const chosen=new Set(d.partnerIds);ctx.commit(shell+panel('Partnerët e deleguar','Operatori sheh dhe pranon vetëm biletat dhe llogaritë e partnerëve të zgjedhur. Pa asnjë partner, operatori punon për gjithë rrjetin. Konfigurimin e pranimit automatik, që vlen për gjithë rrjetin, mund ta ndryshojnë vetëm operatorët pa partnerë.',`<div class="panel-body"><form id="operatorPartners" class="form-stack">${d.partners.length?d.partners.map(p=>`<label class="acceptance-toggle"><input type="checkbox" name="partner" value="${p.id}" ${chosen.has(p.id)?'checked':''}> ${esc(p.username)} ${badge(p.status)}</label>`).join(''):'<p class="form-note">Nuk ka partnerë.</p>'}<div><button class="button primary">Ruaj partnerët</button></div></form></div>`));bindForm('operatorPartners',async f=>{await api('/api/center/operators/'+id+'/partners','PUT',{partnerIds:f.getAll('partner').map(Number)});notice('Partnerët e operatorit u ruajtën.');await renderRoute();});return;}
  if(tab==='permissions'){const d=await ctx.get('/api/center/accounts/'+id+'/permissions');if(!ctx.valid())return;ctx.commit(shell+permissionForm(d));bindPermissions(id);return;}
  if(tab==='security'){ctx.commit(shell+panel('Reset i fjalëkalimit','Sesioneve ekzistuese u hiqet aksesi pas ndryshimit.',`<div class="panel-body"><form id="resetPassword" class="form-stack"><label>Fjalëkalimi i ri<input name="password" type="password" minlength="6" autocomplete="new-password" required></label><div><button class="button primary">Ndrysho fjalëkalimin</button></div></form></div>`)+panel('Revokimi i sesioneve','Dilni llogarinë nga të gjitha pajisjet.',`<div class="panel-body">${button('Force logout','force-logout','danger','logout')}</div>`));bindForm('resetPassword',async f=>{await api('/api/accounts/'+id+'/password','POST',{password:f.get('password')});$('resetPassword').reset();notice('Fjalëkalimi u ndryshua dhe sesionet u revokuan.');});document.querySelector('[data-action="force-logout"]').onclick=async()=>{try{await api('/api/accounts/'+id+'/logout','POST',{});notice('Të gjitha sesionet e kësaj llogarie u revokuan.');}catch(e){notice(e.message,true);}};}
}

async function offerDialog(b,onComplete){
  const selections=b.selections||[];
  showDialog('Ofertë · '+(b.ticket_code||'T-'+b.id),`<form id="offerForm" class="offer-form"><div class="offer-summary"><strong>${esc(b.username||'#'+b.user_id)}</strong><span>Shuma: ${money(b.stake)}</span><span>Fitimi: <b id="offerPotential">${money(b.potential_win)}</b></span></div><div class="offer-selections">${selections.map(s=>`<label class="selection-row"><span><strong>${esc(s.home_team||s.home)} – ${esc(s.away_team||s.away)}</strong><small>${esc(s.market)} · ${esc(s.selection)}</small></span><input aria-label="Koeficienti për ${esc(s.selection)}" name="${s.id}" type="number" min="1.01" max="${Number(s.odd)}" step="0.01" value="${Number(s.odd)}" required></label>`).join('')}</div><div class="offer-footer"><span>Lojtari duhet ta pranojë ofertën.</span><button class="button primary">Dërgo ofertën</button></div></form>`,'OFERTË KOEFICIENTËSH');
  $('dialog').classList.add('offer-dialog');
  $('offerForm').oninput=()=>{$('offerPotential').textContent=money(Number(b.stake)*[...$('offerForm').querySelectorAll('input')].reduce((n,i)=>n*Number(i.value||0),1));};
  bindForm('offerForm',async f=>{await api('/api/operator/tickets/'+b.id+'/offer','POST',{offers:[...f].map(([id,odd])=>({id:Number(id),odd:Number(odd)}))});$('dialog').close();await onComplete();notice('Oferta iu dërgua lojtarit · '+(b.ticket_code||'T-'+b.id)+'.');});
}
function operatorTicketKind(ticket){
  const types=(ticket.selections||[]).map(s=>s.acceptanceType||s.acceptance_type||'unknown');
  if(types.length&&types.every(t=>t==='prematch'))return 'prematch';
  if(types.length&&types.every(t=>t==='live'))return 'live';
  return types.includes('unknown')||!types.length?'unknown':'mixed';
}
function selectionStatusButtons(b,s){
 if(!['center','operator'].includes(me.role)||!can('bets.settle')||!['pending','accepted','won','lost','void'].includes(b.status))return '';
 const selected=s.resultStatus||s.result_status||'pending';
 return '<span class="selection-status-buttons" role="group" aria-label="Rezultati i përzgjedhjes">'+[['won','Fituese','✓'],['pending','Në pritje','◷'],['lost','Humbëse','×']].map(([status,label,symbol])=>'<button type="button" class="selection-status-icon '+status+'" data-selection-status="'+status+'" data-bet-id="'+Number(b.id)+'" data-selection-id="'+Number(s.id)+'" title="'+label+'" aria-label="'+label+'" aria-pressed="'+(selected===status)+'">'+symbol+'</button>').join('')+'</span>';
}
function operatorTicketCard(b,games,alert){
  const selections=b.selections||[],kind=operatorTicketKind(b),kindLabel={prematch:'Prematch',live:'Live',mixed:'E përzier',unknown:'Tip i pakonfirmuar'}[kind];
  const chain=[b.supermanager_username,b.agent_username,b.username||'#'+b.user_id].filter(Boolean).map(esc).join(' → ');
  return `<article class="operator-ticket ${Number(b.potential_win)>=alert?'win-alert':''}" data-operator-ticket="${b.id}">
    <header class="operator-ticket-head"><a href="#/ticket/${b.id}">${esc(b.ticket_code||'T-'+b.id)}</a><time>${esc(date(b.created_at))}</time><span class="operator-owner"><span class="operator-chain">${chain}</span><strong class="operator-repeat ${Number(b.repeatCount)>3?'repeat-high':'repeat-normal'}" title="Ky përdorues ka luajtur të njëjtin kombinim të plotë ndeshjesh dhe marketesh ${Number(b.repeatCount)||1} herë" aria-label="Bileta e përsëritur ${Number(b.repeatCount)||1} herë">${Number(b.repeatCount)||1}</strong></span></header>
    <div class="operator-ticket-totals"><div><small>LLOJI</small><strong>${b.system_size?'Sistem '+Number(b.system_size)+'/'+selections.length:selections.length===1?'Single':'Multi'} · ${kindLabel}</strong></div><div><small>SHUMA</small><strong>${money(b.stake)}</strong></div><div><small>KOEFICIENTI</small><strong>${Number(b.total_odds).toFixed(2)}</strong></div><div><small>FITIMI I MUNDSHËM</small><strong>${money(b.potential_win)}</strong></div></div>
    ${b.autoReviewReason?'<div class="operator-offer-status">Shqyrtim manual: '+esc(b.autoReviewReason)+'</div>':''}
    ${b.offer?.status==='pending'?'<div class="operator-offer-status">Oferta është dërguar · në pritje të përgjigjes së lojtarit</div>':''}
    <div class="operator-selection-list">${selections.map(s=>{const g=games.get(String(s.gameId??s.game_id)),type=s.acceptanceType||s.acceptance_type||'unknown';return `<div class="operator-selection"><div class="operator-match"><span class="operator-type ${type==='live'?'is-live':''}">${type==='live'?'Live':type==='prematch'?'Prematch':'Pa tip'}</span><strong>${esc(s.home||s.home_team)} – ${esc(s.away||s.away_team)}</strong><small>${esc(s.league||'')} ${s.eventTime||s.event_time?' · '+esc(date(s.eventTime||s.event_time)):''}</small></div><div class="operator-market"><strong>${esc(s.market)}</strong><span>${esc(s.selection)}</span></div><div class="operator-result"><small>REZULTATI</small><strong>${g?esc(g.result||'—'):'—'}</strong>${g?.current_minute!=null?`<span>${esc(g.current_minute)}</span>`:''}</div><div class="operator-selection-odd"><small>ODD</small><strong>${Number(s.odd)>1?Number(s.odd).toFixed(2):"Mbyllur"}</strong>${selectionStatusButtons(b,s)}</div></div>`;}).join('')}</div>
    <footer class="operator-ticket-actions">${can('bets.accept')?`<button class="operator-accept" data-operator-action="accept" data-ticket-id="${b.id}">${icon('check')} Prano</button>`:''}${can('bets.offer_odds')?`<button class="operator-offer" data-operator-action="offer" data-ticket-id="${b.id}">Oferto</button>`:''}${can('bets.cancel')?`<button class="operator-refuse" data-operator-action="cancel" data-ticket-id="${b.id}">Refuzo</button>`:''}</footer></article>`;
}
async function operatorAcceptPage(ctx){
  const initial=await ctx.get('/api/operator/tickets?status=pending');if(!ctx.valid())return;
  let tickets=initial.tickets,games=new Map(),feedAvailable=false;const busy=new Set(),filters={prematch:{q:'',type:'',alert:5000,bulk:''},live:{q:'',type:'',alert:5000,bulk:''}};
  $('pageActions').innerHTML=(can('bets.accept')?link('Konfigurimi i pranimit','configuration','','settings'):'')+button('Rifresko','refresh','','refresh');
  ctx.commit(`<div class="operator-status"><span><i></i> Biletat e reja shfaqen automatikisht</span><span id="operatorSync" role="status">Duke lidhur radhën…</span></div><div class="operator-columns">${['prematch','live'].map(kind=>`<section class="operator-lane" data-lane="${kind}"><header class="operator-lane-head"><div><span class="operator-lane-dot ${kind}"></span><h2>${kind==='live'?'Live':'Prematch'}</h2><span class="operator-lane-count" id="${kind}Count">0</span></div><small>${kind==='live'?'Biletat live dhe të përziera':'Biletat para fillimit të ndeshjeve'}</small></header><div class="operator-filters"><label class="operator-search">User, agjent ose biletë<input data-lane-filter="q" data-kind="${kind}" placeholder="Kërko…" autocomplete="off"></label><label>Lloji<select data-lane-filter="type" data-kind="${kind}"><option value="">Të gjitha</option><option value="single">Single</option><option value="multi">Multi</option></select></label><label>Sinjal fitimi ≥ EUR<input type="number" min="0" step="1" value="5000" data-lane-filter="alert" data-kind="${kind}"></label></div><details class="operator-bulk"><summary>Veprime për disa bileta</summary><div><label>Shuma e biletës ≤ EUR<input type="number" min="0.01" step="0.01" placeholder="Vendos kufirin" data-lane-filter="bulk" data-kind="${kind}"></label>${can('bets.accept')?`<button class="button success" data-operator-bulk="accept" data-kind="${kind}" disabled>Prano të filtruarat</button>`:''}${can('bets.cancel')?`<button class="button danger" data-operator-bulk="cancel" data-kind="${kind}" disabled>Refuzo të filtruarat</button>`:''}</div></details><div class="operator-lane-tickets" id="${kind}Tickets"></div></section>`).join('')}</div>`);
  const lane=b=>operatorTicketKind(b)==='prematch'?'prematch':'live';
  function filtered(kind){const f=filters[kind],q=f.q.trim().toLowerCase();return tickets.filter(b=>lane(b)===kind&&(!f.type||(f.type==='single'?(b.selections||[]).length===1:(b.selections||[]).length>1))&&(!q||[b.id,b.ticket_code,b.username,b.agent_username,b.supermanager_username].some(v=>String(v||'').toLowerCase().includes(q)))).sort((a,b)=>Number(a.id)-Number(b.id));}
  function draw(){
    for(const kind of ['prematch','live']){
      const rows=filtered(kind);$(`${kind}Count`).textContent=rows.length;
      const html=rows.map(b=>operatorTicketCard(b,games,Number(filters[kind].alert)||Infinity)).join('')||`<div class="operator-empty">${icon('check')}<strong>${tickets.some(b=>lane(b)===kind)?'Nuk ka bileta për këta filtra':'Nuk ka bileta në pritje'}</strong><span>${kind==='live'?'Biletat e reja Live do të shfaqen këtu.':'Biletat e reja Prematch do të shfaqen këtu.'}</span></div>`;
      const target=$(`${kind}Tickets`);if(target._html!==html){target.innerHTML=html;target._html=html;}
      target.querySelectorAll('[data-operator-ticket]').forEach(card=>card.querySelectorAll('button').forEach(btn=>btn.disabled=busy.has(Number(card.dataset.operatorTicket))));
      document.querySelectorAll(`[data-operator-bulk][data-kind="${kind}"]`).forEach(btn=>btn.disabled=busy.size>0||!(Number(filters[kind].bulk)>0)||!rows.some(b=>Number(b.stake)<=Number(filters[kind].bulk)));
    }
  }
  async function refresh(){
    if(!ctx.valid())return;
    try{
      if(!busy.size&&!$('dialog').open&&!document.hidden){
        const results=await Promise.allSettled([ctx.get('/api/operator/tickets?status=pending'),ctx.get('/api/livegames')]);
        if(!ctx.valid()||busy.size||$('dialog').open)return;
        if(results[0].status==='rejected')throw results[0].reason;
        tickets=results[0].value.tickets;feedAvailable=results[1].status==='fulfilled'&&Array.isArray(results[1].value);
        games=feedAvailable?new Map(results[1].value.map(g=>[String(g.id??g.game_id),g])):new Map();draw();
        $('operatorSync').textContent='Përditësuar '+new Date().toLocaleTimeString('sq-AL')+(feedAvailable?'':' · Rezultatet live të padisponueshme');
      }
    }catch(e){if(ctx.valid())$('operatorSync').textContent='Lidhja po vonon · po provojmë përsëri';}
    finally{if(ctx.valid())routeTimer=setTimeout(refresh,3000);}
  }
  document.querySelectorAll('[data-lane-filter]').forEach(input=>input.addEventListener('input',()=>{filters[input.dataset.kind][input.dataset.laneFilter]=input.value;draw();}));
  $('content').onclick=async e=>{
    const bulk=e.target.closest('[data-operator-bulk]');
    if(bulk&&!bulk.disabled){
      const kind=bulk.dataset.kind,action=bulk.dataset.operatorBulk,rows=filtered(kind).filter(b=>Number(b.stake)<=Number(filters[kind].bulk));
      if(!rows.length)return;
      showDialog(action==='accept'?'Prano biletat e filtruarа':'Refuzo biletat e filtruara',`<p class="form-note">${rows.length} bileta ${kind==='live'?'Live':'Prematch'} · shuma gjithsej ${money(rows.reduce((sum,b)=>sum+Number(b.stake),0))}. Zbatimi përfshin vetëm biletat e shfaqura nga filtrat, me shumën deri në ${money(filters[kind].bulk)}.</p><form id="confirmOperatorBulk"><div class="form-actions"><button class="button ${action==='accept'?'success':'danger'}">Konfirmo ${rows.length} bileta</button><button type="button" class="button" data-close-dialog>Anulo</button></div></form>`,'VEPRIM NË GRUP');
      bindForm('confirmOperatorBulk',async()=>{
        let done=0,failed=0;rows.forEach(b=>busy.add(Number(b.id)));draw();
        try{for(const b of rows){if(!ctx.valid())break;try{await (action==='accept'?acceptTicket(b.id,{bulk:true}):api('/api/operator/tickets/'+b.id+'/'+action,'POST',{}));tickets=tickets.filter(t=>t.id!==b.id);done++;}catch{failed++;}}}
        finally{rows.forEach(b=>busy.delete(Number(b.id)));if(ctx.valid()){$('dialog').close();draw();notice(done+' bileta u përditësuan'+(failed?' · '+failed+' nuk u përditësuan; rifreskoni radhën.':'.'),failed>0);}}
      });return;
    }
    const btn=e.target.closest('[data-operator-action]');if(!btn||btn.disabled)return;
    const id=Number(btn.dataset.ticketId),action=btn.dataset.operatorAction;if(busy.has(id))return;busy.add(id);draw();
    try{
      if(action==='offer'){const {bet}=await ctx.get('/api/admin/bets/'+id);if(!ctx.valid())return;if(bet.status!=='pending')throw Error('Bileta është shqyrtuar tashmë. Rifresko radhën.');await offerDialog(bet,async()=>{const ticket=tickets.find(b=>Number(b.id)===id);if(ticket)ticket.offer={status:'pending'};if(ctx.valid())draw();});}
      else{await (action==='accept'?acceptTicket(id):api('/api/operator/tickets/'+id+'/'+action,'POST',{}));if(!ctx.valid())return;tickets=tickets.filter(b=>Number(b.id)!==id);notice((action==='accept'?'U pranua ':'U refuzua ')+(tickets.find(b=>Number(b.id)===id)?.ticket_code||'T-'+id)+'.');}
    }catch(e){if(ctx.valid())notice(e.message,true);}
    finally{busy.delete(id);if(ctx.valid())draw();}
  };
  draw();void refresh();
}
// Configurable operator lanes modeled after the supplied Ticket Accept reference.
async function operatorAcceptPage(ctx){
  const initial=await ctx.get('/api/operator/tickets?status=pending');if(!ctx.valid())return;
  let tickets=initial.tickets,recent=[],games=new Map(),editMode=false;const busy=new Set(),storeKey='operator-ticket-panels:'+String(me.id||me.username||'default');
  const defaults=[{id:'prematch',name:'Prematch',mode:'prematch',filters:['type','stake','currency','branch','owner','minWin','acceptMax']},{id:'live',name:'Live',mode:'live',filters:['type','stake','currency','branch','owner','minWin','acceptMax']}];
  let panels;try{panels=JSON.parse(localStorage.getItem(storeKey)||'null');}catch{}if(!Array.isArray(panels)||!panels.length)panels=defaults;panels=panels.map(p=>({...p,mode:['prematch','live','both'].includes(p.mode)?p.mode:'prematch',filters:[...new Set((p.filters||[]).map(k=>k==='search'?'owner':k).filter(k=>['type','stake','currency','branch','owner','minWin','acceptMax'].includes(k)))],owner:p.owner||p.search||''}));
  const save=()=>localStorage.setItem(storeKey,JSON.stringify(panels));
  $('pageActions').innerHTML=button('＋ Panel i ri','add-ticket-panel','primary')+button('Ndrysho panelët','edit-ticket-panels');
  let recentType='',recentStatus='';ctx.commit(`<div class="operator-ticket-workspace"><div class="operator-panel-grid" id="operatorPanelGrid"></div><aside class="operator-recent"><header><div><small>RADHA</small><h2>Latest tickets</h2></div><button class="icon-button" data-refresh-recent title="Rifresko">↻</button></header><div class="operator-recent-filters"><select data-recent-filter="type" aria-label="Filtri i tipit"><option value="">Prematch / Live</option><option value="prematch">Prematch</option><option value="live">Live</option></select><select data-recent-filter="status" aria-label="Filtri i statusit"><option value="">Të gjitha statuset</option><option value="pending">Në pritje</option><option value="accepted">Pranuar</option><option value="rejected">Refuzuar</option></select></div><div id="operatorRecentRows"></div></aside></div>`);
  const matches=(b,p)=>{
    const kind=operatorTicketKind(b),f=p.filters||[];
    if(p.mode==='prematch'&&kind!=='prematch')return false;
    if(p.mode==='live'&&kind!=='live')return false;
    if(f.includes('type')&&p.type&&((p.type==='single')?((b.selections||[]).length!==1):((b.selections||[]).length<=1)))return false;
    if(f.includes('stake')&&((p.min&&Number(b.stake)<Number(p.min))||(p.max&&Number(b.stake)>Number(p.max))))return false;
    if(f.includes('currency')&&p.currency&&String(b.currency||'EUR')!==p.currency)return false;
    if(f.includes('branch')&&p.branch&&!`${b.supermanager_username||''} ${b.agent_username||''}`.toLowerCase().includes(p.branch.toLowerCase()))return false;
    if(f.includes('owner')&&p.owner&&!String(b.username||'').toLowerCase().includes(p.owner.toLowerCase()))return false;
    if(f.includes('minWin')&&p.minWin&&Number(b.potential_win)<Number(p.minWin))return false;
    if(f.includes('acceptMax')&&p.acceptMax&&Number(b.stake)>Number(p.acceptMax))return false;
    if(f.includes('search')&&p.search){const q=p.search.toLowerCase();if(![b.id,b.ticket_code,b.username,b.agent_username,b.supermanager_username].some(v=>String(v||'').toLowerCase().includes(q)))return false;}
    return true;
  };
  const drawRecent=()=>{$('operatorRecentRows').innerHTML=recent.filter(b=>(!recentType||operatorTicketKind(b)===recentType)&&(!recentStatus||b.status===recentStatus)).map(b=>`<a class="operator-recent-row" title="${esc((b.username||'Lojtar')+' · '+(b.ticket_code||'T-'+b.id)+' · '+money(b.stake))}" href="#/ticket/${b.id}"><span class="operator-recent-status ${esc(b.status)}">${({pending:'Në pritje',accepted:'Pranuar',rejected:'Refuzuar',cancelled:'Anuluar',won:'Fituese',lost:'Humbëse',void:'Void'})[b.status]||esc(b.status)}</span><strong>${esc(b.username||'Lojtar')}</strong><span>${esc(date(b.created_at))} · ${operatorTicketKind(b)==='live'?'Live':'Prematch'}</span><b>${money(b.stake)}</b></a>`).join('')||'<p class="operator-panel-empty">Nuk ka bileta.</p>';};
  const filterControl=(p,key)=>{const pid=esc(p.id),remove=editMode?`<button class="operator-filter-remove" data-remove-filter="${esc(key)}" data-panel-id="${pid}" title="Hiq filtrin">×</button>`:'';if(key==='type')return `<label>Lloji i biletës<select data-pfilter="type" data-panel-id="${pid}"><option value="">Të gjitha</option><option value="single" ${p.type==='single'?'selected':''}>Single</option><option value="multi" ${p.type==='multi'?'selected':''}>Kombinuese</option></select>${remove}</label>`;if(key==='stake')return `<label>Shuma (€)<div class="operator-range"><input data-pfilter="min" data-panel-id="${pid}" type="number" min="0" placeholder="Nga" value="${esc(p.min||'')}"><input data-pfilter="max" data-panel-id="${pid}" type="number" min="0" placeholder="Deri" value="${esc(p.max||'')}">${remove}</div></label>`;if(key==='currency')return `<label>Valuta<select data-pfilter="currency" data-panel-id="${pid}"><option value="">Të gjitha</option><option value="EUR" ${p.currency==='EUR'?'selected':''}>EUR</option></select>${remove}</label>`;const labels={branch:['Dega','Kërko degë…'],owner:['Përdoruesi / grupi','Kërko përdorues…'],minWin:['Fitimi min. (€)','Shuma'],acceptMax:['Prano deri (€)','Shuma']},[label,placeholder]=labels[key];return `<label>${label}<div class="operator-range"><input data-pfilter="${key}" data-panel-id="${pid}" ${key==='minWin'||key==='acceptMax'?'type="number" min="0"':'type="search"'} placeholder="${placeholder}" value="${esc(p[key]||'')}">${remove}</div></label>`;};
  function draw(){
    $('operatorPanelGrid').innerHTML=panels.map(p=>`<section class="operator-config-panel" data-panel="${esc(p.id)}"><header><div><span class="operator-lane-dot ${p.mode==='live'?'live':'prematch'}"></span><h2>${esc(p.name)}</h2><span class="operator-lane-count">${tickets.filter(b=>matches(b,p)).length}</span></div>${editMode?`<button class="icon-button" data-edit-panel="${esc(p.id)}" title="Ndrysho panelin">⚙</button>`:''}</header><div class="operator-panel-filters">${(p.filters||[]).map(key=>filterControl(p,key)).join('')}${editMode?`<button class="operator-add-filter" data-add-filter="${esc(p.id)}">＋ Shto filtër</button>`:''}</div><div class="operator-panel-tickets">${tickets.filter(b=>matches(b,p)).map(b=>operatorTicketCard(b,games,Infinity)).join('')||'<p class="operator-panel-empty">Nuk ka bileta që përputhen me filtrat.</p>'}</div></section>`).join('');
    $('operatorPanelGrid').querySelectorAll('[data-operator-ticket]').forEach(card=>card.querySelectorAll('button').forEach(btn=>btn.disabled=busy.has(Number(card.dataset.operatorTicket))));drawRecent();
  }
  function editPanel(id){const p=panels.find(x=>x.id===id);if(!p)return;showDialog('Rregullimet e panelit',`<form id="operatorPanelForm" class="form-stack"><label>Emri i panelit<input name="name" value="${esc(p.name)}" maxlength="32" required></label><label>Rrjedha<select name="mode"><option value="prematch" ${p.mode==='prematch'?'selected':''}>Prematch</option><option value="live" ${p.mode==='live'?'selected':''}>Live</option><option value="both" ${p.mode==='both'?'selected':''}>Prematch + Live</option></select></label><div class="form-note">Filtrat aktivë: ${(p.filters||[]).join(', ')||'Asnjë'}</div><div class="form-actions"><button class="button primary">Ruaj</button>${panels.length>1?`<button type="button" class="button danger" data-delete-panel="${esc(id)}">Hiq panelin</button>`:''}</div></form>`,'PANELI I RADHËS');bindForm('operatorPanelForm',async f=>{p.name=String(f.get('name')).trim();p.mode=f.get('mode');save();$('dialog').close();draw();});$('operatorPanelForm').querySelector('[data-delete-panel]')?.addEventListener('click',()=>{panels=panels.filter(x=>x.id!==id);save();$('dialog').close();draw();});}
  function availableFilterPopup(id){const p=panels.find(x=>x.id===id);if(!p)return;const labels={type:'Lloji i biletës',stake:'Shuma nga / deri',currency:'Valuta',branch:'Dega',owner:'Përdoruesi / grupi',minWin:'Fitimi minimal',acceptMax:'Prano deri në shumën'};const available=Object.entries(labels).filter(([key])=>!p.filters.includes(key));showDialog('Shto filtra në panel',`<p class="form-note">Këta filtra janë aktivë në platformë, por aktualisht janë hequr nga paneli.</p><form id="availableFilters" class="form-stack">${available.map(([key,label])=>`<label class="operator-filter-option"><input type="checkbox" name="filter" value="${key}"><span>${label}</span></label>`).join('')||'<p class="form-note">Të gjithë filtrat janë tashmë në këtë panel.</p>'}<div class="form-actions"><button class="button primary" ${available.length?'':'disabled'}>Shto të zgjedhurit</button><button type="button" class="button" data-close-dialog>Mbyll</button></div></form>`,'FILTRAT E PANELIT');bindForm('availableFilters',async f=>{for(const key of f.getAll('filter'))if(!p.filters.includes(key))p.filters.push(key);save();$('dialog').close();draw();});}
  const refresh=async()=>{if(!ctx.valid())return;try{const results=await Promise.allSettled([ctx.get('/api/operator/tickets?status=pending'),ctx.get('/api/operator/tickets?recent=1'),ctx.get('/api/livegames')]);if(!ctx.valid())return;if(results[0].status==='fulfilled')tickets=results[0].value.tickets;if(results[1].status==='fulfilled')recent=results[1].value.tickets;if(results[2].status==='fulfilled'&&Array.isArray(results[2].value))games=new Map(results[2].value.map(g=>[String(g.id??g.game_id),g]));draw();}catch{}finally{if(ctx.valid())routeTimer=setTimeout(refresh,3000);}};
  $('pageActions').onclick=e=>{if(e.target.closest('[data-action="edit-ticket-panels"]')){editMode=!editMode;$('pageActions').innerHTML=button('＋ Panel i ri','add-ticket-panel','primary')+button(editMode?'Mbyll editimin':'Ndrysho panelët','edit-ticket-panels');draw();return;}if(e.target.closest('[data-action="add-ticket-panel"]')){const id='panel-'+Date.now();panels.push({id,name:'Panel i ri',mode:'both',filters:['type','stake','currency','branch','owner','minWin','acceptMax']});save();draw();}};
  $('content').onclick=async e=>{const edit=e.target.closest('[data-edit-panel]');if(edit&&editMode){editPanel(edit.dataset.editPanel);return;}const remove=e.target.closest('[data-remove-filter]');if(remove&&editMode){const p=panels.find(x=>x.id===remove.dataset.panelId),key=remove.dataset.removeFilter;p.filters=p.filters.filter(x=>x!==key);save();draw();return;}const add=e.target.closest('[data-add-filter]');if(add&&editMode){availableFilterPopup(add.dataset.addFilter);return;}if(e.target.closest('[data-refresh-recent]')){void refresh();return;}const btn=e.target.closest('[data-operator-action]');if(!btn||btn.disabled)return;const id=Number(btn.dataset.ticketId),action=btn.dataset.operatorAction;if(busy.has(id))return;busy.add(id);draw();try{if(action==='offer'){const {bet}=await ctx.get('/api/admin/bets/'+id);if(bet.status!=='pending')throw Error('Bileta është shqyrtuar tashmë.');await offerDialog(bet,()=>{});}else{await(action==='accept'?acceptTicket(id):api('/api/operator/tickets/'+id+'/'+action,'POST',{}));tickets=tickets.filter(b=>Number(b.id)!==id);notice(action==='accept'?'Bileta u pranua.':'Bileta u refuzua.');}}catch(err){notice(err.message,true);}finally{busy.delete(id);draw();}};
  $('operatorPanelGrid').addEventListener('input',e=>{const el=e.target.closest('[data-pfilter]');if(!el)return;const id=el.dataset.panelId,key=el.dataset.pfilter,value=el.value,start=el.selectionStart,end=el.selectionEnd,p=panels.find(x=>x.id===id);p[key]=value;draw();save();const next=document.querySelector(`#operatorPanelGrid [data-panel-id="${CSS.escape(id)}"][data-pfilter="${key}"]`);if(next){next.focus();try{next.setSelectionRange(start,end);}catch{}}});
  $('operatorPanelGrid').addEventListener('change',e=>{const el=e.target.closest('[data-pfilter]');if(!el)return;const p=panels.find(x=>x.id===el.dataset.panelId);p[el.dataset.pfilter]=el.value;draw();save();});
  $('content').addEventListener('change',e=>{const el=e.target.closest('[data-recent-filter]');if(!el)return;if(el.dataset.recentFilter==='type')recentType=el.value;else recentStatus=el.value;drawRecent();});
  draw();void refresh();
}

async function betsPage(ctx,query){
  const selected=query.get('status')||'',data=await ctx.get('/api/admin/bets'+(selected?'?status='+encodeURIComponent(selected):''));if(!ctx.valid())return;
  let bets=data.bets;const busy=new Set(),operate=['center','operator'].includes(me.role),queue=selected==='pending'&&operate;
  ctx.commit(tabs([['','Të gjitha'],['pending','Ticket Accepting'],['accepted','Në pritje'],['won','Të fituara'],['lost','Të humbura'],['cancelled','Të anuluara']].map(([k,l])=>[k,l,'bets'+(k?'?status='+k:'')]),selected)+panel(queue?'Radha e shqyrtimit':'Regjistri i biletave',queue?'Prano me një klikim ose dërgo ofertë pa dalë nga radha.':'Deri në 500 biletat më të fundit për statusin e zgjedhur.',`<div class="toolbar"><input id="betFilter" placeholder="Kërko ID, kod ose username…" aria-label="Filtro bileta"><span class="result-count" id="betCount"></span></div><div id="betRows" class="${queue?'pending-queue':''}"></div>`));
  function filter(){
    const q=$('betFilter').value.trim().toLowerCase(),rows=bets.filter(b=>[b.id,b.ticket_code,b.username].some(v=>String(v||'').toLowerCase().includes(q)));
    if(queue)rows.sort((a,b)=>a.id-b.id);
    $('betRows').innerHTML=queue?(rows.map(b=>`<article class="queue-ticket" data-queue-ticket="${b.id}"><div class="queue-ticket-info"><div class="queue-title"><a href="#/ticket/${b.id}"><strong>${esc(b.ticket_code||'T-'+b.id)}</strong></a><span>${esc(b.username)}</span><small>${esc(date(b.created_at))}</small></div><div class="queue-numbers"><span>Shuma <b>${money(b.stake)}</b></span><span>Odds <b>${Number(b.total_odds).toFixed(2)}</b></span><span>Fitimi <b>${money(b.potential_win)}</b></span><span>${(b.selections||[]).length} përzgjedhje</span></div><div class="queue-selections">${(b.selections||[]).map(s=>'<div class="queue-selection-status">'+esc(s.home_team||s.home)+' – '+esc(s.away_team||s.away)+' · '+esc(s.selection)+selectionStatusButtons(b,s)+'</div>').join('')}</div></div><div class="queue-actions">${can('bets.accept')?`<button class="button success" data-quick="accept" data-id="${b.id}">${icon('check')}Prano</button>`:''}${can('bets.offer_odds')?`<button class="button primary" data-quick="offer" data-id="${b.id}">Oferto</button>`:''}${can('bets.cancel')?`<button class="button danger" data-quick="cancel" data-id="${b.id}">Refuzo</button>`:''}<a class="text-link" href="#/ticket/${b.id}">Detajet →</a></div></article>`).join('')||empty('Nuk ka bileta në pritje','Radha e shqyrtimit është bosh.')):table(rows,betColumns());
    $('betCount').textContent=rows.length+' bileta';
  }
  $('betFilter').oninput=filter;filter();
  $('betRows').onclick=async e=>{
    const btn=e.target.closest('[data-quick]');if(!btn)return;const id=Number(btn.dataset.id),action=btn.dataset.quick;if(busy.has(id))return;busy.add(id);
    const card=btn.closest('.queue-ticket');card.querySelectorAll('button').forEach(b=>b.disabled=true);
    try{
      if(action==='offer'){const {bet}=await api('/api/admin/bets/'+id);if(!ctx.valid())return;if(bet.status!=='pending')throw Error('Kjo biletë është shqyrtuar tashmë. Rifreskoni radhën.');await offerDialog(bet,async()=>{});}
      else {await (action==='accept'?acceptTicket(id):api('/api/operator/tickets/'+id+'/'+action,'POST',{}));if(!ctx.valid())return;bets=bets.filter(b=>b.id!==id);filter();notice('Bileta T-'+id+(action==='accept'?' u pranua.':' u refuzua.'));}
    }catch(error){if(ctx.valid())notice(error.message,true);}finally{busy.delete(id);if(card.isConnected)card.querySelectorAll('button').forEach(b=>b.disabled=false);}
  };
  if(queue){
    const refreshQueue=async()=>{
      if(!ctx.valid())return;
      try{
        if(!busy.size&&!$('dialog').open&&document.visibilityState==='visible'){
          const fresh=await ctx.get('/api/admin/bets?status=pending');
          if(ctx.valid()&&!busy.size&&!$('dialog').open&&JSON.stringify(fresh.bets)!==JSON.stringify(bets)){
            const scroll=window.scrollY;bets=fresh.bets;filter();window.scrollTo(0,scroll);
          }
        }
      }catch(error){if(ctx.valid()&&error.name!=='AbortError')notice('Radha nuk u përditësua: '+error.message,true);}
      finally{if(ctx.valid())routeTimer=setTimeout(refreshQueue,4000);}
    };
    routeTimer=setTimeout(refreshQueue,4000);
  }
}
async function ticketPage(ctx,id){const {bet:b}=await ctx.get('/api/admin/bets/'+id);if(!ctx.valid())return;heading('Bileta '+(b.ticket_code||'T-'+b.id),'Detajet dhe veprimet për këtë biletë.','MENAXHIMI I BILETAVE',link('Të gjitha biletat','bets','','ticket'));
  const operate=['center','operator'].includes(me.role),pending=b.status==='pending',accepted=b.status==='accepted',correctable=me.role==='center'&&['won','lost'].includes(b.status);
  const selections=b.selections||[];
  ctx.commit(panel('Përmbledhja e biletës','Vendosur më '+date(b.created_at),`<div class="panel-body">${badge(b.status)}<div class="ticket-meta">${[['Lojtari',b.username||'#'+b.user_id],['Shuma',money(b.stake)],['Koeficienti',Number(b.total_odds).toFixed(2)],['Fitimi i mundshëm',money(b.potential_win)],['Pagesa reale',money(b.payout)]].map(([label,value])=>`<span>${label}<strong>${esc(value)}</strong></span>`).join('')}</div></div>`)+panel('Përzgjedhjet',selections.length+' përzgjedhje në biletë',`<div class="panel-body">${selections.map(s=>`<div class="selection-row"><div><h3>${esc(s.home_team||s.home)} – ${esc(s.away_team||s.away)}</h3><p>${esc(s.market)} · ${esc(s.selection)}</p><p>${esc(s.league||'')} · Fillestar: ${Number(s.original_odd||s.odd).toFixed(2)}</p></div><div class="odd">${Number(s.odd).toFixed(2)}${selectionStatusButtons(b,s)}</div></div>`).join('')||empty()}</div>`)+(operate&&(pending||accepted||correctable)?panel('Veprimet e biletës','Çdo veprim regjistrohet në audit.',`<div class="panel-body"><div class="ticket-actions">${pending&&can('bets.accept')?button('Prano biletën','accept-ticket','success','check'):''}${!correctable&&can('bets.cancel')?button(pending?'Refuzo biletën':'Anulo dhe rimburso','cancel-ticket','danger'):''}${(accepted||correctable)&&can('bets.settle')?button('Shëno si fituese','won-ticket','success')+button('Shëno si humbëse','lost-ticket','danger'):''}${pending&&can('bets.offer_odds')?button('Propozo koeficientë','offer-ticket','','chart'):''}</div></div>`):'')+(b.offer?panel('Oferta aktuale','Oferta e fundit e dërguar lojtarit.',`<div class="panel-body"><p class="form-note">Status: ${esc(b.offer.status)} · Koeficienti total: ${Number(b.offer.total_odds).toFixed(2)} · Fitimi i mundshëm: ${money(b.offer.potential_win)}</p></div>`):''));
  for(const action of ['accept','cancel','won','lost'])document.querySelector(`[data-action="${action}-ticket"]`)?.addEventListener('click',()=>{
    showDialog(({accept:'Prano biletën',cancel:'Anulo biletën',won:'Konfirmo biletën fituese',lost:'Konfirmo biletën humbëse'})[action],`<p class="form-note">${esc(b.ticket_code||'T-'+b.id)} · ${money(b.stake)} · ${esc(b.username)}. ${['won','lost'].includes(action)?'Ndryshimi në balancën e lojtarit: '+money((action==='won'?Number(b.potential_win):0)-Number(b.payout||0))+'.':''}</p><form id="confirmTicket"><div class="form-actions"><button class="button primary">Konfirmo</button><button type="button" class="button" data-close-dialog>Kthehu</button></div></form>`,'VEPRIM MBI BILETËN');
    bindForm('confirmTicket',async()=>{await (action==='accept'?acceptTicket(id):api('/api/operator/tickets/'+id+'/'+(['won','lost'].includes(action)?'settle':action),'POST',['won','lost'].includes(action)?{status:action}:{}));$('dialog').close();await renderRoute();notice('Bileta u përditësua.');});
  });
  const actionPanel=document.querySelector('.ticket-actions')?.closest('.panel');
  if(actionPanel){actionPanel.classList.add('ticket-actionbar');$('content').prepend(actionPanel);}
  document.querySelector('[data-action="offer-ticket"]')?.addEventListener('click',()=>offerDialog(b,renderRoute));
}

function transferDialog(users,selected){
  const targets=users.filter(u=>u.status==='active'&&(me.role==='center'||(u.businessParentId??u.parentId)===me.id&&children[me.role]?.includes(u.role)));
  showDialog('Transferim krediti',`<form id="transferForm" class="form-stack"><label>Llogaria<select name="target" required>${targets.map(u=>`<option value="${u.id}" ${Number(selected)===u.id?'selected':''}>${esc(u.username)} · ${labels[u.role]} · ${money(u.balance)}</option>`).join('')}</select></label><div class="form-grid"><label>Veprimi<select name="direction">${can('wallet.credit')?'<option value="credit">Jep kredit</option>':''}${can('wallet.debit')?'<option value="debit">Tërhiq kredit</option>':''}</select></label><label>Shuma në EUR<input name="amount" type="number" min="0.01" max="100000000" step="0.01" required placeholder="0.00"></label></div><p class="form-note">Transferimi regjistrohet në ledger dhe audit. Shumat e rezervuara nga biletat nuk mund të tërhiqen.</p>${targets.length?'':'<p class="form-note">Nuk ka llogari aktive që mund të financohen nga ju.</p>'}<div class="form-actions"><button class="button primary" ${targets.length?'':'disabled'}>Konfirmo transferimin</button><button type="button" class="button" data-close-dialog>Anulo</button></div></form>`,'FINANCAT');
  bindForm('transferForm',async f=>{const id=Number(f.get('target')),body={direction:f.get('direction'),amount:Number(f.get('amount'))},fingerprint=JSON.stringify({id,...body});if(!pendingTransfers.has(fingerprint))pendingTransfers.set(fingerprint,crypto.randomUUID());await api('/api/staff/'+id+'/credit','POST',body,pendingTransfers.get(fingerprint));pendingTransfers.delete(fingerprint);$('dialog').close();await renderRoute();notice('Transferimi u krye me sukses.');});
}
async function financePage(ctx,tab='ledger'){
  if(!['ledger','balances'].includes(tab))throw Error('Faqja financiare nuk u gjet.');
  const [{transactions},{users}]=await Promise.all([ctx.get('/api/admin/transactions'),can('users.view')?ctx.get('/api/accounts'):Promise.resolve({users:[]})]);if(!ctx.valid())return;
  $('pageActions').innerHTML=(can('wallet.credit')||can('wallet.debit'))&&can('users.view')?button('Transferim i ri','transfer','primary','plus'):button('Rifresko','refresh','','refresh');
  ctx.commit(tabs([['ledger','Historiku i transaksioneve','finance/ledger'],['balances','Balancat e llogarive','finance/balances']],tab)+(tab==='balances'?panel('Balancat e rrjetit','Gjendja aktuale e çdo llogarie në scope-in tuaj.',table(users,accountColumns())):panel('Ledger financiar','Deri në 500 transaksionet më të fundit.',`<div class="toolbar"><input id="financeFilter" placeholder="Kërko llogari, ID ose referencë…" aria-label="Filtro transaksione"><select id="financeType" aria-label="Lloji i transaksionit"><option value="">Të gjitha llojet</option>${[...new Set(transactions.map(r=>r.type))].map(t=>`<option>${esc(t)}</option>`).join('')}</select><span class="result-count" id="financeCount"></span></div><div id="financeRows"></div>`)));
  if(tab==='ledger'){const filter=()=>{const q=$('financeFilter').value.trim().toLowerCase(),type=$('financeType').value,rows=transactions.filter(r=>(!type||r.type===type)&&[r.id,r.username,r.reference,r.user_id].some(v=>String(v??'').toLowerCase().includes(q)));$('financeRows').innerHTML=table(rows,transactionColumns);$('financeCount').textContent=rows.length+' transaksione';};$('financeFilter').oninput=filter;$('financeType').onchange=filter;filter();}
  document.querySelector('[data-action="transfer"]')?.addEventListener('click',()=>transferDialog(users));
}
function permissionForm(data){const groups=new Map();for(const p of data.available){const group=p.split('.')[0];if(!groups.has(group))groups.set(group,[]);groups.get(group).push(p);}return panel('Permissions e llogarisë','Permissions përcaktojnë veprimin; hierarkia përcakton scope-in.',`<div class="panel-body"><form id="permissionForm"><div class="permission-groups">${[...groups].map(([group,items])=>`<fieldset class="permission-group"><legend>${esc(({users:'Llogaritë',wallet:'Financat',bets:'Biletat',reports:'Raportet',risk:'Risk',audit:'Auditimi',permissions:'Administrimi i aksesit'})[group]||group)}</legend>${items.map(p=>`<label><input type="checkbox" name="permission" value="${esc(p)}" ${data.permissions.includes(p)?'checked':''}>${esc(p)}</label>`).join('')}</fieldset>`).join('')}</div><div class="form-actions"><button class="button primary">Ruaj permissions</button></div></form></div>`);}
function bindPermissions(id){bindForm('permissionForm',async f=>{await api('/api/center/accounts/'+id+'/permissions','PUT',{permissions:f.getAll('permission')});notice('Permissions u ruajtën.');});}
async function permissionsPage(ctx){const {users}=await ctx.get('/api/accounts');if(!ctx.valid())return;ctx.commit(panel('Zgjidh llogarinë','Hap permissions e operatorit ose të një llogarie të rrjetit.',table(users.filter(u=>u.role!=='user'),[['LLOGARIA',accountLink],['ROLI',u=>esc(labels[u.role])],['STATUSI',u=>badge(u.status)],['',u=>`<a class="table-action" href="#/account/${u.id}/permissions">Menaxho akseset ${icon('key')}</a>`]])));}
async function riskPage(ctx){const [d,leagueData]=await Promise.all([ctx.get('/api/risk'),ctx.get('/api/risk/leagues')]);if(!ctx.valid())return;ctx.commit(`<div class="info-note">Ekspozimi tregon fitimin potencial të biletave në pritje dhe të pranuara. Një biletë multiple përfshihet në çdo selection përkatës; rreshtat e selections nuk mblidhen si total global.</div>`+panel('Risku sipas ligës','Ligat nga API-ja. Limite për çdo biletë që përmban një event të ligës.',`<div class="toolbar"><input id="leagueRiskFilter" placeholder="Kërko ligën…" aria-label="Kërko ligën"></div>${leagueData.feedAvailable?'':'<p class="info-note">Furnizimi nuk është i disponueshëm ose nuk ka evente. Shfaqen ligat e ruajtura.</p>'}<div id="leagueRiskRows"></div>`)+panel('Biletat me ekspozimin më të lartë','Deri në 100 bileta të hapura, renditur sipas detyrimit potencial.',table(d.largestBets,betColumns()))+panel('Ekspozimi sipas eventit dhe marketit','Përqendrimi i liability në secilën përzgjedhje.',table(d.markets,[['EVENTI',r=>esc([r.home_team,r.away_team].filter(Boolean).join(' – ')||'Emri i eventit nuk është i disponueshëm')],['MARKETI',r=>esc(r.market_id)],['PËRZGJEDHJA',r=>esc(r.selection)],['LIABILITY',r=>`<strong>${money(r.liability)}</strong>`],['',r=>can('risk.manage')?`<button class="button" data-event-risk="${esc(r.game_id)}" data-event-name="${esc([r.home_team,r.away_team].filter(Boolean).join(' – '))}">Menaxho risk</button>`:'']])));const renderLeagues=()=>{const q=$('leagueRiskFilter').value.trim().toLowerCase();$('leagueRiskRows').innerHTML=table(leagueData.leagues.filter(l=>l.name.toLowerCase().includes(q)),[['LIGA',l=>esc(l.name)],['EVENTE NË API',l=>l.eventCount],['',l=>can('risk.manage')?`<button class="button" data-league-risk="${esc(l.league_id)}" data-league-name="${esc(l.name)}">Menaxho risk</button>`:'']]);document.querySelectorAll('[data-league-risk]').forEach(b=>b.onclick=()=>eventRiskDialog(b.dataset.leagueRisk,b.dataset.leagueName,null,'leagues').catch(e=>notice(e.message,true)));};$('leagueRiskFilter').oninput=renderLeagues;renderLeagues();document.querySelectorAll('[data-event-risk]').forEach(b=>b.onclick=()=>eventRiskDialog(b.dataset.eventRisk,b.dataset.eventName).catch(e=>notice(e.message,true)));}
async function eventRiskDialog(eventId,eventName,selectedScope=null,kind='events'){
  const isLeague=kind==='leagues',url='/api/risk/'+kind+'/' +encodeURIComponent(eventId)+'/limits',data=await api(url);
  showDialog('Menaxho risk',`<p class="form-note"><strong>${esc(eventName||'Event #'+eventId)}</strong></p><p class="form-note">Limite për çdo biletë që përmban ${isLeague?'një event të kësaj lige':'këtë event'}. Për Agjent, Senior, Admin dhe nivelet e tjera, limiti zbatohet për gjithë degën. Zbatohet gjithmonë kufiri më i ulët i llogarisë, degës dhe platformës.</p><form id="eventRiskForm" class="form-stack"><label>Zbato për<select name="scopeId" id="eventRiskScope">${data.canGlobal?'<option value="0">Gjithë platforma</option>':''}${data.accounts.map(u=>`<option value="${u.id}">${esc(u.username)} · ${esc(labels[u.role])} #${u.id}</option>`).join('')}</select></label><div class="form-grid"><label>Shuma maksimale e bastit (EUR)<input name="maxStake" type="number" min="0" max="100000000" step="0.01" placeholder="Pa limit shtesë"></label><label>Fitimi potencial maksimal (EUR)<input name="maxPayout" type="number" min="0" max="100000000" step="0.01" placeholder="Pa limit shtesë"></label></div><small class="form-note">Fitimi potencial përfshin shumën e kthyer. Për multiple kontrollohet fitimi i gjithë biletës. Bosh = pa limit shtesë; 0 = bllokim. Biletat e pranuara nuk ndryshohen; ato në pritje kontrollohen sërish në pranim.</small><div class="form-actions"><button class="button primary">Ruaj limitet</button><button type="button" class="button danger" id="removeEventLimit">Hiq limitin e zgjedhur</button></div></form><div style="margin-top:20px">${table(data.rules,[['SCOPE',r=>r.scope_id===0?'Gjithë platforma':esc(r.username||'#'+r.scope_id)],['SHUMA MAX',r=>r.max_stake===null?'—':money(r.max_stake)],['FITIMI MAX',r=>r.max_payout===null?'—':money(r.max_payout)]])}</div>`,isLeague?'RISK I LIGËS':'RISK I EVENTIT');
  const update=()=>{const rule=data.rules.find(r=>Number(r.scope_id)===Number($('eventRiskScope').value));$('eventRiskForm').elements.maxStake.value=rule?.max_stake??'';$('eventRiskForm').elements.maxPayout.value=rule?.max_payout??'';$('removeEventLimit').disabled=!rule;};$('eventRiskScope').onchange=update;if(selectedScope!==null)$('eventRiskScope').value=String(selectedScope);update();
  bindForm('eventRiskForm',async f=>{await api(url,'PUT',{scopeId:Number(f.get('scopeId')),maxStake:f.get('maxStake')===''?null:Number(f.get('maxStake')),maxPayout:f.get('maxPayout')===''?null:Number(f.get('maxPayout'))});await eventRiskDialog(eventId,eventName,Number(f.get('scopeId')),kind);notice(isLeague?'Limitet e ligës u ruajtën.':'Limitet e eventit u ruajtën.');});
  $('removeEventLimit').onclick=async()=>{const btn=$('removeEventLimit');btn.disabled=true;try{await api(url+'/'+$('eventRiskScope').value,'DELETE');await eventRiskDialog(eventId,eventName,null,kind);notice('Limiti u hoq.');}catch(e){$('dialogMessage').textContent=e.message;$('dialogMessage').hidden=false;btn.disabled=false;}};
}
async function apiMonitorPage(ctx){
  let data=null,tab='realtime',retry,closed=false;const signal=routeAbort.signal;
  signal.addEventListener('abort',()=>{closed=true;clearTimeout(retry);},{once:true});
  ctx.commit('<div id="monitorTabs" class="period-tabs"></div><div id="monitorStatus" class="info-note" role="status">Connecting…</div><div class="toolbar"><input id="monitorSearch" placeholder="Search endpoint or host" aria-label="Search APIs"><select id="monitorDirection" aria-label="Direction"><option value="">All traffic</option><option>Incoming</option><option>Outgoing</option></select></div><div id="monitorSummary"></div><div id="monitorRequests"></div>');
  const render=()=>{
    if(!ctx.valid()||!data)return;
    const names=[['realtime','Real-time APIs'],['slow','Slow APIs'],['issues','APIs with Issues']];
    $('monitorTabs').innerHTML=names.map(([id,name])=>`<button data-monitor-tab="${id}" class="${tab===id?'active':''}" aria-pressed="${tab===id}">${name} (${data.counts[id]})</button>`).join('');
    document.querySelectorAll('[data-monitor-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.monitorTab;render();});
    const q=$('monitorSearch').value.trim().toLowerCase(),direction=$('monitorDirection').value,state={realtime:'Real-time',slow:'Slow',issues:'Issue'}[tab];
    const matches=r=>(!direction||r.direction===direction)&&(r.endpoint+' '+r.host).toLowerCase().includes(q);
    const apis=data.apis.filter(a=>a.state===state&&matches(a));
    $('monitorSummary').innerHTML=panel('API overview','Status follows the latest response; stream latency measures connection setup. Slow ≥ '+data.slowMs+' ms. Counts represent observed endpoints.',table(apis,[['ENDPOINT',r=>esc(r.method+' '+r.endpoint)],['HOST',r=>esc(r.host)],['DIRECTION',r=>esc(r.direction)],['REQUESTS',r=>r.total],['ACTIVE',r=>r.inFlight],['ERRORS',r=>r.errors],['LATEST',r=>r.lastDurationMs==null?'—':r.lastDurationMs+' ms'],['AVERAGE',r=>r.averageMs+' ms'],['HTTP',r=>esc(r.lastStatus??'Pending')],['STATE',r=>esc(r.state)],['DETAIL',r=>esc(r.lastError||'—')]]));
    const keys=new Set(apis.map(a=>a.key));
    $('monitorRequests').innerHTML=panel('Request activity','Latest '+data.capacity+' requests retained in memory since server startup. Pending requests are always included. Headers, bodies and query values are excluded.',table(data.requests.filter(r=>matches(r)&&(keys.has(r.key)||r.state==='Pending')),[['TIME',r=>esc(new Date(r.startedAt).toLocaleTimeString())],['REQUEST',r=>esc(r.method+' '+r.endpoint)],['HOST',r=>esc(r.host)],['DIRECTION',r=>esc(r.direction)],['HTTP',r=>esc(r.status===0?'Failed':r.status??'Pending')],['DURATION',r=>(r.durationMs??(data.at-r.startedAt))+' ms'],['STATE',r=>esc(r.state)],['DETAIL',r=>esc(r.error||'—')]]));
  };
  $('monitorSearch').oninput=render;$('monitorDirection').onchange=render;
  const connect=async()=>{try{
    const response=await fetch('/api/monitor/stream',{headers:{Authorization:'Bearer '+sessionToken},signal});if(!response.ok)throw Error('Access or connection failed ('+response.status+')');
    const reader=response.body.getReader(),decoder=new TextDecoder();let buffer='';
    while(!closed){const {value,done}=await reader.read();if(done)throw Error('Connection interrupted');buffer+=decoder.decode(value,{stream:true});let end;while((end=buffer.indexOf('\n\n'))>=0){const frame=buffer.slice(0,end);buffer=buffer.slice(end+2);const line=frame.split('\n').find(l=>l.startsWith('data: '));if(line){data=JSON.parse(line.slice(6));render();$('monitorStatus').textContent='Connected · Updated '+new Date(data.at).toLocaleTimeString()+' · Provider socket: '+(data.upstreamConnected?'Connected':'Disconnected')+' · Real-time means a successful response below '+data.slowMs+' ms.';}}}
  }catch(e){if(closed)return;$('monitorStatus').textContent=e.message+' · Reconnecting. Displayed data may be stale.';}if(!closed)retry=setTimeout(connect,3000);};
  connect();
}
async function livePage(ctx){
  let events=[],exposure=new Map(),loading=false,pending=[],retryTimer,exposureRetry,closed=false;
  const signal=routeAbort.signal;
  let stream;
  signal.addEventListener('abort',()=>{closed=true;stream?.close();clearTimeout(retryTimer);clearTimeout(exposureRetry);},{once:true});
  ctx.commit('<div id="liveFeedState" class="info-note" role="status">Duke marrë të dhënat live…</div><div id="liveMetrics" class="metrics"></div><div class="toolbar live-toolbar"><input id="eventFilter" placeholder="Kërko ekip ose ligë…" aria-label="Kërko evente live"><select id="liveLeague" aria-label="Filtro ligën"><option value="">Të gjitha ligat</option></select><select id="liveSort" aria-label="Rendit eventet"><option value="league">Sipas ligës</option><option value="exposure">Ekspozimi më i lartë</option><option value="pending">Më shumë bileta në pritje</option></select><span id="liveCount" class="result-count"></span></div><div id="events" class="event-list"></div>');
  if(!can('risk.view'))$('liveSort').querySelectorAll('option:not([value="league"])').forEach(o=>o.remove());
  const render=()=>{
    const q=$('eventFilter').value.trim().toLowerCase(),league=$('liveLeague').value,sort=$('liveSort').value;
    const rows=events.filter(e=>(!league||String(e.league_id??e.league)===league)&&[e.home_team,e.away_team,e.name,e.league].some(v=>String(v||'').toLowerCase().includes(q)));
    rows.sort((a,b)=>sort==='league'?String(a.league||'').localeCompare(String(b.league||'')):Number(exposure.get(String(b.id))?.[sort==='pending'?'pending':'liability']||0)-Number(exposure.get(String(a.id))?.[sort==='pending'?'pending':'liability']||0));
    $('liveCount').textContent=rows.length+' / '+events.length+' evente';
    $('events').innerHTML=rows.map(e=>{
      const risk=exposure.get(String(e.id??e.game_id)),odds=String(e.odd||'').split(',').map(v=>v.split('|')).filter(v=>v.length>=3),score=e.result??e.current_result??e.game_result;
      return `<article class="event-card live-event"><div class="league"><span>${esc(e.league||'Ligë e papërcaktuar')}</span><span class="live-indicator"><i></i>LIVE · ${esc(e.current_minute||'Minuta —')}</span></div><div class="teams"><span>${esc(e.home_team||e.name||'—')}<br>${esc(e.away_team||'—')}</span><strong class="score" aria-label="Rezultati">${esc(score==null||score===''?'—':score)}</strong></div><div class="event-meta">Fillimi: ${esc([e.game_date,e.game_time].filter(Boolean).join(' ')||'—')} · ${esc(e.count_options??'—')} përzgjedhje</div><div class="live-odds" aria-label="Koeficientët">${odds.length?odds.map(o=>`<div><span>${esc(o[2])}</span><strong>${Number.isFinite(Number(o[1]))&&Number(o[1])>1?Number(o[1]).toFixed(2):'Pezull'}</strong></div>`).join(''):'<span>Koeficientët nuk janë të disponueshëm</span>'}</div><small class="form-note">${esc(odds[0]?.[4]||'Koeficientë nga furnizimi live')}</small>${can('risk.view')?`<dl class="live-risk"><div><dt>Bileta të hapura</dt><dd>${risk?.tickets??0}</dd></div><div><dt>Në pritje</dt><dd>${risk?.pending??0}</dd></div><div><dt>Shuma e luajtur</dt><dd>${money(risk?.stake||0)}</dd></div><div><dt>Fitimi potencial</dt><dd>${money(risk?.liability||0)}</dd></div></dl>`:''}</article>`;
    }).join('')||empty('Nuk ka evente për këtë filtër','Ndryshoni filtrat ose prisni rifreskimin e furnizimit.');
  };
  for(const id of ['eventFilter','liveLeague','liveSort'])$(id).oninput=render;
  const paint=()=>{if(!ctx.valid())return;
      const selected=$('liveLeague').value,leagues=new Map(events.map(e=>[String(e.league_id??e.league),e.league||'Ligë e papërcaktuar']));
      $('liveLeague').innerHTML='<option value="">Të gjitha ligat</option>'+[...leagues].sort((a,b)=>a[1].localeCompare(b[1])).map(([id,name])=>`<option value="${esc(id)}">${esc(name)}</option>`).join('');
      if(selected&&!leagues.has(selected))$('liveLeague').add(new Option('Liga e zgjedhur (pa evente)',selected));$('liveLeague').value=selected;
      $('liveMetrics').innerHTML=metric('Evente live',events.length,'Në furnizimin aktual','live')+metric('Liga',leagues.size,'Liga me evente live','grid')+metric('Me koeficientë',events.filter(e=>String(e.odd||'').split(',').some(o=>Number(o.split('|')[1])>1)).length,'Të paktën një koeficient aktiv','chart')+metric('Me bileta të hapura',can('risk.view')?events.filter(e=>exposure.has(String(e.id??e.game_id))).length:'—','Sipas aksesit të llogarisë','ticket');
      render();
  };
  const refresh=async()=>{
    if(loading||closed)return;loading=true;
    try{
      const [feed,status,risk]=await Promise.all([ctx.get('/api/livegames'),ctx.get('/api/live-status'),can('risk.view')?ctx.get('/api/live-exposure'):Promise.resolve({events:[]})]);
      if(!ctx.valid())return;if(!Array.isArray(feed))throw Error('Furnizimi live nuk është i vlefshëm.');
      events=feed;exposure=new Map(risk.events.map(r=>[String(r.game_id),r]));
      paint();
      $('liveFeedState').textContent=status.upstreamConnected?'Live në kohë reale · duke pritur përditësimet e furnizuesit.':'Furnizuesi po rilidhet. Të dhënat mund të jenë të vjetruara.';
    }catch(error){if(!ctx.valid()||error.name==='AbortError')return;$('liveFeedState').textContent='Rifreskimi dështoi: '+error.message+' Të dhënat e mëparshme mund të jenë të vjetruara. Po provohet rilidhja.';clearTimeout(retryTimer);retryTimer=setTimeout(refresh,5000);}
    finally{loading=false;for(const [type,data] of pending.splice(0))apply(type,data);}
  };
  const apply=(type,data)=>{
    if(!ctx.valid())return;if(loading){pending.push([type,data]);return;}
    if(type==='coefs'){
      const g=events.find(e=>String(e.id??e.game_id)===String(data.game_id));
      if(!g)return;
      const odds=new Map((data.coefs||[]).map(c=>[String(c.coef_id),c.odd]));
      g.odd=String(g.odd||'').split(',').map(v=>{const p=v.split('|');if(odds.has(p[0]))p[1]=String(odds.get(p[0]));return p.join('|');}).join(',');
      if(data.current_result!=null)g.result=data.current_result;
      if(data.current_minute!=null)g.current_minute=data.current_minute;
    }else if(type==='game'){
      const rows=data.game||data;
      for(const item of Array.isArray(rows)?rows:[rows]){if(item?.id==null)continue;const i=events.findIndex(e=>String(e.id)===String(item.id)),patch={...item};if(item.current_minute==null&&item.game_time!=null){patch.current_minute=item.game_time;delete patch.game_time;}if(i<0)events.push(patch);else{const old=events[i];events[i]={...old,...patch};if(!item.odd)events[i].odd=old.odd;}}
    }else if(type==='delete-game'){
      const rows=Array.isArray(data)?data:[data];const ids=new Set(rows.map(d=>String(d?.game?.id??d?.game_id??d?.id??d)));events=events.filter(e=>!ids.has(String(e.id??e.game_id)));
    }
    paint();$('updated').textContent='Përditësuar '+new Date().toLocaleTimeString('sq-AL');
  };
  stream=new EventSource('/api/live-stream');
  for(const type of ['coefs','game','delete-game'])stream.addEventListener(type,e=>{try{apply(type,JSON.parse(e.data));}catch(_){refresh();}});
  stream.addEventListener('status',e=>{if(!ctx.valid())return;try{const d=JSON.parse(e.data);$('liveFeedState').textContent=d.status==='connected'?'Live në kohë reale · përditësim automatik nga furnizuesi.':'Furnizuesi po rilidhet. Të dhënat mund të jenë të vjetruara.';if(d.status==='connected')refresh();}catch(_){}});
  stream.onopen=()=>refresh();
  stream.onerror=()=>{if(ctx.valid())$('liveFeedState').textContent='Lidhja live u ndërpre. Po rilidhet automatikisht; të dhënat mund të jenë të vjetruara.';};
  const watchExposure=async()=>{
    try{
      const response=await fetch('/api/live-exposure-stream',{headers:{Authorization:'Bearer '+sessionToken},signal});
      if(!response.ok)throw Error('Ekspozimi nuk është i lidhur ('+response.status+').');
      const reader=response.body.getReader(),decoder=new TextDecoder();let buffer='';
      while(!closed){const {done,value}=await reader.read();if(done)break;buffer+=decoder.decode(value,{stream:true});let end;while((end=buffer.indexOf('\n\n'))>=0){const frame=buffer.slice(0,end);buffer=buffer.slice(end+2);const line=frame.split('\n').find(l=>l.startsWith('data: '));if(line){const data=JSON.parse(line.slice(6));exposure=new Map(data.events.map(r=>[String(r.game_id),r]));paint();}}}
      if(!closed)throw Error('Lidhja e ekspozimit u ndërpre.');
    }catch(e){if(closed)return;$('liveFeedState').textContent=e.message+' Po provohet rilidhja e ekspozimit.';}
    if(!closed)exposureRetry=setTimeout(watchExposure,3000);
  };
  await refresh();if(ctx.valid()&&can('risk.view'))watchExposure();
}
async function auditPage(ctx){const {logs}=await ctx.get('/api/admin/audit');if(!ctx.valid())return;ctx.commit(panel('Historiku i veprimeve','Deri në 500 regjistrimet më të fundit. Regjistrimet nuk ndryshohen.',`<div class="toolbar"><input id="auditFilter" placeholder="Kërko actor, veprim ose ID…" aria-label="Filtro auditimin"><select id="auditType" aria-label="Lloji i veprimit"><option value="">Të gjitha veprimet</option>${[...new Set(logs.map(l=>l.action))].sort().map(a=>`<option>${esc(a)}</option>`).join('')}</select></div><div id="auditRows"></div>`));const filter=()=>{const q=$('auditFilter').value.trim().toLowerCase(),type=$('auditType').value,rows=logs.filter(l=>(!type||l.action===type)&&[l.id,l.actor_id,l.action,l.target_id].some(v=>String(v??'').toLowerCase().includes(q)));$('auditRows').innerHTML=table(rows,[['DATA',r=>esc(date(r.created_at))],['AKTORI',r=>`<strong>${r.actor_id?'#'+r.actor_id:'Sistemi'}</strong><span class="subline">${esc(labels[r.actor_role]||r.actor_role||'')}</span>`],['VEPRIMI',r=>esc(r.action)],['OBJEKTI',r=>esc(r.target_type)+' #'+esc(r.target_id)],['IP',r=>esc(r.ip_address||'—')],['DETAJET',r=>`<details class="audit-details"><summary>Shiko ndryshimet</summary>${esc(r.details||'—')}</details>`]]);};$('auditFilter').oninput=filter;$('auditType').onchange=filter;filter();}
async function securityPage(ctx,tab='password'){
  const nav=tabs([['password','Fjalëkalimi','security/password'],['sessions','Sesionet','security/sessions'],['history','Historiku i hyrjeve','security/history']],tab);
  if(tab==='password'){ctx.commit(nav+panel('Ndrysho fjalëkalimin tënd','Sesioneve të tjera u hiqet aksesi pas ndryshimit.',`<div class="panel-body"><form id="ownPassword" class="form-stack"><label>Fjalëkalimi aktual<input name="oldPassword" type="password" autocomplete="current-password" required></label><label>Fjalëkalimi i ri<input name="newPassword" type="password" minlength="6" autocomplete="new-password" required></label><label>Konfirmo fjalëkalimin e ri<input name="confirm" type="password" minlength="6" autocomplete="new-password" required></label><div><button class="button primary">Ruaj fjalëkalimin</button></div></form></div>`));bindForm('ownPassword',async f=>{if(f.get('newPassword')!==f.get('confirm'))throw Error('Fjalëkalimet nuk përputhen.');await api('/api/staff/password','POST',{oldPassword:f.get('oldPassword'),newPassword:f.get('newPassword')});$('ownPassword').reset();notice('Fjalëkalimi u ndryshua.');});return;}
  if(tab==='sessions'){const {sessions}=await ctx.get('/api/sessions');if(ctx.valid())ctx.commit(nav+panel('Sesionet aktive','Sesione të llogarisë suaj.',table(sessions,[['KRIJUAR',s=>esc(date(s.created_at))],['SKADON',s=>esc(date(s.expires_at))],['PAJISJA',s=>s.current?'<span class="badge active">Sesioni aktual</span>':'Sesion tjetër']])));return;}
  if(tab==='history'){const {logins}=await ctx.get('/api/login-history');if(ctx.valid())ctx.commit(nav+panel('Historiku i hyrjeve','100 përpjekjet më të fundit të llogarisë suaj.',table(logins,[['DATA',l=>esc(date(l.created_at))],['REZULTATI',l=>l.success?'<span class="badge active">Sukses</span>':'<span class="badge lost">Dështuar</span>'],['IP',l=>esc(l.ip_address)],['PAJISJA',l=>`<span title="${esc(l.user_agent)}">${esc(String(l.user_agent||'—').slice(0,80))}</span>`]])));return;}throw Error('Nënfaqja nuk u gjet.');
}
async function searchPage(ctx,query){const q=query.get('q')||'';heading('Rezultatet e kërkimit',q?'Rezultate për “'+q+'”':'Shkruani username, ID, kod bilete ose ID transaksioni.','KËRKIMI GLOBAL');const d=await ctx.get('/api/search?q='+encodeURIComponent(q));if(ctx.valid())ctx.commit(panel('Llogari',d.users.length+' rezultate',table(d.users,accountColumns()))+panel('Bileta',d.bets.length+' rezultate',table(d.bets,[['BILETA',b=>`<a href="#/ticket/${b.id}">${esc(b.ticket_code||'T-'+b.id)} →</a>`],['LOJTARI',b=>'#'+b.user_id],['STATUSI',b=>badge(b.status)]]))+panel('Transaksione',d.transactions.length+' rezultate',table(d.transactions,[['ID',r=>r.id],['LLOGARIA',r=>`<a href="#/account/${r.user_id}/finance">#${r.user_id} →</a>`],['LLOJI',r=>esc(r.type)],['SHUMA',r=>money(r.amount)]])));}

async function renderRoute(){
  $('content').onclick=null;
  document.body.classList.toggle('operator-workspace',me?.role==='operator');
  if(me?.role==='operator'){
    document.querySelector('.sidebar .brand').href='#/ticket-accept';
    $('workspaceLabel').textContent='Ticket desk';
  }
  if(!me)return;const version=++routeVersion;if(routeAbort)routeAbort.abort();routeAbort=new AbortController();clearTimeout(routeTimer);$('dialog').close();notice('');
  currentRoute=location.hash.replace(/^#\/?/,'')||modules.find(allowed)?.key||'security';const [pathname,qs='']=currentRoute.split('?'),parts=pathname.split('/'),key=parts[0],query=new URLSearchParams(qs);
  document.body.classList.toggle('operator-queue',me.role==='operator'&&key==='ticket-accept');
  document.body.classList.toggle('competition-fullscreen',key==='sport-competitions'&&query.get('view')==='full');
  const managementRoute=me.role==='center'&&['user-management','partners','operators','accounts','network','account'].includes(key);
  const navKey=managementRoute?'user-management':key==='account'?'accounts':key==='ticket'?'bets':key;const module=modules.find(m=>m.key===navKey);
  document.querySelectorAll('[data-nav]').forEach(a=>{const selected=a.dataset.nav===navKey;a.classList.toggle('active',selected);if(selected)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
  closeMobile();$('content').innerHTML='<div class="loading"><span class="spinner"></span>Duke ngarkuar të dhënat…</div>';if(module)heading(module.title,module.description,module.group||'CONTROL CENTER',key==='live'?'':button('Rifresko','refresh','','refresh'));
  const ctx={get:url=>api(url,'GET',undefined,undefined,routeAbort.signal),valid:()=>version===routeVersion,commit:html=>{if(version!==routeVersion)return;$('content').innerHTML=html;$('updated').textContent='Përditësuar '+new Date().toLocaleTimeString('sq-AL',{hour:'2-digit',minute:'2-digit'});}};
  try{
    if(key==='search'){if(!can('users.view'))throw Error('Nuk keni permission për kërkim.');return await searchPage(ctx,query);}
    if(!module||!allowed(module))throw Error('Nuk keni akses në këtë seksion.');
    if(key==='ticket-accept')return await operatorAcceptPage(ctx);
    if(key==='account')return await accountPage(ctx,Number(parts[1]),parts[2]||'profile');
    if(managementRoute){if(key==='partners')query.set('role','partner');if(key==='operators')query.set('role','operator');if(key==='network')query.set('view','tree');return await userManagementPage(ctx,query);}
    if(key==='ticket')return await ticketPage(ctx,Number(parts[1]));
    if(key==='dashboard'||key==='reports')return await dashboardPage(ctx,key==='reports');
    if(['partners','operators','accounts'].includes(key))return await accountsPage(ctx,key,query);
    if(key==='network')return await networkPage(ctx);
    if(key==='bets')return await betsPage(ctx,query);
    if(key==='finance')return await financePage(ctx,parts[1]||'ledger');
    if(key==='permissions')return await permissionsPage(ctx);
    if(key==='risk')return await riskPage(ctx);
    if(key==='notifications')return await platformNotificationsPage(ctx);
    if(key==='casino')return await casinoPage(ctx);
    if(key==='poker')return await casinoPage(ctx,'poker');
    if(key==='api-monitor')return await apiMonitorPage(ctx);
    if(key==='live')return await livePage(ctx);
    if(key==='audit')return await auditPage(ctx);
    if(key==='sport-competitions')return await competitionsPage(ctx,query);
    if(key==='configuration')return await acceptancePage(ctx);
    if(key==='platform-rules')return await platformRulesPage(ctx);
    if(key==='security')return await securityPage(ctx,parts[1]||'password');
  }catch(error){if(error.name==='AbortError'||!ctx.valid())return;ctx.commit(empty('Faqja nuk u ngarkua',error.message)+`<div style="text-align:center">${sessionToken?button('Provo përsëri','refresh','','refresh'):'<a class="button primary" href="/">Kthehu te login</a>'}</div>`);notice(error.message,true);}
}
function closeMobile(){$('sidebar').classList.remove('open');$('mobileShade').classList.remove('visible');$('mobileToggle').setAttribute('aria-expanded','false');}
$('mobileToggle').onclick=()=>{const open=$('sidebar').classList.toggle('open');$('mobileShade').classList.toggle('visible',open);$('mobileToggle').setAttribute('aria-expanded',String(open));};$('mobileShade').onclick=closeMobile;
$('dialogClose').onclick=()=>$('dialog').close();
document.addEventListener('click',e=>{if(e.target.closest('[data-close-dialog]'))$('dialog').close();if(e.target.closest('[data-action="refresh"]'))renderRoute();});
$('search').onsubmit=e=>{e.preventDefault();const q=new FormData(e.currentTarget).get('q').trim();if(q)location.hash='/search?q='+encodeURIComponent(q);};
$('logout').innerHTML=icon('logout');$('logout').onclick=async()=>{try{await api('/api/auth/logout','POST',{});}catch{}finally{sessionStorage.removeItem('sportsbook_token');location.replace('/');}};
window.addEventListener('hashchange',renderRoute);
window.addEventListener('storage',e=>{if(e.key==='sportsbook_token'&&e.newValue!==sessionToken)location.reload();});
(async()=>{try{const d=await api('/api/access/me');me=d.user;document.body.classList.toggle('center-workspace',me.role==='center');permissions=new Set(d.permissions);if(me.role==='user'){location.replace('/');return;}document.title='EURO97 · '+labels[me.role];$('identity').textContent=me.username;$('roleLabel').textContent=labels[me.role]+(me.role==='center'?' · Superadmin':'');$('avatar').textContent=$('topAvatar').textContent=me.username.slice(0,2).toUpperCase();$('workspaceLabel').textContent=me.role==='center'?'Qendra e administrimit':'Rrjeti · '+labels[me.role];document.body.style.visibility='visible';navigation();if(me.role==='center')startPlatformAlerts();$('connection').classList.add('online');$('connection').querySelector('span').textContent='Platforma aktive';await renderRoute();}catch(error){sessionStorage.removeItem('sportsbook_token');location.replace('/');heading('Hyr në llogarinë tënde','Përdor llogarinë e stafit për të hyrë në panel.','EURO97');$('content').innerHTML=empty('Kërkohet identifikimi',error.message)+'<div style="text-align:center"><a class="button primary" href="/">Shko te login</a></div>';}})();


// Automatic acceptance: a switch and four caps per type, one daily cap per player and a
// blacklist. Fixed rules (same match, mixed tickets, live delay) are explained, not configured.
async function acceptancePage(ctx){
 const data=await ctx.get('/api/operator/ticket-acceptance');if(!ctx.valid())return;
 const rules=data.rules;let version=data.version;const blocked=new Map((data.blockedAccounts||[]).map(a=>[Number(a.id),a]));
 const fields=[['maxStake','Shuma maksimale e biletës (€)','0.01',true],['maxPayout','Fitimi maksimal (€)','0.01',true],['maxOdds','Koeficienti total maksimal','0.01',false],['maxEvents','Numri maksimal i ndeshjeve','1',false]];
 const card=kind=>panel(kind==='live'?'Live':'Prematch',kind==='live'?'Pranohet pas 3 sekondash, vetëm nëse koeficientët nuk kanë lëvizur.':'Pranohet menjëherë.','<div class="panel-body form-stack"><label class="acceptance-toggle"><input type="checkbox" name="'+kind+'.enabled" '+(rules[kind].enabled?'checked':'')+'> Prano automatikisht biletat '+(kind==='live'?'Live':'Prematch')+'</label><div class="form-grid">'+fields.map(([key,label,step,required])=>'<label>'+label+(required?' *':'')+'<input type="number" name="'+kind+'.'+key+'" min="'+step+'" step="'+step+'" value="'+(rules[kind][key]??'')+'" placeholder="'+(required?'E detyrueshme':'Pa kufi')+'"></label>').join('')+'</div></div>');
 ctx.commit('<div class="info-note"><strong>Si funksionon:</strong> bileta pranohet automatikisht vetëm kur është brenda të gjithë kufijve; përndryshe shkon te operatori me arsyen e shkruar. Fushat me * janë të detyrueshme kur pranimi është aktiv. Disa përzgjedhje nga e njëjta ndeshje shkojnë gjithmonë te operatori. Bileta e përzier Live + Prematch duhet të plotësojë të dy rregullat.</div><form id="acceptanceForm" class="form-stack"><div class="acceptance-columns">'+card('prematch')+card('live')+'</div>'+
  panel('Për çdo lojtar','Përfshin të gjitha biletat e lojtarit gjatë ditës, sipas orës së Shqipërisë.','<div class="panel-body form-grid"><label>Shuma maksimale e basteve në ditë (€)<input type="number" name="maxDailyStake" min="0.01" step="0.01" value="'+(rules.maxDailyStake??'')+'" placeholder="Pa kufi"></label></div>')+
  panel('Lista e zezë','Biletat e këtyre llogarive, dhe të të gjithë lojtarëve nën to, shkojnë gjithmonë te operatori.','<div class="panel-body"><label>Kërko llogarinë<input id="acceptanceAccountSearch" placeholder="Username ose ID…" autocomplete="off"></label><div id="acceptanceAccountResults" aria-live="polite"></div><div id="acceptanceBlacklist"></div></div>')+
  '<div class="form-actions"><button class="button primary" type="submit">Ruaj</button><span id="acceptanceSaveState" role="status">'+(data.updatedAt?'Ruajtur më '+esc(date(data.updatedAt)):'Pa ndryshime të ruajtura')+'</span></div></form>');
 const unsaved=()=>{$('acceptanceSaveState').textContent='Ndryshime të paruajtura';};
 function drawBlacklist(){const target=$('acceptanceBlacklist');target.innerHTML=blocked.size?table([...blocked.values()],[['LLOGARIA',a=>esc(a.username)+' #'+Number(a.id)],['ROLI',a=>esc(labels[a.role]||a.role)],['',a=>'<button type="button" class="button danger" data-remove-blocked="'+Number(a.id)+'">Hiq</button>']]):'<p class="form-note">Lista e zezë është bosh.</p>';target.querySelectorAll('[data-remove-blocked]').forEach(b=>b.onclick=()=>{blocked.delete(Number(b.dataset.removeBlocked));drawBlacklist();unsaved();});}
 drawBlacklist();let searchVersion=0,searchTimer;
 $('acceptanceAccountSearch').oninput=()=>{clearTimeout(searchTimer);const seq=++searchVersion,q=$('acceptanceAccountSearch').value.trim();$('acceptanceAccountResults').textContent=q?'Duke kërkuar…':'';if(!q)return;searchTimer=setTimeout(async()=>{try{const d=await ctx.get('/api/operator/ticket-acceptance/accounts?q='+encodeURIComponent(q));if(!ctx.valid()||seq!==searchVersion)return;$('acceptanceAccountResults').innerHTML=d.accounts.length?d.accounts.map(a=>'<button type="button" class="button" data-add-blocked="'+Number(a.id)+'" '+(blocked.has(Number(a.id))?'disabled':'')+'>'+esc(a.username)+' · '+esc(labels[a.role]||a.role)+' #'+Number(a.id)+'</button>').join(' '):'<p>Nuk u gjet llogari.</p>';$('acceptanceAccountResults').querySelectorAll('[data-add-blocked]').forEach(b=>b.onclick=()=>{const a=d.accounts.find(a=>Number(a.id)===Number(b.dataset.addBlocked));blocked.set(Number(a.id),a);b.disabled=true;drawBlacklist();unsaved();});}catch(e){if(ctx.valid()&&seq===searchVersion)$('acceptanceAccountResults').textContent=e.message;}},250);};
 $('acceptanceForm').addEventListener('input',unsaved);
 bindForm('acceptanceForm',async form=>{
  const number=name=>{const value=form.get(name);return value===''||value==null?null:Number(value);};
  const next={maxDailyStake:number('maxDailyStake'),blacklist:[...blocked.keys()]};
  for(const kind of ['live','prematch']){next[kind]={enabled:form.has(kind+'.enabled')};for(const [key] of fields)next[kind][key]=number(kind+'.'+key);}
  const saved=await api('/api/operator/ticket-acceptance','PUT',{rules:next,version});version=saved.version;
  $('acceptanceSaveState').textContent='Ruajtur më '+date(saved.updatedAt);notice('Rregullat u ruajtën dhe vlejnë për biletat e reja.');
 });
}

// Sport & Competitions: four statuses and limits per element, network-wide or for one user group.
const competitionStatus={active:'Aktiv',hold:'Hold',blocked:'Bllokuar',closed:'Mbyllur'};
const competitionStatusHelp={active:'Bastet pranohen normalisht.',hold:'Ndeshjet shfaqen; çdo biletë me to shkon në pritje te operatori.',blocked:'Ndeshjet shfaqen, por koeficientët janë të bllokuar.',closed:'Nuk shfaqet fare në platformë.'};
const statusText=r=>({active:'🟢',hold:'🟡',blocked:'🔴',closed:'⚫'}[r.status||'active'])+' '+competitionStatus[r.status||'active'];
// Parameters of one Sport & Competitions element, from the centre's limits sheet.
const ticketTypes=[['all','Të gjitha'],['preSingle','Prematch single'],['preMulti','Prematch multi'],['liveSingle','Live single'],['liveMulti','Live multi']];
const ticketLimits=[['maxWin','Fitimi maksimal (€)','Fitimi potencial mbi këtë vlerë refuzohet.'],['maxBet','Basti maksimal (€)','Basti mbi këtë vlerë refuzohet.'],['minBet','Basti minimal (€)','Basti nën këtë vlerë refuzohet.'],['sameTicket','Përsëritja e së njëjtës biletë','Sa herë mund ta luajë lojtari të njëjtën biletë.'],['sameTicketHold','Përsëritja që shkon në hold','Nga kjo përsëritje e sipër, bileta pret operatorin.'],['holdStake','Bast mbi këtë shkon në hold (€)','Basti mbi këtë vlerë pret pranimin manual.'],['holdWin','Fitim mbi këtë shkon në hold (€)','Fitimi mbi këtë vlerë pret pranimin manual.']];
const elementSettings=[['payoutFactor','Payout (%)','p.sh. 95 = linja rillogaritet në 95% payout',.1,50],['minSelections','Minimum Selections In Ticket','p.sh. 2 = luhet vetëm me 2+ ndeshje',1,1],['maxCombinations','Ndeshje maksimale në biletë','p.sh. 15-20',1,1],['minOdd','Minimum Value (koeficienti min)','p.sh. 1.05; më poshtë bllokohet',.01,1],['maxOdd','Maximum Value (koeficienti max)','p.sh. 50; më lart bllokohet',.01,1],['maxOddGenerated','Koeficienti maksimal i gjeneruar','Koeficienti nuk shfaqet mbi këtë vlerë',.01,1],['oddFactor','Faktori i korrigjimit (%)','p.sh. -3 ul çdo koeficient me 3%',.1,-50],['processingSeconds','Koha e procesimit (sekonda)','Bileta pret kaq sekonda para pranimit automatik',1,0],['daysToOffer','Days To Offer Bets','Ndeshjet prematch ofrohen vetëm kaq ditë përpara',1,0]];
const paramCount=p=>p?ticketTypes.reduce((n,[t])=>n+ticketLimits.filter(([k])=>p.limits?.[t]?.[k]!=null).length,0)+elementSettings.filter(([k])=>p[k]!=null||p.live?.[k]!=null).length+(p.live?.status?1:0):0;
// The status and settings shown for prematch or live (live falls back to the prematch value).
const RANK_UI={active:0,hold:1,blocked:2,closed:3};
const modeStatus=(rule,mode)=>(mode==='live'&&rule?.params?.live?.status)||rule?.status||'active';
const modeValue=(rule,mode,k)=>{const own=mode==='live'?rule?.params?.live?.[k]:rule?.params?.[k];return own!=null?{v:own,own:true}:mode==='live'&&rule?.params?.[k]!=null&&k!=='daysToOffer'?{v:rule.params[k],own:false}:null;};
// Full PUT body for an element, keeping everything that is not being changed.
function ruleBody(rule,{mode='pre',status,settings,limits,maxUserTotal,inheritedStatus='active'}={}){
 const p=JSON.parse(JSON.stringify(rule?.params||{limits:{},live:{}}));p.live=p.live||{};p.limits=p.limits||{};
 let base=rule?.status||inheritedStatus;
 if(status!==undefined){if(mode==='live')p.live.status=status===base?null:status;else base=status;}
 if(settings)for(const [k,v] of Object.entries(settings)){if(mode==='live'){if(k!=='daysToOffer')p.live[k]=v;}else p[k]=v;}
 if(limits)p.limits=limits;
 return {status:base,maxUserTotal:maxUserTotal!==undefined?maxUserTotal:rule?.max_user_total??null,params:p};
}
function competitionParamsDialog(row,kind,{title='',groupId='',mode='pre',inherited=null}={}){
 const inheritedStatus=inherited?.status||'active';
 const r=row.rule,p=r?.params||{limits:{}},live=mode==='live',status=live?(p.live?.status||''):(r?.status||inheritedStatus),total=['sport','group','custom-group','tournament'].includes(kind);
 const scope={sport:'Sporti',group:'Tournament group','custom-group':'Tournament group (Qendra)',tournament:'Turnamenti',event:'Ndeshja',market:'Marketi në të gjitha ndeshjet','event-market':'Marketi në këtë ndeshje','tournament-market':'Marketi në këtë turnament','group-market':'Marketi në këtë tournament group','custom-group-market':'Marketi në këtë tournament group'}[kind]||kind;
 const field=(name,value,step,min,placeholder='—')=>`<input name="${name}" type="number" step="${step}" ${min==null?'':'min="'+min+'"'} value="${value??''}" placeholder="${esc(String(placeholder))}" aria-label="${name}">`;
 const statusOptions=[...(live?[['','Si prematch','Përdor statusin e prematch ('+competitionStatus[r?.status||'active']+').']]:[]),...Object.entries(competitionStatus).map(([k,v])=>[k,v,competitionStatusHelp[k]])];
 const settings=elementSettings.filter(([k])=>!(live&&k==='daysToOffer'));
 showDialog(row.name+(live?' · Live':' · Prematch'),`<form id="paramsForm" class="params-form">
  ${!r&&inherited?`<p class="sb-inherited-alert">Pa status të vetin, ${esc(row.name)} merr <strong>${esc(competitionStatus[inherited.status])}</strong> nga ${esc(inherited.name)}. Statusi që ruan këtu ka përparësi mbi të.</p>`:''}
  <p class="form-note">${esc(scope)}${title?' · '+esc(title):''}${groupId?' · vetëm për modelin e zgjedhur':' · gjithë rrjeti'}. Bosh = pa limit në këtë nivel; limitet e niveleve të tjera zbatohen gjithmonë dhe vlen më i rrepti.${live?' Fushat bosh në Live marrin vlerën e Prematch.':''}</p>
  <fieldset class="status-choice params-status"><legend>State · ${live?'Live':'Prematch'}</legend>${statusOptions.map(([k,v,help])=>`<label><input type="radio" name="status" value="${k}" ${status===k?'checked':''}><span><strong>${v}</strong><span class="subline">${esc(help)}</span></span></label>`).join('')}</fieldset>
  <section><h3>Parametrat · ${live?'Live':'Prematch'}</h3><div class="params-grid">${settings.map(([k,label,help,step,min])=>`<label>${label}${field(k,live?p.live?.[k]:p[k],step,min,live&&p[k]!=null&&k!=='daysToOffer'?p[k]+' (prematch)':'—')}<span class="subline">${help}</span></label>`).join('')}${total?`<label>Totali për përdorues (€)${field('maxUserTotal',r?.max_user_total,.01,0)}<span class="subline">Shuma totale që një lojtar mund të luajë këtu</span></label>`:''}</div></section>
  <section><h3>Limitet sipas llojit të biletës</h3><p class="form-note">"Të gjitha" vlen për çdo lloj bilete që nuk ka vlerën e vet. Single = 1 ndeshje; multi = 2+ ndeshje; live = bileta ka të paktën një ndeshje live.</p>
  <div class="params-table-wrap"><table class="params-table"><thead><tr><th>Parametri</th>${ticketTypes.map(([,l])=>`<th>${l}</th>`).join('')}</tr></thead><tbody>${ticketLimits.map(([k,label,help])=>`<tr><th scope="row">${label}<span class="subline">${help}</span></th>${ticketTypes.map(([t])=>`<td>${field('limit.'+t+'.'+k,p.limits?.[t]?.[k],k.startsWith('same')?1:.01,k.startsWith('same')?1:0)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></section>
  <div class="params-actions">${r?'<button type="button" class="button" id="paramsReset">Hiq të gjitha rregullat</button>':''}<button type="button" class="button" id="paramsSaveModel">Ruaj si model</button><button class="button primary">Ruaj</button></div></form>`,'SPORT & COMPETITIONS');
 $('dialog').classList.add('params-dialog');
 const formBody=f=>{
  const n=k=>{const v=f.get(k);return v==null||v===''?null:Number(v);};
  const limits=Object.fromEntries(ticketTypes.map(([t])=>[t,Object.fromEntries(ticketLimits.map(([k])=>[k,n('limit.'+t+'.'+k)]))]));
  const chosen=f.get('status');
  return ruleBody(r,{mode,inheritedStatus,status:live&&!chosen?(r?.status||inheritedStatus):chosen,settings:Object.fromEntries(settings.map(([k])=>[k,n(k)])),limits,maxUserTotal:total?n('maxUserTotal'):undefined});
 };
 $('paramsSaveModel').onclick=()=>{try{const body=formBody(new FormData($('paramsForm')));saveModelDialog({...body,fromKind:kind,fromId:row.id},{groupId,summary:'Vlerat e formës dhe konfigurimi i çdo marketi të '+row.name+' ruhen si model. '+row.name+' nuk ndryshon derisa ta aplikosh modelin.'});}catch(e){$('dialogMessage').textContent=e.message;$('dialogMessage').hidden=false;}};
 bindForm('paramsForm',async f=>{
  const body=formBody(f);
  await api('/api/center/competitions/'+kind+'/'+encodeURIComponent(row.id),'PUT',{groupId:groupId||undefined,...body});$('dialog').close();notice('Parametrat u ruajtën.');await renderRoute();
 });
 if(r)$('paramsReset').onclick=()=>resetCompetitionRule(row,kind,groupId);
}
async function resetCompetitionRule(row,kind,groupId){
 if(!confirm('Të hiqen statusi dhe të gjitha parametrat e '+row.name+'?'))return;
 try{await api('/api/center/competitions/'+kind+'/'+encodeURIComponent(row.id)+(groupId?'?groupId='+encodeURIComponent(groupId):''),'DELETE');if($('dialog').open)$('dialog').close();notice('Rregullat u hoqën.');await renderRoute();}catch(e){notice(e.message,true);}
}
function copyModelDialog(models,groupId){
 const name=id=>models.find(m=>m.id===id)?.name||'Gjithë rrjeti';
 showDialog('Copy Model',`<form id="copyModelForm" class="form-stack"><p class="form-note">Rregullat e modelit "${esc(name(groupId))}" do të zëvendësohen me ato të modelit burim.</p><label>Kopjo nga<select name="from">${[{id:'',name:'Gjithë rrjeti'},...models].filter(m=>m.id!==groupId).map(m=>`<option value="${esc(m.id)}">${esc(m.name)}</option>`).join('')}</select></label><button class="button primary">Kopjo te ${esc(name(groupId))}</button></form>`,'SPORT & COMPETITIONS');
 bindForm('copyModelForm',async f=>{const out=await api('/api/center/competitions/copy','POST',{from:f.get('from'),to:groupId});$('dialog').close();notice(out.copied+' rregulla u kopjuan.');await renderRoute();});
}
// Saved models: a status and parameters that apply with one click to events, tournaments and groups.
// source: {fromKind,fromId} to save an element's stored parameters, or a full rule body.
function saveModelDialog(source,{groupId='',summary=''}={}){
 showDialog('Ruaj si model',`<form id="saveModelForm" class="form-stack"><label>Emri i modelit<input name="name" maxlength="80" required placeholder="p.sh. Liga e lartë"></label>${summary?`<p class="form-note">${esc(summary)}</p>`:''}<p class="form-note">Pas ruajtjes, modeli shfaqet te "Zgjidh modelin…" dhe aplikohet me një klik te eventet, turnamentet dhe grupet e tjera.</p><button class="button primary">Ruaj modelin</button></form>`,'SPORT & COMPETITIONS');
 $('saveModelForm').elements.name.focus();
 bindForm('saveModelForm',async f=>{const out=await api('/api/center/competition-templates','POST',{name:String(f.get('name')).trim(),...source,groupId:groupId||undefined});$('dialog').close();notice('Modeli "'+out.template.name+'" u ruajt. Tani mund ta aplikosh me një klik.');await renderRoute();});
}
async function applyModel(templateId,targets,groupId){
 const out=await api('/api/center/competition-templates/'+encodeURIComponent(templateId)+'/apply','POST',{targets,groupId:groupId||undefined});
 notice('Modeli u aplikua te '+out.applied+' element'+(out.applied===1?'':'e')+(out.marketRules?' me '+out.marketRules+' rregulla market-esh':'')+(out.failed.length?' · '+out.failed.length+' dështuan: '+out.failed[0].error:'')+'.',!!out.failed.length);
 return out;
}
function modelSummary(t){
 const p=t.params||{},bits=[competitionStatus[t.status]||t.status];
 if(p.live?.status)bits.push('Live: '+competitionStatus[p.live.status]);
 const all=p.limits?.all||{};if(all.maxBet!=null)bits.push('Bast max '+money(all.maxBet));if(all.maxWin!=null)bits.push('Fitim max '+money(all.maxWin));
 if(p.payoutFactor!=null)bits.push('Payout '+p.payoutFactor+'%');if(p.minOdd!=null)bits.push('Koef. min '+p.minOdd);if(p.maxOdd!=null)bits.push('Koef. max '+p.maxOdd);
 const n=paramCount(p),m=t.markets?.length||0;return bits.join(' · ')+(n?' · '+n+' parametra':'')+(m?' · '+m+' market-e':'');
}
// The Modelet popup: pick a model, then apply it to a player, an agent, a user group, a tournament
// group, a tournament or an event. Players and agents get it for every bet; elements get it as their rules.
async function manageModelsDialog(templates,ctx){
 if(!templates.length){showDialog('Modelet','<p class="form-note">Nuk ka ende modele. Hap parametrat e një eventi, turnamenti ose grupi dhe kliko "Ruaj si model".</p>','SPORT & COMPETITIONS');return;}
 const {assignments}=await api('/api/center/competition-templates/assignments');
 const targets={account:'Përdorues',agent:'Agjent','user-group':'Grup përdoruesish',group:'Tournament group',tournament:'Turnament',event:'Event'};
 const option=(value,label,selected)=>`<option value="${esc(value)}" ${selected?'selected':''}>${esc(label)}</option>`;
 const elementOptions={
  'user-group':ctx.userGroups.map(g=>option(g.id,g.name)),
  group:[...ctx.customGroups.map(g=>option('custom-group|'+g.id,g.name+' (Qendra)')),...ctx.countryGroups.map(g=>option('group|'+g.id,g.name))],
  tournament:ctx.tournaments.map(t=>option(t.id,(t.countryName?t.countryName+' / ':'')+t.name,t.id===ctx.tournament?.id)),
  event:ctx.events.map(e=>option(e.id,e.name,e.id===ctx.event?.id))
 };
 showDialog('Modelet',`<form id="modelsForm" class="form-stack sb-models-form">
  <label>Modeli<select name="model">${templates.map(t=>option(t.id,t.name+(t.uses?' · '+t.uses+' elemente':''))).join('')}</select></label>
  <p class="form-note" id="modelSummary"></p>
  <div class="sb-models-actions"><button type="button" class="button" id="modelRename">Riemërto</button><button type="button" class="button" id="modelDelete">Fshi modelin</button></div>
  <fieldset class="sb-apply-box"><legend>Apliko te</legend>
   <label>Lloji<select name="type">${Object.entries(targets).map(([k,v])=>option(k,v)).join('')}</select></label>
   <div id="modelTargetField"></div>
   <p class="form-note" id="modelTargetHelp"></p>
   <button class="button primary">Apliko modelin</button>
  </fieldset>
  <section><h3>Përdoruesit dhe grupet me model</h3><div id="modelAssignments"></div></section>
 </form>`,'SPORT & COMPETITIONS');
 const form=$('modelsForm'),current=()=>templates.find(t=>t.id===form.elements.model.value);
 const showSummary=()=>{$('modelSummary').textContent=modelSummary(current());};
 const help={account:'Modeli vlen për çdo bast të këtij lojtari, në çdo sport, ligë dhe ndeshje.',agent:'Modeli vlen për çdo lojtar nën këtë agjent.','user-group':'Modeli vlen për çdo lojtar të grupit (edhe për lojtarët nën agjentët dhe menaxherët anëtarë).',group:'Statusi, parametrat dhe market-et e modelit zëvendësojnë ato të tournament group-it.',tournament:'Statusi, parametrat dhe market-et e modelit zëvendësojnë ato të turnamentit.',event:'Statusi, parametrat dhe market-et e modelit zëvendësojnë ato të eventit.'};
 let picked=null;
 function targetField(){
  const type=form.elements.type.value;picked=null;$('modelTargetHelp').textContent=help[type];
  if(type==='account'||type==='agent'){
   $('modelTargetField').innerHTML=`<label>${type==='agent'?'Kërko agjentin':'Kërko përdoruesin'}<input id="modelAccountSearch" placeholder="Emri ose ID" autocomplete="off"></label><div id="modelAccountResults" class="sb-account-results"></div>`;
   let timer;$('modelAccountSearch').oninput=()=>{clearTimeout(timer);timer=setTimeout(async()=>{const q=$('modelAccountSearch').value.trim();if(!q){$('modelAccountResults').innerHTML='';return;}try{const {accounts}=await api('/api/center/user-groups/candidates?q='+encodeURIComponent(q));const list=accounts.filter(a=>a.role===(type==='agent'?'agent':'user'));$('modelAccountResults').innerHTML=list.map(a=>`<label><input type="radio" name="account" value="${esc(a.id)}"> ${esc(a.username)} <span class="subline">#${esc(a.id)}</span></label>`).join('')||'<p class="form-note">Asnjë rezultat.</p>';$('modelAccountResults').querySelectorAll('input').forEach(i=>i.onchange=()=>{picked=i.value;});}catch(e){$('modelAccountResults').innerHTML='<p class="form-note">'+esc(e.message)+'</p>';}},250);};
   $('modelAccountSearch').focus();return;
  }
  const options=elementOptions[type]||[];
  $('modelTargetField').innerHTML=options.length?`<label>${esc(targets[type])}<select name="target">${options.join('')}</select></label>`:`<p class="form-note">${type==='event'?'Zgjidh fillimisht një turnament te Full View që të shfaqen eventet e tij.':'Nuk ka elemente për të zgjedhur.'}</p>`;
 }
 function renderAssignments(list){
  $('modelAssignments').innerHTML=list.length?list.map(a=>`<div class="sb-model-row"><div><strong>${esc(a.target.name)}</strong><span class="subline">${esc({user:'Përdorues',agent:'Agjent',manager:'Menaxher',group:'Grup përdoruesish'}[a.target.role]||a.type)} · modeli ${esc(a.templateName)}</span></div><button type="button" class="button" data-unassign="${esc(a.type+'|'+a.targetId)}">Hiq</button></div>`).join(''):'<p class="form-note">Asnjë përdorues, agjent ose grup nuk ka ende model.</p>';
  document.querySelectorAll('[data-unassign]').forEach(b=>b.onclick=async()=>{const [type,id]=b.dataset.unassign.split('|');try{await api('/api/center/competition-templates/assignments/'+encodeURIComponent(type)+'/'+encodeURIComponent(id),'DELETE');renderAssignments((await api('/api/center/competition-templates/assignments')).assignments);notice('Modeli u hoq.');}catch(e){notice(e.message,true);}});
 }
 form.elements.model.onchange=showSummary;form.elements.type.onchange=targetField;showSummary();targetField();renderAssignments(assignments);
 $('modelRename').onclick=async()=>{const t=current(),name=prompt('Emri i ri:',t.name);if(!name?.trim()||name.trim()===t.name)return;try{await api('/api/center/competition-templates/'+encodeURIComponent(t.id),'PUT',{name:name.trim()});$('dialog').close();notice('Modeli u riemërtua.');await renderRoute();}catch(e){notice(e.message,true);}};
 $('modelDelete').onclick=async()=>{const t=current();if(!confirm('Të fshihet modeli "'+t.name+'"? Elementet ku është aplikuar i mbajnë parametrat; përdoruesit dhe grupet nuk e kanë më.'))return;try{await api('/api/center/competition-templates/'+encodeURIComponent(t.id),'DELETE');$('dialog').close();notice('Modeli u fshi.');await renderRoute();}catch(e){notice(e.message,true);}};
 bindForm('modelsForm',async f=>{
  const model=f.get('model'),type=f.get('type');
  if(type==='account'||type==='agent'){
   if(!picked)throw Error(type==='agent'?'Zgjidh agjentin.':'Zgjidh përdoruesin.');
   await api('/api/center/competition-templates/'+encodeURIComponent(model)+'/assign','POST',{type:'account',targetId:picked});
   notice('Modeli "'+current().name+'" u caktua.');renderAssignments((await api('/api/center/competition-templates/assignments')).assignments);return;
  }
  if(type==='user-group'){
   const id=f.get('target');if(!id)throw Error('Zgjidh grupin e përdoruesve.');
   await api('/api/center/competition-templates/'+encodeURIComponent(model)+'/assign','POST',{type:'user-group',targetId:id});
   notice('Modeli "'+current().name+'" u caktua te grupi.');renderAssignments((await api('/api/center/competition-templates/assignments')).assignments);return;
  }
  const value=f.get('target');if(!value)throw Error('Zgjidh elementin.');
  const [kind,id]=type==='group'?value.split('|'):[type,value];
  await applyModel(model,[{kind,id}],ctx.groupId);$('dialog').close();await renderRoute();
 });
}
// Apply one model to many elements at once.
function applyManyDialog(templates,lists,groupId,preselected=''){
 const section=(title,kind,items)=>items.length?`<fieldset class="sb-apply-list"><legend>${title} <button type="button" class="link-button" data-select-all="${kind}">Zgjidh të gjitha</button></legend>${items.map(i=>`<label><input type="checkbox" name="target" value="${esc(kind+'|'+i.id)}" data-kind="${kind}"> ${esc(i.label)}${i.model?`<span class="subline">modeli: ${esc(i.model)}</span>`:''}</label>`).join('')}</fieldset>`:'';
 showDialog('Apliko model',`<form id="applyModelForm" class="form-stack"><label>Modeli<select name="model" required>${templates.map(t=>`<option value="${esc(t.id)}" ${t.id===preselected?'selected':''}>${esc(t.name)}</option>`).join('')}</select></label><p class="form-note" id="applyModelSummary"></p>${lists.map(l=>section(l.title,l.kind,l.items)).join('')||'<p class="form-note">Nuk ka elemente në këtë përzgjedhje.</p>'}<p class="form-note">Statusi dhe parametrat e elementeve të zgjedhura zëvendësohen me ato të modelit.</p><button class="button primary">Apliko te të zgjedhurat</button></form>`,'SPORT & COMPETITIONS');
 const form=$('applyModelForm'),summary=()=>{$('applyModelSummary').textContent=modelSummary(templates.find(t=>t.id===form.elements.model.value)||{});};summary();form.elements.model.onchange=summary;
 document.querySelectorAll('[data-select-all]').forEach(b=>b.onclick=()=>{const boxes=[...form.querySelectorAll('input[data-kind="'+b.dataset.selectAll+'"]')],on=boxes.some(x=>!x.checked);boxes.forEach(x=>x.checked=on);});
 bindForm('applyModelForm',async f=>{const targets=f.getAll('target').map(v=>{const i=v.indexOf('|');return {kind:v.slice(0,i),id:v.slice(i+1)};});if(!targets.length)throw Error('Zgjidh të paktën një element.');await applyModel(f.get('model'),targets,groupId);$('dialog').close();await renderRoute();});
}
async function competitionFullView(ctx,query){
 const groupId=query.get('groupId')||'',mode=query.get('mode')==='live'?'live':'pre',warnings=[],signal=routeAbort.signal;
 const read=(url,timeout=12000)=>api(url,'GET',undefined,undefined,AbortSignal.any([signal,AbortSignal.timeout(timeout)]));
 const path=extra=>'/api/center/competitions?'+new URLSearchParams({groupId,...extra});
 // Live tab: only the groups, tournaments and matches being played now.
 const liveOnly=mode==='live';
 let liveSet=liveOnly?await read(path({kind:'live',sport:query.get('sport')||'1'})).catch(()=>({events:[],tournaments:[],groupIds:[],customGroupIds:[],failed:true})):null;if(!ctx.valid())return;
 const snapshot=await read(path({kind:'workspace',sport:query.get('sport')||(query.get('kind')==='group'?query.get('parent'):'')||'1',tournament:query.get('tournament')||'',event:query.get('event')||''}));if(!ctx.valid())return;
 let sports={items:snapshot.sports};
 if(!sports.items.length){try{sports=await read(path({kind:'sport'}));}catch(e){if(!ctx.valid())return;warnings.push('Sportet nuk u rifreskuan. Provo përsëri.');}}
 const users=await read('/api/center/user-groups');if(!ctx.valid())return;
 const {templates}=await read('/api/center/competition-templates');if(!ctx.valid())return;
 const modelName=r=>templates.find(t=>t.id===r?.template_id)?.name||'';
 const sport=query.get('sport')||(query.get('kind')==='group'?query.get('parent'):'')||sports.items.find(s=>String(s.id)==='1')?.id||sports.items[0]?.id||'';
 let groups={items:snapshot.groups};
 if(sport&&!snapshot.sports.length){try{groups=await read(path({kind:'group',parent:sport}));}catch(e){if(!ctx.valid())return;warnings.push('Grupet nuk u rifreskuan.');}}
 const customGroups=groups.items.filter(g=>g.custom),countryGroups=groups.items.filter(g=>!g.custom);
 const allTournaments=snapshot.tournaments;
 const selected=groups.items.find(g=>String(g.id)===query.get('selection'))||null;
 const scopeKind=selected&&!selected.custom?'group':'custom-group';
 const sportRow=sports.items.find(s=>String(s.id)===String(sport));
 const tournaments=selected?await read(path({kind:'tournament',parent:selected.id})):{items:allTournaments};if(!ctx.valid())return;
 const liveTournamentIds=()=>new Set(liveSet.tournaments.map(t=>String(t.id)));
 if(liveOnly)tournaments.items=selected?tournaments.items.filter(t=>liveTournamentIds().has(String(t.id))):liveSet.tournaments;
 const visibleGroups=list=>liveOnly?list.filter(g=>g.custom?liveSet.customGroupIds.includes(g.id):liveSet.groupIds.includes(String(g.id))):list;
 const tournament=tournaments.items.find(t=>t.id===query.get('tournament'))||null;
 const url=extra=>'#/sport-competitions?'+new URLSearchParams({view:'full',sport,groupId,...(mode==='live'?{mode}:{}),...(selected?{selection:selected.id}:{}),...(tournament?{tournament:tournament.id}:{}),...(query.get('event')?{event:query.get('event')}:{}),...extra});
 const dot=r=>r?.rule?`<i class="state-dot ${esc(modeStatus(r.rule,mode))}" title="${esc(competitionStatus[modeStatus(r.rule,mode)]||'')}${paramCount(r.rule.params)?' · '+paramCount(r.rule.params)+' parametra':''}"></i>`:'';
 let sortDir=1;
 const byName=(a,b)=>sortDir*a.localeCompare(b);
 const groupLink=g=>`<a class="reference-group ${String(g.id)===String(selected?.id)?'selected':''}" href="${esc(url({selection:g.id,tournament:'',event:''}))}" data-group-name="${esc(g.name.toLowerCase())}"><span>${dot(g)}${esc(g.name)}</span>${g.custom?'<small>'+g.memberCount+'</small>':''}</a>`;
 const tournamentLink=t=>{const label=(t.countryName?t.countryName+' / ':'')+t.name;return `<a class="reference-group ${t.id===tournament?.id?'selected':''}" href="${esc(url({tournament:t.id,event:''}))}" data-group-name="${esc(label.toLowerCase())}"><span>${dot(t)}${esc(label)}</span>${t.live?`<small class="sb-live-count">${t.live} live</small>`:''}</a>`;};
 function groupTree(){const custom=visibleGroups(customGroups),countries=visibleGroups(countryGroups);return ([...custom].sort((a,b)=>byName(a.name,b.name)).map(groupLink).join('')||`<p class="form-note reference-empty">${liveOnly?'Asnjë grup i Qendrës me ndeshje live.':'Nuk ka grupe të krijuara nga Qendra.'}</p>`)+(countries.length?'<div class="reference-subheading">Shtetet / kategoritë</div>'+[...countries].sort((a,b)=>byName(a.name,b.name)).map(groupLink).join(''):'');}
 const tournamentTree=()=>[...tournaments.items].sort((a,b)=>byName((a.countryName||'')+a.name,(b.countryName||'')+b.name)).map(tournamentLink).join('')||`<p class="form-note reference-empty">${liveOnly?(liveSet.failed?'Feed-i live nuk u ngarkua; riprovohet automatikisht.':'Nuk ka turnamente live tani.'):'Nuk ka turnamente.'}</p>`;
 const events={items:liveOnly?liveSet.events.filter(e=>e.league_id===String(tournament?.id)):snapshot.events};
 const event=events.items.find(e=>e.id===query.get('event'));
 const target=event||tournament||selected||sportRow,targetKind=event?'event':tournament?'tournament':selected?scopeKind:'sport';
 const marketKind=event?'event-market':target&&targetKind!=='sport'?targetKind+'-market':'market';
 const markets=event?{items:snapshot.markets}:await read(path({kind:'market',...(target&&targetKind!=='sport'?{scopeKind:targetKind,scopeId:target.id}:{})}));if(!ctx.valid())return;
 const crumbs=[sportRow?.name,selected?.name,tournament?.name,event?.name].filter(Boolean),title=crumbs.join(' / ');
 const model=users.groups.find(g=>g.id===groupId);
 const categories=['All','Main','Goals','First Half','Second Half','Handicap','Combined','Corner','Bookings','Goalscorers','Correct Results','Intervals','Players'];
 const parents=target&&targetKind!=='sport'?(await read('/api/center/competitions/inherited?'+new URLSearchParams({groupId,kind:targetKind,id:target.id})).catch(()=>({parents:[]}))).parents:[];if(!ctx.valid())return;
 // The nearest level above with a status decides until the element has a status of its own.
 const nearest=parents.map(p=>({...p,status:(mode==='live'&&p.liveStatus)||p.status})).find(p=>!p.groupId)||null;
 const inherited=nearest&&RANK_UI[nearest.status]>0?[nearest]:[];
 const targetStatus=target?.rule?modeStatus(target.rule,mode):nearest?.status||'active',days=target?.rule?.params?.daysToOffer;
 const parentLink=p=>p.kind==='sport'?url({selection:'',tournament:'',event:''}):p.kind==='tournament'?url({tournament:p.id,event:''}):url({selection:p.id,tournament:'',event:''});
 ctx.commit(`<div class="competition-workspace competition-reference sb-model">
 <aside class="competition-explorer">
  <div class="competition-explorer-title">Sports / ${esc(crumbs.slice(0,2).join(' / ')||'')}</div>
  <div class="reference-side-controls">
   <label class="sb-inline">Sport<select id="fullSport">${sports.items.map(s=>`<option value="${esc(s.id)}" ${String(s.id)===String(sport)?'selected':''}>${esc(s.name)}</option>`).join('')}</select></label>
   <label class="sb-inline">Zbato për<select id="competitionScope"><option value="">Gjithë rrjeti</option>${users.groups.map(g=>`<option value="${esc(g.id)}" ${g.id===groupId?'selected':''}>${esc(g.name)}</option>`).join('')}</select></label>
   <div class="sb-search"><input id="fullTreeSearch" placeholder="Search" aria-label="Kërko"><button class="icon-button" id="fullSort" title="Rendit A-Z / Z-A" aria-label="Rendit sipas emrit">A<sub>Z</sub>↑</button></div>
   <div class="reference-side-heading"><strong>Tournament Groups</strong><button class="icon-button" id="createTournamentGroup" title="Krijo Tournament Group" aria-label="Krijo Tournament Group">+</button></div><button class="button sb-ungrouped" id="ungroupedTournaments" type="button">Turnamentet pa grup <b id="ungroupedCount"></b></button>
  </div>
  <nav id="fullTree" aria-label="Tournament Groups">${groupTree()}</nav>
  <div class="reference-side-heading reference-tournaments-heading"><strong>Tournaments${liveOnly?' live':''}</strong><span>${tournaments.items.length}</span></div>
  <nav id="fullTournaments" aria-label="Tournaments">${tournamentTree()}</nav>
 </aside>
 <section class="competition-detail">
  <header class="reference-model sb-model-head"><strong><span class="sb-model-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.8c2 .7 3.2 2.5 3.6 5.2"/></svg></span>${esc(model?.name||'Gjithë rrjeti')}</strong><div><a class="button" href="#/sport-competitions">Compact View</a> <button class="button" id="manageModels">Modelet (${templates.length})</button> <button class="button" id="copyModel" title="Kopjo të gjitha rregullat nga rrjeti ose një grup tjetër përdoruesish">Copy Model</button></div></header>
  <section class="reference-board">
   <nav class="tabs sb-mode-tabs" aria-label="Prematch / Live"><a href="${esc(url({mode:''}))}" class="tab ${mode==='pre'?'active':''}">Prematch</a><a href="${esc(url({mode:'live'}))}" class="tab ${mode==='live'?'active':''}">Live</a></nav>
   <div class="sb-target-row">
    <div class="sb-target-path"><small>${esc({sport:'sport',group:'tournament group','custom-group':'tournament group',tournament:'tournament',event:'event'}[targetKind]||'')}</small><strong>${esc(title||'Marketet')}</strong></div>
    <label class="sb-field">Turnament<select id="fullTournament"><option value="">—</option>${tournaments.items.map(t=>`<option value="${esc(t.id)}" ${t.id===tournament?.id?'selected':''}>${esc(t.name)}</option>`).join('')}</select></label>
    <label class="sb-field">Ndeshje<select id="fullEvent" ${tournament?'':'disabled'}><option value="">—</option>${events.items.map(e=>`<option value="${esc(e.id)}" ${e.id===event?.id?'selected':''}>${esc(e.name)}${e.minute?' · '+esc(e.minute)+(e.result?' · '+esc(e.result):''):''}</option>`).join('')}</select></label>
    ${target?`<label class="sb-field">state<select id="targetState">${Object.entries(competitionStatus).map(([k,v])=>`<option value="${k}" ${targetStatus===k?'selected':''}>${v}</option>`).join('')}</select></label>${mode==='pre'?`<label class="sb-field">days2bet<input id="targetDays" type="number" min="0" max="365" step="1" value="${days??''}" placeholder="—"></label>`:''}<button class="icon-button sb-ok" id="targetSave" title="Ruaj state${mode==='pre'?' dhe days2bet':''}" aria-label="Ruaj">✓</button><button class="icon-button sb-cancel" id="targetReset" title="Hiq rregullat e ${esc(target.name)}" aria-label="Hiq rregullat" ${target.rule?'':'disabled'}>✕</button>`:''}
   </div>
   ${inherited.length?`<div class="sb-inherited-alert ${target.rule?'sb-overridden':''}" role="${target.rule?'note':'alert'}">${inherited.map(p=>{const from=`${esc({sport:'sporti','custom-group':'tournament group i Qendrës',group:'tournament group',tournament:'turnamenti'}[p.kind]||p.kind)} <a href="${esc(parentLink(p))}">${esc(p.name)}</a>`;return target.rule?`<span>${from} është <strong>${esc(competitionStatus[p.status])}</strong>, por ${esc(target.name)} ka statusin e vet (<strong>${esc(competitionStatus[targetStatus])}</strong>), që ka përparësi.</span>`:`<span><strong>${esc(competitionStatus[p.status])}</strong> nga ${from}. ${esc(target.name)} nuk ka status të vetin; vendos këtu statusin (p.sh. Aktiv) që ta ndryshosh vetëm këtë.</span>`;}).join('')}</div>`:''}
   ${target?`<div class="sb-model-bar"><span class="sb-model-label">Modeli${modelName(target.rule)?`: <strong>${esc(modelName(target.rule))}</strong>`:target.rule?': <em>i personalizuar</em>':''}</span>${templates.length?`<select id="targetModel" aria-label="Zgjidh modelin"><option value="">Zgjidh modelin…</option>${templates.map(t=>`<option value="${esc(t.id)}" ${t.id===target.rule?.template_id?'selected':''}>${esc(t.name)}</option>`).join('')}</select><button class="button primary" id="targetApply">Apliko te ${esc(target.name)}</button><button class="button" id="applyMany">Apliko te shumë…</button>`:'<span class="form-note">Nuk ka ende modele.</span>'}<button class="button" id="targetSaveModel">Ruaj si model</button></div>`:''}
   <div class="reference-load-status" role="status"><span id="fullLoadStatus">Duke përditësuar listat në sfond…</span><button class="button" id="fullRetry">Rifresko</button><select id="fullStatus" aria-label="Filtro sipas state"><option value="">State: All</option>${Object.entries(competitionStatus).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></div>
   <div class="competition-market-tabs">${categories.map((c,i)=>`<button class="button ${i?'':'primary'}" data-market-category="${c}" aria-pressed="${!i}">${c}</button>`).join('')}</div>
   <div class="sb-table-wrap"><table class="sb-table"><thead><tr><th class="sb-id">id</th><th class="sb-search-head"><input id="competitionSearch" placeholder="🔍 Search Market" aria-label="Search Market"></th><th>State</th><th>Payout</th><th>Minimum Selections In Ticket</th><th>Minimum Value:</th><th>Maximum Value:</th><th></th><th></th></tr></thead><tbody id="competitionRows"></tbody></table></div>
   <div id="fullPagination" class="competition-pagination"></div>
  </section>
 </section></div>`);
 $('fullRetry').onclick=()=>{void updateDirectory();void updateMarkets();};
 $('fullSport').onchange=()=>location.hash=url({sport:$('fullSport').value,selection:'',tournament:'',event:''});
 $('competitionScope').onchange=()=>location.hash=url({groupId:$('competitionScope').value});
 $('fullTournament').onchange=()=>location.hash=url({tournament:$('fullTournament').value,event:''});
 $('fullEvent').onchange=()=>location.hash=url({tournament:tournament.id,event:$('fullEvent').value});
 $('fullTreeSearch').oninput=()=>document.querySelectorAll('[data-group-name]').forEach(a=>a.hidden=!a.dataset.groupName.includes($('fullTreeSearch').value.toLowerCase()));
 $('fullSort').onclick=()=>{sortDir=-sortDir;$('fullSort').innerHTML=sortDir>0?'A<sub>Z</sub>↑':'Z<sub>A</sub>↓';$('fullTree').innerHTML=groupTree();$('fullTournaments').innerHTML=tournamentTree();$('fullTreeSearch').oninput();};
 $('createTournamentGroup').onclick=()=>createTournamentGroup(sport,groups.items.filter(g=>!g.custom));
 bindUngroupedButton(sport);
 $('copyModel').onclick=()=>copyModelDialog(users.groups,groupId);
 $('manageModels').onclick=()=>manageModelsDialog(templates,{userGroups:users.groups,customGroups,countryGroups,tournaments:tournaments.items,events:events.items,tournament,event,groupId}).catch(e=>notice(e.message,true));
 if(target){
  // Without stored parameters there is nothing to save yet: open the parameters, where the form can be saved as a model.
  $('targetSaveModel').onclick=()=>{
   const configured=marketKind===({event:'event-market',tournament:'tournament-market',group:'group-market','custom-group':'custom-group-market'}[targetKind])?markets.items.filter(m=>m.rule).length:0;
   if(!target.rule&&!configured){openParams(target,targetKind);notice('Vendos parametrat e '+target.name+' dhe kliko "Ruaj si model" poshtë në dritare.');return;}
   saveModelDialog({fromKind:targetKind,fromId:target.id},{groupId,summary:'Ruhen: '+(target.rule?modelSummary({status:target.rule.status,params:target.rule.params}):'pa parametra të elementit')+(configured?' · '+configured+' market-e të konfiguruar':'')+'.'});
  };
  if(templates.length){
   $('targetApply').onclick=async()=>{const id=$('targetModel').value;if(!id){notice('Zgjidh një model.',true);return;}const b=$('targetApply');b.disabled=true;try{await applyModel(id,[{kind:targetKind,id:target.id}],groupId);await renderRoute();}catch(e){b.disabled=false;notice(e.message,true);}};
   $('applyMany').onclick=()=>applyManyDialog(templates,[
    {title:'Ndeshjet'+(tournament?' e '+tournament.name:''),kind:'event',items:events.items.map(e=>({id:e.id,label:e.name,model:modelName(e.rule)}))},
    {title:'Turnamentet',kind:'tournament',items:tournaments.items.map(t=>({id:t.id,label:(t.countryName?t.countryName+' / ':'')+t.name,model:modelName(t.rule)}))},
    ...[['custom-group',customGroups],['group',countryGroups]].map(([kind,list])=>({title:kind==='group'?'Shtetet / kategoritë':'Tournament groups të Qendrës',kind,items:list.map(g=>({id:g.id,label:g.name,model:modelName(g.rule)}))}))
   ].filter(l=>l.items.length),groupId,$('targetModel').value);
  }
 }
 const openParams=(row,kind)=>competitionParamsDialog(row,kind,{title,groupId,mode,inherited:row===target?nearest:null});
 if(target){
  $('targetSave').onclick=async()=>{const b=$('targetSave');b.disabled=true;try{const days=mode==='pre'?($('targetDays').value===''?null:Number($('targetDays').value)):undefined;await api('/api/center/competitions/'+targetKind+'/'+encodeURIComponent(target.id),'PUT',{groupId:groupId||undefined,...ruleBody(target.rule,{mode,inheritedStatus:nearest?.status||'active',status:$('targetState').value,settings:days===undefined?undefined:{daysToOffer:days}})});notice('U ruajt.');await renderRoute();}catch(e){b.disabled=false;notice(e.message,true);}};
  $('targetReset').onclick=()=>resetCompetitionRule(target,targetKind,groupId);
 }
 let category='All',page=0;
 const patterns={Main:/1x2|result|rezultat|double chance|draw no bet|both teams/i,Goals:/goal|gola|over|under/i,'First Half':/first half|1st half/i,'Second Half':/second half|2nd half/i,Handicap:/handicap/i,Combined:/combined|combination/i,Corner:/corner/i,Bookings:/book|card/i,Goalscorers:/scorer/i,'Correct Results':/correct|exact score/i,Intervals:/interval/i,Players:/player|scorer/i};
 const cell=(rule,k,fmt=v=>v)=>{const m=modeValue(rule,mode,k);return m?`<span class="${m.own?'':'sb-inherited'}" ${m.own?'':'title="Nga Prematch"'}>${esc(String(fmt(m.v)))}</span>`:'';};
 const actions=(id,has)=>`<td class="sb-act"><button class="reference-edit" data-competition-edit="${esc(id)}" title="Parametrat" aria-label="Parametrat">✎</button></td><td class="sb-act"><details class="sb-more"><summary aria-label="Më shumë">⋯</summary><div><button type="button" data-competition-edit="${esc(id)}">Parametrat</button>${has?`<button type="button" data-reset="${esc(id)}">Hiq rregullat</button>`:''}</div></details></td>`;
 const row=(id,name,rule,global,attrs='')=>`<tr ${attrs}><td class="sb-id">${esc(id)}</td><td>${esc(name)}</td><td>${rule||global?`${competitionStatus[modeStatus(rule||global,mode)]}${!rule&&global?'<span class="subline">nga marketi global</span>':''}`:'<span class="sb-inherited" title="E hapur derisa Qendra ta konfigurojë">Aktiv</span>'}</td><td>${cell(rule,'payoutFactor',v=>v+'%')}</td><td>${cell(rule,'minSelections')}</td><td>${cell(rule,'minOdd')}</td><td>${cell(rule,'maxOdd')}</td>`;
 function render(){
  const q=$('competitionSearch').value.toLowerCase(),state=$('fullStatus').value;
  // Ordered by the provider's market id, 1 upwards; markets without an id come last, by name.
  const order=r=>{const n=Number(r.marketId);return r.marketId!=null&&r.marketId!==''&&Number.isFinite(n)?n:Infinity;};
  const rows=markets.items.filter(r=>r.name.toLowerCase().includes(q)&&(!state||modeStatus(r.rule||r.globalRule,mode)===state)&&(category==='All'||patterns[category].test(r.name))).sort((a,b)=>order(a)-order(b)||a.name.localeCompare(b.name));
  const pages=Math.max(1,Math.ceil(rows.length/14));page=Math.min(page,pages-1);
  const head=target&&!q&&category==='All'&&!state?row('-1','default'+(target?' · '+target.name:''),target.rule,null,'class="sb-default"')+actions('__target',!!target.rule)+'</tr>':'';
  $('competitionRows').innerHTML=(page===0?head:'')+rows.slice(page*14,page*14+14).map(r=>row(r.marketId??'—',r.name,r.rule,r.globalRule)+actions(r.id,!!r.rule)+'</tr>').join('')||'<tr><td colspan="9" class="form-note">Nuk ka market-e për këtë përzgjedhje. Zgjidh një turnament ose ndeshje që të ngarkohen market-et.</td></tr>';
  $('fullPagination').innerHTML=`<button class="icon-button" id="fullPrev" aria-label="Faqja para" ${page?'':'disabled'}>‹</button><span>${page+1}/${pages}</span><button class="icon-button" id="fullNext" aria-label="Faqja pas" ${page+1<pages?'':'disabled'}>›</button>`;
  $('fullPrev').onclick=()=>{page--;render();};$('fullNext').onclick=()=>{page++;render();};
  const find=id=>id==='__target'?[target,targetKind]:[markets.items.find(r=>r.id===id),marketKind];
  document.querySelectorAll('[data-competition-edit]').forEach(b=>b.onclick=()=>{b.closest('details')?.removeAttribute('open');const [r,k]=find(b.dataset.competitionEdit);openParams(r,k);});
  document.querySelectorAll('[data-reset]').forEach(b=>b.onclick=()=>{const [r,k]=find(b.dataset.reset);resetCompetitionRule(r,k,groupId);});
 }
 $('competitionSearch').oninput=$('fullStatus').onchange=()=>{page=0;render();};
 document.querySelectorAll('[data-market-category]').forEach(b=>b.onclick=()=>{category=b.dataset.marketCategory;page=0;document.querySelectorAll('[data-market-category]').forEach(t=>{t.classList.toggle('primary',t===b);t.setAttribute('aria-pressed',String(t===b));});render();});render();
 // Render first. Slow countries and match feeds never block the workspace.
 const status=text=>{if(ctx.valid())$('fullLoadStatus').textContent=text;};
 const showDirectory=()=>{if(!ctx.valid()||selected||liveOnly)return;$('fullTournaments').innerHTML=tournamentTree();$('fullTreeSearch').oninput();document.querySelector('.reference-tournaments-heading>span').textContent=tournaments.items.length;};
 const refreshMarkets=async()=>{
  try{
   // Editing must not be interrupted by a refresh.
   if($('dialog').open||document.activeElement?.closest?.('.sb-table thead,.sb-target-row')||document.querySelector('.sb-more[open]'))return;
   const league=tournament||tournaments.items[0];
   if(!league){const updated=await read(path({kind:'market',...(target&&targetKind!=='sport'?{scopeKind:targetKind,scopeId:target.id}:{})}));if(ctx.valid()){markets.items=updated.items;render();}return;}
   const fresh=liveOnly?{items:liveSet.events.filter(e=>e.league_id===String(league.id))}:await read(path({kind:'event',parent:league.id}));if(!ctx.valid())return;
   if(event){const updated=fresh.items.find(e=>e.id===event.id);if(updated)Object.assign(event,updated);}
   if(tournament){events.items=fresh.items;$('fullEvent').innerHTML=eventOptions();}
   const sample=event||fresh.items[0];if(!sample)return;
   const catalog=await read(path({kind:'market',parent:sample.id}),8000);if(!ctx.valid())return;
   const updated=event?catalog:await read(path({kind:'market',...(target&&targetKind!=='sport'?{scopeKind:targetKind,scopeId:target.id}:{})}));if(!ctx.valid())return;
   markets.items=updated.items;render();
  }catch(e){if(ctx.valid())warnings.push('Ndeshjet ose marketet nuk u rifreskuan. Të dhënat e ruajtura mbeten të disponueshme.');}
 };
 const eventOptions=()=>'<option value="">—</option>'+events.items.map(e=>`<option value="${esc(e.id)}" ${e.id===event?.id?'selected':''}>${esc(e.name)}${e.minute?' · '+esc(e.minute)+(e.result?' · '+esc(e.result):''):''}</option>`).join('');
 // Live tab: refresh what is being played; matches that end leave the lists.
 async function refreshLive(){
  const next=await read(path({kind:'live',sport}));if(!ctx.valid())return;liveSet=next;
  if(selected){const current=await read(path({kind:'tournament',parent:selected.id}));if(!ctx.valid())return;tournaments.items=current.items.filter(t=>liveTournamentIds().has(String(t.id)));}
  else tournaments.items=liveSet.tournaments;
  if(tournament){const updated=liveSet.tournaments.find(t=>t.id===tournament.id);if(updated)Object.assign(tournament,updated);events.items=liveSet.events.filter(e=>e.league_id===String(tournament.id));$('fullEvent').innerHTML=eventOptions();}
  $('fullTree').innerHTML=groupTree();$('fullTournaments').innerHTML=tournamentTree();
  document.querySelector('.reference-tournaments-heading>span').textContent=tournaments.items.length;
  $('fullTournament').innerHTML='<option value="">—</option>'+tournaments.items.map(t=>`<option value="${esc(t.id)}" ${t.id===tournament?.id?'selected':''}>${esc(t.name)}</option>`).join('');
  $('fullTreeSearch').oninput();
 }
 const refreshDirectory=async()=>{
  if(!sport)return;
  if(liveOnly)return refreshLive();
  const currentSports=await read(path({kind:'sport'}));if(!ctx.valid())return;
  sports.items=currentSports.items;
  $('fullSport').innerHTML=sports.items.map(s=>`<option value="${esc(s.id)}" ${String(s.id)===String(sport)?'selected':''}>${esc(s.name)}</option>`).join('');
  const fresh=await read(path({kind:'group',parent:sport}));if(!ctx.valid())return;
  groups.items=fresh.items;if(selected){const updated=fresh.items.find(g=>g.id===selected.id);if(updated)Object.assign(selected,updated);}customGroups.splice(0,customGroups.length,...fresh.items.filter(g=>g.custom));
  countryGroups.splice(0,countryGroups.length,...fresh.items.filter(g=>!g.custom));$('fullTree').innerHTML=groupTree();
  const countries=fresh.items.filter(g=>!g.custom);let cursor=0,done=0,failed=0;
  await Promise.all(Array.from({length:Math.min(6,countries.length)},async()=>{while(cursor<countries.length&&ctx.valid()){const country=countries[cursor++];try{const d=await read(path({kind:'tournament',parent:country.id}));if(!ctx.valid())return;const ids=new Set(d.items.map(t=>t.id));for(let i=allTournaments.length-1;i>=0;i--)if(allTournaments[i].parent_id===country.id||ids.has(allTournaments[i].id))allTournaments.splice(i,1);allTournaments.push(...d.items.map(t=>({...t,parent_id:country.id,countryName:country.name})));showDirectory();}catch(e){if(!ctx.valid())return;failed++;}done++;status(`Live · ${allTournaments.length} turnamente · ${done}/${countries.length} shtete${failed?' · '+failed+' pa lidhje':''}`);}}));
  if(!ctx.valid())return;
  if(selected){const current=await read(path({kind:'tournament',parent:selected.id}));if(!ctx.valid())return;tournaments.items=current.items;$('fullTournaments').innerHTML=tournamentTree();}
  if(tournament){const updated=tournaments.items.find(t=>t.id===tournament.id);if(updated)Object.assign(tournament,updated);}
  $('fullTournament').innerHTML='<option value="">—</option>'+tournaments.items.map(t=>`<option value="${esc(t.id)}" ${t.id===tournament?.id?'selected':''}>${esc(t.name)}</option>`).join('');
  $('fullTreeSearch').oninput();
  if(failed)throw Error(failed+' shtete nuk u rifreskuan; do të riprovohen automatikisht.');
 };
 // Keep each feed updating independently, without replacing the page or interrupting editing.
 let directoryBusy=false,marketsBusy=false;const timers=new Map();
 const later=(key,fn,ms)=>{clearTimeout(timers.get(key));if(ctx.valid())timers.set(key,setTimeout(fn,ms));};
 signal.addEventListener('abort',()=>{for(const timer of timers.values())clearTimeout(timer);timers.clear();},{once:true});
 async function updateDirectory(){
  if(directoryBusy||!ctx.valid())return;directoryBusy=true;clearTimeout(timers.get('directory'));
  try{await refreshDirectory();if(ctx.valid())status(liveOnly?'Live · '+liveSet.events.length+' ndeshje live në '+liveSet.tournaments.length+' turnamente · '+new Date().toLocaleTimeString('sq-AL'):'Live · '+allTournaments.length+' turnamente · '+new Date().toLocaleTimeString('sq-AL'));}
  catch(e){if(ctx.valid())status('API: '+e.message+' · Riprovohet automatikisht.');}
  finally{directoryBusy=false;later('directory',updateDirectory,15000);}
 }
 async function updateMarkets(){
  if(marketsBusy||!ctx.valid())return;marketsBusy=true;clearTimeout(timers.get('markets'));
  try{warnings.length=0;await refreshMarkets();if(ctx.valid()&&warnings.length)status(warnings.join(' '));}
  finally{marketsBusy=false;later('markets',updateMarkets,5000);}
 }
 void updateDirectory();void updateMarkets();
}

async function competitionsPage(ctx,query){
 const view=query.get('view'),full=view==='full';
 if(full)return competitionFullView(ctx,query);
 if(view==='groups')return userGroupsPage(ctx);
 if(view==='group')return userGroupPage(ctx,query.get('id'));
 const kind=query.get('kind')||'sport',parent=query.get('parent')||'',groupId=query.get('groupId')||'';
 const names={'custom-group':'Tournament Group',sport:'Sportet',group:'Tournament Groups',tournament:'Turnamentet',event:'Eventet',market:parent?'Market-et e ndeshjes':'Market-et (të gjitha ndeshjet)','event-market':'Market i ndeshjes'},next={sport:'group',group:'tournament',tournament:'event'};
 const [data,groups]=await Promise.all([ctx.get('/api/center/competitions?'+new URLSearchParams({kind,parent,groupId})),ctx.get('/api/center/user-groups')]);if(!ctx.valid())return;
 const group=groups.groups.find(g=>g.id===groupId),here=extra=>'sport-competitions?'+new URLSearchParams({...(full?{view:'full',sport:query.get('sport')||(kind==='group'?parent:'')}:{}),...(groupId?{groupId}:{}),...extra});
 const limitsText=r=>`Basti: ${r.max_stake==null?'Pa limit':money(r.max_stake)} · Fitimi: ${r.max_payout==null?'Pa limit':money(r.max_payout)}${r.max_user_total!=null?' · Total/user: '+money(r.max_user_total):''}`;
 const ruleKind=r=>kind==='market'?(parent?'event-market':'market'):r.custom?'custom-group':kind;
 const columns=[['Emri',r=>`<strong>${esc(r.name)}</strong><span class="subline">${r.custom?'Grup i Qendrës · '+r.memberCount+' turnamente':kind==='market'?(r.globalRule?'Për të gjitha ndeshjet: '+statusText(r.globalRule):'Market'):'ID '+esc(r.id)}${kind==='event'?' · '+(r.current_minute!=null?'Live':'Prematch'):''}</span>`],['Statusi',r=>r.rule?`${statusText(r.rule)}<span class="subline">${limitsText(r.rule)}</span>`:'Pa kufizim individual'],['Veprime',r=>`${next[kind]?link('Hap '+names[next[kind]],here({kind:next[kind],parent:r.id})):''} ${kind==='event'?link('Market-et',here({kind:'market',parent:r.id})):''} ${kind!=='sport'?`<button class="button" data-competition-edit="${esc(r.id)}">Ndrysho</button> <button class="button primary" data-competition-limit="${esc(r.id)}">Limito</button>`:''}${r.custom?` <button class="button danger" data-delete-tournament-group="${esc(r.id)}">Fshi</button>`:''}`]];
 const scope=`<label class="inline-field">Zbato për <select id="competitionScope"><option value="">Të gjithë rrjeti</option>${groups.groups.map(g=>`<option value="${esc(g.id)}" ${g.id===groupId?'selected':''}>Grupi: ${esc(g.name)}</option>`).join('')}</select></label>`;
 const intro=group?`Rregullat për grupin ${group.name} (${group.players} përdorues). Zbatohen bashkë me rregullat e gjithë rrjetit; vlen më i rrepti. Për grupin, Mbyllur dhe Bllokuar refuzojnë bastet; shfaqja ndryshon vetëm me rregullat e gjithë rrjetit.`:'Kufizimet zbatohen për të gjithë rrjetin. Kufizimi më i rreptë i grupit, turnamentit, eventit ose market-it ka përparësi.';
 ctx.commit(panel(names[kind]+(group?' · '+group.name:''),intro,`<div class="toolbar">${scope}${link('Sportet',here({}))}${kind==='sport'?link('Market-et (të gjitha ndeshjet)',here({kind:'market'})):''}${link('Grupet e përdoruesve','sport-competitions?view=groups')}<button class="button" id="competitionBack">Kthehu</button>${kind==='group'&&!groupId?'<button class="button primary" id="createTournamentGroup">Krijo Tournament Group</button><button class="button sb-ungrouped" id="ungroupedTournaments" type="button">Turnamentet pa grup <b id="ungroupedCount"></b></button>':''}<input id="competitionSearch" placeholder="Kërko në këtë nivel…" aria-label="Kërko"><span class="result-count">${data.items.length} elemente</span></div><div id="competitionRows"></div>`)+panel('Kufizimet aktive'+(group?' · '+group.name:''),'Edhe kufizimet e eventeve që nuk shfaqen më në API ruhen këtu.',table(data.rules,[['Niveli',r=>esc(names[r.kind]||r.kind)],['Emri',r=>esc(r.name)],['Statusi',r=>statusText(r)],['Basti maksimal',r=>r.max_stake==null?'—':money(r.max_stake)],['Fitimi maksimal',r=>r.max_payout==null?'—':money(r.max_payout)],['Total për përdorues',r=>r.max_user_total==null?'—':money(r.max_user_total)],['Veprime',r=>`<button class="button" data-rule-remove="${esc(r.kind)}" data-rule-id="${esc(r.id)}">Hiq kufizimin</button>`]])));
 const toolbar=$('competitionScope').closest('.toolbar');
 const viewUrl='#/sport-competitions?'+new URLSearchParams(full?{...Object.fromEntries(query),view:''}:{view:'full',sport:'1',...(groupId?{groupId}:{})});
 toolbar.insertAdjacentHTML('afterbegin',`<a class="button primary" id="competitionViewToggle" href="${esc(viewUrl)}" ${full?'':'target="_blank" rel="noopener"'}>${full?'Compact View':'Full View ↗'}</a>`);
 if(!full)$('competitionViewToggle').onclick=e=>{
  if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
  e.preventDefault();
  // Copy the tab-scoped login before detaching the new window's opener.
  const tab=window.open('about:blank','_blank');
  if(!tab){notice('Lejo hapjen e tab-it të ri për Full View.',true);return;}
  try{tab.sessionStorage.setItem('sportsbook_token',sessionToken);tab.opener=null;tab.location.replace(new URL(viewUrl,location.href).href);}catch(error){tab.close();notice('Full View nuk u hap. Provo përsëri.',true);}
 };
 $('competitionScope').onchange=()=>{const q=new URLSearchParams(query);if($('competitionScope').value)q.set('groupId',$('competitionScope').value);else q.delete('groupId');if(!full)q.delete('view');location.hash='/sport-competitions?'+q;};
 $('competitionBack').onclick=()=>history.back();
 if($('createTournamentGroup'))$('createTournamentGroup').onclick=()=>createTournamentGroup(parent,data.items.filter(r=>!r.custom));
 if($('ungroupedTournaments'))bindUngroupedButton(parent);
 let page=0,category='All';
 const categoryPatterns={Main:/1x2|result|rezultat|double chance|draw no bet|both teams/i,Goals:/goal|gola|over|under/i,'First Half':/first half|1st half|pjesa e par/i,'Second Half':/second half|2nd half|pjesa e dyt/i,Handicap:/handicap/i,Corner:/corner|kënd/i,Bookings:/book|card|karton/i,Players:/player|scorer|lojtar/i};
 const render=()=>{const state=$('fullStatus')?.value;const rows=data.items.filter(r=>r.name.toLowerCase().includes($('competitionSearch').value.toLowerCase())&&(!state||(state==='custom'?!!r.rule:(r.rule?.status||'active')===state))&&(category==='All'||categoryPatterns[category].test(r.name)));const pages=Math.max(1,Math.ceil(rows.length/25));page=Math.min(page,pages-1);
  $('competitionRows').innerHTML=table(full?rows.slice(page*25,page*25+25):rows,full?[['ID',r=>esc(r.id)],...columns.slice(0,1),['Statusi',r=>r.rule?statusText(r.rule):'<span class="subline">I trashëguar</span>'],['Basti maksimal',r=>r.rule?.max_stake==null?'—':money(r.rule.max_stake)],['Fitimi maksimal',r=>r.rule?.max_payout==null?'—':money(r.rule.max_payout)],...columns.slice(2)]:columns);
  if(full){$('fullPagination').innerHTML=`<span>${rows.length} rezultate · Faqja ${page+1} / ${pages}</span><button class="button" id="fullPrev" ${page?'':'disabled'}>‹ Para</button><button class="button" id="fullNext" ${page+1<pages?'':'disabled'}>Pas ›</button>`;$('fullPrev').onclick=()=>{page--;render();};$('fullNext').onclick=()=>{page++;render();};}
  document.querySelectorAll('[data-competition-edit]').forEach(b=>b.onclick=()=>edit(data.items.find(r=>r.id===b.dataset.competitionEdit)));document.querySelectorAll('[data-competition-limit]').forEach(b=>b.onclick=()=>edit(data.items.find(r=>r.id===b.dataset.competitionLimit),true));document.querySelectorAll('[data-delete-tournament-group]').forEach(b=>b.onclick=async()=>{const row=data.items.find(r=>r.id===b.dataset.deleteTournamentGroup);if(await deleteTournamentGroup(row.id,row.name))await renderRoute();});};$('competitionSearch').oninput=()=>{page=0;render();};if(full){$('fullStatus').onchange=()=>{page=0;render();};document.querySelectorAll('[data-market-category]').forEach(b=>b.onclick=()=>{category=b.dataset.marketCategory;page=0;document.querySelectorAll('[data-market-category]').forEach(t=>{t.classList.toggle('primary',t===b);t.setAttribute('aria-pressed',String(t===b));});render();});}render();
 function edit(row,limitOnly=false){const r=row.rule,k=ruleKind(row),totalScope=k==='tournament'?'turnament':k==='group'||k==='custom-group'?'grup turnamentesh':'';
  showDialog((limitOnly?'Limito':'Ndrysho')+' · '+row.name,`<form id="competitionForm" class="form-stack"><p class="form-note">${group?'Vetëm për grupin '+esc(group.name)+'. ':''}${k==='market'?'Vlen për këtë market në të gjitha ndeshjet.':k==='event-market'?'Vlen vetëm për këtë market në këtë ndeshje.':'Vlen për këtë element dhe gjithçka brenda tij.'}</p><fieldset class="status-choice"><legend>Statusi</legend>${Object.entries(competitionStatus).map(([v,l])=>`<label><input type="radio" name="status" value="${v}" ${(r?.status||'active')===v?'checked':''}> <strong>${l}</strong><span class="subline">${competitionStatusHelp[v]}</span></label>`).join('')}</fieldset><div class="form-grid"><label>Basti maksimal për biletë (€)<input type="number" name="maxStake" min="0" max="100000000" step="0.01" value="${r?.max_stake??''}" placeholder="Pa limit"></label><label>Fitimi maksimal për biletë (€)<input type="number" name="maxPayout" min="0" max="100000000" step="0.01" value="${r?.max_payout??''}" placeholder="Pa limit"></label></div>${totalScope?`<label>Shuma totale maksimale për përdorues (€)<input type="number" name="maxUserTotal" min="0" max="100000000" step="0.01" value="${r?.max_user_total??''}" placeholder="Pa limit total"></label><p class="form-note">Mbledh shumën e të gjitha biletave të përdoruesit në këtë ${totalScope}, përfshirë ato në pritje. Një biletë me disa ndeshje këtu numërohet vetëm një herë. Biletat e anuluara, të refuzuara dhe void nuk numërohen.</p>`:''}<p class="form-note">Fusha bosh heq limitin individual. Kufizimet e niveleve sipër vazhdojnë të zbatohen.</p><button class="button primary" type="submit">Ruaj</button></form>`);
  if(limitOnly){const choices=$('competitionForm').querySelector('.status-choice');choices.hidden=true;choices.style.display='none';$('competitionForm').querySelector('[name=maxStake]').focus();}
  bindForm('competitionForm',async f=>{await api('/api/center/competitions/'+k+'/'+encodeURIComponent(row.id),'PUT',{groupId:groupId||undefined,status:f.get('status'),maxStake:f.get('maxStake')===''?null:Number(f.get('maxStake')),maxPayout:f.get('maxPayout')===''?null:Number(f.get('maxPayout')),maxUserTotal:!f.get('maxUserTotal')?null:Number(f.get('maxUserTotal'))});$('dialog').close();notice('U ruajt.');await renderRoute();});}
 document.querySelectorAll('[data-rule-remove]').forEach(b=>b.onclick=async()=>{b.disabled=true;try{await api('/api/center/competitions/'+b.dataset.ruleRemove+'/'+encodeURIComponent(b.dataset.ruleId)+(groupId?'?groupId='+encodeURIComponent(groupId):''),'DELETE');notice('Kufizimi u hoq.');await renderRoute();}catch(e){notice(e.message,true);b.disabled=false;}});
}

const groupLimitLabels={max_bet:'Basti maksimal për biletë (€)',max_payout:'Fitimi maksimal për biletë (€)',max_exposure:'Ekspozimi maksimal i grupit (€)'};
async function userGroupsPage(ctx){
 const data=await ctx.get('/api/center/user-groups');if(!ctx.valid())return;
 ctx.commit(panel('Grupet e përdoruesve','Një grup mbledh përdorues, agjentë dhe menaxherë. Përdoruesit nën një agjent ose menaxher të grupit janë automatikisht pjesë e tij.',`<div class="toolbar">${link('Sport & Competitions','sport-competitions')}<button class="button primary" id="createUserGroup">Krijo grup</button></div>`+table(data.groups,[['Grupi',g=>`<strong>${esc(g.name)}</strong><span class="subline">${g.members} anëtarë · ${g.players} përdorues gjithsej</span>`],['Limitet e llogarisë',g=>Object.keys(g.limits).length?Object.entries(g.limits).map(([k,v])=>esc(groupLimitLabels[k].replace(' (€)',''))+': '+money(v)).join('<br>'):'Pa limite'],['Veprime',g=>`${link('Anëtarët & limitet','sport-competitions?view=group&id='+encodeURIComponent(g.id))} ${link('Rregullat e garave','sport-competitions?groupId='+encodeURIComponent(g.id))}`]])));
 $('createUserGroup').onclick=()=>{showDialog('Krijo grup përdoruesish','<form id="userGroupForm" class="form-stack"><label>Emri i grupit<input name="name" required maxlength="100"></label><button class="button primary">Krijo</button></form>');bindForm('userGroupForm',async f=>{const d=await api('/api/center/user-groups','POST',{name:f.get('name')});$('dialog').close();location.hash='/sport-competitions?view=group&id='+encodeURIComponent(d.group.id);});};
}
async function userGroupPage(ctx,id){
 const data=await ctx.get('/api/center/user-groups/'+encodeURIComponent(id)+'/members');if(!ctx.valid())return;const g=data.group;
 ctx.commit(panel(g.name,`${g.members} anëtarë · ${g.players} përdorues gjithsej`,`<div class="toolbar">${link('Të gjitha grupet','sport-competitions?view=groups')}${link('Rregullat e garave për grupin','sport-competitions?groupId='+encodeURIComponent(g.id))}<button class="button" id="renameUserGroup">Riemërto</button><button class="button danger" id="deleteUserGroup">Fshi grupin</button></div><form id="memberSearch" class="toolbar"><input name="q" placeholder="Kërko përdorues, agjent ose menaxher…" aria-label="Kërko llogari" required><button class="button primary">Kërko</button></form><div id="memberCandidates"></div>`+table(data.members,[['Llogaria',m=>`<strong>${esc(m.username)}</strong><span class="subline">${esc(labels[m.role])} · #${m.id}</span>`],['Statusi',m=>badge(m.status)],['Veprime',m=>`<button class="button" data-remove-member="${m.id}">Hiq nga grupi</button>`]]))+panel('Limitet e llogarisë për grupin','Vlejnë për çdo biletë të përdoruesve të grupit, bashkë me limitet e tyre personale dhe të prindërve. Ekspozimi mbledh biletat e hapura të të gjithë grupit.',`<form id="groupLimits" class="form-stack"><div class="form-grid">${Object.entries(groupLimitLabels).map(([k,l])=>`<label>${l}<input type="number" name="${k}" min="0" max="100000000" step="0.01" value="${g.limits[k]??''}" placeholder="Pa limit"></label>`).join('')}</div><div><button class="button primary">Ruaj limitet</button></div></form>`));
 const refresh=()=>renderRoute();
 bindForm('groupLimits',async f=>{await api('/api/center/user-groups/'+encodeURIComponent(g.id)+'/limits','PUT',{limits:Object.fromEntries(Object.keys(groupLimitLabels).map(k=>[k,f.get(k)===''?null:Number(f.get(k))]))});notice('Limitet u ruajtën.');await refresh();});
 bindForm('memberSearch',async f=>{const d=await api('/api/center/user-groups/candidates?q='+encodeURIComponent(f.get('q')));$('memberCandidates').innerHTML=d.accounts.length?d.accounts.map(a=>`<button type="button" class="button" data-add-member="${a.id}">+ ${esc(a.username)} · ${esc(labels[a.role])}</button>`).join(' '):'<p class="form-note">Asnjë përdorues, agjent ose menaxher nuk u gjet.</p>';$('memberCandidates').querySelectorAll('[data-add-member]').forEach(b=>b.onclick=async()=>{b.disabled=true;try{await api('/api/center/user-groups/'+encodeURIComponent(g.id)+'/members','POST',{userId:Number(b.dataset.addMember)});notice('U shtua në grup.');await refresh();}catch(e){notice(e.message,true);b.disabled=false;}});});
 document.querySelectorAll('[data-remove-member]').forEach(b=>b.onclick=async()=>{b.disabled=true;try{await api('/api/center/user-groups/'+encodeURIComponent(g.id)+'/members/'+b.dataset.removeMember,'DELETE');notice('U hoq nga grupi.');await refresh();}catch(e){notice(e.message,true);b.disabled=false;}});
 $('renameUserGroup').onclick=()=>{showDialog('Riemërto grupin',`<form id="renameGroupForm" class="form-stack"><label>Emri<input name="name" required maxlength="100" value="${esc(g.name)}"></label><button class="button primary">Ruaj</button></form>`);bindForm('renameGroupForm',async f=>{await api('/api/center/user-groups/'+encodeURIComponent(g.id),'PUT',{name:f.get('name')});$('dialog').close();await refresh();});};
 $('deleteUserGroup').onclick=async()=>{if(!confirm('Të fshihet grupi '+g.name+'? Limitet dhe rregullat e tij hiqen.'))return;try{await api('/api/center/user-groups/'+encodeURIComponent(g.id),'DELETE');location.hash='/sport-competitions?view=groups';}catch(e){notice(e.message,true);}};
}

// Centre rules for ticket contents and the maximum time a ticket may wait for an operator.
async function platformRulesPage(ctx){
 const data=await ctx.get('/api/center/platform-rules');if(!ctx.valid())return;const r=data.rules,version=data.version;
 const marketName=key=>data.markets.find(m=>m.id===key)?.name||key;
 const options=()=>data.markets.map(m=>`<option value="${esc(m.id)}">${esc(m.name)}</option>`).join('');
 const num=(name,label,value,attrs)=>`<label>${label}<input type="number" name="${name}" value="${value??''}" ${attrs}></label>`;
 const pairs=r.forbiddenPairs.map(p=>[...p]);
 const marketGroups=(r.marketGroups||[]).map(g=>({...g,markets:[...g.markets]})),groupPairs=(r.forbiddenGroupPairs||[]).map(p=>[...p]);
 const groupName=id=>marketGroups.find(g=>g.id===id)?.name||id;
 ctx.commit(panel('Rregullat e biletave','Zbatohen në çdo biletë të re, para pranimit automatik ose nga operatori.',`<form id="platformRules" class="form-stack"><h3>Biletat në pritje</h3><p class="form-note">Bileta që qëndron në pritje më shumë se kjo kohë refuzohet automatikisht dhe shuma i kthehet lojtarit.</p><div class="form-grid">${num('pendingTimeoutMinutes','Koha maksimale në pritje (minuta, 0 = pa limit)',r.pendingTimeoutMinutes,'min="0" max="1440" step="1" required')}</div>`+
  `<h3>Ndeshjet në një biletë</h3><div class="form-grid">${num('minSelections','Numri minimal i ndeshjeve',r.minSelections,'min="1" max="20" step="1" required')}${num('maxSelections','Numri maksimal i ndeshjeve',r.maxSelections,'min="1" max="20" step="1" required')}${num('minSelectionOdd','Koeficienti minimal për çdo ndeshje',r.minSelectionOdd,'min="1" step="0.01" placeholder="Pa limit"')}${num('minTotalOdds','Koeficienti minimal total',r.minTotalOdds,'min="1" step="0.01" placeholder="Pa limit"')}${num('maxTotalOdds','Koeficienti maksimal total',r.maxTotalOdds,'min="1" step="0.01" placeholder="Pa limit"')}</div>`+
  `<h3>Kombinimet</h3><div class="form-grid"><label>Dy zgjedhje nga e njëjta ndeshje<select name="sameEvent"><option value="review" ${r.sameEvent==='review'?'selected':''}>Lejohen, por shkojnë te operatori</option><option value="forbid" ${r.sameEvent==='forbid'?'selected':''}>Nuk lejohen</option></select></label><label>Live me prematch në të njëjtën biletë<select name="liveWithPrematch"><option value="allow" ${r.liveWithPrematch==='allow'?'selected':''}>Lejohet</option><option value="forbid" ${r.liveWithPrematch==='forbid'?'selected':''}>Nuk lejohet</option></select></label></div>`+
  `<p class="form-note">Market-e që nuk mund të luhen bashkë në të njëjtën ndeshje (p.sh. Rezultat Final me Shans i Dyfishtë). Lista plotësohet me market-et që shfaqen në platformë.</p><div id="forbiddenPairs"></div><div class="toolbar"><select id="pairA" aria-label="Market-i i parë">${options()}</select><select id="pairB" aria-label="Market-i i dytë">${options()}</select><button type="button" class="button" id="addPair">Shto kombinimin e ndaluar</button></div>`+
  `<h3>Grupimet e market-eve</h3><p class="form-note">Mblidh disa market-e në një grupim (p.sh. "Gola": Over/Under, Gola të dyja skuadrat…). Pastaj ndalo dy grupime të luhen bashkë: asnjë market i njërit grupim nuk luhet me një market të grupimit tjetër në të njëjtën ndeshje. Mund të ndalosh edhe një grupim me vetveten.</p><div id="marketGroups"></div><div class="toolbar"><button type="button" class="button" id="addMarketGroup">+ Krijo grupim market-esh</button></div><h4>Grupime që nuk luhen bashkë</h4><div id="forbiddenGroupPairs"></div><div class="toolbar"><select id="groupPairA" aria-label="Grupimi i parë"></select><select id="groupPairB" aria-label="Grupimi i dytë"></select><button type="button" class="button" id="addGroupPair">Ndalo këto grupime bashkë</button></div>`+
  `<div><button class="button primary">Ruaj rregullat</button></div>${data.updatedAt?`<p class="form-note">Ndryshuar së fundmi: ${esc(date(data.updatedAt))}</p>`:''}</form>`));
 const drawPairs=()=>{$('forbiddenPairs').innerHTML=pairs.length?pairs.map(([a,b],i)=>`<button type="button" class="button" data-remove-pair="${i}">${esc(marketName(a))} + ${esc(marketName(b))} ×</button>`).join(' '):'<p class="form-note">Asnjë kombinim i ndaluar.</p>';$('forbiddenPairs').querySelectorAll('[data-remove-pair]').forEach(b=>b.onclick=()=>{pairs.splice(Number(b.dataset.removePair),1);drawPairs();});};drawPairs();
 if($('pairB').options.length>1)$('pairB').selectedIndex=1;
 const drawGroups=()=>{
  $('marketGroups').innerHTML=marketGroups.length?marketGroups.map((g,i)=>'<div class="sb-market-group"><strong>'+esc(g.name)+'</strong> <span class="subline">'+g.markets.length+' market-e: '+esc(g.markets.map(marketName).join(', '))+'</span> <button type="button" class="button" data-edit-market-group="'+i+'">Ndrysho</button> <button type="button" class="button danger" data-remove-market-group="'+i+'">Fshi</button></div>').join(''):'<p class="form-note">Asnjë grupim.</p>';
  $('marketGroups').querySelectorAll('[data-edit-market-group]').forEach(b=>b.onclick=()=>editMarketGroup(Number(b.dataset.editMarketGroup)));
  $('marketGroups').querySelectorAll('[data-remove-market-group]').forEach(b=>b.onclick=()=>{const g=marketGroups[Number(b.dataset.removeMarketGroup)];marketGroups.splice(Number(b.dataset.removeMarketGroup),1);for(let i=groupPairs.length-1;i>=0;i--)if(groupPairs[i].includes(g.id))groupPairs.splice(i,1);drawGroups();});
  const opts=marketGroups.map(g=>'<option value="'+esc(g.id)+'">'+esc(g.name)+'</option>').join('');$('groupPairA').innerHTML=opts;$('groupPairB').innerHTML=opts;if(marketGroups.length>1)$('groupPairB').selectedIndex=1;
  $('forbiddenGroupPairs').innerHTML=groupPairs.length?groupPairs.map(([a,b],i)=>'<button type="button" class="button" data-remove-group-pair="'+i+'">'+esc(groupName(a))+' + '+esc(groupName(b))+' ×</button>').join(' '):'<p class="form-note">Asnjë kombinim grupimesh i ndaluar.</p>';
  $('forbiddenGroupPairs').querySelectorAll('[data-remove-group-pair]').forEach(b=>b.onclick=()=>{groupPairs.splice(Number(b.dataset.removeGroupPair),1);drawGroups();});
 };
 // A small inline editor so the rules form underneath keeps its unsaved changes.
 const editMarketGroup=index=>{
  const existing=index==null?null:marketGroups[index],picked=new Set(existing?.markets||[]);
  const box=document.createElement('div');box.className='sb-market-group-editor';
  box.innerHTML='<label>Emri i grupimit<input id="mgName" maxlength="60" value="'+esc(existing?.name||'')+'"></label><input id="mgSearch" placeholder="Kërko market…" aria-label="Kërko market"><div id="mgList" class="sb-ungrouped-list"></div><div class="toolbar"><button type="button" class="button primary" id="mgSave">Ruaj grupimin</button><button type="button" class="button" id="mgCancel">Anulo</button></div><p id="mgError" class="form-note" hidden></p>';
  document.querySelector('.sb-market-group-editor')?.remove();$('marketGroups').after(box);
  const draw=()=>{const q=$('mgSearch').value.trim().toLowerCase();$('mgList').innerHTML=data.markets.filter(m=>!q||m.name.toLowerCase().includes(q)).slice(0,400).map(m=>'<label class="sb-ungrouped-row"><input type="checkbox" data-mg="'+esc(m.id)+'" '+(picked.has(m.id)?'checked':'')+'> '+esc(m.name)+'</label>').join('')||'<p class="form-note">Asnjë market.</p>';$('mgList').querySelectorAll('[data-mg]').forEach(c=>c.onchange=()=>c.checked?picked.add(c.dataset.mg):picked.delete(c.dataset.mg));};
  $('mgSearch').oninput=draw;draw();$('mgName').focus();
  $('mgCancel').onclick=()=>box.remove();
  $('mgSave').onclick=()=>{const name=$('mgName').value.trim(),err=m=>{$('mgError').textContent=m;$('mgError').hidden=false;};
   if(!name)return err('Shkruaj emrin e grupimit.');if(!picked.size)return err('Zgjidh të paktën një market.');
   if(marketGroups.some((g,i)=>i!==index&&g.name.toLowerCase()===name.toLowerCase()))return err('Ekziston një grupim me këtë emër.');
   if(existing){existing.name=name;existing.markets=[...picked];}else marketGroups.push({id:'mg-'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),name,markets:[...picked]});
   box.remove();drawGroups();};
 };
 $('addMarketGroup').onclick=()=>editMarketGroup(null);
 $('addGroupPair').onclick=()=>{const a=$('groupPairA').value,b=$('groupPairB').value;if(!a||!b)return;if(!groupPairs.some(p=>(p[0]===a&&p[1]===b)||(p[0]===b&&p[1]===a)))groupPairs.push([a,b]);drawGroups();};
 drawGroups();
 $('addPair').onclick=()=>{const a=$('pairA').value,b=$('pairB').value;if(!a||!b)return;if(!pairs.some(p=>(p[0]===a&&p[1]===b)||(p[0]===b&&p[1]===a)))pairs.push([a,b]);drawPairs();};
 const n=(f,k)=>f.get(k)===''?null:Number(f.get(k));
 bindForm('platformRules',async f=>{await api('/api/center/platform-rules','PUT',{version,rules:{pendingTimeoutMinutes:Number(f.get('pendingTimeoutMinutes')),minSelections:Number(f.get('minSelections')),maxSelections:Number(f.get('maxSelections')),minSelectionOdd:n(f,'minSelectionOdd'),minTotalOdds:n(f,'minTotalOdds'),maxTotalOdds:n(f,'maxTotalOdds'),sameEvent:f.get('sameEvent'),liveWithPrematch:f.get('liveWithPrematch'),forbiddenPairs:pairs,marketGroups,forbiddenGroupPairs:groupPairs}});notice('Rregullat u ruajtën.');await renderRoute();});
}

// Deletes a Center Tournament Group: its tournaments return to the list without a group.
async function deleteTournamentGroup(id,name){
 if(!confirm('Të fshihet Tournament Group "'+name+'"? Turnamentet e tij kthehen te "Turnamentet pa grup" dhe rregullat e grupit hiqen.'))return false;
 try{const r=await api('/api/center/competition-groups/'+encodeURIComponent(id),'DELETE');notice('Grupi u fshi. '+r.freed+' turnamente janë tani pa grup.');return true;}catch(e){notice(e.message,true);return false;}
}
function bindUngroupedButton(sportId){
 const button=$('ungroupedTournaments');if(!button)return;
 button.onclick=()=>ungroupedTournamentsDialog(sportId);
 api('/api/center/competition-groups/ungrouped?sport='+encodeURIComponent(sportId)).then(d=>{if($('ungroupedCount'))$('ungroupedCount').textContent=d.items.length;}).catch(()=>{});
}
// Tournaments without a Center group: tick them and put them in an existing group or a new one.
// Choosing an existing group also lists its tournaments, each removable with ×.
async function ungroupedTournamentsDialog(sportId){
 let data=await api('/api/center/competition-groups/ungrouped?sport='+encodeURIComponent(sportId));
 const picked=new Set();
 showDialog('Turnamentet pa grup',`<form id="ungroupedForm" class="form-stack"><p class="form-note">Turnamentet e reja shtohen këtu vetë sapo vijnë ndeshjet e tyre, dhe Qendra merr njoftim. Zgjidhi dhe vendosi në një grup.</p><input id="ungroupedSearch" placeholder="Kërko turnament ose shtet…" aria-label="Kërko turnamente"><div id="ungroupedList" class="sb-ungrouped-list"></div><div class="form-grid"><label>Vendosi te<select id="ungroupedTarget"></select></label><label id="ungroupedNameRow">Emri i grupit të ri<input id="ungroupedName" maxlength="100" placeholder="Emërto grupin…"></label></div><div id="ungroupedMembers"></div><button class="button primary" type="submit" id="ungroupedSubmit">Shto në grup</button></form>`);
 const draw=()=>{
  const q=$('ungroupedSearch').value.trim().toLowerCase(),items=data.items.filter(t=>!q||(t.name+' '+t.countryName).toLowerCase().includes(q));
  let html='',country=null;
  for(const t of items.slice(0,400)){if(t.countryName!==country){country=t.countryName;html+='<div class="sb-ungrouped-country">'+esc(country)+'</div>';}html+='<label class="sb-ungrouped-row"><input type="checkbox" data-ungrouped="'+esc(t.id)+'" '+(picked.has(t.id)?'checked':'')+'> '+esc(t.name)+'</label>';}
  $('ungroupedList').innerHTML=html||'<p class="form-note">'+(data.items.length?'Asnjë turnament nuk përputhet me kërkimin.':'Të gjitha turnamentet janë në një Tournament Group.')+'</p>';
  $('ungroupedList').querySelectorAll('[data-ungrouped]').forEach(b=>b.onchange=()=>{b.checked?picked.add(b.dataset.ungrouped):picked.delete(b.dataset.ungrouped);submitLabel();});
 };
 const target=()=>$('ungroupedTarget').value;
 const submitLabel=()=>{$('ungroupedSubmit').textContent=(target()?'Shto në grup':'Krijo grupin')+(picked.size?' ('+picked.size+')':'');};
 const drawTarget=()=>{const current=target();$('ungroupedTarget').innerHTML='<option value="">+ Grup i ri</option>'+data.groups.map(g=>'<option value="'+esc(g.id)+'">'+esc(g.name)+' ('+g.memberCount+')</option>').join('');if(data.groups.some(g=>g.id===current))$('ungroupedTarget').value=current;drawMembers();};
 const drawMembers=()=>{const g=data.groups.find(x=>x.id===target());$('ungroupedNameRow').hidden=!!g;submitLabel();
  $('ungroupedMembers').innerHTML=g?'<p class="form-note">Turnamentet e grupit "'+esc(g.name)+'" (× e kthen te lista pa grup):</p>'+(g.members.map(m=>'<button type="button" class="button" data-remove-member-tournament="'+esc(m.id)+'">'+esc(m.name)+' ×</button>').join(' ')||'<p class="form-note">Grupi nuk ka turnamente.</p>')+'<p><button type="button" class="button danger" id="deleteTargetGroup">Fshi grupin "'+esc(g.name)+'"</button></p>':'';
  if(g)$('deleteTargetGroup').onclick=async()=>{if(await deleteTournamentGroup(g.id,g.name)){$('ungroupedTarget').value='';await reload();}};
  $('ungroupedMembers').querySelectorAll('[data-remove-member-tournament]').forEach(b=>b.onclick=async()=>{b.disabled=true;try{await api('/api/center/competition-groups/'+encodeURIComponent(g.id)+'/tournaments/'+encodeURIComponent(b.dataset.removeMemberTournament),'DELETE');await reload();}catch(e){$('dialogMessage').hidden=false;$('dialogMessage').textContent=e.message;b.disabled=false;}});};
 const reload=async()=>{data=await api('/api/center/competition-groups/ungrouped?sport='+encodeURIComponent(sportId));for(const id of [...picked])if(!data.items.some(t=>t.id===id))picked.delete(id);draw();drawTarget();if($('ungroupedCount'))$('ungroupedCount').textContent=data.items.length;};
 $('ungroupedSearch').oninput=draw;$('ungroupedTarget').onchange=drawMembers;draw();drawTarget();
 bindForm('ungroupedForm',async()=>{
  if(!picked.size)throw Error('Zgjidh të paktën një turnament.');
  const ids=[...picked];
  if(target())await api('/api/center/competition-groups/'+encodeURIComponent(target())+'/tournaments','POST',{tournamentIds:ids});
  else{const name=$('ungroupedName').value.trim();if(!name)throw Error('Shkruaj emrin e grupit të ri.');const created=await api('/api/center/competition-groups','POST',{name,sportId,tournamentIds:ids});$('ungroupedName').value='';await reload();$('ungroupedTarget').value=created.id;drawMembers();}
  picked.clear();await reload();notice(ids.length+' turnamente u vendosën në grup.');
 });
}
function createTournamentGroup(sportId,countries){
 const selected=new Map();let sequence=0;
 showDialog('Krijo Tournament Group',`<form id="tournamentGroupForm" class="form-stack"><label>Emri i grupit<input name="name" required maxlength="100" placeholder="Emërto grupin…"></label><label>Shteti<select id="groupCountry"><option value="">Zgjidh shtetin</option>${countries.map(c=>`<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}</select></label><p class="form-note">Turnamentet që janë tashmë në një Tournament Group nuk shfaqen këtu.</p><input id="groupTournamentSearch" placeholder="Kërko turnamente…" aria-label="Kërko turnamente"><div id="groupTournamentChoices"></div><div id="groupSelected"></div><button class="button primary" type="submit">Krijo grupin</button></form>`);
 let tournaments=[],loadedCountry='';
 const summary=()=>{$('groupSelected').innerHTML=`<p>${selected.size} turnamente të zgjedhura</p>`+[...selected].map(([id,name])=>`<button type="button" class="button" data-remove-tournament="${esc(id)}">${esc(name)} ×</button>`).join('');$('groupSelected').querySelectorAll('[data-remove-tournament]').forEach(b=>b.onclick=()=>{selected.delete(b.dataset.removeTournament);summary();render();});};
 const render=()=>{if(loadedCountry&&!tournaments.length){$('groupTournamentChoices').innerHTML='<p class="form-note">Të gjitha turnamentet e këtij shteti janë tashmë në një Tournament Group.</p>';return;}$('groupTournamentChoices').innerHTML=tournaments.filter(t=>t.name.toLowerCase().includes($('groupTournamentSearch').value.toLowerCase())).map(t=>`<label style="display:block;padding:8px"><input type="checkbox" data-pick-tournament="${esc(t.id)}" ${selected.has(t.id)?'checked':''}> ${esc(t.name)}</label>`).join('');$('groupTournamentChoices').querySelectorAll('[data-pick-tournament]').forEach(b=>b.onchange=()=>{const t=tournaments.find(t=>t.id===b.dataset.pickTournament);if(b.checked)selected.set(t.id,t.name);else selected.delete(t.id);summary();});};
 $('groupTournamentSearch').oninput=render;
 $('groupCountry').onchange=async()=>{const current=++sequence,country=$('groupCountry').value;tournaments=[];loadedCountry='';render();if(!country)return;try{const d=await api('/api/center/competitions?'+new URLSearchParams({kind:'tournament',parent:country}));if(current!==sequence||!$('dialog').open)return;tournaments=d.items;loadedCountry=country;render();}catch(e){if(current===sequence){$('dialogMessage').hidden=false;$('dialogMessage').textContent=e.message;}}};summary();
 bindForm('tournamentGroupForm',async f=>{await api('/api/center/competition-groups','POST',{name:f.get('name'),sportId,tournamentIds:[...selected.keys()]});$('dialog').close();notice('Tournament Group u krijua.');await renderRoute();});
}

let platformAlertSnapshot={unread:0,alerts:[]};
function paintPlatformAlerts(){
 const banner=$('platformAlertBanner');if(!banner)return;
 banner.hidden=!platformAlertSnapshot.unread;
 banner.innerHTML='<a href="#/notifications">'+esc(platformAlertSnapshot.unread)+' probleme kërkojnë vëmendje · Shiko njoftimet</a>';
 const nav=document.querySelector('[data-nav="notifications"] span');if(nav)nav.textContent='Njoftime'+(platformAlertSnapshot.unread?' ('+platformAlertSnapshot.unread+')':'');
 if(currentRoute.split('?')[0]==='notifications')drawPlatformNotifications();
}
function drawPlatformNotifications(){
 const target=$('platformAlertRows');if(!target)return;
 target.innerHTML=table(platformAlertSnapshot.alerts,[['KOHA',a=>esc(date(a.updated_at))],['PROBLEMI',a=>'<strong>'+esc(a.title)+'</strong><div class="subline">'+esc(a.code)+' · '+number(a.occurrences)+' përsëritje të regjistruara</div>'],['DETAJET',a=>{let d={};try{d=JSON.parse(a.details);}catch{}return (d.betId?'<a href="#/ticket/'+Number(d.betId)+'">Bileta #'+Number(d.betId)+'</a><br>':'')+'<span>'+esc(Object.entries(d).filter(([k])=>k!=='betId').map(([k,v])=>k+': '+(typeof v==='object'?JSON.stringify(v):v)).join(' · '))+'</span>';}],['STATUSI',a=>a.acknowledged_at?(a.details.includes('resolvedAt')?'U zgjidh automatikisht më ':'U pa më ')+esc(date(a.acknowledged_at)):'<button class="button" data-ack-alert="'+a.id+'">Shëno si të parë</button>'],['VEPRIME',a=>'<button type="button" class="button danger" data-delete-alert="'+a.id+'">Fshi</button>']]);
 target.querySelectorAll('[data-delete-alert]').forEach(b=>b.onclick=async()=>{b.disabled=true;try{await api('/api/center/alerts/'+b.dataset.deleteAlert+'/delete','POST',{});platformAlertSnapshot=await api('/api/center/alerts');paintPlatformAlerts();}catch(e){notice(e.message,true);b.disabled=false;}});
 target.querySelectorAll('[data-ack-alert]').forEach(b=>b.onclick=async()=>{b.disabled=true;try{await api('/api/center/alerts/'+b.dataset.ackAlert+'/acknowledge','POST',{});platformAlertSnapshot=await api('/api/center/alerts');paintPlatformAlerts();}catch(e){notice(e.message,true);b.disabled=false;}});
}
async function platformNotificationsPage(ctx){const data=await ctx.get('/api/center/alerts');if(!ctx.valid())return;platformAlertSnapshot=data;ctx.commit(panel('Njoftimet','Shënimi si i parë nuk e zgjidh problemin. Një problem që vazhdon do të njoftohet sërish. Shfaqen 200 problemet më të fundit.','<div id="platformAlertRows"></div>'));paintPlatformAlerts();}
async function startPlatformAlerts(){
 const banner=document.createElement('div');banner.id='platformAlertBanner';banner.className='platform-alert-banner';banner.setAttribute('role','status');banner.setAttribute('aria-live','polite');banner.hidden=true;document.body.append(banner);
 let stopped=false,retry;const controller=new AbortController();window.addEventListener('pagehide',()=>{stopped=true;clearTimeout(retry);controller.abort();},{once:true});
 async function watch(){
  try{const response=await fetch('/api/center/alerts/stream',{headers:{Authorization:'Bearer '+sessionToken},signal:controller.signal});
   if(response.status===401||response.status===403){stopped=true;banner.hidden=false;banner.textContent='Lidhja e njoftimeve u ndërpre: kërkohet hyrje e vlefshme e Qendrës.';return;}
   if(!response.ok)throw Error('Stream unavailable');
   const reader=response.body.getReader(),decoder=new TextDecoder();let buffer='';
   while(!stopped){const {done,value}=await reader.read();if(done)break;buffer+=decoder.decode(value,{stream:true});let end;while((end=buffer.indexOf('\n\n'))>=0){const frame=buffer.slice(0,end);buffer=buffer.slice(end+2);const line=frame.split('\n').find(l=>l.startsWith('data: '));if(line){platformAlertSnapshot=JSON.parse(line.slice(6));paintPlatformAlerts();}}}
  }catch(e){if(stopped)return;}
  if(!stopped){banner.hidden=false;banner.textContent='Lidhja e njoftimeve po rilidhet…';retry=setTimeout(watch,3000);}
 }
 watch();
}

document.addEventListener('click',async e=>{
 const button=e.target.closest('[data-selection-status]');if(!button)return;e.preventDefault();e.stopPropagation();
 const group=button.closest('.selection-status-buttons');if(group.dataset.busy)return;group.dataset.busy='1';group.querySelectorAll('button').forEach(b=>b.disabled=true);
 const route=currentRoute,scroll=window.scrollY;
 try{await api('/api/operator/tickets/'+button.dataset.betId+'/selections/'+button.dataset.selectionId+'/status','POST',{status:button.dataset.selectionStatus});if(currentRoute===route){await renderRoute();window.scrollTo(0,scroll);notice('Rezultati i përzgjedhjes u përditësua.');}}
 catch(error){notice(error.message,true);}finally{delete group.dataset.busy;group.querySelectorAll('button').forEach(b=>b.disabled=false);}
},true);

// Casino (GSDeluxe transfer wallet). 'review' sessions are never settled automatically:
// the center checks the GSDeluxe admin history and confirms the amount to return.
const casinoStatus={opening:['Duke hapur','pending'],active:['Në lojë','accepted'],closing:['Duke u kthyer','pending'],closed:['Mbyllur','active'],failed:['Dështuar','cancelled'],review:['Për verifikim','blocked']};
// key 'poker': the same transfer sessions for klorpoker under /api/center/poker.
async function casinoPage(ctx,key='casino'){
 const poker=key==='poker',label=poker?'Poker':'Casino',provider=poker?'klorpoker':'GSDeluxe',base='/api/center/'+key;
 const d=await ctx.get(base+'/sessions'+dateRange());if(!ctx.valid())return;const s=d.summary;
 const disabled=d.enabled?'':`<div class="notice error">${label} nuk është aktive: ${poker?(d.missing?.length?'serveri nuk gjen '+esc(d.missing.join(', '))+'. Kontrollo emrat te Coolify (Runtime: Available in the container) dhe bëj Restart.':'POKER_ENABLED=false.'):'mungojnë kredencialet GSDeluxe ose GSD_ENABLED=false.'}</div>`;
 if(d.mode==='seamless'){
  const kind={BET:['Bast','pending'],WIN:['Fitim','active'],REFUND:['Rimbursim','cancelled']};
  ctx.commit(`${periodBar()}${disabled}<div class="metrics">${metric('Baste',money(s.bets),number(s.transactions)+' transaksione','wallet')}${metric('Fitime',money(s.wins),number(s.players)+' lojtarë','wallet')}${metric('Rimbursime',money(s.refunds),'Raunde të anuluara','audit')}${metric('GGR casino',money(s.ggr),'Baste − fitime − rimbursime','chart',true)}</div>`+
   panel('Transaksionet','500 transaksionet më të fundit nga GSDeluxe për periudhën.',table(d.transactions,[['GSDELUXE ID / KOHA',r=>`<strong>#${r.provider_tx_id}</strong><span class="subline">${esc(date(r.created_at))}</span>`],['LOJTARI',r=>`<a href="#/account/${r.user_id}/profile">${esc(r.username)}</a>`],['LOJA / RAUNDI',r=>`#${esc(r.game_id)}<span class="subline">Raundi ${esc(r.round_id)}${Number(r.round_finished)?' · mbyllur':''}</span>`],['LLOJI',r=>{const [label,cls]=kind[r.type]||[r.type,''];return `<span class="badge ${cls}"><i class="status-dot"></i>${esc(label)}</span>`;}],['SHUMA',r=>`<strong class="${r.amount_cents>=0?'positive':'negative'}">${r.amount_cents>0?'+':''}${money(Number(r.amount_cents)/100)}</strong>`],['BALANCA PAS',r=>money(r.balance_after)]])));
  bindPeriod();return;
 }
 const status=v=>{const [label,kind]=casinoStatus[v]||[v,''];return `<span class="badge ${kind}"><i class="status-dot"></i>${esc(label)}</span>`;};
 const actions=r=>r.status==='review'?button('Zgjidh','casino-resolve:'+r.id,'primary'):['opening','active','closing'].includes(r.status)?button('Riprovo kthimin','casino-retry:'+r.id):'';
 ctx.commit(`${periodBar()}${disabled}<div class="metrics">${metric('Dërguar në lojë',money(s.sent),'Seanca të mbyllura','wallet')}${metric('Kthyer nga loja',money(s.returned),'Seanca të mbyllura','wallet')}${metric('GGR '+label.toLowerCase(),money(s.ggr),'Dërguar − kthyer','chart',true)}${metric('Për verifikim',number(s.review),number(s.open)+' seanca të hapura','audit')}</div>`+
  panel('Seancat','500 seancat më të fundit për periudhën.',table(d.sessions,[['ID / HAPUR',r=>`<strong>#${r.id}</strong><span class="subline">${esc(date(r.opened_at))}</span>`],['LOJTARI',r=>`<a href="#/account/${r.user_id}/profile">${esc(r.username)}</a>`],['LOJA',r=>esc(r.game_name||'#'+(r.game_id||'—'))],['DËRGUAR',r=>money(Number(r.amount_cents)/100)],['KTHYER',r=>r.returned_cents==null?'—':money(Number(r.returned_cents)/100)],['STATUSI',r=>status(r.status)+(r.error?`<span class="subline">${esc(r.error)}</span>`:'')],['',actions]])));
 bindPeriod();
 $('content').onclick=async e=>{const b=e.target.closest('[data-action^="casino-"]');if(!b)return;const [action,id]=b.dataset.action.split(':');const row=d.sessions.find(r=>String(r.id)===id);
  try{
   if(action==='casino-retry'){b.disabled=true;await api(`${base}/sessions/${id}/retry`,'POST',{});notice('Kthimi u riprovua.');return renderRoute();}
   b.disabled=true;let held='nuk mund të lexohet';try{const p=await api(`${base}/sessions/${id}/provider`);held=p.estimatedEur==null?p.providerCredit+' kredite':money(p.estimatedEur)+' ('+p.providerCredit+' kredite)';}catch(_){}finally{b.disabled=false;}
   showDialog('Zgjidh seancën #'+id,`<p>Lojtari <strong>${esc(row.username)}</strong> · dërguar ${money(Number(row.amount_cents)/100)}.</p><p>${esc(row.error||'')}</p><p>Krediti aktual te ${provider}: <strong>${esc(held)}</strong>. Kontrolloni historikun në faqen Admin të ${provider} dhe vendosni shumën që i kthehet lojtarit. Krediti i mbetur te ${provider} tërhiqet automatikisht.</p><form id="casinoResolve" class="form"><label>Shuma për t'u kthyer (EUR)<input name="amount" type="number" min="0" step="0.01" required></label><button class="button primary">Konfirmo</button></form>`,label.toUpperCase());
   bindForm('casinoResolve',async f=>{await api(`${base}/sessions/${id}/resolve`,'POST',{amount:Number(f.get('amount'))});$('dialog').close();notice('Seanca u zgjidh.');await renderRoute();});
  }catch(error){b.disabled=false;notice(error.message,true);}
 };
}
