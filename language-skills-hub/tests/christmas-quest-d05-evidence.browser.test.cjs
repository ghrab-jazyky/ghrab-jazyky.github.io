'use strict';

const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const https=require('node:https');
const {execFileSync}=require('node:child_process');
const {chromium,webkit}=require('playwright');
const {files}=require('../../tools/cq-intro-release.cjs');

const repo=path.resolve(__dirname,'../..');
const gate='lsh:temporary-test-lock:developer:v1';
const progress='lsh.cq.progress.v3';
const frameSelector='#cqVideoIntro iframe';
const arrivalMedia=/\/atlas-arrival-v1\.(?:mp4|webm)$/;
const routes={
 ['/'+files.game]:['text/html; charset=utf-8',fs.readFileSync(path.join(repo,files.game))],
 ['/'+files.player]:['text/html; charset=utf-8',fs.readFileSync(path.join(repo,files.player))],
 ['/'+files.mp4]:['video/mp4',fs.readFileSync(path.join(repo,files.mp4))],
 ['/'+files.webm]:['video/webm',fs.readFileSync(path.join(repo,files.webm))],
 ['/'+files.finaleMp4]:['video/mp4',fs.readFileSync(path.join(repo,files.finaleMp4))],
 ['/'+files.finaleWebm]:['video/webm',fs.readFileSync(path.join(repo,files.finaleWebm))],
 ['/'+files.parolAtlasMp4]:['video/mp4',fs.readFileSync(path.join(repo,files.parolAtlasMp4))],
 ['/'+files.parolAtlasWebm]:['video/webm',fs.readFileSync(path.join(repo,files.parolAtlasWebm))],
 ['/'+files.atlasArrival]:['video/mp4',fs.readFileSync(path.join(repo,files.atlasArrival))],
 ['/'+files.atlasArrivalWebm]:['video/webm',fs.readFileSync(path.join(repo,files.atlasArrivalWebm))],
 ['/'+files.introAudioPrime]:['audio/mpeg',fs.readFileSync(path.join(repo,files.introAudioPrime))],
 ...Object.fromEntries(
  [files.auroraS01,files.auroraS03,files.auroraS04,files.auroraA1,files.auroraI02,files.auroraI01,files.auroraS02,files.auroraS05,files.auroraS06,files.auroraS07,files.auroraA2,files.auroraA3]
   .map(file=>['/'+file,['audio/mpeg',fs.readFileSync(path.join(repo,file))]])
 ),
 ...Object.fromEntries(Object.entries(files).filter(([id])=>id.startsWith('modImage_')).map(([,file])=>[
  '/'+file,[{'.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'}[path.extname(file)],fs.readFileSync(path.join(repo,file))]
 ])),
 '/control':['text/html','<!doctype html><title>Control tab</title>']
};

function serve(req,res){
 const pathname=new URL(req.url,'https://127.0.0.1').pathname;
 if(!routes[pathname]){res.writeHead(404).end();return}
 const [type,body]=routes[pathname];
 const bytes=Buffer.isBuffer(body)?body:Buffer.from(body);
 const headers={'Content-Type':type,'Cache-Control':'no-store','Content-Length':bytes.length};
 const range=req.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
 if(type.startsWith('video/')||type.startsWith('audio/')){
  headers['Accept-Ranges']='bytes';
  if(range){
   const start=Number(range[1]),end=Math.min(Number(range[2]||bytes.length-1),bytes.length-1);
   res.writeHead(206,{...headers,'Content-Range':`bytes ${start}-${end}/${bytes.length}`,'Content-Length':end-start+1});
   res.end(bytes.subarray(start,end+1));
   return;
  }
 }
 res.writeHead(200,headers).end(bytes);
}

