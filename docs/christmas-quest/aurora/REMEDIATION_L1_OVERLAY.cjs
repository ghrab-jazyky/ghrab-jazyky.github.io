'use strict';
// L1: single sampled ambience, short sequential envelopes only. The previous
// exact D14 build is frozen. No gain changes to effects, no new media.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto'),a=require('node:assert/strict');
const root=fs.realpathSync(process.argv[2]),base='language-skills-hub/authoring/christmas-quest/runtime/';
const git=(...args)=>cp.execFileSync('git',args,{cwd:root,encoding:'utf8',maxBuffer:24*1024*1024}).trim();
const read=p=>fs.readFileSync(path.join(root,p),'utf8'),write=(p,s)=>fs.writeFileSync(path.join(root,p),s,'utf8');
const sha=p=>crypto.createHash('sha256').update(fs.readFileSync(path.join(root,p))).digest('hex');
const once=(s,x,y)=>{a.equal(s.split(x).length,2,'Unique L1 anchor '+x.slice(0,100));return s.replace(x,()=>y)};
a.equal(git('rev-parse','HEAD'),'1b4d1ee88dac207e213e4e31f7562525e0326f58');
a.equal(git('write-tree'),'35823dcbe32f2556ccc5e575aa7d170e0984c283');
a.equal(sha('language-skills-hub/konverzace/christmas-quest/index.html'),'7d3f32c68c6f4b76fad2a19efa71e7cc198b1f663e8d63f2af99c4aba7f94e0d');
const audio=base+'30-audio.js';
let s=read(audio);
s=once(s,'const ambienceUnavailable=new Set();','const ambienceUnavailable=new Set();\nconst AMBIENT_FADE_MS=180;\nlet ambientFade=null;');
s=once(s,'function releaseSample(sample){',String.raw`// Some mobile Safari versions ignore element.volume. Fall back to the original
// native volume and immediate transitions; never introduce a muted orphan.
function ambientVolume(audio,value){
 try{audio.volume=value;return Math.abs(audio.volume-value)<.015}catch(_){return false}
}
function clearAmbientFade(){
 if(!ambientFade)return;
 const old=ambientFade;ambientFade=null;clearInterval(old.timer);
}
function fadeAmbient(sample,target,done=()=>{}){
 clearAmbientFade();
 if(ambience!==sample)return;
 const audio=sample.audio,from=audio.volume;
 if(!sample.canFade||Math.abs(from-target)<.015){
  if(sample.canFade)ambientVolume(audio,target);
  done();return;
 }
 const fade={sample,target,timer:null,start:performance.now()};
 ambientFade=fade;
 fade.timer=setInterval(()=>{
  if(ambientFade!==fade)return;
  if(ambience!==sample){clearAmbientFade();return}
  if(gameAudioBlocked()||!state.settings.music||atlasJingle){stopMusic();return}
  const elapsed=Math.max(0,performance.now()-fade.start),fraction=Math.min(1,elapsed/AMBIENT_FADE_MS);
  if(!ambientVolume(audio,from+(target-from)*fraction)){
   sample.canFade=false;clearAmbientFade();
   if(target===1)ambientVolume(audio,1);
   done();return;
  }
  if(fraction===1){clearAmbientFade();done()}
 },20);
}
function releaseSample(sample){`);
s=once(s," audio.hidden=true;audio.preload='none';audio.loop=loop;\n audio.addEventListener('ended'",String.raw` audio.hidden=true;audio.preload='none';audio.loop=loop;
 if(loop){
  sample.canFade=ambientVolume(audio,0);
  if(!sample.canFade)ambientVolume(audio,1);
  audio.addEventListener('playing',()=>{
   if(ambience===sample&&ambientFade?.target!==0&&sample.canFade){
    if(gameAudioBlocked()||!state.settings.music||atlasJingle){stopMusic();return}
    fadeAmbient(sample,1);
   }
  },{signal:events.signal,once:true});
 }
 audio.addEventListener('ended'`);
s=once(s,'function stopMusic(){\n clearInterval(musicTimer);musicTimer=null;\n legacyNote?.stop();legacyNote=null;','function stopMusic(){\n clearAmbientFade();\n clearInterval(musicTimer);musicTimer=null;\n try{legacyNote?.stop()}catch(_){}legacyNote=null;');
s=once(s," if(ambienceKey===key&&(ambience||musicTimer))return;\n if(ambience||musicTimer)stopMusic();",String.raw` if(ambienceKey===key&&(ambience||musicTimer)){
  if(ambience&&ambientFade?.target===0)fadeAmbient(ambience,1);
  return;
 }
 // Only ordinary in-mission changes may let the outgoing ambience decay.
 // Every explicit stop (nav, mute, pause, lock, pagehide, films) is immediate.
 // Do not wait on a sample which has not actually started playing.
 if(view==='scene'&&key!==null&&ambience?.canFade&&!ambience.audio.paused&&ambience.audio.currentTime>0){
  if(ambientFade?.target===0)return;
  const previous=ambience;
  fadeAmbient(previous,0,()=>{
   if(ambience!==previous)return;
   stopMusic();startMusic(); // Re-read the latest real state, never a stale target.
  });
  return;
 }
 if(ambience||musicTimer)stopMusic();`);
