const assert = require('node:assert/strict');
const test = require('node:test');
const content = import('../profession/content.mjs');
const storage = import('../profession/state.mjs');

test('each professional skill has a lesson, lab and acceptance criterion', async () => {
  const {skills,roles,blocks} = await content;
  assert.equal(new Set(skills.map(s=>s.id)).size,14);
  assert.equal(roles.length,3);
  assert.ok(skills.every(s=>s.principles.length>=2&&s.exercise&&s.proof&&blocks.some(b=>b.id===s.group)));
  assert.ok(roles.every(r=>r.skills.every(id=>skills.some(s=>s.id===id))));
});
test('all case steps have one answer and a separate guided solution', async () => {
  const {cases,skills} = await content;
  assert.equal(cases.length,7);
  for(const c of cases){
    assert.ok(c.steps.length>=2);
    assert.ok(c.skills.every(id=>skills.some(s=>s.id===id)));
    for(const s of c.steps){
      assert.ok(s.evidence&&s.hint&&s.answer&&s.action);
      assert.equal(s.options.filter(o=>o[0]==='right').length,1);
      assert.equal(new Set(s.options.map(o=>o[0])).size,s.options.length);
    }
  }
});
test('reload restores exact ticket step, choice, draft and skill marks', async () => {
  const model=await content;
  const {emptyState,readState,caseStep,completed,nextStep}=await storage;
  const s=emptyState();
  s.last={id:'service',step:2};s.role='ops';s.verified.linux=true;s.visited.networks=true;
  const d=caseStep(s,'service',2);d.note='Чистый черновик';d.selected='right';d.passed=true;
  const r=readState(JSON.stringify(s),model);
  assert.deepEqual(r,s);
  assert.equal(completed(r,model.cases[0]),1);
  assert.equal(nextStep(r,model.cases[0]),0);
});
test('invalid tickets, fake marks and unknown roles cannot become valid state', async () => {
  const model=await content;
  const {readState}=await storage;
  const raw={version:1,last:{id:'service',step:99},role:'unknown',visited:{unknown:true},verified:{unknown:true},cases:{service:{steps:{0:{selected:'hash',passed:true,note:10},1:{selected:'bind',passed:true,note:'ok'}}}}};
  const r=readState(JSON.stringify(raw),model);
  assert.deepEqual(r.last,{id:'service',step:0});
  assert.equal(r.role,'all');
  assert.deepEqual(r.visited,{});
  assert.deepEqual(r.verified,{});
  assert.deepEqual(r.cases.service.steps[0],{selected:null,passed:false,note:''});
  assert.equal(r.cases.service.steps[1].passed,false);
  assert.throws(()=>readState('{}',model));
});

test('every skill has a realistic worked example and a graded question', async () => {
  const {skills}=await content;
  const {worked,projectStages}=await import('../profession/learning.mjs');
  assert.deepEqual(Object.keys(worked).sort(),skills.map(s=>s.id).sort());
  assert.equal(new Set(projectStages.map(s=>s.id)).size,5);
  for(const entry of Object.values(worked)){
    assert.equal(entry.options.length,3);
    assert.ok(entry.walkthrough.length>=3&&entry.trace&&entry.hint&&entry.explain);
    assert.ok(Number.isInteger(entry.right)&&entry.options[entry.right]);
  }
});
test('journal imports v1 export and new envelope and retains local conflicts', async () => {
  const base=await content;
  const {worked,projectStages:stages}=await import('../profession/learning.mjs');
  const model={...base,worked,stages};
  const {emptyState,caseStep,parseJournal,mergeJournal,journalSummary}=await storage;
  const local=emptyState(),other=emptyState();
  local.lastView='skill';local.lastSkill='linux';local.quiz.linux=2;
  caseStep(local,'service',0).note='местный';
  const conflicting=caseStep(other,'service',0);
  conflicting.note='из файла';conflicting.selected='right';conflicting.passed=true;
  caseStep(other,'service',1).note='новый';
  other.project.map=true;other.verified.windows=true;
  const portable=JSON.stringify({format:'praktika-journal',version:1,data:other});
  const imported=parseJournal(portable,model);
  assert.deepEqual(imported,parseJournal(JSON.stringify(other),model));
  const result=mergeJournal(local,imported);
  assert.equal(result.noteConflicts,1);
  assert.equal(result.state.cases.service.steps[0].note,'местный');
  assert.equal(result.state.cases.service.steps[0].passed,true);
  assert.equal(result.state.cases.service.steps[1].note,'новый');
  assert.equal(result.state.lastSkill,'linux');
  assert.equal(result.state.quiz.linux,2);
  assert.deepEqual(journalSummary(result.state),{checked:1,answered:1,notes:2,lessons:1,project:1,labs:0});
  assert.equal(local.project.map,undefined);
});
test('invalid, oversized or wrong-format files are refused before merging', async () => {
  const {parseJournal,emptyState,IMPORT_LIMIT}=await storage;
  const model=await content;
  for(const raw of ['{}','{ broken','{"format":"unrelated","version":1,"data":{}}',JSON.stringify({...emptyState(),cases:{service:{steps:{0:{note:null}}}}})]){
    assert.throws(()=>parseJournal(raw,model),/не журнал|повреждён/);
  }
  assert.throws(()=>parseJournal('a'.repeat(IMPORT_LIMIT+1),model),/большой/);
});

test('all lessons and case steps expose a concrete task before the explanation', async () => {
  const {skills,cases}=await content;
  const {assignments,caseDirections}=await import('../profession/assignments.mjs');
  assert.deepEqual(Object.keys(assignments).sort(),skills.map(s=>s.id).sort());
  assert.deepEqual(Object.keys(caseDirections).sort(),cases.map(s=>s.id).sort());
  for(const s of skills){
    const t=assignments[s.id];
    assert.ok(t.title&&t.needs&&t.example&&t.done);
    assert.ok(t.steps.length>=3&&t.steps.every(x=>typeof x==='string'&&x.trim()));
  }
  for(const c of cases){
    assert.equal(caseDirections[c.id].length,c.steps.length);
    assert.ok(caseDirections[c.id].every(x=>x.title&&x.doNow&&x.format));
  }
});
