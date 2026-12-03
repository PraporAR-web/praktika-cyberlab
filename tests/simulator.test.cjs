const assert=require('node:assert/strict');
const test=require('node:test');
const data=import('../simulator/sim-data.mjs');
const eng=import('../simulator/sim-engine.mjs');
const shell=import('../simulator/sim-shell.mjs');
const code=import('../simulator/sim-code.mjs');

test('only the fictional site can answer, and a working link must be verified before sending',async()=>{
 const {tickets}=await data,{createWorld,simRequest,resolveTicket,REPORT_URL}=await eng;
 const w=createWorld('wrong-link');
 const t=tickets.find(t=>t.id===w.id);
 assert.doesNotMatch(t.body,/\/report|8080/);
 assert.equal(simRequest(w,t.attachment.url).status,404);
 assert.equal(resolveTicket(w,'Вот проверенный адрес '+REPORT_URL).ok,false);
 const n=w.requests;
 for(const url of ['https://example.com','http://192.168.1.10.example.com:8080/report','http://foo@192.168.1.10:8080/report']){
  assert.equal(simRequest(w,url).title,'Вне учебного стенда');assert.equal(w.requests,n);
 }
 assert.equal(simRequest(w,REPORT_URL).status,200);
 assert.equal(resolveTicket(w,'Готово').ok,false);
 assert.equal(resolveTicket(w,'Мария, отчёт здесь: '+REPORT_URL).ok,true);
});
test('terminal and server panel change the same running state; one earlier check is not valid forever',async()=>{
 const {createWorld,simRequest,controlService,resolveTicket,REPORT_URL}=await eng;
 const {execSimShell}=await shell;
 const w=createWorld('service-down');
 assert.equal(simRequest(w,REPORT_URL).status,null);
 assert.match(execSimShell(w,'systemctl status report.service').text,/stopped/);
 assert.match(execSimShell(w,'systemctl start report.service').text,/запущен/);
 assert.equal(simRequest(w,REPORT_URL).status,200);
 controlService(w,'report','restart');
 assert.equal(resolveTicket(w,'Доступ возвращён.').ok,false);
 assert.match(execSimShell(w,'curl -i "'+REPORT_URL+'"').text,/HTTP\/1.1 200/);
 assert.equal(resolveTicket(w,'Отчёт снова открывается.').ok,true);
 assert.match(execSimShell(w,'journalctl -u report.service | grep curl').text,/GET \/report/);
});
test('reader permissions apply only on restart and must be checked as the right user',async()=>{
 const {ACCESS_CONF}=await data,{createWorld,simRequest,saveFile,controlService,resolveTicket,REPORT_URL}=await eng;
 const w=createWorld('reader-access');
 assert.equal(simRequest(w,REPORT_URL,'anna').status,403);
 assert.equal(saveFile(w,ACCESS_CONF,'{"anna":"viewer"}').ok,true);
 assert.equal(simRequest(w,REPORT_URL,'anna').status,403);
 assert.equal(controlService(w,'report','restart').ok,true);
 assert.equal(simRequest(w,REPORT_URL).status,200);
 assert.equal(resolveTicket(w,'Настройки изменены.').ok,false);
 assert.match(simRequest(w,REPORT_URL,'anna').body,/Права: просмотр\./);
 assert.equal(resolveTicket(w,'Проверил: просмотр доступен, изменения не разрешены.').ok,true);
});
test('configuration is shared with the shell, invalid edits are reported, and the canonical port works after apply',async()=>{
 const {REPORT_CONF}=await data,{createWorld,simRequest,saveFile,controlService,resolveTicket,REPORT_URL}=await eng;
 const {execSimShell}=await shell;
 const w=createWorld('wrong-port');
 assert.match(execSimShell(w,'ss -ltn').text,/:8081/);
 const original=execSimShell(w,'cat /etc/report/report.conf').text;
 saveFile(w,REPORT_CONF,original.replace('8081','80000'));
 assert.equal(controlService(w,'report','restart').ok,false);
 assert.match(execSimShell(w,'tail -n 3 /var/log/report.log').text,/от 1 до 65535/);
 saveFile(w,REPORT_CONF,original.replace('8081','8080'));
 assert.equal(controlService(w,'report','start').ok,true);
 assert.match(execSimShell(w,'ss -ltn').text,/:8080/);
 assert.equal(simRequest(w,REPORT_URL).status,200);
 assert.equal(resolveTicket(w,'Старая ссылка снова открывается.').ok,true);
});
test('code is evaluated on actual fixture rows by a bounded interpreter and the report uses the saved result',async()=>{
 const {SCRIPT_PATH}=await data,{createWorld,simRequest,saveFile,runReport,resolveTicket,REPORT_URL}=await eng;
 const {execSimShell}=await shell,{checkReportCode}=await code;
 const w=createWorld('wrong-filter');
 assert.match(simRequest(w,REPORT_URL).body,/A-18/);
 assert.equal(runReport(w).pass,false);
 assert.equal(resolveTicket(w,'Написал фильтр.').ok,false);
 assert.equal(checkReportCode('import os\ndef report(rows):\n    return []').pass,false);
 assert.equal(checkReportCode('def report(rows):\nreturn [row["id"] for row in rows if row["status"] == "active"]').pass,false);
 assert.equal(execSimShell(w,'nano '+SCRIPT_PATH).tool,'editor');
 saveFile(w,SCRIPT_PATH,'def report(rows):\n    return [row["id"] for row in rows if row["status"] != "closed"]');
 assert.doesNotMatch(simRequest(w,REPORT_URL).body,/A-18/);
 assert.match(execSimShell(w,'python3 '+SCRIPT_PATH).text,/OK Пустой набор/);
 assert.equal(resolveTicket(w,'Закрытые больше не попадают в отчёт, тесты прошли.').ok,true);
});
test('senior outage requires both the correct dependency and the running database',async()=>{
 const {REPORT_CONF}=await data,{createWorld,simRequest,saveFile,controlService,resolveTicket,REPORT_URL}=await eng;
 const w=createWorld('double-fault');
 assert.equal(simRequest(w,REPORT_URL.replace('/report','/health')).status,200);
 assert.equal(simRequest(w,REPORT_URL).status,503);
 controlService(w,'database','start');
 assert.equal(simRequest(w,REPORT_URL).status,503);
 assert.equal(resolveTicket(w,'Хранилище включено.').ok,false);
 saveFile(w,REPORT_CONF,w.files[REPORT_CONF].replace('archive-db','database'));
 assert.equal(simRequest(w,REPORT_URL).status,503);
 controlService(w,'report','restart');
 assert.equal(simRequest(w,REPORT_URL).status,200);
 assert.equal(resolveTicket(w,'Хранилище и отчёт проверены.').ok,true);
});
test('audit checks positive and negative paths after both controls are restored',async()=>{
 const {REPORT_CONF,ACCESS_CONF}=await data,{createWorld,simRequest,saveFile,controlService,resolveTicket,REPORT_URL}=await eng;
 const w=createWorld('audit-drift');
 assert.equal(simRequest(w,REPORT_URL,'guest').status,200);
 assert.match(simRequest(w,REPORT_URL,'anna').body,/редактирование/);
 saveFile(w,REPORT_CONF,w.files[REPORT_CONF].replace('network=all','network=internal'));
 saveFile(w,ACCESS_CONF,'{"anna":"viewer"}');
 controlService(w,'report','restart');
 assert.equal(simRequest(w,REPORT_URL,'anna').status,200);
 assert.equal(resolveTicket(w,'Роль исправлена.').ok,false);
 assert.equal(simRequest(w,REPORT_URL,'guest').status,403);
 assert.equal(resolveTicket(w,'Анна читает, гостевой доступ отклонён.').ok,true);
});
test('saved worlds are independent across tickets and a supported shell accepts pipes without real execution',async()=>{
 const {blankSim,readSim,activeWorld,controlService}=await eng;
 const {execSimShell}=await shell;
 const s=blankSim(),w=activeWorld(s);
 controlService(w,'report','stop');w.reply='Мой черновик';
 s.active='service-down';const other=activeWorld(s);controlService(other,'report','start');
 const restored=readSim(JSON.stringify(s));
 assert.equal(restored.worlds['wrong-link'].services.report,'stopped');
 assert.equal(restored.worlds['service-down'].services.report,'running');
 assert.equal(restored.worlds['wrong-link'].reply,'Мой черновик');
 const p=activeWorld(restored);
 assert.match(execSimShell(p,'cat /etc/report/report.conf | grep database').text,/database=database/);
 assert.match(execSimShell(p,'bash -c "uname -a"').text,/команды в модели нет/);
});
