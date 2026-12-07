const cueFiles=Object.freeze({
 S01:'audio/S01_nalez.mp3',
 S02:'audio/S02_splneno.mp3',
 S05:'audio/S05_razitko.mp3',
 S06:'audio/S06_tajemstvi.mp3',
 S07:'audio/S07_dopis.mp3',
 S03:'audio/S03_chyba.mp3',
 S04:'audio/S04_artefakt.mp3',
 I01:'audio/I01_zvonek.mp3',
 I02:'audio/I02_kroky_snih.mp3'
});
const ambientFiles=Object.freeze({A1:'audio/A1_zimni_prostredi.mp3',A2:'audio/A2_teple_prostredi.mp3',A3:'audio/A3_ohen.mp3'});
const lastCueAt=new Map(),legacyEffects=new Set();
let ctx=null,musicTimer=null,musicIndex=0,legacyNote=null;
let ambience=null,activeCue=null,ambienceKey=null,pendingD05Award=null,childAudioPaused=false;
let ambienceFade=null,ambienceTarget=undefined;
const ambienceUnavailable=new Set();
function gameAudioBlocked(){
 return document.hidden||document.documentElement.dataset.cqAccess!=='developer'||isPaused()||(view==='scene'&&childAudioPaused)||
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
function startSample(src,loop,onStop,initialVolume=1,audio=document.createElement('audio')){
 const events=new AbortController();
 const sample={audio,events};
 audio.hidden=true;audio.preload='none';audio.loop=loop;audio.volume=initialVolume;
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
function playCue(key,followUp=null){
 if(!state.settings.effects||gameAudioBlocked()||!Object.hasOwn(cueFiles,key))return false;
 const now=performance.now();
 if(now-(lastCueAt.get(key)??-Infinity)<300||['S04','S05'].includes(activeCue?.key))return false;
 lastCueAt.set(key,now);
 stopCue();stopLegacyEffects();
 const sample=startSample(cueFiles[key],false,finished=>{
  if(activeCue?.sample!==finished)return;
  const queued=activeCue.followUp;
  stopCue();
  if(queued)playCue(queued);
 });
 activeCue={key,sample,followUp};return true;
}
function recordD05MissionAudio(previous,next,country,action,result,localEffects=true){
 if(state.settings.effects&&localEffects&&view==='scene'&&!gameAudioBlocked()){
  const cues=d05MissionCues(previous,next,country,action,result);
  const destination=cues.length===2?d05AwardDestination(country):null;
  if(destination){pendingD05Award={country,destination};}
  else if(cues.length)playCue(cues[0],cues[1]);
 }
 // A state transition may move a scene between indoor/legacy and outdoor ambience.
 if(state.settings.music&&d05AmbientKey(view,activeId,previous.checkpoints?.[activeId])!==d05AmbientKey(view,activeId,next.checkpoints?.[activeId]))startMusic();
}
function clearD05ChildPause(){childAudioPaused=false;}
function setD05ChildPaused(paused){
 if(typeof paused!=='boolean'||view!=='scene'||childAudioPaused===paused)return;
 childAudioPaused=paused;
 if(paused)stopGameAudio();else startMusic();
}
function cancelD05Award(){pendingD05Award=null;}
function pruneD05Award(destination){if(pendingD05Award&&destination!==pendingD05Award.destination)cancelD05Award();}
function flushD05Award(){
 const award=pendingD05Award;
 if(!award||view!==award.destination)return;
 if(!state.settings.effects||!state.completed.includes(award.country)||state.currentCountry!==award.country||!writable()){cancelD05Award();return;}
 if(gameAudioBlocked())return;
 cancelD05Award();playCue('S04','S05');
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
function chime(f=523){if(state.settings.effects&&!gameAudioBlocked()&&!['S04','S05'].includes(activeCue?.key))tone(f,.055,.45)}
function clearAmbienceFade(){clearInterval(ambienceFade);ambienceFade=null;ambienceTarget=undefined;}
function stopMusic(){
 clearAmbienceFade();
 clearInterval(musicTimer);musicTimer=null;
 legacyNote?.stop();legacyNote=null;
 const previous=ambience;
 ambience=null;ambienceKey=null;releaseSample(previous);
}
function stopLegacyEffects(){
 for(const effect of legacyEffects){try{effect.stop()}catch(_){}}
 legacyEffects.clear();
}
function stopEffects(){stopCue();stopLegacyEffects()}
function stopGameAudio(){stopMusic();stopEffects()}

// Ordinary ambience changes use a sequential envelope, never overlapping
// samples. All pre-existing hard-stop boundaries continue to use stopMusic.
function fadeAmbience(sample,to,done,target=undefined){
 clearAmbienceFade();
 ambienceTarget=target;
 const from=sample.audio.volume,started=performance.now();
 if(from===to){clearAmbienceFade();done?.();return}
 const step=()=>{
  if(ambience!==sample){clearAmbienceFade();return}
  if(gameAudioBlocked()||!state.settings.music){stopMusic();return}
  const t=Math.min(1,Math.max(0,(performance.now()-started)/240));
  sample.audio.volume=from+(to-from)*t;
  if(t===1){clearAmbienceFade();done?.()}
 };
 ambienceFade=setInterval(step,25);
}
function startMusic(preparedAudio){
 if(gameAudioBlocked()||!state.settings.music){stopMusic();return}
 const key=d05AmbientKey(view,activeId,state.checkpoints?.[activeId]);
 if(key===null){stopMusic();return}
 if(ambienceFade!==null&&ambienceTarget===key)return;
 if(ambienceKey===key&&(ambience||musicTimer)){
  if(ambience&&ambienceTarget!==undefined)fadeAmbience(ambience,1);
  return;
 }
 if(ambience){
  const previous=ambience;
  fadeAmbience(previous,0,()=>{
   if(ambience!==previous)return;
   stopMusic();startMusic();
  },key);
  return;
 }
 if(musicTimer)stopMusic();
 if(Object.hasOwn(ambientFiles,key)){
  if(ambienceUnavailable.has(key))return;
  ambienceKey=key;
  const sample=startSample(ambientFiles[key],true,(failed,reason)=>{
   if(ambience!==failed)return;
   clearAmbienceFade();ambience=null;ambienceKey=null;releaseSample(failed);
   if(reason==='mediaError'||reason==='NotSupportedError')ambienceUnavailable.add(key);
  },0,preparedAudio);
  ambience=sample;
  // Do not spend the fade-in while buffering. WebKit/iOS may ignore
  // element volume; preserve normal playback without promising an iOS fade.
  sample.audio.addEventListener('playing',()=>{
   if(ambience===sample&&ambienceTarget===undefined&&!gameAudioBlocked()&&state.settings.music)fadeAmbience(sample,1);
  },{signal:sample.events.signal,once:true});
  return true;
 }
 if(key!=='legacy')return;
 ambienceKey='legacy';
 const notes=[261.63,329.63,392,440,392,329.63,293.66,261.63];
 musicTimer=setInterval(()=>{
  if(!gameAudioBlocked()&&state.settings.music)tone(notes[musicIndex++%notes.length],.016,1.05,true);
 },1400);
}
function retryAmbience(event){
 if(event.isTrusted&&(view==='atlas'||view==='scene'))startMusic();
}
document.addEventListener('click',retryAmbience);
document.addEventListener('keydown',retryAmbience);
window.addEventListener('pagehide',()=>{cancelD05Award();stopGameAudio()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelD05Award();stopGameAudio()}});
new MutationObserver(()=>{
 if(document.documentElement.dataset.cqAccess!=='developer'){cancelD05Award();stopGameAudio()}
}).observe(document.documentElement,{attributes:true,attributeFilter:['data-cq-access']});
function prepareIntroAmbience(){
 // Safari can authorize an individual element during the start gesture.
 const audio=new Audio('intro-audio-prime.mp3');
 audio.play().catch(()=>{});
 return audio;
}
