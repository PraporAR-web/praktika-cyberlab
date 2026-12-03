import {mkdir,writeFile} from 'node:fs/promises';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {blocks, skills, roles, cases} from '../profession/content.mjs';

const root=fileURLToPath(new URL('./pages/',import.meta.url));
const line=(...strings)=>strings.join('\n');
async function put(file,content){
 const path=join(root,file);
 await mkdir(dirname(path),{recursive:true});
 await writeFile(path,content+'\n');
}
const bySkill=id=>skills.find(s=>s.id===id);
const skillLink=id=>'['+bySkill(id).title+'](/guide/'+id+')';
const list=rows=>rows.map(x=>'- '+x).join('\n');
const intro='Учебник, тренажёр и решебник для тех, кто хочет не только знать термины, но и самостоятельно обслуживать информационные системы.';
const rootPage=line(
 '<script setup>',"import Resume from '../components/Resume.vue';",'</script>','',
 '# С чего начать','',intro,'','<Resume />','',
 '## Учебник','',
 'Иди от общей базы к рабочим задачам. Если тему уже знаешь, открой её практику и проверь себя на стенде. Деления по времени нет.','',
 list(blocks.map(b=>'**'+b.title+'.** '+b.summary+' [Первая тема](/guide/'+skills.find(s=>s.group===b.id).id+').')),'',
 '## Профессиональные маршруты','',
 list(roles.map(r=>'['+r.title+'](/roles/'+r.id+') — '+r.text)),'',
 '## Практика и решебник','',
 'Кейс — это заявка с фактами, проверкой ответа и разбором. Сначала сформулируй свою гипотезу, затем открой подсказку или решебник. Черновики в [журнале](/journal) остаются в текущем браузере.','',
 '- [Все рабочие заявки](/cases/)','- [Локальная лаборатория](/cases/lab)','- [Вводные уроки и прежний банк задач](/archive)'
);
await put('index.md',rootPage);
await put('guide/index.md',line('# Учебник','',intro,'',...blocks.flatMap(b=>['## '+b.title,'',b.summary,'',list(skills.filter(s=>s.group===b.id).map(s=>skillLink(s.id)+' — '+s.summary)),''])));
for(const s of skills){
 const related=cases.filter(c=>c.skills.includes(s.id));
 await put('guide/'+s.id+'.md',line(
  '<script setup>',"import SkillMark from '../../components/SkillMark.vue';",'</script>','',
  '# '+s.title,'',s.summary,'','## Как это устроено','',list(s.principles),'',
  '## Практика','',s.exercise,'','::: tip Критерий результата',s.proof,':::','',
  '<SkillMark skill="'+s.id+'" />','',
  ...(related.length?['## Связанные заявки','',list(related.map(c=>'['+c.title+'](/cases/'+c.id+')')),'']:[]),
  ...(s.resource?['## Документация','','['+s.resource[0]+']('+s.resource[1]+')']:[])
 ));
}
for(const r of roles) await put('roles/'+r.id+'.md',line(
 '# '+r.title,'',r.text,'','## Основные темы','',list(r.skills.map(skillLink)),'',
 '## Как доказать навык','',
 'Покажи практику на чистом стенде: исходное состояние, проверку, результат, откат. Для портфолио свяжи артефакты с [итоговым проектом](/guide/portfolio).'
));
await put('cases/index.md',line('# Тренажёр и решебник','',
 'Разбери заявку по фактам, сравни своё решение с разбором и сохрани вывод. Все данные вымышлены.','',...cases.flatMap(c=>[
  '## '+c.title,'',c.mission,'','[Открыть заявку](/cases/'+c.id+')',''
 ])));
for(const c of cases) await put('cases/'+c.id+'.md',line(
 '---','outline: false','---','',
 '<script setup>',"import CaseSteps from '../../components/CaseSteps.vue';",'</script>','',
 '# '+c.title,'',c.mission,'',
 'Связанные темы: '+c.skills.map(skillLink).join(', ')+'.','',
 ...(c.id==='service'?['[Повторить на локальном API](/cases/lab).','']:[]),
 '<CaseSteps ticket="'+c.id+'" />',''
));
const fence=String.fromCharCode(96).repeat(3);
await put('cases/lab.md',line(
 '<script setup>',"import {withBase} from 'vitepress';",'</script>','',
 '# Локальный учебный API','',
 'Учебный HTTP-сервис использует только выдуманные данные и слушает только 127.0.0.1. Запускай его на Fedora или в своей VM, не на рабочем сервере.','',
 '## Запуск','',
 '<a :href="withBase(\'/labs/status_api.py\')" download>Скачать status_api.py</a>. Если 8080 занят, выбери свободный порт и подставь его во все запросы.','',
 fence+'sh','python3 status_api.py --port 8080',fence,'',
 '## Диагностика','',fence+'sh',
 'curl -i http://127.0.0.1:8080/health','curl -i http://127.0.0.1:8080/report','curl -i http://127.0.0.1:8080/status','ss -ltn',fence,'',
 '::: details Как сверить результат','/health и /report отвечают 200; неправильный путь /status возвращает 404. После остановки Ctrl+C запрос не получит HTTP-ответ, если порт не занят другим процессом.',':::','',
 '## Сценарий отказа','',
 'Останови учебный процесс и запусти версию с синтетическим отказом отчёта. Потом верни нормальный запуск и повтори оба контрольных запроса.','',
 fence+'sh','python3 status_api.py --port 8080 --scenario report-down',fence,'',
 '::: tip Критерий приёмки','В сломанном сценарии /health отвечает 200, а /report — 503. В нормальном оба отвечают 200. Объясни, почему зелёная проверка не доказывает доступность отчёта.',':::','',
 '[Вернуться к заявке](/cases/service)'
));
await put('journal.md',line('<script setup>',"import Journal from '../components/Journal.vue';",'</script>','','# Журнал','','Ответы, черновики и отметки самопроверки сохраняются в этом браузере. Экспорт можно скачать для архива.','','<Journal />'));
await put('archive.md',line('<script setup>',"import {withBase} from 'vitepress';",'</script>','','# Дополнительная практика','','Материалы прежних версий остаются отдельными. В старом банке задач сохранения и идентификаторы не менялись.','','<ul>',' <li><a :href="withBase(\'/basics.html\')" target="_self">16 вводных уроков</a></li>',' <li><a :href="withBase(\'/practice.html\')" target="_self">Банк из 300 задач</a></li>','</ul>'));
