'use strict';
// D05.2 QA only: exercise new D05 events in actual gated browser runtime.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),a=require('node:assert/strict');
const root=fs.realpathSync(process.argv[2]);
const file=path.join(root,'language-skills-hub/tests/christmas-quest-intro.browser.test.cjs');
const original=fs.readFileSync(file,'utf8');
a.equal(crypto.createHash('sha1').update('blob '+Buffer.byteLength(original)+'\0').update(original).digest('hex'),'943e10729f348628a1882c2335c0b0fb27b94e0f');
let s=original;
const once=(x,y)=>{a.equal(s.split(x).length,2,'Unique QA overlay anchor');s=s.replace(x,()=>y);};
const tests=String.raw`
  // QA only; valid isolated saves via real reducers; do not mutate actual product code.
  async function observeD05(page){
   await page.addInitScript(()=>{
    window.d05Played=[];
    document.addEventListener('playing',event=>{
     if(event.target instanceof HTMLAudioElement)window.d05Played.push(event.target.currentSrc.split('/').at(-1));
    },true);
   });
  }
  const cueCount=(page,file)=>page.evaluate(name=>window.d05Played.filter(x=>x===name).length,file.split('/').at(-1));
  const heard=(page,file)=>page.waitForFunction(name=>window.d05Played.includes(name),file.split('/').at(-1));
  async function seedCountry(page,country,music=true,effects=true){
   const last=await page.evaluate(({key,country,music,effects})=>{
    const core=window.CQ,save=core.fresh(42);
    save.settings.music=music;save.settings.effects=effects;
    save.visitedIntro=true;save.currentCountry=country;
    save.completed=core.CHAPTERS.slice(0,core.CHAPTERS.indexOf(country));
    save.artifacts=save.completed.map(countryId=>({countryId,artifactId:core.rules(countryId).artifactId}));
    // A valid historical PH artifact is required for the CO fixture to survive save sanitization.
    if(save.completed.includes('PH')){
     const ph=core.rules('PH');
     let c=ph.reduce(ph.initial(777),{type:'begin',band:'mid',level:'B1'}).checkpoint;
     for(let slot=0;slot<5;slot++)c=ph.reduce(c,{type:'frame',slot}).checkpoint;
     for(let combo=0;combo<243;combo++){
      c.payload.design=Array.from({length:5},(_,i)=>ph.patterns[Math.floor(combo/3**i)%3]);
      if(ph.orderCheck(c))break;
     }
     if(!ph.orderCheck(c))throw Error('Invalid PH fixture pattern');
     const data=ph.sanitizeArtifact(c.payload);
     if(!data)throw Error('Invalid PH fixture artifact');
     save.artifacts.find(x=>x.countryId==='PH').data=data;
    }
    let last=null;
    if(country==='MX'){
     const rules=core.rules(country);
     let c=rules.reduce(rules.initial(777),{type:'begin',band:'mid'}).checkpoint;
     const targets=rules.puzzle(c.seed,'mid').targets;
     for(const object of targets.slice(0,-1))c=rules.reduce(c,{type:'find',object}).checkpoint;
     save.checkpoints.MX=c;last=targets.at(-1);
    }
    if(!core.save(localStorage,save,key))throw Error('D05 seed save rejected');
    const stored=JSON.parse(localStorage.getItem(key));if(stored.currentCountry!==country)throw Error('D05 fixture current country rejected: '+country);
    return last;
   },{key:progress,country,music,effects});
   await page.reload();
   await page.locator('#intro #resume').click();
   await page.locator('#scene').waitFor();
   return last;
  }
  await scenario('D05 QA: real S06 only on first secret, never again on repeated bell, no A3 requests',{reducedMotion:'reduce'},async({page,requests,unlock})=>{
   await observeD05(page);await unlock();await seedIceland(page,true,true);
   const bell=page.locator('.hotspot[data-area="bell"]');
   await bell.click();await bell.click();
   assert.equal(await cueCount(page,files.auroraS06),0);
   await bell.click();await heard(page,files.auroraS06);
   assert.ok(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).eggs.includes('IS_BELL'),progress));
   await page.locator('audio[src$="S06_tajemstvi.mp3"]').waitFor({state:'detached'});
   await bell.click();await page.waitForTimeout(500);
   assert.equal(await cueCount(page,files.auroraS06),1);
   assert.equal(requests.some(url=>url.endsWith(files.auroraA3)),false);
   console.log('D05 PASS S06 first discovery exactly once / no A3');
  });
  await scenario('D05 QA: actual Mexico task S02, A2 ambience, pause/resume, leave',{reducedMotion:'reduce'},async({page,requests,unlock})=>{
   await observeD05(page);await unlock();
   const last=await seedCountry(page,'MX');console.log('D05 QA MX seeded last='+last);
   await page.locator('#mxAccess summary').click();console.log('D05 QA MX opened access list');
   await page.locator('#mxInventory [data-object="'+last+'"]').click();console.log('D05 QA MX clicked target');
   await heard(page,files.auroraS02);console.log('D05 QA MX S02 heard');
   await waitForSound(page,files.auroraA2);console.log('D05 QA MX A2 heard');
   assert.equal(await page.locator('audio[loop]').count(),1);
   await page.locator('#mxPause').click();
   await page.locator('audio').first().waitFor({state:'detached'});
   await page.waitForTimeout(500);assert.equal(await page.locator('audio').count(),0);
   await page.locator('#mxPause').click();console.log('D05 QA MX resume clicked');await waitForSound(page,files.auroraA2);console.log('D05 QA MX A2 resumed');
   assert.equal(await page.locator('audio[loop]').count(),1);
   await page.locator('nav [data-go="atlas"]').click();await waitForSound(page,files.auroraA1);
   assert.equal(await page.locator('audio[src$="A2_teple_prostredi.mp3"]').count(),0);
   assert.equal(requests.some(url=>url.endsWith(files.auroraA3)),false);
   console.log('D05 PASS S02 / A2 / single loop / real pause-resume / leave / no A3');
  });
  await scenario('D05 QA: actual Spain letter, one S07 only',{reducedMotion:'reduce'},async({page,requests,unlock})=>{
   await observeD05(page);await unlock();await seedCountry(page,'ES');
   await page.locator('#esSeal').click();await heard(page,files.auroraS07);
   await page.locator('audio[src$="S07_dopis.mp3"]').waitFor({state:'detached'});
   await page.locator('#esBegin').click();await page.waitForTimeout(500);
   assert.equal(await cueCount(page,files.auroraS07),1);
   assert.equal(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).checkpoints.ES.payload.letterOpen,progress),true);
   assert.equal(requests.some(url=>url.endsWith(files.auroraA3)),false);
   console.log('D05 PASS S07 exact real letter transition / no duplicate');
  });
  await scenario('D05 QA: muted Spain letter no new audio requests',{reducedMotion:'reduce'},async({page,requests,unlock})=>{
   await unlock();await seedCountry(page,'ES',false,false);
   await page.locator('#esSeal').click();await page.waitForTimeout(600);
   assert.equal(requests.some(auroraMedia),false);
   assert.equal(await page.locator('audio').count(),0);
   assert.equal(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).checkpoints.ES.payload.letterOpen,progress),true);
   console.log('D05 PASS mute prevents audio requests without losing progress');
  });
  await scenario('D05 QA: real sandbox CO pause/resume controls parent A2',{reducedMotion:'reduce'},async({page,requests,unlock})=>{
   await unlock();await seedCountry(page,'CO');
   const frame=page.frameLocator('#coArcade');
   await frame.locator('#solo').click();
   await frame.locator('#advance').waitFor();
   await page.waitForTimeout(750);
   await frame.locator('#advance').click();
   await frame.locator('#pause').waitFor();
   await waitForSound(page,files.auroraA2);
   await frame.locator('#pause').click();
   await page.locator('audio').first().waitFor({state:'detached'});
   await page.waitForTimeout(500);assert.equal(await page.locator('audio').count(),0);
   await page.waitForTimeout(750);
   await frame.locator('#advance').click();await waitForSound(page,files.auroraA2);
   assert.equal(await page.locator('audio[loop]').count(),1);
   assert.equal(requests.some(url=>url.endsWith(files.auroraA3)),false);
   console.log('D05 PASS sandbox CO real pause/resume / one A2 / no A3');
  });
`;
const anchor="  await scenario('Aurora Iceland cues, ambience, pause and atlas'";
once(anchor,tests+'\n'+anchor);
once("   await waitForCue(page,files.auroraS04);\n   assert.equal", "   await waitForCue(page,files.auroraS04);\n   await waitForCue(page,files.auroraS05);\n   console.log('D05 PASS S04 followed by S05 in actual Island reward');\n   assert.equal");
// Diagnostic retest: run only added D05 scenarios and the original Island reward
// scenario with S05 assertion. Other original regressions already passed on this SHA.
// Continue after a failed scenario to collect independent evidence, then fail suite.
once('  async function scenario(label,options,exercise){','  const d05Failures=[];\n  async function scenario(label,options,exercise){\n   if(!label.startsWith("D05 QA:")&&!label.startsWith("Aurora Iceland cues"))return;');
once('   }finally{await context.close()}','   }catch(error){const msg=String(error?.message||error).replace(/[A-Za-z0-9+/=]{160,}/g,"[long payload omitted]").split("\\n").slice(0,5).join(" | ").slice(0,390);console.log("D05 QA FAIL "+label+": "+msg);d05Failures.push(label+": "+msg);}finally{await context.close()}');
const end='  });\n });\n}';
a.ok(s.trimEnd().endsWith(end));
s=s.trimEnd().slice(0,-end.length)+end.replace(' });\n}',"  assert.equal(d05Failures.length,0,'D05 targeted scenario failures: '+d05Failures.join('; ').slice(0,400));\n });\n}")+'\n';
const out=path.join(path.dirname(file),'christmas-quest-d05-evidence.browser.test.cjs');
fs.writeFileSync(out,s);console.log('D05 QA overlay: exact original fixture, six targeted checks, separate test only.');
