
(()=>{'use strict';
const root=document.getElementById('cq-intro'),$=id=>document.getElementById(id),film=$('film'),motion=matchMedia('(prefers-reduced-motion: reduce)');
if(window.parent===window)return;
root.hidden=false;
const replay=new URLSearchParams(location.search).has('replay');
if(replay)$('gate-copy').textContent='Choose whether to hear this replay of the intro.';
let state='preflight',sound=false,soundChosen=false,played=false,run=0,raf=0,watchdog=0,lastPct=-1;
function tell(type,smooth=false){
 window.parent.postMessage({cqIntro:'1.2',type,smooth,withSound:type==='complete'&&sound&&played,
  gameSound:type==='complete'&&!replay&&soundChosen?sound:null},'*');
}
function loadClip(){
 if(film.hasAttribute('src'))return;
 const supportsWebm=film.canPlayType('video/webm; codecs="vp9, opus"');
 film.src=(supportsWebm?film.dataset.srcWebm:film.dataset.srcMp4)+'?mix=fade1';
}
function stopTimers(){cancelAnimationFrame(raf);clearTimeout(watchdog);raf=watchdog=0}
function setProgress(p){p=Math.max(0,Math.min(100,p));$('fill').style.transform=`scaleX(${p/100})`;let n=Math.round(p);if(n!==lastPct){$('progress').setAttribute('aria-valuenow',String(n));lastPct=n}}
function reveal(t){root.dataset.reveal=String(t>=7.25);root.dataset.tagline=String(t>=8.6);$('title-panel').setAttribute('aria-hidden',String(t<7.25))}
function stateUI(next){
 state=next;root.dataset.state=next;
 const preflight=next==='preflight',paused=next==='paused',playing=next==='playing',leaving=next==='handoff';
 $('preflight').hidden=!preflight;$('cinematic-screen').hidden=preflight;$('cinematic-controls').hidden=preflight;
 $('play-label').textContent=paused?'Resume':playing?'Pause':'Play';
 $('play').setAttribute('aria-label',`${$('play-label').textContent} intro`);
 $('play-icon').innerHTML=playing?'<path d="M9 5V19M15 5V19Z"/>':'<path d="M7 5L19 12L7 19Z"/>';
 $('cinematic-controls').inert=leaving;
}
function updateSound(){film.muted=!sound;$('sound').setAttribute('aria-pressed',String(sound));$('sound').setAttribute('aria-label',sound?'Turn sound off':'Turn sound on');$('sound-label').textContent=sound?'Sound on':'Sound off'}
function finish(reason){
 if(state==='handoff')return;
 run++;stopTimers();film.pause();setProgress(100);
 if(reason==='ended')root.style.setProperty('--intro-scene-opacity','0');
 stateUI('handoff');tell('complete',reason==='ended');
}
function tick(id){
 if(id!==run||state!=='playing')return;
 const t=film.currentTime||0,duration=Number.isFinite(film.duration)?film.duration:10.041667;
 reveal(t);setProgress(t/duration*100);
 root.style.setProperty('--intro-scene-opacity',String(Math.min(1,Math.max(0,(duration-t)/.8))));
 raf=requestAnimationFrame(()=>tick(id));
}
function armWatchdog(id){clearTimeout(watchdog);let t=film.currentTime;watchdog=setTimeout(()=>{if(id===run&&(state==='playing'||state==='loading')){if(film.currentTime<=t+.03)finish('error');else armWatchdog(id)}},4500)}
async function start(reset=true){const id=++run;stopTimers();$('notice').textContent='';if(reset){try{film.currentTime=0}catch{}setProgress(0);reveal(0)}updateSound();stateUI('loading');loadClip();armWatchdog(id);try{await film.play();if(id!==run)return;played=true;stateUI('playing');tick(id);armWatchdog(id)}catch(e){if(id===run)finish(film.error?'error':'blocked')}}
function pause(){if(state!=='playing')return;run++;stopTimers();film.pause();stateUI('paused');$('notice').textContent='Intro paused.'}
function launch(withSound){if(state!=='preflight')return;soundChosen=true;sound=withSound;start(true);$('play').focus({preventScroll:true})}
$('start-sound').addEventListener('click',()=>launch(true));
$('start-muted').addEventListener('click',()=>launch(false));
$('gate-skip').addEventListener('click',()=>{if(state==='preflight')finish('skipped')});
$('sound').addEventListener('click',()=>{sound=!sound;updateSound()});
$('play').addEventListener('click',()=>{if(state==='playing')pause();else if(state!=='handoff')start(state!=='paused')});
$('skip').addEventListener('click',()=>finish('skipped'));
film.addEventListener('ended',()=>{if(state==='playing'||state==='loading')finish('ended')});film.addEventListener('error',()=>finish('error'));
root.addEventListener('keydown',e=>{if(e.key==='Escape'&&(state==='playing'||state==='paused'||state==='loading'||state==='preflight')){e.preventDefault();finish('skipped')}});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='playing')pause()});
motion.addEventListener?.('change',e=>{if(e.matches&&(state==='playing'||state==='loading'||state==='preflight'))finish('reduced-motion')});
updateSound();
tell('ready');
if(motion.matches)finish('reduced-motion');else{stateUI('preflight');$('start-sound').focus({preventScroll:true})}
})();
