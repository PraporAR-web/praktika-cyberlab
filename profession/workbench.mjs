import {blocks, skills, roles, cases} from './content.mjs';
import {KEY,NOTES_LIMIT,IMPORT_LIMIT,emptyState,readState,caseStep,completed,nextStep,journalSummary,parseJournal,mergeJournal} from './state.mjs';
import {worked,projectStages} from './learning.mjs';
import {assignments,caseDirections} from './assignments.mjs';
import {trainingLabs,normalizeLabInput,evaluateLab} from './labs.mjs';
import {renderWorkshop,renderExercise,renderLabResult,renderContactsResult} from './training-view.mjs';
const main=document.querySelector('main');
const saveStatus=document.querySelector('#save-status');
const model={skills,roles,cases,worked,stages:projectStages,labs:trainingLabs};
let pendingImport=null;
let state=emptyState(),storageReady=true;
const esc = s => String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const escList=values=>values.map(v=>`<li>${esc(v)}</li>`).join('');
const caseLink=(id,step)=>`#case/${id}/${step+1}`;
const buttonLink=(title,href,kind='primary')=>`<a class="${kind}" href="${href}">${esc(title)} <span aria-hidden="true">→</span></a>`;
function showSave(text,ok=true) {
 saveStatus.textContent=text;
 saveStatus.dataset.ok=String(ok);
}
try {
 const raw=localStorage.getItem(KEY);
 state=readState(raw,model);
 if(raw)showSave('Состояние восстановлено');
} catch {
 storageReady=false;
 showSave('Сохранение недоступно',false);
}
function change(mutator){
 if(storageReady){
  try{
   state=readState(localStorage.getItem(KEY),model);
  }catch{storageReady=false;}
 }
 mutator(state);
 if(storageReady){
  try{localStorage.setItem(KEY,JSON.stringify(state));showSave('Сохранено в браузере');return;}
  catch{storageReady=false;}
 }
 showSave('Изменения только в этой вкладке',false);
}
const currentTab = view => ['case','lab','cases','exercise'].includes(view)?'workshop':view==='skill'?'map':view;
const nav = view=>document.querySelectorAll('[data-tab]').forEach(a=>{
 if(a.dataset.tab===currentTab(view))a.setAttribute('aria-current','page');
 else a.removeAttribute('aria-current');
});
const head=(kicker,title,sub)=>`<header class="page-head"><p class="eyebrow">${esc(kicker)}</p><h1>${esc(title)}</h1><p class="lede">${esc(sub)}</p></header>`;
const pill=t=>`<span class="tag">${esc(t)}</span>`;
const tagRow=tags=>`<div class="tags">${tags.map(pill).join('')}</div>`;
const counter=(val,label)=>`<div class="counter"><strong>${val}</strong><span>${esc(label)}</span></div>`;

