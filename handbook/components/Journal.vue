<script setup>
import {computed} from 'vue';
import {withBase} from 'vitepress';
import {cases,skills} from '../../profession/content.mjs';
import {completed} from '../../profession/state.mjs';
import {usePracticeStore} from './store.mjs';
const {state,status}=usePracticeStore();
const entries=computed(()=>cases.map(c=>({c,rows:c.steps.map((s,i)=>({s,i,record:state.value.cases[c.id]?.steps?.[i]})).filter(row=>row.record?.selected||row.record?.note.trim())})).filter(entry=>entry.rows.length));
const marks=computed(()=>skills.filter(x=>state.value.verified[x.id]));
function download(){
 const url=URL.createObjectURL(new Blob([JSON.stringify(state.value,null,2)],{type:'application/json'}));
 const a=document.createElement('a');a.href=url;a.download='praktika-journal.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
}
</script>
<template>
 <p v-if="status==='unavailable'" class="practice-error">Не удалось прочитать постоянное хранилище.</p>
 <p v-if="!entries.length">Пока нет записей. Открой кейс и сохрани первый ответ или черновик.</p>
 <section v-for="{c,rows} in entries" :key="c.id">
  <h2>{{ c.title }}</h2><p>{{ completed(state,c) }} из {{ c.steps.length }} шагов проверено</p>
  <ul><li v-for="{s,i,record} in rows" :key="i">
   <a :href="withBase('/cases/'+c.id+'.html#step-'+(i+1))">{{ s.title }}</a>
   <span v-if="record.passed"> · ответ верный</span>
   <p v-if="record.note" style="white-space:pre-wrap;overflow-wrap:anywhere">{{ record.note }}</p>
  </li></ul>
 </section>
 <h2>Самопроверка навыков</h2>
 <p v-if="!marks.length">Пока ничего не отмечено.</p>
 <ul v-else><li v-for="s in marks" :key="s.id"><a :href="withBase('/guide/'+s.id+'.html')">{{ s.title }}</a></li></ul>
 <div class="practice-controls"><button type="button" @click="download">Скачать журнал JSON</button></div>
</template>
