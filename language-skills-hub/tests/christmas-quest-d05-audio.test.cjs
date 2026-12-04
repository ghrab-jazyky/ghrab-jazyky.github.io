'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const src=path.resolve(__dirname,'../authoring/christmas-quest/runtime');
const source=['30-audio-events.js','30-audio.js'].map(x=>fs.readFileSync(path.join(src,x),'utf8')).join('\n');
function harness(){
 const created=[],requests=[],dialogs=new Map(),nodes=[],intervals=new Map();let now=1000,blocked=false,observer;
 class FakeAudio extends EventTarget{
  constructor(){super();this.paused=true;this.loop=false;this.volume=1;this.currentTime=0;created.push(this);}
  play(){this.paused=false;requests.push(this.src);return Promise.resolve()}
  pause(){this.paused=true}
  removeAttribute(k){delete this[k]}
  load(){} remove(){const i=nodes.indexOf(this);if(i>=0)nodes.splice(i,1)}
 }
 const doc=new EventTarget();doc.hidden=false;doc.documentElement={dataset:{cqAccess:'developer'}};doc.body={append(a){nodes.push(a)}};doc.createElement=()=>new FakeAudio();
 const win=new EventTarget();let timeId=0;
 const ctx=vm.createContext({document:doc,window:win,AbortController,Audio:FakeAudio,MutationObserver:class{constructor(cb){observer=cb}observe(){}disconnect(){}},performance:{now:()=>now},$:(id)=>{if(!dialogs.has(id))dialogs.set(id,{open:false});return dialogs.get(id)},isPaused:()=>blocked,writable:()=>true,setTimeout:()=>++timeId,clearTimeout(){},setInterval:fn=>{const id=++timeId;intervals.set(id,fn);return id},clearInterval:id=>intervals.delete(id),console});
 const run=code=>vm.runInContext(code,ctx);
 run(`let state={settings:{effects:true,music:true},currentCountry:'IS',completed:[],eggs:[],checkpoints:{IS:{payload:{claim:false}}}},view='scene',activeId='IS',cinemaFinish=null;\n${source}`);
 return {run,requests,nodes,intervals,created,doc,win,dialogs,pause:v=>blocked=v,tick:(delta=400)=>{now+=delta;for(const [id,fn] of [...intervals])if(intervals.has(id))fn()},lock:()=>{doc.documentElement.dataset.cqAccess='locked';observer()},emit:(key,evt='ended')=>{let a=nodes.find(x=>x.src?.includes(key));assert.ok(a,key);a.dispatchEvent(new Event(evt))},list:()=>nodes.map(a=>a.src),choose:(country,stage,payload={})=>run(`activeId=state.currentCountry=${JSON.stringify(country)};view='scene';state.checkpoints[activeId]=${JSON.stringify({stage,payload})}`)};
}
const transition=(h,c,action,result,oldCP,newCP,oldCompleted=[],newCompleted=[],oldEggs=[],newEggs=[])=>{
 const old={checkpoints:{[c]:oldCP},completed:oldCompleted,eggs:oldEggs},next={checkpoints:{[c]:newCP},completed:newCompleted,eggs:newEggs};
 return JSON.parse(h.run(`JSON.stringify(d05MissionCues(${JSON.stringify(old)},${JSON.stringify(next)},${JSON.stringify(c)},${JSON.stringify({type:action})},${JSON.stringify(result)}))`));
};
test('new reward across all eight missions produces one ordered artifact/stamp sequence',()=>{let h=harness();for(const c of ['IS','MX','ES','PH','CO','JP','AU','ET'])assert.deepEqual(transition(h,c,'claim','claimed',{}, {},[],[c]),['S04','S05']);});
test('reopened passport / already awarded mission does not grant another stamp',()=>{let h=harness();for(const c of ['MX','ES','PH','CO','JP','AU','ET'])assert.deepEqual(transition(h,c,'claim','claimed',{}, {},[c],[c]),[]);});
test('D04 island replay preserves artifact sound but never repeats the stamp',()=>{let h=harness();assert.deepEqual(transition(h,'IS','claim','claimed',{payload:{claim:false}},{payload:{claim:true}},['IS'],['IS']),['S04']);assert.deepEqual(transition(h,'IS','claim','claimed',{payload:{claim:true}},{payload:{claim:true}},['IS'],['IS']),[]);});
test('new secrets only, including MX paper and IS bell',()=>{let h=harness();for(const [c,a,r] of [['IS','bell','egg'],['MX','paper','paper'],['ES','fountain','egg'],['PH','neighbor','egg']]){assert.deepEqual(transition(h,c,a,r,{}, {},[],[],[],[c+'-secret']),['S06']);assert.deepEqual(transition(h,c,a,r,{}, {},[],[],[c+'-secret'],[c+'-secret']),[]);}});
test('letter opening requires the exact ES action and committed transition',()=>{let h=harness();let before={payload:{letterOpen:false}},after={payload:{letterOpen:true}};assert.deepEqual(transition(h,'ES','openLetter','opened',before,after),['S07']);assert.deepEqual(transition(h,'ES','openLetter','opened',after,after),[]);assert.deepEqual(transition(h,'ES','begin','begun',before,after),[]);assert.deepEqual(transition(h,'ES','openLetter','stale',before,after),[]);});
test('MX completed stages only; no cue for ordinary hits, steps, wrong action',()=>{let h=harness();for(const [a,r] of [['find','searchDone'],['prepare','ready'],['strike','broken'],['tapStrike','broken']])assert.deepEqual(transition(h,'MX',a,r,{},{}),['S02']);for(const [a,r] of [['find','found'],['prepare','prepared'],['strike','hit'],['prepare','wrong'],['tick','timeUp']])assert.deepEqual(transition(h,'MX',a,r,{},{}),[]);});
test('ES and PH semantic milestones; no cue per ordinary decorative click',()=>{let h=harness();for(const [c,a,r] of [['ES','deliver','delivered'],['ES','celebrate','celebrated'],['PH','frame','frameDone'],['PH','light','lit'],['PH','hang','hung']])assert.deepEqual(transition(h,c,a,r,{},{}),['S02']);for(const [c,a,r] of [['ES','deliver','wrong'],['PH','pattern','patternSet'],['PH','festivalLight','festivalLight'],['PH','festivalLight','festivalDone']])assert.deepEqual(transition(h,c,a,r,{},{}),[]);});
test('CO requires the actual third validated lantern, same round',()=>{let h=harness();assert.deepEqual(transition(h,'CO','light','ok',{round:0,lit:2},{round:0,lit:3}),['S02']);assert.deepEqual(transition(h,'CO','light','ok',{round:0,lit:1},{round:0,lit:2}),[]);assert.deepEqual(transition(h,'CO','next','ok',{round:0,lit:3},{round:1,lit:0}),[]);});
test('JP AU ET require a committed round record, not start or stale response',()=>{let h=harness();for(const c of ['JP','AU','ET']){assert.deepEqual(transition(h,c,'finishRound','ok',{rounds:[]},{rounds:[{}]}),['S02']);assert.deepEqual(transition(h,c,'finishRound','ok',{rounds:[{}]},{rounds:[{}]}),[]);assert.deepEqual(transition(h,c,'start','ok',{rounds:[]},{rounds:[]}),[]);assert.deepEqual(transition(h,c,'finishRound','stale',{rounds:[]},{rounds:[{}]}),[]);}});
test('IS milestone still relies on the D04 cues, not duplicate S02',()=>{let h=harness();for(const [a,r] of [['align','sled'],['track','trailDone'],['box','found']])assert.deepEqual(transition(h,'IS',a,r,{},{}),[]);});
test('blocked/stale actions cannot yield a newly awarded cue',()=>{let h=harness();for(const r of ['stale','chapterUnavailable','locked'])assert.deepEqual(transition(h,'IS','claim',r,{}, {},[],['IS']),[]);});
test('A1 retained; A2 only in confirmed outdoor contexts; A3 inactive until scene verified',()=>{let h=harness();for(const [v,c,cp,key] of [['atlas','MX',{},'A1'],['scene','IS',{},'A1'],['scene','MX',{stage:'search'},'legacy'],['scene','MX',{stage:'prepare'},'A2'],['scene','PH',{stage:'festival',payload:{hung:false}},'legacy'],['scene','PH',{stage:'festival',payload:{hung:true}},'A2'],['scene','CO',{},'A2'],['scene','AU',{},'A2'],['scene','JP',{},'legacy'],['scene','ET',{},'legacy'],['passport','AU',{},null]])assert.equal(h.run(`d05AmbientKey(${JSON.stringify(v)},${JSON.stringify(c)},${JSON.stringify(cp)})`),key);});
test('reward priority, no concurrent effect, ordered stamp after artifact ended',()=>{let h=harness();h.run("playCue('S02');playCue('S04','S05');playCue('S06');");assert.deepEqual(h.list(),['audio/S04_artefakt.mp3']);h.emit('S04');assert.deepEqual(h.list(),['audio/S05_razitko.mp3']);h.tick();h.run("playCue('S07')");assert.deepEqual(h.list(),['audio/S05_razitko.mp3']);h.emit('S05');assert.deepEqual(h.list(),[]);});
test('same short cue is throttled; explicit mute releases queued reward',()=>{let h=harness();h.run("playCue('S02');playCue('S02')");assert.equal(h.requests.length,1);h.tick();h.run("playCue('S04','S05');state.settings.effects=false;cancelD05Award();stopEffects()");assert.equal(h.nodes.length,0);h.run("playCue('S07')");assert.equal(h.requests.length,2);});
test('missing S04 does not trap reward sequence and missing stamp does not trap game',()=>{let h=harness();h.run("playCue('S04','S05')");h.emit('S04','error');assert.deepEqual(h.list(),['audio/S05_razitko.mp3']);h.emit('S05','error');assert.deepEqual(h.list(),[]);});
test('muted, hidden, paused, locked and cinematic states make no new media requests',()=>{for(const scenario of ['mute','hidden','paused','lock','film']){let h=harness();if(scenario==='mute')h.run('state.settings.effects=false;state.settings.music=false');if(scenario==='hidden')h.doc.hidden=true;if(scenario==='paused')h.pause(true);if(scenario==='lock')h.lock();if(scenario==='film')h.run("$('cqParolAtlas').open=true");h.run("playCue('S02');startMusic()");assert.equal(h.requests.length,0,scenario);}});
test('one ambient layer when changing A1, legacy and A2; stops on cleanup',()=>{let h=harness();h.run('startMusic();startMusic()');assert.deepEqual(h.list(),['audio/A1_zimni_prostredi.mp3']);assert.equal(h.requests.length,1);h.choose('MX','search');h.run('startMusic()');h.tick();assert.equal(h.nodes.length,0);assert.equal(h.intervals.size,1);h.choose('MX','swing');h.run('startMusic()');assert.deepEqual(h.list(),['audio/A2_teple_prostredi.mp3']);assert.equal(h.intervals.size,0);h.run('stopGameAudio()');assert.equal(h.nodes.length,0);});
test('failed A2 does not poison A1 and A2 is not requested repeatedly',()=>{let h=harness();h.choose('CO','run');h.run('startMusic()');h.emit('A2','error');h.run('startMusic()');assert.equal(h.requests.length,1);h.run("view='atlas';startMusic()");assert.deepEqual(h.list(),['audio/A1_zimni_prostredi.mp3']);});
test('automatic rewards wait until correct safe screen and do not play over film',()=>{for(const [c,dest] of [['ES','passport'],['PH','atlas'],['ET','finale']]){let h=harness();h.choose(c,'reveal');h.run(`const previous={completed:[],eggs:[],checkpoints:{${c}:{stage:'reveal'}}};state.completed=['${c}'];recordD05MissionAudio(previous,state,'${c}',{type:'claim'},'claimed');`);assert.equal(h.requests.length,0,c);h.run(`view='${dest}';$('cqParolAtlas').open=true;flushD05Award()`);assert.equal(h.requests.length,0,c);h.run("$('cqParolAtlas').open=false;flushD05Award();flushD05Award()");assert.deepEqual(h.list(),['audio/S04_artefakt.mp3']);h.emit('S04');assert.deepEqual(h.list(),['audio/S05_razitko.mp3']);h.emit('S05');h.run('flushD05Award()');assert.equal(h.nodes.length,0);}});
test('pending award clears on unrelated navigation, lock, hide, pagehide and mute',()=>{for(const cancel of ['nav','lock','hide','pagehide','mute']){let h=harness();h.choose('PH','reveal');h.run("state.completed=['PH'];recordD05MissionAudio({completed:[],eggs:[],checkpoints:{PH:{stage:'reveal'}}},state,'PH',{type:'claim'},'claimed')");if(cancel==='nav')h.run("pruneD05Award('settings')");if(cancel==='lock')h.lock();if(cancel==='hide'){h.doc.hidden=true;h.doc.dispatchEvent(new Event('visibilitychange'));h.doc.hidden=false}if(cancel==='pagehide')h.win.dispatchEvent(new Event('pagehide'));if(cancel==='mute')h.run('cancelD05Award();stopEffects()');h.run("document.documentElement.dataset.cqAccess='developer';view='atlas';flushD05Award()");assert.equal(h.requests.length,0,cancel);}});
test('child-specific opt-out does not create parent effects',()=>{let h=harness();h.choose('CO','run');h.run("state.checkpoints.CO={round:0,lit:3};recordD05MissionAudio({completed:[],eggs:[],checkpoints:{CO:{round:0,lit:2}}},state,'CO',{type:'light'},'ok',false)");assert.equal(h.requests.length,0);});

