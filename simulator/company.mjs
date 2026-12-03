// Read model of company operations, derived from accepted career outcomes.
// Scenario sandboxes remain independent until an accepted result is recorded.
const systems=[
 {id:'network',name:'Сеть и DNS',assets:'dns-01 · dhcp-01 · ws-sales',cases:['dns-office','gateway-office','duplicate-ip','dhcp-pool']},
 {id:'web',name:'Веб-сервисы',assets:'web-01 · calendar-01',cases:['service-recovery','proxy-502','browser-cache']},
 {id:'data',name:'Файлы и резервирование',assets:'files-01 · backup-01 · backup-02',cases:['disk-space','backup-restore','backup-age','cron-backup','storage-units']},
 {id:'security',name:'Информационная безопасность',assets:'edge-01 · api-01 · exchange-01 · mail-01',cases:['shared-folder','ssh-key','phishing-report','least-privilege','firewall-port','api-token']},
 {id:'dev',name:'Разработка и эксплуатация',assets:'dev-01 · dev-02 · dev-03 · logs-01',cases:['git-restore','json-import','git-conflict','log-time','log-rotation','permissions-linux']},
 {id:'office',name:'Рабочие места',assets:'print-01 · ws-finance',cases:['printer-queue','clock-sync','file-extension']}
];
const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function companySnapshot(career,scenarios){
 const byId=new Map(scenarios.map(t=>[t.id,t]));const closed=career.cases||{};
 const departments=systems.map(s=>{const tasks=s.cases.map(id=>byId.get(id)).filter(Boolean);const done=tasks.filter(t=>closed[t.id]?.closed);return {...s,total:tasks.length,done:done.length,practical:done.filter(t=>closed[t.id]?.method==='workstation').length,items:tasks.map(t=>({id:t.id,title:t.title,rank:t.rank,closed:!!closed[t.id]?.closed}))}});
 const completed=scenarios.filter(t=>closed[t.id]?.closed);
 return {departments,total:scenarios.length,completed:completed.length,practical:completed.filter(t=>closed[t.id]?.method==='workstation').length,changes:completed.map(t=>({id:t.id,title:t.title,review:t.review,method:closed[t.id].method||'legacy'}))};
}
export function companyView(career,scenarios,rank){
 const s=companySnapshot(career,scenarios);
 return '<header class="page-head"><p class="eyebrow">PRAKTIKA TECHNOLOGIES</p><h1>Компания</h1><p class="lede">Реестр систем и принятых рабочих изменений.</p></header><section class="card sim-panel"><h2>Операционная сводка</h2><p>Завершено сценариев: '+s.completed+' / '+s.total+' · На стенде: '+s.practical+'</p><p class="fine">Это сводка подтверждённых результатов обучения, а не мониторинг реальной сети. Незавершённые изменения не публикуются в реестре. Каждый стенд пока изолирован.</p></section><div class="company-grid">'+s.departments.map(d=>'<section class="card sim-panel"><h2>'+e(d.name)+'</h2><p class="fine">'+e(d.assets)+'</p><progress value="'+d.done+'" max="'+Math.max(1,d.total)+'"></progress><p>Закрыто: '+d.done+'/'+d.total+' · На стенде: '+d.practical+'</p><div class="academy-progress">'+d.items.map(t=>'<div><button class="doc-link" data-company-case="'+e(t.id)+'" '+(t.rank>rank?'disabled':'')+'>'+e(t.title)+'</button><span>'+(t.closed?'Принято':t.rank>rank?'Закрыто':'Открыто')+'</span></div>').join('')+'</div></section>').join('')+'</div><section class="card sim-panel"><h2>Реестр принятых изменений</h2>'+(s.changes.length?s.changes.map(t=>'<details><summary>'+e(t.title)+'</summary><p>'+e(t.review)+'</p><p class="fine">'+(t.method==='workstation'?'Подтверждено состоянием стенда':'Принято в учебном сценарии')+'</p></details>').join(''):'<p class="fine">Записи появятся после завершения рабочих ситуаций.</p>')+'</section>';
}
