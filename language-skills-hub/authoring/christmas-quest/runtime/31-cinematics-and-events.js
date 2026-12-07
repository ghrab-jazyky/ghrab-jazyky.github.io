function showParolAtlas(){
 if(view!=='scene'||activeId!=='PH'||journey().next!=='CO'||!writable())return;
 if(reduced()||state.settings.quality==='performance'){void nav('atlas');return}
 const modal=$('cqParolAtlas');
 if(modal.open)return;
 const film=document.createElement('video');
 film.playsInline=true;film.preload='none';film.setAttribute('aria-hidden','true');
 modal.setAttribute('aria-label',metadata('CO').travel);
 modal.dataset.stage='opening';modal.append(film);
 const events=new AbortController(),signal=events.signal;
 let timer,source,finishing=false,muted=!state.settings.music;
 const observer=new MutationObserver(()=>{
  if(document.documentElement.dataset.cqAccess!=='developer')close(false);
 });
 function close(focus){
  if(signal.aborted)return;
  events.abort();observer.disconnect();clearTimeout(timer);
  film.pause();film.removeAttribute('src');film.load();film.remove();
  if(modal.open)modal.close();
  if(focus&&writable()&&view==='atlas'){
   const title=$('atlasH');title.tabIndex=-1;title.focus({preventScroll:true});
   startMusic();flushD05Award();
  }
 }
 function finish(){
  if(signal.aborted||finishing)return;
  finishing=true;clearTimeout(timer);
  if(!writable()){close(false);return}
  modal.dataset.stage='ending';
  timer=setTimeout(()=>{
   if(!writable()){close(false);return}
   void nav('atlas',false);modal.dataset.stage='atlas';
   timer=setTimeout(()=>close(true),280);
  },130);
 }
 const mp4='parol-atlas-v1.mp4',webm='parol-atlas-v1.webm';
 function unavailable(src){
  if(signal.aborted||finishing||source!==src)return;
  if(src===webm)play(mp4);else finish();
 }
 function play(src){
  if(!writable()){close(false);return}
  source=src;clearTimeout(timer);film.muted=muted;film.src=src;
  timer=setTimeout(()=>unavailable(src),4500);
  film.play().catch(error=>{
   if(signal.aborted||finishing||source!==src)return;
   if(error.name==='NotAllowedError'&&!muted){muted=true;play(src);return}
   unavailable(src);
  });
 }
 film.addEventListener('playing',()=>{
  if(finishing)return;
  clearTimeout(timer);modal.dataset.stage='playing';timer=setTimeout(finish,6500);
 },{signal});
 film.addEventListener('ended',finish,{signal});
 film.addEventListener('error',()=>{if(source&&film.getAttribute('src')===source)unavailable(source)},{signal});
 modal.addEventListener('cancel',event=>{event.preventDefault();finish()},{signal});
 window.addEventListener('pagehide',()=>close(false),{signal});
 observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-cq-access']});
 try{modal.showModal()}catch(_){close(false);void nav('atlas');return}
 stopGameAudio();timer=setTimeout(()=>play(film.canPlayType('video/webm; codecs="vp9, opus"')?webm:mp4),930);
}
function showFinaleFilm(first){
 const modal=$('cqFinaleFilm');
 if(modal.open||view!=='finale'||!journey().complete||!writable())return;
 const words=FINALE_FILM_COPY[lang];
 const status=$('cqFinaleFilmStatus'),film=document.createElement('video');
 film.id='cqFinaleVideo';film.controls=true;film.playsInline=true;film.preload='none';film.hidden=true;
 $('cqFinaleMedia').append(film);
 const proceed=$('cqFinaleContinue');
 const events=new AbortController(),signal=events.signal;
 let timer,source,withoutSound=!state.settings.music;
 proceed.textContent=words.continue;
 setText('cqFinaleFilmTitle',words.title);
 film.setAttribute('aria-label',words.title);
 status.textContent=words.loading;
 status.hidden=false;
 const observer=new MutationObserver(()=>{
  if(document.documentElement.dataset.cqAccess!=='developer')close(false);
 });
 function close(returnToCollection){
  if(signal.aborted)return;
  events.abort();observer.disconnect();clearTimeout(timer);
  film.pause();film.removeAttribute('src');film.load();film.remove();
  if(modal.open)modal.close();
  if(returnToCollection&&writable()&&view==='finale'){
   if(first)startGrandReveal();
   $(first?'grandTitle':'grandFilm').focus({preventScroll:true});
   startMusic();flushD05Award();
  }
 }
 function unavailable(src){
  if(signal.aborted||source!==src)return;
  if(src==='finale-v1.webm'){play('finale-v1.mp4');return}
  clearTimeout(timer);source=null;
  film.pause();film.removeAttribute('src');film.load();film.hidden=true;
  status.hidden=false;status.textContent=words.error;
  proceed.textContent=words.collection;proceed.focus();
 }
 function play(src){
  if(!writable()){close(false);return}
  source=src;clearTimeout(timer);stopGameAudio();
  film.hidden=false;film.muted=withoutSound;film.src=src;
  timer=setTimeout(()=>unavailable(src),6500);
  film.play().catch(error=>{
   if(signal.aborted||source!==src)return;
   if(error.name==='NotAllowedError'&&!withoutSound){withoutSound=true;play(src);return}
   unavailable(src);
  });
 }
 film.addEventListener('playing',()=>{clearTimeout(timer);status.hidden=true},{signal});
 film.addEventListener('error',()=>{if(source&&film.getAttribute('src')===source)unavailable(source)},{signal});
 film.addEventListener('ended',()=>close(true),{signal});
 proceed.addEventListener('click',()=>close(true),{signal});
 modal.addEventListener('cancel',event=>{event.preventDefault();close(true)},{signal});
 window.addEventListener('pagehide',()=>close(false),{signal});
 observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-cq-access']});
 try{modal.showModal()}catch(_){close(true);return}
 play(film.canPlayType('video/webm; codecs="vp9, opus"')?'finale-v1.webm':'finale-v1.mp4');
}
$('grandFilm').addEventListener('click',()=>showFinaleFilm(false));
function showVideoIntro(complete,replay=false){
 let preparedAudio=!replay||state.settings.music?prepareIntroAmbience():null;
 const modal=document.createElement('dialog');
 modal.id='cqVideoIntro';modal.setAttribute('aria-label','Christmas Quest');
 const frame=document.createElement('iframe');
 frame.title=({en:'Christmas Quest cinematic introduction',es:'Introducción cinematográfica de Christmas Quest',de:'Filmisches Intro zu Christmas Quest',fr:'Introduction cinématographique de Christmas Quest'})[lang];
 frame.setAttribute('sandbox','allow-scripts');frame.allow='autoplay';
 const events=new AbortController(),signal=events.signal;
 let timer,advancing=false;
 const observer=new MutationObserver(()=>{
  if(document.documentElement.dataset.cqAccess!=='developer')close();
 });
 function close(){
  if(signal.aborted)return;
  events.abort();observer.disconnect();clearTimeout(timer);
  if(modal.open)modal.close();
  modal.remove();
  releasePreparedAudio(preparedAudio);preparedAudio=null;
 }
 function advance(smooth=false,gameSound=null){
  if(signal.aborted||advancing)return;
  if(!writable()){close();return}
  advancing=true;clearTimeout(timer);
  const after=complete(gameSound);
  const finish=()=>{
   const audio=preparedAudio;preparedAudio=null;
   close();
   if(!writable()||!after?.(audio))releasePreparedAudio(audio);
  };
  if(!smooth||reduced()){finish();return}
  modal.dataset.stage='atlas';timer=setTimeout(finish,440);
 }
 window.addEventListener('message',event=>{
  if(event.source!==frame.contentWindow||event.origin!=='null'||event.data?.cqIntro!=='1.2')return;
  if(event.data.type==='ready')clearTimeout(timer);
  if(event.data.type==='complete'){
   const gameSound=typeof event.data.gameSound==='boolean'?event.data.gameSound:null;
   advance(event.data.smooth===true,gameSound);
  }
 },{signal});
 window.addEventListener('pagehide',close,{signal});
 modal.addEventListener('cancel',event=>{event.preventDefault();advance()},{signal});
 observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-cq-access']});
 frame.src='intro-v1.2.html?handoff=2&lang='+encodeURIComponent(lang)+(replay?'&replay=1':'');
 modal.append(frame);document.body.append(modal);
 try{modal.showModal()}catch(_){advance();return}
 stopGameAudio();timer=setTimeout(advance,6000);
}
function releasePreparedAudio(audio){
 if(!audio)return;
 audio.pause();audio.removeAttribute('src');audio.load();
}
function revealAtlas(){
 void nav('atlas',false);
 return audio=>{
  if(view!=='atlas')return;
  const title=$('atlasH');title.tabIndex=-1;title.focus({preventScroll:true});
  return startMusic(audio??undefined);
 };
}
all('[data-go]').forEach(b=>b.addEventListener('click',()=>nav(b.dataset.go)));$('begin').addEventListener('click',()=>{
 if(!writable())return;
 if(state.visitedIntro){nav('atlas');return}
 if(reduced()){if(dispatch('intro')!=='stale')nav('atlas');return}
 showVideoIntro(gameSound=>{
  if(dispatch('intro',{gameSound})==='stale')return;
  renderConfig();
  return revealAtlas();
 });
});
$('replayIntro').addEventListener('click',()=>{
 if(writable())showVideoIntro(()=>revealAtlas(),true);
});
$('resume').addEventListener('click',()=>{let id=state.currentCountry,cp=state.checkpoints[id];nav(id&&C.canEnter(state,id)&&cp&&!C.rules(id).isComplete(cp)?'scene':'atlas')});$('travel').addEventListener('click',travel);$('passTravel').addEventListener('click',passportContinue);$('atlasFinale').addEventListener('click',()=>nav('finale'));$('skipCinema').addEventListener('click',finishCinema);$('skipFinal').addEventListener('click',()=>{document.querySelector('.finale').classList.add('skipped');$('skipFinal').hidden=true});$('again').addEventListener('click',()=>nav('atlas'));$('grandReveal').addEventListener('click',()=>{$('grandFinale').dataset.reveal==='playing'?stopGrandReveal():startGrandReveal()});$('bridgeContinue').addEventListener('click',()=>{selectedChapter=journey().next;if(selectedChapter&&C.canEnter(state,selectedChapter))travel()});for(const id of ['settingsBack','helpBack','vocabBack'])$(id).addEventListener('click',()=>nav(returnView));$('resetAll').addEventListener('click',requestProgressReset);$('quickReset').addEventListener('click',requestProgressReset);$('fullscreenToggle').addEventListener('click',toggleFullscreen);document.addEventListener('fullscreenchange',updateFullscreen);document.addEventListener('webkitfullscreenchange',updateFullscreen);document.addEventListener('visibilitychange',()=>{applyQuality();if(document.hidden)stopGameAudio();else startMusic()});matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change',applyQuality);document.addEventListener('error',e=>{if(e.target instanceof HTMLImageElement){assetFailed=true;setText('storageMsg',t('assetError'));e.target.hidden=true}},true);document.addEventListener('keydown',e=>{if(e.key==='Escape'&&cinemaFinish)finishCinema()});$('exit').addEventListener('click',e=>{if(window.CQ_STANDALONE){e.preventDefault();nav('intro')}else{const id=state.currentCountry,cp=state.checkpoints[id],rules=C.rules(id);if(cp&&rules?.hasProgress(cp)&&!rules.isComplete(cp)){e.preventDefault();confirmAction('exitAsk',()=>{location.href=$('exit').href})}}});

if(window.CQ_QA_BUILD===true)window.CQ_REVIEW=Object.freeze({snapshot:()=>JSON.parse(JSON.stringify({state,view,lang,level,locked,rolePhase:'neutral',area:null,camera:{zoom:1,panX:0,panY:0},sceneFocus:false,pictureOnly:false,...active?.snapshot(),campaign:journey(),selectedChapter,activeId}))});
renderStatic();persist();nav('intro',false);if(['upgraded','invalidState'].includes(storageError))setTimeout(()=>{if(['upgraded','invalidState'].includes(storageError)){storageError=null;persist()}},6000);
})();