const blockIcons={
 base:'<svg viewBox="0 0 24 24"><path d="m5 7 5 5-5 5m8 0h6"/></svg>',
 build:'<svg viewBox="0 0 24 24"><path d="M5 6h14v11H5zM2 20h20m-13-9 2 2-2 2m4 0h3"/></svg>',
 protect:'<svg viewBox="0 0 24 24"><path d="m12 3 7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6l7-3Z"/><path d="m9 12 2 2 4-4"/></svg>'
};
const progressBar=(value,max,label)=>`<progress value="${value}" max="${max}" aria-label="${esc(label)}"></progress>`;
function desk(){
 const last=state.last, lastCase=cases.find(c=>c.id===last?.id);
 const c=lastCase??cases[0], step=lastCase?last.step:0;
 const known=Object.values(state.verified).filter(Boolean).length;
 const count=cases.filter(x=>completed(state,x)===x.steps.length).length, done=completed(state,c);
 const ticket=String(cases.indexOf(c)+1).padStart(3,'0');
 const t=state.lastView==='skill'?skills.find(s=>s.id===state.lastSkill):null;
 const project=state.lastView==='project';
 const l=trainingLabs.find(x=>x.id===state.lastLab)??trainingLabs[0];
 const showLab=!state.lastLab||state.lastView==='exercise';
 const title=showLab?l.title:project?'Учебный сервис под наблюдением':t?.title??c.title;
 const label=showLab?'Упражнение '+(trainingLabs.indexOf(l)+1)+' из '+trainingLabs.length:project?'Итоговый проект':t?'Учебная тема':'Кейс ИС / '+ticket;
 const subtitle=showLab?l.goal:project?'Собери стенд и пройди приёмку по своим доказательствам.':t?t.summary:last?'Шаг '+(step+1)+' из '+c.steps.length+': '+caseDirections[c.id][step].title:'Проверь, почему не открывается отчёт, и подтверди восстановление.';
 const link=showLab?'#exercise/'+l.id:project?'#project':t?'#skill/'+t.id:caseLink(c.id,step);
 const countProject=projectStages.filter(stage=>state.project[stage.id]).length;
 const started=showLab?!!state.lastLab:project||t||last;
 const labsDone=trainingLabs.filter(x=>state.labs[x.id]?.passed).length;
 return `<header class="page-head desk-head"><h1>Моё обучение</h1><p class="lede">Разработка, эксплуатация и защита информационных систем.</p></header>
 <div class="student-grid">
 <div class="student-main"><section class="section-title"><h2>${started?'Продолжить обучение':'Начать обучение'}</h2></section>
 <article class="card lead-course">
  <div class="lead-visual" aria-hidden="true"><div class="terminal-art"><div class="terminal-bar"><i></i><i></i><i></i><span>praktika / lab</span></div><div class="terminal-screen"><span><em>$</em> curl /health</span><span class="terminal-ok">HTTP 200</span><span><em>$</em> curl /report</span><span class="terminal-warn">проверь ответ <b>_</b></span></div></div></div>
  <div class="lead-info"><span class="tag enrollment">${esc(label)}</span><h2>${esc(title)}</h2>
  <p>${esc(subtitle)}</p>
  <div class="lead-bottom"><span>${showLab?l.type==='browser'?'Прямо в браузере':'На твоём компьютере':project?countProject+' из '+projectStages.length+' критериев':t?'Объяснение и практика':done+' из '+c.steps.length+' проверено'}</span>${buttonLink(started?'Продолжить':'Начать упражнение',link)}</div></div>
 </article>
 <section class="path-strip" aria-labelledby="path-title"><div class="section-title section-row"><h2 id="path-title">Мои направления</h2><a href="#map">Вся карта →</a></div><div class="catalog-list">${blocks.map(b=>{
  const items=skills.filter(k=>k.group===b.id), checked=items.filter(k=>state.verified[k.id]).length;
  return `<a class="card catalog-row" href="#map/${b.id}"><span class="subject-icon" aria-hidden="true">${blockIcons[b.id]}</span><div><h3>${esc(b.title)}</h3><p>${esc(b.summary)}</p></div><span class="course-count">${checked}/${items.length}</span><span class="row-arrow" aria-hidden="true">→</span></a>`;
 }).join('')}</div></section></div>
 <aside class="student-side" aria-label="Прогресс обучения">
  <div class="card progress-panel"><div class="panel-top"><h2>Прогресс</h2><span class="panel-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 20h16M7 17v-6m5 6V7m5 10V4"/></svg></span></div>
  <section><div class="stat-line"><span>Упражнения</span><strong>${labsDone} / ${trainingLabs.length}</strong></div>${progressBar(labsDone,trainingLabs.length,'Упражнения выполнены')}</section>
  <section><div class="stat-line"><span>Навыки</span><strong>${known} / ${skills.length}</strong></div>${progressBar(known,skills.length,'Навыки отмечены самостоятельно')}</section>
  <section><div class="stat-line"><span>Рабочие заявки</span><strong>${count} / ${cases.length}</strong></div>${progressBar(count,cases.length,'Заявки проверены')}</section>
  <p class="fine">Навыки отмечаешь сам. Ответы в заявках проверяет тренажёр.</p></div>
  <div class="card resources-panel"><h2>Учебные материалы</h2><a href="#workshop">Упражнения по порядку <span aria-hidden="true">→</span></a><a href="#cases">Рабочие заявки <span aria-hidden="true">→</span></a><a href="#skill/systems">Начать с основ <span aria-hidden="true">→</span></a><a href="#project">Итоговый проект <span aria-hidden="true">→</span></a><a href="basics.html">Вводные уроки <span aria-hidden="true">→</span></a><a href="practice.html">Банк из 300 задач <span aria-hidden="true">→</span></a><a href="#lab">Локальный учебный API <span aria-hidden="true">→</span></a></div>
 </aside></div>`;
}

