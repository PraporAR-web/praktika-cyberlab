import {normalizeLabInput,evaluateLab} from './labs.mjs';
export const KEY = 'praktika.profession.v1';
export const NOTES_LIMIT = 5000;
export const IMPORT_LIMIT = 768 * 1024;
export const emptyState = () => ({version:1,last:null,lastSkill:null,lastLab:null,lastView:null,visited:{},verified:{},cases:{},quiz:{},project:{},labs:{},role:'all'});
const record = x => x && typeof x==='object' && !Array.isArray(x);
const safeIds = (obj, ids, visit) => Object.fromEntries(ids.filter(id=>Object.hasOwn(obj??{},id)).map(id=>[id,visit(obj[id],id)]));
export function readState(raw, model) {
 if(!raw) return emptyState();
 const a=JSON.parse(raw);
 if(a?.version!==1 || !record(a.visited) || !record(a.verified) || !record(a.cases)) throw new Error('Unsupported or damaged workspace state');
 const caseIds=model.cases.map(c=>c.id), skillIds=model.skills.map(s=>s.id);
 const boundedIndex=(n,max)=>Number.isInteger(n) && n>=0 && n<max ? n : 0;
 const first=model.cases.find(c=>c.id===a.last?.id);
 const labs=model.labs??[], lastLab=labs.some(l=>l.id===a.lastLab)?a.lastLab:null;
 return {
  version:1,
  last:first ? {id:first.id,step:boundedIndex(a.last.step,first.steps.length)} : null,
  lastSkill:skillIds.includes(a.lastSkill)?a.lastSkill:null,
  lastLab,
  lastView:a.lastView==='exercise'&&lastLab?'exercise':a.lastView==='skill' && skillIds.includes(a.lastSkill)?'skill':a.lastView==='case' && first?'case':a.lastView==='project'?'project':null,
  role:model.roles.some(r=>r.id===a.role)?a.role:'all',
  visited:safeIds(a.visited,skillIds,v=>v===true),
  verified:safeIds(a.verified,skillIds,v=>v===true),
  quiz:safeIds(a.quiz,skillIds,(v,id)=>Number.isInteger(v)&&v>=0&&v<(model.worked?.[id]?.options.length??3)?v:null),
  project:safeIds(a.project,model.stages?.map(x=>x.id)??[],v=>v===true),
  labs:safeIds(a.labs,labs.map(l=>l.id),(v,id)=>{
   const l=labs.find(c=>c.id===id);
   return {input:normalizeLabInput(l,v?.input),submitted:v?.submitted===true,passed:v?.submitted===true&&v?.passed===true&&evaluateLab(id,v?.input).ok};
  }),
  cases:safeIds(a.cases,caseIds,(row,id)=>{
   const c=model.cases.find(c=>c.id===id);
   return {steps:Object.fromEntries(c.steps.flatMap((step,i)=>{
    const item=row?.steps?.[i];
    if(!record(item))return [];
    const selected=step.options.some(o=>o[0]===item.selected)?item.selected:null;
    return [[i,{selected,passed:item.passed===true && selected==='right',note:typeof item.note==='string'?item.note.slice(0,NOTES_LIMIT):''}]];
   }))};
  })
 };
}
export function caseStep(state,id,index) {
 if(!state.cases[id])state.cases[id]={steps:{}};
 if(!state.cases[id].steps[index])state.cases[id].steps[index]={selected:null,passed:false,note:''};
 return state.cases[id].steps[index];
}
export const completed = (state,c) => c.steps.reduce((n,_,i)=>n+Number(state.cases[c.id]?.steps?.[i]?.passed===true),0);
export const nextStep = (state,c) => {
 const i=c.steps.findIndex((_,n)=>!state.cases[c.id]?.steps?.[n]?.passed);
 return i<0?c.steps.length-1:i;
};

export function journalSummary(state) {
 return {
  checked:Object.values(state.verified).filter(Boolean).length,
  answered:Object.values(state.cases).reduce((n,c)=>n+Object.values(c.steps).filter(x=>x.selected).length,0),
  notes:Object.values(state.cases).reduce((n,c)=>n+Object.values(c.steps).filter(x=>x.note.trim()).length,0),
  lessons:Object.values(state.quiz).filter(Number.isInteger).length,
  project:Object.values(state.project).filter(Boolean).length,
  labs:Object.values(state.labs).filter(x=>x.passed).length
 };
}
export function parseJournal(raw,model){
 if(typeof raw!=='string'||new TextEncoder().encode(raw).length>IMPORT_LIMIT)throw new Error('Файл журнала слишком большой.');
 try {
  const box=JSON.parse(raw);
  if(box?.format && (box.format!=='praktika-journal'||box.version!==1))throw new Error('bad format');
  const source=box?.format?box.data:box;
  if(!record(source)||!record(source.visited)||!record(source.verified)||!record(source.cases))throw new Error('bad shape');
  for(const entry of Object.values(source.cases)){
   if(!record(entry)||!record(entry.steps))throw new Error('bad case');
   for(const step of Object.values(entry.steps)){
    if(!record(step)||typeof step.note!=='string'||step.note.length>NOTES_LIMIT||typeof step.passed!=='boolean'||(step.selected!==null&&typeof step.selected!=='string'))throw new Error('bad step');
   }
  }
  return readState(JSON.stringify(source),model);
 } catch {throw new Error('Это не журнал PRAKTIKA или файл повреждён. Текущие записи не изменены.');}
}
export function mergeJournal(local,incoming){
 const result=structuredClone(local);
 let noteConflicts=0;
 for(const [id,value] of Object.entries(incoming.visited))if(value)result.visited[id]=true;
 for(const [id,value] of Object.entries(incoming.verified))if(value)result.verified[id]=true;
 for(const [id,value] of Object.entries(incoming.quiz))if(!Number.isInteger(result.quiz[id])&&Number.isInteger(value))result.quiz[id]=value;
 for(const [id,value] of Object.entries(incoming.project))if(value)result.project[id]=true;
 for(const [id,value] of Object.entries(incoming.labs))if(!result.labs[id]||(value.passed&&!result.labs[id].passed))result.labs[id]=structuredClone(value);
 for(const [id,c] of Object.entries(incoming.cases))for(const [index,other] of Object.entries(c.steps)){
  const here=caseStep(result,id,index);
  if(here.note.trim()&&other.note.trim()&&here.note!==other.note)noteConflicts++;
  else if(!here.note.trim()&&other.note.trim())here.note=other.note;
  if(!here.selected||(other.passed&&!here.passed)){here.selected=other.selected;here.passed=other.passed;}
 }
 result.last??=incoming.last;
 result.lastSkill??=incoming.lastSkill;
 result.lastLab??=incoming.lastLab;
 result.lastView??=incoming.lastView;
 if(result.role==='all'&&incoming.role!=='all')result.role=incoming.role;
 return {state:result,noteConflicts};
}
