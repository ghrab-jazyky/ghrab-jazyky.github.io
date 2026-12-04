'use strict';
// D14: repair timing of R1 decorations in the existing single presentation RAF,
// and integrate only the exact owner-approved I01 B sample. R1 attempted runtime
// is not certified; preserve D11 proof and prepare a fresh independent successor.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto'),a=require('node:assert/strict');
const root=fs.realpathSync(process.argv[2]),audition=fs.realpathSync(process.argv[3]),src='language-skills-hub/authoring/christmas-quest/',prefix='docs/christmas-quest/aurora/';
const git=(...args)=>cp.execFileSync('git',args,{cwd:root,encoding:'utf8',maxBuffer:24*1024*1024}).trim();
const read=p=>fs.readFileSync(path.join(root,p),'utf8'),write=(p,s)=>fs.writeFileSync(path.join(root,p),s,'utf8'),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const once=(s,x,y)=>{a.equal(s.split(x).length,2,'Unique R1B/R2 anchor '+x.slice(0,100));return s.replace(x,()=>y)};
a.equal(git('rev-parse','HEAD'),'1b4d1ee88dac207e213e4e31f7562525e0326f58');
a.equal(git('branch','--show-current'),'cq/aurora-island-remediation');
a.equal(git('write-tree'),'d95d38c1fc0f093e7bdedd58a4567aa42cfae3f8');
const game='language-skills-hub/konverzace/christmas-quest/index.html';
a.equal(sha(fs.readFileSync(path.join(root,game))),'04e359428eebbd34957f16ea9bff3cc32ce921aefc8b5330e62071df8a40fa09');
// Keep D05/D11 proof files at their original immutable baseline. A fresh exact
// successor proof will be added only once the independently measured R1B/R2 SHA exists.
git('restore','--source=HEAD','--staged','--worktree','language-skills-hub/tests/cq-r9-exact-successor.cjs','language-skills-hub/tests/cq-r9-exact-successor.test.cjs');
const ui=src+'runtime/16-island-ui.js',css=src+'styles/cq-mission-css-is.css',events=src+'runtime/30-audio-events.js',audio=src+'runtime/30-audio.js';
for(const [p,h] of Object.entries({[events]:'c0199278aecd384566bc2e7da7b075a0e506c79e',[audio]:'6ca41be16cd7cc0f37e30ab9111077aba488c85f'}))a.equal(git('hash-object',p),h,p);
let u=read(ui);
u=once(u,"$('snow').before(cinematicDepth);\nconst presentation=",String.raw`$('snow').before(cinematicDepth);
// All decorative phases are driven by the existing presentation controller's
// single RAF. Advance only during active full-motion frames. Pause preserves
// the last painted phase; resume begins from it, with no background catch-up.
const depthLayers=[...cinematicDepth.children];
let depthTime=0,depthLast=null;
function paintDepth(){
 const t=depthTime/1000,w=(period,offset=0)=>(1+Math.sin(t*2*Math.PI/period+offset))/2;
 const values=[.42+.44*w(4.7),.46+.49*w(3.2,.7),.28+.20*w(18,.4),.36+.26*w(11,1.3)];
 depthLayers.forEach((layer,i)=>layer.style.setProperty('--aurora-depth-opacity',values[i].toFixed(4)));
 depthLayers[2].style.setProperty('--aurora-depth-shift',(-7+14*w(18,.4)).toFixed(3)+'%');
 depthLayers[3].style.setProperty('--aurora-depth-shift',(7-14*w(11,1.3)).toFixed(3)+'%');
}
const presentationMotion={
 init(){motion.init();paintDepth()},
 set(active){depthLast=null;motion.set(active)},
 tick(ts,mood,quality){
  motion.tick(ts,mood,quality);
  if(depthLast===null){depthLast=ts;return}
  const elapsed=ts-depthLast;if(elapsed<32)return;
  depthLast=ts;depthTime+=Math.min(elapsed,100);paintDepth();
 }
};
const presentation=`);
u=once(u,' motion,read:()=>({entered:',' motion:presentationMotion,read:()=>({entered:');
u=once(u,"if(state.settings.effects&&result!=='egg')chime(659);","");
write(ui,u);
let c=read(css);
const lines=c.split('\n');
const removed=lines.filter(x=>/^\s*\.aurora-island-r1:is\(\[data-aurora-motion="full"\],\[data-aurora-motion="paused"\]\) \.aurora-depth-|^@keyframes aurora-r1-/.test(x));
a.equal(removed.length,8,'exact four obsolete animation rules and keyframes');
c=lines.filter(x=>!removed.includes(x)).join('\n');
c+=String.raw`
/* D14: render phase is owned by the existing JS presentation clock, not a
   second RAF or browser-specific pending CSS animation tasks. */
.aurora-island-r1 .aurora-depth>span{animation:none!important;transition:none!important}
.aurora-island-r1 .aurora-depth-window{opacity:var(--aurora-depth-opacity,.58)}
.aurora-island-r1 .aurora-depth-lantern{opacity:var(--aurora-depth-opacity,.65)}
.aurora-island-r1 .aurora-depth-far-mist{opacity:var(--aurora-depth-opacity,.34);transform:translateX(var(--aurora-depth-shift,-4%))}
.aurora-island-r1 .aurora-depth-near-mist{opacity:var(--aurora-depth-opacity,.42);transform:translateX(var(--aurora-depth-shift,5%))}
.aurora-island-r1[data-aurora-motion="static"] .aurora-depth-window,.reduced .aurora-island-r1 .aurora-depth-window,.lowfx .aurora-island-r1 .aurora-depth-window{opacity:.58}
.aurora-island-r1[data-aurora-motion="static"] .aurora-depth-lantern,.reduced .aurora-island-r1 .aurora-depth-lantern,.lowfx .aurora-island-r1 .aurora-depth-lantern{opacity:.65}
.aurora-island-r1[data-aurora-motion="static"] :is(.aurora-depth-far-mist,.aurora-depth-near-mist),.reduced .aurora-island-r1 :is(.aurora-depth-far-mist,.aurora-depth-near-mist),.lowfx .aurora-island-r1 :is(.aurora-depth-far-mist,.aurora-depth-near-mist){opacity:.22;transform:none}
`;
write(css,c);
// Route the normal bell from a persisted, validated transition; a newly earned
// secret is still prioritized by the existing S06 branch above it.
let e=read(events);
e=once(e," if(next.eggs.some(id=>!previous.eggs.includes(id)))return ['S06'];"," if(next.eggs.some(id=>!previous.eggs.includes(id)))return ['S06'];\n if(country==='IS'&&action.type==='bell'&&result==='bell')return ['I01'];");
write(events,e);
let au=read(audio);
au=once(au," I02:'audio/I02_kroky_snih.mp3'"," I01:'audio/I01_zvonek.mp3',\n I02:'audio/I02_kroky_snih.mp3'");
write(audio,au);
// The EXACT HQ preview which was heard and approved; no re-encoding or gain.
const mediaPath='language-skills-hub/konverzace/christmas-quest/audio/I01_zvonek.mp3';
const input=fs.readFileSync(path.join(audition,'I01_B_source_preview.mp3'));
const bellSha='a1a5fe38bf809a0daf2d05d90d01b203162c27a34adeaf67f5f642c151f324cd';
a.equal(sha(input),bellSha);a.ok(input.length>500&&input.length<200000);
a.equal(fs.existsSync(path.join(root,mediaPath)),false);fs.writeFileSync(path.join(root,mediaPath),input);
const release='tools/cq-intro-release.cjs';
let r=read(release);
r=once(r,'  "auroraI02": "language-skills-hub/konverzace/christmas-quest/audio/I02_kroky_snih.mp3",','  "auroraI01": "'+mediaPath+'",\n  "auroraI02": "language-skills-hub/konverzace/christmas-quest/audio/I02_kroky_snih.mp3",');
r=once(r,'  "auroraI02": "7338fe22a45b0c141c3a38320c9b481cadcae269f9d8a22323246a6e0e4da5cb",','  "auroraI01": "'+bellSha+'",\n  "auroraI02": "7338fe22a45b0c141c3a38320c9b481cadcae269f9d8a22323246a6e0e4da5cb",');
r=once(r,'files.auroraI02,files.auroraS02','files.auroraI02,files.auroraI01,files.auroraS02');
write(release,r);
const manifest=prefix+'AURORA_MEDIA_MANIFEST.json',m=JSON.parse(read(manifest)),frozen=JSON.stringify(m.media);
a.equal(m.media.length,13);a.equal(m.d05CandidateMedia.length,6);
for(const entry of m.d05CandidateMedia)if(entry.id!=='auroraA3')entry.status='D05.1 OWNER PASS; original audio and gain retained';
m.d13CandidateMedia=[{id:'auroraI01',path:mediaPath,format:'mp3',sha256:bellSha,sourceSha256:bellSha,bytes:input.length,seconds:1.985306,license:'CC0-1.0',source:'https://freesound.org/people/creeeeak/sounds/531022/',preview:'https://cdn.freesound.org/previews/531/531022_3160531-hq.mp3',author:'creeeeak',title:'bell15.wav',status:'D14 owner-approved audition; in-game acceptance pending'}];
a.equal(JSON.stringify(m.media),frozen);write(manifest,JSON.stringify(m,null,2)+'\n');
const registry=prefix+'ASSET_REGISTRY.md';
write(registry,read(registry)+'\n## D14 – owner-approved I01 B\nFreesound creeeeak, bell15.wav, CC0-1.0, 0 Kč. https://freesound.org/people/creeeeak/sounds/531022/ . Exact approved HQ preview '+bellSha+', '+input.length+' B, 1.985306 s. No transcoding or gain adjustment. D14 approved S05 A / S07 A; original MP3 and playback gain retained. In-game acceptance remains pending. I01 normal IS bell; first new secret uses S06 once. A3/H01 deferred. L1 ordinary ambience fades remain separate pending remediation.\n');
const decisions=prefix+'DECISION_LOG.md';
write(decisions,read(decisions)+'\nD14 – 4. 12. 2026: vlastník schválil D13-R2 I01 B, S05 A, S07 A. Přesný I01 HQ preview SHA256 '+bellSha+'; S05/S07 původní bajty i gain. Poslechová přejímka není finální herní přejímka. Bez release, merge, access change. R1B opravuje nestabilní CSS motion přes existující RAF, žádný nový renderer.\n');
// Preserve original historical audio tests and extend them in place. Existing
// fake harness provides the real transition router and audio lifecycle.
const ut='language-skills-hub/tests/christmas-quest-d05-audio.test.cjs';
let tests=read(ut);
tests+=String.raw`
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
`;
write(ut,tests);
// Permanent R1 suite now observes actual rendered values from the same clock
// and samples several phases, rather than relying on CSS animation metadata.
const bt='language-skills-hub/tests/christmas-quest-island-r1.browser.test.cjs';
let h=read(bt);
h=once(h,"    assert.ok(first.every(x=>x.name.startsWith('aurora-r1-')&&x.play==='running'&&x.pointer==='none'),'four live decorative layers at 100%');\n    await page.waitForTimeout(1000);\n    const second=await appearance(page);\n    assert.notEqual(first[0].opacity,second[0].opacity,'window light visibly varies');\n    assert.notEqual(first[1].opacity,second[1].opacity,'lantern light visibly varies');\n    assert.notEqual(first[2].transform,second[2].transform,'far mist drifts independently at 100%');\n    assert.notEqual(first[3].transform,second[3].transform,'near mist drifts independently at 100%');",String.raw`
    assert.equal(await page.locator('#scene').getAttribute('data-aurora-motion'),'full');
    assert.ok(first.every(x=>x.name==='none'&&x.pointer==='none'),'decorations do not create an additional CSS animation timeline or intercept input');
    const samples=[first];
    for(let i=0;i<3;i++){await page.waitForTimeout(400);samples.push(await appearance(page))}
    const second=samples.at(-1);
    console.log('R1B_PHASES '+label+' '+JSON.stringify(samples).slice(0,2500));
    for(const [i,key] of [[0,'opacity'],[1,'opacity'],[2,'transform'],[3,'transform']])assert.ok(new Set(samples.map(x=>x[i][key])).size>1,'actual rendered decorative phase varies at 100%: '+i+' '+key);
`.trimEnd());
h=once(h,"     const frozen=await appearance(page);assert.ok(frozen.every(x=>x.play==='paused'));","     const frozen=await appearance(page);assert.ok(frozen.every(x=>x.name==='none'));");
h=once(h,"     await page.waitForTimeout(350);assert.deepEqual(await appearance(page),frozen,'pause freezes existing frame');","     await page.waitForTimeout(350);const frozenLater=await appearance(page);console.log('R1B_FREEZE '+JSON.stringify({frozen,frozenLater}).slice(0,1500));assert.deepEqual(frozenLater,frozen,'pause freezes exact rendered phase');");
write(bt,h);
// New durable real-game audio test reuses the established gate/server harness;
// only the new local route is added, and all page/CSP errors remain fatal.
const original='language-skills-hub/tests/christmas-quest-intro.browser.test.cjs';
a.equal(git('hash-object',original),'943e10729f348628a1882c2335c0b0fb27b94e0f');
let b=read(original);
b=once(b,'files.auroraI02,files.auroraS02','files.auroraI02,files.auroraI01,files.auroraS02');
b=once(b,"'CQ cinematic intro through the real developer gate in '","'CQ D14 actual Island bell, secret and pause in '");
const anchor="  await scenario('guest, direct player URL, no video requests'";
const at=b.indexOf(anchor);a.ok(at>0&&at<12000);b=b.slice(0,at);
b+=String.raw`
  async function seed(page,effects){
   await page.evaluate(({key,effects})=>{
    const save=window.CQ.fresh(42);save.settings.music=false;save.settings.effects=effects;
    save.visitedIntro=true;save.currentCountry='IS';if(!window.CQ.save(localStorage,save,key))throw Error('D14 save rejected');
   },{key:progress,effects});
   await page.reload();await page.locator('#intro #resume').click();await page.locator('#scene').waitFor();
  }
  async function observe(page){
   await page.addInitScript(()=>{
    window.d14Played=[];window.d14Oscillators=0;
    document.addEventListener('playing',event=>{if(event.target instanceof HTMLAudioElement)window.d14Played.push(event.target.currentSrc.split('/').at(-1))},true);
    if(window.OscillatorNode){const start=OscillatorNode.prototype.start;OscillatorNode.prototype.start=function(...args){window.d14Oscillators++;return start.apply(this,args)}}
   });
  }
  const count=(page,file)=>page.evaluate(name=>window.d14Played.filter(x=>x===name).length,file.split('/').at(-1));
  const heard=(page,file,n)=>page.waitForFunction(({name,n})=>window.d14Played.filter(x=>x===name).length>=n,{name:file.split('/').at(-1),n});
  await scenario('D14 audible real bell and one new secret',{viewport:{width:1440,height:900},reducedMotion:'reduce'},async({page,requests,unlock})=>{
   await observe(page);await unlock();await seed(page,true);
   const bell=page.locator('.hotspot[data-area="bell"]');
   const i01=page.locator('audio[src$="I01_zvonek.mp3"]'),s06=page.locator('audio[src$="S06_tajemstvi.mp3"]');
   await bell.click();await heard(page,files.auroraI01,1);
   await i01.waitFor({state:'detached'});
   await bell.click();await heard(page,files.auroraI01,2);
   assert.equal(await count(page,files.auroraS06),0);
   await bell.click();await heard(page,files.auroraS06,1);
   assert.equal(await count(page,files.auroraI01),2);
   assert.ok(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).eggs.includes('IS_BELL'),progress));
   await s06.waitFor({state:'detached'});
   await bell.click();await heard(page,files.auroraI01,3);
   await page.locator('#pause').click();await page.locator('#resumePlay').waitFor();
   await i01.waitFor({state:'detached'});
   assert.equal(await page.locator('audio[src*="/audio/"],audio[src^="audio/"]').count(),0);
   assert.equal(await count(page,files.auroraS06),1);
   assert.equal(await page.evaluate(()=>window.d14Oscillators),0,'no synthetic bell');
   assert.ok(requests.some(url=>url.endsWith(files.auroraI01)));
   assert.ok(requests.every(url=>!url.endsWith(files.auroraA3)));
   console.log('D14_PASS normal I01, first egg S06 exactly once, no synthetic bell, pause releases cue');
  });
  await scenario('D14 muted bell still persists reward without any audio',{viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'},async({page,requests,unlock})=>{
   await observe(page);await unlock();await seed(page,false);
   const bell=page.locator('.hotspot[data-area="bell"]');for(let i=0;i<3;i++)await bell.click();
   assert.ok(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).eggs.includes('IS_BELL'),progress));
   assert.equal(await count(page,files.auroraI01),0);assert.equal(await count(page,files.auroraS06),0);
   assert.equal(await page.evaluate(()=>window.d14Oscillators),0);
   assert.ok(requests.every(url=>!url.endsWith(files.auroraI01)&&!url.endsWith(files.auroraS06)));
   console.log('D14_PASS mute makes no bell requests; original secret progression retained');
  });
 });
}
`;
write('language-skills-hub/tests/christmas-quest-island-r2.browser.test.cjs',b);
let ci=read('.github/workflows/cq-intro-v12.yml');
ci=once(ci,'          node --test language-skills-hub/tests/christmas-quest-island-r1.browser.test.cjs','          node --test language-skills-hub/tests/christmas-quest-island-r1.browser.test.cjs\n          node --test language-skills-hub/tests/christmas-quest-island-r2.browser.test.cjs');
write('.github/workflows/cq-intro-v12.yml',ci);
console.log('R1B_R2_SOURCE PASS: existing single clock, exact I01 B; S05/S07 unchanged; L1 intentionally separate.');