function map(group){
 const role=roles.find(r=>r.id===state.role);
 const scoped=group?blocks.filter(b=>b.id===group):blocks;
 return head('КАРТА ПРОФЕССИИ','Справочник по темам','Открывай тему, если хочешь понять, почему работает действие из упражнения. Начать практику можно из раздела «Упражнения».')+
 `<div class="filter" role="group" aria-label="Профессиональное направление">${[['all','Вся карта'],...roles.map(r=>[r.id,r.title])].map(([id,t])=>`<button data-role="${id}" aria-pressed="${state.role===id}">${esc(t)}</button>`).join('')}</div>
 ${role?`<p class="role-summary">${esc(role.text)}</p>`:''}
 ${group?buttonLink('Вся карта','#map','secondary'):''}
 ${scoped.map(b=>{
 const list=skills.filter(s=>s.group===b.id&&(!role||role.skills.includes(s.id)));
 return list.length?`<section class="path-strip"><div class="section-title"><p class="eyebrow">${b.number} / ${esc(b.summary)}</p><h2>${esc(b.title)}</h2></div><div class="grid two">${list.map(s=>`<a class="card skill-card" href="#skill/${s.id}"><span class="tag">${state.verified[s.id]?'Самопроверка отмечена':state.visited[s.id]?'Открывал':'К изучению'}</span><h3>${esc(s.title)}</h3><p>${esc(s.summary)}</p><span class="read-more">Тема и практика →</span></a>`).join('')}</div></section>`:'';
 }).join('')}
 ${group&&role&&!skills.some(s=>s.group===group&&role.skills.includes(s.id))?'<p class="empty">В этом блоке нет тем выбранной роли. Выбери «Вся карта», чтобы показать все навыки.</p>':''}`;
}
function skillView(s){
 const linked=cases.filter(c=>c.skills.includes(s.id)), ex=worked[s.id], task=assignments[s.id];
 const siblings=skills.filter(x=>x.group===s.group);
 const next=siblings[siblings.indexOf(s)+1];
 return `<div class="narrow">${buttonLink('К карте профессии','#map','secondary')}${head(blocks.find(b=>b.id===s.group).title,s.title,s.summary)}
 <section class="card unit assignment" aria-labelledby="task-title">
 <p class="eyebrow">СНАЧАЛА ЗАДАНИЕ</p><h2 id="task-title">${esc(task.title)}</h2><p><strong>Что понадобится:</strong> ${esc(task.needs)}</p>
 ${['networks','monitor','deploy','portfolio'].includes(s.id)?`<div class="actions">${buttonLink('Открыть инструкцию запуска API','#lab','secondary')}</div>`:''}
 ${['python','api'].includes(s.id)?'<div class="actions"><a class="secondary" href="labs/data_practice.py" download>Скачать data_practice.py ↓</a></div>':''}
 <h3>Что сделать</h3><ol class="plain-steps">${escList(task.steps)}</ol>
 <h3>Как выглядит результат</h3><pre class="evidence answer-example"><code>${esc(task.example)}</code></pre>
 <p class="done-when"><strong>Готово, если:</strong> ${esc(task.done)}</p>
 <details><summary>Подсказка к заданию</summary><p>${esc(ex.hint)}</p></details>
 </section>
 <section class="card unit"><details><summary>Разобрать пример и понятия</summary><p>${esc(ex.scenario)}</p><pre class="evidence"><code>${esc(ex.trace)}</code></pre><ol class="walkthrough">${escList(ex.walkthrough)}</ol><h3>Что здесь важно</h3><ul>${escList(s.principles)}</ul>${s.resource?`<p class="source"><a href="${s.resource[1]}">${esc(s.resource[0])} →</a></p>`:''}</details></section>
 <section class="card unit"><p class="eyebrow">ОДИН ВОПРОС</p><h2 id="skill-question">${esc(ex.question)}</h2><div class="choices" role="group" aria-labelledby="skill-question">${ex.options.map((label,j)=>`<button data-lesson="${s.id}" data-option="${j}" aria-pressed="${state.quiz[s.id]===j}">${esc(label)}</button>`).join('')}</div>
 <div id="lesson-feedback" role="status">${lessonResponse(ex,state.quiz[s.id])}</div><label class="self"><input type="checkbox" data-verify="${s.id}" ${state.verified[s.id]?'checked':''}> Я выполнил задание и могу повторить его без подсказки</label><p class="fine">Приложение проверяет вариант ответа. Практику на компьютере ты сверяешь с примером сам.</p></section>
 ${linked.length?`<section class="card unit"><h2>Потренироваться на похожей заявке</h2><div class="actions">${linked.map(c=>buttonLink(c.title,caseLink(c.id,nextStep(state,c)),'secondary')).join('')}</div></section>`:''}
 ${next?buttonLink('Следующая тема: '+next.title,'#skill/'+next.id):''}</div>`;
}

function lessonResponse(ex,i){
 if(!Number.isInteger(i))return '';
 const correct=i===ex.right;
 return `<p class="feedback" data-result="${correct?'correct':'retry'}">${correct?'Верно. ':'Проверь рассуждение. '}${esc(ex.explain)}</p>`;
}

