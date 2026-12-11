/* LSH teacher-facing changelog controller – Stage D.
 * Non-blocking teacher notes. No student identity, logging, analytics or backend.
 */
(function(global){
 'use strict';
 const STORAGE_KEY='lsh:teacher-whats-new:last-offered-sequence:v1';
 const DATA_URL='data/teacher-changelog.json';
 const ENTRY_WAIT_MS=650,HTTP_TIMEOUT_MS=3500;
 // CQ launch campaign: dormant until a separately reviewed public release.
 // Set a canonical UTC release instant ONLY in the public-unlock release.
 const CQ_LAUNCH_AT=null;
 const CQ_DAY_MS=24*60*60*1000,CQ_DURATION_MS=14*CQ_DAY_MS;
 const CQ_STORAGE_KEY='lsh:cq-launch-invitation:v1';
 const CQ_PREVIEW_KEY='lsh:cq-launch-preview:v1',CQ_PREVIEW_CAMPAIGN='preview-v1';
 const byId=id=>document.getElementById(id);
 const prompt=byId('whatsNewPrompt'),catalog=byId('whatsNewCatalog'),navButton=byId('whatsNewOpen');
 const dataApi=global.LSHWhatsNewData,view=global.LSHWhatsNewView;
 if(!prompt||!catalog||!navButton||!dataApi||!view)return;
 let pending=null,data=null,loadFailed=false,initialized=false,introFlow=false,introDone=null,manualFocus=null,transitioning=false;
 let introChristmasPublic=false,cqCleanup=null;
 function campaignExpiry(publicRelease,now=Date.now()){
  if(publicRelease!==true||typeof CQ_LAUNCH_AT!=='string')return null;
  const start=Date.parse(CQ_LAUNCH_AT);
  if(!Number.isFinite(start)||new Date(start).toISOString()!==CQ_LAUNCH_AT)return null;
  const expires=start+CQ_DURATION_MS;
  return Number.isFinite(now)&&now>=start&&now<expires?expires:null;
 }
 // Use the existing UI-only development gate, not a second access mechanism.
 // Loopback is intentionally excluded: the historical automated suites use
 // implicit developer access on localhost and must not acquire an extra modal.
 function developerPreview(publicRelease){
  try{
   return publicRelease!==true&&global.location.protocol==='https:'&&
    global.LSHTemporaryTestLock?.hasPreviewAccess()===true;
  }catch(_){return false;}
 }
 function cqSuppressed(preview){
  try{
   const saved=JSON.parse(global.localStorage.getItem(preview?CQ_PREVIEW_KEY:CQ_STORAGE_KEY)||'null');
   // Explicit repeat-preview link is only useful after developerPreview passed.
   if(preview&&new URLSearchParams(global.location.search).get('lumi')==='preview')return false;
   if(!saved||saved.campaign!==(preview?CQ_PREVIEW_CAMPAIGN:CQ_LAUNCH_AT))return false;
   return saved.choice==='never'||saved.choice==='played'||
    (saved.choice==='later'&&Number.isFinite(saved.until)&&saved.until>Date.now());
  }catch(error){
   // Denied storage must not cause an unavoidable invitation on every entry.
   // Malformed JSON is only an invalid preference, not a storage failure.
   return !(error instanceof SyntaxError);
  }
 }
 function cqSave(choice,preview){
  if(!choice)return;
  try{
   global.localStorage.setItem(preview?CQ_PREVIEW_KEY:CQ_STORAGE_KEY,JSON.stringify({
    campaign:preview?CQ_PREVIEW_CAMPAIGN:CQ_LAUNCH_AT,choice,until:choice==='later'?Date.now()+CQ_DAY_MS:0
   }));
  }catch(_){}
 }
 function cqElement(tag,cls,copy){
  const element=document.createElement(tag);
  if(cls)element.className=cls;
  if(copy!==undefined)element.textContent=copy;
  return element;
 }
 function offerChristmas(publicRelease,done){
  const preview=developerPreview(publicRelease),expires=campaignExpiry(publicRelease);
  const chooser=byId('skillChooser'),welcome=byId('welcome');
  if((!preview&&expires===null)||cqSuppressed(preview)||cqCleanup||!chooser?.hidden||!welcome||welcome.hidden||
     inDirectLab()||document.querySelector('dialog[open]'))return false;
  const dialog=cqElement('dialog','cq-launch-dialog');
  dialog.id='cqLaunchInvitation';
  dialog.setAttribute('aria-labelledby','cqLaunchTitle');
  dialog.setAttribute('aria-describedby','cqLaunchLead');
  if(typeof dialog.showModal!=='function')return false;
  const inner=cqElement('div','cq-launch-inner');
  const top=cqElement('div','cq-launch-top');
  const kicker=cqElement('p','cq-launch-kicker',preview?'Christmas Quest · Vývojářský náhled':'Christmas Quest · Vánoční speciál');
  const close=cqElement('button','cq-launch-close','×');
  close.type='button';close.id='cqLaunchClose';close.setAttribute('aria-label','Zavřít a připomenout za 24 hodin');
  top.append(kicker,close);
  const visual=cqElement('div','cq-launch-visual');
  const image=cqElement('img','cq-launch-lumi');
  image.src='assets/cq-launch-lumi.webp';image.alt='LUMI, vánoční skřítek';image.width=520;image.height=484;image.decoding='async';
  visual.append(image,cqElement('span','cq-launch-name','LUMI'));
  const title=cqElement('h2','cq-launch-title','Už jste zkoušeli novou vánoční hru?');title.id='cqLaunchTitle';
  const lead=cqElement('p','cq-launch-lead','Ahoj! Jsem LUMI a zvu vás na vánoční dobrodružství kolem světa. Objevujte vánoční tradice, řešte záhady a procvičujte cizí jazyky trochu jinak!');lead.id='cqLaunchLead';
  const facts=cqElement('p','cq-launch-facts','4 jazyky · A1–C2 · 8 destinací');
  const actions=cqElement('div','cq-launch-actions');
  const button=(id,cls,label)=>{
   const b=cqElement('button',cls,label);b.type='button';b.id=id;return b;
  };
  const play=button('cqLaunchPlay','cq-launch-primary','Zahrát si Christmas Quest');
  const later=button('cqLaunchLater','cq-launch-secondary','Připomenout za 24 hodin');
  const never=button('cqLaunchNever','cq-launch-quiet','Příště již nezobrazovat');
  actions.append(play,later,never);
  inner.append(top,visual,title,lead,facts,actions);dialog.append(inner);
  let finished=false,timer=null;
  function end(choice,resume=true){
   if(finished)return;
   finished=true;
   if(timer!==null)global.clearTimeout(timer);
   global.removeEventListener('storage',recheck);
   global.removeEventListener('pageshow',recheck);
   document.removeEventListener('visibilitychange',recheck);
   cqCleanup=null;
   cqSave(choice,preview);
   if(dialog.open)dialog.close();
   dialog.remove();
   if(resume)done();
  }
  function recheck(){
   if((preview?!developerPreview(publicRelease):campaignExpiry(publicRelease)===null)||cqSuppressed(preview))end(null);
  }
  close.addEventListener('click',()=>end('later'));
  later.addEventListener('click',()=>end('later'));
  never.addEventListener('click',()=>end('never'));
  play.addEventListener('click',()=>{
   if(preview?!developerPreview(publicRelease):campaignExpiry(publicRelease)===null){end(null);return;}
   const url=new URL('konverzace/christmas-quest/index.html',document.baseURI);
   url.searchParams.set('practice','1');
   end('played');
   global.location.assign(url.href);
  });
  dialog.addEventListener('cancel',event=>{event.preventDefault();end('later');});
  dialog.addEventListener('close',()=>end(null));
  document.body.append(dialog);
  try{dialog.showModal();}
  catch(_){dialog.remove();return false;}
  cqCleanup=()=>end(null,false);
  global.addEventListener('storage',recheck);
  global.addEventListener('pageshow',recheck);
  document.addEventListener('visibilitychange',recheck);
  if(!preview)timer=global.setTimeout(()=>end(null),Math.max(0,expires-Date.now()));
  // Focus the neutral choice so an accidental Enter cannot launch the game.
  later.focus({preventScroll:true});
  return true;
 }
 function readLastSequence(){
  try{
   const raw=global.localStorage.getItem(STORAGE_KEY);
   if(raw===null||!/^\d{1,10}$/.test(raw))return 0;
   const value=Number(raw);
   return Number.isSafeInteger(value)&&value>=0&&value<=2147483647?value:0;
  }catch(_){return 0;}
 }
 function acknowledge(){
  if(!data||!dataApi.valid(data))return;
  const next=data.latestAnnouncementSequence;
  if(!next||next<=readLastSequence())return;
  try{global.localStorage.setItem(STORAGE_KEY,String(next));}catch(_){}
 }
 function latestUnseen(){
  return data!==null&&dataApi.valid(data)&&data.releases.length>0&&
         data.latestAnnouncementSequence>readLastSequence();
 }
 async function fetchData(){
  const abort=typeof AbortController==='function'?new AbortController():null;
  const timeout=abort&&global.setTimeout(()=>abort.abort(),HTTP_TIMEOUT_MS);
  try{
   const response=await global.fetch(DATA_URL,{cache:'no-store',...(abort?{signal:abort.signal}:{})});
   if(!response.ok)throw new Error('HTTP '+response.status);
   const next=await response.json();
   if(!dataApi.valid(next))throw new Error('Invalid change log');
   data=next;loadFailed=false;return next;
  }catch(_){data=null;loadFailed=true;return null;}
  finally{if(timeout)global.clearTimeout(timeout);}
 }
 function refresh(){
  if(pending)return pending;
  pending=fetchData().finally(()=>{pending=null;});
  return pending;
 }
 function render(){
  const list=catalog.querySelector('[data-wn-release-list]');
  if(data&&dataApi.valid(data))return view.renderCatalog(catalog,data);
  list.replaceChildren();
  const box=document.createElement('div');box.className='wn-empty';
  const title=document.createElement('strong');title.className='wn-empty-title';
  title.textContent=loadFailed?'Přehled se nyní nepodařilo načíst':'Načítám novinky…';
  const desc=document.createElement('p');desc.className='wn-empty-text';
  desc.textContent=loadFailed?'Můžeš pokračovat do laboratoří a zkusit katalog otevřít později.':
        'Důležité změny ti za chvíli zobrazím.';
  box.append(title,desc);list.append(box);
  const counter=catalog.querySelector('[data-wn-count]');
  if(counter)counter.textContent=loadFailed?'Katalog není dostupný':'Načítání…';
  return {releases:0,changes:0};
 }
 function continueFromIntro(){
  if(!introFlow)return;
  introFlow=false;
  const action=introDone;introDone=null;
  const publicRelease=introChristmasPublic;introChristmasPublic=false;
  if(typeof action==='function'&&!offerChristmas(publicRelease,action))action();
 }
 function finishPrompt(showHistory){
  if(transitioning||!prompt.open)return;
  transitioning=true;acknowledge();prompt.close();transitioning=false;
  if(showHistory)showCatalog(true);else continueFromIntro();
 }
 function showCatalog(fromIntro){
  if(catalog.open)return;
  if(!fromIntro)manualFocus=document.activeElement;
  byId('wnCatalogContinue').textContent=fromIntro?'Pokračovat do laboratoří':'Zavřít katalog';
  render();
  try{catalog.showModal();}
  catch(_){if(fromIntro)continueFromIntro();return;}
  byId('wnCatalogClose').focus({preventScroll:true});
 }
 function finishCatalog(){
  if(transitioning||!catalog.open)return;
  transitioning=true;catalog.close();transitioning=false;
  if(introFlow)continueFromIntro();
  else if(manualFocus&&manualFocus.isConnected&&!manualFocus.closest('[inert]'))manualFocus.focus({preventScroll:true});
  manualFocus=null;
 }
 async function openManual(){
  if(prompt.open||catalog.open)return;
  introFlow=false;manualFocus=document.activeElement;
  // Clear previously loaded data until fresh publication has been verified.
  data=null;loadFailed=false;showCatalog(false);
  try{await refresh();}catch(_){loadFailed=true;}
  if(catalog.open){render();if(data&&dataApi.valid(data))acknowledge();}
 }
 function inDirectLab(){
  return ['konverzace','cteni','poslech'].includes(new URLSearchParams(global.location.search).get('skill'));
 }
 async function offerInitial(continueFn,options={}){
  if(introFlow||cqCleanup)return;
  init();introFlow=true;introDone=continueFn;
  // The actual catalog must positively confirm public availability. Existing
  // callers omit this capability, so the public campaign remains dormant;
  // the existing HTTPS developer gate can independently offer a private preview.
  introChristmasPublic=options?.christmasQuestPublic===true;
  if(inDirectLab()){introFlow=false;introDone=null;introChristmasPublic=false;return;}
  if(pending)await Promise.race([pending,new Promise(resolve=>global.setTimeout(resolve,ENTRY_WAIT_MS))]);
  if(!introFlow)return;
  if(inDirectLab()||!latestUnseen()){continueFromIntro();return;}
  try{prompt.showModal();byId('wnPromptYes').focus({preventScroll:true});}
  catch(_){continueFromIntro();}
 }
 function init(){
  if(initialized)return;
  initialized=true;
  byId('wnPromptYes').addEventListener('click',()=>finishPrompt(true));
  byId('wnPromptNo').addEventListener('click',()=>finishPrompt(false));
  byId('wnPromptClose').addEventListener('click',()=>finishPrompt(false));
  byId('wnCatalogClose').addEventListener('click',finishCatalog);
  byId('wnCatalogContinue').addEventListener('click',finishCatalog);
  prompt.addEventListener('cancel',event=>{event.preventDefault();finishPrompt(false);});
  catalog.addEventListener('cancel',event=>{event.preventDefault();finishCatalog();});
  navButton.addEventListener('click',openManual);
  global.addEventListener('popstate',()=>{
   if(cqCleanup)cqCleanup();
   introChristmasPublic=false;
   if(prompt.open){prompt.close();introFlow=false;introDone=null;}
   if(catalog.open){catalog.close();introFlow=false;introDone=null;manualFocus=null;}
  });
  refresh();
 }
 global.LSHWhatsNew=Object.freeze({init,offerInitial});
})(window);
