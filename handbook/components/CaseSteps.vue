<script setup>
import {computed,ref,onMounted,onUnmounted,watch,nextTick} from 'vue';
import {cases} from '../../profession/content.mjs';
import {caseStep,completed,NOTES_LIMIT} from '../../profession/state.mjs';
import {usePracticeStore} from './store.mjs';
const props=defineProps({ticket:{type:String,required:true}});
const {state,mutate,status}=usePracticeStore();
const current=computed(()=>cases.find(c=>c.id===props.ticket));
const index=ref(0),focus=ref(null);
const step=computed(()=>current.value.steps[index.value]);
const record=computed(()=>state.value.cases[current.value.id]?.steps[index.value]);
const chosen=computed(()=>step.value.options.find(o=>o[0]===record.value?.selected));
function setIndex(i,move=false){
 if(!Number.isInteger(i)||i<0||i>=current.value.steps.length)return;
 index.value=i;
 mutate(next=>{next.last={id:current.value.id,step:i};});
 if(move){
  window.history.replaceState(window.history.state,'','#step-'+(i+1));
  nextTick(()=>{focus.value?.focus();focus.value?.scrollIntoView({block:'start'});});
 }
}
function start(){
 const hash=window.location.hash.match(/^#step-(\d+)$/);
 const last=state.value.last;
 const i=hash?Number(hash[1])-1:last?.id===current.value.id?last.step:0;
 setIndex(i>=0&&i<current.value.steps.length?i:0);
}
function choose(key){
 mutate(next=>{const row=caseStep(next,current.value.id,index.value);row.selected=key;row.passed=key==='right';});
}
function annotate(e){const value=e.target.value.slice(0,NOTES_LIMIT);mutate(next=>{caseStep(next,current.value.id,index.value).note=value;});}
onMounted(()=>{start();window.addEventListener('hashchange',start);});
onUnmounted(()=>window.removeEventListener('hashchange',start));
watch(()=>props.ticket,start);
</script>
<template>
 <p class="practice-caption">{{ completed(state,current) }} из {{ current.steps.length }} шагов проверено</p>
 <nav class="practice-controls" aria-label="Шаги заявки">
  <button v-for="(item,i) in current.steps" :key="item.title" type="button" :aria-current="i===index?'step':undefined" @click="setIndex(i,true)">{{ i+1 }}. {{ item.title }}</button>
 </nav>
 <div :key="step.title">
  <h2 ref="focus" tabindex="-1">{{ step.title }}</h2>
  <p>{{ step.brief }}</p>
  <div class="language-text"><pre class="practice-evidence"><code>{{ step.evidence }}</code></pre></div>
  <h3 id="check-question">{{ step.question }}</h3>
  <div class="answer-grid" role="group" aria-labelledby="check-question">
   <button v-for="[key,text] in step.options" :key="key" class="answer-choice" type="button" :aria-pressed="record?.selected===key" @click="choose(key)">{{ text }}</button>
  </div>
  <div role="status"><div v-if="chosen" :class="['custom-block',chosen[0]==='right'?'tip':'warning']"><p>{{ chosen[2] }}</p></div></div>
  <details class="custom-block details"><summary>Подсказка</summary><p>{{ step.hint }}</p></details>
  <details class="custom-block details"><summary>Решебник: ход мысли</summary><p>{{ step.answer }}</p></details>
  <label for="case-draft" class="case-draft-label">Рабочий черновик</label>
  <p id="draft-help">{{ step.action }}</p>
  <textarea id="case-draft" class="case-draft" aria-describedby="draft-help" :maxlength="NOTES_LIMIT" :value="record?.note||''" @input="annotate"></textarea>
  <p role="status" :class="['practice-caption',{'practice-error':status==='unavailable'}]">{{ status==='unavailable'?'Постоянное сохранение недоступно; черновик только в этой вкладке.':status==='saved'?'Сохранено в этом браузере':'Черновик хранится в этом браузере.' }}</p>
  <div class="practice-controls"><button v-if="index>0" type="button" @click="setIndex(index-1,true)">← Предыдущий шаг</button><button v-if="index+1<current.steps.length" type="button" @click="setIndex(index+1,true)">Следующий шаг →</button></div>
 </div>
</template>
