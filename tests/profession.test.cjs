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
  assert.equal(cases.length,5);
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
