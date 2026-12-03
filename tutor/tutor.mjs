import { tracks } from './lessons.mjs';

const main = document.querySelector('#content');
const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const tag = (text) => `<span class="tag">${esc(text)}</span>`;
const sequence = [
 ['Пойми', 'Коротко разбираем одну идею простыми словами.'],
 ['Разбери', 'Смотри рабочий пример и что значит каждая часть.'],
 ['Примени', 'Попробуй сам. Подсказка открывается только по запросу.']
];
const nextPractice = {
 linux: ['Разобрать доступ к своему API', 'Нарисуй маршрут от приложения до сервера: процесс, локальный адрес, туннель, протокол и путь. Для каждого звена запиши, что бы ты проверил при сбое. Не меняй рабочие настройки.'],
 python: ['Собрать отчёт по журналу', 'Возьми список учебных статусов. Напиши функцию, которая считает успешные ответы, предупреждения и ошибки. Проверь пустой список и значения на границах диапазонов.'],
 cpp: ['Проверить настройки сервиса', 'Напиши консольную утилиту, которая читает номер порта, объясняет ошибку для текста или числа вне диапазона и возвращает ненулевой код при ошибке. Проверь 0, 1, 443, 65535 и 65536.'],
 html: ['Собрать страницу состояния', 'Соедини главную страницу статуса с чек-листом, разметь два сервиса в таблице и добавь учебную форму проверки адреса. Открой результат на узком экране.']
};

