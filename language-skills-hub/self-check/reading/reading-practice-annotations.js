/* RA09 generated Reading reference practice bundle; do not edit */
(()=>{
 'use strict';
 const module={exports:{}};
/* Language Skills Hub R23: a transparent, public-data, NON-GRADED local self-check.
 * The original Reading practice HTML and question content remain unchanged.
 * This module never contains secret teacher keys or trustworthy exam controls.
 */
(function(root){
 'use strict';
 const LANGUAGES=Object.freeze(['en','es','de','fr']);
 const LEVELS=Object.freeze(['A1','A2','B1','B2','C1','C2']);
 const KINDS=Object.freeze(['mc','match','gap']);
 const TOPIC=/^rl-[a-z0-9-]{3,76}$/;
 const SOURCE=/^cteni\/[a-z0-9-]+\/index\.html$/;
 const own=(obj,key)=>Object.prototype.hasOwnProperty.call(obj,key);
 const plain=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&
  Object.getPrototypeOf(x)===Object.prototype;
 function ensure(condition,message){if(!condition)throw new Error(message)}
 function textOK(s,max){return typeof s==='string'&&s.trim().length>0&&s.length<=max}
 function parseReadingData(html){
  ensure(typeof html==='string'&&html.length>0&&html.length<=2500000,'Neplatná zdrojová karta Reading.');
  const match=/\bconst\s+DATA\s*=\s*\{/g.exec(html);
  ensure(match,'Zdroj neobsahuje čtecí data.');
  const start=match.index+match[0].length-1;
  let depth=0,quoted=false,escaped=false,end=-1;
  for(let i=start;i<html.length;i++){
   const ch=html[i];
   if(quoted){
    if(escaped)escaped=false;
    else if(ch==='\\')escaped=true;
    else if(ch==='"')quoted=false;
   }else if(ch==='"'){quoted=true;}
   else if(ch==='{')depth++;
   else if(ch==='}'){
    depth--;
    if(depth===0){end=i+1;break;}
   }
  }
  ensure(end>start,'Neúplná datová část čtecí karty.');
  let data;
  try{data=JSON.parse(html.slice(start,end));}
  catch(_){throw new Error('Nečitelná datová část čtecí karty.');}
  ensure(plain(data),'Nesprávný formát čtecí karty.');
  return data;
 }
 // RA07 F07: explicit malformed parameters are never treated as missing defaults.
 // Keep legacy links with omitted parameters; reject ambiguous variant identity
 // before fetching content or mounting a timed local attempt.
 function readingUrl(query,surface='test'){
  ensure(surface==='test'||surface==='print','Unknown Reading URL surface');
  const params=new URLSearchParams(query),issues=[];
  function one(name,fallback,valid){
   const values=params.getAll(name);
   if(!values.length)return fallback;
   if(values.length!==1||!valid(values[0])){issues.push(name);return fallback;}
   return values[0];
  }
  const topic=one('topic','rl-asteroids',v=>TOPIC.test(v));
  const lang=one('lang','en',v=>LANGUAGES.includes(v));
  const level=one('level','B2',v=>LEVELS.includes(v));
  const selection={topic,lang,level};
  if(surface==='print'){
   selection.mode=one('mode','practice',v=>['practice','test'].includes(v));
   selection.format=one('format','text',v=>['text','all'].includes(v));
  }else if(params.has('timer')){
   one('timer',null,v=>/^[1-9][0-9]{0,2}$/.test(v)&&Number(v)>=5&&Number(v)<=120);
   one('attempt',null,v=>/^[a-z0-9_-]{6,40}$/i.test(v));
   one('p',null,v=>v.length>0&&v.length<=80);
  }
  return {selection,locale:lang,valid:issues.length===0,issues};
 }
 function readingEntry(catalog,topicId){
  ensure(plain(catalog)&&Array.isArray(catalog.entries),'Katalog není dostupný.');
  ensure(typeof topicId==='string'&&TOPIC.test(topicId),'Nesprávné téma.');
  const entry=catalog.entries.find(x=>x.id===topicId&&x.skill==='cteni');
  ensure(entry&&SOURCE.test(entry.relative),'Téma nemá schválený zdroj Reading.');
  ensure(Array.isArray(entry.languages)&&Array.isArray(entry.levels),'Chybné varianty tématu.');
  return entry;
 }
 function variantFromData(data,language,level){
  ensure(LANGUAGES.includes(language),'Nepodporovaný jazyk.');
  ensure(LEVELS.includes(level),'Nepodporovaná úroveň.');
  ensure(plain(data)&&own(data,language)&&plain(data[language])&&
   own(data[language],level),'Požadovaná varianta neexistuje.');
  return validateVariant(data[language][level]);
 }
 function validateVariant(v){
  ensure(plain(v)&&textOK(v.title,200),'Chybí název textu.');
  ensure(Array.isArray(v.paragraphs)&&v.paragraphs.length>=1&&
   v.paragraphs.length<=50&&v.paragraphs.every(p=>textOK(p,10000)),'Chybné odstavce textu.');
  ensure(Array.isArray(v.tabs)&&v.tabs.length>=1&&v.tabs.length<=12,'Chybí čtenářské oddíly.');
  const tabs=new Set();
  for(const tab of v.tabs){
   ensure(plain(tab)&&/^[a-z][a-z0-9-]{1,50}$/.test(tab.id)&&
    textOK(tab.title,160)&&!tabs.has(tab.id),'Chybný čtenářský oddíl.');
   tabs.add(tab.id);
  }
  ensure(Array.isArray(v.questions)&&v.questions.length>=1&&
   v.questions.length<=80,'Nesprávný počet otázek.');
  const ids=new Set();let gaps=0;
  for(const q of v.questions){
   ensure(plain(q)&&/^[a-z0-9-]{4,120}$/.test(q.id)&&!ids.has(q.id),'Chybné nebo duplicitní ID otázky.');
   ids.add(q.id);
   ensure(tabs.has(q.tab)&&KINDS.includes(q.kind)&&textOK(q.q,2000),'Chybný typ nebo zadání otázky.');
   ensure(Array.isArray(q.choices)&&q.choices.length>=2&&q.choices.length<=8&&
    q.choices.every(c=>textOK(c,3000)),'Chybné nabízené odpovědi.');
   ensure(Number.isInteger(q.answer)&&q.answer>=0&&q.answer<q.choices.length,
    'Chybné vyhodnocení otázky.');
   if(q.kind==='gap')gaps++;
  }
  ensure(gaps<=1,'Nepodporovaný počet textových mezer.');
  if(gaps){
   ensure(plain(v.gap)&&Number.isInteger(v.gap.p)&&
    v.gap.p>=0&&v.gap.p<v.paragraphs.length&&textOK(v.gap.sentence,4000)&&
    v.paragraphs[v.gap.p].includes(v.gap.sentence),'Mezera neodpovídá originálnímu textu.');
   const gapQuestion=v.questions.find(q=>q.kind==='gap');
   ensure(gapQuestion.choices[gapQuestion.answer]===v.gap.sentence,
    'Mezera a její správná věta nejsou shodné.');
  }
  if(v.open!==undefined)ensure(typeof v.open==='string'&&v.open.length<=2500,
   'Nesprávná otevřená otázka.');
  return v;
 }
 function readingParagraphParts(v,index){
  validateVariant(v);
  const original=v.paragraphs[index];
  ensure(typeof original==='string','Neexistující odstavec.');
  if(!v.gap||v.gap.p!==index)return [{kind:'text',text:original}];
  const sentence=v.gap.sentence,at=original.indexOf(sentence);
  ensure(at>=0,'Chybí textová mezera.');
  return [
   {kind:'text',text:original.slice(0,at)},
   {kind:'gap',text:'[…]'},
   {kind:'text',text:original.slice(at+sentence.length)}
  ];
 }
 function score(v,answers){
  validateVariant(v);
  ensure(plain(answers)||Object.getPrototypeOf(answers)===null,'Chybný formát odpovědí.');
  let answered=0,correct=0;
  const details=v.questions.map(q=>{
   const present=own(answers,q.id)&&answers[q.id]!==''&&answers[q.id]!==null;
   const selected=present?Number(answers[q.id]):null;
   ensure(!present||(Number.isInteger(selected)&&selected>=0&&selected<q.choices.length),
    'Neplatná odpověď: '+q.id);
   if(present)answered++;
   const passed=present&&selected===q.answer;
   if(passed)correct++;
   return {
    id:q.id,kind:q.kind,prompt:q.q,answered:present,
    selectedIndex:selected,selectedAnswer:present?q.choices[selected]:null,
    correctIndex:q.answer,correctAnswer:q.choices[q.answer],
    explanation:typeof q.explanation==='string'?q.explanation:'',
    correct:passed
   };
  });
  return {
   total:v.questions.length,answered,unanswered:v.questions.length-answered,
   correct,points:correct,maxPoints:v.questions.length,
   percentage:Math.round(correct/v.questions.length*10000)/100,
   schoolGrade:null,officialGrade:false,
   localOnly:true,details
  };
 }

 // F1: presentation-only, no requests and no changes to source/scoring.
 // RA09: an explicitly registered reference profile scopes feedback and storage.
 // The factory is reusable for offline onboarding/canary certification; creating
 // a profile does NOT register it or enable a card in the live application.
 const validatedProfiles=new WeakSet();
 function createReferenceProfile(config){
  ensure(plain(config)&&typeof config.topicId==='string'&&typeof config.practiceTopicId==='string'&&TOPIC.test(config.topicId)&&/^[a-z0-9][a-z0-9-]{2,100}$/.test(config.practiceTopicId),'Invalid Reading reference identity');
  function axis(values,allowed){
   ensure(Array.isArray(values)&&values.length>0&&new Set(values).size===values.length&&values.every(x=>allowed.includes(x)),'Invalid Reading reference variants');
   return Object.freeze(values.slice());
  }
  const languages=axis(config.languages,LANGUAGES),levels=axis(config.levels,LEVELS);
  const topicId=config.topicId;
  const profile=Object.freeze({topicId,practiceTopicId:config.practiceTopicId,
   markerId:'lsh-smart-feedback-'+topicId.slice(3)+'-v1',
   annotationStoragePrefix:'lsh-reading-practice-annotations-v1:'+topicId+':',
   languages,levels,variantKeys:Object.freeze(languages.flatMap(l=>levels.map(v=>l+'/'+v)))});
  validatedProfiles.add(profile);return profile;
 }
 const REFERENCE_PROFILES=Object.freeze([
  createReferenceProfile({topicId:'rl-asteroids',practiceTopicId:'asteroids-planetary-defence',languages:LANGUAGES,levels:LEVELS}),
  createReferenceProfile({topicId:'rl-can-mistakes',practiceTopicId:'can-mistakes-help-us-learn',languages:LANGUAGES,levels:LEVELS}),
  createReferenceProfile({topicId:'rl-plastic-ocean',practiceTopicId:'plastic-ocean-and-our-choices',languages:LANGUAGES,levels:LEVELS}),
  createReferenceProfile({topicId:'rl-email-friend',practiceTopicId:'an-email-from-a-friend',languages:LANGUAGES,levels:LEVELS}),
  createReferenceProfile({topicId:'rl-instant-messages',practiceTopicId:'instant-messages',languages:LANGUAGES,levels:LEVELS})
 ]);
 function referenceProfile(topic){return REFERENCE_PROFILES.find(p=>p.topicId===topic)||null}
 function practiceReferenceProfile(topic){return REFERENCE_PROFILES.find(p=>p.practiceTopicId===topic)||null}
 function referenceProfileForCatalog(entry){
  if(!plain(entry)||entry.skill!=='cteni')return null;
  const p=referenceProfile(entry.id);
  if(!p)return null;
  const same=(actual,expected)=>Array.isArray(actual)&&actual.length===expected.length&&new Set(actual).size===expected.length&&expected.every(x=>actual.includes(x));
  return same(entry.languages,p.languages)&&same(entry.levels,p.levels)?p:null;
 }
 const sfKeys=(obj,keys)=>plain(obj)&&Object.keys(obj).length===keys.length&&keys.every(k=>own(obj,k));
 const sfText=(s,max)=>textOK(s,max)&&!/<[!/?a-z]/i.test(s)&&!/\b(?:TODO|TBD|FIXME|placeholder)\b/i.test(s);
 function sfCanonical(x){
  if(Array.isArray(x))return x.map(sfCanonical);
  if(plain(x))return Object.fromEntries(Object.keys(x).sort().map(k=>[k,sfCanonical(x[k])]));
  ensure(x===null||typeof x==='string'||typeof x==='boolean'||(typeof x==='number'&&Number.isFinite(x)),
   'Unsupported fingerprint value');
  return x;
 }
 async function smartFeedbackFingerprint(topic,language,level,v){
  const payload=JSON.stringify(sfCanonical([topic,language,level,v]));
  const digest=await globalThis.crypto.subtle.digest('SHA-256',new TextEncoder().encode(payload));
  return Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
 }
 function parseSmartFeedback(html,profile=referenceProfile('rl-asteroids')){
  ensure(validatedProfiles.has(profile),'Invalid Smart Feedback reference profile');
  ensure(typeof html==='string'&&html.length<=2500000,'Invalid Smart Feedback source');
  const marker='<script type="application/json" id="'+profile.markerId+'">';
  ensure(html.split(profile.markerId).length===2&&html.split(marker).length===2,'Missing or repeated Smart Feedback marker');
  const start=html.indexOf(marker)+marker.length,end=html.indexOf('</script>',start);
  ensure(end>start&&end-start<=650000,'Invalid Smart Feedback payload');
  const raw=html.slice(start,end),parsed=JSON.parse(raw);
  ensure(raw===JSON.stringify(parsed).replace(/</g,'\\u003c'),'Noncanonical Smart Feedback payload');
  return parsed;
 }
 async function validateSmartFeedback(html,topic,language,level,v,profile=referenceProfile(topic)){
  ensure(validatedProfiles.has(profile)&&topic===profile.topicId&&profile.languages.includes(language)&&profile.levels.includes(level),'Unsupported Smart Feedback variant');
  validateVariant(v);
  const bank=parseSmartFeedback(html,profile);
  ensure(sfKeys(bank,['schemaVersion','topicId','feedbackLanguage','variants'])&&bank.schemaVersion===1&&
   bank.topicId===topic&&bank.feedbackLanguage==='cs'&&sfKeys(bank.variants,profile.variantKeys),'Invalid Smart Feedback bank');
  const selected=bank.variants[language+'/'+level];
  ensure(sfKeys(selected,['sourceFingerprint','questions'])&&/^[a-f0-9]{64}$/.test(selected.sourceFingerprint)&&
   selected.sourceFingerprint===await smartFeedbackFingerprint(topic,language,level,v),'Stale Smart Feedback bank');
  ensure(sfKeys(selected.questions,v.questions.map(q=>q.id)),'Smart Feedback question coverage mismatch');
  for(const q of v.questions){
   const f=selected.questions[q.id],expected=q.choices.map((_,i)=>String(i)).filter(i=>Number(i)!==q.answer);
   ensure(sfKeys(f,['correctIndex','correctWhy','evidence','distractors','unanswered'])&&f.correctIndex===q.answer&&
    sfText(f.correctWhy,800)&&Array.isArray(f.evidence)&&f.evidence.length>=1&&f.evidence.length<=3&&
    sfKeys(f.distractors,expected)&&sfKeys(f.unanswered,['tip'])&&sfText(f.unanswered.tip,350),'Invalid feedback: '+q.id);
   const seen=new Set();
   for(const e of f.evidence){
    ensure(sfKeys(e,['p','text'])&&Number.isInteger(e.p)&&e.p>=0&&e.p<v.paragraphs.length&&
     textOK(e.text,900)&&!/<[!/?a-z]/i.test(e.text)&&v.paragraphs[e.p].includes(e.text),'Invalid evidence: '+q.id);
    const key=JSON.stringify([e.p,e.text]);ensure(!seen.has(key),'Repeated evidence: '+q.id);seen.add(key);
   }
   for(const i of expected){
    const d=f.distractors[i];
    ensure(sfKeys(d,['whyWrong','tip'])&&sfText(d.whyWrong,800)&&sfText(d.tip,350),'Invalid distractor: '+q.id);
   }
   if(q.kind==='gap')ensure(f.evidence.some(e=>e.p===v.gap.p&&e.text.includes(v.gap.sentence)),'Missing gap evidence: '+q.id);
  }
  return selected;
 }
 function resolveSmartFeedback(item,bank,v){
  if(!item||item.correct===true||!bank||!plain(bank.questions))return null;
  const q=v.questions.find(q=>q.id===item.id);
  if(!q||!own(bank.questions,q.id)||item.correctIndex!==q.answer||item.correctAnswer!==q.choices[q.answer]||
   item.prompt!==q.q)return null;
  const f=bank.questions[q.id];
  if(f.correctIndex!==q.answer)return null;
  const shared={correctWhy:f.correctWhy,evidence:f.evidence.map(e=>({p:e.p,text:e.text}))};
  if(item.answered===false&&item.selectedIndex===null&&item.selectedAnswer===null)
   return {...shared,status:'unanswered',tip:f.unanswered.tip};
  const i=item.selectedIndex;
  if(item.answered!==true||!Number.isInteger(i)||i<0||i>=q.choices.length||i===q.answer||
   item.selectedAnswer!==q.choices[i]||!own(f.distractors,String(i)))return null;
  const d=f.distractors[String(i)];
  return {...shared,status:'wrong',whyWrong:d.whyWrong,tip:d.tip};
 }
 const api={LANGUAGES,LEVELS,KINDS,parseReadingData,readingEntry,readingUrl,
  variantFromData,validateVariant,readingParagraphParts,score,
  createReferenceProfile,referenceProfile,practiceReferenceProfile,referenceProfileForCatalog,
  parseSmartFeedback,smartFeedbackFingerprint,validateSmartFeedback,resolveSmartFeedback};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
 else root.LSHReadingCore=api;
})(typeof globalThis!=='undefined'?globalThis:this);

/* RL-02 / RA09: reusable Reading Lab practice annotation adapter.
 * This module never reads answer keys or changes practice scoring.
 */
function installPracticeAnnotations(profile){
 'use strict';
 const root=document,engine=window.LSHReadingAnnotations;
 const reader=root.getElementById('readingBody'),tasks=root.getElementById('questions');
 const prep=root.querySelector('.prep');
 if(!engine||!reader||!tasks||!prep)return;
 const host=root.createElement('section');
 host.id='readingAnnotationTools';
 host.className='lsh-annotation-toolbar lsh-practice-annotations';
 host.setAttribute('aria-label','Anotace textu a otázek');host.lang='cs';
 host.innerHTML=`
 <div class="lsh-annotation-head">
  <strong>Poznámky k textu a otázkám</strong>
 </div>
 <div data-anno-controls hidden>
  <p class="lsh-annotation-help">Vyberte nástroj. Na PC označujte text myší opakovaně. Prstem či stylusem dokončete výběr a stiskněte Použít nástroj. Klávesnicí přejděte na text pomocí Tab, označte úsek pomocí Shift a šipek nebo Shift+Home/End a potvrďte Enter. Esc zruší výběr nebo editor. Anotace se nehodnotí. Slovník a anotační mód se přepínají navzájem.</p>
  <div class="lsh-annotation-buttons">
   <button type="button" class="action lsh-anno-yellow-btn" data-anno-color="yellow" aria-pressed="false">Žlutě</button>
   <button type="button" class="action lsh-anno-green-btn" data-anno-color="green" aria-pressed="false">Zeleně</button>
   <button type="button" class="action lsh-anno-pink-btn" data-anno-color="pink" aria-pressed="false">Růžově</button>
   <button type="button" class="action lsh-anno-blue-btn" data-anno-color="blue" aria-pressed="false">Modře</button>
   <button type="button" class="action" data-anno-underline aria-pressed="false">Podtrhnout</button>
   <button type="button" class="action" data-anno-start-note aria-pressed="false">Přidat poznámku</button>
   <button type="button" class="action lsh-annotation-clear-all" data-anno-clear-all disabled
    aria-label="Smazat všechna zvýraznění, podtržení a poznámky v této variantě">Smazat všechny poznámky</button>
  </div>
  <div class="lsh-annotation-clear-confirm" data-anno-clear-confirm hidden role="group" aria-label="Potvrzení smazání anotací">
   <span>Opravdu smazat všechna zvýraznění, podtržení a poznámky v aktuální jazykové a úrovňové variantě? Smazání lze vrátit tlačítkem Zpět před změnou varianty nebo obnovením stránky.</span>
   <button type="button" class="action" data-anno-clear-confirm-action>Ano, smazat vše</button>
   <button type="button" class="action" data-anno-clear-cancel>Zrušit</button>
  </div>
  <div data-anno-note-box hidden>
   <label for="practiceAnnotationNote">Text poznámky</label>
   <textarea id="practiceAnnotationNote" data-anno-note rows="2" maxlength="500" placeholder="Zapište vlastní poznámku…"></textarea>
   <button type="button" class="action" data-anno-save-note>Uložit poznámku</button>
  </div>
  <div class="lsh-annotation-list" data-anno-list aria-label="Seznam anotací"></div>
 </div>
 <p class="lsh-annotation-status" data-anno-status role="status" aria-live="polite"></p>`;
 // Stable DOM anchor; translated labels must never determine placement.
 const modeButton=root.createElement('button');
 modeButton.type='button';modeButton.className='lsh-anno-header-toggle';
 modeButton.textContent='Zapnout poznámky';modeButton.setAttribute('aria-pressed','false');
 modeButton.setAttribute('aria-controls','readingAnnotationTools');
 const target=root.querySelector('.topbar .controls')||root.querySelector('.topbar')||prep;
 modeButton.lang='cs';target.appendChild(modeButton);
 const storageKey=identity=>profile.annotationStoragePrefix+identity;
 const slug=value=>String(value).replace(/[^a-z0-9:_-]/gi,'_').slice(0,100);
 let currentIdentity=null,expectedRaw=null,readable=true,readError='';
 const language=()=>root.getElementById('language')?.value||'en';
 const level=()=>root.querySelector('#levels [data-level][aria-pressed="true"]')?.dataset.level||'B1';
 const identity=()=>language()+':'+level();
 function currentSaved(){
  try{
   expectedRaw=localStorage.getItem(storageKey(identity()));
   const records=engine.decodeLocalSnapshot(expectedRaw);
   readable=records!==null;
   readError=readable?'':'Uložené anotace nelze bezpečně načíst. Původní data nebyla přepsána.';
   return records||[];
   }catch(_){readable=false;readError='Prohlížeč neumožňuje přístup k úložišti anotací. Povolte místní úložiště nebo použijte jiný prohlížeč.';return []}
 }
 // DATA remains the card's classic-script source bank.
 function anchorMapping(target){
  const match=/^p:(\d+)$/.exec(target.dataset.annotationAnchor||'');
  if(!match||typeof DATA==='undefined')return null;
  const variant=DATA[language()]?.[level()],index=Number(match[1]),source=variant?.paragraphs[index];
  if(typeof source!=='string')return null;
  const gap=variant.gap?.p===index&&source.startsWith(variant.gap.sentence)?variant.gap.sentence:null;
  const hidden=gap?'[…] '+source.slice(gap.length).replace(/^\s+/,''):null;
  const gapShift=hidden?source.length-hidden.length:0;
  if(target.textContent===source)return {source,shift:0,min:0,gapShift,gapPrefix:4};
  if(hidden&&target.textContent===hidden)return {source,shift:gapShift,min:4,gapShift,gapPrefix:4};
  return null;
 }
 if(!window.CSS?.highlights||typeof window.Highlight!=='function'){
  modeButton.disabled=true;modeButton.textContent='Anotace nedostupné';
  modeButton.title='Tento prohlížeč nepodporuje zvýrazňování textu.';modeButton.removeAttribute('aria-controls');return;
 }
 prep.insertAdjacentElement('afterend',host);
 const dictionary=root.getElementById('dictionaryToggle');
 let changingMode=false;
 const api=engine.mount({
  host,toggle:modeButton,containers:[reader,tasks],anchorMapping,
  onToggle:enabled=>{
   if(enabled&&dictionary?.getAttribute('aria-pressed')==='true'){
    changingMode=true;try{dictionary.click()}finally{changingMode=false;}
   }
  },
  onChange:records=>{
   try{
    if(!readable)return readError||'Úložiště anotací není dostupné.';
    if(currentIdentity!==identity())return 'Varianta se změnila. Obnovte stránku.';
    const key=storageKey(currentIdentity);
    if(localStorage.getItem(key)!==expectedRaw)
     return 'Anotace byly změněny v jiné záložce. Obnovte stránku; původní data nebyla přepsána.';
    const next=JSON.stringify(records);localStorage.setItem(key,next);expectedRaw=next;api.reportStorageIssue('');return true;
   }catch(_){return false}
  }
 });
 function decorate(){
  [...reader.querySelectorAll('p')].forEach((p,i)=>p.dataset.annotationAnchor='p:'+i);
  for(const card of tasks.querySelectorAll('.qcard[data-question]')){
   const id=slug(card.dataset.question);
   const question=card.querySelector('h3');
   if(question)question.dataset.annotationAnchor='q:'+id;
   [...card.querySelectorAll('.choices .choice span')].forEach((choice,i)=>{
    choice.dataset.annotationAnchor='c:'+id+':'+i;
   });
  }
 }
 function sync(){
  decorate();
  const next=identity();
  if(next!==currentIdentity){
   currentIdentity=next;
   api.restore(currentSaved());
   api.reportStorageIssue(readError);
  }else api.refresh();
 }
 // Practice cards deliberately re-render when changing language, CEFR, reading
 // strategy, question feedback or evidence. Re-anchor after each paint.
 const observer=new MutationObserver(sync);
 observer.observe(reader,{childList:true,subtree:true});
 observer.observe(tasks,{childList:true,subtree:true});
 sync();
 // Mutually exclusive modes; a dictionary click cannot discard a draft.
 dictionary?.addEventListener('click',event=>{
  if(changingMode||!api.isEnabled())return;
  if(api.hasDraft()){
   event.preventDefault();event.stopImmediatePropagation();
   host.querySelector('[data-anno-status]').textContent='Nejprve uložte nebo zrušte rozpracovanou poznámku.';
   return;
  }
  modeButton.click();
 },true);
 // A variant/skill change must not silently discard an unfinished note.
 function blockWhileEditing(event){
  if(!api.hasDraft())return;
  event.preventDefault();event.stopImmediatePropagation();
  if(event.target===root.getElementById('language'))event.target.value=currentIdentity.split(':')[0];
  host.querySelector('[data-anno-status]').textContent='Nejprve uložte nebo zrušte rozpracovanou poznámku.';
 }
 root.getElementById('language')?.addEventListener('change',blockWhileEditing,true);
 // Gap disclosure repaints source anchors; protect a draft before disclosure.
 tasks.addEventListener('click',event=>{if(event.target.closest?.('[data-gap-disclosure]'))blockWhileEditing(event)},true);
 for(const id of ['levels','skillTabs','reset','check','checkAll','clear'])root.getElementById(id)?.addEventListener('click',blockWhileEditing,true);
 root.getElementById('skillTabs')?.addEventListener('keydown',event=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(event.key))blockWhileEditing(event)},true);
 // Do not overwrite a newer snapshot from a second tab.
 window.addEventListener('storage',event=>{
  if((event.key===storageKey(currentIdentity)&&event.newValue!==expectedRaw)||(event.key===null&&expectedRaw!==null))
   api.reportStorageIssue('Anotace byly změněny v jiné záložce. Vaše poslední změna nemusela zůstat uložena. Před úpravami obnovte stránku.');
 });
 // Prevent dictionary quick-tap / double-click handling from interrupting text
 // selection while annotation tools are enabled. Answer widgets are unaffected.
 for(const surface of [reader,tasks]){
  surface.addEventListener('pointerup',event=>{
   if(host.classList.contains('lsh-anno-enabled'))event.stopPropagation();
  });
  surface.addEventListener('dblclick',event=>{
   if(host.classList.contains('lsh-anno-enabled'))event.stopPropagation();
  });
 }
}

/* F6 / RA09: profile-scoped practice-only progressive feedback. The card owns
 * selection, first-attempt tracking, checking, evidence navigation and storage.
 * Retry clears one current choice. The validated bank and first attempts stay intact.
 * RA04A: progressive disclosure. The original verdict is the fallback; its
 * duplicate answer/explanation is hidden only when the enhanced panel exists.
 */
function installPracticeSmartFeedback(core,profile){
 'use strict';
 const tasks=document.getElementById('questions'),reader=document.getElementById('readingBody');
 if(!tasks||!reader||typeof DATA==='undefined'||typeof state==='undefined'||
    typeof checked!=='function'||typeof curr!=='function')return;
 const root=document.documentElement;
 const marker=profile.markerId;
 if(document.getElementById(marker))window.LSHReadingSkillNavigation?.(document.getElementById('skillTabs'),true);
 const nodes=document.querySelectorAll('script[id="'+marker+'"][type="application/json"]');
 const bankHtml=nodes.length===1?'<script type="application/json" id="'+marker+'">'+nodes[0].textContent+'</script>':'';
 const cache=new Map();
 const own=(obj,k)=>Object.prototype.hasOwnProperty.call(obj,k);
 const element=(tag,cls,text)=>{
  const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;
 };
 const style=element('style');
 style.id='sf-practice-style';
 style.textContent=[
  // F6 mobile: remove the enclosing grid as well as the inner grid/flex label.
  // After a viewport resize WebKit could retain an old auto-row height even
  // when the child span had already reflowed. Normal block flow and sibling
  // margins let the label follow the text without a grid track height cache.
  // Scoped to practice; pinch zoom and user font scaling remain available.
  '@media(max-width:850px){#questions .qcard .choices{display:block;-webkit-text-size-adjust:100%;text-size-adjust:100%}#questions .qcard .choices>.choice+.choice{margin-block-start:7px}#questions .qcard .choices .choice{display:block;position:relative;min-width:0;min-height:44px;height:auto;max-height:none;padding:10px 11px;padding-inline-start:38px;font-size:1rem;line-height:1.5;-webkit-text-size-adjust:100%;text-size-adjust:100%}#questions .qcard .choices .choice>input{position:absolute;inset-inline-start:11px;top:calc(10px + .25em);margin:0;width:16px;height:16px}#questions .qcard .choices .choice>span{display:block;min-width:0;max-width:100%;height:auto;max-height:none;font:inherit;white-space:normal;overflow-wrap:anywhere;-webkit-text-size-adjust:100%;text-size-adjust:100%}}',
  // The card's desktop workspace is a two-column grid with sticky panels.
  // On narrow screens use actual document flow for both panels, not a
  // single-column grid with cached track heights during WebKit resizing.
  '@media screen and (max-width:850px){main.workspace{display:block}main.workspace>#reading,main.workspace>#tasks{position:static;display:block;width:100%;min-width:0;height:auto;max-height:none;overflow:visible}main.workspace>#tasks{margin-block-start:14px}main.workspace>#reading #readingBody{max-height:none;overflow:visible}}',
  '#questions .sf-practice{margin:12px 0 7px;padding:12px;border:1px solid var(--border);border-left:3px solid var(--accent);border-radius:11px;background:var(--field);color:var(--text);min-width:0;overflow-wrap:anywhere;line-height:1.55}',
  '#questions .sf-practice[data-state="correct"]{border-left-color:var(--good)}',
  '#questions .sf-practice[data-state="wrong"]{border-left-color:var(--bad)}',
  '#questions .sf-practice[data-state="unanswered"]{border-left-color:var(--warn)}',
  // Existing verdict direct children are known: strong, answer div, reason p,
  // evidence button and our panel. Leave evidence navigation explicit and live.
  // The explicit ready marker is removed on fallback; no relational selector is required.
  '@media screen{#questions .verdict[data-sf-practice-ready="1"]>strong,#questions .verdict[data-sf-practice-ready="1"]>div,#questions .verdict[data-sf-practice-ready="1"]>.reason,#questions .verdict[data-sf-practice-ready="1"]>.gap-legacy-solution{display:none!important}}',
  '#questions .sf-practice-head{display:flex;align-items:baseline;justify-content:space-between;gap:6px;flex-wrap:wrap;margin-bottom:8px}',
  '#questions .sf-practice-title{font-size:.72rem;letter-spacing:.08em;text-transform:uppercase;color:var(--accent);font-weight:850}',
  '#questions .sf-practice-state{font-size:.75rem;color:var(--muted);font-weight:750}',
  '#questions .sf-practice-part{margin:8px 0;min-width:0}',
  '#questions .sf-practice-part h4{font-size:.81rem;margin:0 0 3px;color:var(--text);font-weight:800}',
  '#questions .sf-practice-part p{margin:0;color:var(--text);font-size:.84rem}',
  '#questions .sf-practice-answer{padding:9px 10px;border:1px solid var(--border);border-radius:9px;background:var(--panel2)}',
  '#questions .sf-practice-tip{padding:9px 10px;border:1px solid var(--border);border-radius:9px;background:var(--panel2)}',
  '#questions .sf-practice-detail{margin:10px 0 0;border-top:1px solid var(--border);padding-top:7px}',
  '#questions .sf-practice-detail summary{cursor:pointer;color:var(--accent);font-weight:800;font-size:.82rem;padding:5px 0}',
  '#questions .sf-practice-quote{margin:6px 0;padding:8px 10px;background:var(--panel2);border-left:2px solid var(--accent);border-radius:5px;overflow-wrap:anywhere}',
  '#questions .sf-practice-quote p{margin:2px 0 0;color:var(--text);font-size:.84rem}',
  '#questions .sf-practice-quote-label,#questions .sf-practice-note{color:var(--muted);font-size:.75rem;font-weight:650}',
  '#questions .verdict .sf-practice-retry{border:1px solid var(--border);border-radius:8px;text-decoration:none;padding:7px 10px;margin:9px 0 0;font-size:.8rem;min-height:44px}',
  '#questions .sf-practice-retry:hover{border-color:var(--accent)}',
  '#questions .sf-practice[data-state="wrong"]{container-type:inline-size}#questions .sf-practice-actions{position:relative}',
  '#questions .sf-practice[data-state="wrong"] .sf-practice-detail{border:0;padding:0;margin:8px 0 0}',
  '#questions .sf-practice[data-state="wrong"] :is(.sf-practice-retry,summary){box-sizing:border-box;display:flex;align-items:center;justify-content:center;text-align:center;width:100%;min-height:44px;padding:10px 12px;border:1px solid var(--accent);border-radius:9px;font-size:.86rem;line-height:1.4;cursor:pointer;list-style:none}',
  '#questions .sf-practice[data-state="wrong"] summary::-webkit-details-marker{display:none}',
  '#questions .sf-practice[data-state="wrong"] summary::after{content:"";width:6px;height:6px;border:solid currentColor;border-width:0 2px 2px 0;transform:rotate(45deg);margin:-3px 0 0 12px;flex:none}',
  '#questions .sf-practice[data-state="wrong"] details[open] summary::after{transform:rotate(225deg);margin-top:3px}',
  '#questions .sf-practice[data-state="wrong"] .sf-practice-retry{background:var(--accent);color:var(--bg);margin:0}',
  '#questions .sf-practice[data-state="wrong"] :is(summary,.sf-practice-retry):focus-visible{outline:2px solid var(--text);outline-offset:3px}',
  '#questions .sf-practice[data-state="wrong"] .sf-practice-detail summary:hover{background:var(--panel2)}',
  '@container (min-width: 29rem){#questions .sf-practice[data-state="wrong"] .sf-practice-retry{position:absolute;top:0;left:0;width:9rem}#questions .sf-practice[data-state="wrong"] .sf-practice-detail summary{margin-left:9.5rem;width:calc(100% - 9.5rem)}}',
  '@media screen{#questions .sf-practice[data-state="wrong"][data-solution="closed"]~.evidence-button{display:none}}',
  '#questions .sf-practice-fallback{display:block;color:var(--muted);margin:7px 0}',
  '@media print{#questions .sf-practice,#questions .sf-practice-fallback{display:none!important}}'
 ].join('\n');
 document.head.append(style);
 function identity(){return state.language+'/'+state.level}
 function record(){
  const id=identity();
  if(cache.has(id))return cache.get(id);
  const rec={status:'pending',bank:null};cache.set(id,rec);
  const language=state.language,level=state.level;
  Promise.resolve().then(()=>core.validateSmartFeedback(bankHtml,profile.topicId,language,level,core.variantFromData(DATA,language,level),profile))
   .then(bank=>{rec.bank=bank;rec.status='ready';},()=>{rec.status='fallback';})
   .then(()=>{if(identity()===id)schedule()});
  return rec;
 }
 function section(parent,label,value,cls=''){
  const part=element('section','sf-practice-part '+cls);
  part.append(element('h4','',label),element('p','',value));parent.append(part);
 }
 function addFeedback(card,verdict,q,selected,bank,signature){
  const v=curr(),f=bank.questions[q.id],correct=selected===q.answer;
  const item={id:q.id,prompt:q.q,correct,answered:selected!==null,selectedIndex:selected,
   selectedAnswer:selected===null?null:q.choices[selected],correctIndex:q.answer,correctAnswer:q.choices[q.answer]};
  const rich=correct?{status:'correct',correctWhy:f.correctWhy,evidence:f.evidence}:core.resolveSmartFeedback(item,bank,v);
  if(!rich)return;
  const panel=element('section','sf-practice');panel.lang='cs';panel.dataset.state=rich.status;
  panel.dataset.signature=signature;panel.setAttribute('aria-label','Smart Feedback – procvičování');
  const head=element('div','sf-practice-head');
  head.append(element('strong','sf-practice-title','Smart Feedback · strategie'),
   element('span','sf-practice-state',correct?'Správná odpověď':selected===null?'Nezodpovězeno':'Můžeš odpověď opravit'));
  panel.append(head);
  if(rich.status==='wrong'&&q.kind==='gap')section(panel,'Doplnění věty',gapRevealed()?'Řešení mezery je nyní v textu. Porovnej svou volbu s řešením a s kontextem.':'Vynechaná věta zůstává skrytá. Porovnej svou volbu s kontextem.');
  if(rich.status==='unanswered')section(panel,'První krok · dokonči otázku',q.kind==='gap'?(gapRevealed()?'Odpověď zatím chybí. Řešení mezery je nyní v textu. Porovnej jednotlivé možnosti s kontextem.':'Odpověď zatím chybí. Vynechaná věta zůstává skrytá, dokud ji nedoplníš správně nebo neodkryješ řešení.'):'Odpověď zatím chybí. Využij radu a vrať se k úloze, než odkryješ řešení.');
  if(!correct){
   section(panel,'Strategie pro další pokus',rich.tip,'sf-practice-tip');
   const retry=element('button','sf-practice-retry',selected===null?'Vybrat odpověď':'Zkusit znovu');
   retry.type='button';
   // An open annotation draft must be protected before repainting the text.
   if(selected!==null)retry.dataset.gapDisclosure='true';
   retry.addEventListener('click',()=>{
    const first=card.querySelector('.choices input');
    if(!first||!card.isConnected)return;
    const choice=card.querySelector('.choices input:checked');
    if(choice){
     const attempt=entry();
     delete attempt.values[q.id];
     choice.checked=false;
     if(q.kind==='gap')delete attempt.gapReveal;
     const repaint=activeEvidence!==null||q.kind==='gap';
     activeEvidence=null;
     clearReturn();
     verdict.hidden=true;
     save();
     if(repaint)renderReading();
     updateProgress();
     renderResult();
    }
    first.focus({preventScroll:true});
    card.scrollIntoView({block:'center',behavior:'instant'});
    first.scrollIntoView({block:'nearest',behavior:'instant'});
   });
   panel.append(retry);
  }
  const detail=element('details','sf-practice-detail');
  detail.append(element('summary','',correct?'Proč je to správně · opora v textu':'Zobrazit řešení a podrobný rozbor'));
  if(rich.status==='wrong'){
   const summary=detail.querySelector('summary');
   const label=summary.textContent;
   panel.dataset.solution='closed';
   // Native toggle events can arrive after the next paint. Mirror open before it.
   new MutationObserver(()=>{
    panel.dataset.solution=detail.open?'open':'closed';
    summary.textContent=detail.open?'Skrýt řešení a rozbor':label;
   }).observe(detail,{attributes:true,attributeFilter:['open']});
  }
  if(q.kind==='gap'){
   detail.querySelector('summary').dataset.gapDisclosure='true';
   detail.addEventListener('toggle',()=>{if(detail.open&&detail.isConnected)discloseGap(q.id)});
  }
  // Keep the correct answer and the authored diagnostic behind a deliberate
  // disclosure. Some detailed diagnoses identify the answer directly.
  if(!correct){
   section(detail,'Správná odpověď',q.choices[q.answer],'sf-practice-answer');
   detail.querySelector('.sf-practice-answer p').lang=state.language;
  }
  if(rich.status==='wrong')section(detail,'Proč tvoje volba nesedí',rich.whyWrong);
  section(detail,'Proč je tato odpověď správná',rich.correctWhy);
  // Retain the original explanation in the studied language when distinct.
  if(q.explanation&&q.explanation.trim()!==rich.correctWhy.trim()){
   section(detail,'Původní vysvětlení',q.explanation,'sf-practice-original');
   detail.querySelector('.sf-practice-original p').lang=state.language;
  }
  let omitted=0;
  for(const e of rich.evidence){
   // Only cite text already visible. The gap's own explicit disclosure may reveal it.
   const paragraph=reader.querySelector('#paragraph-'+e.p);
   if(!paragraph||!paragraph.textContent.includes(e.text)){omitted++;continue;}
   const quote=element('blockquote','sf-practice-quote');
   const text=element('p','',e.text);text.lang=state.language;
   quote.append(element('span','sf-practice-quote-label','Odstavec '+(e.p+1)),text);
   detail.append(quote);
  }
  if(omitted)detail.append(element('p','sf-practice-note','Část opory je v dosud skryté větě. Zobrazí se po správném doplnění nebo otevření řešení úlohy s mezerou.'));
  if(rich.status==='wrong'){
   const actions=element('div','sf-practice-actions');
   actions.append(panel.querySelector('.sf-practice-retry'),detail);
   panel.append(actions);
  }else panel.append(detail);
  // The original answer/diagnostic remains available if validation fails.
  // The evidence button is a separate explicit opt-in to source evidence.
  verdict.insertBefore(panel,verdict.querySelector('.evidence-button'));
 }
 function markReady(verdict,ready){
  if(ready)verdict.setAttribute('data-sf-practice-ready','1');
  else verdict.removeAttribute('data-sf-practice-ready');
 }
 function sync(){
  const id=identity(),rec=record(),v=curr();
  root.dataset.sfPracticeVariant=id;root.dataset.sfPracticeStatus=rec.status;
  for(const card of tasks.querySelectorAll('.qcard[data-question]')){
   const verdict=card.querySelector('.verdict');if(!verdict)continue;
   const panel=verdict.querySelector('.sf-practice'),fallback=verdict.querySelector('.sf-practice-fallback');
   const q=v.questions.find(item=>item.id===card.dataset.question);
   if(!q||verdict.hidden||!checked(q.tab)||rec.status==='pending'){markReady(verdict,false);panel?.remove();fallback?.remove();continue;}
   if(rec.status!=='ready'||!own(rec.bank.questions,q.id)){
    markReady(verdict,false);panel?.remove();
    if(!fallback){const notice=element('small','sf-practice-fallback','Rozšířená zpětná vazba není dostupná. Původní vysvětlení zůstává k dispozici.');notice.lang='cs';verdict.append(notice);}
    continue;
   }
   fallback?.remove();
   const input=card.querySelector('.choices input:checked');
   const selected=input?Number(input.value):null;
   if(input&&(!/^\d+$/.test(input.value)||!Number.isInteger(selected)||selected<0||selected>=q.choices.length)){markReady(verdict,false);panel?.remove();continue;}
   const prefix=id+':'+q.id+':'+selected+':';
   const signature=prefix+String(gapRevealed());
   if(panel?.dataset.signature===signature){markReady(verdict,true);continue;}
   const same=panel?.dataset.signature?.startsWith(prefix);
   const wasOpen=same&&panel.querySelector('details')?.open;
   const hadFocus=same&&panel.contains(document.activeElement);
   markReady(verdict,false);panel?.remove();addFeedback(card,verdict,q,selected,rec.bank,signature);
   const next=verdict.querySelector('.sf-practice details');markReady(verdict,!!next);
   if(wasOpen&&next)next.open=true;
   if(hadFocus&&next)next.querySelector('summary')?.focus({preventScroll:true});
  }
 }
 let queued=false;
 function schedule(){
  if(queued)return;queued=true;queueMicrotask(()=>{queued=false;sync()});
 }
 const observer=new MutationObserver(schedule);
 observer.observe(tasks,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden']});
 observer.observe(reader,{subtree:true,childList:true});
 schedule();
}

 const core=module.exports;
 const profile=typeof TOPIC_ID==='undefined'?null:core.practiceReferenceProfile(TOPIC_ID);
 if(!profile)return;
 installPracticeAnnotations(profile);
 installPracticeSmartFeedback(core,profile);
})();
