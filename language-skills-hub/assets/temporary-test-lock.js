/* E1-E6: temporary Reading/Listening TEST and catalog maintenance notice.
 * UI-only on public GitHub Pages. This is NOT authentication or access control.
 * Remove this module and its call sites after development is completed.
 */
(function(root){
 'use strict';
 const KEY='lsh:temporary-test-lock:developer:v1';
 const DIALOG_ID='lshTemporaryTestNotice';
 // Remove a skill here to reopen its teacher catalog and practice keys.
 // The independent pre-existing TEST lock remains.
 const LAB_MAINTENANCE=new Set(['cteni','poslech']);
 const LAB_NAMES=Object.freeze({cteni:'Reading Lab',poslech:'Listening Lab'});
 const PREVIEW_ON='#lsh-test-preview=on';
 const PREVIEW_OFF='#lsh-test-preview=off';
 // Optional direct link avoids F12/console. This remains a publicly inspectable
 // client-side convenience flag, never authentication or authorization.
 function applyPreviewLink(){
  const hash=root.location.hash;
  if(hash!==PREVIEW_ON&&hash!==PREVIEW_OFF)return null;
  try{
   if(hash===PREVIEW_ON)root.localStorage.setItem(KEY,'enabled');
   else root.localStorage.removeItem(KEY);
  }catch(_){return null}
  try{
   root.history?.replaceState(root.history.state,'',root.location.pathname+root.location.search);
  }catch(_){}
  return hash===PREVIEW_ON?'on':'off';
 }
 let previewLinkAction=applyPreviewLink();
 // Also support a preview link pasted into the address bar of an already-open
 // catalog page. That navigation changes only the fragment (no page reload).
 root.addEventListener('hashchange',()=>{
  const action=applyPreviewLink();
  if(action){
   previewLinkAction=action;
   announcePreviewLink();
  }
 });
 function isLocalPreview(){
  return root.location.protocol==='http:' &&
   (root.location.hostname==='127.0.0.1'||root.location.hostname==='localhost');
 }
 function hasPreviewAccess(){
  // Local automated regressions run on loopback. Public GitHub Pages never does.
  if(isLocalPreview())return true;
  try{return root.localStorage.getItem(KEY)==='enabled'}catch(_){return false}
 }
 function isLocked(){return !hasPreviewAccess()}
 function isLabLocked(skill){return LAB_MAINTENANCE.has(skill)&&isLocked()}
 function labActivity(skill){return skill==='cteni'?'reading-lab':'listening-lab'}
 function el(tag,cls,value){
  const node=root.document.createElement(tag);
  if(cls)node.className=cls;
  if(value!==undefined)node.textContent=value;
  return node;
 }
 function announcePreviewLink(){
  if(!previewLinkAction)return;
  const show=()=>{
   root.document.getElementById('lshTemporaryTestPreviewStatus')?.remove();
   const note=el('div','lsh-temporary-test-preview-status');
   note.id='lshTemporaryTestPreviewStatus';
   note.setAttribute('role','status');
   note.appendChild(el('span',null,previewLinkAction==='on'
    ?'Vývojářský přístup k testům a laboratořím je na tomto zařízení aktivní.'
    :'Vývojářský přístup k testům a laboratořím byl na tomto zařízení vypnut.'));
   const close=el('button','lsh-temporary-test-preview-dismiss','Zavřít');
   close.type='button';
   close.addEventListener('click',()=>note.remove());
   note.appendChild(close);
   root.document.body.appendChild(note);
  };
  if(root.document.readyState==='loading')
   root.document.addEventListener('DOMContentLoaded',show,{once:true});
  else if(root.document.body)show();
 }
 announcePreviewLink();
 function showNotice(options={}){
  if(!isLocked())return;
  const back=options.returnToCatalog||null;
  const christmas=options.activity==='christmas-quest';
  const lab=options.activity==='reading-lab'?LAB_NAMES.cteni:
   options.activity==='listening-lab'?LAB_NAMES.poslech:null;
  if(!root.document.body){
   root.document.addEventListener('DOMContentLoaded',()=>showNotice(options),{once:true});
   return;
  }
  let dialog=root.document.getElementById(DIALOG_ID);
  if(dialog){
   if(!dialog.open&&typeof dialog.showModal==='function')dialog.showModal();
   return;
  }
  const oldFocus=root.document.activeElement;
  dialog=el('dialog','lsh-temporary-test-dialog');
  dialog.id=DIALOG_ID;
  dialog.dataset.lshNoticeActivity=options.activity||'test';
  dialog.setAttribute('aria-labelledby','lshTemporaryTestTitle');
  dialog.setAttribute('aria-describedby','lshTemporaryTestDescription');
  const heading=el('h2','lsh-temporary-test-title',lab?lab+' právě prochází úpravami':christmas?'Christmas Quest je zatím ve vývoji':'Testovací část se právě upravuje');
  heading.id='lshTemporaryTestTitle';
  const copy=el('div','lsh-temporary-test-description');
  copy.id='lshTemporaryTestDescription';
  copy.append(
   el('p',null,lab?'Milé kolegyně, milí kolegové,':'Milá kolegyně, milý kolego,'),
   el('p',null,lab?'na této laboratoři momentálně pracuji a připravuji její další vylepšení. Z tohoto důvodu je dočasně nedostupná.':christmas?'hru právě dokončuji a testuji, proto zatím není dostupná k běžnému použití.':'vážím si toho, že chceš vyzkoušet testy v Reading a Listening Labs. Právě na nich provádím větší úpravy, a proto jsou dočasně nedostupné.'),
   el('p',null,lab?'Omlouvám se za případné komplikace a prosím vás ještě o trochu trpělivosti. Conversation Lab můžete nadále využívat.':'Ostatní části LSH můžeš dál používat. Prosím tě o trpělivost a zkus to později.'),
   el('p','lsh-temporary-test-signature','Děkuji za pochopení! Daniel')
  );
  const actions=el('div','lsh-temporary-test-actions');
  const closeButton=el('button','lsh-temporary-test-close',
   back?'Rozumím – zpět do katalogu':'Rozumím');
  closeButton.type='button';
  actions.append(closeButton);
  dialog.append(heading,copy,actions);
  function close(){
   if(dialog.open&&typeof dialog.close==='function')dialog.close();
   dialog.remove();
   if(back){
    root.location.replace(new URL(back,root.document.baseURI).href);
   }else if(oldFocus&&oldFocus.isConnected&&typeof oldFocus.focus==='function'){
    oldFocus.focus();
   }
  }
  closeButton.addEventListener('click',close);
  dialog.addEventListener('cancel',event=>{event.preventDefault();close()});
  root.document.body.appendChild(dialog);
  if(typeof dialog.showModal==='function')dialog.showModal();
  else dialog.setAttribute('open','');
  closeButton.focus();
 }
 function showLabNotice(skill,returnToCatalog=null){
  const activity=labActivity(skill),old=root.document.getElementById(DIALOG_ID);
  if(old&&old.dataset.lshNoticeActivity!==activity){
   if(old.open&&typeof old.close==='function')old.close();
   old.remove();
  }
  showNotice({activity,returnToCatalog});
 }
 function guardLabPage(skill,returnToCatalog){
  const permitted=!isLabLocked(skill);
  root.document.documentElement.dataset.lshTemporaryTestAccess=permitted?'developer':'locked';
  if(!permitted)showLabNotice(skill,returnToCatalog);
  return permitted;
 }
 function guardTeacherPage(returnToCatalog){
  const permitted=hasPreviewAccess();
  root.document.documentElement.dataset.lshTemporaryTestAccess=permitted?'developer':'locked';
  if(!permitted){
   const skill=/[?&]skill=(cteni|poslech)(?:&|$)/.exec(returnToCatalog||'')?.[1];
   if(isLabLocked(skill))showLabNotice(skill,returnToCatalog.split('?')[0]);
   else showNotice({returnToCatalog});
  }
  return permitted;
 }
 // Install before deferred hub.js. Keep the certified catalog and student
 // runtime byte-for-byte unchanged. This is a teacher-catalog UI pause,
 // not server authorization; already shared student URLs/PDFs stay public.
 function installCatalogMaintenance(){
  const doc=root.document;
  if(!doc.getElementById('skillChooser'))return;
  function stripLockedRoute(initialStage=false){
   const url=new URL(root.location.href),skill=url.searchParams.get('skill');
   if(!isLabLocked(skill))return null;
   for(const key of ['skill','lang','level'])url.searchParams.delete(key);
   // A valid, public route prevents the existing intro/news timer from racing
   // the maintenance notice on a direct link (especially reduced motion).
   // The staging route is removed before the chooser/notice is displayed.
   if(initialStage)url.searchParams.set('skill','konverzace');
   try{root.history.replaceState({skill:initialStage?'konverzace':null},'',url.href)}
   catch(_){root.location.replace(url.href);return null}
   return skill;
  }
  function dismissCatalogDialogs(){
   for(const id of ['qrDialog','materialsDialog','howto']){
    const dialog=doc.getElementById(id);
    if(dialog?.open&&typeof dialog.close==='function')dialog.close();
   }
   doc.getElementById('cards')?.replaceChildren();
  }
  function restoreChooser(){
   root.dispatchEvent(new root.PopStateEvent('popstate',{state:root.history.state}));
  }
  function syncCatalogMaintenance(){
   const skill=stripLockedRoute();
   if(!skill)return;
   dismissCatalogDialogs();
   restoreChooser();
   showLabNotice(skill);
  }
  doc.addEventListener('click',event=>{
   const button=event.target?.closest?.('[data-choose-skill]');
   const skill=button?.dataset.chooseSkill;
   if(!isLabLocked(skill))return;
   event.preventDefault();
   event.stopImmediatePropagation();
   showLabNotice(skill);
  },true);
  const initial=stripLockedRoute(true);
  if(initial){
   const finish=()=>{
    const url=new URL(root.location.href);
    if(url.searchParams.get('skill')==='konverzace'){
     url.searchParams.delete('skill');
     try{root.history.replaceState({skill:null},'',url.href)}
     catch(_){root.location.replace(url.href);return}
    }
    dismissCatalogDialogs();
    restoreChooser();
    showLabNotice(initial);
   };
   if(doc.readyState==='complete')finish();
   else doc.addEventListener('DOMContentLoaded',finish,{once:true});
  }
  root.addEventListener('popstate',()=>{
   const skill=stripLockedRoute();
   if(!skill)return;
   dismissCatalogDialogs();
   root.setTimeout(()=>showLabNotice(skill),0);
  },true);
  root.addEventListener('hashchange',syncCatalogMaintenance);
  root.addEventListener('storage',event=>{
   if(event.key===KEY||event.key===null)syncCatalogMaintenance();
  });
  root.addEventListener('pageshow',syncCatalogMaintenance);
 }
 root.LSHTemporaryTestLock=Object.freeze({
  hasPreviewAccess,isLocked,showNotice,guardTeacherPage,isLabLocked,guardLabPage
 });
 installCatalogMaintenance();
})(window);