s=once(s,"   ambience=null;ambienceKey=null;releaseSample(failed);\n   if(reason==='mediaError'||reason==='NotSupportedError')ambienceUnavailable.add(key);",String.raw`   const transitioning=ambientFade?.target===0;
   clearAmbientFade();ambience=null;ambienceKey=null;releaseSample(failed);
   if(reason==='mediaError'||reason==='NotSupportedError')ambienceUnavailable.add(key);
   if(transitioning&&d05AmbientKey(view,activeId,state.checkpoints?.[activeId])!==key)startMusic();`);
s=once(s,"document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelD05Award()});","document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelD05Award();stopGameAudio()}});");
write(audio,s);
// Add deterministic time-driven tests without removing historical assertions.
const ut='language-skills-hub/tests/christmas-quest-d05-audio.test.cjs';
let t=read(ut);
t=once(t,'function harness(){\n const created=[],requests=[],dialogs=new Map(),nodes=[],intervals=new Set();','function harness({ignoreVolume=false}={}){\n const created=[],requests=[],dialogs=new Map(),nodes=[],intervals=new Set(),handlers=new Map();');
t=once(t,'this.volume=1;this.currentTime=0;created.push(this);','this.volume=1;if(ignoreVolume)Object.defineProperty(this,"volume",{get:()=>1,set:()=>{}});this.currentTime=0;created.push(this);');
t=once(t,'setInterval:()=>{const id=++timeId;intervals.add(id);return id},clearInterval:id=>intervals.delete(id)','setInterval:fn=>{const id=++timeId;intervals.add(id);handlers.set(id,fn);return id},clearInterval:id=>{intervals.delete(id);handlers.delete(id)}');
t=once(t,'tick:(delta=400)=>now+=delta,lock:','tick:(delta=400)=>now+=delta,advance:(delta=90)=>{now+=delta;for(const [id,fn] of [...handlers])if(handlers.has(id))fn()},lock:');
t+=String.raw`
test('L1 fade in starts from zero, reaches original ambient gain; effects remain at original gain',()=>{
 const h=harness();h.run('startMusic()');assert.equal(h.nodes[0].volume,0);
 h.emit('A1','playing');h.advance(90);assert.equal(h.nodes[0].volume,.5);
 h.run("playCue('S07')");assert.equal(h.nodes.find(x=>x.src.includes('S07')).volume,1);
 h.advance(90);assert.equal(h.nodes.find(x=>x.loop).volume,1);assert.equal(h.intervals.size,0);
 h.run('stopGameAudio()');assert.equal(h.nodes.length,0);
});
test('L1 outgoing loop fades then latest requested ambience starts; never two loops or stale target',()=>{
 const h=harness();h.run('startMusic()');h.emit('A1','playing');h.advance(180);
 const old=h.nodes[0];old.currentTime=1;
 h.choose('MX','search');h.run('startMusic()');h.advance(90);assert.equal(old.volume,.5);
 h.choose('MX','swing');h.run('startMusic()');assert.deepEqual(h.list(),['audio/A1_zimni_prostredi.mp3']);
 h.advance(90);assert.equal(old.paused,true);assert.deepEqual(h.list(),['audio/A2_teple_prostredi.mp3']);
 assert.equal(h.nodes[0].volume,0);h.emit('A2','playing');h.advance(180);assert.equal(h.nodes[0].volume,1);
 assert.equal(h.intervals.size,0);h.run('stopGameAudio()');assert.equal(h.nodes.length,0);
});
test('L1 reversal restores same ambience without extra requests',()=>{
 const h=harness();h.run('startMusic()');h.emit('A1','playing');h.advance(180);h.nodes[0].currentTime=1;
 h.choose('MX','search');h.run('startMusic()');h.advance(90);assert.equal(h.nodes[0].volume,.5);
 h.choose('IS','frost');h.run('startMusic()');h.advance(180);
 assert.equal(h.requests.length,1);assert.equal(h.nodes[0].volume,1);assert.equal(h.intervals.size,0);
});
test('L1 cancellation during fade never leaves sample, timer or deferred playback',()=>{
 for(const phase of ['in','out'])for(const why of ['pause','mute','hidden','lock','leave','pagehide','cinema']){
  const h=harness();h.run('startMusic()');h.emit('A1','playing');
  if(phase==='out'){h.advance(180);h.nodes[0].currentTime=1;h.choose('MX','search');h.run('startMusic()')}
  h.advance(30);const count=h.requests.length;
  if(why==='pause')h.run('setD05ChildPaused(true)');
  if(why==='mute')h.run('state.settings.music=false;stopMusic()');
  if(why==='hidden'){h.doc.hidden=true;h.doc.dispatchEvent(new Event('visibilitychange'))}
  if(why==='lock')h.lock();
  if(why==='leave')h.run("view='atlas';stopGameAudio()");
  if(why==='pagehide')h.win.dispatchEvent(new Event('pagehide'));
  if(why==='cinema')h.run("cinemaFinish=true;stopGameAudio()");
  assert.equal(h.nodes.length,0,phase+' '+why);assert.equal(h.intervals.size,0,phase+' '+why);
  h.advance(500);assert.equal(h.requests.length,count,phase+' '+why);
 }
});
test('L1 no unsupported volume dependency; Safari-like fallback is immediate original gain',()=>{
 const h=harness({ignoreVolume:true});h.run('startMusic()');h.emit('A1','playing');
 assert.equal(h.nodes[0].volume,1);assert.equal(h.intervals.size,0);h.nodes[0].currentTime=1;
 h.choose('MX','swing');h.run('startMusic()');assert.deepEqual(h.list(),['audio/A2_teple_prostredi.mp3']);
 assert.equal(h.nodes[0].volume,1);assert.equal(h.intervals.size,0);
 h.run('stopGameAudio()');assert.equal(h.nodes.length,0);
});
test('L1 outgoing media error cancels fade, releases old sample, and selects current state once',()=>{
 const h=harness();h.run('startMusic()');h.emit('A1','playing');h.advance(180);h.nodes[0].currentTime=1;
 h.choose('MX','swing');h.run('startMusic()');h.emit('A1','error');
 assert.deepEqual(h.list(),['audio/A2_teple_prostredi.mp3']);assert.equal(h.intervals.size,0);
 h.advance(500);assert.equal(h.requests.length,2);
});
`;
write(ut,t);
// Actual browser evidence of gain ramp and explicit pause/leave in existing
// gated Island suite, with original effects disabled for the ambient test.
const bt='language-skills-hub/tests/christmas-quest-island-r2.browser.test.cjs';
let b=read(bt);
b=once(b,'async function seed(page,effects){','async function seed(page,effects,music=false){');
b=once(b,'await page.evaluate(({key,effects})=>{','await page.evaluate(({key,effects,music})=>{');
b=once(b,'save.settings.music=false;save.settings.effects=effects;','save.settings.music=music;save.settings.effects=effects;');
b=once(b,'},{key:progress,effects});','},{key:progress,effects,music});');
b=once(b,'window.d14Played=[];window.d14Oscillators=0;','window.d14Played=[];window.d14Oscillators=0;window.l1Gains=[];\n    document.addEventListener("volumechange",event=>{const a=event.target;if(a instanceof HTMLAudioElement&&a.loop)window.l1Gains.push(a.volume)},true);');
const end=' });\n}\n';a.ok(b.endsWith(end));
b=b.slice(0,-end.length)+String.raw`
  await scenario('L1 actual ambience gain ramp and immediate pause/leave',{viewport:{width:1440,height:900},reducedMotion:'reduce'},async({page,requests,unlock})=>{
   await observe(page);await unlock();await seed(page,false,true);
   const loop=page.locator('audio[src$="A1_zimni_prostredi.mp3"]');
   await heard(page,files.auroraA1,1);
   await page.waitForFunction(()=>{const a=document.querySelector('audio[loop]');return !!a&&!a.paused&&a.volume>=.999});
   const gains=await page.evaluate(()=>window.l1Gains.slice());
   assert.ok(gains.some(x=>x>.01&&x<.99),'real ambient volume ramps, not a jump');
   assert.equal(await page.locator('audio[loop]').count(),1);
   await page.locator('#pause').click();await page.locator('#resumePlay').waitFor();
   await loop.waitFor({state:'detached'});
   await page.waitForTimeout(250);assert.equal(await page.locator('audio[loop]').count(),0);
   await page.locator('#resumePlay').click();await heard(page,files.auroraA1,2);
   await page.locator('nav [data-go="passport"]').click();await page.locator('#passport').waitFor();
   await loop.waitFor({state:'detached'});await page.waitForTimeout(250);
   assert.equal(await page.locator('audio[loop]').count(),0);
   assert.ok(requests.every(url=>!url.endsWith(files.auroraA3)));
   console.log('L1_PASS actual gain steps '+JSON.stringify(gains.slice(0,20))+'; immediate pause and leave; no overlapping ambience');
  });
 });
}
`;
write(bt,b);
const registry='docs/christmas-quest/aurora/ASSET_REGISTRY.md';
write(registry,once(read(registry),'L1 ordinary ambience fades remain separate pending remediation.','L1 candidate: 180 ms sequential ambient-only envelope, no effect gain or asset changes. Unsupported volume fallback is immediate original gain. Physical Safari and listening acceptance still required.'));
console.log('L1_SOURCE PASS 180 ms bounded sequential ambient-only fades, immediate hard stop and fallback.');
