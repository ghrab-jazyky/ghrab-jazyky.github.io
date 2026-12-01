(function(){
 'use strict';
 // The developer preview remains a UI gate, not server-side authorization.
 // Only one document in the storage partition may run the game/persist progress.
 const KEY='lsh:temporary-test-lock:developer:v1';
 const progress=window.CQ_QA_BUILD===true?'lsh.cq.progress.v2.qa':'lsh.cq.progress.v2';
 const root=document.documentElement;
 function allowed(){
  if(location.protocol==='http:'&&(location.hostname==='127.0.0.1'||location.hostname==='localhost'))return true;
  try{return localStorage.getItem(KEY)==='enabled'}catch(_){return false}
 }
 const access=allowed();
 let active=false,retired=false,release=null;
 const cancel=new AbortController();
 function retire(){
  retired=true;active=false;root.dataset.cqAccess='locked';
  cancel.abort();if(release)release();
 }
 function reconcile(){if(allowed()!==access){retire();location.reload()}}
 window.addEventListener('storage',event=>{if(event.key===KEY||event.key===null)reconcile()});
 window.addEventListener('pageshow',event=>{if(event.persisted&&retired){location.reload();return}reconcile()});
 if(!access)return;
 const source=document.getElementById('cqGatedRuntime');
 if(!source||source.type!=='application/x-cq-gated')return;
 const messages={
  en:{wait:['Game open in another tab','Only one Christmas Quest tab can play and save at a time. Close the other game tab; this tab will then load your latest saved progress.'],unsupported:['A supported browser is needed','Safe saving is unavailable in this browser or context. No progress has been changed. Open the game in a current browser using HTTPS.'],conflict:['Saved progress changed elsewhere','Another application or an older game tab changed the save. This tab has stopped to prevent overwriting it. Close other game tabs and reload.'],error:['Game could not start safely','No further progress will be saved from this tab. Close other game tabs and reload.'],back:'Back to catalogue',retry:'Reload'},
  es:{wait:['La aventura está abierta en otra pestaña','Solo una pestaña de Christmas Quest puede jugar y guardar a la vez. Cierra la otra pestaña; esta cargará tu último progreso guardado.'],unsupported:['Se necesita un navegador compatible','No se puede guardar de forma segura en este navegador o contexto. No se ha modificado el progreso. Abre el juego en un navegador actualizado mediante HTTPS.'],conflict:['El progreso ha cambiado en otra pestaña','Otra aplicación o una pestaña antigua ha cambiado los datos guardados. Esta pestaña se ha detenido para no sobrescribirlos. Cierra las demás pestañas del juego y vuelve a cargar.'],error:['No se ha podido iniciar el juego de forma segura','Esta pestaña no guardará más progreso. Cierra las demás pestañas del juego y vuelve a cargar.'],back:'Volver al catálogo',retry:'Volver a cargar'},
  de:{wait:['Das Spiel ist in einem anderen Tab geöffnet','Nur ein Christmas-Quest-Tab kann gleichzeitig spielen und speichern. Schließe den anderen Tab; dieser Tab lädt dann deinen zuletzt gespeicherten Fortschritt.'],unsupported:['Ein unterstützter Browser ist erforderlich','Sicheres Speichern ist in diesem Browser oder Kontext nicht möglich. Der Fortschritt wurde nicht verändert. Öffne das Spiel in einem aktuellen Browser über HTTPS.'],conflict:['Der Spielstand wurde an anderer Stelle geändert','Eine andere Anwendung oder ein älterer Spiel-Tab hat den Spielstand geändert. Dieser Tab wurde angehalten, damit er ihn nicht überschreibt. Schließe die anderen Spiel-Tabs und lade die Seite neu.'],error:['Das Spiel konnte nicht sicher starten','Dieser Tab speichert keinen weiteren Fortschritt. Schließe die anderen Spiel-Tabs und lade die Seite neu.'],back:'Zurück zum Katalog',retry:'Neu laden'},
  fr:{wait:['Le jeu est ouvert dans un autre onglet','Un seul onglet de Christmas Quest peut jouer et sauvegarder à la fois. Ferme l’autre onglet ; celui-ci chargera ta dernière progression sauvegardée.'],unsupported:['Un navigateur compatible est nécessaire','La sauvegarde sécurisée est indisponible dans ce navigateur ou ce contexte. La progression n’a pas été modifiée. Ouvre le jeu dans un navigateur à jour via HTTPS.'],conflict:['La sauvegarde a été modifiée ailleurs','Une autre application ou un ancien onglet a modifié la sauvegarde. Cet onglet s’est arrêté pour éviter de l’écraser. Ferme les autres onglets du jeu puis recharge la page.'],error:['Le jeu n’a pas pu démarrer en toute sécurité','Cet onglet ne sauvegardera plus de progression. Ferme les autres onglets du jeu puis recharge la page.'],back:'Retour au catalogue',retry:'Recharger'}
 };
 let lang=new URLSearchParams(location.search).get('lang');
 if(!Object.hasOwn(messages,lang))try{lang=JSON.parse(localStorage.getItem(progress)||'null')?.language}catch(_){}
 if(!Object.hasOwn(messages,lang))lang='en';
 function notice(kind){
  root.dataset.cqAccess='locked';root.dataset.cqSession=kind;
  const section=document.getElementById('cqDeveloperNotice'),link=section.querySelector('a'),eyebrow=section.querySelector('.eyebrow'),h=section.querySelector('h1'),ps=section.querySelectorAll('p');
  section.lang=lang;eyebrow.textContent='Christmas Quest';h.textContent=messages[lang][kind][0];
  ps[0].textContent=messages[lang][kind][1];ps[0].setAttribute('role','status');
  for(const p of Array.from(ps).slice(1))p.hidden=true;
  link.textContent=messages[lang].back;
  if(kind==='conflict'||kind==='error'){
   if(!section.querySelector('#cqSessionReload')){const b=document.createElement('button');b.id='cqSessionReload';b.className='primary';b.textContent=messages[lang].retry;b.addEventListener('click',()=>location.reload());section.append(b)}
  }
 }
 function freeze(){active=false;notice('conflict')}
 window.addEventListener('pagehide',retire,{once:true});
 if(!navigator.locks||typeof navigator.locks.request!=='function'){notice('unsupported');return}
 notice('wait');
 // Queue instead of using a timer-based localStorage lease: the browser arbitrates
 // acquisition atomically, releases on destruction, and cannot expire mid-game.
 navigator.locks.request(progress+':exclusive-session:v1',{mode:'exclusive',signal:cancel.signal},async lock=>{
  if(retired||!lock||!allowed())return;
  const hold=new Promise(resolve=>{release=resolve});active=true;
  window.CQ_SESSION_GUARD=Object.freeze({canWrite:()=>active&&!retired&&allowed(),freeze});
  try{
   const executable=document.createElement('script');executable.textContent=source.textContent;
   root.dataset.cqSession='owner';root.dataset.cqAccess='developer';
   source.replaceWith(executable);
   if(!window.CQ)throw Error('CQ runtime did not start');
  }catch(_){active=false;notice('error')}
  // Even a frozen owner keeps the lock until pagehide/reload. Never let a queued
  // tab become a writer while callbacks from this document can still execute.
  await hold;
 }).catch(e=>{if(!retired&&e?.name!=='AbortError'){active=false;notice('error')}});
})();