test('sandbox mission pause stops all parent audio, blocks retry and resumes one loop',()=>{let h=harness();h.choose('CO','run');h.run("startMusic();playCue('S02');setD05ChildPaused(true)");assert.equal(h.nodes.length,0);let n=h.requests.length;h.run("startMusic();playCue('S02');retryAmbience({isTrusted:true});setD05ChildPaused(true)");assert.equal(h.requests.length,n);h.run('setD05ChildPaused(false);setD05ChildPaused(false)');assert.deepEqual(h.list(),['audio/A2_teple_prostredi.mp3']);assert.equal(h.requests.length,n+1);});
test('sandbox pause ignores invalid values, resets across navigation and does not change saves',()=>{let h=harness();h.choose('AU','play');h.run('startMusic();const savedBefore=JSON.stringify(state);setD05ChildPaused("true");setD05ChildPaused(1)');assert.deepEqual(h.list(),['audio/A2_teple_prostredi.mp3']);h.run('setD05ChildPaused(true);clearD05ChildPause();startMusic()');assert.deepEqual(h.list(),['audio/A2_teple_prostredi.mp3']);assert.equal(h.run('JSON.stringify(state)===savedBefore'),true);h.run('stopGameAudio();view="atlas";setD05ChildPaused(true);startMusic()');assert.deepEqual(h.list(),['audio/A1_zimni_prostredi.mp3']);});
test('paused child remains silent if visibility or blocked access changes before resume',()=>{let h=harness();h.choose('AU','play');h.run('startMusic();setD05ChildPaused(true)');h.doc.hidden=true;h.run('startMusic()');h.doc.hidden=false;h.run('startMusic()');assert.equal(h.nodes.length,0);h.lock();h.run('setD05ChildPaused(false)');assert.equal(h.nodes.length,0);});

