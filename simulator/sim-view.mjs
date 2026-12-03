import {LAB_HOST,REPORT_CONF,ACCESS_CONF,SCRIPT_PATH,tickets,docs,levels} from './sim-data.mjs';
import {reportPending,serviceSummary} from './sim-engine.mjs';
import {virtualPaths,readVirtualFile,simHelp} from './sim-shell.mjs';

export const escSim=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const se=escSim;
const simHead=(k,h,p)=>`<header class="page-head sim-head"><p class="eyebrow">${se(k)}</p><h1>${se(h)}</h1>${p?`<p class="lede">${se(p)}</p>`:''}</header>`;
const simPill=(s,cl='')=>`<span class="tag ${cl}">${se(s)}</span>`;
const iconsSim={
 career:'<path d="M4 20h16M6 17v-4h3v4m2 0V9h3v8m2 0V4h3v13"/>',
 academy:'<path d="m2 8 10-5 10 5-10 5L2 8zm4 2v7c4 3 8 3 12 0v-7m4-2v8"/>',
 user:'<circle cx="12" cy="8" r="3"/><path d="M5 21v-3a7 7 0 0 1 14 0v3"/>',
 inbox:'<path d="M4 5h16l2 9v5H2v-5l2-9Zm-2 9h6l2 2h4l2-2h6"/>',
 book:'<path d="M12 5c-3-2-6-2-9-1v15c3-1 6-1 9 1 3-2 6-2 9-1V4c-3-1-6-1-9 1Zm0 0v15"/>',
 terminal:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="m7 9 3 3-3 3m6 0h4"/>',
 files:'<path d="M3 7h7l2 2h9v10H3z"/>',
 server:'<rect x="3" y="4" width="18" height="7" rx="1"/><rect x="3" y="13" width="18" height="7" rx="1"/><path d="M7 8h.1M7 17h.1m3-9h7m-7 9h7"/>',
 monitor:'<path d="M3 17h4l3-10 4 13 3-7h4M3 3v18h18"/>',
 code:'<path d="m8 6-6 6 6 6m8-12 6 6-6 6m-2-15-4 18"/>',
 browser:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M6 6h.1M9 6h.1"/>',
 clip:'<path d="m9 12 6-6a3 3 0 0 1 4 4l-8 8a4.5 4.5 0 0 1-6-6l8-8"/>'
};
export const simIcon=name=>`<svg viewBox="0 0 24 24" aria-hidden="true">${iconsSim[name]||''}</svg>`;

