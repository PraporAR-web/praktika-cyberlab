import {cp,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const root=new URL('../',import.meta.url);
const dist=new URL('./.vitepress/dist/',import.meta.url);
for(const item of ['basics.html','practice.html','style.css','app.js','core.js','storage.js','curriculum.js','catalogue.js','tutor','labs']){
 await cp(fileURLToPath(new URL(item,root)),fileURLToPath(new URL(item,dist)),{recursive:true});
}
await cp(fileURLToPath(new URL('./licenses/',import.meta.url)),fileURLToPath(new URL('licenses/',dist)),{recursive:true});
await writeFile(new URL('.nojekyll',dist),'');
