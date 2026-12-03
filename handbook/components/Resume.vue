<script setup>
import {computed} from 'vue';
import {withBase} from 'vitepress';
import {cases} from '../../profession/content.mjs';
import {usePracticeStore} from './store.mjs';
const {state}=usePracticeStore();
const active=computed(()=>cases.find(c=>c.id===state.value.last?.id));
const link=computed(()=>withBase(active.value?'/cases/'+active.value.id+'.html#step-'+(state.value.last.step+1):'/cases/service.html'));
</script>

<template>
 <div class="custom-block tip">
  <p class="custom-block-title">{{ active ? 'Продолжить работу' : 'Первая заявка' }}</p>
  <p v-if="active">{{ active.title }} · {{ active.steps[state.last.step].title }}</p>
  <p v-else>Пользователь не может открыть отчёт. Разберись, где отказ, и проверь восстановление.</p>
  <p><a :href="link">{{ active ? 'Вернуться к последнему шагу' : 'Открыть заявку «Панель не открывается»' }} →</a></p>
 </div>
</template>
