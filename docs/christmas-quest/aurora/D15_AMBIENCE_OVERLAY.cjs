'use strict';
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto'),a=require('node:assert/strict');
const root=fs.realpathSync(process.argv[2]),git=(...args)=>cp.execFileSync('git',args,{cwd:root,encoding:'utf8'}).trim();
a.equal(git('write-tree'),'35823dcbe32f2556ccc5e575aa7d170e0984c283');
const game='language-skills-hub/konverzace/christmas-quest/index.html';
a.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(root,game))).digest('hex'),'7d3f32c68c6f4b76fad2a19efa71e7cc198b1f663e8d63f2af99c4aba7f94e0d');
const file='language-skills-hub/authoring/christmas-quest/runtime/30-audio.js';
let s=fs.readFileSync(path.join(root,file),'utf8');
const once=(x,y)=>{a.equal(s.split(x).length,2,'Unique ambience anchor '+x.slice(0,90));s=s.replace(x,()=>y)};
once('let ambience=null,activeCue=null,ambienceKey=null,pendingD05Award=null,childAudioPaused=false;','let ambience=null,activeCue=null,ambienceKey=null,pendingD05Award=null,childAudioPaused=false;\nlet ambienceFade=null,ambienceTarget=undefined;');
once('function startSample(src,loop,onStop){','function startSample(src,loop,onStop,initialVolume=1){');
once(" audio.hidden=true;audio.preload='none';audio.loop=loop;"," audio.hidden=true;audio.preload='none';audio.loop=loop;audio.volume=initialVolume;");
once('function stopMusic(){','function clearAmbienceFade(){clearInterval(ambienceFade);ambienceFade=null;ambienceTarget=undefined;}\nfunction stopMusic(){\n clearAmbienceFade();');
const start=s.indexOf('function startMusic(){'),end=s.indexOf('function retryAmbience(event){',start);
a.ok(start>0&&end>start);
s=s.slice(0,start)+String.raw`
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
function startMusic(){
 if(gameAudioBlocked()||!state.settings.music){stopMusic();return}
 if(atlasJingle)return;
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
  },0);
  ambience=sample;
  // Do not spend the fade-in while buffering. WebKit/iOS may ignore
  // element volume; preserve normal playback without promising an iOS fade.
  sample.audio.addEventListener('playing',()=>{
   if(ambience===sample&&ambienceTarget===undefined&&!gameAudioBlocked()&&state.settings.music)fadeAmbience(sample,1);
  },{signal:sample.events.signal,once:true});
  return;
 }
 if(key!=='legacy')return;
 ambienceKey='legacy';
 const notes=[261.63,329.63,392,440,392,329.63,293.66,261.63];
 musicTimer=setInterval(()=>{
  if(!gameAudioBlocked()&&state.settings.music)tone(notes[musicIndex++%notes.length],.016,1.05,true);
 },1400);
}
`+s.slice(end);
once("document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelD05Award()});","document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelD05Award();stopGameAudio()}});");
fs.writeFileSync(path.join(root,file),s);
// Deterministic fake timer harness: execute scheduled intervals only on time advance.
const test='language-skills-hub/tests/christmas-quest-d05-audio.test.cjs';
s=fs.readFileSync(path.join(root,test),'utf8');
once('intervals=new Set();','intervals=new Map();');
once('setInterval:()=>{const id=++timeId;intervals.add(id);return id}','setInterval:fn=>{const id=++timeId;intervals.set(id,fn);return id}');
once('tick:(delta=400)=>now+=delta','tick:(delta=400)=>{now+=delta;for(const [id,fn] of [...intervals])if(intervals.has(id))fn()}');
once("h.choose('MX','search');h.run('startMusic()');assert.equal(h.nodes.length,0);","h.choose('MX','search');h.run('startMusic()');h.tick();assert.equal(h.nodes.length,0);");
s+=String.raw`
test('D15 ambient gain starts on playing, then sequential transition never overlaps samples',()=>{
 const h=harness();h.run('startMusic()');assert.equal(h.nodes.length,1);assert.equal(h.nodes[0].volume,0);
 h.tick(400);assert.equal(h.nodes[0].volume,0);assert.equal(h.intervals.size,0);
 h.emit('A1','playing');h.tick(120);assert.equal(h.nodes[0].volume,.5);
 h.tick(120);assert.equal(h.nodes[0].volume,1);
 h.choose('MX','prepare');h.run('startMusic();startMusic()');
 h.tick(120);assert.equal(h.nodes.length,1);assert.equal(h.nodes[0].volume,.5);
 h.tick(120);assert.deepEqual(h.list(),['audio/A2_teple_prostredi.mp3']);assert.equal(h.nodes[0].volume,0);
 h.emit('A2','playing');h.tick(240);assert.equal(h.nodes[0].volume,1);assert.equal(h.intervals.size,0);
});
test('D15 hard stops cancel pending envelopes, no delayed restart',()=>{
 for(const mode of ['mute','pause','hide','lock','leave','pagehide']){
  const h=harness();h.run('startMusic()');h.emit('A1','playing');h.tick(240);
  h.choose('MX','prepare');h.run('startMusic()');h.tick(80);
  if(mode==='mute')h.run('state.settings.music=false;stopMusic()');
  if(mode==='pause'){h.pause(true);h.run('stopGameAudio()')}
  if(mode==='hide'){h.doc.hidden=true;h.doc.dispatchEvent(new Event('visibilitychange'))}
  if(mode==='lock')h.lock();
  if(mode==='leave')h.run('stopGameAudio();view="settings"');
  if(mode==='pagehide')h.win.dispatchEvent(new Event('pagehide'));
  const n=h.requests.length;assert.equal(h.nodes.length,0,mode);assert.equal(h.intervals.size,0,mode);
  h.tick(1000);assert.equal(h.requests.length,n,mode);
 }
});
test('D15 repeated target and reversal do not restart samples or leak timers',()=>{
 const h=harness();h.run('startMusic()');h.emit('A1','playing');h.tick(240);
 h.choose('MX','prepare');h.run('startMusic()');h.tick(120);
 h.choose('IS','frost');h.run('startMusic()');h.tick(240);
 assert.equal(h.nodes[0].volume,1);assert.equal(h.requests.length,1);assert.equal(h.intervals.size,0);
});
test('D15 failure while fading and navigation to no music release timer and do not restart',()=>{
 const h=harness();h.run('startMusic()');h.emit('A1','playing');h.tick(120);
 h.emit('A1','error');assert.equal(h.nodes.length,0);assert.equal(h.intervals.size,0);
 h.tick(1000);assert.equal(h.requests.length,1);
 h.choose('MX','prepare');h.run('startMusic()');h.emit('A2','playing');h.tick(120);
 h.run("view='passport';startMusic()");assert.equal(h.nodes.length,0);assert.equal(h.intervals.size,0);
 h.tick(1000);assert.equal(h.requests.length,2);
});
`;
fs.writeFileSync(path.join(root,test),s);
console.log('D15_SOURCE PASS sequential ambience envelope and hard-stop tests, unchanged audio assets');