function home() {
  const count = tracks.reduce((n,t) => n + t.lessons.length, 0);
  return `<section class="hero">
    <div><p class="eyebrow"><span class="signal" aria-hidden="true"></span> УЧЕБНИК С НУЛЯ</p>
    <h1>Понимай, что<br>ты <em>делаешь.</em></h1>
    <p class="lede">От первой команды в Fedora до своей утилиты и страницы статуса. Один урок — одна идея, рабочий пример и небольшая задача.</p>
    <div class="actions"><a class="primary" href="#linux/1">Начать с Linux <span aria-hidden="true">→</span></a><a class="secondary" href="#tracks">Выбрать направление</a></div></div>
    <aside class="card session" aria-label="Первое занятие"><p class="eyebrow">ПЕРВОЕ ЗАНЯТИЕ</p><p class="terminal" aria-hidden="true">$ pwd<span>_</span></p><h2>Где я в терминале?</h2><p>Разберёшься, что такое текущая папка, как увидеть её путь и как вернуться домой.</p><div class="tags">${tag('≈ 8 минут')}${tag('Без установки')}</div></aside>
  </section>
  <section id="tracks" class="tracks" tabindex="-1" aria-labelledby="track-heading"><div class="section-head"><div><p class="eyebrow">ТВОЙ МАРШРУТ</p><h2 id="track-heading">Четыре направления</h2></div><p>${count} вводных уроков. Можно начать с любого трека.</p></div>
    <div class="track-grid">${tracks.map(t => `<a class="card track" href="#${t.id}/1"><div class="track-top"><span class="glyph" aria-hidden="true">${esc(t.mark)}</span>${tag(t.level)}</div><h3>${esc(t.name)}</h3><p>${esc(t.summary)}</p><span class="link-note">${t.lessons.length} урока <span aria-hidden="true">↗</span></span></a>`).join('')}</div>
  </section>
  <section class="method"><p class="eyebrow">КАК ИДЁТ ЗАНЯТИЕ</p><div class="method-grid">${sequence.map(([title,text],i) => `<div><span class="index">0${i+1}</span><h3>${title}</h3><p>${text}</p></div>`).join('')}</div></section>
  <section class="card library"><div><p class="eyebrow">ДЛЯ ПОВТОРЕНИЯ</p><h2>Уже понял тему?</h2><p>Прежний каталог из 300 заданий остаётся отдельным практикумом.</p></div><a class="secondary" href="practice.html">Открыть практикум ↗</a></section>`;
}
function outline(t, i) {
  return `<aside class="card outline" aria-label="Уроки трека"><p class="eyebrow">ТРЕК ${t.number}</p><h2>${esc(t.name)}</h2>
  <ol>${t.lessons.map((l,n)=>`<li><a href="#${t.id}/${n+1}"${n===i?' aria-current="step"':''}><span>${n+1}.</span> ${esc(l.title)}</a></li>`).join('')}</ol>
  <a class="text-link" href="#tracks">← Все направления</a></aside>`;
}
function lessonView(t, i) {
  const l = t.lessons[i];
  const order = [0,1,2];
  const shift = (i + Number(t.number)) % order.length;
  const choices = order.slice(shift).concat(order.slice(0,shift));
  return `<div class="lesson-layout">${outline(t,i)}<article class="lesson">
  <p class="eyebrow">УРОК ${i+1} ИЗ ${t.lessons.length} / ${esc(t.name)}</p>
  <h1>${esc(l.title)}</h1><p class="lede">${esc(l.goal)}</p><div class="tags">${tag('≈ '+l.minutes+' минут')}${tag('С нуля')}</div>
  <section class="card unit"><p class="eyebrow">01 / РАЗБОР</p><h2>Как это работает</h2><p>${esc(l.explain)}</p>
  <div class="code-frame"><div><span>РАБОЧИЙ ПРИМЕР</span><button type="button" class="quiet" id="copy-example">Копировать</button></div><pre><code id="example">${esc(l.example)}</code></pre></div><ul class="explained">${l.steps.map(s=>`<li>${esc(s)}</li>`).join('')}</ul></section>
  <section class="card unit"><p class="eyebrow">02 / ПРОВЕРЬ СЕБЯ</p><h2 id="question">${esc(l.question)}</h2>
  <div class="choices" role="group" aria-labelledby="question">${choices.map(n=>`<button class="choice" type="button" data-choice="${n}" aria-pressed="false">${esc(l.answers[n][0])}</button>`).join('')}</div>
  <p class="feedback" id="feedback" role="status"></p></section>
  <section class="card unit"><p class="eyebrow">03 / ПОПРОБУЙ САМ</p><h2>Твоя задача</h2><p>${esc(l.task)}</p>
  <div class="hints">${l.hints.map((h,n)=>`<details><summary>Подсказка ${n+1}</summary><p>${esc(h)}</p></details>`).join('')}</div>
  <div class="criteria"><h3>Как понять, что получилось</h3><p>${esc(l.criteria)}</p></div>
  <p class="fine">Примеры запускаешь у себя. Учебник проверяет ответ на вопрос, но не исполняет твой код.</p></section>
  <div class="lesson-nav">${i ? `<a class="secondary" href="#${t.id}/${i}">← Предыдущий</a>` : '<a class="secondary" href="#tracks">← К направлениям</a>'}
  <a class="primary" href="#${t.id}/${i+1===t.lessons.length?'project':i+2}">${i+1===t.lessons.length?'Итоговая задача':'Следующий урок'} →</a></div>
  </article></div>`;
}
function project(t) {
 const [title, task] = nextPractice[t.id];
 return `<div class="lesson-layout">${outline(t,-1)}<article class="lesson"><p class="eyebrow">ИТОГОВАЯ ЗАДАЧА / ${esc(t.name)}</p><h1>${esc(title)}</h1><section class="card unit"><h2>Соедини то, что разобрал</h2><p>${esc(task)}</p></section><div class="lesson-nav"><a class="secondary" href="#${t.id}/${t.lessons.length}">← Последний урок</a><a class="primary" href="practice.html">К практикуму →</a></div></article></div>`;
}
function render() {
  const [id, part] = location.hash.slice(1).split('/');
  const t = tracks.find(x=>x.id===id);
  const number = Number(part);
  main.innerHTML = t && part==='project' ? project(t) : t && Number.isInteger(number) && number>=1 && number<=t.lessons.length ? lessonView(t,number-1) : home();
  if (id==='tracks') {
    const target = document.querySelector('#tracks');
    target?.focus({preventScroll:true}); target?.scrollIntoView();
  } else {
    window.scrollTo(0,0);
    if (location.hash) main.focus({preventScroll:true});
  }
  if (!t || !number || !t.lessons[number-1]) return;
  const l = t.lessons[number-1];
  document.querySelectorAll('.choice').forEach(button=>button.addEventListener('click',()=>{
    document.querySelectorAll('.choice').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
    const n = Number(button.dataset.choice);
    const feedback = document.querySelector('#feedback');
    feedback.textContent = l.answers[n][1];
    feedback.dataset.result = n === 0 ? 'correct' : 'retry';
  }));
  document.querySelector('#copy-example').addEventListener('click',async(e)=>{
    const button = e.currentTarget;
    try {
      await navigator.clipboard.writeText(l.example);
      button.textContent = 'Скопировано';
    } catch {
      const selection = window.getSelection(), range = document.createRange();
      range.selectNodeContents(document.querySelector('#example'));
      selection.removeAllRanges(); selection.addRange(range);
      button.textContent = 'Текст выделен';
    }
  });
}
document.querySelector('.skip').addEventListener('click', event => { event.preventDefault(); main.focus(); main.scrollIntoView(); });
window.addEventListener('hashchange',render);
render();
