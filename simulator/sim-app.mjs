import {tickets,docs,simTools,REPORT_CONF,SCRIPT_PATH} from './sim-data.mjs';
import {SIM_KEY,blankSim,readSim,activeWorld,createWorld,saveFile,controlService,simRequest,runReport,resolveTicket} from './sim-engine.mjs';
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
const workspaceTools=[['desk','Рабочая смена','monitor'],...simTools];
let notes={};try{notes=JSON.parse(localStorage.getItem('praktika-desk-notes-v1')||'{}')||{};}catch{}
const toolName=()=>{
 const raw=location.hash.slice(1);
 return workspaceTools.some(t=>t[0]===raw)?raw:'desk';
};
let openTabs=['desk','helpdesk'], terminalOpen=true, caseOpen=true;
const currentTicket=()=>tickets.find(t=>t.id===sim.active);
function saveSim(){
 if(canSave){try{localStorage.setItem(SIM_KEY,JSON.stringify(sim));simStatus.textContent='Сохранено в браузере';simStatus.dataset.ok='true';return;}catch{canSave=false;}}
 simStatus.textContent='Состояние только в этой вкладке';simStatus.dataset.ok='false';
}
if(!canSave)saveSim();
function deskView(w){
 const done=tickets.filter(t=>sim.worlds[t.id]?.closed).length;
 const next=tickets.find(t=>!sim.worlds[t.id]?.closed);
 const t=currentTicket();
 const rank=done===tickets.length?'Старший специалист':done>=5?'Специалист':done>=2?'Младший специалист':'Стажёр';
 return `<header class="desk-intro"><div><p class="eyebrow">PRAKTIKA / ВНУТРЕННИЙ ПОРТАЛ</p><h1>Твоя рабочая смена</h1><p>Ты в IT-отделе. Принимай обращения, исследуй проблему и помогай коллегам.</p></div><span class="desk-live">● Учебная среда</span></header>
 <section class="desk-stats" aria-label="Прогресс"><div class="card"><span>Текущая ступень</span><strong>${rank}</strong></div><div class="card"><span>Открытые заявки</span><strong>${tickets.length-done}</strong></div><div class="card"><span>Завершено</span><strong>${done} / ${tickets.length}</strong><progress value="${done}" max="${tickets.length}"></progress></div></section>
 <div class="desk-columns"><section class="card desk-queue"><div class="desk-section"><div><p class="eyebrow">HELPDESK</p><h2>Входящие обращения</h2></div><a href="#helpdesk">Все заявки →</a></div>
 ${tickets.filter(x=>!sim.worlds[x.id]?.closed).map(x=>`<button class="desk-ticket" data-ticket="${escSim(x.id)}"><span class="desk-avatar">${escSim(x.sender.split(' ').map(y=>y[0]).join(''))}</span><span><small>${escSim(x.number)} · ${escSim(x.team)}</small><strong>${escSim(x.subject)}</strong><small>${escSim(x.sender)}</small></span><span class="desk-arrow">→</span></button>`).join('')||'<p class="desk-empty">Все обращения обработаны. Можно повторить любую заявку.</p>'}</section>
 <div class="desk-side"><section class="card desk-focus"><p class="eyebrow">ТЕКУЩАЯ ЗАЯВКА</p><h2>${escSim(t.subject)}</h2><p>${escSim(t.number)} · ${w.closed?'Закрыта':'В работе'}</p><a class="primary" href="#helpdesk">Открыть заявку →</a>${next&&w.closed?`<button class="secondary" data-ticket="${escSim(next.id)}">Следующая открытая</button>`:''}</section>
 <section class="card desk-focus"><p class="eyebrow">РАБОЧИЙ БЛОКНОТ</p><label for="desk-note">Заметки по текущей заявке</label><textarea id="desk-note" maxlength="5000" placeholder="Что уже проверено? Какие есть версии?">${escSim(notes[t.id]??'')}</textarea><small>Сохраняются в этом браузере.</small></section></div></div>
 <section class="desk-tools"><div class="desk-section"><h2>Инструменты отдела</h2></div><div class="desk-tool-grid">${simTools.filter(x=>x[0]!=='helpdesk').map(([id,label,icon])=>`<a class="card desk-tool" href="#${id}">${simIcon(icon)}<strong>${escSim(label)}</strong><small>${({docs:'Поиск внутренних инструкций',shell:'Диагностика Linux',files:'Конфигурации и файлы',servers:'Управление сервисами',logs:'События и мониторинг',editor:'Правки и тесты',browser:'Проверка глазами сотрудника'})[id]}</small></a>`).join('')}</div></section>`;
}
const panelFor={desk:deskView,
 helpdesk:w=>viewHelpdesk(sim,w,prefs),docs:()=>viewDocs(prefs),shell:w=>viewShell(w),
 files:w=>viewFiles(w,prefs),servers:w=>viewServers(w),logs:w=>viewLogs(w,prefs),
 editor:w=>viewEditor(w,prefs),browser:w=>viewBrowser(w,prefs)
};
function renderSim({focus=false}={}){
 const tool=toolName(),t=currentTicket(),w=activeWorld(sim);
 document.title='PRAKTIKA | '+workspaceTools.find(x=>x[0]===tool)[1];
 document.querySelector('#open-ticket').textContent=t.number+' · '+t.subject;
 document.querySelector('#open-ticket').title=t.subject;
 toolNav.innerHTML='<p class="nav-label">РАБОЧЕЕ МЕСТО</p>'+workspaceTools.map(([id,label,icon])=>`<a href="#${id}"${id===tool?' aria-current="page"':''}>${simIcon(icon)}<span>${label}</span></a>`).join('');
 const message=feedback?`<p class="sim-notice ${feedback.ok?'':'is-error'}" role="status">${escSim(feedback.text)}</p>`:'';
 if(!openTabs.includes(tool))openTabs.push(tool);
 const tabs=`<div class="os-tabs" aria-label="Открытые приложения">${openTabs.map(id=>{const [,label,icon]=workspaceTools.find(x=>x[0]===id);return `<div class="os-tab ${id===tool?'active':''}"><a href="#${id}" ${id===tool?'aria-current="page"':''}>${simIcon(icon)}${escSim(label)}</a>${id!=='desk'?`<button data-action="close-tab" data-tab="${id}" aria-label="Закрыть ${escSim(label)}">×</button>`:''}</div>`;}).join('')}</div>`;
 const showCase=caseOpen&&tool!=='helpdesk'&&tool!=='desk';
 const showTerminal=terminalOpen&&tool!=='shell'&&tool!=='desk';
 const casePane=showCase?`<aside class="os-case"><div class="os-panelbar"><strong>ПЕРЕПИСКА · ${escSim(t.number)}</strong><button data-action="toggle-case" aria-label="Скрыть заявку">×</button></div><div class="os-case-body"><p class="eyebrow">${escSim(t.team)}</p><h2>${escSim(t.subject)}</h2><div class="sender-row"><span class="sender-avatar">${escSim(t.sender.split(' ').map(m=>m[0]).join(''))}</span><strong>${escSim(t.sender)}</strong></div><p class="os-bubble message-text">${escSim(t.body)}</p><button class="secondary attach-link" data-action="attachment">${simIcon('clip')} Вложение</button>${w.closed?`<p class="os-closed">Заявка закрыта</p><p class="message-text">${escSim(w.reply)}</p>`:`<form id="close-form" class="os-reply"><label for="ticket-reply">Ответ сотруднику</label><textarea id="ticket-reply" name="reply" maxlength="5000" placeholder="Напиши ответ…">${escSim(w.reply)}</textarea><button class="primary" type="submit">Ответить и закрыть</button></form>`}<details><summary>Рабочий блокнот</summary><label class="sr-only" for="desk-note">Заметки</label><textarea id="desk-note" maxlength="5000">${escSim(notes[t.id]??'')}</textarea></details><a class="os-link" href="#helpdesk">Открыть полную заявку →</a></div></aside>`:'';
 const terminalPane=showTerminal?`<section class="os-terminal"><div class="os-panelbar"><strong>ТЕРМИНАЛ / LINUX</strong><div><a href="#shell" title="Открыть терминал">↗</a><button data-action="toggle-terminal" aria-label="Свернуть терминал">−</button></div></div>${viewShell(w).replace(/<header[\\s\\S]*?<\\/header>/,'')}</section>`:'';
 simMain.innerHTML=tabs+`<div class="os-commandbar"><span>${escSim(t.number)} · ${escSim(t.subject)}</span><button data-action="toggle-terminal" aria-pressed="${terminalOpen}">${simIcon('terminal')} Терминал</button><button data-action="toggle-case" aria-pressed="${caseOpen}">${simIcon('inbox')} Заявка</button></div><div class="os-layout ${showCase?'with-case':''}"><div class="os-center"><section class="os-document">${message+panelFor[tool](w)}</section>${terminalPane}</div>${casePane}</div>`;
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
window.addEventListener('hashchange',()=>renderSim({focus:true}));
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
 if(b.dataset.doc){if(!docs.some(d=>d.id===b.dataset.doc))return;prefs.doc=b.dataset.doc;simMain.querySelector('#doc-results').innerHTML=docResults(prefs);return;}
 if(b.dataset.file){prefs.file=b.dataset.file;feedback=null;renderSim();return;}
 if(b.dataset.control){
  const x=controlService(w,b.dataset.unit,b.dataset.control);
  saveSim();flash(x);return;
 }
 switch(b.dataset.action){
  case 'close-tab':{
   const id=b.dataset.tab;openTabs=openTabs.filter(x=>x!==id);
   if(toolName()===id)go(openTabs.at(-1)||'desk');else renderSim();break;
  }
  case 'toggle-terminal':terminalOpen=!terminalOpen;renderSim();break;
  case 'toggle-case':caseOpen=!caseOpen;renderSim();break;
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
