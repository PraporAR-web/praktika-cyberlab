// Isolated interactive workstations for selected career cases.
// Commands are parsed against a small safe grammar; nothing executes on the host.
const models={
'dns-office':{
 initial:{address:'10.20.0.19'}, host:'dns-01', docs:'Корпоративный DNS: зона office.test. Файл записей /etc/office/dns.json. Сервис портала перенесён на 10.20.0.24. Записи в учебной модели применяются сразу.',
 files:{'/etc/office/dns.json':s=>JSON.stringify({'portal.office.test':s.address},null,2)},
 write:(s,p,b)=>{if(p!=='/etc/office/dns.json')return false;const x=JSON.parse(b);if(Object.keys(x).length!==1||!ipv4(x['portal.office.test']))throw Error('Ожидается JSON с одной A-записью и корректным IPv4.');s.address=x['portal.office.test'];return true},
 commands:['nslookup portal.office.test','curl http://portal.office.test','cat /etc/office/dns.json','dnsctl set portal.office.test ADDRESS'],
 exec:(s,c)=>{if(c==='nslookup portal.office.test'||c==='dig portal.office.test')return 'portal.office.test → '+s.address;if(c==='curl http://portal.office.test'||c==='curl http://portal.office.test/')return s.address==='10.20.0.24'?'HTTP 200 OK — портал доступен':'Ошибка подключения к '+s.address;if(c==='curl http://10.20.0.24')return 'HTTP 200 OK — портал доступен';const m=c.match(/^dnsctl set portal\.office\.test (\S+)$/);if(m){if(!ipv4(m[1]))throw Error('Некорректный IPv4.');s.address=m[1];return 'A-запись обновлена.'}},
 inspect:s=>'DNS: portal.office.test → '+s.address+'\nПроверка портала: '+(s.address==='10.20.0.24'?'200 OK':'нет соединения')},
'disk-space':{
 initial:{cache:20,archives:80},host:'files-01',docs:'Диск /data: 100 ГБ. Архивы сотрудников /data/archives защищены. Временный кеш /data/cache восстанавливаем. Рабочий резерв — минимум 10 ГБ. cachectl trim N — учебная команда, оставляет N ГБ кеша.',
 files:{'/etc/storage-policy.txt':()=> 'capacity=100 GB\nmin_free=10 GB\nprotected=/data/archives'},
 commands:['df -h','du -sh /data/*','cachectl trim N','cachectl clear'],
 exec:(s,c)=>{if(c==='df -h')return 'Filesystem  Size  Used  Avail\n/data       100G  '+(s.cache+s.archives)+'G  '+(100-s.cache-s.archives)+'G';if(c==='du -sh /data/*')return s.archives+'G /data/archives\n'+s.cache+'G /data/cache';if(c==='cachectl clear'){s.cache=0;return 'Временный кеш очищен.'}const m=c.match(/^cachectl trim (\d+)$/);if(m){const n=Number(m[1]);if(n>s.cache)throw Error('Нельзя увеличить кеш командой очистки.');s.cache=n;return 'Кеш уменьшен до '+n+' ГБ.'}},
 inspect:s=>'Свободно: '+(100-s.cache-s.archives)+' ГБ\nАрхивы: '+s.archives+' ГБ\nСохранение документа: '+(100-s.cache-s.archives>=10?'успешно':'недостаточный рабочий резерв')},
'gateway-office':{
 initial:{gateway:'',ip:'10.20.0.72'},host:'ws-sales',docs:'Офисная сеть 10.20.0.0/24. Маршрутизатор 10.20.0.1. Интерфейс eth0. Файл /etc/office/network.json — конфигурация учебного ПК; изменения применяются сразу.',
 files:{'/etc/office/network.json':s=>JSON.stringify({gateway:s.gateway,ip:s.ip},null,2)},
 write:(s,p,b)=>{if(p!=='/etc/office/network.json')return false;const x=JSON.parse(b);if(Object.keys(x).length!==2||!ipv4(x.ip)||(x.gateway!==''&&!ipv4(x.gateway)))throw Error('Некорректные сетевые параметры.');s.gateway=x.gateway;s.ip=x.ip;return true},
 commands:['ip route','ip addr','ping -c 1 10.20.0.1','ping -c 1 203.0.113.8','ip route replace default via ADDRESS'],
 exec:(s,c)=>{if(c==='ip route')return '10.20.0.0/24 dev eth0'+(s.gateway?'\ndefault via '+s.gateway+' dev eth0':'');if(c==='ip addr'||c==='ip a')return 'eth0: '+s.ip+'/24';if(c==='ping -c 1 10.20.0.1')return s.ip==='10.20.0.72'?'1 packet received':'0 packets received';if(c==='ping -c 1 203.0.113.8')return s.gateway==='10.20.0.1'&&s.ip==='10.20.0.72'?'1 packet received':'Network unreachable';const m=c.match(/^(?:sudo )?ip route (?:add|replace) default via (\S+)(?: dev eth0)?$/);if(m){if(!ipv4(m[1]))throw Error('Некорректный шлюз.');if(c.includes(' add ')&&s.gateway)throw Error('Маршрут уже существует.');s.gateway=m[1];return 'Маршрут обновлён.'}},
 inspect:s=>'Адрес: '+s.ip+'\nШлюз: '+(s.gateway||'не настроен')+'\nВнешний ресурс: '+(s.gateway==='10.20.0.1'&&s.ip==='10.20.0.72'?'доступен':'недоступен')},
'shared-folder':{
 initial:{role:'none'},host:'files-01',docs:'Папка шаблонов: /share/templates. Согласование: elena может читать, но не изменять. Роли none, reader, editor. ACL хранится в /etc/office/acl.json; учебный aclctl управляет прикладными ролями.',
 files:{'/etc/office/acl.json':s=>JSON.stringify({elena:s.role},null,2)},
 write:(s,p,b)=>{if(p!=='/etc/office/acl.json')return false;const x=JSON.parse(b);if(Object.keys(x).length!==1||!['none','reader','editor'].includes(x.elena))throw Error('Неизвестная роль.');s.role=x.elena;return true},
 commands:['aclctl show elena','aclctl set elena ROLE','aclctl test elena read','aclctl test elena write'],
 exec:(s,c)=>{if(c==='aclctl show elena')return 'elena: '+s.role;const m=c.match(/^aclctl set elena (none|reader|editor)$/);if(m){s.role=m[1];return 'Роль изменена.'}const t=c.match(/^aclctl test elena (read|write)$/);if(t)return (t[1]==='read'?s.role!=='none':s.role==='editor')?'Доступ разрешён':'Доступ запрещён'},
 inspect:s=>'elena: '+s.role+'\nЧтение: '+(s.role==='none'?'запрещено':'разрешено')+'\nЗапись: '+(s.role==='editor'?'разрешена':'запрещена')},
'service-recovery':{
 initial:{service:'stopped',port:9000},host:'calendar-01',docs:'Календарь: calendar.service, порт 9000. Клиенты используют http://calendar.office.test:9000. Хранилище исправно. Управление через systemctl.',
 files:{'/etc/calendar/service.conf':s=>'port='+s.port},
 commands:['systemctl status calendar','ss -ltn','curl http://calendar.office.test:9000','systemctl start calendar','systemctl restart calendar'],
 exec:(s,c)=>{if(/^(?:sudo )?systemctl status calendar(?:\.service)?$/.test(c))return 'calendar.service: '+(s.service==='running'?'active (running)':'inactive (dead)');const m=c.match(/^(?:sudo )?systemctl (start|restart|stop) calendar(?:\.service)?$/);if(m){s.service=m[1]==='stop'?'stopped':'running';return 'calendar.service: '+s.service}if(c==='ss -ltn')return s.service==='running'?'LISTEN 0 128 0.0.0.0:'+s.port:'Нет слушающего сокета';if(c==='curl http://calendar.office.test:9000')return s.service==='running'&&s.port===9000?'HTTP 200 OK — календарь':'Connection refused'},
 inspect:s=>'Служба: '+s.service+'\nПорт: '+s.port+'\nКалендарь: '+(s.service==='running'&&s.port===9000?'доступен':'недоступен')},
'permissions-linux':{
 initial:{mode:'640'},host:'ws-ops',docs:'Файл /home/operator/check.sh принадлежит operator:staff. Нужно запускать от имени владельца. Сохрани существующие права чтения и записи, не давай другим право записи.',
 files:{'/home/operator/check.sh':()=> '#!/bin/sh\nprintf "check OK\\n"'},
 commands:['ls -l check.sh','./check.sh','chmod u+x check.sh','chmod MODE check.sh'],
 exec:(s,c)=>{if(c==='ls -l check.sh'||c==='ls -l /home/operator/check.sh')return '-'+s.mode.split('').map(n=>(n&4?'r':'-')+(n&2?'w':'-')+(n&1?'x':'-')).join('')+' operator staff check.sh';if(c==='./check.sh'||c==='/home/operator/check.sh')return Number(s.mode[0])&1?'check OK':'Permission denied';const m=c.match(/^chmod (u\+x|[0-7]{3}) (?:check\.sh|\/home\/operator\/check\.sh)$/);if(m){s.mode=m[1]==='u+x'?String(Number(s.mode[0])|1)+s.mode.slice(1):m[1];return 'Права обновлены.'}},
 inspect:s=>'Режим: '+s.mode+'\nЗапуск владельцем: '+(Number(s.mode[0])&1?'разрешён':'запрещён')+'\nЗапись другими: '+((Number(s.mode[1])&2)||(Number(s.mode[2])&2)?'разрешена':'запрещена')}
};
Object.assign(models,{
'printer-queue':{
 initial:{queue:'paused',copies:3,others:2,printed:false},host:'print-01',docs:'Принтер office. Команда lpstat -t показывает состояние очереди. cupsenable office возобновляет печать. cancel ID удаляет конкретное задание. В этой модели проверка печати отдельная, задания коллег нельзя отменять.',
 files:{'/var/log/print.log':s=>'office: '+s.queue+'\nВиктор: '+s.copies+' копий\nКоллеги: '+s.others+' задания'},
 commands:['lpstat -t','cupsenable office','cancel office-12','cancel office-13','printctl test'],
 exec:(s,c)=>{if(c==='lpstat -t')return 'printer office '+s.queue+'\n'+[11,12,13].filter(i=>!(s.cancelled||[]).includes('cancel office-'+i)).slice(0,s.copies).map(i=>'office-'+i+' viktor').join('\n')+'\n'+Array.from({length:s.others},(_,i)=>'office-'+(21+i)+' colleague').join('\n');if(c==='cupsenable office'){s.queue='running';return 'Принтер включён.'}if(c==='cupsdisable office'){s.queue='paused';return 'Печать остановлена.'}if(/^cancel office-(12|13)$/.test(c)){s.cancelled??=[];if(s.cancelled.includes(c))return 'Задание уже удалено.';s.cancelled.push(c);s.copies--;return 'Дубликат отменён.'}if(c==='cancel -a'){s.copies=0;s.others=0;return 'Все задания отменены, включая чужие.'}if(c==='printctl test'){s.printed=s.queue==='running'&&s.copies===1&&s.others===2;return s.printed?'Тестовая печать успешна.':'Проверь очередь и задания.'}},
 inspect:s=>'Очередь: '+s.queue+'\nКопии Виктора: '+s.copies+'\nЗадания коллег: '+s.others},
'clock-sync':{
 initial:{sync:'off',source:'',offset:120},host:'ws-finance',docs:'Корпоративный источник времени time.office.test. Файл /etc/systemd/timesyncd.conf задаёт NTP-сервер. Включение NTP: timedatectl set-ntp true. В модели синхронизация происходит сразу, если источник корректен.',
 files:{'/etc/systemd/timesyncd.conf':s=>'[Time]\nNTP='+s.source+'\n'},
 write:(s,p,b)=>{if(p!=='/etc/systemd/timesyncd.conf')return false;const m=b.match(/^NTP=([a-z0-9.-]+)$/m);if(!m)throw Error('Нужна строка NTP=имя_сервера.');s.source=m[1];s.offset=s.sync==='on'&&s.source==='time.office.test'?0:120;return true},
 commands:['timedatectl status','timedatectl set-ntp true','timedatectl set-ntp false','timectl source HOST'],
 exec:(s,c)=>{if(c==='timedatectl'||c==='timedatectl status')return 'NTP: '+s.sync+'\nИсточник: '+(s.source||'не настроен')+'\nОтставание: '+s.offset+' мин';const m=c.match(/^(?:sudo )?timedatectl set-ntp (true|false)$/);const n=c.match(/^timectl source ([a-z0-9.-]+)$/);if(m||n){if(m)s.sync=m[1]==='true'?'on':'off';else s.source=n[1];s.offset=s.sync==='on'&&s.source==='time.office.test'?0:120;return 'Настройки времени обновлены.'}},
 inspect:s=>'Отставание: '+s.offset+' мин\nNTP: '+s.sync+'\nИсточник: '+(s.source||'нет')},
'backup-restore':{
 initial:{scope:'',destination:'',intact:true},host:'backup-01',docs:'Снимок 2026-01-10 содержит contract.docx. Восстановление в /restore не затрагивает действующие документы. В учебной системе backupctl restore FILE DESTINATION восстанавливает отдельный файл.',
 files:{'/backup/2026-01-10/manifest.txt':()=> 'contract.docx\ninvoice.docx\ncontacts.csv','/restore/manifest.txt':s=>s.destination==='/restore'?s.scope:'(пусто)'},
 commands:['backupctl list','backupctl restore FILE DESTINATION','ls /restore'],
 exec:(s,c)=>{if(c==='backupctl list')return '2026-01-10: contract.docx, invoice.docx, contacts.csv';if(c==='ls /restore')return s.destination==='/restore'?s.scope:'(пусто)';const m=c.match(/^backupctl restore (contract\.docx|invoice\.docx|contacts\.csv|all) (\/restore|\/share)$/);if(m){s.scope=m[1];s.destination=m[2];if(m[2]==='/share')s.intact=false;return 'Восстановление выполнено.'}},
 inspect:s=>'Восстановленный объект: '+(s.scope||'нет')+'\nПапка: '+(s.destination||'нет')+'\nДействующие документы: '+(s.intact?'сохранены':'перезаписаны')},
'duplicate-ip':{
 initial:{old:'10.20.0.45',new:'10.20.0.45'},host:'dhcp-01',docs:'Существующая резервация WS-12: 10.20.0.45. Свободный диапазон для нового терминала: 10.20.0.180–189. Файл /etc/office/leases.json содержит адреса. dhcpctl — учебная команда настройки резерваций.',
 files:{'/etc/office/leases.json':s=>JSON.stringify({'WS-12':s.old,'NEW-01':s.new},null,2)},
 write:(s,p,b)=>{if(p!=='/etc/office/leases.json')return false;const x=JSON.parse(b);if(Object.keys(x).length!==2||!ipv4(x['WS-12'])||!ipv4(x['NEW-01']))throw Error('Нужны два корректных IPv4-адреса.');s.old=x['WS-12'];s.new=x['NEW-01'];return true},
 commands:['dhcpctl list','dhcpctl set NEW-01 ADDRESS','dhcpctl set WS-12 ADDRESS'],
 exec:(s,c)=>{if(c==='dhcpctl list')return 'WS-12 '+s.old+'\nNEW-01 '+s.new;const m=c.match(/^dhcpctl set (WS-12|NEW-01) (\S+)$/);if(m){if(!ipv4(m[2]))throw Error('Некорректный адрес.');s[m[1]==='WS-12'?'old':'new']=m[2];return 'Резервация обновлена.'}},
 inspect:s=>'WS-12: '+s.old+'\nNEW-01: '+s.new+'\nКонфликт: '+(s.old===s.new?'есть':'нет')},
'file-extension':{
 initial:{separator:',',preserve:'yes'},host:'ws-finance',docs:'Выгрузка /data/sales.txt — исходный файл. importctl preview SEP показывает результат импорта с выбранным разделителем (comma, semicolon, tab). importctl apply SEP сохраняет настройки импорта, не меняя оригинал.',
 files:{'/data/sales.txt':()=> 'id;sum;date\nA17;1200;2026-01-11'},
 commands:['cat /data/sales.txt','importctl preview SEP','importctl apply SEP'],
 exec:(s,c)=>{const m=c.match(/^importctl (preview|apply) (comma|semicolon|tab)$/);if(m){const sep={comma:',',semicolon:';',tab:'\t'}[m[2]];if(m[1]==='apply')s.separator=sep;return JSON.stringify('id;sum;date\nA17;1200;2026-01-11'.split('\n').map(l=>l.split(sep)),null,2)}},
 inspect:s=>'Столбцов: '+('id;sum;date'.split(s.separator).length)+'\nОригинал: сохранён'},
'git-restore':{
 initial:{command:'',config:'port=broken',notes:'Полезные изменения'},host:'dev-01',docs:'Индекс Git содержит config.ini с port=9000. notes.md содержит полезную локальную работу. Восстановить можно только нужный файл, либо вручную вернуть прежнее значение.',
 files:{'config.ini':s=>s.config,'notes.md':s=>s.notes},
 write:(s,p,b)=>{if(p==='config.ini'){s.config=b.trim();return true}if(p==='notes.md'){s.notes=b;return true}return false},
 commands:['git status --short','git diff','git restore PATH','git show :config.ini'],
 exec:(s,c)=>{if(c==='git status'||c==='git status --short')return (s.config!=='port=9000'?' M config.ini\n':'')+(s.notes!=='Исходные заметки'?' M notes.md':'');if(c==='git diff')return 'config.ini:\n-port=9000\n+'+s.config+'\nnotes.md:\n+'+s.notes;if(c==='git show :config.ini')return 'port=9000';const m=c.match(/^git restore (?:-- )?(?:\.\/)?(config\.ini|notes\.md|\.)$/);if(m){if(m[1]!=='notes.md')s.config='port=9000';if(m[1]!=='config.ini')s.notes='Исходные заметки';s.command=c;return 'Рабочее дерево обновлено.'}},
 inspect:s=>'Конфигурация: '+s.config+'\nЗаметки: '+s.notes},
'json-import':{
 initial:{config:'{"port":9000,"debug":true,}'},host:'dev-02',docs:'Приложение читает /etc/demo/config.json. Требуются прежний порт 9000 и debug=true. Для проверки синтаксиса используется python3 -m json.tool. Файл можно сохранять даже с ошибкой, чтобы наблюдать результат.',
 files:{'/etc/demo/config.json':s=>s.config},
 write:(s,p,b)=>{if(p!=='/etc/demo/config.json')return false;s.config=b;return true},
 commands:['cat /etc/demo/config.json','python3 -m json.tool /etc/demo/config.json','appctl check'],
 exec:(s,c)=>{if(c==='python3 -m json.tool /etc/demo/config.json'){try{return JSON.stringify(JSON.parse(s.config),null,2)}catch{return 'JSONDecodeError: неверный синтаксис'}}if(c==='appctl check'){try{const x=JSON.parse(s.config);return x.port===9000&&x.debug===true?'Конфигурация загружена.':'Некорректные параметры.'}catch{return 'Ошибка чтения JSON.'}}},
 inspect:s=>{try{const x=JSON.parse(s.config);return 'JSON корректен\nПорт: '+x.port+'\nОтладка: '+x.debug}catch{return 'JSON не читается.'}}},
'backup-age':{
 initial:{interval:72,enabled:'off',run:'no',age:72},host:'backup-01',docs:'Допустимая потеря данных: 24 часа. Учебная команда backupctl schedule HOURS задаёт интервал, backupctl enable включает расписание, backupctl run создаёт копию.',
 files:{'/etc/backup/schedule.json':s=>JSON.stringify({interval:s.interval,enabled:s.enabled==='on'},null,2)},
 write:(s,p,b)=>{if(p!=='/etc/backup/schedule.json')return false;const x=JSON.parse(b);if(!Number.isInteger(x.interval)||x.interval<1||x.interval>168||typeof x.enabled!=='boolean')throw Error('Нужны interval (1–168) и enabled (boolean).');s.interval=x.interval;s.enabled=x.enabled?'on':'off';return true},
 commands:['backupctl status','backupctl schedule HOURS','backupctl enable','backupctl run'],
 exec:(s,c)=>{if(c==='backupctl status')return 'Последняя копия: '+s.age+' ч назад\nРасписание: '+s.enabled+'\nИнтервал: '+s.interval+' ч';if(c==='backupctl enable'){s.enabled='on';return 'Расписание включено.'}if(c==='backupctl disable'){s.enabled='off';return 'Расписание отключено.'}if(c==='backupctl run'){s.age=0;s.run='yes';return 'Копия создана.'}const m=c.match(/^backupctl schedule (\d+)$/);if(m){const n=Number(m[1]);if(n<1||n>168)throw Error('Интервал от 1 до 168 часов.');s.interval=n;return 'Интервал обновлён.'}},
 inspect:s=>'Возраст копии: '+s.age+' ч\nРасписание: '+s.enabled+'\nИнтервал: '+s.interval+' ч'},
'dhcp-pool':{
 initial:{start:150,end:150},host:'dhcp-01',docs:'Для новых клиентов выделен свободный диапазон 10.20.0.150–199. Требуется минимум 10 адресов. Учебная конфигурация /etc/office/pool.json содержит последние октеты start/end.',
 files:{'/etc/office/pool.json':s=>JSON.stringify({start:s.start,end:s.end},null,2)},
 write:(s,p,b)=>{if(p!=='/etc/office/pool.json')return false;const x=JSON.parse(b);if(!Number.isInteger(x.start)||!Number.isInteger(x.end)||x.start<1||x.end>254||x.start>x.end)throw Error('Некорректный диапазон.');s.start=x.start;s.end=x.end;return true},
 commands:['dhcpctl pool','dhcpctl pool set START END'],
 exec:(s,c)=>{if(c==='dhcpctl pool')return '10.20.0.'+s.start+'–10.20.0.'+s.end;const m=c.match(/^dhcpctl pool set (\d+) (\d+)$/);if(m){const a=Number(m[1]),b=Number(m[2]);if(a<1||b>254||a>b)throw Error('Некорректный диапазон.');s.start=a;s.end=b;return 'Пул обновлён.'}},
 inspect:s=>'Адресов в пуле: '+(s.end-s.start+1)+'\nПересечение с зарезервированной областью: '+(s.start<150||s.end>199?'есть':'нет')}
});