function caseList(){
 return head('ТРЕНАЖЁР','Рабочие заявки','Открой заявку, прочитай что нужно сделать и выбери ответ по данным на экране. Команды на компьютере запускать не надо. Подсказка и разбор открываются отдельными кнопками.')+
 `<div class="grid two">${cases.map((c,i)=>{
 const n=completed(state,c);return `<article class="card case-card"><p class="eyebrow">ИС / 00${i+1} · ${esc(c.type)}</p><h2>${esc(c.title)}</h2><p>${esc(c.mission)}</p>${tagRow(c.tags)}<p class="completion">${n} из ${c.steps.length} шагов проверено</p>${buttonLink(n===c.steps.length?'Открыть разбор':n?'Продолжить':'Открыть заявку',caseLink(c.id,nextStep(state,c)),i?'secondary':'primary')}</article>`;
 }).join('')}</div>`;
}
function renderFeedback(s,selected){
 const option=s.options.find(x=>x[0]===selected);
 return option?`<p class="feedback" data-result="${selected==='right'?'correct':'retry'}">${esc(option[2])}</p>`:'';
}
function caseView(c,i){
 const s=c.steps[i], direction=caseDirections[c.id][i], status=state.cases[c.id]?.steps[i], n=completed(state,c);
 const intro=c.id==='service'&&i<2;
 const path=c.steps.map((x,j)=>`<a href="${caseLink(c.id,j)}"${j===i?' aria-current="step"':''}><span>${state.cases[c.id]?.steps[j]?.passed?'✓':j+1}</span> ${esc(caseDirections[c.id][j].title)}</a>`).join('');
 return `<div class="case-title"><a href="#cases">Рабочие заявки</a><span aria-hidden="true">/</span><span>${esc(c.title)}</span></div><nav class="compact-steps" aria-label="Быстрый переход между шагами">${c.steps.map((x,j)=>`<a href="${caseLink(c.id,j)}" aria-label="${esc(caseDirections[c.id][j].title)}"${j===i?' aria-current="step"':''}><span>${state.cases[c.id]?.steps[j]?.passed?'✓':j+1}</span></a>`).join('')}</nav><div class="case-layout"><article class="work-case">
 ${head('ШАГ '+(i+1)+' ИЗ '+c.steps.length,direction.title,'Ответ выбираешь по готовым данным. Это не настройка твоего компьютера.')}
 <section class="card unit assignment" aria-labelledby="case-task-title"><h2 id="case-task-title">Что сделать</h2><p>${esc(intro?(i===0?'У кнопки отчёта сейчас указан один адрес. Сервер по нему не нашёл страницу. Выбери, что именно произошло.':'Кнопка сейчас просит страницу /status, а отчёт лежит по /report. Выбери, что надо поменять, чтобы открыть отчёт.'):direction.doNow)}</p>${intro?buttonLink('Сначала попробовать на самом экране','#exercise/open-report','secondary'):''}</section>
 <section class="card unit evidence-unit"><div class="evidence-header"><span aria-hidden="true" class="terminal-dot"></span> ДАННЫЕ ЗАДАНИЯ</div><div class="evidence-body"><h2>Что известно</h2>${intro?`<p><strong>Что просит кнопка:</strong> /status.</p><p><strong>${i===0?'Что ответил сервер':'По какому адресу действительно лежит отчёт'}:</strong> ${i===0?'404: такой страницы в этом кейсе нет.':'/report. При проверке этот адрес вернул сам отчёт.'}</p><details><summary>Посмотреть технические детали</summary><pre class="evidence"><code>${esc(s.evidence)}</code></pre></details>`:`<p>${esc(s.brief)}</p><pre class="evidence"><code>${esc(s.evidence)}</code></pre>`}${c.id==='service'&&i===0?buttonLink('Повторить на локальном API','#lab','secondary'):''}</div></section>
 <section class="card unit"><p class="eyebrow">ВЫБЕРИ ОДИН ВАРИАНТ</p><h2 id="case-question">${esc(s.question)}</h2><div class="choices" role="group" aria-labelledby="case-question">${s.options.map(([key,title])=>`<button data-choice="${key}" aria-pressed="${status?.selected===key}">${esc(intro&&i===1?({bind:'Менять, откуда доступен сервер',firewall:'Отключить фильтр сетевого трафика',right:'Поменять адрес в настройках кнопки с /status на /report'})[key]:title)}</button>`).join('')}</div><div id="case-feedback" role="status">${renderFeedback(s,status?.selected)}</div>
 <div class="details"><details><summary>Подсказка</summary><p>${esc(s.hint)}</p></details><details><summary>Разобрать правильный ответ</summary><p>${esc(s.answer)}</p></details></div></section>
 <section class="card unit"><p class="eyebrow">СВОЙ ХОД МЫСЛИ</p><h2><label for="case-note">Рабочий черновик</label></h2><p id="note-intro">${esc(direction.format)} Писать не обязательно. Черновик сохраняется в этом браузере.</p><textarea id="case-note" maxlength="${NOTES_LIMIT}" aria-describedby="note-intro" placeholder="Запиши факты, гипотезу и следующую проверку…">${esc(status?.note||'')}</textarea></section>
 <div class="bottom-actions">${i?buttonLink('Предыдущий',caseLink(c.id,i-1),'secondary'):buttonLink('Все заявки','#cases','secondary')}${i+1<c.steps.length?buttonLink('Следующий шаг',caseLink(c.id,i+1)):buttonLink('Открыть журнал','#journal')}</div>
 </article><aside class="card case-outline"><div class="outline-head"><p class="eyebrow">СОДЕРЖАНИЕ КЕЙСА</p><h2>${esc(c.title)}</h2><p class="outline-count">${n} из ${c.steps.length} проверено</p>${progressBar(n,c.steps.length,'Прогресс по кейсу')}</div><nav aria-label="Шаги заявки">${path}</nav><div class="outline-foot">${buttonLink('К списку кейсов','#cases','secondary')}</div></aside></div>`;
}
function lab(){
 return `<div class="narrow">${buttonLink('К заявке',caseLink('service',0),'secondary')}${head('ЛОКАЛЬНАЯ ЛАБОРАТОРИЯ','Сервис, который можно сломать','Учебный API на Python, без пакетов и без доступа извне. Повтори диагностику на Fedora или в своей VM, не на рабочем сервере.')}
 <section class="card unit"><p class="eyebrow">01 / ЗАПУСК</p><h2>Подними учебный API</h2><p>Скачай файл и открой терминал в папке с ним. Если порт 8080 уже занят, выбери другой свободный порт и подставь его во все запросы.</p><div class="actions"><a class="primary" href="labs/status_api.py" download>Скачать status_api.py ↓</a></div><pre class="evidence"><code>python3 status_api.py --port 8080</code></pre></section>
 <section class="card unit"><p class="eyebrow">02 / ДИАГНОСТИКА</p><h2>Сравни три результата</h2><p>В другом терминале отправь запросы. Запиши код HTTP и вывод. Проверь слушающий порт до и после остановки процесса.</p><pre class="evidence"><code>curl -i http://127.0.0.1:8080/health
curl -i http://127.0.0.1:8080/report
curl -i http://127.0.0.1:8080/status
ss -ltn</code></pre><details><summary>Как сверить результат</summary><p>/health и /report отвечают 200, неверный путь /status возвращает 404. После остановки Ctrl+C запрос не получит HTTP-ответ, если этот порт не занял другой процесс.</p></details></section>
 <section class="card unit"><p class="eyebrow">03 / ВОССТАНОВЛЕНИЕ</p><h2>Проверь не только /health</h2><p>Останови учебный процесс и запусти версию с синтетическим отказом. Какая конкретно операция недоступна? Верни нормальный запуск и повтори оба контрольных запроса.</p><pre class="evidence"><code>python3 status_api.py --port 8080 --scenario report-down</code></pre><details><summary>Критерий приёмки</summary><p>В сломанном сценарии /health отвечает 200, а /report — 503. В нормальном оба отвечают 200. Объясни, почему зелёная проверка процесса не доказывает доступность отчёта, и внеси вывод в журнал заявки.</p></details></section></div>`;
}
function projectView(){
 const done=projectStages.filter(x=>state.project[x.id]).length;
 return head('ИТОГОВЫЙ ПРОЕКТ','Учебный сервис под наблюдением','Запусти учебный сервис, сломай отчёт специальным учебным режимом и верни его в работу. Затем собери короткую инструкцию, по которой это повторит другой человек.')+
 `<div class="case-layout"><div><section class="card unit"><h2>С чего начать</h2><ol class="plain-steps"><li>Скачай Python-файл по ссылке «Запустить учебный API» и повтори запуск по инструкции.</li><li>Проверь, что /report возвращает 200. Запусти режим report-down и получи 503. Верни обычный режим и снова получи 200.</li><li>Запиши эти три результата. Потом переходи к пунктам ниже, начиная со схемы запуска.</li></ol><p><strong>Пример записи:</strong> до сбоя 200, при сбое 503, после возврата 200. В реальную систему ничего не вносил.</p><div class="actions">${buttonLink('Запустить учебный API','#lab','secondary')}${buttonLink('Разобрать первый отказ','#case/service/1','secondary')}</div></section>
 ${projectStages.map((s,i)=>`<section class="card unit"><p class="eyebrow">ЭТАП ${i+1}</p><h2>${esc(s.title)}</h2><p>${esc(s.goal)}</p><div class="criterion"><h3>Как доказать результат</h3><p>${esc(s.proof)}</p></div><p class="fine">Артефакт: ${esc(s.artifact)}</p><p><a class="source" href="#skill/${s.topic}">Открыть связанную тему →</a></p><label class="self"><input type="checkbox" data-project="${s.id}" ${state.project[s.id]?'checked':''}> Критерий подтверждён на моём стенде</label></section>`).join('')}</div>
 <aside class="card case-outline"><div class="outline-head"><p class="eyebrow">ПРИЁМКА</p><h2>Доказательства</h2><p id="project-count">${done} из ${projectStages.length} подтверждено тобой</p>${progressBar(done,projectStages.length,'Самопроверка итогового проекта')}</div><div class="outline-foot"><p class="fine">Отметки — самооценка, не автоматическая проверка. Сохрани результаты в своём репозитории без секретов, адресов и рабочих логов.</p>${buttonLink('К журналу','#journal','secondary')}</div></aside></div>`;
}

