import {LAB_HOST,SCRIPT_PATH,FILES_ALLOW} from './sim-data.mjs';
import {controlService,simRequest,runReport} from './sim-engine.mjs';

export const logPathByService={report:'/var/log/report.log',database:'/var/log/database.log'};
const builtIn=['/','/etc','/etc/report','/srv','/srv/report','/var','/var/log','/home','/home/operator'];
export const simHelp=[
 'pwd, whoami, ls [путь], cd [путь], cat ФАЙЛ, nano ФАЙЛ',
 'grep ТЕКСТ ФАЙЛ, tail -n 10 ФАЙЛ, ... | grep ТЕКСТ',
 'systemctl status|start|stop|restart report.service',
 'systemctl status|start|stop|restart database.service',
 'journalctl -u report.service -n 20, ss -ltn, ip -br addr',
 'curl -i http://192.168.1.10:8080/..., python3 /srv/report/report.py, clear'
].join('\n');
export function shellPath(cwd,p){
 const target=(p??'').startsWith('~')?'/home/operator'+p.slice(1):p??'';
 const pieces=(target.startsWith('/')?target:cwd+'/'+target).split('/');
 const stack=[];
 for(const x of pieces)if(x==='..')stack.pop();else if(x&&x!=='.')stack.push(x);
 return '/'+stack.join('/');
}
export const virtualPaths=()=>[...FILES_ALLOW,...Object.values(logPathByService)];
export const showLogs=(w,service='all',limit=130)=>w.logs.filter(l=>service==='all'||l.service===service).slice(-limit).map(l=>l.time+' '+l.service+' ['+l.level+'] '+l.message).join('\n')||'Записей пока нет.';
export function readVirtualFile(w,path) {
 if(Object.hasOwn(w.files,path))return w.files[path];
 const name=Object.keys(logPathByService).find(n=>logPathByService[n]===path);
 if(name)return showLogs(w,name);
 return null;
}
function tokenize(text){
 const tokens=[];let current='',quote=null;
 for(const char of text) {
  if(quote){if(char===quote)quote=null;else current+=char;continue;}
  if(char==='"'||char==="'"){quote=char;continue;}
  if(char==='|'){if(current)tokens.push(current);tokens.push('|');current='';continue;}
  if(/\s/.test(char)){if(current)tokens.push(current);current='';}
  else current+=char;
 }
 if(quote)throw Error('Закрой кавычку в команде.');
 if(current)tokens.push(current);return tokens;
}
const finiteLimit=(x,def)=>/^\d+$/.test(x??'')?Math.max(1,Math.min(130,Number(x))):def;
const normalizeUnit=x=>(x||'').replace(/\.service$/,'');
const result=(text,extra={})=>({text,...extra});
function one(w,cmd,argv){
 const path=p=>shellPath(w.cwd,p);
 switch(cmd){
  case 'help':return result(simHelp);
  case 'pwd':return result(w.cwd);
  case 'whoami':return result('operator');
  case 'clear':return result('',{clear:true});
  case 'echo':return result(argv.join(' '));
  case 'cd':{
   const p=argv[0]?path(argv[0]):'/home/operator';
   if(!builtIn.includes(p))return result('cd: '+p+': такого каталога нет.');
   w.cwd=p;return result('');
  }
  case 'ls':{
   const p=path(argv.find(x=>!x.startsWith('-'))||'.');
   if(virtualPaths().includes(p))return result(p.split('/').at(-1));
   if(!builtIn.includes(p))return result('ls: '+p+': не найдено.');
   const pre=p==='/'?'/':p+'/';
   const children=[...new Set([...builtIn,...virtualPaths()].filter(x=>x.startsWith(pre)&&x!==p).map(x=>x.slice(pre.length).split('/')[0]).filter(Boolean))].sort();
   return result(children.length?children.join('\n'):'Каталог пуст.');
  }
  case 'cat':{
   if(!argv.length)return result('Укажи файл: cat /путь/к/файлу');
   const p=path(argv[0]);return result(readVirtualFile(w,p)??'cat: '+p+': файл не найден.');
  }
  case 'nano':case 'vim':{
   const p=path(argv[0]||'.');
   if(!FILES_ALLOW.includes(p))return result(p+': файл для записи не найден.');
   return result('Файл открыт в редакторе стенда.',{tool:p===SCRIPT_PATH?'editor':'files',file:p});
  }
  case 'grep':{
   const p=path(argv[1]||'.'), str=readVirtualFile(w,p);
   return result(argv[0]&&str!=null?str.split('\n').filter(l=>l.includes(argv[0])).join('\n')||'Совпадений нет.':'Использование: grep ТЕКСТ ФАЙЛ');
  }
  case 'tail':{
   const i=argv.indexOf('-n'), n=i>=0?finiteLimit(argv[i+1],10):10;
   const file=argv.find((x,j)=>!x.startsWith('-')&&!(i>=0&&j===i+1));
   const str=file?readVirtualFile(w,path(file)):null;
   return result(str==null?'Использование: tail -n 10 /var/log/report.log':str.split('\n').slice(-n).join('\n'));
  }
  case 'systemctl':return result(controlService(w,normalizeUnit(argv[1]),argv[0]).text);
  case 'journalctl':{
   const ui=argv.indexOf('-u'), ni=argv.indexOf('-n');
   const service=ui<0?'all':normalizeUnit(argv[ui+1]);
   if(!['all','report','database'].includes(service))return result('Журнал: сервис не найден.');
   return result(showLogs(w,service,ni<0?35:finiteLimit(argv[ni+1],35)));
  }
  case 'ss':return result(['State  Local Address:Port   Process',...(w.services.report==='running'?['LISTEN '+LAB_HOST+':'+w.config.port+'   report']:[]),...(w.services.database==='running'?['LISTEN 127.0.0.1:5432     database']:[])].join('\n'));
  case 'ip':return result('lo     UP    127.0.0.1/8\neth0   UP    '+LAB_HOST+'/24');
  case 'curl':{
   const url=argv.find(a=>!a.startsWith('-'));
   if(!url)return result('Укажи адрес учебного сервера: curl -i http://'+LAB_HOST+':8080/...');
   const out=simRequest(w,url,'operator','curl');
   return result((out.status!=null?'HTTP/1.1 '+out.status+' '+out.title:out.title)+'\n\n'+out.body);
  }
  case 'python':case 'python3':{
   if(argv[0]==='--version')return result('Учебный исполнитель Python (ограниченный синтаксис)');
   if(path(argv[0]||'.')!==SCRIPT_PATH)return result('Учебный интерпретатор выполняет только файл '+SCRIPT_PATH+'.');
   const x=runReport(w);
   if(x.error)return result('Ошибка: '+x.error);
   return result(x.checks.map(v=>(v.pass?'OK ':'FAIL ') +v.name+' → '+JSON.stringify(v.actual)+(v.pass?'':'; ждали '+JSON.stringify(v.expected))).join('\n'));
  }
  default:return result(cmd+': этой команды в модели нет. Напиши help.');
 }
}
export function execSimShell(w,input){
 if(typeof input!=='string'||input.length>600)return result('Команда слишком длинна.');
 let tokens;
 try{tokens=tokenize(input);}catch(err){return result(err.message);}
 if(!tokens.length)return result('');
 const pipe=tokens.indexOf('|');
 if(pipe===0||tokens.filter(x=>x==='|').length>1)return result('Допускается одна команда и необязательный | grep ТЕКСТ.');
 if(pipe>=0&&(tokens[pipe+1]!=='grep'||tokens.length!==pipe+3))return result('После | поддерживается grep ТЕКСТ.');
 const base=pipe<0?tokens:tokens.slice(0,pipe);
 const out=one(w,base[0],base.slice(1));
 if(pipe>=0&&!out.tool&&!out.clear)out.text=out.text.split('\n').filter(l=>l.includes(tokens[pipe+2])).join('\n')||'Совпадений нет.';
 return out;
}
