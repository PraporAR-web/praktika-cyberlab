const assert = require('node:assert/strict');
const test = require('node:test');
const data = import('../profession/labs.mjs');
const state = import('../profession/state.mjs');
const content = import('../profession/content.mjs');

test('each lab has a goal, runnable instructions, visible expected output and an example',async()=>{
 const {trainingLabs,trainingSources} = await data;
 assert.equal(trainingLabs.length,7);
 assert.equal(new Set(trainingLabs.map(l=>l.id)).size,7);
 for(const l of trainingLabs){
  assert.ok(l.goal&&l.needs&&l.material&&l.expected&&l.hint&&l.solution&&l.example.text);
  assert.ok(l.steps.length>=2&&l.fields.length);
  if(l.type==='terminal')assert.ok(l.commands&&l.file);
 }
 assert.equal(trainingSources.length,4);
});
test('report comes from the right address and yields two actual lines',async()=>{
 const {evaluateLab}=await data;
 const miss=evaluateLab('open-report',{path:'/status'});
 assert.equal(miss.ok,false);
 assert.match(miss.output,/не найдена/);
 assert.equal(evaluateLab('open-report',{path:'/report'}).output,'Принято: 12\nВ работе: 3');
 assert.equal(evaluateLab('open-report',{path:'https://example.com/report'}).ok,false);
});
test('permission, copy and login exercises check the resulting state',async()=>{
 const {evaluateLab}=await data;
 assert.equal(evaluateLab('report-rights',{read:true,edit:true}).ok,false);
 assert.equal(evaluateLab('report-rights',{read:true}).ok,true);
 assert.equal(evaluateLab('restore-report',{copy:'12:00'}).ok,false);
 assert.equal(evaluateLab('restore-report',{copy:'11:00'}).ok,true);
 assert.equal(evaluateLab('read-login-log',{account:'lena',count:'3'}).ok,false);
 assert.equal(evaluateLab('read-login-log',{account:'roma',count:'3'}).ok,true);
});
test('terminal labs compare the observed output with the expected text',async()=>{
 const {evaluateLab}=await data;
 assert.equal(evaluateLab('local-http',{output:'200 \n404'}).ok,true);
 assert.equal(evaluateLab('local-http',{output:'404 200'}).ok,false);
 assert.equal(evaluateLab('python-boundary',{output:'Все 4 проверки пройдены.'}).ok,true);
 assert.equal(evaluateLab('sql-count',{output:'Все 3 проверки пройдены.'}).ok,true);
});
test('saved exercises restore exact inputs and cannot claim success for an invalid result',async()=>{
 const {trainingLabs}=await data;
 const {emptyState,readState,parseJournal,mergeJournal}=await state;
 const model={...await content,labs:trainingLabs};
 const row=emptyState();
 row.lastLab='open-report';row.lastView='exercise';
 row.labs['open-report']={input:{path:'/report'},submitted:true,passed:true};
 row.labs['report-rights']={input:{read:false},submitted:true,passed:true};
 row.labs.unknown={input:{},submitted:true,passed:true};
 const imported=readState(JSON.stringify(row),model);
 assert.equal(imported.lastLab,'open-report');
 assert.equal(imported.labs['open-report'].passed,true);
 assert.equal(imported.labs['report-rights'].passed,false);
 assert.equal(imported.labs.unknown,undefined);
 const portable=parseJournal(JSON.stringify({format:'praktika-journal',version:1,data:row}),model);
 const merged=mergeJournal(emptyState(),portable);
 assert.equal(merged.state.labs['open-report'].input.path,'/report');
 assert.equal(merged.state.lastView,'exercise');
});
