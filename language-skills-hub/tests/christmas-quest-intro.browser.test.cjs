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

  async function scenario(label,options,exercise){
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
   }finally{await context.close()}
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

  await scenario('D30 missing arrival animation falls back to the winter ambience',{},async({context,page,unlock,open,pass})=>{
   await context.route(arrivalMedia,route=>route.fulfill({status:404}));
   await unlock();
   const frame=await open();
   await frame.locator('#start-sound').click();
   await frame.locator('main[data-state=playing]').waitFor();
   await frame.locator('#skip').click();
   await pass();
   await page.waitForFunction(()=>[...document.querySelectorAll('audio[loop]')].some(audio=>
    audio.currentSrc.endsWith('/A1_zimni_prostredi.mp3')&&!audio.paused&&audio.currentTime>0.15));
   assert.equal(await page.locator('#cqAtlasJingle').count(),0);
   assert.ok(await page.locator('#travel').isEnabled());
  });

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
  for(const [locale,heading,soundLabel,skipLabel] of [
   ['es','Antes de empezar el viaje','Continuar con sonido','Saltar introducción'],
   ['de','Bevor die Reise beginnt','Mit Ton weiter','Intro überspringen'],
   ['fr','Avant le départ','Continuer avec le son','Passer l’introduction']
  ])await scenario('D25 localized intro '+locale,{viewport:{width:320,height:740}},async({page,requests,unlock,open,pass})=>{
   await unlock();
   const url=new URL(gameUrl);url.searchParams.set('lang',locale);
   await page.goto(url.href);
   const intro=await open();
   assert.equal(await intro.locator('html').getAttribute('lang'),locale);
   assert.equal(await intro.locator('#gate-title').textContent(),heading);
   assert.equal((await intro.locator('#start-sound').textContent()).trim(),soundLabel);
   const skip=intro.getByRole('button',{name:skipLabel,exact:true});
   const box=await skip.boundingBox();
   assert.ok(box.width>=44&&box.height>=44&&box.x>=0&&box.x+box.width<=320);
   await skip.press('Enter');
   await pass();
   assert.ok(requests.every(url=>!/\.(mp4|webm)(?:\?|$)/.test(url)));
   console.log('CQ_D25_LOCALE_PASS '+locale+' 320px keyboard skip');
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
  await scenario('D17 atlas keeps route locks and resumes without replaying the travel transition',{},async({page,unlock,open,pass})=>{
   await unlock();
   const intro=await open();
   await intro.locator('#gate-skip').click();
   await pass();
   assert.equal(await page.locator('#atlasMeter').evaluate(meter=>meter.value),0);
   assert.equal(await page.locator('#atlasMeter').evaluate(meter=>meter.max),8);
   await page.locator('#chapterList [data-country="MX"]').click();
   await page.locator('#travel').waitFor({state:'hidden'});
   assert.equal(await page.locator('#chapterList [data-country="MX"]').getAttribute('aria-pressed'),'true');
   await page.locator('#chapterList [data-country="IS"]').click();
   await page.locator('#travel').click();
   await page.locator('#skipCinema').click();
   await page.locator('#scene').waitFor();
   await page.locator('nav [data-go="atlas"]').click();
   await pass();
   await page.locator('#travel').click();
   await page.locator('#scene').waitFor();
   await page.locator('#cinema').waitFor({state:'hidden'});
   assert.deepEqual(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).artifacts,progress),[]);
   console.log('CQ_D17_PASS locked chapters, first travel skip and direct resume');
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
   assert.equal(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).artifacts[0].countryId,progress),'IS');
   await page.locator('#rewardClose').click();
   await page.locator('nav [data-go="atlas"]').click();
   assert.equal(await page.locator('#atlasMeter').evaluate(meter=>meter.value),1);
   assert.ok((await page.locator('#atlasNextPath').getAttribute('d')).includes('Q'));
   assert.equal(await page.locator('#chapterList [data-country="MX"]').getAttribute('aria-pressed'),'true');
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
 });
}

for(const name of (process.env.CQ_INTRO_ENGINE?[process.env.CQ_INTRO_ENGINE]:Object.keys(engines))){
 test('CQ shared vocabulary persists from the real LSH catalog in '+name,{timeout:90000},async t=>{
  const http=require('node:http');
  const hubRoot=path.join(repo,'language-skills-hub');
  const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript',
   '.json':'application/json','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml','.mp3':'audio/mpeg'};
  const server=http.createServer((request,response)=>{
   const pathname=new URL(request.url,'http://127.0.0.1').pathname;
   const file=path.resolve(repo,'.'+pathname);
   if(!file.startsWith(hubRoot+path.sep)){response.writeHead(404).end();return}
   fs.readFile(file,(error,bytes)=>{
    if(error){response.writeHead(404).end();return}
    response.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream',
     'Cache-Control':'no-store','Content-Length':bytes.length}).end(bytes);
   });
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>{server.closeAllConnections();server.close()});
  const launch={headless:true};
  if(name==='chromium'&&process.env.CQ_CHROMIUM_PATH)launch.executablePath=process.env.CQ_CHROMIUM_PATH;
  const browser=await engines[name].launch(launch);
  t.after(()=>browser.close());
  const context=await browser.newContext({reducedMotion:'reduce',viewport:{width:390,height:844}});
  const catalog=await context.newPage();
  const origin='http://127.0.0.1:'+server.address().port;
  await catalog.goto(origin+'/language-skills-hub/index.html?skill=konverzace&lang=en&level=B1');
  await catalog.evaluate(key=>localStorage.setItem(key,'enabled'),gate);
  const entry=catalog.locator('a.action.primary[href*="konverzace/christmas-quest/index.html"]').first();
  const [game]=await Promise.all([context.waitForEvent('page'),entry.click()]);
  await game.locator('#intro #begin').click();
  await game.locator('#travel').click();
  await game.locator('#scene').getByRole('button',{name:'My Vocabulary'}).click();
  const row=game.locator('#vocabList .vocab-row').first();
  const word=(await row.locator('b').textContent()).trim();
  assert.ok(word,'The Island journal supplied a vocabulary item');
  const save=row.getByRole('button',{name:'Save word'});
  await save.click();
  await game.getByText('Saved in this browser.',{exact:true}).waitFor();
  await game.locator('#vocabLink').click();
  await game.waitForURL(/\/slovnicek\/index\.html/);
  const saved=game.locator('.word-row').filter({has:game.getByText(word,{exact:true})});
  await saved.waitFor();
  await game.reload();
  await saved.waitFor();
  assert.equal(await saved.count(),1);
  console.log('CQ_VOCAB_PASS '+name+' catalog → Island → IndexedDB → shared vocabulary after reload');
 });
}
