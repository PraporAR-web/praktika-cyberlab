import {trainingLabs,trainingSources,labDefault,evaluateLab} from './labs.mjs';
const escapeTrain=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const trainingList=rows=>rows.map(x=>`<li>${escapeTrain(x)}</li>`).join('');
const trainingLink=(id)=>'#exercise/'+id;
export function renderWorkshop(state){
 const total=trainingLabs.length,done=trainingLabs.filter(l=>state.labs[l.id]?.passed).length;
 return `<header class="page-head"><p class="eyebrow">ПРАКТИКА</p><h1>Упражнения по порядку</h1><p class="lede">Сначала короткий пример и готовые данные. Потом одно действие и видимый результат. Первые четыре упражнения работают прямо здесь, остальные запускаются на твоём компьютере.</p></header>
 <section class="card unit workshop-progress"><strong>${done} из ${total} выполнено</strong><progress value="${done}" max="${total}" aria-label="Выполненные упражнения"></progress><p class="fine">Упражнения не на время. Можно уйти и вернуться к той же форме.</p></section>
 <div class="catalog-list">${trainingLabs.map((l,i)=>`<a class="card workshop-row" href="${trainingLink(l.id)}"><span class="subject-icon" aria-hidden="true">${String(i+1).padStart(2,'0')}</span><div><h2>${escapeTrain(l.title)}</h2><p>${escapeTrain(l.goal)}</p></div><span class="tag">${state.labs[l.id]?.passed?'Готово':state.labs[l.id]?'Начато':l.type==='browser'?'В браузере':'В терминале'}</span></a>`).join('')}</div>
 <section class="card unit workshop-more"><h2>После упражнений</h2><p>Попробуй <a href="#cases">рабочие заявки</a> без подсказки или собери <a href="#project">итоговый проект</a>. <a href="#map">Карта профессии</a> осталась справочником.</p><details><summary>Как устроены задания и на что я опирался</summary><p>Стартовые данные и ожидаемый результат видны до начала, а пример объясняет одно действие, которое понадобится в упражнении.</p><ul>${trainingSources.map(([text,url])=>`<li><a href="${url}">${escapeTrain(text)}</a></li>`).join('')}</ul></details></section>`;
}
function trainingField(f,value){
 if(f.type==='checkbox')return `<label class="training-check"><input name="${f.key}" type="checkbox" ${value?'checked':''}><span>${escapeTrain(f.label)}</span></label>`;
 let widget;
 if(f.type==='select')widget=`<select name="${f.key}" id="field-${f.key}">${f.options.map(([key,label])=>`<option value="${escapeTrain(key)}" ${key===value?'selected':''}>${escapeTrain(label)}</option>`).join('')}</select>`;
 else widget=`<input name="${f.key}" id="field-${f.key}" type="${f.type==='number'?'number':'text'}" ${f.type==='number'?`min="${f.min}" max="${f.max}"`:'maxlength="200"'} value="${escapeTrain(value)}" placeholder="${escapeTrain(f.placeholder||'')}" autocomplete="off" spellcheck="false">`;
 return `<div class="training-field"><label for="field-${f.key}">${escapeTrain(f.label)}</label>${widget}</div>`;
}
export function renderLabResult(result){
 if(!result)return '<p class="fine">После проверки результат появится здесь.</p>';
 return `<section class="training-result ${result.ok?'is-ok':'try-again'}"><h3>${result.ok?'Получилось':'Пока не получилось'}</h3><pre><code>${escapeTrain(result.output)}</code></pre>${result.detail?`<p>${escapeTrain(result.detail)}</p>`:''}</section>`;
}
export function renderContactsResult(path){
 if(path==='/contacts')return '<p><strong>На экране: Анна, Борис.</strong> Программа попросила контакты, и сервер вернул список.</p>';
 return '<p><strong>Список контактов не появился.</strong> Программа попросила справку. Сервер ответил справкой, а не контактами. Соединение при этом работает.</p>';
}
export function renderExercise(l,state){
 const row=state.labs[l.id],v=row?.input??labDefault(l),index=trainingLabs.indexOf(l),next=trainingLabs[index+1];
 const file=l.file?`<a class="secondary" href="labs/${l.file}" download="${l.file}">Скачать ${escapeTrain(l.file)} ↓</a>`:'';
 return `<div class="case-title"><a href="#workshop">Все упражнения</a><span aria-hidden="true">/</span><span>${index+1} из ${trainingLabs.length}</span></div>
 <div class="case-layout"><article class="work-case exercise"><header class="page-head"><p class="eyebrow">УПРАЖНЕНИЕ ${index+1} · ${l.type==='browser'?'В БРАУЗЕРЕ':'В ТЕРМИНАЛЕ'}</p><h1>${escapeTrain(l.title)}</h1><p class="lede"><strong>Цель:</strong> ${escapeTrain(l.goal)}</p><p class="fine">${escapeTrain(l.needs)}</p></header>
 <section class="card unit training-example"><p class="eyebrow">1. ПРОСМОТРИ ПРИМЕР</p><h2>${escapeTrain(l.example.title)}</h2><p>${escapeTrain(l.example.text)}</p>
 ${l.example.kind==='contacts'?'<div class="actions"><button type="button" class="secondary" data-contacts="/help">Попросить /help</button><button type="button" class="secondary" data-contacts="/contacts">Попросить /contacts</button></div><div id="contacts-result" role="status"><p class="fine">Нажми одну из кнопок, чтобы увидеть ответ.</p></div>':''}</section>
 <section class="card unit assignment"><p class="eyebrow">2. СДЕЛАЙ САМ</p><h2>Что нужно сделать</h2><p>${escapeTrain(l.story)}</p><pre class="evidence training-material"><code>${escapeTrain(l.material)}</code></pre><ol class="plain-steps">${trainingList(l.steps)}</ol>${file}
 ${l.commands?`<pre class="evidence" aria-label="Готовые команды"><code>${escapeTrain(l.commands)}</code></pre>`:''}
 <form id="exercise-form"><div class="training-fields">${l.fields.map(f=>trainingField(f,v[f.key])).join('')}</div><button class="primary" type="submit">${escapeTrain(l.action)}</button></form><div id="exercise-result" role="status">${renderLabResult(row?.submitted?evaluateLab(l.id,v):null)}</div></section>
 <section class="card unit"><p class="eyebrow">3. СВЕРЬ РЕЗУЛЬТАТ</p><h2>Что должно получиться</h2><pre class="evidence answer-example"><code>${escapeTrain(l.expected)}</code></pre>
 <details><summary>Подсказка</summary><p>${escapeTrain(l.hint)}</p></details><details><summary>Показать решение и почему оно работает</summary><p>${escapeTrain(l.solution)}</p></details></section>
 <div class="bottom-actions"><a class="secondary" href="#workshop">← Все упражнения</a><a class="primary" href="${next?trainingLink(next.id):'#project'}">${next?'Следующее упражнение':'Итоговый проект'} →</a></div>
 </article><aside class="card case-outline"><div class="outline-head"><p class="eyebrow">МАРШРУТ ПРАКТИКИ</p><h2>Упражнения</h2><p>От видимого результата к работе с кодом.</p></div><nav aria-label="Порядок упражнений">${trainingLabs.map((x,j)=>`<a href="${trainingLink(x.id)}"${x.id===l.id?' aria-current="step"':''}><span>${state.labs[x.id]?.passed?'✓':j+1}</span> ${escapeTrain(x.title)}</a>`).join('')}</nav><div class="outline-foot"><a class="secondary" href="#skill/${l.topic}">Читать связанную тему →</a></div></aside></div>`;
}
