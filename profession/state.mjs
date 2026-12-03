export const KEY = 'praktika.profession.v1';
export const NOTES_LIMIT = 5000;
export const emptyState = () => ({version:1,last:null,visited:{},verified:{},cases:{},role:'all'});
const record = x => x && typeof x==='object' && !Array.isArray(x);
const safeIds = (obj, ids, visit) => Object.fromEntries(ids.filter(id=>Object.hasOwn(obj??{},id)).map(id=>[id,visit(obj[id],id)]));
export function readState(raw, model) {
 if(!raw) return emptyState();
 const a=JSON.parse(raw);
 if(a?.version!==1 || !record(a.visited) || !record(a.verified) || !record(a.cases)) throw new Error('Unsupported or damaged workspace state');
 const caseIds=model.cases.map(c=>c.id), skillIds=model.skills.map(s=>s.id);
 const boundedIndex=(n,max)=>Number.isInteger(n) && n>=0 && n<max ? n : 0;
 const first=model.cases.find(c=>c.id===a.last?.id);
 return {
  version:1,
  last:first ? {id:first.id,step:boundedIndex(a.last.step,first.steps.length)} : null,
  role:model.roles.some(r=>r.id===a.role)?a.role:'all',
  visited:safeIds(a.visited,skillIds,v=>v===true),
  verified:safeIds(a.verified,skillIds,v=>v===true),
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
