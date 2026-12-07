
(()=>{'use strict';
const root=document.getElementById('cq-intro'),$=id=>document.getElementById(id),film=$('film'),motion=matchMedia('(prefers-reduced-motion: reduce)');
if(window.parent===window)return;
root.hidden=false;
const params=new URLSearchParams(location.search),requestedLanguage=params.get('lang');
const labels={
 en:{
  intro:'Christmas Quest cinematic introduction',scene:'Cinematic sequence',edition:'A festive world adventure',
  prologue:'Cinematic prologue',heading:'Before the journey begins',
  choice:'Choose whether to hear the intro and the game. You can change music and sound effects in Settings.',
  replayChoice:'Choose whether to hear this replay of the intro.',
  withSound:'Continue with sound',withoutSound:'Continue without sound',skip:'Skip intro',
  duration:"10-second intro · Starts when you're ready",journey:'The journey begins',
  tagline:'One world. Many traditions. Your adventure begins.',progress:'Intro progress',status:'A cinematic prologue',
  play:'Play',pause:'Pause',resume:'Resume',playIntro:'Play intro',pauseIntro:'Pause intro',resumeIntro:'Resume intro',
  mute:'Turn sound off',unmute:'Turn sound on',soundOn:'Sound on',soundOff:'Sound off',paused:'Intro paused.'
 },
 es:{
  intro:'Introducción cinematográfica de Christmas Quest',scene:'Secuencia cinematográfica',edition:'Una aventura festiva por el mundo',
  prologue:'Prólogo cinematográfico',heading:'Antes de empezar el viaje',
  choice:'Elige si quieres escuchar la introducción y el juego. Puedes cambiar la música y los efectos de sonido en Ajustes.',
  replayChoice:'Elige si quieres volver a ver la introducción con sonido.',
  withSound:'Continuar con sonido',withoutSound:'Continuar sin sonido',skip:'Saltar introducción',
  duration:'Introducción de 10 segundos · Empieza cuando quieras',journey:'El viaje comienza',
  tagline:'Un mundo. Muchas tradiciones. Tu aventura comienza.',progress:'Progreso de la introducción',status:'Prólogo cinematográfico',
  play:'Reproducir',pause:'Pausar',resume:'Reanudar',playIntro:'Reproducir introducción',pauseIntro:'Pausar introducción',resumeIntro:'Reanudar introducción',
  mute:'Desactivar sonido',unmute:'Activar sonido',soundOn:'Sonido activado',soundOff:'Sonido desactivado',paused:'Introducción en pausa.'
 },
 de:{
  intro:'Filmisches Intro zu Christmas Quest',scene:'Filmsequenz',edition:'Ein festliches Abenteuer rund um die Welt',
  prologue:'Filmischer Prolog',heading:'Bevor die Reise beginnt',
  choice:'Wähle, ob du das Intro und das Spiel mit Ton hören möchtest. Musik und Soundeffekte kannst du in den Einstellungen ändern.',
  replayChoice:'Wähle, ob du das Intro noch einmal mit Ton ansehen möchtest.',
  withSound:'Mit Ton weiter',withoutSound:'Ohne Ton weiter',skip:'Intro überspringen',
  duration:'10 Sekunden Intro · Starte, wenn du bereit bist',journey:'Die Reise beginnt',
  tagline:'Eine Welt. Viele Traditionen. Dein Abenteuer beginnt.',progress:'Fortschritt des Intros',status:'Filmischer Prolog',
  play:'Abspielen',pause:'Pause',resume:'Fortsetzen',playIntro:'Intro abspielen',pauseIntro:'Intro pausieren',resumeIntro:'Intro fortsetzen',
  mute:'Ton ausschalten',unmute:'Ton einschalten',soundOn:'Ton an',soundOff:'Ton aus',paused:'Intro pausiert.'
 },
 fr:{
  intro:'Introduction cinématographique de Christmas Quest',scene:'Séquence cinématographique',edition:'Une aventure festive autour du monde',
  prologue:'Prologue cinématographique',heading:'Avant le départ',
  choice:'Choisis si tu veux écouter l’introduction et le jeu. Tu peux modifier la musique et les effets sonores dans les paramètres.',
  replayChoice:'Choisis si tu veux revoir l’introduction avec le son.',
  withSound:'Continuer avec le son',withoutSound:'Continuer sans le son',skip:'Passer l’introduction',
  duration:'Introduction de 10 secondes · Commence quand tu veux',journey:'Le voyage commence',
  tagline:'Un monde. De nombreuses traditions. Ton aventure commence.',progress:'Progression de l’introduction',status:'Prologue cinématographique',
  play:'Lire',pause:'Pause',resume:'Reprendre',playIntro:'Lire l’introduction',pauseIntro:'Mettre l’introduction en pause',resumeIntro:'Reprendre l’introduction',
  mute:'Couper le son',unmute:'Activer le son',soundOn:'Son activé',soundOff:'Son coupé',paused:'Introduction en pause.'
 }
};
const locale=Object.hasOwn(labels,requestedLanguage)?requestedLanguage:'en';
const copy=labels[locale],replay=params.has('replay');
document.documentElement.lang=locale;
if(locale!=='en'){
 const set=(selector,text)=>{root.querySelector(selector).textContent=text};
 const rename=(id,label)=>{
  const button=$(id);
  for(const node of [...button.childNodes])if(node.nodeType===Node.TEXT_NODE)node.remove();
  button.append(document.createTextNode(label));
 };
 root.setAttribute('aria-label',copy.intro);
 root.querySelector('.scene').setAttribute('aria-label',copy.scene);
 set('.edition',copy.edition);
 set('.preflight-copy > .eyebrow','Christmas Quest · '+copy.prologue);
 set('#gate-title',copy.heading);
 set('#gate-copy',copy.choice);
 rename('start-sound',copy.withSound);
 rename('start-muted',copy.withoutSound);
 rename('gate-skip',copy.skip);
 set('.gate-meta > span',copy.duration);
 set('.title-kicker',copy.journey);
 set('.tagline',copy.tagline);
 $('progress').setAttribute('aria-label',copy.progress);
 set('#status',copy.status);
 rename('skip',copy.skip);
}
if(replay)$('gate-copy').textContent=copy.replayChoice;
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
 $('play-label').textContent=paused?copy.resume:playing?copy.pause:copy.play;
 $('play').setAttribute('aria-label',paused?copy.resumeIntro:playing?copy.pauseIntro:copy.playIntro);
 $('play-icon').innerHTML=playing?'<path d="M9 5V19M15 5V19Z"/>':'<path d="M7 5L19 12L7 19Z"/>';
 $('cinematic-controls').inert=leaving;
}
function updateSound(){film.muted=!sound;$('sound').setAttribute('aria-pressed',String(sound));$('sound').setAttribute('aria-label',sound?copy.mute:copy.unmute);$('sound-label').textContent=sound?copy.soundOn:copy.soundOff}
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
function pause(){if(state!=='playing')return;run++;stopTimers();film.pause();stateUI('paused');$('notice').textContent=copy.paused}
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