function journal(){
 const active=cases.filter(c=>state.cases[c.id]&&Object.values(state.cases[c.id].steps).some(x=>x.selected||x.note.trim()));
 const anySkills=skills.filter(s=>state.verified[s.id]);
 const counts=journalSummary(state), lessonRows=skills.filter(x=>Number.isInteger(state.quiz[x.id]));
 const labRows=trainingLabs.filter(x=>state.labs[x.id]);
 return head('ЛИЧНОЕ РАБОЧЕЕ МЕСТО','Журнал','Здесь видны ответы, открытые заявки и черновики. Данные не отправляются на сервер. Журнал можно перенести в другой браузер.')+
 `<div class="actions"><button type="button" class="primary" data-export>Скачать журнал JSON</button><button type="button" class="secondary" data-import>Импортировать журнал</button><input id="journal-file" type="file" accept=".json,application/json" hidden></div><p id="journal-status" class="fine" role="status"></p>
 <p class="fine">Импорт добавляет записи. Если два черновика различаются, остаётся местный. Старый банк задач хранит прогресс отдельно.</p>
 ${active.length?active.map(c=>`<section class="card unit journal-entry"><p class="eyebrow">${completed(state,c)} ИЗ ${c.steps.length} ШАГОВ ПРОВЕРЕНО</p><h2>${esc(c.title)}</h2><ul>${c.steps.map((x,i)=>[x,i,state.cases[c.id].steps[i]]).filter(([,i,s])=>s?.note.trim()||s?.selected).map(([s,i,d])=>`<li><a href="${caseLink(c.id,i)}">${esc(caseDirections[c.id][i].title)}</a> · ${d.passed?'Ответ верный':d.selected?'Нужна проверка':'Есть черновик'}${d.note.trim()?`<p>${esc(d.note)}</p>`:''}</li>`).join('')}</ul></section>`).join(''):'<p class="empty">Записей пока нет. Открой заявку, чтобы сделать первую запись.</p>'}
 <section class="card unit"><h2>Упражнения</h2>${labRows.length?`<ul>${labRows.map(l=>`<li><a class="source" href="#exercise/${l.id}">${esc(l.title)}</a> · ${state.labs[l.id].passed?'Выполнено':'Начато'}</li>`).join('')}</ul>`:'<p>Пока нет выполненных упражнений.</p>'}</section>
 <section class="card unit"><h2>Ответы в темах</h2>${lessonRows.length?`<ul>${lessonRows.map(x=>`<li><a class="source" href="#skill/${x.id}">${esc(x.title)}</a> · ${state.quiz[x.id]===worked[x.id].right?'Верно':'Нужна проверка'}</li>`).join('')}</ul>`:'<p>Пока нет ответов.</p>'}</section>
 <section class="card unit"><h2>Подтверждённая тобой практика</h2>${anySkills.length?`<ul>${anySkills.map(s=>`<li><a class="source" href="#skill/${s.id}">${esc(s.title)}</a></li>`).join('')}</ul>`:'<p>Пока ничего не отмечено. Отметка появляется после самопроверки в теме.</p>'}<p><a class="source" href="#project">Итоговый проект</a>: ${counts.project} из ${projectStages.length} критериев.</p></section>`;
}

