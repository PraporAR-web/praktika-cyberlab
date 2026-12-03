import {LAB_HOST,REPORT_CONF,ACCESS_CONF,SCRIPT_PATH,tickets,FILES_ALLOW} from './sim-data.mjs';
import {compileReport,checkReportCode,reportFixtures} from './sim-code.mjs';

export const SIM_KEY='praktika.workplace.v1';
export const REPORT_URL='http://'+LAB_HOST+':8080/report';
const initialScript='def report(rows):\n    return [row["id"] for row in rows if row["status"] == "active"]\n';
const unfinishedScript='def report(rows):\n    return [row["id"] for row in rows]\n';
const permittedRoles=['none','viewer','editor'];
const names=['report','database'];
const isObject=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const configText=c=>`# Настройки отчёта\nport=${c.port}\ndatabase=${c.database}\nnetwork=${c.network}\n`;

export function simLog(w,service,level,message){
 const time=new Date(Date.UTC(2026,0,1,9,0,w.tick++)).toISOString().slice(11,19);
 w.logs.push({time,service,level,message:String(message).slice(0,350)});
 w.logs=w.logs.slice(-130);
}

export function createWorld(id){
 const w={id,files:{},savedConfig:'',savedAccess:'',config:{port:id==='wrong-port'?8081:8080,database:id==='double-fault'?'archive-db':'database',network:id==='audit-drift'?'all':'internal'},
 roles:{anna:id==='reader-access'?'none':id==='audit-drift'?'editor':'viewer'},
 services:{report:id==='service-down'?'stopped':'running',database:id==='double-fault'?'stopped':'running'},
 logs:[],tick:1,rev:0,tests:null,checks:{},requests:0,failures:0,cwd:'/',terminal:[],reply:'',hints:0,closed:false,lastBrowser:null};
 w.files[REPORT_CONF]=configText(w.config);
 w.files[ACCESS_CONF]=JSON.stringify(w.roles,null,2)+'\n';
 w.files[SCRIPT_PATH]=id==='wrong-filter'?unfinishedScript:initialScript;
 w.savedConfig=w.files[REPORT_CONF];w.savedAccess=w.files[ACCESS_CONF];
 simLog(w,'database','INFO',w.services.database==='running'?'Хранилище запущено: database':'Хранилище остановлено на время ночного переноса.');
 simLog(w,'report','INFO',w.services.report==='running'?'Процесс запущен. Принимает запросы на порту '+w.config.port+'.':'Процесс остановлен в окно работ.');
 if(id==='wrong-link')simLog(w,'report','WARN','Запрос GET /status → 404. Страница не найдена.');
 if(id==='reader-access')simLog(w,'report','WARN','Запрос на чтение отчёта от anna отклонён: роль none.');
 if(id==='wrong-port')simLog(w,'report','WARN','Конфигурация загружена после обновления. Порт слушателя изменился.');
 if(id==='double-fault')simLog(w,'report','ERROR','Хранилище с именем archive-db недоступно.');
 if(id==='audit-drift'){simLog(w,'report','WARN','После обновления применено network=all.');simLog(w,'report','WARN','Роль anna изменена на editor при импорте настроек.');}
 if(id==='wrong-filter')simLog(w,'report','INFO','Отчёт собран; отдел оспаривает состав списка.');
 return w;
}
export function blankSim(){return {version:1,active:tickets[0].id,worlds:{}};}

function validWorld(raw,id){
 if(!isObject(raw)||raw.id!==id||!isObject(raw.files)||!isObject(raw.services)||!Array.isArray(raw.logs)||!Array.isArray(raw.terminal)||!isObject(raw.config)||!isObject(raw.roles)||!isObject(raw.checks))return false;
 if(!Number.isInteger(raw.rev)||!Number.isInteger(raw.tick)||raw.rev<0||raw.tick<0)return false;
 return FILES_ALLOW.every(p=>typeof raw.files[p]==='string'&&raw.files[p].length<=7000)&&names.every(p=>['running','stopped','failed'].includes(raw.services[p]));
}
export function readSim(raw){
 if(!raw)return blankSim();
 const a=JSON.parse(raw);
 if(a?.version!==1||!isObject(a.worlds))throw Error('Формат сохранения не распознан.');
 const worldMap={};
 for(const t of tickets)if(validWorld(a.worlds[t.id],t.id))worldMap[t.id]=a.worlds[t.id];
 return {version:1,active:tickets.some(t=>t.id===a.active)?a.active:tickets[0].id,worlds:worldMap};
}
export function activeWorld(s){return s.worlds[s.active]??=(createWorld(s.active));}
export const reportPending=w=>w.savedConfig!==w.files[REPORT_CONF]||w.savedAccess!==w.files[ACCESS_CONF];

