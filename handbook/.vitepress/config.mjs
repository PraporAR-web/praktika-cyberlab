import {defineConfig} from 'vitepress';
import {blocks, skills, roles, cases} from '../../profession/content.mjs';

export default defineConfig({
 lang:'ru-RU',
 title:'PRAKTIKA',
 description:'Учебник, рабочие кейсы и решебник для инженера информационных систем.',
 srcDir:'pages',
 base:process.env.PRAKTIKA_BASE || '/',
 appearance:true,
 themeConfig:{
  nav:[
   {text:'Учебник',link:'/guide/',activeMatch:'/guide/'},
   {text:'Кейсы',link:'/cases/',activeMatch:'/cases/'},
   {text:'Журнал',link:'/journal'}
  ],
  sidebar:[
   {text:'С чего начать',link:'/'},
   ...blocks.map(b=>({text:b.title,collapsed:b.id!=='base',items:skills.filter(s=>s.group===b.id).map(s=>({text:s.title,link:'/guide/'+s.id}))})),
   {text:'Профессиональные маршруты',collapsed:true,items:roles.map(r=>({text:r.title,link:'/roles/'+r.id}))},
   {text:'Тренажёр и решебник',collapsed:false,items:[{text:'Все кейсы',link:'/cases/'},...cases.map(c=>({text:c.title,link:'/cases/'+c.id})),{text:'Локальный учебный API',link:'/cases/lab'}]},
   {text:'Журнал',link:'/journal'}
  ],
  search:{provider:'local',options:{locales:{root:{translations:{
   button:{buttonText:'Поиск',buttonAriaLabel:'Поиск по учебнику'},
   modal:{noResultsText:'Ничего не найдено',resetButtonTitle:'Очистить запрос',footer:{selectText:'выбрать',navigateText:'перейти',closeText:'закрыть'}}
  }}}}},
  outline:{label:'На этой странице',level:[2,3]},
  sidebarMenuLabel:'Оглавление',returnToTopLabel:'Наверх',darkModeSwitchLabel:'Тема',lightModeSwitchTitle:'Светлая тема',darkModeSwitchTitle:'Тёмная тема',
  docFooter:{prev:'Предыдущая тема',next:'Следующая тема'},
  lastUpdated:{text:'Последнее обновление'},
  footer:{message:'Учебные данные и собственные стенды.'}
 }
});
