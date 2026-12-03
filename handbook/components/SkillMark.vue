<script setup>
import {onMounted,watch} from 'vue';
import {usePracticeStore} from './store.mjs';
const props=defineProps({skill:{type:String,required:true}});
const {state,mutate,status}=usePracticeStore();
function visit(){if(!state.value.visited[props.skill])mutate(next=>{next.visited[props.skill]=true;});}
onMounted(visit);
watch(()=>props.skill,visit);
function mark(e){mutate(next=>{next.verified[props.skill]=e.target.checked;});}
</script>
<template>
 <label><input type="checkbox" :checked="state.verified[skill]===true" @change="mark"> Могу повторить упражнение и объяснить результат без подсказки</label>
 <p :class="['practice-caption',{'practice-error':status==='unavailable'}]" role="status">{{ status==='unavailable' ? 'Постоянное сохранение недоступно.' : 'Это самопроверка. Отметка хранится в этом браузере.' }}</p>
</template>
