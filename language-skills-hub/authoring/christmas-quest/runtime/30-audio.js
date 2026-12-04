const cueFiles=Object.freeze({
 S01:'audio/S01_nalez.mp3',
 S03:'audio/S03_chyba.mp3',
 S04:'audio/S04_artefakt.mp3',
 I02:'audio/I02_kroky_snih.mp3'
});
const ambientFile='audio/A1_zimni_prostredi.mp3';
const lastCueAt=new Map(),legacyEffects=new Set();
let ctx=null,musicTimer=null,musicIndex=0,legacyNote=null,atlasJingle=null;
let ambience=null,activeCue=null,ambienceUnavailable=false;
function gameAudioBlocked(){
 return document.hidden||document.documentElement.dataset.cqAccess!=='developer'||isPaused()||
  cinemaFinish||$('cqVideoIntro')?.open||$('cqParolAtlas').open||$('cqFinaleFilm').open;
}
function releaseSample(sample){
 if(!sample)return;
 const {audio,events}=sample;
 events.abort();
 audio.pause();
 audio.removeAttribute('src');
 audio.load();
 audio.remove();
}
function startSample(src,loop,onStop){
 const audio=document.createElement('audio'),events=new AbortController();
 const sample={audio,events};
 audio.hidden=true;audio.preload='none';audio.loop=loop;
 audio.addEventListener('ended',()=>onStop(sample),{signal:events.signal,once:true});
 audio.addEventListener('error',()=>onStop(sample,'mediaError'),{signal:events.signal,once:true});
 document.body.append(audio);audio.src=src;
 audio.play().catch(error=>onStop(sample,error.name));
 return sample;
}
function stopCue(){
 const previous=activeCue;
 activeCue=null;releaseSample(previous?.sample);
}
function playCue(key){
 if(!state.settings.effects||gameAudioBlocked()||!Object.hasOwn(cueFiles,key))return;
 const now=performance.now();
 if(now-(lastCueAt.get(key)??-Infinity)<300||activeCue?.key==='S04')return;
 lastCueAt.set(key,now);
 stopCue();
 const sample=startSample(cueFiles[key],false,failed=>{
  if(activeCue?.sample===failed)stopCue();
 });
 activeCue={key,sample};
}
function tone(freq,volume,duration,music=false){
 try{
  ctx??=new (window.AudioContext||window.webkitAudioContext)();
  if(ctx.state==='suspended')ctx.resume().catch(()=>{});
  const o=ctx.createOscillator(),g=ctx.createGain(),now=ctx.currentTime;
  o.type='sine';o.frequency.value=freq;g.gain.setValueAtTime(0,now);
  g.gain.linearRampToValueAtTime(volume,now+.03);
  g.gain.exponentialRampToValueAtTime(.001,now+duration);
  o.connect(g);g.connect(ctx.destination);
  if(music)legacyNote=o;else legacyEffects.add(o);
  o.onended=()=>{legacyEffects.delete(o);if(legacyNote===o)legacyNote=null;o.disconnect();g.disconnect()};
  o.start();o.stop(now+duration+.02);
 }catch(_){}
}
function chime(f=523){if(state.settings.effects&&!gameAudioBlocked())tone(f,.055,.45)}
function stopMusic(){
 clearInterval(musicTimer);musicTimer=null;
 legacyNote?.stop();legacyNote=null;
 const previous=ambience;
 ambience=null;releaseSample(previous);
}
function stopEffects(){
 stopCue();
 for(const effect of legacyEffects)effect.stop();
 legacyEffects.clear();
}
function stopGameAudio(){stopMusic();stopEffects()}
function startMusic(){
 if(gameAudioBlocked()||atlasJingle||musicTimer||ambience||!state.settings.music)return;
 if(view==='atlas'||view==='scene'&&activeId==='IS'){
  if(ambienceUnavailable)return;
  ambience=startSample(ambientFile,true,(failed,reason)=>{
   if(ambience!==failed)return;
   ambience=null;releaseSample(failed);
   if(reason==='mediaError'||reason==='NotSupportedError')ambienceUnavailable=true;
  });
  return;
 }
 if(view!=='scene')return;
 const notes=[261.63,329.63,392,440,392,329.63,293.66,261.63];
 musicTimer=setInterval(()=>{
  if(!gameAudioBlocked()&&state.settings.music)tone(notes[musicIndex++%notes.length],.016,1.05,true);
 },1400);
}
function retryAmbience(event){
 if(event.isTrusted&&(view==='atlas'||view==='scene'&&activeId==='IS'))startMusic();
}
document.addEventListener('click',retryAmbience);
document.addEventListener('keydown',retryAmbience);
window.addEventListener('pagehide',stopGameAudio);
new MutationObserver(()=>{
 if(document.documentElement.dataset.cqAccess!=='developer')stopGameAudio();
}).observe(document.documentElement,{attributes:true,attributeFilter:['data-cq-access']});
function prepareAtlasJingle(){
 // Safari may grant audible playback per media element. A short silent source
 // lets the original start gesture authorize the same element used on the atlas.
 const audio=new Audio('intro-audio-prime.mp3');
 audio.play().catch(()=>{});
 return audio;
}
function startAtlasJingle(audio){
 if(atlasJingle||document.hidden||!writable())return;
 audio.id='cqAtlasJingle';audio.hidden=true;audio.preload='none';
 const events=new AbortController(),signal=events.signal;
 let timer,fade;
 const observer=new MutationObserver(()=>{
  if(document.documentElement.dataset.cqAccess!=='developer')dispose(false);
 });
 function dispose(resume){
  if(signal.aborted)return;
  events.abort();observer.disconnect();clearTimeout(timer);clearInterval(fade);
  audio.pause();audio.removeAttribute('src');audio.load();audio.remove();atlasJingle=null;
  if((resume&&view==='atlas'||view==='scene')&&writable())startMusic();
 }
 function fadeOut(){
  if(signal.aborted||fade)return;
  if(audio.paused||audio.currentTime===0){dispose(false);return}
  const started=performance.now(),from=audio.volume;
  fade=setInterval(()=>{
   const gain=Math.max(0,1-(performance.now()-started)/420);
   audio.volume=from*gain;
   if(!gain)dispose(false);
  },25);
 }
 atlasJingle={fadeOut};stopGameAudio();
 audio.addEventListener('ended',()=>dispose(true),{signal});
 audio.addEventListener('error',()=>dispose(true),{signal});
 audio.addEventListener('playing',()=>clearTimeout(timer),{signal,once:true});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)dispose(false)},{signal});
 window.addEventListener('pagehide',()=>dispose(false),{signal});
 observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-cq-access']});
 document.body.append(audio);audio.src='atlas-jingle-v1.mp3';
 timer=setTimeout(()=>dispose(true),4000);
 audio.play().catch(()=>dispose(true));
}
function fadeAtlasJingle(){atlasJingle?.fadeOut()}