const engines={chromium,webkit};
for(const name of (process.env.CQ_INTRO_ENGINE?[process.env.CQ_INTRO_ENGINE]:Object.keys(engines))){
 test('CQ cinematic intro through the real developer gate in '+name,{timeout:name==='webkit'?360000:240000},async t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'cq-intro-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const key=path.join(dir,'key.pem'),cert=path.join(dir,'cert.pem');
  execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-days','1','-subj','/CN=localhost','-keyout',key,'-out',cert],{stdio:'ignore'});
  const server=https.createServer({key:fs.readFileSync(key),cert:fs.readFileSync(cert)},serve);
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>{server.closeAllConnections();server.close()});
  const origin='https://127.0.0.1:'+server.address().port;
  const gameUrl=origin+'/'+files.game+'?lang=en&level=B1&zamek=1&practice=1';
  const launch={headless:true};
  if(name==='chromium'&&process.env.CQ_CHROMIUM_PATH)launch.executablePath=process.env.CQ_CHROMIUM_PATH;
  const browser=await engines[name].launch(launch);
  t.after(()=>browser.close());

  const d05Failures=[];
  async function scenario(label,options,exercise){
   if(!label.startsWith("D05 QA:")&&!label.startsWith("Aurora Iceland cues"))return;
   const context=await browser.newContext({ignoreHTTPSErrors:true,...options});
   try{
    const page=await context.newPage(),requests=[],errors=[];
    page.setDefaultTimeout(15000);
    page.setDefaultNavigationTimeout(30000);
    page.on('request',req=>requests.push(req.url()));
    page.on('response',response=>{
     if(response.url().includes('/christmas-quest/media/images/')&&response.status()>=400)errors.push('Missing modular image: '+new URL(response.url()).pathname);
    });
    page.on('pageerror',error=>errors.push(error.message));
    page.on('console',message=>{
     if(/content security policy|violates the following/i.test(message.text()))errors.push(message.text());
    });
    const pass=()=>page.locator('#atlas').waitFor();
    const unlock=async()=>{
     await page.goto(origin+'/control');
     await page.evaluate(key=>localStorage.setItem(key,'enabled'),gate);
     await page.goto(gameUrl,{waitUntil:'domcontentloaded'});
     await page.locator('#intro #begin').waitFor();
    };
    const open=async()=>{
     await page.locator('#intro #begin').click();
     const frame=page.frameLocator(frameSelector);
     await frame.locator('#start-sound').waitFor();
     return frame;
    };
    await exercise({context,page,requests,unlock,open,pass});
    assert.ok(requests.every(url=>!url.endsWith('/atlas-jingle-v1.mp3')),label+' retired standalone media');
    assert.deepEqual(errors,[],label+' browser errors');
    // WebKit reports media-control resources as same-origin blob URLs.
    const external=requests.filter(url=>!url.startsWith(origin+'/')&&!url.startsWith('blob:'+origin+'/')&&!/^(about|data):/.test(url));
    assert.deepEqual(external,[],label+' external requests');
    console.log('PASS '+name+' '+label);
   }catch(error){const msg=String(error?.message||error).replace(/[A-Za-z0-9+/=]{160,}/g,"[long payload omitted]").split("\n").slice(0,5).join(" | ").slice(0,390);console.log("D05 QA FAIL "+label+": "+msg);d05Failures.push(label+": "+msg);}finally{await context.close()}
  }

  await scenario('guest, direct player URL, no video requests',{},async({page,requests})=>{
   await page.goto(gameUrl,{waitUntil:'domcontentloaded'});
   await page.locator('#cqDeveloperNotice').waitFor();
   assert.equal(await page.evaluate(()=>typeof window.CQ),'undefined');
   assert.equal(await page.locator(frameSelector).count(),0);
   assert.ok(requests.every(url=>!url.includes('intro-v1.2')&&!url.includes('/christmas-quest/audio/')));
   assert.ok(requests.every(url=>!url.includes('/christmas-quest/media/images/')),'Locked game must not fetch modular images');
   await page.goto(origin+'/'+files.player);
   assert.equal(await page.locator('#cq-intro').isVisible(),false);
   assert.ok(requests.every(url=>!/\.(mp4|webm)$/.test(url)));
  });
  await scenario('JavaScript disabled', {javaScriptEnabled:false},async({page,requests})=>{
   await page.goto(gameUrl,{waitUntil:'domcontentloaded'});
   await page.locator('#cqDeveloperNotice').waitFor();
   assert.ok(requests.every(url=>!url.includes('intro-v1.2')));
  });
  await scenario('storage unavailable',{},async({context,page,requests})=>{
   await context.addInitScript(()=>{Object.defineProperty(window,'localStorage',{get(){throw Error('Storage disabled')}})});
   await page.goto(gameUrl,{waitUntil:'domcontentloaded'});
   await page.locator('#cqDeveloperNotice').waitFor();
   assert.equal(await page.evaluate(()=>typeof window.CQ),'undefined');
   assert.ok(requests.every(url=>!url.includes('intro-v1.2')));
  });

  async function checkLayout(frame){
   const controls=await frame.locator('#cinematic-controls button').evaluateAll(buttons=>
    buttons.filter(button=>!button.hidden&&button.getClientRects().length).map(button=>{
     const {left,right,top,bottom}=button.getBoundingClientRect();
     return {id:button.id,left,right,top,bottom,width:innerWidth};
    }));
   assert.ok(controls.length>=3,JSON.stringify(controls));
   for(const [index,box] of controls.entries()){
    assert.ok(box.left>=0&&box.right<=box.width,JSON.stringify(box));
    for(const other of controls.slice(index+1)){
     const overlap=box.left<other.right&&box.right>other.left&&box.top<other.bottom&&box.bottom>other.top;
     assert.equal(overlap,false,`${box.id} overlaps ${other.id}`);
    }
   }
  }

  async function checkGameSound(page,music,effects){
   const settings=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).settings,progress);
   assert.deepEqual([settings.music,settings.effects],[music,effects]);
   for(const [key,value] of [['music',music],['effects',effects]]){
    const button=page.locator(`#graphicsConfig [data-setting="${key}"][data-value="${value}"]`);
    assert.equal(await button.getAttribute('aria-pressed'),'true');
   }
  }
  async function seedGameSound(page,music,effects){
   await page.evaluate(({key,music,effects})=>{
    const save=JSON.parse(localStorage.getItem(key));
    Object.assign(save.settings,{music,effects});
    if(!window.CQ.save(localStorage,save,key))throw Error('Could not write sound fixture');
   },{key:progress,music,effects});
   await page.reload();
  }

  await scenario('modular images decode in the unlocked game and cinematic player',{},async({page,requests,unlock,open})=>{
   await unlock();
   await page.waitForFunction(()=>Array.from(document.querySelectorAll('img')).some(img=>img.currentSrc.includes('/media/images/')&&img.complete&&img.naturalWidth>0));
   const frame=await open();
   for(const selector of ['.preflight-art img','#first','#final']){
    const img=frame.locator(selector);
    await img.evaluate(async el=>{await el.decode();if(!el.naturalWidth)throw Error('Still did not decode');});
   }
   const first=await frame.locator('#first').getAttribute('src'),preflight=await frame.locator('.preflight-art img').getAttribute('src');
   assert.equal(first,preflight,'Shared original still must have one file identity');
   assert.equal(new Set(requests.filter(url=>url.includes('/media/images/')&&url.endsWith('.jpg'))).size,2,'Two distinct original JPEGs');
   assert.ok(requests.every(url=>!/\.(mp4|webm)$/.test(url)),'Preflight must not fetch video');
  });
  await scenario('1280×500 audible, keyboard, atlas and replay without changing progress',{viewport:{width:1280,height:500}},async({page,requests,unlock,open,pass})=>{
   await unlock();
   const frame=await open();
   const film=frame.locator('#film'),playWithSound=frame.locator('#start-sound');
   assert.equal(await film.evaluate(video=>video.paused&&video.muted),true);
   assert.ok(requests.every(url=>!/\.(mp4|webm)$/.test(url)));
   assert.equal(await frame.locator('#begin').count(),0);
   await film.evaluate(video=>video.addEventListener('ended',()=>{
    parent.postMessage({cqTestIntroEnded:video.currentTime,cqTestIntroDuration:video.duration},'*');
   },{once:true}));
   await page.evaluate(()=>window.addEventListener('message',event=>{
    if(event.source===document.querySelector('#cqVideoIntro iframe')?.contentWindow&&event.data?.cqTestIntroEnded){
     window.cqTestIntroEnd=[event.data.cqTestIntroEnded,event.data.cqTestIntroDuration];
    }
   }));
   await playWithSound.press('Enter');
   await frame.locator('main[data-state=playing]').waitFor();
   assert.equal(await film.evaluate(video=>video.muted),false);
   assert.ok(requests.some(url=>new URL(url).pathname.endsWith('/intro-v1.2.webm')));
   await checkLayout(frame);
   assert.equal(requests.some(url=>arrivalMedia.test(url)),false);
   await page.locator('#cqVideoIntro[data-stage="atlas"]').waitFor({timeout:20000});
   assert.equal(requests.some(url=>arrivalMedia.test(url)),false);
   await pass();
   await page.locator(frameSelector).waitFor({state:'detached'});
   const played=await page.evaluate(()=>window.cqTestIntroEnd);
   assert.ok(played?.[0]>=10&&played[1]<10.1,JSON.stringify(played));
   assert.equal(await page.locator(frameSelector).count(),0);
   await page.waitForFunction(()=>document.querySelector('#cqAtlasJingle')?.currentTime>0.15);
   const arrival=page.locator('#cqAtlasJingle');
   assert.equal(await arrival.evaluate(video=>({
    inline:video instanceof HTMLVideoElement&&video.playsInline,
    inMap:!!video.closest('#atlas .map-frame'),
    pointerEvents:getComputedStyle(video).pointerEvents,
    muted:video.muted
   })).then(data=>JSON.stringify(data)),JSON.stringify({inline:true,inMap:true,pointerEvents:'none',muted:false}));
   await checkGameSound(page,true,true);
   assert.ok(requests.some(url=>arrivalMedia.test(url)));
   await page.locator('#travel').click();
   await page.locator('#cqAtlasJingle').waitFor({state:'detached',timeout:1700});
   await page.locator('#scene').waitFor();
   const playedRequests=requests.filter(url=>arrivalMedia.test(url)).length;
   await page.locator('nav [data-go="atlas"]').click();
   await pass();
   assert.equal(requests.filter(url=>arrivalMedia.test(url)).length,playedRequests);
   assert.equal(await page.locator('#cqAtlasJingle').count(),0);
   assert.equal(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).visitedIntro,progress),true);
   await page.reload();
   await page.locator('#intro #begin').click();
   await pass();
   assert.equal(await page.locator(frameSelector).count(),0);
   await checkGameSound(page,true,true);

   await page.reload();
   const replay=page.getByRole('button',{name:'Play cinematic intro',exact:true});
   const saved=await page.evaluate(key=>localStorage.getItem(key),progress);
   await replay.click();
   await frame.locator('#start-muted').click();
   await frame.locator('main[data-state=playing]').waitFor();
   await frame.locator('#skip').click();
   await pass();
   await checkGameSound(page,true,true);
   assert.equal(requests.filter(url=>arrivalMedia.test(url)).length,playedRequests);
   assert.equal(await page.evaluate(key=>localStorage.getItem(key),progress),saved);
  });

  for(const [label,width,height] of [['phone portrait',390,844],['phone landscape',844,390],['tablet portrait',768,1024]]){
   await scenario(label+' muted, pause, resume and skip',{viewport:{width,height},hasTouch:true},async({page,requests,unlock,open,pass})=>{
    await unlock();
    if(label==='phone portrait')await seedGameSound(page,true,true);
    const frame=await open(),film=frame.locator('#film');
    await frame.locator('#start-muted').tap();
    await frame.locator('main[data-state=playing]').waitFor();
    assert.equal(await film.evaluate(video=>video.muted),true);
    await checkLayout(frame);
    await frame.locator('#play').tap();
    await frame.locator('main[data-state=paused]').waitFor();
    await frame.locator('#play').tap();
    await frame.locator('main[data-state=playing]').waitFor();
    await frame.locator('#skip').tap();
    await pass();
    await checkGameSound(page,false,false);
    assert.equal(await page.locator('#cqAtlasJingle').count(),0);
    assert.equal(requests.some(url=>arrivalMedia.test(url)),false);
   });
  }

  await scenario('preflight skip preserves sound settings without downloading video',{},async({page,requests,unlock,open,pass})=>{
   await unlock();
   await seedGameSound(page,true,false);
   const frame=await open();
   await frame.locator('#gate-skip').click();
   await pass();
   await checkGameSound(page,true,false);
   assert.ok(requests.every(url=>!/\.(mp4|webm)$/.test(url)));
  });
  await scenario('missing media falls back while retaining the sound choice',{},async({context,page,unlock,open,pass})=>{
   await context.route(/intro-v1\.2\.(mp4|webm)(\?|$)/,route=>route.fulfill({status:404}));
   await unlock();
   const frame=await open();
   await frame.locator('#start-sound').click();
   await pass();
   await checkGameSound(page,true,true);
   assert.equal(await page.locator('#cqAtlasJingle').count(),0);
  });
  await scenario('missing player fallback',{},async({context,page,unlock,pass})=>{
   await context.route(/intro-v1\.2\.html(\?|$)/,route=>route.fulfill({status:404}));
   await unlock();
   await page.locator('#intro #begin').click();
   await pass();
  });
  await scenario('reduced motion goes directly to the atlas',{reducedMotion:'reduce'},async({page,requests,unlock,pass})=>{
   await unlock();
   await page.locator('#intro #begin').click();
   await pass();
   assert.ok(requests.every(url=>!url.includes('intro-v1.2')));
  });
  const auroraMedia=url=>new URL(url).pathname.includes('/christmas-quest/audio/');
  async function seedIceland(page,music,effects){
   const puzzle=await page.evaluate(({key,music,effects})=>{
    const core=window.CQ,save=core.fresh(42);
    save.settings.music=music;save.settings.effects=effects;
    save.visitedIntro=true;save.currentCountry='IS';
    if(!core.save(localStorage,save,key))throw Error('Could not write Iceland fixture');
    return core.rules('IS').puzzle(save.checkpoints.IS.seed);
   },{key:progress,music,effects});
   await page.reload();
   await page.locator('#intro #resume').click();
   await page.locator('#scene').waitFor();
   return puzzle;
  }
  async function openFrost(page){
   await page.locator('.h-window').click();
   for(let i=0;i<12;i++)await page.locator('#frostGrid [data-cell="'+i+'"]').press('Enter');
   await page.locator('#detailContinue').waitFor();
  }
  function waitForSound(page,file){
   const basename=file.split('/').at(-1);
   return page.waitForFunction(name=>[...document.querySelectorAll('audio')].some(audio=>
    audio.currentSrc.endsWith('/'+name)&&audio.currentTime>0&&!audio.paused
   ),basename);
  }
  function waitForCue(page,file){
   const basename=file.split('/').at(-1);
   return page.waitForFunction(name=>window.cqTestPlayedCues.has(name),basename);
  }

  // QA only; valid isolated saves via real reducers; do not mutate actual product code.
  async function observeD05(page){
   await page.addInitScript(()=>{
    window.d05Played=[];window.d15Volumes=[];
    document.addEventListener('volumechange',event=>{
     const node=event.target;
     if(node instanceof HTMLAudioElement&&node.loop&&node.currentSrc.endsWith('/A2_teple_prostredi.mp3'))window.d15Volumes.push(node.volume);
    },true);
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
  await scenario('D05 QA: actual Mexico task S02, A2 ambience, pause/resume, leave',{reducedMotion:'reduce',viewport:{width:390,height:844},hasTouch:true},async({page,requests,unlock})=>{
   await observeD05(page);await unlock();
   const last=await seedCountry(page,'MX');console.log('D05 QA MX seeded last='+last);
   const mission=page.locator('.mx-view[data-stage="search"]');
   await mission.waitFor();
   assert.equal(await mission.evaluate(el=>getComputedStyle(el).getPropertyValue('--mx-accent').trim()),'#a5ded0');
   const scene=mission.locator('.mx-scene');
   assert.deepEqual(await scene.evaluate(el=>{
    const overlay=getComputedStyle(el,'::after');
    return [overlay.content!=='none',overlay.pointerEvents,overlay.animationName];
   }),[true,'none','none']);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   await page.locator('#mxAccess summary').click();console.log('D05 QA MX opened access list');
   assert.ok((await page.locator('#mxInventory [data-object="'+last+'"]').boundingBox()).height>=44);
   await page.locator('#mxInventory [data-object="'+last+'"]').click();console.log('D05 QA MX clicked target');
   await heard(page,files.auroraS02);console.log('D05 QA MX S02 heard');
   await page.locator('.mx-view[data-stage="prepare"]').waitFor();
   console.log('CQ_D18_PASS Mexico 390px reduced motion, decorative layer, target size and search-to-prepare');
   await waitForSound(page,files.auroraA2);console.log('D05 QA MX A2 heard');
   await page.waitForFunction(()=>window.d15Volumes.some(v=>v>0&&v<1)&&window.d15Volumes.includes(1));
   assert.equal(await page.locator('audio[src$="A2_teple_prostredi.mp3"]').evaluate(e=>e.volume),1);
   console.log('D15_PASS actual A2 volume ramp to original gain '+JSON.stringify(await page.evaluate(()=>window.d15Volumes.slice(0,15))));
   assert.equal(await page.locator('audio[loop]').count(),1);
   await page.locator('#mxPause').click();
   await page.locator('audio').first().waitFor({state:'detached'});
   await page.waitForTimeout(500);assert.equal(await page.locator('audio').count(),0);
   console.log('D15_PASS pause remains silent beyond envelope deadline');
   await page.locator('#mxPause').click();console.log('D05 QA MX resume clicked');await waitForSound(page,files.auroraA2);console.log('D05 QA MX A2 resumed');
   assert.equal(await page.locator('audio[loop]').count(),1);
   await page.locator('nav [data-go="atlas"]').click();await waitForSound(page,files.auroraA1);
   assert.equal(await page.locator('audio[src$="A2_teple_prostredi.mp3"]').count(),0);
   assert.equal(requests.some(url=>url.endsWith(files.auroraA3)),false);
   console.log('D05 PASS S02 / A2 / single loop / real pause-resume / leave / no A3');
  });
  await scenario('D05 QA: actual Spain letter, one S07 only',{reducedMotion:'reduce',viewport:{width:390,height:844},hasTouch:true},async({page,requests,unlock})=>{
   await observeD05(page);await unlock();await seedCountry(page,'ES');
   const seal=page.locator('#esSeal');
   assert.ok((await seal.boundingBox()).height>=44);
   await seal.focus();
   await seal.press('Enter');
   await heard(page,files.auroraS07);
   const letter=page.locator('#esOpenedLetter');
   await letter.waitFor();
   assert.deepEqual(await letter.evaluate(el=>{
    const css=getComputedStyle(el), art=document.getElementById('esArrivalArt');
    return [css.position,css.overflowY,css.animationName,el.getBoundingClientRect().top>=art.getBoundingClientRect().bottom];
   }),['relative','visible','none',true]);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   assert.ok((await page.locator('#esBegin').boundingBox()).height>=44);
   await page.locator('audio[src$="S07_dopis.mp3"]').waitFor({state:'detached'});
   await page.locator('#esBegin').click();
   await page.locator('.es-view[data-stage="plan"] #esConfirm').waitFor();
   await page.waitForTimeout(500);
   console.log('CQ_D19_PASS Spain 390px letter in page flow, keyboard, reduced motion and route planning');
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
  await scenario('D05 QA: actual Philippines workshop frame and pattern save',{reducedMotion:'reduce',viewport:{width:390,height:844},hasTouch:true},async({page,unlock})=>{
   await unlock();await seedCountry(page,'PH');
   await page.locator('#phBegin').click();
   await page.locator('.ph-view[data-phase="frame"]').waitFor();
   const rays=page.locator('#phFramePoints button');
   assert.equal(await rays.count(),5);
   const targetSizes=await rays.evaluateAll(buttons=>buttons.map(button=>{
    const box=button.getBoundingClientRect();return [box.width,box.height,box.top];
   }));
   assert.ok(targetSizes.every(([width,height,top])=>width>=44&&height>=44&&top===targetSizes[0][2]));
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   await page.locator('#phBamboo').press('Enter');
   assert.equal(await page.locator('#phFrameCount').textContent(),'1 / 5','keyboard fitted first ray');
   // The workshop suppresses pointer events for 550 ms after a stage change.
   await page.waitForTimeout(600);
   for(let slot=1;slot<5;slot++)await rays.nth(slot).tap();
   await page.locator('.ph-view[data-phase="decorate"]').waitFor();
   const preview=page.locator('#phCompactStar');
   await preview.waitFor();
   assert.ok((await preview.boundingBox()).width>=200);
   await preview.locator('svg [id="phCompactAura"]').waitFor({state:'attached'});
   await page.waitForTimeout(600);
   await page.locator('#phPoints [data-ph-slot="0"]').tap();
   assert.equal(await page.locator('#phCovered').textContent(),'1 / 5');
   assert.equal(await preview.locator('[fill="url(#phCompact-dots)"]').count(),1);
   await page.locator('#phPreview').tap();
   assert.equal(await page.locator('#phPreview').getAttribute('aria-pressed'),'true');
   await page.reload();
   await page.locator('#intro #resume').click();
   await page.locator('.ph-view[data-phase="decorate"]').waitFor();
   assert.equal(await page.locator('#phCovered').textContent(),'1 / 5');
   console.log('CQ_D20_PASS Philippines 390px frame, pattern preview, keyboard and resumed decoration');
  });
  await scenario('D05 QA: real sandbox CO pause/resume controls parent A2',{reducedMotion:'reduce',viewport:{width:390,height:844},hasTouch:true},async({page,requests,unlock})=>{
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
   const directions=frame.locator('.directions button');
   assert.equal(await directions.count(),4);
   const boxes=await directions.evaluateAll(buttons=>buttons.map(button=>{
    const rect=button.getBoundingClientRect();
    return [rect.width,rect.height,rect.top,rect.right];
   }));
   assert.ok(boxes.every(([width,height,top,right])=>width>=44&&height>=44&&top===boxes[0][2]&&right<=390));
   assert.equal(await frame.locator('html').evaluate(el=>el.scrollWidth<=el.clientWidth),true);
   await frame.locator('#zoom').tap();
   assert.equal(await frame.locator('#zoom').getAttribute('aria-pressed'),'true');
   await frame.locator('#goalRead').tap();
   await frame.locator('#veil').waitFor();
   assert.match(await frame.locator('#modalTitle').textContent(),/festival route/i);
   assert.ok((await frame.locator('#advance').boundingBox()).height>=44);
   console.log('CQ_D21_PASS Colombia 390px direction targets, focus map and route dialog');
   console.log('D05 PASS sandbox CO real pause/resume / one A2 / no A3');
  });

  await scenario('D05 QA: actual Japan keyboard targets and mobile pause',{reducedMotion:'reduce',viewport:{width:390,height:844},hasTouch:true},async({page,unlock})=>{
   await unlock();await seedCountry(page,'JP');
   const frame=page.frameLocator('#jpArcade');
   await frame.locator('#keyStart').tap();
   await frame.locator('body.in-play').waitFor();
   const tools=frame.locator('.mobile-tools button');
   const boxes=await tools.evaluateAll(buttons=>buttons.map(button=>{
    const rect=button.getBoundingClientRect();return [rect.width,rect.height,rect.top,rect.right];
   }));
   assert.equal(boxes.length,3);
   assert.ok(boxes.every(([width,height,top,right])=>width>=44&&height>=44&&top===boxes[0][2]&&right<=390));
   assert.equal(await frame.locator('html').evaluate(el=>el.scrollWidth<=el.clientWidth),true);
   const target=frame.locator('#keytargets [data-slot="1"]');
   await target.waitFor();
   const targetBox=await target.boundingBox();
   assert.ok(targetBox.height>=44&&targetBox.y>=0&&targetBox.y+targetBox.height<=844);
   await frame.locator('#game').press('1');
   await frame.locator('#score').filter({hasText:/[1-9]/}).waitFor();
   await frame.locator('#mobilePause').tap();
   await frame.locator('#resume').waitFor();
   const pausedTime=await frame.locator('#timer').textContent();
   await page.waitForTimeout(500);
   assert.equal(await frame.locator('#timer').textContent(),pausedTime);
   await frame.locator('#resume').tap();
   await frame.locator('#cover').waitFor({state:'hidden'});
   await frame.locator('#mobileKeys').tap();
   await frame.locator('#keybar').waitFor({state:'hidden'});
   console.log('CQ_D22_PASS Japan 390px mobile controls, keyboard scoring and pause/resume');
  });
  await scenario('D05 QA: actual Australia launcher and optional language bonus',{reducedMotion:'reduce',viewport:{width:390,height:844},hasTouch:true},async({page,unlock})=>{
   await unlock();await seedCountry(page,'AU');
   const frame=page.frameLocator('#auArcade');
   await frame.locator('#action').tap();
   await frame.locator('#overlay').waitFor({state:'hidden'});
   const pause=frame.locator('.ammo #pause'),swap=frame.locator('.ammo #swap');
   assert.equal(await frame.locator('#pause').count(),1);
   const pauseBox=await pause.boundingBox(),swapBox=await swap.boundingBox();
   assert.ok(pauseBox.width>=44&&pauseBox.height>=44&&pauseBox.y>=0&&pauseBox.y+pauseBox.height<844);
   assert.equal(pauseBox.y,swapBox.y);
   assert.equal(await frame.locator('html').evaluate(el=>el.scrollWidth<=el.clientWidth),true);
   const current=await frame.locator('#currentName').textContent(),next=await frame.locator('#nextName').textContent();
   assert.notEqual(current,next);
   await swap.tap();
   assert.equal(await frame.locator('#currentName').textContent(),next);
   assert.equal(await frame.locator('#nextName').textContent(),current);
   await pause.tap();
   await frame.locator('#overlay').waitFor();
   assert.match(await frame.locator('#action').textContent(),/resume/i);
   await frame.locator('#action').tap();
   await frame.locator('#overlay').waitFor({state:'hidden'});
   const answer=frame.getByRole('button',{name:'Summer',exact:true});
   const answerBox=await answer.boundingBox();
   assert.ok(answerBox.height>=44);
   await answer.tap();
   assert.equal(await frame.locator('#score').textContent(),'50');
   assert.equal(await frame.locator('#power').isEnabled(),true);
   console.log('CQ_D23_PASS Australia 390px launcher controls, colour swap, pause/resume and language reward');
  });
  await scenario('D05 QA: actual Ethiopia briefing and route planning',{reducedMotion:'reduce',viewport:{width:390,height:844},hasTouch:true},async({page,unlock})=>{
   await unlock();await seedCountry(page,'ET');
   const frame=page.frameLocator('#etArcade'),primary=frame.locator('#dlgActions button').first();
   await frame.locator('#stepChoice').check();
   await primary.tap();
   await frame.locator('.r9-note').first().waitFor();
   await primary.tap();
   const form=frame.locator('#r9PlanForm');
   await form.waitFor();
   const selects=form.locator('select');
   assert.equal(await selects.count(),3);
   const layout=await frame.locator('html').evaluate(el=>el.scrollWidth<=el.clientWidth);
   assert.equal(layout,true);
   const boxes=await frame.locator('#dlgActions button').evaluateAll(buttons=>buttons.map(button=>{
    const rect=button.getBoundingClientRect();return [rect.width,rect.height,rect.top,rect.right];
   }));
   assert.ok(boxes.every(([width,height,,right])=>width>=44&&height>=44&&right<=390));
   assert.ok(boxes[1][2]>boxes[0][2]);
   const firstChoice=await selects.first().locator('option').nth(1).getAttribute('value');
   await selects.first().selectOption(firstChoice);
   await primary.tap();
   await form.locator('#r9PlanStatus').filter({hasText:/\S/}).waitFor();
   await frame.locator('#dlgActions button').nth(1).tap();
   await frame.locator('.r9-note').first().waitFor();
   await primary.tap();
   await form.waitFor();
   assert.equal(await selects.first().inputValue(),firstChoice);
   console.log('CQ_D24_PASS Ethiopia 390px briefing, route targets, incomplete feedback and draft recovery');
  });
  await scenario('Aurora Iceland cues, ambience, pause and atlas',{reducedMotion:'reduce'},async({page,unlock})=>{
   await page.addInitScript(()=>{
    window.cqTestPlayedCues=new Set();
    document.addEventListener('playing',event=>{
     if(event.target instanceof HTMLAudioElement){
      window.cqTestPlayedCues.add(event.target.currentSrc.split('/').at(-1));
     }
    },true);
   });
   await unlock();
   const puzzle=await seedIceland(page,true,true);
   const ambient=page.locator('audio[loop]');
   await waitForSound(page,files.auroraA1);
   await page.locator('#pause').click();
   await ambient.waitFor({state:'detached'});
   await page.locator('#resumePlay').click();
   await waitForSound(page,files.auroraA1);
   await openFrost(page);
   await waitForCue(page,files.auroraS01);
   await page.locator('#detailContinue').click();
   const tracks=page.locator('#trailLayer');
   await tracks.locator('[data-track="near"]').click();
   await page.locator('#sampleConfirm').click();
   await waitForCue(page,files.auroraS03);
   for(let i=0;i<3;i++){
    await tracks.locator('[data-track="match"]').click();
    await page.locator('#sampleConfirm').click();
    if(i===0)await waitForCue(page,files.auroraI02);
   }
   await page.locator('.h-sled').click();
   for(let i=0;i<3;i++)await page.locator('#ribbonAction').press('Enter');
   for(let i=0;i<(puzzle.dial-puzzle.startDial+4)%4;i++)await page.locator('#turnAction').click();
   await page.locator('#alignAction').click();
   await page.locator('#detailContinue').click();
   await page.locator('.mailbox-marker[data-shape="'+puzzle.target+'"]').click();
   await page.locator('#rewardCollect').click();
   await waitForCue(page,files.auroraS04);
   await waitForCue(page,files.auroraS05);
   console.log('D05 PASS S04 followed by S05 in actual Island reward');
   assert.equal(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).artifacts[0].countryId,progress),'IS');
   await page.locator('#rewardClose').click();
   await page.locator('nav [data-go="atlas"]').click();
   await waitForSound(page,files.auroraA1);
   assert.equal(await ambient.count(),1);
   assert.equal(await page.locator('audio[src$="S04_artefakt.mp3"]').count(),0);
   await page.locator('nav [data-go="settings"]').click();
   await ambient.waitFor({state:'detached'});
   await page.locator('#graphicsConfig [data-setting="music"][data-value="false"]').click();
   await page.locator('#graphicsConfig [data-setting="effects"][data-value="false"]').click();
   await page.locator('#settingsBack').click();
   await page.locator('#atlas').waitFor();
   assert.equal(await page.locator('audio').count(),0);
  });
  await scenario('Aurora muted Iceland progress needs no audio requests',{reducedMotion:'reduce'},async({page,requests,unlock})=>{
   await unlock();
   await seedIceland(page,false,false);
   await openFrost(page);
   assert.equal(requests.some(auroraMedia),false);
  });
  await scenario('Aurora missing ambience and cue preserve feedback and save',{reducedMotion:'reduce'},async({context,page,requests,unlock})=>{
   await context.route(auroraMedia,route=>route.fulfill({status:404}));
   await unlock();
   await Promise.all([page.waitForRequest(request=>request.url().endsWith(files.auroraA1)),seedIceland(page,true,true)]);
   await page.locator('audio[loop]').waitFor({state:'detached'});
   const ambientRequests=()=>requests.filter(url=>url.endsWith(files.auroraA1)).length;
   const failedRequests=ambientRequests();
   await Promise.all([page.waitForRequest(request=>request.url().endsWith(files.auroraS01)),openFrost(page)]);
   await page.locator('audio').first().waitFor({state:'detached'});
   assert.equal(ambientRequests(),failedRequests,'no additional ambience requests after failure');
   assert.equal(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).checkpoints.IS.payload.window,progress),true);
  });
  async function seedParol(page){
   const design=await page.evaluate(key=>{
    const core=window.CQ,save=core.fresh(42),rules=core.rules('PH');
    save.visitedIntro=true;save.currentCountry='PH';
    save.completed=core.CHAPTERS.slice(0,3);
    save.artifacts=save.completed.map(countryId=>({countryId,artifactId:core.rules(countryId).artifactId}));
    let checkpoint=rules.reduce(rules.initial(777),{type:'begin',band:'mid',level:'B1'}).checkpoint;
    for(let slot=0;slot<5;slot++)checkpoint=rules.reduce(checkpoint,{type:'frame',slot}).checkpoint;
    for(let combination=0;combination<243;combination++){
     checkpoint.payload.design=Array.from({length:5},(_,i)=>rules.patterns[Math.floor(combination/3**i)%3]);
     if(rules.orderCheck(checkpoint))break;
    }
    for(const action of [{type:'light'},{type:'hang'},{type:'festivalLight',index:0},{type:'festivalLight',index:1}]){
     const next=rules.reduce(checkpoint,action);
     if(next.result==='stale')throw Error('Invalid parol setup');
     checkpoint=next.checkpoint;
    }
    save.checkpoints.PH=checkpoint;
    if(!core.save(localStorage,save,key))throw Error('Could not write parol fixture');
    return checkpoint.payload.design;
   },progress);
   await page.reload();
   await page.locator('#intro #resume').click();
   return design;
  }
  function parolMedia(url){return /parol-atlas-v1\.(?:mp4|webm)$/.test(url)}
  async function assertColombia(page,design){
   await page.locator('#atlas').waitFor();
   await page.locator('#cqParolAtlas').waitFor({state:'hidden'});
   assert.equal(await page.locator('.route-pin[data-country="CO"]').getAttribute('aria-pressed'),'true');
   assert.equal(await page.locator('#travel').innerText(),'Travel to Colombia');
   const state=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),progress);
   assert.equal(state.artifacts.length,4);
   assert.deepEqual(state.artifacts.find(artifact=>artifact.countryId==='PH').data.design,design);
  }
  await scenario('the third lamp saves the parol, plays the film, and selects Colombia',{},async({page,requests,unlock})=>{
   await unlock();
   const design=await seedParol(page);
   const lamp=page.locator('[data-ph-lamp-button="2"]');
   await lamp.waitFor();
   assert.equal(requests.some(parolMedia),false);
   await lamp.click();
   await page.locator('#cqParolAtlas[data-stage="playing"]').waitFor();
   assert.equal(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).artifacts.length,progress),4);
   await assertColombia(page,design);
   assert.ok(requests.some(parolMedia));
  });
  await scenario('the parol transition skips media under reduced motion',{reducedMotion:'reduce'},async({page,requests,unlock})=>{
   await unlock();
   const design=await seedParol(page);
   await page.locator('[data-ph-lamp-button="2"]').click();
   await assertColombia(page,design);
   assert.equal(requests.some(parolMedia),false);
  });
  await scenario('unavailable parol media still selects Colombia',{},async({context,page,unlock})=>{
   await context.route(/parol-atlas-v1\.(mp4|webm)$/,route=>route.fulfill({status:404}));
   await unlock();
   const design=await seedParol(page);
   await page.locator('[data-ph-lamp-button="2"]').click();
   await assertColombia(page,design);
  });

  async function seedCompletedFinale(page, seen=false, beforeLastRound=false){
   const lastRound=await page.evaluate(({key,seen,beforeLastRound})=>{
    const core=window.CQ;
    const save=core.fresh(42);
    save.visitedIntro=true;
    save.completed=core.CHAPTERS.slice(0,beforeLastRound?7:8);
    save.artifacts=save.completed.map(countryId=>({countryId,artifactId:core.rules(countryId).artifactId,
     ...(countryId==='PH'?{data:{design:['dots','stripes','waves','dots','stripes']}}:{})}));
    if(seen)save.finalesSeen=['grand'];
    let lastRound;
    if(beforeLastRound){
     save.currentCountry='ET';
     const rules=core.rules('ET'),action={lang:'en',level:'B1',mode:'solo'};
     let checkpoint=rules.initial(777);
     for(const [round,score] of [700,1500,2300].entries()){
      const stats={score,hearts:3,fragments:window.CQ_ET_R2.orderFor(777,round),mistakes:0};
      checkpoint=rules.reduce(checkpoint,{type:'start',round}).checkpoint;
      if(round===2){lastRound={type:'finishRound',round,stats};break}
      const result=rules.reduce(checkpoint,{type:'finishRound',round,stats,...action});
      if(result.result!=='ok')throw Error('Invalid finale setup');
      checkpoint=result.checkpoint;
     }
     save.checkpoints.ET=checkpoint;
    }
    if(!core.save(localStorage,save,key))throw Error('Could not write finale fixture');
    return lastRound;
   },{key:progress,seen,beforeLastRound});
   await page.reload();
   if(beforeLastRound)return lastRound;
   await page.locator('#intro #begin').click();
   await page.locator('#atlasFinale').click();
  }
  const finaleMedia=url=>/finale-v1\.(?:mp4|webm)$/.test(url);
  await scenario('the eighth artifact opens the film without a second navigation click',{},async({page,requests,unlock})=>{
   await unlock();
   const lastRound=await seedCompletedFinale(page,false,true);
   await page.evaluate(()=>window.addEventListener('message',event=>{
    const child=document.querySelector('#etArcade');
    if(child&&event.source===child.contentWindow&&event.data?.cqET===true&&event.data.type==='ready')window.etReadyForTest=true;
   }));
   await page.locator('#intro #resume').click();
   await page.waitForFunction(()=>window.etReadyForTest===true);
   assert.equal(requests.some(finaleMedia),false);
   const child=await (await page.locator('#etArcade').elementHandle()).contentFrame();
   await child.evaluate(action=>parent.postMessage({cqET:true,session:1,type:'action',requestId:1,action},'*'),lastRound).catch(error=>{
    if(!/detached|destroyed/i.test(error.message))throw error;
   });
   await page.locator('#cqFinaleFilm').waitFor();
   await page.waitForFunction(()=>document.querySelector('#cqFinaleVideo').currentTime>0.15);
   assert.equal(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).artifacts.length,progress),8);
   await page.locator('#cqFinaleContinue').click();
   assert.equal(await page.locator('#grandArtifacts li').count(),8);
  });
  await scenario('finale autoplays, ends at the collection and can replay without rewriting the save',{},async({page,requests,unlock})=>{
   await unlock();
   assert.equal(requests.some(finaleMedia),false);
   await seedCompletedFinale(page);
   const modal=page.locator('#cqFinaleFilm'),film=page.locator('#cqFinaleVideo');
   await modal.waitFor();
   await page.waitForFunction(()=>document.querySelector('#cqFinaleVideo').currentTime>0.15);
   assert.equal(await film.evaluate(video=>video.muted),true);
   assert.ok(Math.abs(await film.evaluate(video=>video.duration)-9)<0.05);
   assert.ok(requests.some(finaleMedia));
   await modal.waitFor({state:'hidden',timeout:20000});
   assert.equal(await page.locator('#grandArtifacts li').count(),8);
   const saved=await page.evaluate(key=>localStorage.getItem(key),progress);
   assert.deepEqual(JSON.parse(saved).finalesSeen,['grand']);
   await page.locator('#grandFilm').click();
   await modal.waitFor();
   await page.locator('#cqFinaleContinue').click();
   await modal.waitFor({state:'hidden'});
   assert.equal(await page.evaluate(key=>localStorage.getItem(key),progress),saved);
  });
  await scenario('mobile finale skip and missing media preserve the collection',{
   viewport:{width:390,height:844},hasTouch:true
  },async({context,page,unlock})=>{
   await context.route(/finale-v1\.(mp4|webm)$/,route=>route.fulfill({status:404}));
   await unlock();
   await seedCompletedFinale(page);
   await page.getByText('The closing film is unavailable.',{exact:false}).waitFor();
   await page.locator('#cqFinaleContinue').tap();
   await page.locator('#cqFinaleFilm').waitFor({state:'hidden'});
   assert.equal(await page.locator('#grandArtifacts li').count(),8);
  });
  await scenario('previously completed expedition goes directly to keepsakes',{},async({page,requests,unlock})=>{
   await unlock();
   await seedCompletedFinale(page,true);
   await page.locator('#grandArtifacts li').first().waitFor();
   assert.equal(await page.locator('#cqFinaleFilm').isVisible(),false);
   assert.equal(requests.some(finaleMedia),false);
  });

  await scenario('revocation closes player and preserves the save',{},async({context,page,unlock,open})=>{
   await unlock();
   const frame=await open();
   await frame.locator('#start-muted').click();
   await frame.locator('main[data-state=playing]').waitFor();
   const saved=await page.evaluate(key=>localStorage.getItem(key),progress);
   const other=await context.newPage();
   await other.goto(origin+'/control');
   await Promise.all([
    page.waitForEvent('domcontentloaded',{timeout:30000}),
    other.evaluate(key=>localStorage.removeItem(key),gate)
   ]);
   await page.locator('#cqDeveloperNotice').waitFor();
   assert.equal(await page.locator(frameSelector).count(),0);
   assert.equal(await page.evaluate(key=>localStorage.getItem(key),progress),saved);
  });
  assert.equal(d05Failures.length,0,'D05 targeted scenario failures: '+d05Failures.join('; ').slice(0,400));
 });
}