test('D14 normal committed IS bell uses I01, the newly earned secret is only S06',()=>{
 let h=harness();const cp={payload:{bell:1}};
 assert.deepEqual(transition(h,'IS','bell','bell',cp,{payload:{bell:2}}),['I01']);
 assert.deepEqual(transition(h,'IS','bell','egg',{payload:{bell:2}},{payload:{bell:3}},[],[],[],['IS_BELL']),['S06']);
 assert.deepEqual(transition(h,'IS','bell','bell',{payload:{bell:3}},{payload:{bell:3}},[],[],['IS_BELL'],['IS_BELL']),['I01']);
 for(const result of ['stale','locked','chapterUnavailable'])assert.deepEqual(transition(h,'IS','bell',result,cp,cp),[]);
 assert.deepEqual(transition(h,'ES','bell','bell',cp,cp),[]);
});
test('D14 I01 keeps original gain, respects mute/pause/lock and releases interrupted sample',()=>{
 const h=harness();h.run("playCue('I01')");assert.deepEqual(h.list(),['audio/I01_zvonek.mp3']);assert.equal(h.nodes[0].volume,1);
 h.tick();h.run("playCue('S06')");assert.deepEqual(h.list(),['audio/S06_tajemstvi.mp3']);h.run('stopGameAudio()');
 assert.equal(h.nodes.length,0);h.tick();h.pause(true);h.run("playCue('I01')");assert.equal(h.nodes.length,0);
 h.pause(false);h.run("state.settings.effects=false;playCue('I01')");assert.equal(h.nodes.length,0);
 h.run('state.settings.effects=true');h.lock();h.run("playCue('I01')");assert.equal(h.nodes.length,0);
});
test('D14 exact approved bell bytes and unchanged stamp/letter pins; no synthetic IS bell',()=>{
 const crypto=require('node:crypto'),release=require('../../tools/cq-intro-release.cjs'),base=path.resolve(__dirname,'../..');
 for(const [id,pin] of [['auroraI01','a1a5fe38bf809a0daf2d05d90d01b203162c27a34adeaf67f5f642c151f324cd'],['auroraS05','cfa30a0bce7f553bb7cd28e4332ec3e31ef800c6f536b8e8a3102c3b18c2935a'],['auroraS07','feae3757949f4f722901b3f21f19b4fbe31362abc4e42dd28e06223198dbe89b']]){
  assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(base,release.files[id]))).digest('hex'),pin);
  assert.equal(release.sha256[id],pin);assert.ok(release.publicPaths.includes(release.files[id]));
 }
 assert.doesNotMatch(fs.readFileSync(path.join(src,'16-island-ui.js'),'utf8'),/chime\(659\)/);
});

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
