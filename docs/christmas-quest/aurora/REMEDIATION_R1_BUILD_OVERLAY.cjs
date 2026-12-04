'use strict';
// D13/R1/R3: strictly Island-only layered presentation, stable D11 rollback.
// No media, audio, rules, content, CSP directives, save or other country changes.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),a=require('node:assert/strict');
const root=fs.realpathSync(process.argv[2]),src='language-skills-hub/authoring/christmas-quest/';
const git=(...args)=>cp.execFileSync('git',args,{cwd:root,encoding:'utf8',maxBuffer:24*1024*1024}).trim();
const read=p=>fs.readFileSync(path.join(root,p),'utf8'),write=(p,s)=>fs.writeFileSync(path.join(root,p),s,'utf8');
a.equal(git('rev-parse','HEAD'),'1b4d1ee88dac207e213e4e31f7562525e0326f58');
a.equal(git('branch','--show-current'),'cq/aurora-island-remediation');
a.equal(git('status','--porcelain'),'');
const ui=src+'runtime/16-island-ui.js',css=src+'styles/cq-mission-css-is.css',harness='language-skills-hub/tests/christmas-quest-intro.browser.test.cjs',ci='.github/workflows/cq-intro-v12.yml';
for(const [p,hash] of Object.entries({[ui]:'cd981e358e34936473a09fa671de8e4447e2529d',[css]:'200b58389c005778e0e511172bfcf3f9865bcb58',[harness]:'943e10729f348628a1882c2335c0b0fb27b94e0f',[ci]:'4d723b9de0754816823ad26aa96ae4e6371e1d1b'}))a.equal(git('hash-object',p),hash,p);
const once=(s,x,y)=>{a.equal(s.split(x).length,2,'Unique R1 source anchor '+x.slice(0,100));return s.replace(x,()=>y)};
let u=read(ui);
u=once(u,"pilotScene.classList.add('aurora-island-pilot');",String.raw`pilotScene.classList.add('aurora-island-pilot','aurora-island-r1');
// Pure decorative layers share the existing world coordinate system and never
// intercept input or move the artwork, clues, objects or interactive hitboxes.
const cinematicDepth=document.createElement('div');
cinematicDepth.className='aurora-depth';
cinematicDepth.setAttribute('aria-hidden','true');
for(const kind of ['window','lantern','far-mist','near-mist']){
 const layer=document.createElement('span');
 layer.className='aurora-depth-'+kind;
 cinematicDepth.append(layer);
}
$('snow').before(cinematicDepth);`);
u=once(u,"n.className='flake';","n.className='flake '+(i%3===0?'flake-near':'flake-far');");
write(ui,u);
let c=read(css);
// Keep the actual animation timeline through pause. Static/idle/disposed don't
// animate. Do not use blanket overrides which would re-enable reduced motion.
c=once(c,'.aurora-island-pilot[data-aurora-motion="static"] .aurora,.aurora-island-pilot[data-aurora-motion="idle"] .aurora,.aurora-island-pilot[data-aurora-motion="paused"] .aurora{animation:none!important;opacity:.46}', '.aurora-island-pilot[data-aurora-motion="static"] .aurora,.aurora-island-pilot[data-aurora-motion="idle"] .aurora,.aurora-island-pilot[data-aurora-motion="disposed"] .aurora{animation:none!important;opacity:.46}');
c=once(c,'.aurora-island-pilot:not([data-aurora-motion="full"]) .snow{display:none!important}', '.aurora-island-pilot:not([data-aurora-motion="full"]):not([data-aurora-motion="paused"]) .snow{display:none!important}');
c+=String.raw`
/* D13 / CQ-CINE-04R: localized light and independent depth, Island only.
   Existing illustration, objects and camera geometry stay byte-for-byte unchanged.
   Layers composite opacity/transform, no new renderer, RAF, media or requests. */
.aurora-island-r1{--aurora-line:#7891a5}
.aurora-island-r1 .field-task,.aurora-island-r1 .page-head .tag,.aurora-island-r1 .case-progress .chapter,.aurora-island-r1 .camera-controls button,.aurora-island-r1 .access-areas,.aurora-island-r1 .investigation .stack button:not(.primary){border-color:var(--aurora-line)}
.aurora-island-r1 .case-progress .chapter.current{border-color:var(--aurora-gold)}
.aurora-island-r1 .aurora-depth{position:absolute;inset:0;pointer-events:none;overflow:hidden}
.aurora-island-r1 .aurora-depth>span{position:absolute;display:block;pointer-events:none;animation:none}
.aurora-island-r1 .aurora-depth-window{inset:0;mix-blend-mode:screen;opacity:.58;background:radial-gradient(ellipse 20% 39% at 8% 36%,#ffb34e65 0%,#ffca6c30 42%,transparent 100%),radial-gradient(ellipse 15% 23% at 38% 44%,#ffcf7630,transparent 95%),radial-gradient(ellipse 27% 12% at 16% 73%,#fdb96638,transparent 100%)}
.aurora-island-r1 .aurora-depth-lantern{inset:0;mix-blend-mode:screen;opacity:.65;background:radial-gradient(ellipse 8% 16% at 92% 23%,#ffd58d8a 0%,#ffaf3a40 35%,transparent 100%),radial-gradient(ellipse 24% 15% at 83% 65%,#ffc47342,transparent 100%)}
.aurora-island-r1 .aurora-depth-far-mist{left:-15%;width:130%;top:53%;height:28%;opacity:.34;background:radial-gradient(ellipse 29% 42% at 24% 52%,#accde54d,transparent 100%),radial-gradient(ellipse 34% 39% at 75% 40%,#c9dded50,transparent 100%);transform:translateX(-4%)}
.aurora-island-r1 .aurora-depth-near-mist{left:-20%;width:140%;top:73%;height:34%;opacity:.42;background:radial-gradient(ellipse 25% 35% at 13% 65%,#d1e4f471,transparent 100%),radial-gradient(ellipse 25% 32% at 88% 55%,#c0d8ed66,transparent 100%);transform:translateX(5%)}
.aurora-island-r1:is([data-aurora-motion="full"],[data-aurora-motion="paused"]) .aurora-depth-window{animation:aurora-r1-window 4.7s ease-in-out infinite alternate}
.aurora-island-r1:is([data-aurora-motion="full"],[data-aurora-motion="paused"]) .aurora-depth-lantern{animation:aurora-r1-lantern 3.2s ease-in-out infinite alternate}
.aurora-island-r1:is([data-aurora-motion="full"],[data-aurora-motion="paused"]) .aurora-depth-far-mist{animation:aurora-r1-far 18s ease-in-out infinite alternate}
.aurora-island-r1:is([data-aurora-motion="full"],[data-aurora-motion="paused"]) .aurora-depth-near-mist{animation:aurora-r1-near 11s ease-in-out infinite alternate}
@keyframes aurora-r1-window{0%{opacity:.42}40%{opacity:.86}70%{opacity:.53}100%{opacity:.76}}
@keyframes aurora-r1-lantern{0%{opacity:.46}27%{opacity:.88}58%{opacity:.61}100%{opacity:.95}}
@keyframes aurora-r1-far{from{transform:translateX(-7%);opacity:.28}to{transform:translateX(7%);opacity:.48}}
@keyframes aurora-r1-near{from{transform:translateX(7%);opacity:.36}to{transform:translateX(-7%);opacity:.62}}
.aurora-island-r1 .flake-far{opacity:.33}
.aurora-island-r1 .flake-near{opacity:.67;box-shadow:0 0 3px #fff8}
.aurora-island-r1[data-aurora-motion="paused"] :is(.aurora,.aurora-depth>span,.flake){animation-play-state:paused!important}
.aurora-island-r1:is([data-aurora-motion="idle"],[data-aurora-motion="disposed"]) .aurora-depth{display:none}
.aurora-island-r1[data-aurora-motion="static"] :is(.aurora-depth-far-mist,.aurora-depth-near-mist){opacity:.22;transform:none}
.reduced .aurora-island-r1 .aurora-depth>span,.lowfx .aurora-island-r1 .aurora-depth>span{animation:none!important;transform:none}
.reduced .aurora-island-r1 :is(.aurora-depth-far-mist,.aurora-depth-near-mist),.lowfx .aurora-island-r1 :is(.aurora-depth-far-mist,.aurora-depth-near-mist){opacity:.22}
`;
write(css,c);
// Permanent real browser regression: reuse the pinned original gate harness,
// retain every error check; no screenshot is taken in the strict scenarios.
let h=read(harness);
h=once(h,"const {chromium,webkit}=require('playwright');","const {chromium,webkit,firefox}=require('playwright');");
h=once(h,'const engines={chromium,webkit};','const engines={chromium,webkit,firefox};');
h=once(h,"Object.keys(engines)","['chromium','webkit']");
h=once(h,"'CQ cinematic intro through the real developer gate in '","'CQ Island R1 full-motion and geometry through the real gate in '");
const anchor="  await scenario('guest, direct player URL, no video requests'";
const end=h.indexOf(anchor);a.ok(end>0&&end<12000);h=h.slice(0,end);
h+=String.raw`
  async function seed(page,quality='balanced',motion='off'){
   await page.evaluate(({key,quality,motion})=>{
    const save=window.CQ.fresh(42);
    save.settings.music=false;save.settings.effects=false;save.settings.quality=quality;save.settings.reducedMotion=motion;
    save.visitedIntro=true;save.currentCountry='IS';
    if(!window.CQ.save(localStorage,save,key))throw Error('R1 seed save rejected');
   },{key:progress,quality,motion});
   await page.reload();await page.locator('#intro #resume').click();
   await page.locator('#scene').waitFor();
   await page.waitForFunction(()=>document.getElementById('village')?.naturalWidth>0);
  }
  const layer='.aurora-depth>span';
  const geometry=page=>page.evaluate(()=>{
   const f=document.getElementById('sceneFrame').getBoundingClientRect();
   const targets=[...document.querySelectorAll('#world .hotspot')].map(e=>{const r=e.getBoundingClientRect();return {id:e.dataset.area,x:+((r.left+r.width/2-f.left)/f.width).toFixed(4),y:+((r.top+r.height/2-f.top)/f.height).toFixed(4),w:Math.round(r.width),h:Math.round(r.height)}});
   return {overflow:document.documentElement.scrollWidth>innerWidth,targets,frame:{w:Math.round(f.width),h:Math.round(f.height)}};
  });
  const appearance=page=>page.locator(layer).evaluateAll(es=>es.map(e=>{const s=getComputedStyle(e);return {name:s.animationName,play:s.animationPlayState,opacity:s.opacity,transform:s.transform,pointer:s.pointerEvents}}));
  const evidence=process.env.CQ_R1_EVIDENCE;
  if(evidence)fs.mkdirSync(evidence,{recursive:true});
  for(const [label,width,height] of [['desktop',1440,900],['tablet',768,1024],['mobile',390,844],['min320',320,640],['tablet-landscape',1024,768],['phone-landscape',844,390]]){
   await scenario('R1 geometry '+label,{viewport:{width,height},hasTouch:label!=='desktop',reducedMotion:'no-preference'},async({page,unlock})=>{
    await unlock();await seed(page);
    await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(300);
    const before=await geometry(page);
    assert.equal(before.overflow,false);assert.equal(before.targets.length,5);
    assert.ok(before.targets.every(x=>x.w>=44&&x.h>=44&&x.x>=0&&x.x<=1&&x.y>=0&&x.y<=1),'targets remain accessible at 100%');
    assert.equal(await page.locator('#zoomStatus').innerText(),'100%');
    const first=await appearance(page);assert.equal(first.length,4);
    assert.ok(first.every(x=>x.name.startsWith('aurora-r1-')&&x.play==='running'&&x.pointer==='none'),'four live decorative layers at 100%');
    await page.waitForTimeout(1000);
    const second=await appearance(page);
    assert.notEqual(first[0].opacity,second[0].opacity,'window light visibly varies');
    assert.notEqual(first[1].opacity,second[1].opacity,'lantern light visibly varies');
    assert.notEqual(first[2].transform,second[2].transform,'far mist drifts independently at 100%');
    assert.notEqual(first[3].transform,second[3].transform,'near mist drifts independently at 100%');
    const after=await geometry(page);
    const delta=before.targets.map((a,i)=>{const b=after.targets[i];return {id:a.id,x:Math.abs(a.x-b.x)*before.frame.w,y:Math.abs(a.y-b.y)*before.frame.h,w:Math.abs(a.w-b.w),h:Math.abs(a.h-b.h),sameId:a.id===b.id}});
    console.log('R1_GEOMETRY_DELTA '+label+' '+JSON.stringify({frameBefore:before.frame,frameAfter:after.frame,delta}));
    assert.equal(after.overflow,false);assert.equal(after.targets.length,before.targets.length);
    assert.ok(Math.abs(before.frame.w-after.frame.w)<=1&&Math.abs(before.frame.h-after.frame.h)<=1,'frame stable within one CSS pixel after font readiness');
    assert.ok(delta.every(x=>x.sameId&&x.x<=.75&&x.y<=.75&&x.w<=1&&x.h<=1),'no game target displacement beyond subpixel quantization: '+JSON.stringify(delta));
    assert.equal(await page.locator('.flake-near').count(),6);
    assert.equal(await page.locator('.flake-far').count(),12);
    const contrast=await page.locator('#accessAreas').evaluate(e=>{
      function lum(c){let rgb=c.match(/[\d.]+/g).slice(0,3).map(Number).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4});return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2]}
      const s=getComputedStyle(e),a=lum(s.borderTopColor),b=lum(s.backgroundColor);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)
    });
    assert.ok(contrast>=3,'alternative controls boundary contrast '+contrast);
    await page.locator('.h-window').click();await page.locator('#frostGrid').waitFor();
    if(label==='desktop'){
     for(let i=0;i<12;i++)await page.locator('#frostGrid [data-cell="'+i+'"]').press('Enter');
     await page.locator('#detailContinue').click();
     assert.equal(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).checkpoints.IS.payload.window,progress),true);
     await page.locator('#pause').click();await page.locator('#resumePlay').waitFor();
     assert.equal(await page.locator('#scene').getAttribute('data-aurora-motion'),'paused');
     assert.equal(await page.locator('.cq-motion:not([hidden])').count(),0);
     assert.notEqual(await page.locator('#snow').evaluate(e=>getComputedStyle(e).display),'none');
     assert.equal(await page.locator('.flake-near').first().evaluate(e=>getComputedStyle(e).animationPlayState),'paused');
     const frozen=await appearance(page);assert.ok(frozen.every(x=>x.play==='paused'));
     await page.waitForTimeout(350);assert.deepEqual(await appearance(page),frozen,'pause freezes existing frame');
     await page.locator('#resumePlay').click();assert.equal(await page.locator('#scene').getAttribute('data-aurora-motion'),'full');
     await page.waitForTimeout(350);assert.notDeepEqual(await appearance(page),frozen);
     await page.locator('nav [data-go="atlas"]').click();await page.locator('#atlas').waitFor();
     assert.equal(await page.locator('#scene').getAttribute('data-aurora-motion'),'idle');
     assert.equal(await page.locator('.aurora-depth').evaluate(e=>getComputedStyle(e).display),'none');
     assert.ok((await appearance(page)).every(x=>x.name==='none'));
    }
    if(evidence)fs.writeFileSync(path.join(evidence,name+'-'+label+'.json'),JSON.stringify({before,first,second,contrast},null,2));
    console.log('R1_PASS '+name+' '+label+' geometry, independent motion, input, contrast='+contrast.toFixed(2));
   });
  }
  for(const [label,quality,motion] of [['reduced','balanced','on'],['performance','performance','off']]){
   await scenario('R1 '+label+' stable fallback',{viewport:{width:390,height:844},hasTouch:true},async({page,unlock})=>{
    await unlock();await seed(page,quality,motion);
    assert.equal(await page.locator('#scene').getAttribute('data-aurora-motion'),'static');
    assert.equal(await page.locator('.cq-motion:not([hidden])').count(),0);
    assert.equal(await page.locator('#snow').evaluate(e=>getComputedStyle(e).display),'none');
    const first=await appearance(page);assert.equal(first.length,4);assert.ok(first.every(x=>x.name==='none'));
    await page.waitForTimeout(350);assert.deepEqual(await appearance(page),first);
    await page.locator('.h-window').click();await page.locator('#frostGrid').waitFor();
    console.log('R1_PASS '+name+' '+label+' static artwork and playable clue');
   });
  }
 });
}
`;
const test='language-skills-hub/tests/christmas-quest-island-r1.browser.test.cjs';
a.equal(fs.existsSync(path.join(root,test)),false);write(test,h);
let w=read(ci);
w=once(w,"      - 'language-skills-hub/tests/christmas-quest-intro*.cjs'","      - 'language-skills-hub/tests/christmas-quest-intro*.cjs'\n      - 'language-skills-hub/tests/christmas-quest-island*.cjs'");
w=once(w,'timeout-minutes: 10\n    steps:\n      - uses: actions/checkout@v4\n        with:\n          persist-credentials: false','timeout-minutes: 18\n    steps:\n      - uses: actions/checkout@v4\n        with:\n          persist-credentials: false');
w=once(w,'run: node --test language-skills-hub/tests/christmas-quest-intro.browser.test.cjs','run: |\n          node --test language-skills-hub/tests/christmas-quest-intro.browser.test.cjs\n          node --test language-skills-hub/tests/christmas-quest-island-r1.browser.test.cjs');
write(ci,w);
// Registry corrections distinguish archival planning from current evidence.
const registry='docs/christmas-quest/aurora/ASSET_REGISTRY.md';
let reg=read(registry);
reg=once(reg,'Zatím plán. Nejdřív poslechová dávka S01, S03, S04, A1 a I02.','Historický plán, již nahrazen D04/D05. Aktuální stav: D04 zapojena; D05.1 pět aktivních vzorků OWNER PASS, A3 DEFERRED.');
reg=once(reg,'Zatím plán. Před generováním či nahráváním potvrdit zdroj, použití, náklady a evidovat formáty, hlasitost, spouštění, fallback a licenci.','Částečně realizováno: I02 zapojeno v D04. I01 čeká na výběr/poslech v D13-R2; H01 odloženo. Ostatní zdroje, použití a licence potvrdit před integrací.');
reg=once(reg,'Zdrojové stránky všech pěti externích nahrávek byly ověřeny 3. 12. 2026: licence Creative Commons 0 (CC0), náklady 0 Kč. Přímý binární přístup z aktuálního prostředí selhal (DNS); žádné nové MP3 zatím nejsou přidané, zpracování a poslech nejsou doloženy. Následující délky a názvy výstupu jsou návrh realizátora v mezích inventáře, nikoliv naměřené parametry.','HISTORICKÝ ZÁZNAM PŘED D05.1: Zdrojové stránky pěti externích nahrávek byly ověřeny 3. 12. 2026 (CC0, 0 Kč). Tehdy nebyly soubory přidané; tento stav překonán realizací a přejímkou D05.1 níže. Následující tabulka je původní plán, nikoli aktuální naměřené parametry.');
reg+='\n## D13-R3 – upřesnění aktuálního registru\nD04/D05.1 zůstávají byte-identické; A3 DEFERRED, H01 odloženo. R1 používá jen dekorativní CSS vrstvy a stávající obrázky, nevznikají nové binární prostředky. I01 před integrací musí mít konkrétní schválenou nahrávku, doložený původ, licenci a hash. Původní licence filmů, znělky a grafiky zůstávají k doložení; technická kontrola ani přejímka je nenahrazuje. Fyzický Safari a jednotlivé ruční zvukové kontroly zatím otevřeny.\n';
write(registry,reg);
console.log('D13 R1/R3 source overlay PASS; visual-only layered Island, persistent browser regression and registry cleanup.');