const portalLogs=['10:00 INFO mail started','10:13 WARN disk usage 70%','10:15 ERROR portal connection refused','10:17 INFO portal started'];
Object.assign(models,{
'log-time':{
 initial:{time:'',service:'',report:''},host:'logs-01',docs:'Журнал /var/log/office.log содержит события нескольких служб. Для поиска используй cat, grep или journalctl -u portal. В /tmp/incident.txt запиши время и службу найденного события в формате time=HH:MM и service=NAME (по одной строке).',
 files:{'/var/log/office.log':()=>portalLogs.join('\n'),'/tmp/incident.txt':s=>s.report},
 writable:['/tmp/incident.txt'],
 write:(s,p,b)=>{if(p!=='/tmp/incident.txt')return false;const lines=b.trim().split(/\r?\n/);const parsed=Object.fromEntries(lines.map(l=>l.trim().split('=')));if(lines.length!==2||!/^\d{2}:\d{2}$/.test(parsed.time||'')||!/^[a-z-]+$/.test(parsed.service||''))throw Error('Ожидаются строки time=HH:MM и service=NAME.');s.time=parsed.time;s.service=parsed.service;s.report=b;return true},
 commands:['cat /var/log/office.log','grep ERROR /var/log/office.log','journalctl -u SERVICE'],
 exec:(s,c)=>{const grep=c.match(/^grep (ERROR|WARN|INFO|10:15|portal) \/var\/log\/office\.log$/);if(grep)return portalLogs.filter(l=>l.includes(grep[1])).join('\n')||'Нет совпадений.';const j=c.match(/^journalctl -u ([a-z-]+)(?:\.service)?$/);if(j)return portalLogs.filter(l=>l.split(' ')[2]===j[1]).join('\n')||'Нет записей.'},
 inspect:s=>'Отчёт: '+(s.time&&s.service?s.time+' · '+s.service:'не заполнен')+'\nСовпадения в журнале:\n'+(portalLogs.filter(l=>l.startsWith(s.time+' ')&&l.split(' ')[2]===s.service).join('\n')||'нет')},
'ssh-key':{
 initial:{file:'',privateExposed:false},host:'ws-dev',docs:'Передавать администратору следует только публичную часть ключевой пары. В учебной модели keyctl send PATH прикрепляет файл к заявке. Все содержимое файлов условное, действительных ключей здесь нет.',
 files:{'/home/denis/.ssh/id_ed25519.pub':()=> 'ssh-ed25519 [учебная публичная часть] denis@ws-dev','/home/denis/.ssh/id_ed25519':()=> '[СЕКРЕТНАЯ ЧАСТЬ: учебный заполнитель]'},
 commands:['ls ~/.ssh','keyctl send PATH','keyctl status'],
 exec:(s,c)=>{if(c==='ls ~/.ssh'||c==='ls -l ~/.ssh')return 'id_ed25519\nid_ed25519.pub';if(c==='keyctl status')return 'Прикреплено: '+(s.file||'нет')+'\nУтечка приватной части: '+(s.privateExposed?'да':'нет');const m=c.match(/^keyctl send ((?:~\/\.ssh\/|\/home\/denis\/\.ssh\/)?id_ed25519(?:\.pub)?)$/);if(m){s.file=m[1];if(!m[1].endsWith('.pub'))s.privateExposed=true;return 'Файл прикреплён к учебной заявке.'}},
 inspect:s=>'Отправленный файл: '+(s.file||'нет')+'\nПриватная часть раскрыта: '+(s.privateExposed?'да':'нет')},
'phishing-report':{
 initial:{report:'',credentials:'no',headers:'yes',deleted:false},host:'mail-01',docs:'Официальный адрес поддержки helpdesk@office.test. Подозрительное письмо хранится в /mail/suspicious.eml. Учебная команда mailctl report ADDRESS отправляет копию письма с оригинальными заголовками в выбранный внутренний адрес. Никаких внешних отправок нет.',
 files:{'/mail/suspicious.eml':()=> 'From: support@office-help.example\nTo: marina@office.test\nSubject: Срочная смена пароля\n\nПерейдите по ссылке https://login-office.example.test/reset'},
 commands:['cat /mail/suspicious.eml','mailctl report ADDRESS','mailctl status','mailctl quarantine'],
 exec:(s,c)=>{if(c==='mailctl status')return 'Копия направлена: '+(s.report||'нет')+'\nЗаголовки: '+s.headers;if(c==='mailctl quarantine')return 'Письмо изолировано; оригинал сохранён.';if(c==='mailctl delete'){s.deleted=true;s.headers='no';return 'Оригинал удалён.'}const m=c.match(/^mailctl report ([a-z0-9._-]+@[a-z0-9.-]+)$/i);if(m){if(s.deleted)throw Error('Оригинал недоступен.');s.report=m[1].toLowerCase();return 'Копия с заголовками зарегистрирована.'}},
 inspect:s=>'Получатель отчёта: '+(s.report||'нет')+'\nДоказательства: '+(s.headers==='yes'?'сохранены':'потеряны')},
'browser-cache':{
 initial:{action:'',passwords:'keep',cached:1},host:'ws-sales',docs:'Версия портала на сервере — 2. Для учебного браузера browserctl open portal показывает обычную загрузку, browserctl private portal — отдельную сессию. browserctl refresh portal --no-cache обновляет страницу без кеша; browserctl clear portal очищает кеш только портала. Реальных запросов нет.',
 files:{'/browser/cache/portal.meta':s=>'cached_version='+s.cached+'\nserver_version=2\npasswords='+s.passwords},
 commands:['browserctl open portal','browserctl private portal','browserctl refresh portal --no-cache','browserctl clear portal'],
 exec:(s,c)=>{if(c==='browserctl open portal'){if(!s.cached)s.cached=2;return 'Портал v'+s.cached}if(c==='browserctl private portal')return 'Портал v2 (приватная сессия)';if(c==='browserctl refresh portal --no-cache'){s.action='hard-refresh';s.cached=2;return 'Портал v2'}if(c==='browserctl clear portal'){s.action='clear-site-cache';s.cached=0;return 'Кеш портала очищен.'}if(c==='browserctl reset-all'){s.passwords='delete';s.cached=0;return 'Все данные браузера удалены.'}},
 inspect:s=>'Обычная сессия при следующей загрузке: v'+(s.cached||2)+'\nПароли: '+(s.passwords==='keep'?'сохранены':'удалены')},
'storage-units':{
 initial:{extra:0},host:'export-01',docs:'1 ГБ = 1000 МБ в данной задаче. На диске 2000 МБ свободно, ещё 2000 МБ занято восстанавливаемым кешем. Экспорт требует 2400 МБ и 100 МБ резерва. Учебная cachectl free N освобождает N МБ дополнительно.',
 files:{'/data/export-plan.txt':()=> 'sales-1.csv 800 MB\nsales-2.csv 800 MB\nsales-3.csv 800 MB\nreserve 100 MB'},
 commands:['df -m','du -sm /data/cache','cachectl free N','exportctl check'],
 exec:(s,c)=>{if(c==='df -m')return 'Доступно: '+(2000+s.extra)+' MB';if(c==='du -sm /data/cache')return (2000-s.extra)+' MB /data/cache';if(c==='exportctl check')return 2000+s.extra>=2500?'Места достаточно для выгрузки и резерва.':'Не хватает '+(500-s.extra)+' MB';const m=c.match(/^cachectl free (\d+)$/);if(m){const n=Number(m[1]);if(n>2000-s.extra)throw Error('В кеше нет столько места.');s.extra+=n;return 'Освобождено '+n+' MB.'}},
 inspect:s=>'Доступно до выгрузки: '+(2000+s.extra)+' МБ\nОстаток после выгрузки: '+(s.extra-400)+' МБ'},
'least-privilege':{
 initial:{path:'/',role:'none'},host:'exchange-01',docs:'Подрядчик contractor подключается из гостевой сети. Согласованный каталог /exchange/project. Роли none, reader, uploader, admin. uploader разрешает загрузку в назначенный каталог, но не чтение чужих файлов. Файл /etc/exchange/acl.json хранит настройки.',
 files:{'/etc/exchange/acl.json':s=>JSON.stringify({path:s.path,role:s.role},null,2)},
 write:(s,p,b)=>{if(p!=='/etc/exchange/acl.json')return false;const x=JSON.parse(b);if(!['/','/exchange/project','/exchange/other'].includes(x.path)||!['none','reader','uploader','admin'].includes(x.role))throw Error('Неизвестный каталог или роль.');s.path=x.path;s.role=x.role;return true},
 commands:['aclctl show contractor','aclctl grant contractor PATH ROLE','aclctl test contractor upload','aclctl test contractor read-other'],
 exec:(s,c)=>{if(c==='aclctl show contractor')return s.path+' '+s.role;const m=c.match(/^aclctl grant contractor (\/|\/exchange\/(?:project|other)) (none|reader|uploader|admin)$/);if(m){s.path=m[1];s.role=m[2];return 'Настройки доступа обновлены.'}if(c==='aclctl test contractor upload')return (s.role==='admin'||s.role==='uploader'&&s.path==='/exchange/project')?'Разрешено':'Запрещено';if(c==='aclctl test contractor read-other')return s.role==='admin'?'Разрешено':'Запрещено'},
 inspect:s=>'Каталог: '+s.path+'\nРоль: '+s.role+'\nЗагрузка проекта: '+(s.role==='admin'||s.role==='uploader'&&s.path==='/exchange/project'?'разрешена':'запрещена')+'\nЧужие документы: '+(s.role==='admin'?'доступны':'недоступны')}
});