export function saveFile(w,path,body){
 if(!FILES_ALLOW.includes(path))return {ok:false,text:'У выбранного файла нет режима записи.'};
 if(typeof body!=='string'||body.length>7000)return {ok:false,text:'Файл слишком большой для учебного стенда.'};
 if(w.files[path]===body)return {ok:true,text:'Изменений нет.'};
 w.files[path]=body;
 if(path===SCRIPT_PATH){w.rev++;w.tests=null;}
 simLog(w,'report','INFO','Сохранён файл '+path+'.'+(path===SCRIPT_PATH?' Код обновлён.':' Изменение ещё не применено.'));
 return {ok:true,text:path===SCRIPT_PATH?'Код сохранён.':'Файл сохранён. Работающий сервис ещё использует применённую версию.'};
}
function loadApplied(w){
 const lines=w.files[REPORT_CONF].split(/\r?\n/).map(x=>x.trim()).filter(x=>x&&!x.startsWith('#'));
 const config=Object.create(null);
 for(const line of lines){
  const pair=line.match(/^([a-z]+)\s*=\s*([^\s]+)$/);
  if(!pair||!['port','database','network'].includes(pair[1])||Object.hasOwn(config,pair[1]))throw Error('В report.conf ожидаются отдельные строки port, database и network в формате ключ=значение.');
  config[pair[1]]=pair[2];
 }
 const port=Number(config.port);
 if(!/^\d+$/.test(config.port??'')||port<1||port>65535)throw Error('port должен быть числом от 1 до 65535.');
 if(!/^[a-z][a-z0-9-]{0,40}$/.test(config.database??''))throw Error('database должно быть именем хранилища.');
 if(!['internal','all'].includes(config.network))throw Error('Допустимые значения network: internal или all.');
 let u;
 try{u=JSON.parse(w.files[ACCESS_CONF]);}catch{throw Error('access.json не читается как JSON.');}
 if(!isObject(u)||Object.keys(u).some(k=>k!=='anna')||!permittedRoles.includes(u.anna))throw Error('В access.json ожидаются учётная запись anna и роль none, viewer или editor.');
 w.config={port,database:config.database,network:config.network};w.roles={anna:u.anna};
 w.savedConfig=w.files[REPORT_CONF];w.savedAccess=w.files[ACCESS_CONF];
}
export function controlService(w,id,action){
 if(!names.includes(id)||!['start','stop','restart','status'].includes(action))return {ok:false,text:'Неизвестный сервис или действие.'};
 if(action==='status')return {ok:true,text:serviceSummary(w,id)};
 if(action==='start'&&w.services[id]==='running')return {ok:true,text:id+' уже работает. Конфигурация не перечитывалась.'};
 if(action==='stop'&&w.services[id]==='stopped')return {ok:true,text:id+' уже остановлен.'};
 w.rev++;
 if(action==='stop'){w.services[id]='stopped';simLog(w,id,'INFO','Сервис остановлен оператором.');return {ok:true,text:id+' остановлен.'};}
 try{
  if(id==='report')loadApplied(w);
  w.services[id]='running';
  simLog(w,id,'INFO',action==='restart'?'Сервис перезапущен, настройки перечитаны.':'Сервис запущен.');
  return {ok:true,text:id+(action==='restart'?' перезапущен.':' запущен.')};
 }catch(err){
  w.services[id]='failed';simLog(w,id,'ERROR','Запуск не удался: '+err.message);
  return {ok:false,text:err.message+' report не запущен.'};
 }
}
export function serviceSummary(w,id){
 if(id==='report')return 'report.service — сервер отчётов\nСостояние: '+w.services.report+(w.services.report==='running'?'\nСлушает: '+LAB_HOST+':'+w.config.port+'\nХранилище в настройках: '+w.config.database+'\nСеть: '+w.config.network:'')+(reportPending(w)?'\nЕсть сохранённые, но не применённые изменения.':'');
 if(id==='database')return 'database.service — хранилище отчёта\nСостояние: '+w.services.database+'\nИмя: database';
 return 'Unit '+id+' not found.';
}

