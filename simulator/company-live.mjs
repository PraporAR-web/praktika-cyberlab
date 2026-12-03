// Persistent, connected training infrastructure. No real network calls or shell execution.
export const liveCases=[
 {id:'portal-move',title:'Портал после переезда',sender:'Алексей · Продажи',message:'После переноса портала на новый сервер ссылка перестала работать. У коллег такая же проблема.',topics:['dns','http'],event:'Портал перенесён на 10.30.0.24.',review:'DNS должен направлять пользователей на действующий сервер.'},
 {id:'backend-restart',title:'Портал перестал выдавать документы',sender:'Ольга · Кадры',message:'Теперь главная страница открывается, но документы не загружаются. Это началось после обслуживания.',topics:['services','dependencies'],event:'Плановое обслуживание: служба catalog остановлена.',review:'Приложение зависит от службы каталога. Исправный DNS не гарантирует работу приложения.'},
 {id:'disk-pressure',title:'Не удаётся сохранить новый документ',sender:'Виктор · Склад',message:'Просмотр работает, а при сохранении получаю ошибку. Пожалуйста, не удаляй документы коллег.',topics:['storage','logs'],event:'Временный кеш вырос до 30 ГБ, диск заполнен.',review:'Освобождение восстанавливаемого кеша возвращает рабочий резерв без удаления данных.'},
 {id:'backup-policy',title:'Проверка резервирования',sender:'Старший инженер',message:'Проверь, что после сегодняшних работ копии создаются регулярно. Нам нельзя потерять больше суток данных.',topics:['storage','cron'],event:'Аудит обнаружил устаревшую копию и отключённое расписание.',review:'Свежая копия и действующее расписание уменьшают допустимую потерю данных.'},
 {id:'guest-policy',title:'Доступ из гостевой сети',sender:'Служба безопасности',message:'Посетитель сообщил, что из гостевого Wi-Fi видны внутренние документы. Закрой доступ гостям, не нарушив работу офиса.',topics:['network-policy','access'],event:'Аудит выявил ошибочную сетевую политику: all.',review:'Проверяется одновременно доступ из офиса и отказ из гостевой сети, а также сохранность предыдущих исправлений.'}
];
export const initialLive=()=>({version:1,phase:0,values:{dns:'10.30.0.19',catalog:'running',cache:10,docs:70,backupAge:12,interval:24,schedule:true,network:'internal'},history:[],completed:[],events:[liveCases[0].event]});
export function liveFor(career){if(!career.live||career.live.version!==1||!career.live.values||!Array.isArray(career.live.completed)||!Array.isArray(career.live.history)||!Array.isArray(career.live.events)||!Number.isInteger(career.live.phase)||career.live.phase<0||career.live.phase>liveCases.length)career.live=initialLive();return career.live}
const log=(w,c,out)=>{w.history.push({command:c,output:String(out)});w.history=w.history.slice(-100);return String(out)};
const ip=x=>typeof x==='string'&&/^\d{1,3}(?:\.\d{1,3}){3}$/.test(x)&&x.split('.').every(n=>Number(n)<=255);
export function portalStatus(v,zone='office',operation='read'){if(v.dns!=='10.30.0.24')return 'Нет соединения';if(zone==='guest'&&v.network!=='all')return '403 Forbidden';if(operation==='home')return '200 OK';if(v.catalog!=='running')return '503 Service Unavailable';if(operation==='save'&&100-v.docs-v.cache<10)return '507 Insufficient Storage';return '200 OK'}
const docs='Сеть: portal.office.test → действующий сервер 10.30.0.24. Каталог документов: catalog.service. Диск /data: 100 ГБ, /data/docs — документы сотрудников, /data/cache — восстанавливаемый кеш; минимальный резерв 10 ГБ. Резервирование: не реже 24 ч, свежая копия. Политика: internal — только офис, all — офис и гости. dnsctl, cachectl, backupctl, policyctl — условные учебные утилиты.';
export function liveCommand(w,input){
 const c=String(input??'').trim().replace(/\s+/g,' '),v=w.values;
 if(!c||c.length>250)return '';
 if(w.phase===liveCases.length)return 'Кампания завершена.';
 let out='Команда не реализована. Введи help.';
 if(c==='clear'){w.history=[];return ''}
 if(c==='help')out='nslookup portal.office.test\ncurl http://portal.office.test[/docs]\nsystemctl status|start|stop|restart catalog\n df -h · du -sh /data/*\ndnsctl set portal.office.test IP\ncachectl trim GB · cachectl clear\nbackupctl status · backupctl schedule HOURS · backupctl enable · backupctl disable · backupctl run\npolicyctl show · policyctl set internal|all\nportalctl test office|guest read|save\ncat /etc/office/policy.txt';
 else if(c==='cat /etc/office/policy.txt')out=docs;
 else if(c==='nslookup portal.office.test'||c==='dig portal.office.test')out='portal.office.test → '+v.dns;
 else if(c==='curl http://portal.office.test'||c==='curl http://portal.office.test/')out=portalStatus(v,'office','home');
 else if(c==='curl http://portal.office.test/docs')out=portalStatus(v);
 else if(c==='df -h')out='/data: 100G total, '+(v.docs+v.cache)+'G used, '+(100-v.docs-v.cache)+'G available';
 else if(c==='du -sh /data/*')out=v.docs+'G /data/docs\n'+v.cache+'G /data/cache';
 else if(c==='cachectl clear'){v.cache=0;out='Кеш очищен.'}
 else if(c==='backupctl status')out='Возраст копии: '+v.backupAge+' ч\nРасписание: '+(v.schedule?'включено':'выключено')+'\nИнтервал: '+v.interval+' ч';
 else if(c==='backupctl enable'||c==='backupctl disable'){v.schedule=c.endsWith('enable');out='Расписание обновлено.'}
 else if(c==='backupctl run'){if(v.catalog==='running'){v.backupAge=0;out='Копия создана.'}else out='Ошибка: каталог недоступен.'}
 else if(c==='policyctl show')out=v.network;
 else {
  let m;
  if((m=c.match(/^dnsctl set portal\.office\.test (\S+)$/))){if(ip(m[1])){v.dns=m[1];out='DNS обновлён.'}else out='Некорректный IPv4.'}
  else if((m=c.match(/^(?:sudo )?systemctl (status|start|stop|restart) catalog(?:\.service)?$/))){if(m[1]!=='status')v.catalog=m[1]==='stop'?'stopped':'running';out='catalog.service: '+v.catalog}
  else if((m=c.match(/^cachectl trim (\d+)$/))){const n=Number(m[1]);if(n<=v.cache){v.cache=n;out='Кеш: '+n+' ГБ'}else out='Нельзя увеличить кеш командой очистки.'}
  else if((m=c.match(/^backupctl schedule (\d+)$/))){const n=Number(m[1]);if(n>=1&&n<=168){v.interval=n;out='Интервал обновлён.'}else out='Допустимый интервал: 1–168 ч.'}
  else if((m=c.match(/^policyctl set (internal|all)$/))){v.network=m[1];out='Политика применена.'}
  else if((m=c.match(/^portalctl test (office|guest) (read|save)$/)))out=portalStatus(v,m[1],m[2]);
 }
 return log(w,c,out);
}
export function liveConfig(w){const v=w.values;return JSON.stringify({dns:v.dns,network:v.network,interval:v.interval,schedule:v.schedule},null,2)}
export function saveLiveConfig(w,body){if(w.phase===liveCases.length)return {ok:false,text:'Кампания завершена.'};try{if(typeof body!=='string'||body.length>2000)throw Error('Размер файла превышен.');const x=JSON.parse(body);if(!x||Object.keys(x).length!==4||!ip(x.dns)||!['internal','all'].includes(x.network)||!Number.isInteger(x.interval)||x.interval<1||x.interval>168||typeof x.schedule!=='boolean')throw Error('Проверь DNS, сетевую политику, интервал и логическое значение schedule.');Object.assign(w.values,x);log(w,'save /etc/office/settings.json','Настройки применены.');return {ok:true,text:'Настройки сохранены.'}}catch(e){return {ok:false,text:e.message}}}
export function liveIssues(w){const v=w.values,p=w.phase;const issues=[];if(v.dns!=='10.30.0.24')issues.push('Портал по имени недоступен.');if(p>=1&&v.catalog!=='running')issues.push('Документы не загружаются.');if(p>=2&&(v.docs!==70||100-v.docs-v.cache<10))issues.push('Не выполнены требования к диску и сохранности документов.');if(p>=3&&(!v.schedule||v.interval>24||v.backupAge>24))issues.push('Резервирование не соответствует требованиям.');if(p>=4&&(portalStatus(v,'office','save')!=='200 OK'||portalStatus(v,'guest')!=='403 Forbidden'))issues.push('Не соблюдены ограничения доступа.');return issues}
export function finishLive(w,reply){
 if(w.phase>=liveCases.length)return {ok:false,text:'Кампания уже завершена.'};
 if(!String(reply??'').trim())return {ok:false,text:'Напиши сотруднику о выполненной работе.'};
 const issues=liveIssues(w);if(issues.length)return {ok:false,text:issues.join(' ')};
 const task=liveCases[w.phase];w.completed.push({id:task.id,reply:String(reply).slice(0,2000),values:{...w.values}});w.phase++;
 if(w.phase<liveCases.length){if(w.phase===1)w.values.catalog='stopped';if(w.phase===2)w.values.cache=30;if(w.phase===3){w.values.schedule=false;w.values.backupAge=72}if(w.phase===4)w.values.network='all';w.events.push(liveCases[w.phase].event)}
 return {ok:true,text:task.review+(w.phase<liveCases.length?' Поступило новое обращение.':' Кампания завершена.')};
}
const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function liveView(w,view={}){
 const v=w.values,t=liveCases[w.phase],mode=view.mode||'terminal';
 return '<section class="card sim-panel"><p class="eyebrow">СВЯЗАННАЯ КАМПАНИЯ · '+w.completed.length+'/'+liveCases.length+'</p><h2>Офисный портал</h2><p>Один рабочий контур: DNS, портал, каталог, диск, резервирование и доступ. Изменения сохраняются между обращениями.</p><div class="company-grid">'+[['DNS',v.dns],['Каталог',v.catalog],['Диск',100-v.docs-v.cache+' ГБ свободно'],['Копия',v.backupAge+' ч назад'],['Сеть',v.network],['Портал',portalStatus(v,'office','home')]].map(([k,x])=>'<div class="criterion"><strong>'+e(k)+'</strong><p>'+e(x)+'</p></div>').join('')+'</div><details><summary>Журнал событий компании</summary>'+w.events.map(x=>'<p>'+e(x)+'</p>').join('')+'</details><details><summary>Закрытые обращения</summary>'+w.completed.map(x=>'<p>'+e(liveCases.find(t=>t.id===x.id)?.title)+' · '+e(x.reply)+'</p>').join('')+'</details>'+(t?'<hr><p class="fine">'+e(t.sender)+'</p><h2>'+e(t.title)+'</h2><p class="message-text">'+e(t.message)+'</p><div class="actions">'+t.topics.map(id=>'<button class="doc-link" data-academy="'+id+'">'+e(({dns:'DNS',http:'HTTP',services:'Службы',dependencies:'Зависимости',storage:'Диски и копии',logs:'Журналы',cron:'Расписания','network-policy':'Сетевые ограничения',access:'Права доступа'})[id]||id)+'</button>').join('')+'</div><div class="workstation"><div class="station-tabs">'+[['terminal','Терминал'],['files','Конфигурация'],['docs','Документация']].map(([k,n])=>'<button class="secondary" data-live-mode="'+k+'" aria-pressed="'+(mode===k)+'">'+n+'</button>').join('')+'</div><div class="station-body">'+(mode==='terminal'?'<div class="shell-output station-output" id="live-output">'+w.history.map(h=>'<div class="command-line">operator@office:~$ '+e(h.command)+'</div><pre>'+e(h.output)+'</pre>').join('')+'<p class="fine">help — список команд.</p></div><form id="live-command" class="inline-form"><label class="sr-only" for="live-input">Команда</label><input id="live-input" name="command" required maxlength="250" autocomplete="off"><button class="primary">Выполнить</button></form>':mode==='files'?'<form id="live-config"><label for="live-source">/etc/office/settings.json</label><textarea id="live-source" name="body" class="editor-source" spellcheck="false">'+e(view.configDraft??liveConfig(w))+'</textarea><button class="primary">Сохранить</button></form>':'<p>'+e(docs)+'</p>')+'</div></div><form id="live-finish"><label for="live-reply">Ответ сотруднику</label><textarea id="live-reply" name="reply" required maxlength="2000">'+e(view.reply??'')+'</textarea><button class="primary">Ответить и закрыть</button></form>':'<h2>Кампания завершена</h2><p>Все пять обращений закрыты. Состояние инфраструктуры сохранено.</p>')+'</section>';
}