Object.assign(models,{
'proxy-502':{
 initial:{backend:8101,proxy:8100,active:8100,running:true},host:'web-01',docs:'Прокси принимает запросы на 80. Backend приложения слушает 8101. Учебный файл /etc/nginx/upstream.conf содержит строку proxy_pass http://127.0.0.1:PORT;. Изменение вступает в силу после nginx -s reload. nginx -t проверяет синтаксис, не доступность backend.',
 files:{'/etc/nginx/upstream.conf':s=>'proxy_pass http://127.0.0.1:'+s.proxy+';\n','/var/log/nginx/error.log':s=>s.active===s.backend&&s.running?'upstream available':'connect() failed: upstream 127.0.0.1:'+s.active},
 writable:['/etc/nginx/upstream.conf'],
 write:(s,p,b)=>{if(p!=='/etc/nginx/upstream.conf')return false;const m=b.trim().match(/^proxy_pass\s+http:\/\/127\.0\.0\.1:(\d+);$/);if(!m||Number(m[1])<1||Number(m[1])>65535)throw Error('Неверная директива proxy_pass.');s.proxy=Number(m[1]);return true},
 commands:['ss -ltn','curl http://localhost','curl http://127.0.0.1:8101','nginx -t','nginx -s reload','systemctl restart nginx'],
 exec:(s,c)=>{if(c==='ss -ltn')return 'LISTEN 0.0.0.0:80\nLISTEN 127.0.0.1:'+s.backend;if(c==='curl http://localhost')return s.running&&s.active===s.backend?'HTTP 200 OK':'HTTP 502 Bad Gateway';if(c==='curl http://127.0.0.1:8101')return 'HTTP 200 OK';if(/^(?:sudo )?nginx -t$/.test(c))return 'configuration syntax is ok';if(/^(?:sudo )?(?:nginx -s reload|systemctl (?:restart|reload) nginx)$/.test(c)){s.active=s.proxy;s.running=true;return 'Конфигурация применена.'}},
 inspect:s=>'Прокси: '+s.active+'\nBackend: '+s.backend+'\nHTTP: '+(s.running&&s.active===s.backend?'200':'502')},
'firewall-port':{
 initial:{ssh:true,web:false,other:false},host:'edge-01',docs:'Входящий TCP 443 необходим для сайта. TCP 22 используется администраторами. Политика по умолчанию deny. В учебной модели ufw allow/deny PORT/tcp меняет правила для портов 22, 443 и 8080.',
 files:{'/etc/firewall/policy.txt':()=> 'default incoming deny\n22/tcp management\n443/tcp public web\n8080/tcp internal only'},
 commands:['ufw status','ufw allow 443/tcp','ufw deny 8080/tcp','curl https://portal.office.test'],
 exec:(s,c)=>{if(/^(?:sudo )?ufw status$/.test(c))return 'Default: deny\n22/tcp '+(s.ssh?'ALLOW':'DENY')+'\n443/tcp '+(s.web?'ALLOW':'DENY')+'\n8080/tcp '+(s.other?'ALLOW':'DENY');const m=c.match(/^(?:sudo )?ufw (allow|deny|delete allow) (22|443|8080)(?:\/tcp)?$/);if(m){s[{'22':'ssh','443':'web','8080':'other'}[m[2]]]=m[1]==='allow';return 'Правило обновлено.'}if(c==='curl https://portal.office.test')return s.web?'HTTP 200 OK':'Connection timed out'},
 inspect:s=>'HTTPS: '+(s.web?'доступен':'заблокирован')+'\nSSH: '+(s.ssh?'сохранён':'потерян')+'\nВнутренний порт: '+(s.other?'открыт':'защищён')},
'log-rotation':{
 initial:{days:30,rotate:'off',used:18},host:'logs-01',docs:'Требуется хранить журналы не менее 7 и не более 14 дней в этой модели. logrotate конфиг /etc/logrotate.d/office: daily и rotate N. logrotate -f применяет ротацию. Исходный журнал остаётся доступен.',
 files:{'/etc/logrotate.d/office':s=>'/var/log/office.log {\n daily\n rotate '+s.days+'\n}\n','/var/log/office.log':()=> '09:00 INFO application started'},
 writable:['/etc/logrotate.d/office'],
 write:(s,p,b)=>{if(p!=='/etc/logrotate.d/office')return false;const m=b.match(/^\s*rotate\s+(\d+)\s*$/m);if(!m||!/\bdaily\b/.test(b)||Number(m[1])>365)throw Error('Ожидается daily и rotate N.');s.days=Number(m[1]);s.rotate='off';return true},
 commands:['du -sh /var/log','cat /etc/logrotate.d/office','logrotate -d /etc/logrotate.d/office','logrotate -f /etc/logrotate.d/office'],
 exec:(s,c)=>{if(c==='du -sh /var/log')return s.used+'G /var/log';if(c==='logrotate -d /etc/logrotate.d/office')return 'Проверка: ежедневная ротация, '+s.days+' копий';if(/^(?:sudo )?logrotate -f \/etc\/logrotate\.d\/office$/.test(c)){s.rotate='on';s.used=Math.min(18,s.days);return 'Ротация выполнена.'}},
 inspect:s=>'Хранение: '+s.days+' дней\nРотация: '+s.rotate+'\nЗанято: '+s.used+' ГБ'},
'cron-backup':{
 initial:{schedule:'0 3 * * 0',enabled:false,backup:false},host:'backup-02',docs:'Задача backupctl run создаёт резервную копию. Требование: ежедневно в 02:00–04:00. Учебный crontab доступен как /etc/office/backup.cron: пять полей времени и команда backupctl run. Сохранение расписания включает его.',
 files:{'/etc/office/backup.cron':s=>s.schedule+' backupctl run\n'},
 write:(s,p,b)=>{if(p!=='/etc/office/backup.cron')return false;const m=b.trim().match(/^([0-5]?\d) ([0-2]?\d) (\*|\d+) (\*|\d+) (\*|\d+) backupctl run$/);if(!m||Number(m[2])>23)throw Error('Некорректное расписание cron.');s.schedule=m.slice(1).join(' ');s.enabled=true;return true},
 commands:['crontab -l','backupctl run','backupctl status'],
 exec:(s,c)=>{if(c==='crontab -l')return s.enabled?s.schedule+' backupctl run':'no active crontab';if(c==='backupctl run'){s.backup=true;return 'Резервная копия создана.'}if(c==='backupctl status')return s.backup?'Последняя копия успешна':'Новой копии нет'},
 inspect:s=>'Расписание: '+(s.enabled?s.schedule:'не активно')+'\nКопия: '+(s.backup?'есть':'нет')},
'git-conflict':{
 initial:{config:'<<<<<<< HEAD\nport=9000\n=======\nport=9100\n>>>>>>> feature\nmode=production',merged:false},host:'dev-03',docs:'Ветка feature переносит приложение на 9100, режим production необходимо сохранить. Файл config.ini содержит конфликт. После ручного объединения git add config.ini отмечает его разрешённым. git status показывает текущее состояние.',
 files:{'config.ini':s=>s.config},
 write:(s,p,b)=>{if(p!=='config.ini')return false;s.config=b;s.merged=false;return true},
 commands:['git status','git diff','git add config.ini'],
 exec:(s,c)=>{if(c==='git status')return s.merged?'All conflicts fixed.':'Unmerged paths: config.ini';if(c==='git diff')return s.config;if(c==='git add config.ini'){if(/<<<<<<<|=======|>>>>>>>/.test(s.config))return 'Конфликтные маркеры остались.';s.merged=true;return 'Файл отмечен разрешённым.'}},
 inspect:s=>'Конфликт: '+(s.merged?'отмечен разрешённым':'не разрешён')+'\n'+s.config},
'api-token':{
 initial:{token:'old',revoked:false,secretInLog:true},host:'api-01',docs:'Секреты в учебной модели условные. Токен old попал в журнал. Учебная команда tokenctl issue создаёт новый токен, tokenctl revoke old отзывает прежний, logctl redact token удаляет секрет из доступной копии журнала без удаления событий. Клиент читает /etc/client/auth.json.',
 files:{'/etc/client/auth.json':s=>JSON.stringify({token:s.token},null,2),'/var/log/client.log':s=>'09:02 INFO request token='+(s.secretInLog?'old':'[REDACTED]')},
 writable:['/etc/client/auth.json'],
 write:(s,p,b)=>{if(p!=='/etc/client/auth.json')return false;const x=JSON.parse(b);if(!['old','new'].includes(x.token))throw Error('Неизвестный учебный токен.');s.token=x.token;return true},
 commands:['tokenctl status','tokenctl issue','tokenctl revoke old','logctl redact token','clientctl check'],
 exec:(s,c)=>{if(c==='tokenctl status')return 'old: '+(s.revoked?'revoked':'active')+'\nnew: '+(s.issued?'active':'not issued');if(c==='tokenctl issue'){s.issued=true;return 'Выдан условный токен new.'}if(c==='tokenctl revoke old'){s.revoked=true;return 'Старый токен отозван.'}if(c==='logctl redact token'){s.secretInLog=false;return 'Секрет скрыт, событие сохранено.'}if(c==='clientctl check')return (s.token==='new'&&s.issued||s.token==='old'&&!s.revoked)?'HTTP 200':'HTTP 401'},
 inspect:s=>'Клиент: '+s.token+'\nНовый токен: '+(s.issued?'выдан':'нет')+'\nСтарый токен: '+(s.revoked?'отозван':'действует')+'\nСекрет в журнале: '+(s.secretInLog?'есть':'скрыт')}
});

