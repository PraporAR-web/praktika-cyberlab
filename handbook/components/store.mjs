import {shallowRef,ref,onMounted,onUnmounted} from 'vue';
import {skills,roles,cases} from '../../profession/content.mjs';
import {KEY,emptyState,readState} from '../../profession/state.mjs';

const model={skills,roles,cases};
const state=shallowRef(emptyState());
const status=ref('initial');
let mounted=0;
function load(){
 try {
  state.value=readState(window.localStorage.getItem(KEY),model);
  status.value='ready';
 } catch {
  status.value='unavailable';
 }
}
function onStorage(e){
 if(e.key!==KEY)return;
 try {state.value=readState(e.newValue,model);}
 catch { status.value='unavailable'; }
}
export function usePracticeStore(){
 onMounted(()=>{
  if(!mounted++){load();window.addEventListener('storage',onStorage);}
 });
 onUnmounted(()=>{
  if(!--mounted)window.removeEventListener('storage',onStorage);
 });
 const mutate=fn=>{
  let copy;
  try {copy=status.value!=='unavailable'?readState(window.localStorage.getItem(KEY),model):structuredClone(state.value);}
  catch {copy=structuredClone(state.value);status.value='unavailable';}
  fn(copy);
  state.value=copy;
  if(status.value==='unavailable')return;
  try {window.localStorage.setItem(KEY,JSON.stringify(copy));status.value='saved';}
  catch {status.value='unavailable';}
 };
 return {state,status,mutate};
}