export function viewHelpdesk(s,w,view){
 const t=tickets.find(x=>x.id===w.id);
 const done=tickets.filter(x=>s.worlds[x.id]?.closed).length;
 const active=!w.closed;
 const list=tickets.filter(x=>view.level==='all'||String(x.level)===view.level||x.id===t.id);
 return simHead('ПОДДЕРЖКА','Заявки сотрудников','Сотрудники пишут сюда, когда что-то не получается. Проверь ситуацию, ответь и закрой заявку.')+
 `<div class="sim-two support-layout">
 <aside class="card inbox-list"><div class="sim-panel-title"><h2>Входящие</h2><p class="fine">${done} из ${tickets.length} закрыто</p><label for="level-select">Уровень</label><select id="level-select"><option value="all" ${view.level==='all'?'selected':''}>Все уровни</option>${levels.map((x,i)=>`<option value="${i}" ${view.level===String(i)?'selected':''}>${se(x)}</option>`).join('')}</select></div>
 <div class="ticket-list">${list.map(x=>`<button type="button" class="ticket-row" data-ticket="${x.id}" aria-pressed="${x.id===t.id}"><span class="ticket-no">${se(x.number)} · ${se(levels[x.level])}</span><strong>${se(x.subject)}</strong><span class="fine">${s.worlds[x.id]?.closed?'✓ Закрыто':se(x.team)}</span></button>`).join('')}</div>
 </aside>
 <article class="card ticket-detail">
 <div class="ticket-header"><div><p class="eyebrow">${se(t.number)} / ${se(t.role)}</p><h2>${se(t.subject)}</h2></div>${simPill(active?'Открыто':'Закрыто',active?'tag-open':'tag-closed')}</div>
 <div class="ticket-message"><div class="sender-row"><span class="sender-avatar" aria-hidden="true">${se(t.sender.split(' ').map(m=>m[0]).join(''))}</span><div><strong>${se(t.sender)}</strong><br><span class="fine">${se(t.team)} · 09:00</span></div></div>
 <p class="message-text">${se(t.body)}</p>
 <button type="button" class="secondary attach-link" data-action="attachment">${simIcon('clip')} ${se(t.attachment.name||'Скриншот браузера')}</button></div>
 ${active?`<div class="work-row"><div><strong>Работа по заявке</strong><p class="fine">Инструменты слева. Подсказка открывается только по запросу.</p></div><button type="button" class="secondary" data-action="hint" ${w.hints>=t.hints.length?'disabled':''}>${w.hints?'Следующая подсказка':'Нужна подсказка'} (${w.hints}/${t.hints.length})</button></div>
 ${w.hints?`<ol class="hint-list">${t.hints.slice(0,w.hints).map(x=>`<li>${se(x)}</li>`).join('')}</ol>`:''}
 <form id="close-form" class="sim-form"><label for="ticket-reply"><strong>Ответ сотруднику</strong></label><p class="fine">Напиши, что проверил и что теперь делать. Это сообщение внутри симулятора.</p>
 <textarea id="ticket-reply" name="reply" maxlength="5000" placeholder="Например: что выяснил и какой результат получил…">${se(w.reply)}</textarea><button type="submit" class="primary">Ответить и закрыть</button></form>`:
 `<div class="closed-area"><h3>Твой ответ</h3><p class="message-text">${se(w.reply)}</p><div class="criterion"><h3>Почему получилось</h3><p>${se(t.review)}</p><h3>Как в реальной работе</h3><p>${se(t.real)}</p></div>
 <div class="actions">${tickets[tickets.indexOf(t)+1]?`<button type="button" class="primary" data-ticket="${tickets[tickets.indexOf(t)+1].id}">Следующая заявка →</button>`:''}<button type="button" class="secondary" data-action="reset-ticket">Решить заново</button></div></div>`}
 </article></div>`;
}
export function attachmentSVG(t){
 const a=t.attachment;
 const url=se(a.url),status=se(a.http),title=se(a.title);
 return `<svg xmlns="http://www.w3.org/2000/svg" width="820" height="390" viewBox="0 0 820 390" role="img" aria-label="Скриншот учебного браузера: ${title}">
 <rect width="820" height="390" fill="#17171a" rx="15"/><rect width="820" height="64" fill="#28272a" rx="15"/>
 <g fill="#e99159"><circle cx="23" cy="31" r="5"/><circle cx="40" cy="31" r="5"/><circle cx="57" cy="31" r="5"/></g>
 <rect x="80" y="13" width="715" height="36" rx="7" fill="#17171a"/>
 <text x="99" y="36" font-family="monospace" font-size="16" fill="#efe9e2">${url}</text>
 <text x="76" y="182" font-family="sans-serif" font-size="40" font-weight="700" fill="#ffb170">${status}</text>
 <text x="76" y="240" font-family="sans-serif" font-size="27" fill="#f3f0ed">${title}</text>
 <text x="76" y="303" font-family="sans-serif" font-size="15" fill="#bcb6af">Скриншот из обращения ${se(t.number)}</text></svg>`;
}
export function viewAttachment(t){
 const a=t.attachment;
 return `<div class="dialog-top"><h2>Вложение</h2><form method="dialog"><button class="secondary">Закрыть</button></form></div>
 ${a.kind==='browser'?`<figure class="attachment-preview">${attachmentSVG(t)}<figcaption><code>${se(a.url)}</code></figcaption></figure>`:`<h3>${se(a.name)}</h3><pre class="evidence"><code>${se(a.text)}</code></pre>`}
 <div class="actions">${a.kind==='browser'?'<button type="button" class="primary" data-action="open-attachment-url">Открыть этот адрес в учебном браузере</button>':''}<button type="button" class="secondary" data-action="download-attachment">Скачать вложение</button></div>`;
}
export function viewDocs(view){
 return simHead('СПРАВОЧНИК','Внутренняя документация','Поищи, как у нас устроен сервис или где хранятся нужные настройки.')+
 `<section class="card sim-panel doc-panel"><form id="docs-form"><label for="docs-query">Поиск по документам</label><div class="inline-form"><input id="docs-query" name="query" type="search" value="${se(view.docQuery)}" placeholder="Например: отчёт, порт, доступ"><button class="primary">Найти</button></div></form><div id="doc-results">${docResults(view)}</div></section>`;
}
export function docResults(view){
 const q=view.docQuery.toLowerCase().replace(/ё/g,'е').trim();
 const items=docs.filter(d=>!q||q.split(/\s+/).every(word=>(d.title+' '+d.body.join(' ')).toLowerCase().replace(/ё/g,'е').includes(word)));
 const current=items.find(d=>d.id===view.doc);
 return `<div class="doc-grid"><nav aria-label="Статьи" class="doc-index">${items.map(d=>`<button type="button" class="doc-link" data-doc="${d.id}" aria-pressed="${d.id===view.doc}">${se(d.title)}</button>`).join('')||'<p class="fine">Ничего не найдено. Попробуй другое слово.</p>'}</nav>
 <article class="doc-article">${current?`<h2>${se(current.title)}</h2>${current.body.map(p=>`<p>${se(p)}</p>`).join('')}${current.code?`<pre class="evidence"><code>${se(current.code)}</code></pre>`:''}`:'<p class="fine">Выбери статью, чтобы открыть её.</p>'}</article></div>`;
}
export function viewShell(w){
 return simHead('УЧЕБНЫЙ СТЕНД','Терминал Linux','Команды работают только внутри этой модели. Файлы, процессы и журналы здесь те же, что в остальных панелях.')+
 `<section class="card sim-panel"><div class="tool-toolbar"><strong>operator@office</strong><button type="button" class="secondary" data-action="shell-help">Список команд</button></div>
 <div id="terminal-output" class="shell-output" aria-live="polite" aria-label="Вывод терминала">${w.terminal.map(r=>`<div><div class="command-line">operator:${se(r.cwd)}$ ${se(r.command)}</div>${r.text?`<pre>${se(r.text)}</pre>`:''}</div>`).join('')||'<p class="fine">Введи help, чтобы посмотреть команды.</p>'}</div>
 <form id="shell-form" class="inline-form terminal-form"><label for="shell-command" class="terminal-prompt">operator:${se(w.cwd)}$</label><input id="shell-command" name="command" aria-label="Команда терминала" autocomplete="off" spellcheck="false" maxlength="600"><button class="primary">Выполнить</button></form></section>`;
}
export function viewFiles(w,view){
 const path=view.file,body=readVirtualFile(w,path)??'',editable=virtualPaths().includes(path)&&Object.hasOwn(w.files,path);
 return simHead('УЧЕБНЫЙ СТЕНД','Файлы','Здесь можно прочитать журнал или изменить настройки. Сохранение файла и применение настроек — разные действия.')+
 `<section class="card sim-panel"><div class="doc-grid"><nav aria-label="Виртуальные файлы" class="doc-index">${virtualPaths().map(p=>`<button type="button" class="doc-link file-link" data-file="${se(p)}" aria-pressed="${p===path}">${se(p)}</button>`).join('')}</nav>
 <article class="doc-article"><h2 class="file-title">${se(path)}</h2>
 ${editable?`<form id="file-form"><textarea name="body" aria-label="Содержимое файла" class="editor-source" maxlength="7000" spellcheck="false">${se(view.drafts[path]??body)}</textarea><div class="actions"><button class="primary">Сохранить файл</button>${path===SCRIPT_PATH?'<a class="secondary" href="#editor">В редактор кода →</a>':'<a class="secondary" href="#servers">В панель серверов →</a>'}</div></form>`:`<pre class="evidence"><code>${se(body)}</code></pre>`}</article></div></section>`;
}
export function viewServers(w){
 return simHead('УЧЕБНЫЙ СТЕНД','Панель серверов','Состояние и действия те же, что у systemctl в учебном терминале.')+
 `<div class="grid two">${['report','database'].map((id,i)=>`<section class="card sim-panel service-card"><p class="eyebrow">${i?'ХРАНИЛИЩЕ':'ОТЧЁТНОСТЬ'}</p><h2>${id}.service</h2>${simPill(({running:'Работает',stopped:'Остановлен',failed:'Ошибка запуска'})[w.services[id]],w.services[id]==='running'?'tag-closed':'tag-open')}<pre class="evidence"><code>${se(serviceSummary(w,id))}</code></pre><div class="actions">${[['start','Запустить'],['stop','Остановить'],['restart','Перезапустить']].map(([key,title])=>`<button type="button" class="secondary" data-control="${key}" data-unit="${id}">${title}</button>`).join('')}</div></section>`).join('')}</div>
 ${reportPending(w)?'<p class="sim-notice">Настройки отчёта сохранены в файле, но ещё не применены к процессу.</p>':''}`;
}
export function viewLogs(w,view){
 return simHead('УЧЕБНЫЙ СТЕНД','Журналы и мониторинг','Запуски, изменения файлов и проверки в браузере появляются здесь. Можно смотреть только нужный сервис или уровень.')+
 `<div class="sim-metrics"><div class="card"><span>Запросы</span><strong>${w.requests}</strong></div><div class="card"><span>Ответы с ошибкой</span><strong>${w.failures}</strong></div><div class="card"><span>Сервисы запущены</span><strong>${Object.values(w.services).filter(x=>x==='running').length} / 2</strong></div></div>
 <section class="card sim-panel"><div class="log-filters"><label for="log-service">Сервис</label><select id="log-service">${[['all','Все'],['report','report'],['database','database'],['helpdesk','Поддержка']].map(([v,n])=>`<option value="${v}" ${view.logService===v?'selected':''}>${n}</option>`).join('')}</select><label for="log-level">Уровень записи</label><select id="log-level">${[['all','Все'],['INFO','Информация'],['WARN','Предупреждения'],['ERROR','Ошибки']].map(([v,n])=>`<option value="${v}" ${view.logLevel===v?'selected':''}>${n}</option>`).join('')}</select></div><div id="log-lines">${viewLogLines(w,view)}</div></section>`;
}
export function viewLogLines(w,view){
 const rows=w.logs.filter(l=>(view.logService==='all'||l.service===view.logService)&&(view.logLevel==='all'||l.level===view.logLevel));
 return rows.length?`<div class="table-wrap"><table class="log-table"><thead><tr><th>Время</th><th>Сервис</th><th>Тип</th><th>Событие</th></tr></thead><tbody>${rows.slice().reverse().map(l=>`<tr><td>${se(l.time)}</td><td>${se(l.service)}</td><td>${simPill(l.level,l.level==='ERROR'?'tag-open':'')}</td><td>${se(l.message)}</td></tr>`).join('')}</tbody></table></div>`:'<p class="empty">С такими фильтрами записей нет.</p>';
}
export function viewEditor(w,view){
 const x=w.tests;
 return simHead('УЧЕБНЫЙ СТЕНД','Редактор кода','Здесь можно изменить правило отчёта и прогнать его на нескольких вымышленных наборах записей.')+
 `<section class="card sim-panel"><div class="tool-toolbar"><strong>${se(SCRIPT_PATH)}</strong><button type="button" class="secondary" data-action="syntax-doc">Справочник синтаксиса</button></div>
 <form id="editor-form"><textarea name="body" class="editor-source" aria-label="Код программы" spellcheck="false" maxlength="7000">${se(view.drafts[SCRIPT_PATH]??w.files[SCRIPT_PATH])}</textarea><div class="actions"><button type="submit" class="secondary" name="op" value="save">Сохранить код</button><button type="submit" class="primary" name="op" value="run">Сохранить и проверить</button></div></form>
 <p class="fine sim-exec-note">Исполняется ограниченный учебный Python только на встроенных данных. Нет сети, импорта пакетов и доступа к твоим файлам.</p>
 ${x?`<section class="test-report"><h2>Результаты проверок</h2>${x.error?`<p class="sim-notice is-error">${se(x.error)}</p>`:x.checks.map(v=>`<details class="test-item" ${v.pass?'':'open'}><summary>${v.pass?'✓':'×'} ${se(v.name)}${v.pass?' · прошло':' · не прошло'}</summary><pre class="evidence"><code>${se('Вход: '+JSON.stringify(v.input)+'\nПолучено: '+JSON.stringify(v.actual)+'\nОжидалось: '+JSON.stringify(v.expected))}</code></pre></details>`).join('')}</section>`:''}</section>`;
}
export function viewBrowser(w,view){
 const last=w.lastBrowser;
 const url=view.urlDraft??last?.url??'';
 return simHead('УЧЕБНЫЙ СТЕНД','Браузер','Проверь, что реально видит пользователь по адресу. Браузер не подключается к твоей сети или настоящему серверу.')+
 `<section class="card sim-panel browser-app"><form id="browser-form"><label for="browser-url">Адрес страницы</label><div class="inline-form"><input id="browser-url" name="url" type="text" inputmode="url" spellcheck="false" autocomplete="off" maxlength="350" value="${se(url)}" placeholder="http://${LAB_HOST}:8080/…"><button class="primary">Открыть</button></div>
 <label for="browser-actor">От чьего имени проверяем</label><select id="browser-actor" name="actor">${[['operator','Оператор · офис'],['anna','Анна · офис'],['guest','Гостевая сеть']].map(([k,n])=>`<option value="${k}" ${(view.actor??last?.actor??'operator')===k?'selected':''}>${n}</option>`).join('')}</select></form>
 <article class="page-response" aria-label="Ответ учебной страницы">${last?`<div class="response-header">${last.status!==null?simPill('HTTP '+last.status,last.status===200?'tag-closed':'tag-open'):simPill('Нет HTTP-ответа','tag-open')} <span> ${se(last.url)}</span></div><h2>${se(last.title)}</h2><pre><code>${se(last.body)}</code></pre>`:'<p class="fine">Введи адрес и нажми «Открыть». Ответ появится здесь.</p>'}</article></section>`;
}