function ipv4(x){return typeof x==='string'&&/^\d{1,3}(?:\.\d{1,3}){3}$/.test(x)&&x.split('.').every(n=>Number(n)<=255)}
const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const workstationIds=Object.keys(models);
export function createStation(id){const m=models[id];return m?{values:{...m.initial},history:[],checks:0}:null}
export function stationFor(state,id){if(!models[id])return null;state.stations??={};return state.stations[id]??=createStation(id)}
function log(st,c,out){st.history.push({command:c,output:String(out)});st.history=st.history.slice(-60);return String(out)}
export function stationCommand(id,st,input){const m=models[id],c=String(input??'').trim().replace(/\s+/g,' ');if(!m||!c||c.length>250)return '';try{if(c==='clear'){st.history=[];return ''}if(c==='help')return log(st,c,'Доступные команды этой модели:\n'+m.commands.join('\n')+'\ncat PATH · ls · clear');if(c==='ls')return log(st,c,Object.keys(m.files).join('\n'));if(c.startsWith('cat ')){const f=m.files[c.slice(4)];return log(st,c,typeof f==='function'?f(st.values):'Файл не найден.')}const out=m.exec(st.values,c);return log(st,c,out??'Команда не реализована в этом учебном стенде. Введи help.')}catch(err){return log(st,c,'Ошибка: '+err.message)}}
export function stationSave(id,st,path,body){const m=models[id];if(!m||!m.write||typeof body!=='string'||body.length>4000)return {ok:false,text:'Файл недоступен для записи.'};try{if(!m.write(st.values,path,body))return {ok:false,text:'Файл доступен только для чтения.'};log(st,'save '+path,'Файл сохранён. Проверь, требуется ли применение настроек.');return {ok:true,text:'Настройки сохранены.'}}catch(err){return {ok:false,text:'Не удалось сохранить: '+err.message}}}
export function stationCheck(id,st){const m=models[id];if(!m)return '';st.checks++;return log(st,'Проверка результата',m.inspect(st.values))}
export function stationView(id,st,view){const m=models[id];if(!m||!st)return '';const path=Object.hasOwn(m.files,view.file)?view.file:Object.keys(m.files)[0];const mode=view.mode||'terminal';const editable=!!m.write&&(!m.writable||m.writable.includes(path));return '<section class="workstation"><div class="os-panelbar"><strong>РАБОЧИЙ СТЕНД · '+e(m.host)+'</strong><button type="button" class="secondary" data-action="station-reset" title="Восстановить начальное состояние">Сбросить стенд</button></div><div class="station-tabs">'+[['terminal','Терминал'],['files','Файлы'],['docs','Документация'],['check','Проверка']].map(([k,n])=>'<button type="button" class="secondary" data-station-mode="'+k+'" aria-pressed="'+(mode===k)+'">'+n+'</button>').join('')+'</div><div class="station-body">'+(mode==='terminal'?'<div class="shell-output station-output" id="station-output">'+st.history.map(h=>'<div class="command-line">operator@'+e(m.host)+':~$ '+e(h.command)+'</div><pre>'+e(h.output)+'</pre>').join('')+(st.history.length?'':'<p class="fine">Введи help для списка поддерживаемых команд.</p>')+'</div><form id="station-command" class="inline-form"><label class="sr-only" for="station-input">Команда</label><input id="station-input" name="command" autocomplete="off" spellcheck="false" maxlength="250" required placeholder="Команда…"><button class="primary">Выполнить</button></form>':mode==='files'?'<div class="station-files">'+Object.keys(m.files).map(p=>'<button class="doc-link" data-station-file="'+e(p)+'">'+e(p)+'</button>').join('')+'</div><form id="station-file"><input type="hidden" name="path" value="'+e(path)+'"><label for="station-source">'+e(path)+'</label><textarea id="station-source" class="editor-source" name="body" spellcheck="false" '+(editable?'':'readonly')+'>'+e(view.fileDraft??m.files[path](st.values))+'</textarea>'+(editable?'<button class="primary">Сохранить</button>':'<p class="fine">Только чтение</p>')+'</form>':mode==='docs'?'<h3>Внутренняя инструкция</h3><p>'+e(m.docs)+'</p><p class="fine">Общие принципы доступны в Академии.</p>':'<p>Проверь, что изменилось после твоих действий.</p><button class="secondary" data-action="station-check">Выполнить проверку</button>'+(view.result?'<pre class="evidence">'+e(view.result)+'</pre>':''))+'</div></section>'}