const statusTitles={200:'OK',403:'Доступ запрещён',404:'Страница не найдена',500:'Отчёт не собран',503:'Данные отчёта недоступны'};
const actorLabels={operator:'оператор',anna:'anna',guest:'гостевая сеть'};
export function simRequest(w,input,actor='operator',source='browser'){
 if(!Object.hasOwn(actorLabels,actor))actor='operator';
 let u;
 try{
  const text=String(input??'').trim();
  u=new URL(/^https?:\/\//i.test(text)?text:'http://'+text);
 }catch{return {status:null,title:'Неполный адрес',body:'Введи адрес как в строке браузера, например http://'+LAB_HOST+':8080/.',url:String(input??'').slice(0,250),actor};}
 const url=u.href.slice(0,350);
 if(u.protocol!=='http:'||![LAB_HOST,'127.0.0.1','localhost'].includes(u.hostname)||u.username||u.password)
  return {status:null,title:'Вне учебного стенда',body:'Этот браузер и curl работают только с вымышленным сервером '+LAB_HOST+'. В реальную сеть запрос не отправлен.',url,actor};
 const port=Number(u.port||80), path=u.pathname;
 let status=null,body='',title='';
 w.requests++;
 if(w.services.report!=='running'||port!==w.config.port){title='Не удалось подключиться';body='На указанном адресе нет отвечающего процесса. Это не HTTP-ошибка: ответа сайта не получено.';}
 else if(actor==='guest'&&w.config.network!=='all'){status=403;body='Этот адрес недоступен из гостевой сети.';}
 else if(path==='/health'){status=200;body='report: запущен\nПримечание: это проверка процесса, а не содержимого отчёта.';}
 else if(path!=='/report'){status=404;body='Сервер ответил, но по этому пути страницы нет.';}
 else if(actor==='anna'&&w.roles.anna==='none'){status=403;body='У учётной записи anna нет доступа к отчёту.';}
 else if(w.config.database!=='database'){status=503;body='Отчёт не может получить данные. Подробность записана в журнал report.';simLog(w,'report','ERROR','Не найдено хранилище с именем '+w.config.database+'.');}
 else if(w.services.database!=='running'){status=503;body='Отчёт не может получить данные. Подробность записана в журнал report.';simLog(w,'report','ERROR','Хранилище database не отвечает: сервис остановлен.');}
 else {
  try{
   const records=compileReport(w.files[SCRIPT_PATH])(reportFixtures[0].rows);
   status=200;
   body='Ежедневный отчёт\n\nЗаявки в списке: '+(records.join(', ')||'нет')+'\nВсего: '+records.length;
   if(actor==='anna')body+='\nПрава: просмотр'+(w.roles.anna==='editor'?', редактирование':'.');
  }catch(err){status=500;body='Правило формирования отчёта не выполнилось. Проверь файл в редакторе.';simLog(w,'report','ERROR',err.message);}
 }
 if(status===null||status>=400)w.failures++;
 title=title||statusTitles[status]||'Ответ';
 simLog(w,'report',status===null||status>=500?'ERROR':status>=400?'WARN':'INFO',source+' · '+actorLabels[actor]+' · GET '+path+' :'+port+' → '+(status??'нет ответа'));
 if(path==='/report'&&port===8080)w.checks[actor]={rev:w.rev,status};
 return {status,title,body,url,actor};
}
export function runReport(w){
 const result=checkReportCode(w.files[SCRIPT_PATH]);
 w.tests={rev:w.rev,...result};
 simLog(w,'report',result.pass?'INFO':'WARN',result.error?'Код: '+result.error:'Код: '+result.checks.filter(t=>t.pass).length+' из '+result.checks.length+' тестов пройдено.');
 return result;
}
const recent=(w,actor,status)=>w.checks[actor]?.rev===w.rev&&w.checks[actor].status===status;
const needsCheck={ok:false,text:'Пока нет подтверждения результата на стенде. Проверь, что нужная операция работает после последнего изменения.'};
export function resolveTicket(w,reply){
 const t=tickets.find(x=>x.id===w.id);
 if(!t)return {ok:false,text:'Заявка не найдена.'};
 const text=String(reply??'').trim();
 if(!text)return {ok:false,text:'Напиши сотруднику, что выяснил и какой результат проверил.'};
 if(w.closed)return {ok:false,text:'Заявка уже закрыта.'};
 let ok=false;
 switch(w.id){
  case 'wrong-link':
   if(!recent(w,'operator',200))return needsCheck;
   if(!text.includes(REPORT_URL))return {ok:false,text:'Сотрудник попросил рабочую ссылку. Вставь в ответ полный адрес, который проверил.'};
   ok=true;break;
  case 'service-down':
   ok=w.services.report==='running'&&recent(w,'operator',200);break;
  case 'reader-access':
   ok=w.roles.anna==='viewer'&&!reportPending(w)&&recent(w,'anna',200);break;
  case 'wrong-port':
   ok=w.config.port===8080&&!reportPending(w)&&recent(w,'operator',200);break;
  case 'wrong-filter':
   if(!w.tests?.pass||w.tests.rev!==w.rev)return {ok:false,text:'После последней правки не получен успешный результат всех проверок кода.'};
   ok=true;break;
  case 'double-fault':
   ok=w.config.database==='database'&&w.services.database==='running'&&!reportPending(w)&&recent(w,'operator',200);break;
  case 'audit-drift':
   ok=w.roles.anna==='viewer'&&w.config.network==='internal'&&!reportPending(w)&&recent(w,'anna',200)&&recent(w,'guest',403);break;
 }
 if(!ok)return needsCheck;
 w.reply=text.slice(0,5000);w.closed=true;
 simLog(w,'helpdesk','INFO',t.number+': заявка закрыта, результат подтверждён.');
 return {ok:true,text:'Заявка закрыта.'};
}
