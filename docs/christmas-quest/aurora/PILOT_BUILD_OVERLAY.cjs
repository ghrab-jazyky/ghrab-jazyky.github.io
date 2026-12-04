'use strict';
// D11: apply an isolated Island presentation-only pilot, no generated HTML edits.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto'),a=require('node:assert/strict');
const root=fs.realpathSync(process.argv[2]),src='language-skills-hub/authoring/christmas-quest/';
const base='5d80863ba65fc2a63d3348908bdc9a6a83ae3673';
const git=(...args)=>cp.execFileSync('git',args,{cwd:root,encoding:'utf8',maxBuffer:24*1024*1024}).trim();
const read=p=>fs.readFileSync(path.join(root,p),'utf8'),write=(p,s)=>fs.writeFileSync(path.join(root,p),s,'utf8');
a.equal(git('rev-parse','HEAD'),base);a.equal(git('branch','--show-current'),'cq/aurora-island-pilot');a.ok(['','?? node_modules/'].includes(git('status','--porcelain')),'Checkout clean except runner-only Playwright dependency directory');
const pins={'runtime/16-island-ui.js':'27b985a234730a209cf0a82d0552cf44718dce61','styles/cq-mission-css-is.css':'2a04d769a70c3a2e7563cf9e6ebb9604c1b1dd9a','build-spec.json':'c9648de984bea313fad25ac325f053a3a1b6b9a2','runtime/14-motion.js':'0233b20adc18f5d7e7e3726c3b2dd09c345192a2','runtime/15-island-motion.js':'ddef35ebab6288f8dc42adcfce300aa251a151c4'};
for(const [p,sha] of Object.entries(pins))a.equal(git('hash-object',src+p),sha,p);
const engine=String.raw`
/* Aurora D11: presentation lifecycle around existing motion; no game state or audio ownership. */
(function(root){'use strict';
function create({motion,read,onMode,onAutoLow,requestFrame,cancelFrame}){
 let mounted=false,disposed=false,failed=false,mode=null,id=null,last=null,samples=[];
 const reset=()=>{last=null;samples=[]};
 function cancel(){if(id!==null)cancelFrame(id);id=null;reset()}
 function policy(s){return !s.entered?'idle':s.paused||s.hidden?'paused':failed||s.reduced||s.quality==='performance'||s.autoLow?'static':'full'}
 function sync(){
  if(!mounted||disposed)return;
  const next=policy(read());
  if(next!==mode){cancel();mode=next;motion.set(mode==='full');onMode(mode)}
  if(mode==='full'&&id===null)id=requestFrame(frame);
  else if(mode!=='full')cancel();
 }
 function frame(ts){
  id=null;if(disposed||!mounted)return;
  const s=read();
  if(policy(s)!=='full'){sync();return}
  try{motion.tick(ts,s.mood,s.quality)}catch(_){failed=true;sync();return}
  if(s.quality==='auto'){
   if(last!==null&&ts-last>0&&ts-last<200)samples.push(ts-last);
   last=ts;
   if(samples.length>=60){const mean=samples.reduce((a,b)=>a+b,0)/samples.length;reset();if(mean>27&&!s.autoLow)onAutoLow();}
  }else reset();
  sync();
 }
 function mount(){if(mounted||disposed)return;try{motion.init()}catch(_){failed=true}mounted=true;sync()}
 function dispose(){if(disposed)return;disposed=true;cancel();if(mounted)motion.set(false);mode='disposed';onMode(mode)}
 return Object.freeze({mount,sync,dispose});
}
root.CQ_CINEMATIC_PRESENTATION=create;
})(typeof window==='undefined'?globalThis:window);
`;
const enginePath=src+'runtime/14a-cinematic-presentation.js';
a.equal(fs.existsSync(path.join(root,enginePath)),false);write(enginePath,engine.trimStart()+'\n');
let spec=JSON.parse(read(src+'build-spec.json'));
const paths=spec.slots.game_runtime.paths,idx=paths.indexOf('runtime/14-motion.js');
a.ok(idx>=0&&paths[idx+1]==='content/island.js'&&paths[idx+2]==='runtime/15-island-motion.js'&&paths[idx+3]==='runtime/16-island-ui.js');
paths.splice(idx+1,0,'runtime/14a-cinematic-presentation.js');
write(src+'build-spec.json',JSON.stringify(spec,null,2)+'\n');
const ui=src+'runtime/16-island-ui.js';let s=read(ui);
function replace(old,next){a.equal(s.split(old).length,2,'Unique Island anchor '+old.slice(0,90));s=s.replace(old,()=>next)}
replace("const motion=window.CQ_IS_MOTION_FACTORY(),rawPack=", "const motion=window.CQ_IS_MOTION_FACTORY(),rawPack=");
replace("const sync=()=>{state=host.state();lang=host.lang();level=host.level();view=host.view()};",String.raw`const sync=()=>{state=host.state();lang=host.lang();level=host.level();view=host.view()};
let presentationEntered=false;
const pilotScene=$('scene');
pilotScene.classList.add('aurora-island-pilot');
const presentation=window.CQ_CINEMATIC_PRESENTATION({
 motion,read:()=>({entered:presentationEntered&&view==='scene'&&!disposed,paused,hidden:document.hidden,reduced:reduced(),quality:state.settings.quality,autoLow,mood:root.querySelector('.north').dataset.mood}),
 onMode:mode=>{pilotScene.dataset.auroraMotion=mode},
 onAutoLow:()=>{autoLow=true;applyQuality()},
 requestFrame:fn=>requestAnimationFrame(fn),cancelFrame:id=>cancelAnimationFrame(id)
});
function decorativeCamera(){
 const full=pilotScene.dataset.auroraMotion==='full';
 pilotScene.style.setProperty('--aurora-drift-x',(full?Math.max(-2,Math.min(2,-panX*.06)):0)+'%');
 pilotScene.style.setProperty('--aurora-drift-y',(full?Math.max(-2,Math.min(2,-panY*.06)):0)+'%');
}
`.trimEnd());
replace("worldEl.style.setProperty('--inverse-zoom',String(1/zoom));frameEl.classList", "worldEl.style.setProperty('--inverse-zoom',String(1/zoom));decorativeCamera();frameEl.classList");
replace("motion.set(view==='scene'&&!paused&&!document.hidden&&!reduced()&&!document.documentElement.classList.contains('lowfx'))", "presentation.sync();decorativeCamera()");
replace("for(let i=0;i<30;i++){let n=document.createElement('i');n.className='flake';","for(let i=0;i<18;i++){let n=document.createElement('i');n.className='flake';");
const lifecycleStart=s.indexOf('let prev=0,samples=[],frameId=null;function frame(ts)');
const lifecycleEnd=s.indexOf("all('[data-area]').forEach(b=>b.addEventListener",lifecycleStart);
a.ok(lifecycleStart>0&&lifecycleEnd>lifecycleStart&&lifecycleEnd-lifecycleStart<1600);
a.match(s.slice(lifecycleStart,lifecycleEnd),/function scheduleFrame\(\)/);
s=s.slice(0,lifecycleStart)+'function scheduleFrame(){presentation.sync();decorativeCamera()}\n'+s.slice(lifecycleEnd);
replace("function enter({freshView=false}={}){sync();paused=false;","function enter({freshView=false}={}){sync();presentationEntered=true;paused=false;");
replace("function leave(){exitSceneFocus();","function leave(){presentationEntered=false;presentation.sync();exitSceneFocus();");
replace("motion.set(false);scheduleFrame();stopMusic();","scheduleFrame();stopMusic();");
replace("function dispose(){if(disposed)return;leave();disposed=true;controller.abort();","function dispose(){if(disposed)return;leave();disposed=true;presentation.dispose();controller.abort();");
replace("motion.init();makeSnow();renderLabels();","presentation.mount();makeSnow();renderLabels();");
write(ui,s);
const css=src+'styles/cq-mission-css-is.css';
write(css,read(css)+String.raw`
/* AURORA D11 / Island only. Approved v0.1 palette, existing camera geometry. */
.aurora-island-pilot{--aurora-midnight:#0c1628;--aurora-panel:#142338;--aurora-winter:#27465d;--aurora-frost:#c0d6e4;--aurora-gold:#d4ae63;--aurora-line:#52677b}
.aurora-island-pilot .page-head h1{color:#f3f6fa;letter-spacing:-.035em;font-weight:800}
.aurora-island-pilot .page-head .eyebrow{color:var(--aurora-gold);letter-spacing:.13em}
.aurora-island-pilot .page-head .tag{border-color:var(--aurora-line);color:var(--aurora-frost);background:var(--aurora-midnight)}
.aurora-island-pilot .scene-frame{border-color:#73869b;border-radius:16px;background:var(--aurora-winter);box-shadow:0 12px 32px #0005}
.aurora-island-pilot .field-task{background:linear-gradient(115deg,#182a40,#101d30);border-color:#52677b;border-left:3px solid var(--aurora-gold);border-radius:12px;color:#f3f6fa}
.aurora-island-pilot #fieldStep{color:var(--aurora-gold);font-variant-numeric:tabular-nums}
.aurora-island-pilot #fieldTask{color:#f3f6fa}
.aurora-island-pilot .investigation{background:var(--aurora-panel);border-color:#35475e;border-radius:18px;box-shadow:0 12px 32px #0004}
.aurora-island-pilot .north{background:linear-gradient(125deg,#20364d,#142338);border-color:#52677b}
.aurora-island-pilot .north b{color:var(--aurora-gold)}
.aurora-island-pilot .north p{color:#f3f6fa}
.aurora-island-pilot .case-progress .chapter{border-color:#52677b}
.aurora-island-pilot .case-progress .chapter.current{border-color:var(--aurora-gold);background:#d4ae6318}
.aurora-island-pilot .camera-controls button,.aurora-island-pilot .access-areas,.aurora-island-pilot .investigation .stack button:not(.primary){border-color:#52677b}
.aurora-island-pilot .access-areas{background:#142338;color:var(--aurora-frost)}
.aurora-island-pilot .aurora{background:radial-gradient(ellipse at 75% -10%,#83d8c441,transparent 50%),linear-gradient(180deg,#0c16281e,transparent 45%,#0c162837);opacity:.62;animation:aurora-pilot-sky 9s ease-in-out infinite alternate}
.aurora-island-pilot .aurora::after{content:"";position:absolute;inset:-3%;pointer-events:none;background:radial-gradient(ellipse at 18% 83%,#c0d6e41b,transparent 38%),radial-gradient(ellipse at 78% 92%,#a7bed321,transparent 44%);transform:translate(var(--aurora-drift-x,0%),var(--aurora-drift-y,0%));transition:transform .25s ease-out}
@keyframes aurora-pilot-sky{from{opacity:.42}to{opacity:.78}}
.aurora-island-pilot .window-glow.lit{background:radial-gradient(ellipse,#f7ca7252,transparent 70%)}
.aurora-island-pilot .flake{opacity:.40}
.aurora-island-pilot[data-aurora-motion="static"] .aurora,.aurora-island-pilot[data-aurora-motion="idle"] .aurora,.aurora-island-pilot[data-aurora-motion="paused"] .aurora{animation:none!important;opacity:.46}
.aurora-island-pilot:not([data-aurora-motion="full"]) .aurora::after{transform:none;transition:none}
.aurora-island-pilot:not([data-aurora-motion="full"]) .snow{display:none!important}
.aurora-island-pilot :is(.camera-controls button,.access-areas summary,.investigation button,.hotspot,.trail-marker,.mailbox-marker):focus-visible{outline:3px solid #f3d58e;outline-offset:3px}
@media(max-width:600px){.aurora-island-pilot .scene-frame{border-radius:12px}.aurora-island-pilot .investigation{border-radius:14px}}
`);
const testPath='language-skills-hub/tests/christmas-quest-cinematic-presentation.test.cjs';
a.equal(fs.existsSync(path.join(root,testPath)),false);
write(testPath,String.raw`
'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const ctx={};vm.runInNewContext(fs.readFileSync(path.resolve(__dirname,'../authoring/christmas-quest/runtime/14a-cinematic-presentation.js'),'utf8'),ctx);
function fixture(){
 let state={entered:false,paused:false,hidden:false,reduced:false,quality:'auto',autoLow:false,mood:'idle'},queue=new Map(),seq=0,mode,init=0,ticks=0,active=false,auto=0,throwTick=false;
 let api=ctx.CQ_CINEMATIC_PRESENTATION({motion:{init(){init++},set(v){active=v},tick(){ticks++;if(throwTick)throw Error('fixture')}},read:()=>state,onMode:v=>mode=v,onAutoLow:()=>{auto++;state.autoLow=true;api.sync()},requestFrame:fn=>{queue.set(++seq,fn);return seq},cancelFrame:id=>queue.delete(id)});
 const step=ts=>{a.equal(queue.size,1);const [id,fn]=queue.entries().next().value;queue.delete(id);fn(ts)};
 return {api,state,step,queue,stats:()=>({mode,init,ticks,active,auto}),fail:()=>throwTick=true};
}
test('mount once and exactly one frame while entered',()=>{let f=fixture();f.api.mount();f.api.mount();a.equal(f.stats().init,1);a.equal(f.queue.size,0);f.state.entered=true;f.api.sync();f.api.sync();a.equal(f.queue.size,1);f.step(16);a.equal(f.stats().ticks,1);a.equal(f.queue.size,1)});
test('pause, hide, leave cancel all frames and renderer',()=>{let f=fixture();f.api.mount();f.state.entered=true;f.api.sync();for(const key of ['paused','hidden']){f.state[key]=true;f.api.sync();a.equal(f.queue.size,0);a.equal(f.stats().active,false);f.state[key]=false;f.api.sync();a.equal(f.queue.size,1)}f.state.entered=false;f.api.sync();a.equal(f.queue.size,0);a.equal(f.stats().mode,'idle')});
test('reduced and performance render no frame, restore only one',()=>{let f=fixture();f.api.mount();f.state.entered=true;for(const key of ['reduced','autoLow']){f.state[key]=true;f.api.sync();a.equal(f.stats().mode,'static');a.equal(f.queue.size,0);f.state[key]=false;f.api.sync();a.equal(f.queue.size,1)}f.state.quality='performance';f.api.sync();a.equal(f.queue.size,0)});
test('auto quality falls back after slow frame sample, no reentrant duplicate',()=>{let f=fixture();f.api.mount();f.state.entered=true;f.api.sync();for(let i=0;i<=60;i++)f.step(i*35);a.equal(f.stats().auto,1);a.equal(f.stats().mode,'static');a.equal(f.queue.size,0)});
test('renderer failure has static fallback without retry storm',()=>{let f=fixture();f.api.mount();f.state.entered=true;f.api.sync();f.fail();f.step(16);a.equal(f.stats().mode,'static');a.equal(f.queue.size,0);f.api.sync();a.equal(f.queue.size,0)});
test('dispose idempotent and never schedules again',()=>{let f=fixture();f.api.mount();f.state.entered=true;f.api.sync();f.api.dispose();f.api.dispose();f.api.sync();f.api.mount();a.equal(f.queue.size,0);a.equal(f.stats().active,false);a.equal(f.stats().mode,'disposed')});
`.trimStart());
console.log('P1/P2 source overlay PASS; only presentation controller, Island UI/CSS, builder slot and test.');