function route({focus=true,recordVisit=true}={}){
 const [view,id,part]=location.hash.slice(1).split('/');
 let selected=view, savedCase, stepN;
 if(view==='case'){
  const c=cases.find(x=>x.id===id);const i=Number(part)-1;
  if(c && Number.isInteger(i) && i>=0 && i<c.steps.length){
   savedCase=c;stepN=i;
   if(recordVisit && (state.last?.id!==c.id || state.last?.step!==i || state.lastView!=='case'))change(s=>{s.last={id:c.id,step:i};s.lastView='case';});main.innerHTML=caseView(c,i);
  }else{selected='cases';main.innerHTML=caseList();}
 }else if(view==='skill'){
  const s=skills.find(x=>x.id===id);
  if(s){if(recordVisit&&(state.lastSkill!==s.id||state.lastView!=='skill'))change(x=>{x.visited[s.id]=true;x.lastSkill=s.id;x.lastView='skill';});main.innerHTML=skillView(s);}
  else{selected='map';main.innerHTML=map();}
 }else if(view==='map')main.innerHTML=map(blocks.some(b=>b.id===id)?id:null);
 else if(view==='cases')main.innerHTML=caseList();
 else if(view==='workshop')main.innerHTML=renderWorkshop(state);
 else if(view==='exercise'){
  const exercise=trainingLabs.find(l=>l.id===id);
  if(!exercise){selected='workshop';main.innerHTML=renderWorkshop(state);}
  else{
   if(recordVisit&&(state.lastLab!==id||state.lastView!=='exercise'))change(x=>{x.lastLab=id;x.lastView='exercise';});
   main.innerHTML=renderExercise(exercise,state);
   bindExercise(exercise);
  }
 }
 else if(view==='lab')main.innerHTML=lab();
 else if(view==='journal')main.innerHTML=journal();
 else if(view==='project'){if(recordVisit&&state.lastView!=='project')change(x=>x.lastView='project');main.innerHTML=projectView();}
 else {selected='desk';main.innerHTML=desk();}
 nav(selected);
 document.querySelector('#section-name').textContent=({desk:'Моё обучение',map:'Карта профессии',workshop:'Упражнения',journal:'Журнал',project:'Проект'})[currentTab(selected)]??'Моё обучение';
 if(focus && location.hash){main.focus({preventScroll:true});window.scrollTo(0,0);}
 if(savedCase){
  const c=savedCase,i=stepN,s=c.steps[i];
  main.querySelectorAll('[data-choice]').forEach(b=>b.addEventListener('click',()=>{
   const key=b.dataset.choice;
   change(x=>{const row=caseStep(x,c.id,i);row.selected=key;row.passed=key==='right';});
   main.querySelectorAll('[data-choice]').forEach(a=>a.setAttribute('aria-pressed',String(a===b)));
   main.querySelector('#case-feedback').innerHTML=renderFeedback(s,key);
   const n=completed(state,c);main.querySelector('.outline-count').textContent=n+' из '+c.steps.length+' проверено';main.querySelector('.case-outline progress').value=n;
   main.querySelectorAll('[aria-current="step"] span').forEach(x=>{x.textContent=key==='right'?'✓':String(i+1);});
  }));
  main.querySelector('#case-note').addEventListener('input',e=>change(x=>{caseStep(x,c.id,i).note=e.target.value.slice(0,NOTES_LIMIT);}));
 }
}

