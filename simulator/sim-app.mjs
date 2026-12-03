import {liveFor,liveView,liveCommand,saveLiveConfig,finishLive} from './company-live.mjs?v=14';
import {companyView} from './company.mjs?v=13';
import {workstationIds,stationFor,stationCommand,stationSave,stationCheck,createStation} from './workstations.mjs?v=13';
import {ranks,scenarios,key as careerKey,readCareer,rankOf,completeCase,careerView,skillProgress} from './career.mjs?v=14';
import {lessons,related,viewAcademy,statusFor,searchLessons} from './academy.mjs?v=14';
import {tickets,docs,simTools,REPORT_CONF,SCRIPT_PATH} from './sim-data.mjs';
import {SIM_KEY,blankSim,readSim,activeWorld,createWorld,saveFile,controlService,simRequest,runReport,resolveTicket} from './sim-engine.mjs?v=7';
import {execSimShell,simHelp} from './sim-shell.mjs';
import {escSim,simIcon,viewHelpdesk,attachmentSVG,viewAttachment,viewDocs,docResults,viewShell,viewFiles,viewServers,viewLogs,viewLogLines,viewEditor,viewBrowser} from './sim-view.mjs';

const simMain=document.querySelector('#content');
const toolNav=document.querySelector('#tool-nav');
const simDialog=document.querySelector('#sim-dialog');
const dialogContent=document.querySelector('#sim-dialog-content');
const simStatus=document.querySelector('#save-status');
let sim=blankSim(), canSave=true, feedback=null;
const viewStart=()=>({level:'all',doc:null,docQuery:'',file:REPORT_CONF,logService:'all',logLevel:'all',drafts:{},actor:null,urlDraft:null,shellIndex:null});
let prefs=viewStart();
try{sim=readSim(localStorage.getItem(SIM_KEY));}catch{canSave=false;}
const workspaceTools=[['desk','Рабочая смена','monitor'],...simTools.slice(0,2),['academy','Академия','academy'],...simTools.slice(2),['career','Карьера','career'],['company','Компания','server'],['profile','Профиль','user']];
let career=readCareer(null);try{career=readCareer(localStorage.getItem(careerKey));localStorage.setItem(careerKey,JSON.stringify(career));}catch{}
let liveState={mode:'terminal',reply:''};
let careerState={id:null,evidence:false,reference:false,draft:{},station:{}};
function saveCareer(){try{localStorage.setItem(careerKey,JSON.stringify(career));}catch{}}
let academy={id:null,query:'',values:{},result:null,answer:null};
let study={};try{const p=JSON.parse(localStorage.getItem('praktika-academy-v1')||'{}');if(p&&typeof p==='object'&&!Array.isArray(p))study=p;}catch{}
function recordStudy(id,patch){study[id]={...study[id],...patch};try{localStorage.setItem('praktika-academy-v1',JSON.stringify(study));}catch{}}
function openLesson(id){if(!lessons.some(x=>x.id===id))return;academy={id,query:'',values:{},result:null,answer:null,returnTo:['career','company'].includes(toolName())?toolName():academy.returnTo||'helpdesk'};recordStudy(id,{read:true});feedback=null;go('academy');}
let notes={};try{notes=JSON.parse(localStorage.getItem('praktika-desk-notes-v1')||'{}')||{};}catch{}
const toolName=()=>{
 const raw=location.hash.slice(1);
 return workspaceTools.some(t=>t[0]===raw)?raw:'helpdesk';
};
let openTabs=['helpdesk'], terminalOpen=false, caseOpen=true;
const currentTicket=()=>tickets.find(t=>t.id===sim.active);
function saveSim(){
 if(canSave){try{localStorage.setItem(SIM_KEY,JSON.stringify(sim));simStatus.textContent='Сохранено в браузере';simStatus.dataset.ok='true';return;}catch{canSave=false;}}
 simStatus.textContent='Состояние только в этой вкладке';simStatus.dataset.ok='false';
}
if(!canSave)saveSim();
function profileView(w){
 const done=tickets.filter(t=>sim.worlds[t.id]?.closed).length;
 const rank=ranks[rankOf(career)];
 return `<header class="page-head"><h1>Профиль специалиста</h1><p class="lede">Твой карьерный прогресс в учебной компании.</p></header><section class="card sim-panel"><h2>${rank}</h2><p>Закрыто заявок прежнего стенда: ${done} / ${tickets.length}</p><p>Карьерных сценариев: ${scenarios.filter(x=>career.cases[x.id]?.closed).length} / ${scenarios.length}</p><a class="primary" href="#career">Открыть карьеру</a><progress value="${done}" max="${tickets.length}"></progress><p>Осталось обращений: ${tickets.length-done}</p></section><section class="card sim-panel profile-resources"><h2>Практические навыки</h2><p class="fine">Закрытые сценарии показывают охват программы. Отдельно учитываются решения, подтверждённые состоянием интерактивного стенда; прежние результаты сохраняются без пересчёта.</p><div class="academy-progress">${skillProgress(career).map(x=>`<div><div><strong>${escSim(x.skill)}</strong><p class="fine">На стенде: ${x.practical}</p></div><div><progress value="${x.done}" max="${x.total}" aria-label="${escSim(x.skill)}"></progress><span>${x.done}/${x.total}</span></div></div>`).join('')}</div></section><section class="card sim-panel profile-resources"><h2>Учебные материалы</h2><div class="actions"><a class="primary" href="#academy">Академия</a><a class="secondary" href="learn.html">Справочник</a><a class="secondary" href="practice.html">Банк задач</a></div></section><section class="card sim-panel profile-resources"><h2>База знаний</h2><p class="fine">«Применено» означает, что тема изучена и связанная заявка закрыта, а не независимую проверку квалификации.</p><div class="academy-progress">${lessons.map(l=>`<div><button class="doc-link" data-academy="${l.id}">${escSim(l.title)}</button><span>${escSim(statusFor(l.id,study,sim.worlds))}</span></div>`).join('')}</div></section>`;
}
function deskView(w){return viewHelpdesk(sim,w,prefs);}
const panelFor={desk:deskView,profile:profileView,academy:()=>viewAcademy(academy,study,sim.worlds),career:()=>careerView(career,careerState),company:()=>liveView(liveFor(career),liveState)+companyView(career,scenarios,rankOf(career)),
 helpdesk:w=>viewHelpdesk(sim,w,prefs),docs:()=>viewDocs(prefs),shell:w=>viewShell(w),
 files:w=>viewFiles(w,prefs),servers:w=>viewServers(w),logs:w=>viewLogs(w,prefs),
 editor:w=>viewEditor(w,prefs),browser:w=>viewBrowser(w,prefs)
};
function renderSim({focus=false}={}){
 const tool=toolName(),t=currentTicket(),w=activeWorld(sim);
 document.title='PRAKTIKA | '+workspaceTools.find(x=>x[0]===tool)[1];
 const done=tickets.filter(x=>sim.worlds[x.id]?.closed).length;
 document.querySelector('#open-ticket').textContent='PRAKTIKA';
 document.querySelector('#profile-link').textContent=ranks[rankOf(career)]+' · '+scenarios.filter(x=>career.cases[x.id]?.closed).length+'/'+scenarios.length;
 document.querySelector('#open-ticket').title=t.subject;
 toolNav.innerHTML='<p class="nav-label">РАБОЧЕЕ МЕСТО</p>'+workspaceTools.filter(x=>x[0]!=='desk'&&x[0]!=='profile').map(([id,label,icon])=>`<a href="#${id}" title="${escSim(label)}" aria-label="${escSim(label)}"${id===tool?' aria-current="page"':''}>${simIcon(icon)}<span>${label}</span></a>`).join('');
 const learnLink=`<a class="os-academy-link" href="#academy" title="Поиск общих технических знаний">${simIcon('academy')} Академия</a>`;
 const message=feedback?`<p class="sim-notice ${feedback.ok?'':'is-error'}" role="status">${escSim(feedback.text)}</p>`:'';
 if(!openTabs.includes(tool))openTabs.push(tool);
 const tabs=`<div class="os-tabs" aria-label="Открытые приложения">${openTabs.map(id=>{const [,label,icon]=workspaceTools.find(x=>x[0]===id);return `<div class="os-tab ${id===tool?'active':''}"><a href="#${id}" ${id===tool?'aria-current="page"':''}>${simIcon(icon)}${escSim(label)}</a>${id!=='helpdesk'?`<button data-action="close-tab" data-tab="${id}" aria-label="Закрыть ${escSim(label)}">×</button>`:''}</div>`;}).join('')}</div>`;
 const showCase=caseOpen&&!(tool==='academy'&&['career','company'].includes(academy.returnTo))&&tool!=='helpdesk'&&tool!=='desk'&&tool!=='profile'&&tool!=='career'&&tool!=='company';
 const showTerminal=terminalOpen&&!(tool==='academy'&&['career','company'].includes(academy.returnTo))&&tool!=='shell'&&tool!=='profile'&&tool!=='career'&&tool!=='company';
 const casePane=showCase?`<aside class="os-case"><div class="os-panelbar"><strong>ПЕРЕПИСКА · ${escSim(t.number)}</strong><button data-action="toggle-case" aria-label="Скрыть заявку">×</button></div><div class="os-case-body"><p class="eyebrow">${escSim(t.team)}</p><h2>${escSim(t.subject)}</h2><div class="sender-row"><span class="sender-avatar">${escSim(t.sender.split(' ').map(m=>m[0]).join(''))}</span><strong>${escSim(t.sender)}</strong></div><p class="os-bubble message-text">${escSim(t.body)}</p><button class="secondary attach-link" data-action="attachment">${simIcon('clip')} Вложение</button>${w.closed?`<p class="os-closed">Заявка закрыта</p><p class="message-text">${escSim(w.reply)}</p>`:`<form id="close-form" class="os-reply"><label for="ticket-reply">Ответ сотруднику</label><textarea id="ticket-reply" name="reply" maxlength="5000" placeholder="Напиши ответ…">${escSim(w.reply)}</textarea><button class="primary" type="submit">Ответить и закрыть</button></form>`}<details><summary>Рабочий блокнот</summary><label class="sr-only" for="desk-note">Заметки</label><textarea id="desk-note" maxlength="5000">${escSim(notes[t.id]??'')}</textarea></details><a class="os-link" href="#helpdesk">Открыть полную заявку →</a><a class="os-link" href="#academy">Нужно изучить тему? →</a></div></aside>`:'';
 const terminalPane=showTerminal?`<section class="os-terminal"><div class="os-panelbar"><strong>ТЕРМИНАЛ / LINUX</strong><div><a href="#shell" title="Открыть терминал">↗</a><button data-action="toggle-terminal" aria-label="Свернуть терминал">−</button></div></div>${viewShell(w).slice(viewShell(w).indexOf('</header>')+9)}</section>`:'';
 simMain.innerHTML=tabs+`<div class="os-commandbar"><span>${['profile','career','company'].includes(tool)?'':escSim(t.number)+' · '+escSim(t.subject)}</span>${learnLink}${['career','company'].includes(tool)?'':`<button data-action="toggle-terminal" aria-pressed="${terminalOpen}">${simIcon('terminal')} Терминал</button><button data-action="toggle-case" aria-pressed="${caseOpen}">${simIcon('inbox')} Заявка</button>`}</div><div class="os-layout ${showCase?'with-case':''}"><div class="os-center"><section class="os-document">${message+panelFor[tool](w)}</section>${terminalPane}</div>${casePane}</div>`;
 if(focus){window.scrollTo(0,0);simMain.focus({preventScroll:true});}
 const output=simMain.querySelector('#terminal-output');
 if(output)output.scrollTop=output.scrollHeight;
}
function go(tool){
 if(toolName()===tool){renderSim({focus:true});return;}
 location.hash=tool;
}
const flash=(x)=>{feedback=x;renderSim();};
function download(name,mime,contents){
 const url=URL.createObjectURL(new Blob([contents],{type:mime}));
 const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
}
toolNav.addEventListener('click',()=>{feedback=null;});
window.addEventListener('hashchange',e=>{if(toolName()==='academy'){const from=e.oldURL.split('#').at(-1);academy.returnTo=['career','company'].includes(from)?from:'helpdesk';}renderSim({focus:true});});
document.querySelector('.skip').addEventListener('click',e=>{e.preventDefault();simMain.focus();simMain.scrollIntoView();});
simMain.addEventListener('click',e=>{
 const b=e.target.closest('button');
 if(!b)return;
 const w=activeWorld(sim),t=currentTicket();
 if(b.dataset.ticket){
  const next=tickets.find(x=>x.id===b.dataset.ticket);
  if(!next)return;
  if(sim.active!==next.id){sim.active=next.id;prefs=viewStart();}
  activeWorld(sim);feedback=null;saveSim();go('helpdesk');return;
 }
 if(b.dataset.career||b.dataset.companyCase){const task=scenarios.find(x=>x.id===(b.dataset.career||b.dataset.companyCase));if(!task||task.rank>rankOf(career))return;careerState={id:task.id,evidence:false,reference:false,draft:{},station:{}};feedback=null;go('career');return;}
 if(b.dataset.liveMode){liveState.mode=b.dataset.liveMode;renderSim();return;}
 if(b.dataset.stationMode){careerState.station.mode=b.dataset.stationMode;renderSim();return;}
 if(b.dataset.stationFile){careerState.station.file=b.dataset.stationFile;delete careerState.station.fileDraft;renderSim();return;}
 if(b.dataset.academy){openLesson(b.dataset.academy);return;}
 if(b.dataset.doc){if(!docs.some(d=>d.id===b.dataset.doc))return;prefs.doc=b.dataset.doc;simMain.querySelector('#doc-results').innerHTML=docResults(prefs);return;}
 if(b.dataset.file){prefs.file=b.dataset.file;feedback=null;renderSim();return;}
 if(b.dataset.control){
  const x=controlService(w,b.dataset.unit,b.dataset.control);
  saveSim();flash(x);return;
 }
 switch(b.dataset.action){
  case 'station-reset':{if(!careerState.id||career.cases[careerState.id]?.closed)break;const fresh=createStation(careerState.id);if(!fresh)break;if(!window.confirm('Сбросить изменения только этого учебного стенда?'))break;career.stations[careerState.id]=fresh;careerState.station={};feedback=null;saveCareer();renderSim();break;}
  case 'station-check':{const st=stationFor(career,careerState.id);if(st){careerState.station.result=stationCheck(careerState.id,st);saveCareer();renderSim();}break;}
  case 'career-evidence':careerState.evidence=!careerState.evidence;renderSim();break;
  case 'career-reference':careerState.reference=!careerState.reference;renderSim();break;
  case 'close-tab':{
   const id=b.dataset.tab;openTabs=openTabs.filter(x=>x!==id);
   if(toolName()===id)go(openTabs.at(-1)||'helpdesk');else renderSim();break;
  }
  case 'toggle-terminal':if(toolName()==='shell'||toolName()==='profile'){terminalOpen=true;go('helpdesk');}else{terminalOpen=!terminalOpen;renderSim();}break;
  case 'toggle-case':if(['helpdesk','desk','profile'].includes(toolName())){caseOpen=true;go('docs');}else{caseOpen=!caseOpen;renderSim();}break;
  case 'attachment':simDialog.setAttribute('aria-label','Просмотр вложения');dialogContent.innerHTML=viewAttachment(t);simDialog.showModal();break;
  case 'hint':{
   if(w.hints>=t.hints.length)return;
   w.hints++;saveSim();feedback=null;renderSim();
   simMain.querySelector('.hint-list li:last-child')?.scrollIntoView({block:'nearest'});
   break;
  }
  case 'shell-help':w.terminal.push({cwd:w.cwd,command:'help',text:simHelp});w.terminal=w.terminal.slice(-80);saveSim();renderSim();simMain.querySelector('#shell-command')?.focus();break;
  case 'syntax-doc':prefs.doc='language';prefs.docQuery='';feedback=null;go('docs');break;
  case 'reset-ticket':
   simDialog.setAttribute('aria-label','Начать заявку заново');
   dialogContent.innerHTML='<div class="dialog-top"><h2>Начать заявку заново?</h2><form method="dialog"><button class="secondary">Отмена</button></form></div><p>Ответ, внесённые изменения и журнал только этой заявки будут сброшены. Остальные заявки сохранятся.</p><button class="primary" data-action="confirm-reset">Сбросить эту заявку</button>';
   simDialog.showModal();break;
 }
});
simDialog.addEventListener('click',e=>{
 const b=e.target.closest('button[data-action]');
 if(!b)return;
 const t=currentTicket(),a=t.attachment;
 switch(b.dataset.action){
  case 'open-attachment-url':
   if(a.kind!=='browser')return;
   simDialog.close();prefs.urlDraft=a.url;feedback=null;go('browser');break;
  case 'download-attachment':
   if(a.kind==='browser')download(t.number+'-вложение.svg','image/svg+xml',attachmentSVG(t));
   else download(a.name,'text/plain;charset=utf-8',a.text);
   break;
  case 'confirm-reset':
   sim.worlds[t.id]=createWorld(t.id);prefs=viewStart();simDialog.close();saveSim();flash({ok:true,text:'Заявка возвращена к исходному состоянию.'});
   break;
 }
});
simMain.addEventListener('input',e=>{
 const input=e.target, w=activeWorld(sim);
 if(input.id==='live-source')liveState.configDraft=input.value;
 if(input.id==='live-reply')liveState.reply=input.value;
 if(input.id==='station-source')careerState.station.fileDraft=input.value;
 if(input.form?.id==='career-form')careerState.draft[input.name]=input.value;
 if(input.id==='desk-note'){notes[w.id]=input.value;try{localStorage.setItem('praktika-desk-notes-v1',JSON.stringify(notes));}catch{};}
 if(input.id==='ticket-reply'){w.reply=input.value;saveSim();}
 if(input.name==='body'&&input.form?.id==='file-form')prefs.drafts[prefs.file]=input.value;
 if(input.name==='body'&&input.form?.id==='editor-form')prefs.drafts[SCRIPT_PATH]=input.value;
 if(input.id==='browser-url')prefs.urlDraft=input.value;
 if(input.id==='docs-query'){prefs.docQuery=input.value;simMain.querySelector('#doc-results').innerHTML=docResults(prefs);}
});
simMain.addEventListener('change',e=>{
 const input=e.target;
 if(input.id==='level-select'){prefs.level=input.value;renderSim();simMain.querySelector('#level-select')?.focus();}
 if(input.id==='browser-actor')prefs.actor=input.value;
 if(input.id==='log-service'||input.id==='log-level'){
  if(input.id==='log-service')prefs.logService=input.value;else prefs.logLevel=input.value;
  simMain.querySelector('#log-lines').innerHTML=viewLogLines(activeWorld(sim),prefs);
 }
});
simMain.addEventListener('keydown',e=>{
 if(e.target.id!=='shell-command'||!['ArrowUp','ArrowDown'].includes(e.key))return;
 const rec=activeWorld(sim).terminal;
 if(!rec.length)return;
 const offset=e.key==='ArrowUp'?-1:1;
 prefs.shellIndex=Math.max(0,Math.min(rec.length,(prefs.shellIndex??rec.length)+offset));
 e.preventDefault();e.target.value=rec[prefs.shellIndex]?.command??'';
});
simMain.addEventListener('submit',e=>{
 const f=e.target;if(!f.matches('form'))return;e.preventDefault();
 const w=activeWorld(sim),data=new FormData(f);
 switch(f.id){
  case 'live-browser':{const zone=data.get('zone'),operation=data.get('operation');if(!['office','guest'].includes(zone)||!['home','read','save'].includes(operation))break;liveState.zone=zone;liveState.operation=operation;liveState.browserResult=liveCommand(liveFor(career),operation==='home'?(zone==='office'?'curl http://portal.office.test':'portalctl test guest home'):'portalctl test '+zone+' '+operation);saveCareer();feedback=null;renderSim();break;}
  case 'live-command':{liveCommand(liveFor(career),data.get('command'));delete liveState.configDraft;delete liveState.browserResult;saveCareer();feedback=null;renderSim();const output=simMain.querySelector('#live-output');if(output)output.scrollTop=output.scrollHeight;simMain.querySelector('#live-input')?.focus();break;}
  case 'live-config':{const result=saveLiveConfig(liveFor(career),String(data.get('body')));if(result.ok){delete liveState.configDraft;delete liveState.browserResult;}saveCareer();flash(result);break;}
  case 'live-finish':{const result=finishLive(liveFor(career),data.get('reply'));if(result.ok)liveState={mode:'terminal',reply:''};saveCareer();flash(result);break;}
  case 'station-command':{const st=stationFor(career,careerState.id);if(st){stationCommand(careerState.id,st,data.get('command'));delete careerState.station.fileDraft;careerState.station.result=null;saveCareer();renderSim();const output=simMain.querySelector('#station-output');if(output)output.scrollTop=output.scrollHeight;simMain.querySelector('#station-input')?.focus();}break;}
  case 'station-file':{const st=stationFor(career,careerState.id);if(st){const result=stationSave(careerState.id,st,String(data.get('path')),String(data.get('body')));if(result.ok){delete careerState.station.fileDraft;careerState.station.result=null;}saveCareer();flash(result);}break;}
  case 'career-form':{const values=Object.fromEntries(data);const result=completeCase(career,careerState.id,values,values.reply);saveCareer();flash(result);break;}
  case 'academy-search':{academy.query=String(data.get('query')||'').trim();const hits=searchLessons(academy.query);if(!hits.some(x=>x.id===academy.id)){academy.id=null;academy.values={};academy.result=null;academy.answer=null;}renderSim();simMain.querySelector('#academy-query')?.focus();break;}
  case 'academy-lab':{const l=lessons.find(x=>x.id===academy.id);if(!l)break;const values=Object.fromEntries(l.lab.fields.map(([key,label,options])=>[key,options.includes(data.get(key))?data.get(key):options[0]]));academy.values=values;academy.result=l.lab.run(values);recordStudy(l.id,{read:true,lab:true});renderSim();break;}
  case 'academy-check':{const l=lessons.find(x=>x.id===academy.id);if(!l||data.get('answer')===null)break;const n=Number(data.get('answer'));if(!Number.isInteger(n)||n<0||n>=l.check.opts.length)break;academy.answer=n;if(n===l.check.correct)recordStudy(l.id,{read:true,checked:true});renderSim();break;}
  case 'close-form':{
   w.reply=String(data.get('reply')||'').slice(0,5000);
   const answer=resolveTicket(w,w.reply);saveSim();flash(answer);
   simMain.querySelector('.sim-notice')?.scrollIntoView({block:'nearest'});break;
  }
  case 'docs-form':
   prefs.docQuery=String(data.get('query')||'');simMain.querySelector('#doc-results').innerHTML=docResults(prefs);break;
  case 'shell-form':{
   const command=String(data.get('command')||'').trim();
   if(!command){simMain.querySelector('#shell-command')?.focus();return;}
   const cwd=w.cwd,out=execSimShell(w,command);
   if(out.clear)w.terminal=[];else{w.terminal.push({cwd,command,text:out.text});w.terminal=w.terminal.slice(-80);}
   prefs.shellIndex=null;feedback=null;saveSim();
   if(out.tool){if(out.file)prefs.file=out.file;go(out.tool);}
   else{renderSim();simMain.querySelector('#shell-command')?.focus();}
   break;
  }
  case 'file-form':{
   const x=saveFile(w,prefs.file,String(data.get('body')||''));
   if(x.ok)delete prefs.drafts[prefs.file];
   saveSim();flash(x);break;
  }
  case 'editor-form':{
   const x=saveFile(w,SCRIPT_PATH,String(data.get('body')||''));
   if(x.ok){delete prefs.drafts[SCRIPT_PATH];if(e.submitter?.value==='run'){runReport(w);x.text='Проверки выполнены. Результаты под редактором.';}}
   saveSim();flash(x);
   if(e.submitter?.value==='run')simMain.querySelector('.test-report')?.scrollIntoView({block:'nearest'});
   break;
  }
  case 'browser-form':{
   const url=String(data.get('url')||''),actor=String(data.get('actor')||'operator');
   if(!url.trim()){flash({ok:false,text:'Укажи адрес страницы.'});return;}
   prefs.actor=actor;w.lastBrowser=simRequest(w,url,actor,'browser');prefs.urlDraft=w.lastBrowser.url;
   feedback=null;saveSim();renderSim();break;
  }
 }
});
renderSim();
