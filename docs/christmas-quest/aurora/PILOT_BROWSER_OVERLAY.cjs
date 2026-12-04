'use strict';
// Reuse the existing real developer-gate fixture. P0/P2 same browser, viewport,
// scene and quality. Read-only QA outputs; not the Gate A full regression.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),a=require('node:assert/strict');
const root=fs.realpathSync(process.argv[2]);
const file=path.join(root,'language-skills-hub/tests/christmas-quest-intro.browser.test.cjs');
const original=fs.readFileSync(file,'utf8');
a.equal(crypto.createHash('sha1').update('blob '+Buffer.byteLength(original)+'\0').update(original).digest('hex'),'943e10729f348628a1882c2335c0b0fb27b94e0f');
let s=original;
const once=(x,y)=>{a.equal(s.split(x).length,2,'Unique overlay anchor');s=s.replace(x,()=>y)};
once("  async function scenario(label,options,exercise){","  async function scenario(label,options,exercise){\n   if(!label.startsWith('Pilot: '))return;");
const cases=String.raw`
  const phase=process.env.PILOT_PHASE,evidence=process.env.PILOT_EVIDENCE;
  assert.ok(['baseline','pilot'].includes(phase)&&evidence);
  fs.mkdirSync(evidence,{recursive:true});
  async function seedPilot(page,quality='balanced',motion='off'){
   await page.evaluate(({key,quality,motion})=>{
    const core=window.CQ,save=core.fresh(42);
    save.settings.music=false;save.settings.effects=false;save.settings.quality=quality;save.settings.reducedMotion=motion;
    save.visitedIntro=true;save.currentCountry='IS';
    if(!core.save(localStorage,save,key))throw Error('Pilot save rejected');
   },{key:progress,quality,motion});
   await page.reload();await page.locator('#intro #resume').click();
   await page.locator('#scene').waitFor();
   await page.waitForFunction(()=>document.getElementById('village')?.naturalWidth>0);
  }
  // A/B diagnostic on the actual locked-policy game, same viewport and state.
  // Read securitypolicyviolation events directly. No console filtering in the seven certification scenarios.
  if(process.env.PILOT_CSP_DIAGNOSTIC==='1'){
   const context=await browser.newContext({ignoreHTTPSErrors:true,viewport:{width:1440,height:900}});
   try{
    await context.addInitScript(()=>{window.pilotCSP=[];document.addEventListener('securitypolicyviolation',e=>window.pilotCSP.push({directive:e.violatedDirective,effective:e.effectiveDirective,blocked:e.blockedURI,source:e.sourceFile?.slice(0,160),line:e.lineNumber}));});
    const page=await context.newPage(),messages=[];
    page.on('console',m=>{if(/content security policy|violates the following|Refused to apply a stylesheet/i.test(m.text()))messages.push(m.text().slice(0,280))});
    await page.goto(origin+'/control');await page.evaluate(key=>localStorage.setItem(key,'enabled'),gate);
    await page.goto(gameUrl,{waitUntil:'domcontentloaded'});await page.locator('#intro #begin').waitFor();
    await seedPilot(page);
    const drain=async()=>{await page.waitForTimeout(300);const events=await page.evaluate(()=>window.pilotCSP.splice(0));return {events,messages:messages.splice(0)}};
    const before=await drain();
    await page.screenshot({path:path.join(evidence,'csp-animations-allow.png'),fullPage:true,animations:'allow'});
    const allowed=await drain();
    await page.screenshot({path:path.join(evidence,'csp-animations-disabled.png'),fullPage:true,animations:'disabled'});
    const disabled=await drain();
    const evidenceRow={before,allowed,disabled};
    fs.writeFileSync(path.join(evidence,'CSP_AB_DIAGNOSTIC.json'),JSON.stringify(evidenceRow,null,2));
    console.log('PILOT_CSP_AB '+JSON.stringify(evidenceRow).slice(0,2000));
    assert.deepEqual(before.events,[],'no CSP event before screenshot');
    assert.deepEqual(before.messages,[],'no CSP console error before screenshot');
    // Playwright v1.56.1 screenshotter.ts:51-60, :253-257 inserts body {} when
    // shouldToggleStyleSheetToSyncAnimations() is true; wkPage.ts:1225 returns true.
    // Diagnostic contexts only. The seven independent gameplay scenarios below
    // still require zero errors; never ignore CSP violations in them.
    for(const [kind,observed] of [['animations allow',allowed],['animations disabled',disabled]]){
     assert.equal(observed.events.length,1,kind+' reproduces exactly one screenshot injection');
     assert.equal(observed.events[0].effective,'style-src-elem');
     assert.equal(observed.events[0].blocked,'inline');
     assert.equal(observed.messages.length,1);
     assert.match(observed.messages[0],/Refused to apply a stylesheet/);
    }
    const after=await drain();
    assert.deepEqual(after.events,[],'no residual CSP error after screenshot');
    assert.deepEqual(after.messages,[],'no residual console error after screenshot');
    console.log('PILOT_CSP_CAUSE PASS exact Playwright WebKit stylesheet injection reproduced in diagnostic only');
   } finally { await context.close(); }
  }
  for(const [label,width,height] of [['desktop',1440,900],['tablet',768,1024],['mobile',390,844],['min320',320,640],['tablet-landscape',1024,768]]){
   await scenario('Pilot: '+phase+' '+label,{viewport:{width,height},hasTouch:label!=='desktop',reducedMotion:'no-preference'},async({page,requests,unlock})=>{
    const t0=Date.now();await unlock();const gateToButtonMs=Date.now()-t0;
    const nav=await page.evaluate(()=>{const e=performance.getEntriesByType('navigation')[0];return {encoded:e.encodedBodySize,transfer:e.transferSize,decoded:e.decodedBodySize}});
    await seedPilot(page);
    const geometry=await page.evaluate(()=>{
     const scene=document.querySelector('#scene'),f=document.querySelector('#sceneFrame').getBoundingClientRect(),h=document.querySelector('.h-window').getBoundingClientRect();
     return {overflow:document.documentElement.scrollWidth>innerWidth,frameWidth:Math.round(f.width),frameHeight:Math.round(f.height),windowX:+((h.left+h.width/2-f.left)/f.width).toFixed(3),windowY:+((h.top+h.height/2-f.top)/f.height).toFixed(3),windowWidth:Math.round(h.width),windowHeight:Math.round(h.height),mode:scene.dataset.auroraMotion||'legacy',snowCount:scene.querySelectorAll('.flake').length};
    });
    assert.equal(geometry.overflow,false,label+' no document horizontal overflow');
    assert.ok(geometry.frameWidth>0&&geometry.frameHeight>0&&geometry.windowWidth>=40&&geometry.windowHeight>=40,'scene and target usable');
    if(phase==='pilot'){assert.equal(geometry.mode,'full');assert.equal(geometry.snowCount,18)}
    // Screenshot capture is a separate instrumented diagnostic, never part of game certification.
    if(process.env.PILOT_CAPTURE==='1'&&['desktop','tablet','mobile'].includes(label))await page.screenshot({path:path.join(evidence,phase+'-'+label+'.png'),fullPage:true,animations:'allow'});
    // Sample active visual scene in the same unthrottled runner. No claims about
    // real school Wi-Fi or the approved throttled mobile/cold-warm budget.
    const metrics=await page.evaluate(()=>new Promise(resolve=>{
     let start=null,last=null,frames=[];function sample(t){if(start===null)start=t;if(last!==null)frames.push(t-last);last=t;
      if(t-start<1800){requestAnimationFrame(sample);return}frames.sort((a,b)=>a-b);resolve({count:frames.length,p95:+frames[Math.min(frames.length-1,Math.ceil(frames.length*.95)-1)].toFixed(2),median:+frames[Math.floor(frames.length/2)].toFixed(2)})}requestAnimationFrame(sample);
    }));
    // Real interaction, do not change game selectors, rules, coordinates or save.
    await page.locator('.h-window').click();await page.locator('#frostGrid').waitFor();
    if(label==='desktop'){for(let i=0;i<12;i++)await page.locator('#frostGrid [data-cell="'+i+'"]').press('Enter');await page.locator('#detailContinue').click();assert.equal(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).checkpoints.IS.payload.window,progress),true)}
    // Other viewport cases end in the real open detail; isolated context is closed by the harness.
    // The test checks the actual app pause button, not an artificial state flag.
    if(label==='desktop'){
     await page.locator('#pause').click();await page.locator('#resumePlay').waitFor();
     if(phase==='pilot'){assert.equal(await page.locator('#scene').getAttribute('data-aurora-motion'),'paused');assert.equal(await page.locator('.cq-motion:not([hidden])').count(),0)}
     await page.locator('#resumePlay').click();
     if(phase==='pilot')assert.equal(await page.locator('#scene').getAttribute('data-aurora-motion'),'full');
     await page.locator('nav [data-go="atlas"]').click();await page.locator('#atlas').waitFor();
     if(phase==='pilot')assert.equal(await page.locator('#scene').getAttribute('data-aurora-motion'),'idle');
    }
    const result={phase,label,width,height,gateToButtonMs,nav,geometry,frameSampleMs:metrics,externalRequests:requests.filter(url=>!url.startsWith(origin+'/')&&!url.startsWith('blob:'+origin+'/')&&!/^(about|data):/.test(url)).length};
    fs.writeFileSync(path.join(evidence,phase+'-'+label+'.json'),JSON.stringify(result,null,2));console.log('PILOT_METRIC '+JSON.stringify(result));
   });
  }
  for(const [label,quality,motion] of [['reduced','balanced','on'],['performance','performance','off']]){
   await scenario('Pilot: '+phase+' '+label,{viewport:{width:390,height:844},hasTouch:true},async({page,unlock})=>{
    await unlock();await seedPilot(page,quality,motion);
    if(phase==='pilot'){
     assert.equal(await page.locator('#scene').getAttribute('data-aurora-motion'),'static');
     assert.equal(await page.locator('.cq-motion:not([hidden])').count(),0);
     assert.equal(await page.locator('#snow').evaluate(x=>getComputedStyle(x).display),'none');
    }
    await page.locator('.h-window').click();await page.locator('#frostGrid').waitFor();
    console.log('PILOT_PASS '+phase+' '+label+' gameplay remains reachable');
   });
  }
`;
const anchor="  await scenario('guest, direct player URL, no video requests'";
once(anchor,cases+'\n'+anchor);
// Diagnostic wrapper only: all seven real scenarios execute and failures stay fatal.
once("  async function scenario(label,options,exercise){\n   if(!label.startsWith('Pilot: '))return;","  const pilotFailures=[];\n  async function scenario(label,options,exercise){\n   if(!label.startsWith('Pilot: '))return;");
once('   }finally{await context.close()}','   }catch(error){const msg=String(error?.message||error).replace(/[A-Za-z0-9+/=]{160,}/g,"[long payload omitted]").split("\\n").slice(0,7).join(" | ").slice(0,600);console.log("PILOT_FAIL "+label+": "+msg);pilotFailures.push(label+": "+msg);}finally{await context.close()}');
const end='  });\n });\n}';
a.ok(s.trimEnd().endsWith(end));
s=s.trimEnd().slice(0,-end.length)+end.replace(' });\n}',"  assert.equal(pilotFailures.length,0,'Pilot scenario failures: '+pilotFailures.join('; ').slice(0,600));\n });\n}")+'\n';
fs.writeFileSync(path.join(path.dirname(file),'christmas-quest-pilot-evidence.browser.test.cjs'),s);
console.log('PILOT fixture generated from pinned gated browser harness.');
