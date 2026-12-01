/* RL-PDF-01 – teacher print preview. Static, local and answer-free. */
(()=>{
 'use strict';
/* BEGIN GENERATED RA09 CATALOG CAPABILITIES */
/* RA09 F10: explicit build-time Reading catalog capabilities; default off. */
function createReadingCatalogRegistry(configs){
 const byTopic=new Map(),sources=new Set(),stems=new Set();
 const plain=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&Object.getPrototypeOf(x)===Object.prototype;
 const ensure=(ok,message)=>{if(!ok)throw new Error(message)};
 const axis=(values,allowed)=>{
  ensure(Array.isArray(values)&&values.length>0&&new Set(values).size===values.length&&values.every(x=>allowed.includes(x)),'Invalid capability variants');
  return Object.freeze(values.slice());
 };
 const same=(a,b)=>Array.isArray(a)&&a.length===b.length&&new Set(a).size===b.length&&b.every(x=>a.includes(x));
 ensure(Array.isArray(configs),'Invalid capability registry');
 for(const c of configs){
  ensure(plain(c)&&typeof c.topicId==='string'&&/^rl-[a-z0-9-]{3,76}$/.test(c.topicId)&&
   typeof c.relative==='string'&&/^cteni\/[a-z0-9-]+\/index\.html$/.test(c.relative)&&
   !byTopic.has(c.topicId)&&!sources.has(c.relative),'Invalid or duplicate capability identity');
  ensure(typeof c.titleCaseActions==='boolean'&&(c.rehearsalVersion===null||
   typeof c.rehearsalVersion==='string'&&/^[a-z0-9][a-z0-9-]{0,80}$/.test(c.rehearsalVersion)),'Invalid teacher capability');
  ensure(c.pdfDownloadStem===null||typeof c.pdfDownloadStem==='string'&&
   /^[A-Za-z0-9][A-Za-z0-9-]{0,100}$/.test(c.pdfDownloadStem)&&!stems.has(c.pdfDownloadStem),'Invalid PDF capability');
  const languages=axis(c.languages,['en','es','de','fr']),levels=axis(c.levels,['A1','A2','B1','B2','C1','C2']);
  const directory='printouts/'+c.topicId;
  const pdf=c.pdfDownloadStem===null?null:Object.freeze({directory,manifestPath:directory+'/manifest-all.json',downloadStem:c.pdfDownloadStem});
  const p=Object.freeze({topicId:c.topicId,relative:c.relative,languages,levels,titleCaseActions:c.titleCaseActions,rehearsalVersion:c.rehearsalVersion,pdf});
  byTopic.set(p.topicId,p);sources.add(p.relative);if(pdf)stems.add(pdf.downloadStem);
 }
 const forTopic=topic=>byTopic.get(topic)||null;
 const forEntry=e=>{
  if(!plain(e)||e.skill!=='cteni')return null;
  const p=forTopic(e.id);
  return p&&e.relative===p.relative&&same(e.languages,p.languages)&&same(e.levels,p.levels)?p:null;
 };
 function pdfFile(p,lang,level,mode,format){
  if(!p||forTopic(p.topicId)!==p||!p.pdf||!p.languages.includes(lang)||!p.levels.includes(level)||
     !['practice','test'].includes(mode)||!['text','all'].includes(format))return null;
  return {path:p.pdf.directory+'/'+lang+'/'+level+'/'+mode+'-'+format+'.pdf',
   download:p.pdf.downloadStem+'-'+lang+'-'+level+'-'+mode+'-'+format+'.pdf'};
 }
 function validManifest(p,m){
  if(!p||forTopic(p.topicId)!==p||!p.pdf||!plain(m)||m.schema!=='RL_PDF_PRINT_ASSET_V1'||
   m.topic!==p.topicId||typeof m.sourceSha256!=='string'||!/^[a-f0-9]{64}$/.test(m.sourceSha256)||!Array.isArray(m.files))return false;
  const remaining=new Set();
  for(const lang of p.languages)for(const level of p.levels)for(const mode of ['practice','test'])for(const format of ['text','all'])
   remaining.add(pdfFile(p,lang,level,mode,format).path);
  return m.files.length<=remaining.size&&m.files.every(f=>plain(f)&&typeof f.path==='string'&&remaining.delete(f.path)&&
   Number.isSafeInteger(f.bytes)&&f.bytes>15000&&typeof f.sha256==='string'&&/^[a-f0-9]{64}$/.test(f.sha256));
 }
 return Object.freeze({forTopic,forEntry,pdfFile,validManifest});
}
const readingCatalogRegistry=createReadingCatalogRegistry([
 {topicId:'rl-asteroids',relative:'cteni/asteroids/index.html',languages:['en','es','de','fr'],levels:['A1','A2','B1','B2','C1','C2'],
  titleCaseActions:true,rehearsalVersion:'rl-lock-rehearsal-20261120-9',pdfDownloadStem:'Reading-Lab-Asteroids'}
]);
/* END GENERATED RA09 CATALOG CAPABILITIES */
 const $=id=>document.getElementById(id);
 const core=window.LSHReadingCore,printCore=window.LSHReadingPrintCore;
 const params=new URLSearchParams(location.search);
 const link=core.readingUrl(params,'print');
 const {topic,lang,level,mode,format}=link.selection;
 const add=(tag,cls,value)=>{
  const el=document.createElement(tag);
  if(cls)el.className=cls;
  if(value!==undefined)el.textContent=String(value);
  return el;
 };
 const names={en:'English',es:'Español',de:'Deutsch',fr:'Français'};
 const copy={
  en:{practice:'PRACTICE',test:'TEST · without answers',text:'Text only',all:'Text + exercises',reading:'Reading text',exercises:'Exercises',reflection:'Further reflection · not graded',warmup:'Before reading',name:'Name',studentClass:'Class',date:'Date',instructions:'For each question, circle the correct answer or write its letter on the line.',gap:'One sentence is missing. Complete it in the accompanying test.',practiceGap:'One sentence is missing. Complete it in the accompanying practice activity.'},
  es:{practice:'PRÁCTICA',test:'PRUEBA · sin soluciones',text:'Solo texto',all:'Texto + ejercicios',reading:'Texto de lectura',exercises:'Ejercicios',reflection:'Reflexión adicional · sin calificación',warmup:'Antes de leer',name:'Nombre',studentClass:'Clase',date:'Fecha',instructions:'En cada pregunta, rodea la respuesta correcta o escribe su letra en la línea.',gap:'Falta una frase. Complétala en la prueba correspondiente.',practiceGap:'Falta una frase. Complétala en la actividad de práctica correspondiente.'},
  de:{practice:'ÜBUNG',test:'TEST · ohne Lösungen',text:'Nur Text',all:'Text + Aufgaben',reading:'Lesetext',exercises:'Aufgaben',reflection:'Zusätzliche Reflexion · unbewertet',warmup:'Vor dem Lesen',name:'Name',studentClass:'Klasse',date:'Datum',instructions:'Kreise bei jeder Aufgabe die richtige Antwort ein oder schreibe ihren Buchstaben auf die Linie.',gap:'Ein Satz fehlt. Ergänze ihn im zugehörigen Test.',practiceGap:'Ein Satz fehlt. Ergänze ihn in der zugehörigen Übung.'},
  fr:{practice:'ENTRAÎNEMENT',test:'TEST · sans corrigé',text:'Texte seul',all:'Texte + exercices',reading:'Texte à lire',exercises:'Exercices',reflection:'Réflexion complémentaire · non notée',warmup:'Avant de lire',name:'Nom',studentClass:'Classe',date:'Date',instructions:'Pour chaque question, entoure la bonne réponse ou écris sa lettre sur la ligne.',gap:'Une phrase manque. Complète-la dans le test associé.',practiceGap:'Une phrase manque. Complète-la dans l’activité d’entraînement associée.'}
 };

 async function fetchText(url){
  const response=await fetch(url,{credentials:'omit',redirect:'error',cache:'no-store'});
  if(!response.ok)throw new Error('HTTP '+response.status);
  return response.text();
 }
 function imageLoaded(image){
  if(image.complete&&image.naturalWidth>0)return Promise.resolve();
  return new Promise((resolve,reject)=>{
   image.addEventListener('load',()=>{
    image.naturalWidth>0?resolve():reject(new Error('Invalid school logo'));
   },{once:true});
   image.addEventListener('error',()=>reject(new Error('School logo unavailable')),{once:true});
   if(image.complete&&image.naturalWidth===0)reject(new Error('School logo unavailable'));
  });
 }
 function render(model){
  document.documentElement.lang=lang;
  const t=copy[lang],all=format==='all';
  document.title='Reading Lab · '+lang.toUpperCase()+' '+level+' · '+t[mode]+
   ' · '+t[format]+' · '+model.title;
  document.querySelector('.print-controls').lang='cs';
  document.querySelector('.school').lang='cs';
  $('paper').dataset.format=format;
  $('paper').dataset.level=level;
  $('materialTitle').textContent=model.title;
  $('materialMeta').textContent=t[mode]+' · '+(names[lang]||lang)+' · '+level+
   ' · '+t[format];
  $('readingTitle').textContent=t.reading;
  $('exercisesTitle').textContent=t.exercises;
  $('reflectionTitle').textContent=t.reflection;
  $('warmupTitle').textContent=t.warmup;
  $('warmupSection').hidden=!model.warmup;
  $('warmupPrompt').textContent=model.warmup;
  $('studentIdentification').hidden=!all;
  const colon=lang==='fr'?'\u202f: ':': ';
  $('studentIdentification').textContent=t.name+colon+'____________________   '+
   t.studentClass+colon+'________   '+t.date+colon+'____________';
  $('worksheetInstructions').hidden=!all;
  $('worksheetInstructions').textContent=t.instructions;
  $('gapNote').hidden=!(model.hasGap&&format==='text');
  $('gapNote').textContent=mode==='practice'?t.practiceGap:t.gap;
  const paragraphs=$('readingParagraphs');
  paragraphs.replaceChildren();
  for(const [index,part] of model.paragraphs.entries()){
   const p=add('p',null,part);p.lang=lang;p.dataset.num=String(index+1);
   paragraphs.appendChild(p);
  }
  $('exercisesSection').hidden=!all;
  const groups=$('exercises');groups.replaceChildren();
  if(all){
   for(const section of model.sections){
    const group=add('section','exercise-group');
    group.appendChild(add('h3',null,section.title));
    for(const question of section.questions){
     const wrapper=add('div','exercise-question');
     wrapper.appendChild(add('p','prompt',question.number+'. '+question.prompt));
     const options=add('ol','exercise-options');options.type='A';
     for(const choice of question.choices)options.appendChild(add('li',null,choice));
     wrapper.appendChild(options);
     wrapper.appendChild(add('div','answer-line'));
     group.appendChild(wrapper);
    }
    groups.appendChild(group);
   }
  }
  $('reflectionSection').hidden=!all||!model.reflection.trim();
  $('reflectionPrompt').textContent=model.reflection;
  const lines=$('reflectionLines');
  // RA08 F06: graduate handwriting space by CEFR rather than by language.
  const count=all&&model.reflection.trim()?(level==='C2'?6:level==='C1'?5:3):0;
  lines.dataset.lines=String(count);
  lines.replaceChildren(...Array.from({length:count},()=>add('span','writing-line')));
 }
 async function start(){
  try{
   if(!link.valid)throw new Error('Neplatné parametry tiskového materiálu.');
   const profile=readingCatalogRegistry.forTopic(topic);
   if(!profile?.pdf)throw new Error('Pilot tisku pro toto téma není dostupný.');
   const catalog=JSON.parse(await fetchText('../../data/cards.json'));
   const entry=core.readingEntry(catalog,topic);
   if(readingCatalogRegistry.forEntry(entry)!==profile||!core.referenceProfileForCatalog(entry)||
      !profile.languages.includes(lang)||!profile.levels.includes(level))
    throw new Error('Tato jazyková varianta neexistuje.');
   const source=await fetchText('../../'+entry.relative);
   const v=core.variantFromData(core.parseReadingData(source),lang,level);
   const model=printCore.printable(v,mode,format);
   render(model);
   await imageLoaded($('schoolLogo'));
   $('paper').hidden=false;
   $('printButton').disabled=false;
   $('status').textContent='Materiál připraven. Zvolte „Tisk / Uložit jako PDF“.';
  }catch(error){
   $('paper').hidden=true;
   $('printButton').disabled=true;
   $('status').textContent='Materiál nelze připravit: '+String(error?.message||error);
  }
 }
 $('printButton').addEventListener('click',()=>{if(!$('printButton').disabled)window.print()});
 start();
})();
