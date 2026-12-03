const fieldPattern=String.raw`row\[\s*["']([a-z][a-z0-9_]*)["']\s*\]`;
const literalPattern=String.raw`(["'])([a-zA-Z0-9_ -]{1,60})\1`;
export const reportFixtures=[
 {name:'Смешанный список',rows:[{id:'A-17',status:'active'},{id:'A-18',status:'closed'},{id:'A-19',status:'active'}],expected:['A-17','A-19']},
 {name:'Нет открытых',rows:[{id:'B-01',status:'closed'},{id:'B-02',status:'closed'}],expected:[]},
 {name:'Открытые в исходном порядке',rows:[{id:'C-09',status:'active'},{id:'C-02',status:'active'}],expected:['C-09','C-02']},
 {name:'Пустой набор',rows:[],expected:[]}
];
function parsePredicate(input) {
 if(!input)return ()=>true;
 const m=input.trim().match(new RegExp('^'+fieldPattern+'\\s*(==|!=|not in|in)\\s*(.+)$'));
 if(!m)throw Error('После if используй сравнение поля, например row["kind"] == "available".');
 const [,key,op,value]=m;
 let targets;
 if(op==='in'||op==='not in'){
  const parts=value.match(/^\[\s*(.*?)\s*\]$/);
  if(!parts)throw Error('После in нужен список строк.');
  targets=parts[1]?parts[1].split(',').map(p=>p.trim()):[];
 }else targets=[value.trim()];
 const parsed=targets.map(x=>{
  const l=x.match(new RegExp('^'+literalPattern+'$'));
  if(!l)throw Error('Сравниваемое значение должно быть строкой в кавычках.');
  return l[2];
 });
 return row=>{
  if(!Object.hasOwn(row,key))throw Error('В записи нет поля '+key+'.');
  const found=parsed.includes(row[key]);
  return op==='!='||op==='not in'?!found:found;
 };
}
export function compileReport(text) {
 if(typeof text!=='string'||text.length>2500)throw Error('Файл программы повреждён или слишком велик.');
 const raw=text.replace(/\r/g,'').split('\n').filter(l=>l.trim()&&!l.trim().startsWith('#'));
 if(raw.shift()?.trimEnd()!=='def report(rows):')throw Error('Первая строка функции: def report(rows):');
 if(raw.some(l=>/^\s*\t/.test(l)))throw Error('Для отступов используй пробелы.');
 const depth=raw.map(l=>l.match(/^ */)[0].length), lines=raw.map(l=>l.trim());
 const block=depth[0];
 if(!block||(lines.length>1&&(depth[1]!==block||depth.at(-1)!==block||depth[2]<=block||(lines.length===5&&depth[3]<=depth[2]))))
  throw Error('Проверь отступы: тело функции вложено, а строки внутри for и if сдвинуты правее.');
 let expression, predicate;
 if(lines.length===1&&lines[0]==='return []')return ()=>[];
 if(lines.length===1){
  const m=lines[0].match(new RegExp('^return\\s+\\[\\s*'+fieldPattern+'\\s+for row in rows(?:\\s+if\\s+(.+))?\\s*\\]$'));
  if(!m)throw Error('Поддерживается return со списком полей. Пример синтаксиса есть в документации «Учебный Python».');
  expression=m[1];predicate=parsePredicate(m[2]);
 }else if(lines.length===4||lines.length===5){
  const variable=lines[0].match(/^([a-z][a-z0-9_]*)\s*=\s*\[\]$/)?.[1];
  if(!variable||lines[1]!=='for row in rows:'||lines.at(-1)!=='return '+variable)throw Error('Для цикла нужно создать список, пройти for row in rows и вернуть список.');
  const ifLine=lines.length===5?lines[2].match(/^if (.+):$/)?.[1]:null;
  if(lines.length===5&&!ifLine)throw Error('Проверка внутри цикла начинается с if.');
  const append=lines.at(-2).match(new RegExp('^'+variable+'\\.append\\(\\s*'+fieldPattern+'\\s*\\)$'));
  if(!append)throw Error('Добавляй поле через '+variable+'.append(row["имя"]).');
  expression=append[1];predicate=parsePredicate(ifLine);
 }else throw Error('Учебный исполнитель не поддерживает эту конструкцию. Открой справочник синтаксиса.');
 return rows=>rows.filter(predicate).map(row=>{
  if(!Object.hasOwn(row,expression))throw Error('В записи нет поля '+expression+'.');
  return row[expression];
 });
}
export function checkReportCode(text){
 try{
  const compute=compileReport(text);
  const checks=reportFixtures.map(f=>{
   const actual=compute(f.rows),pass=JSON.stringify(actual)===JSON.stringify(f.expected);
   return {name:f.name,input:f.rows,expected:f.expected,actual,pass};
  });
  return {checks,pass:checks.every(x=>x.pass),error:null};
 }catch(err){return {checks:[],pass:false,error:err.message};}
}