function bindExercise(lab){
 const form=main.querySelector('#exercise-form'), output=main.querySelector('#exercise-result');
 const values=()=>normalizeLabInput(lab,Object.fromEntries(lab.fields.map(f=>[f.key,f.type==='checkbox'?form.elements[f.key].checked:form.elements[f.key].value])));
 const saveAttempt=(submitted)=>{
  const input=values(), result=submitted?evaluateLab(lab.id,input):null;
  change(x=>{x.labs[lab.id]={input,submitted,passed:result?.ok===true};});
  output.innerHTML=renderLabResult(result);
  const marker=main.querySelector('.case-outline [aria-current="step"] span');
  if(marker)marker.textContent=result?.ok?'✓':String(trainingLabs.indexOf(lab)+1);
 };
 form.addEventListener('input',()=>saveAttempt(false));
 form.addEventListener('submit',e=>{e.preventDefault();saveAttempt(true);output.scrollIntoView({block:'nearest'});});
 main.querySelectorAll('[data-contacts]').forEach(b=>b.addEventListener('click',()=>{main.querySelector('#contacts-result').innerHTML=renderContactsResult(b.dataset.contacts);}));
}
main.addEventListener('click',e=>{
 const b=e.target.closest('button');
 if(!b)return;
 if(b.dataset.role){
  const id=b.dataset.role;change(x=>x.role=id);
  route({focus:false});main.querySelector(`[data-role="${id}"]`)?.focus();
 }
 if(b.hasAttribute('data-export')){
  const url=URL.createObjectURL(new Blob([JSON.stringify({format:'praktika-journal',version:1,data:state},null,2)],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download='praktika-journal.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
 }
 if(b.dataset.lesson){
  const id=b.dataset.lesson,n=Number(b.dataset.option);
  change(x=>x.quiz[id]=n);
  main.querySelectorAll('[data-lesson]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
  main.querySelector('#lesson-feedback').innerHTML=lessonResponse(worked[id],n);
 }
 if(b.hasAttribute('data-import'))main.querySelector('#journal-file')?.click();
});
function journalStatus(message,error=false){
 const el=document.querySelector('#journal-status');
 if(el){el.textContent=message;el.dataset.error=String(error);}
}
const importDialog=document.querySelector('#import-dialog');
main.addEventListener('change',async e=>{
 const target=e.target;
 if(target.dataset.verify)change(s=>s.verified[target.dataset.verify]=target.checked);
 if(target.dataset.project){
  change(s=>s.project[target.dataset.project]=target.checked);
  const n=projectStages.filter(x=>state.project[x.id]).length;
  main.querySelector('#project-count').textContent=n+' из '+projectStages.length+' подтверждено тобой';
  main.querySelector('.case-outline progress').value=n;
 }
 if(target.id==='journal-file'){
  const file=target.files?.[0];target.value='';
  if(!file)return;
  try {
   if(file.size>IMPORT_LIMIT)throw Error('Файл журнала слишком большой.');
   const imported=parseJournal(await file.text(),model);
   if(location.hash!=='#journal')return;
   const c=journalSummary(imported), n=mergeJournal(state,imported).noteConflicts;
   pendingImport=imported;
   document.querySelector('#import-details').textContent='В файле: '+c.notes+' черновиков, '+c.answered+' ответов по кейсам, '+c.lessons+' ответов по темам, '+c.labs+' выполненных упражнений и '+c.project+' отметок проекта.';
   document.querySelector('#import-conflicts').textContent=n?'Различающихся черновиков: '+n+'. Текущие версии останутся неизменными.':'Текущие записи не будут удалены.';
   importDialog.showModal();
  } catch(err){journalStatus(err.message,true);}
 }
});
importDialog.addEventListener('close',()=>pendingImport=null);
document.querySelector('#confirm-import').addEventListener('click',()=>{
 if(!pendingImport)return;
 const incoming=pendingImport; let conflicts=0;
 change(latest=>{const merged=mergeJournal(latest,incoming);conflicts=merged.noteConflicts;Object.assign(latest,merged.state);});
 importDialog.close();
 route({focus:false});
 journalStatus(storageReady?'Записи добавлены.'+(conflicts?' Локальные версии конфликтующих черновиков оставлены.':''):'Записи добавлены только в эту вкладку: браузер не разрешил постоянную запись.',!storageReady);
 document.querySelector('[data-import]')?.focus();
});
document.querySelector('.skip').addEventListener('click',e=>{e.preventDefault();main.focus();main.scrollIntoView();});
const search=document.querySelector('#search-dialog'),findInput=document.querySelector('#find-input');
const normalize=q=>q.toLocaleLowerCase('ru').replace(/ё/g,'е').trim();
function findTopics(){
 const q=normalize(findInput.value);
 const results=[
  ...skills.map(s=>({title:s.title,text:s.summary,href:'#skill/'+s.id,kind:'Тема'})),
  ...trainingLabs.map(l=>({title:l.title,text:l.goal,href:'#exercise/'+l.id,kind:'Упражнение'})),
  ...cases.map(c=>({title:c.title,text:c.mission+' '+c.tags.join(' '),href:caseLink(c.id,nextStep(state,c)),kind:'Кейс'}))
 ];
 const hits=q?results.filter(r=>q.split(/\s+/).every(word=>normalize(r.title+' '+r.text).includes(word))).slice(0,12):results.slice(0,5);
 document.querySelector('#find-results').innerHTML=hits.length?`<ul class="search-results">${hits.map(r=>`<li><a href="${r.href}"><span>${esc(r.title)}</span><small>${r.kind}</small></a></li>`).join('')}</ul>`:'<p class="empty">Ничего не найдено.</p>';
}
function showSearch(){
 if(!search.open){findInput.value='';findTopics();search.showModal();findInput.focus();}
}
document.querySelector('#open-search').addEventListener('click',showSearch);
findInput.addEventListener('input',findTopics);
search.addEventListener('click',e=>{if(e.target.closest('a'))search.close();});
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();showSearch();}});
window.addEventListener('hashchange',()=>route());
window.addEventListener('storage',e=>{if(e.key===KEY && storageReady)try{state=readState(e.newValue,model);if(!document.activeElement?.matches('#case-note, #exercise-form input, #exercise-form select'))route({focus:false,recordVisit:false});}catch{showSave('Ошибка чтения журнала',false);}});
route({focus:false});
