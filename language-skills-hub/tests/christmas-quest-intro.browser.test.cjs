'use strict';

const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const https=require('node:https');
const {execFileSync}=require('node:child_process');
const {chromium,webkit}=require('playwright');
const {files,auroraAudio}=require('../../tools/cq-intro-release.cjs');

const repo=path.resolve(__dirname,'../..');
const gate='lsh:temporary-test-lock:developer:v1';
const progress='lsh.cq.progress.v3';
const frameSelector='#cqVideoIntro iframe';
const routes={
 ['/'+files.game]:['text/html; charset=utf-8',fs.readFileSync(path.join(repo,files.game))],
 ['/'+files.player]:['text/html; charset=utf-8',fs.readFileSync(path.join(repo,files.player))],
 ['/'+files.mp4]:['video/mp4',fs.readFileSync(path.join(repo,files.mp4))],
 ['/'+files.webm]:['video/webm',fs.readFileSync(path.join(repo,files.webm))],
 ['/'+files.finaleMp4]:['video/mp4',fs.readFileSync(path.join(repo,files.finaleMp4))],
 ['/'+files.finaleWebm]:['video/webm',fs.readFileSync(path.join(repo,files.finaleWebm))],
 ['/'+files.parolAtlasMp4]:['video/mp4',fs.readFileSync(path.join(repo,files.parolAtlasMp4))],
 ['/'+files.parolAtlasWebm]:['video/webm',fs.readFileSync(path.join(repo,files.parolAtlasWebm))],
 ['/'+files.atlasJingle]:['audio/mpeg',fs.readFileSync(path.join(repo,files.atlasJingle))],
 ['/'+files.introAudioPrime]:['audio/mpeg',fs.readFileSync(path.join(repo,files.introAudioPrime))],
 ...Object.fromEntries(Object.values(auroraAudio).map(file=>['/'+file,['audio/mpeg',fs.readFileSync(path.join(repo,file))]])),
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
 // The shared regression shard runs other browser files concurrently.
 // Keep the dedicated workflow within its own job timeout.
 const suiteTimeout=(name==='webkit'?(process.env.CQ_INTRO_ENGINE?16:22):4)*60_000;
 test('CQ cinematic intro through the real session bootstrap in '+name,{timeout:suiteTimeout},async t=>{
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
    page.on('pageerror',error=>errors.push(error.message));
    page.on('console',message=>{
     if(/content security policy|violates the following/i.test(message.text()))errors.push(message.text());
    });
    const pass=()=>page.locator('#atlas').waitFor();
    const loadGame=async({keepRotationPrompt=false}={})=>{
     await page.goto(gameUrl,{waitUntil:'domcontentloaded'});
     await page.locator('#intro #begin').waitFor();
     const rotation=page.locator('#phoneRotation[open] button');
     if(!keepRotationPrompt&&await rotation.isVisible())await rotation.click();
    };
    const open=async()=>{
     await page.locator('#intro #begin').click();
     const frame=page.frameLocator(frameSelector);
     await frame.locator('#start-sound').waitFor();
     return frame;
    };
    await exercise({context,page,requests,loadGame,open,pass});
    assert.deepEqual(errors,[],label+' browser errors');
    // WebKit reports media-control resources as same-origin blob URLs.
    const external=requests.filter(url=>!url.startsWith(origin+'/')&&!url.startsWith('blob:'+origin+'/')&&!/^(about|data):/.test(url));
    assert.deepEqual(external,[],label+' external requests');
    console.log('PASS '+name+' '+label);
   }finally{await context.close()}
  }

  await scenario('the rotation dialog fills the phone and closes after rotating', {
   viewport:{width:375,height:667},hasTouch:true,reducedMotion:'no-preference'
  },async({page,loadGame})=>{
   await loadGame({keepRotationPrompt:true});
   const hint=page.locator('#phoneRotation');
   const icon=hint.locator('.phone-rotation-icon');
   const animation=()=>icon.evaluate(el=>getComputedStyle(el,'::before').animationName);
   const onScreen=el=>el.getBoundingClientRect().bottom<=innerHeight+1;
   assert.equal(await hint.locator('h2').textContent(),'Turn your phone sideways');
   const touch=await page.evaluate(()=>navigator.maxTouchPoints>0||matchMedia('(any-pointer:coarse)').matches);
   if(touch){
    assert.ok(await hint.evaluate(el=>{
     const r=el.getBoundingClientRect();
     const title=el.querySelector('h2').getBoundingClientRect();
     return el.matches(':modal')&&r.top===0&&r.left===0&&r.width>=innerWidth&&r.height>=innerHeight
      &&Math.abs(title.left+title.width/2-innerWidth/2)<2;
    }));
    assert.equal(await animation(),'cq-turn-phone');
    await page.emulateMedia({reducedMotion:'reduce'});
    assert.equal(await animation(),'none');
   }
   await page.setViewportSize({width:667,height:375});
   await hint.waitFor({state:'hidden'});
   await page.waitForFunction(()=>{
    const start=document.querySelector('#begin');
    return matchMedia('(orientation:landscape)').matches
     &&start.getBoundingClientRect().bottom<=innerHeight+1;
   });
   // Exercise the real mobile Full screen button after the portrait prompt.
   const fullscreen=page.locator('#fullscreenToggle');
   const nativeTrial=name==='chromium';
   if(nativeTrial){
    await fullscreen.tap();
    await page.waitForFunction(()=>document.fullscreenElement===document.documentElement);
    assert.equal(await fullscreen.getAttribute('aria-pressed'),'true');
    assert.equal(await page.locator('#intro .hero-art').isVisible(),false);
    assert.ok(await page.locator('#begin').evaluate(onScreen));
    assert.ok(await page.locator('#introConfig').evaluate(onScreen));
    assert.ok(await fullscreen.evaluate(button=>{
     const nav=document.querySelector('header.top nav').getBoundingClientRect();
     const bounds=button.getBoundingClientRect();
     return bounds.top>=nav.top-1&&bounds.bottom<=nav.bottom+1;
    }));
   }
   await page.locator('header.top [data-go="atlas"]').tap();
   await page.locator('#travel').waitFor();
   assert.ok(await page.locator('#travel').evaluate(onScreen));
   assert.ok(await page.locator('#chapterList').evaluate(onScreen));
   await page.waitForFunction(()=>document.scrollingElement.scrollHeight<=innerHeight+1);
   await page.locator('#travel').tap();
   await page.locator('#scene').waitFor();
   if(nativeTrial){
    assert.ok(await page.locator('#sceneFrame').evaluate(onScreen));
    await fullscreen.tap();
    await page.waitForFunction(()=>!document.fullscreenElement);
    assert.equal(await fullscreen.getAttribute('aria-pressed'),'false');
    assert.ok(await page.locator('#sceneFrame').evaluate(onScreen));
   }
   const german=new URL(gameUrl);
   german.searchParams.set('lang','de');
   await page.goto(german.href,{waitUntil:'domcontentloaded'});
   await page.locator('#begin').waitFor();
   assert.ok(await page.locator('#begin').evaluate(onScreen));
   if(nativeTrial){
    await page.setViewportSize({width:768,height:346});
    await fullscreen.tap();
    await page.waitForFunction(()=>document.fullscreenElement===document.documentElement);
    assert.ok(await page.locator('#begin').evaluate(onScreen));
    assert.ok(await page.locator('#introConfig').evaluate(onScreen));
   }
  });

  await scenario('players can dismiss the portrait prompt and retain their choice on reload', {
   viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'
  },async({page,loadGame})=>{
   await loadGame({keepRotationPrompt:true});
   const hint=page.locator('#phoneRotation');
   if(await hint.isVisible()){
    await hint.getByRole('button',{name:'Continue in portrait'}).tap();
    await hint.waitFor({state:'hidden'});
   }
   await page.reload({waitUntil:'domcontentloaded'});
   await page.locator('#begin').waitFor();
   assert.equal(await hint.isVisible(),false);
   await page.locator('header.top [data-go="atlas"]').tap();
   await page.locator('#travel').waitFor();
  });

  await scenario('guest, direct player URL, no video requests',{},async({page,requests})=>{
   await page.goto(gameUrl,{waitUntil:'domcontentloaded'});
   await page.locator('#intro #begin').waitFor();
   assert.equal(await page.locator('.phone-rotation').isVisible(),false);
   assert.equal(await page.locator('html').getAttribute('data-cq-access'),'public');
   assert.equal(await page.evaluate(key=>localStorage.getItem(key),gate),null);
   assert.equal(await page.locator(frameSelector).count(),0);
   assert.ok(requests.every(url=>!url.includes('intro-v1.2')));
   await page.goto(origin+'/'+files.player);
   assert.equal(await page.locator('#cq-intro').isVisible(),false);
   assert.ok(requests.every(url=>!/\.(mp4|webm)$/.test(url)));
  });
  await scenario('JavaScript disabled', {javaScriptEnabled:false},async({page,requests})=>{
   await page.goto(gameUrl,{waitUntil:'domcontentloaded'});
   await page.locator('#cqSessionNotice').waitFor();
   assert.ok(requests.every(url=>!url.includes('intro-v1.2')));
  });
  await scenario('storage unavailable',{},async({context,page,requests})=>{
   await context.addInitScript(()=>{Object.defineProperty(window,'localStorage',{get(){throw Error('Storage disabled')}})});
   await page.goto(gameUrl,{waitUntil:'domcontentloaded'});
   await page.locator('html[data-cq-session="storage"] #cqSessionNotice').waitFor();
   assert.equal(await page.locator('#main').isVisible(),false);
   assert.ok(requests.every(url=>!url.includes('intro-v1.2')));
  });

  for(const enabled of [true,false]){
   await scenario('Aurora Iceland music and effects '+(enabled?'on':'off'),{reducedMotion:'reduce'},async({page,requests,loadGame})=>{
    await page.addInitScript(()=>{
     window.auroraPlayed=[];
     document.addEventListener('playing',event=>{
      if(event.target instanceof HTMLAudioElement)window.auroraPlayed.push(event.target.currentSrc.split('/').at(-1));
     },true);
    });
    await loadGame();
    await page.evaluate(({key,enabled})=>{
     const core=window.CQ,save=core.fresh(42);
     save.currentCountry='IS';
     save.visitedIntro=true;
     save.checkpoints.IS=core.rules('IS').initial(777);
     Object.assign(save.settings,{music:enabled,effects:enabled});
     if(!core.save(localStorage,save,key))throw Error('Could not write Iceland audio fixture');
    },{key:progress,enabled});
    await page.reload({waitUntil:'domcontentloaded'});
    await page.locator('#intro #resume').click();

    const heard=(key,count=1)=>page.waitForFunction(({name,count})=>
     window.auroraPlayed.filter(item=>item===name).length>=count,
    {name:auroraAudio[key].split('/').at(-1),count});
    const bell=page.locator('.hotspot[data-area="bell"]');
    await bell.click();
    if(enabled)await heard('auroraI01');
    await bell.click();
    await bell.click();
    if(enabled)await heard('auroraS06');

    await page.locator('.hotspot[data-area="window"]').click();
    for(let cell=0;cell<12;cell++)await page.locator('#frostGrid [data-cell="'+cell+'"]').press('Enter');
    if(enabled)await heard('auroraS01');
    await page.locator('#detailContinue').click();
    await page.locator('#trailLayer [data-track="match"]').click();
    await page.locator('#sampleConfirm').click();
    if(enabled){
     await heard('auroraI02');
     await heard('auroraA1');
     await page.locator('#pause').click();
     await page.locator('audio[loop]').waitFor({state:'detached'});
     await page.locator('#resumePlay').click();
     await heard('auroraA1',2);
     await page.locator('nav [data-go="atlas"]').click();
     await page.locator('#atlas').waitFor();
     await heard('auroraA1',3);
     assert.equal(await page.locator('audio[loop]').count(),1);
    }else{
     assert.ok(requests.every(url=>!url.includes('/christmas-quest/audio/')));
    }
    assert.equal(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).checkpoints.IS.payload.trail,progress),1);
   });
  }

  await scenario('Mexico stamp plays once when the new passport entry opens',{reducedMotion:'reduce'},async({page,requests,loadGame})=>{
   await page.addInitScript(()=>{
    window.mexicoRewardSounds=[];
    document.addEventListener('playing',event=>{
     if(event.target instanceof HTMLAudioElement)window.mexicoRewardSounds.push({
      src:event.target.currentSrc,
      stampVisible:document.querySelector('#passport:not([hidden]) #stampArt')?.hidden===false
     });
    },true);
   });
   await loadGame();
   await page.evaluate(key=>{
    const core=window.CQ,save=core.fresh(42),rules=core.rules('MX');
    const checkpoint=rules.initial(777);
    const band='mid';
    Object.assign(checkpoint.payload,{band,found:rules.puzzle(777,band).targets,prepared:3,hits:5});
    save.currentCountry='MX';
    save.visitedIntro=true;
    save.settings.effects=true;
    save.completed=['IS'];
    save.artifacts=[{countryId:'IS',artifactId:core.rules('IS').artifactId}];
    save.checkpoints.MX=checkpoint;
    if(!core.save(localStorage,save,key))throw Error('Could not write Mexico reward fixture');
   },progress);
   const saved=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),progress);
   const stampRequests=()=>requests.filter(url=>url.endsWith(auroraAudio.auroraS05)).length;
   await page.reload({waitUntil:'domcontentloaded'});
   await page.locator('#intro #resume').click();
   await page.locator('#mxClaim').click();
   await page.waitForFunction(path=>window.mexicoRewardSounds.some(sound=>sound.src.endsWith(path)),auroraAudio.auroraS04);
   assert.equal(stampRequests(),0);
   assert.deepEqual((await saved()).passportStampsPending,['MX']);
   assert.ok((await saved()).completed.includes('MX'));

   await page.reload({waitUntil:'domcontentloaded'});
   await page.locator('nav [data-go="passport"]').click();
   await page.locator('#passport[data-chapter="MX"] #stampArt').waitFor();
   await page.waitForFunction(path=>window.mexicoRewardSounds.some(sound=>sound.src.endsWith(path)&&sound.stampVisible),auroraAudio.auroraS05);
   assert.equal((await saved()).passportStampsPending,undefined);
   const count=stampRequests();
   await page.locator('nav [data-go="atlas"]').click();
   await page.locator('nav [data-go="passport"]').click();
   await page.locator('#passport[data-chapter="MX"] #stampArt').waitFor();
   assert.equal(stampRequests(),count);
   assert.equal(await page.locator('audio[src$="S05_razitko.mp3"]').count(),0);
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

  await scenario('1280×500 audible, keyboard, atlas and replay without changing progress',{viewport:{width:1280,height:500}},async({page,requests,loadGame,open,pass})=>{
   await loadGame();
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
   assert.equal(requests.some(url=>url.endsWith('/atlas-jingle-v1.mp3')),false);
   await page.locator('#cqVideoIntro[data-stage="atlas"]').waitFor({timeout:20000});
   assert.equal(requests.some(url=>url.endsWith('/atlas-jingle-v1.mp3')),false);
   await pass();
   await page.locator(frameSelector).waitFor({state:'detached'});
   const played=await page.evaluate(()=>window.cqTestIntroEnd);
   assert.ok(played?.[0]>=10&&played[1]<10.1,JSON.stringify(played));
   assert.equal(await page.locator(frameSelector).count(),0);
   await page.waitForFunction(()=>document.querySelector('#cqAtlasJingle')?.currentTime>0.15);
   await checkGameSound(page,true,true);
   assert.ok(requests.some(url=>url.endsWith('/atlas-jingle-v1.mp3')));
   await page.locator('#travel').click();
   await page.locator('#cqAtlasJingle').waitFor({state:'detached',timeout:1700});
   await page.locator('#scene').waitFor();
   const playedRequests=requests.filter(url=>url.endsWith('/atlas-jingle-v1.mp3')).length;
   await page.locator('nav [data-go="atlas"]').click();
   await pass();
   assert.equal(requests.filter(url=>url.endsWith('/atlas-jingle-v1.mp3')).length,playedRequests);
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
   assert.equal(requests.filter(url=>url.endsWith('/atlas-jingle-v1.mp3')).length,playedRequests);
   assert.equal(await page.evaluate(key=>localStorage.getItem(key),progress),saved);
  });

  for(const [label,width,height] of [['phone portrait',390,844],['phone landscape',844,390],['tablet portrait',768,1024]]){
   await scenario(label+' muted, pause, resume and skip',{viewport:{width,height},hasTouch:true},async({page,requests,loadGame,open,pass})=>{
    await loadGame();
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
    assert.equal(requests.some(url=>url.endsWith('/atlas-jingle-v1.mp3')),false);
   });
  }

  await scenario('preflight skip preserves sound settings without downloading video',{},async({page,requests,loadGame,open,pass})=>{
   await loadGame();
   await seedGameSound(page,true,false);
   const frame=await open();
   await frame.locator('#gate-skip').click();
   await pass();
   await checkGameSound(page,true,false);
   assert.ok(requests.every(url=>!/\.(mp4|webm)$/.test(url)));
  });
  await scenario('missing media falls back while retaining the sound choice',{},async({context,page,loadGame,open,pass})=>{
   await context.route(/intro-v1\.2\.(mp4|webm)(\?|$)/,route=>route.fulfill({status:404}));
   await loadGame();
   const frame=await open();
   await frame.locator('#start-sound').click();
   await pass();
   await checkGameSound(page,true,true);
   assert.equal(await page.locator('#cqAtlasJingle').count(),0);
  });
  await scenario('missing player fallback',{},async({context,page,loadGame,pass})=>{
   await context.route(/intro-v1\.2\.html(\?|$)/,route=>route.fulfill({status:404}));
   await loadGame();
   await page.locator('#intro #begin').click();
   await pass();
  });
  await scenario('reduced motion goes directly to the atlas',{reducedMotion:'reduce'},async({page,requests,loadGame,pass})=>{
   await loadGame();
   await page.locator('#intro #begin').click();
   await pass();
   assert.ok(requests.every(url=>!url.includes('intro-v1.2')));
  });
  await scenario('the passport offers no vocabulary button and no link out of the game',{reducedMotion:'reduce'},async({page,loadGame,pass})=>{
   await loadGame();
   await page.locator('#intro #begin').click();
   await pass();
   assert.equal(await page.locator('.statusbar [data-t="edition"]').textContent(),'Christmas Quest');
   assert.equal(await page.locator('footer span').textContent(),'LSH · Christmas Quest');
   // A shared (zamek) link keeps students in the game: no Back to LSH link.
   assert.equal(await page.locator('#exit').isVisible(),false);
   await page.locator('header [data-go="passport"]:visible').first().click();
   await page.locator('#passport:not([hidden])').waitFor();
   // My Vocabulary was removed from play on 15 Dec 2026.
   assert.equal(await page.locator('#passport [data-go="vocab"]').isVisible(),false);
   assert.equal(await page.locator('#vocabLink').isVisible(),false);
  });
  await scenario('reset stays in settings and unsupported fullscreen stays hidden',{
   viewport:{width:360,height:780},reducedMotion:'reduce'
  },async({page,loadGame,pass})=>{
   await page.addInitScript(()=>{
    Object.defineProperty(Element.prototype,'requestFullscreen',{value:undefined});
    Object.defineProperty(Element.prototype,'webkitRequestFullscreen',{value:undefined});
   });
   await loadGame();
   await page.locator('#intro #begin').click();
   await pass();
   assert.equal(await page.locator('#fullscreenToggle').isVisible(),false);
   assert.equal(await page.locator('header [data-t="resetProgress"]').count(),0);
   await page.locator('nav [data-go="settings"]').click();
   await page.locator('#settings #resetAll').click();
   await page.locator('#confirmYes').click();
   await page.locator('#intro #begin').waitFor();
   assert.equal(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).visitedIntro,progress),false);
  });
  for(const [lang,width,height] of [['en',844,390],['de',844,390],['de',667,375]]){
   await scenario('landscape camera and Lumi at '+width+'×'+height+' in '+lang,{
    viewport:{width,height},hasTouch:true,reducedMotion:'reduce'
   },async({page})=>{
    const url=new URL(gameUrl);
    url.searchParams.set('lang',lang);
    const launch=async()=>{
     await page.goto(url.href,{waitUntil:'domcontentloaded'});
     await page.locator('#intro #begin').waitFor();
    };
    await launch();
    for(const id of ['IS','MX']){
     await page.evaluate(({key,id,lang})=>{
      const save=CQ.fresh(42);
      save.language=lang;
      save.visitedIntro=true;
      save.currentCountry=id;
      save.completed=id==='MX'?['IS']:[];
      save.artifacts=save.completed.map(countryId=>({countryId,artifactId:CQ.rules(countryId).artifactId}));
      save.checkpoints[id]=CQ.rules(id).initial(777);
      if(!CQ.save(localStorage,save,key))throw Error('Could not write landscape fixture');
     },{key:progress,id,lang});
     await page.reload({waitUntil:'domcontentloaded'});
     await page.locator('#intro #resume').tap();
     if(id==='MX'){await page.locator('#mxJoin').tap();assert.ok(await page.locator('#mxPreview .mx-word').count()>0);await page.locator('#mxReady').tap();}
     const selectors=id==='IS'?{
      controls:'.camera-controls',zoom:'#zoomStatus',steps:'.case-progress .chapter b',
      hint:'#hint',panel:'.investigation',picture:'#sceneFrame',alternatives:'#accessAreas',feedback:'#lumiText'
     }:{
      controls:'.mx-camera-controls',zoom:'#mxZoom',steps:'.mx-progress small',
      hint:'#mxHint',panel:'#mxSide',picture:'#mxCanvas',alternatives:'#mxAccess',feedback:'#mxLumi'
     };
     assert.equal(await page.locator(selectors.controls).isVisible(),false);
     const checks=await page.evaluate(keys=>{
      const select=selector=>document.querySelector(selector);
      const hint=select(keys.hint).getBoundingClientRect();
      const panel=select(keys.panel).getBoundingClientRect();
      const inside=(inner,outer)=>inner.left>=outer.left-1&&inner.right<=outer.right+1&&inner.top>=outer.top-1&&inner.bottom<=outer.bottom+1;
      const clippedOrSplit=[];
      // Iceland hides its 01-05 step list on landscape phones (15 Dec 2026); check what is shown.
      for(const element of [...document.querySelectorAll(keys.steps)].filter(node=>node.offsetParent)){
       const box=element.getBoundingClientRect();
       const walker=document.createTreeWalker(element,NodeFilter.SHOW_TEXT);
       for(let node=walker.nextNode();node;node=walker.nextNode()){
        for(const word of node.data.matchAll(/\S+/gu)){
         const range=new Range();
         range.setStart(node,word.index);
         range.setEnd(node,word.index+word[0].length);
         const fragments=[...range.getClientRects()];
         if(fragments.length!==1||fragments[0].left<box.left-1||fragments[0].right>box.right+1)clippedOrSplit.push(word[0]);
        }
       }
      }
      return {
       clippedOrSplit,
       hintVisible:inside(hint,panel)&&inside(hint,{left:0,top:0,right:innerWidth,bottom:innerHeight})
        &&select(keys.hint)===document.elementFromPoint(hint.x+hint.width/2,hint.y+hint.height/2)
      };
     },selectors);
     assert.deepEqual(checks,{clippedOrSplit:[],hintVisible:true},id+' '+lang);
     if(id==='MX')assert.ok(await page.locator('#mxSide #mxAccess').count(), 'alternative controls stay in the scrollable side panel');
     const initialHint=await page.locator(selectors.feedback).textContent();
     await page.locator(selectors.hint).tap();
     assert.notEqual(await page.locator(selectors.feedback).textContent(),initialHint);
     const beforeZoom=await page.locator(selectors.zoom).textContent();
     await page.locator(selectors.picture).press('+');
     assert.notEqual(await page.locator(selectors.zoom).textContent(),beforeZoom);
     // Touch screens have no Alternative controls since 15 Dec 2026.
     assert.equal(await page.locator(selectors.alternatives).isVisible(),false);
    }
   });
  }
  const cameraCopy={
   en:['Pinch with two fingers to zoom, then drag to look around.','Hold Ctrl and use the mouse wheel to zoom, then drag to look around.','Zoom buttons:','Alternative controls'],
   es:['Pellizca con dos dedos para ampliar y arrastra para explorar.','Mantén Ctrl y usa la rueda del ratón para ampliar; arrastra para explorar.','Botones de zoom:','Controles alternativos'],
   de:['Mit zwei Fingern zoomen, dann ziehen, um dich umzusehen.','Strg gedrückt halten und mit dem Mausrad zoomen, dann ziehen, um dich umzusehen.','Zoomtasten:','Alternative Bedienung'],
   fr:['Écarte deux doigts pour zoomer, puis fais glisser l’image.','Maintiens Ctrl et utilise la molette pour zoomer, puis fais glisser l’image.','Boutons de zoom :','Commandes alternatives']
  };
  const zoomDevices=[
   ['notebook',1366,768,false],
   ['phone portrait',390,844,true],
   ['phone landscape',844,390,true],
   ['touch board',1920,1080,true]
  ];
  for(const [index,[device,width,height,hasTouch]] of zoomDevices.entries()){
   const languages=hasTouch?[Object.keys(cameraCopy)[index], 'en']:Object.keys(cameraCopy);
   await scenario('scene zoom on '+device,{viewport:{width,height},hasTouch,reducedMotion:'reduce'},async({context,page,loadGame})=>{
    await loadGame();
    const press=locator=>hasTouch?locator.tap():locator.click();
    assert.equal(await page.evaluate(()=>matchMedia('(pointer: coarse)').matches),hasTouch);
    for(const lang of languages){
     const url=new URL(gameUrl);
     url.searchParams.set('lang',lang);
     for(const id of ['IS','MX']){
      await page.evaluate(({key,id,lang})=>{
       const save=CQ.fresh(42);
       save.language=lang;
       save.visitedIntro=true;
       save.currentCountry=id;
       save.completed=id==='MX'?['IS']:[];
       save.artifacts=save.completed.map(countryId=>({countryId,artifactId:CQ.rules(countryId).artifactId}));
       save.checkpoints[id]=CQ.rules(id).initial(777);
       if(!CQ.save(localStorage,save,key))throw Error('Could not write camera fixture');
      },{key:progress,id,lang});
      await page.goto(url.href,{waitUntil:'domcontentloaded'});
      const rotation=page.locator('#phoneRotation[open] button');
      if(await rotation.isVisible())await press(rotation);
      await press(page.locator('#intro #resume'));
      if(id==='MX'){await press(page.locator('#mxJoin'));assert.ok(await page.locator('#mxPreview .mx-word').count()>0);await press(page.locator('#mxReady'));}
      const [scene,tip,zoom,details]=(id==='IS'?
       ['#sceneFrame','#isCameraTip','#zoomStatus','#accessAreas']:
       ['#mxCanvas','#mxCameraTip','#mxZoom','#mxAccess']).map(selector=>page.locator(selector));
      await tip.waitFor();
      const [touch,mouse,buttons,section]=cameraCopy[lang];
      assert.equal(await tip.textContent(),hasTouch?touch:mouse+' '+buttons+' '+section+'.');
      assert.equal(await details.isVisible(),!hasTouch);
      assert.equal(await details.locator('summary').textContent(),section);
      assert.equal(await details.getAttribute('open'),null);
      const zoomLevel=async()=>parseInt(await zoom.textContent(),10);
      assert.equal(await zoomLevel(),100);
      if(!hasTouch){
       const wheel=(deltaY,modifiers={})=>scene.evaluate((el,options)=>{
        const {left,top,width,height}=el.getBoundingClientRect();
        const event=new WheelEvent('wheel',{...options,clientX:left+width/2,clientY:top+height/2,bubbles:true,cancelable:true});
        el.dispatchEvent(event);
        return event.defaultPrevented;
       },{deltaY,...modifiers});
       assert.equal(await wheel(-120),false);
       assert.equal(await wheel(120),false);
       assert.equal(await wheel(-120,{shiftKey:true}),false);
       assert.equal(await zoomLevel(),100);
       if(lang==='en'){
        await scene.hover();
        const scroll=()=>window.scrollY+document.getElementById('main').scrollTop;
        const before=await page.evaluate(scroll);
        await page.mouse.wheel(0,120);
        await page.waitForFunction(value=>window.scrollY+document.getElementById('main').scrollTop>value,before);
        assert.equal(await zoomLevel(),100);
       }
       assert.equal(await wheel(-120,{ctrlKey:true}),true);
       const first=await zoomLevel();
       assert.ok(first>100);
       assert.equal(await wheel(-120),true);
       assert.ok(await zoomLevel()>first);
       assert.equal(await wheel(120),true);
       assert.equal(await zoomLevel(),first);
      }else if(name==='chromium'&&lang==='en'){
       await scene.scrollIntoViewIfNeeded();
       const {x,y,width,height}=await scene.boundingBox();
       const session=await context.newCDPSession(page);
       const touches=spread=>[-spread,spread].map((offset,id)=>({x:Math.round(x+width/2+offset),y:Math.round(y+height/2),id}));
       try{
        await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:touches(25)});
        await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:touches(70)});
        assert.ok(await zoomLevel()>100);
       }finally{
        await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
        await session.detach();
       }
      }
     }
    }
   });
  }
  await scenario('Mexico find-and-seek gives the wide scene priority',{viewport:{width:1920,height:1080},reducedMotion:'reduce'},async({page,loadGame})=>{
   await loadGame();
   await page.evaluate(key=>{
    const core=window.CQ,save=core.fresh(42);
    save.currentCountry='MX';
    save.visitedIntro=true;
    save.completed=['IS'];
    save.artifacts=[{countryId:'IS',artifactId:core.rules('IS').artifactId}];
    save.checkpoints.MX=core.rules('MX').initial(777);
    if(!core.save(localStorage,save,key))throw Error('Could not write Mexico layout fixture');
   },progress);
   await page.reload({waitUntil:'domcontentloaded'});
   await page.locator('#intro #resume').click();
   {await page.locator('#mxJoin').click();assert.ok(await page.locator('#mxPreview .mx-word').count()>0);await page.locator('#mxReady').click();}
   await page.locator('#mxFocus').click();
   const targets=page.locator('#mxSideClues #mxTargets');
   await targets.waitFor();
   assert.equal(await targets.locator('#mxList > *').count(),8);
   await page.waitForFunction(()=>{
    const scene=document.getElementById('mxScene').getBoundingClientRect();
    const available=document.querySelector('.mx-main').clientWidth;
    return scene.width>=1000&&scene.width/available>=.8&&scene.bottom<=innerHeight;
   });
   await page.locator('#mxCanvas').press('+');
   assert.notEqual(await page.locator('#mxZoom').textContent(),'100%');
   await page.locator('#mxCanvas').press('0');
   assert.equal(await page.locator('#mxZoom').textContent(),'100%');
   await page.locator('#mxClues').click();
   assert.equal(await targets.isVisible(),false);
   await page.locator('#mxClues').click();
   await targets.waitFor();
  });

  // Reuse the production gate and real chapter mounts so camera, pixel hit areas,
  // focus and the saved campaign are exercised together.
  for(const [width,height,touch] of [[1440,900,false],[390,844,true],[844,390,true]]){
   await scenario('scene view at '+width+'×'+height,{viewport:{width,height},hasTouch:touch,reducedMotion:'reduce'},async({page,loadGame})=>{
    await loadGame();
    const chapters=[
     {id:'IS',frame:'#sceneFrame',button:'#sceneExpand',clues:'#sceneToolsToggle',hint:'.investigation'},
     {id:'MX',frame:'#mxScene',button:'#mxFocus',clues:'#mxClues',hint:'#mxSide'},
     {id:'ES',frame:'#esMap',button:'#esFocus'},
     {id:'PH',frame:'#phScene',button:'#phFocus'}
    ];
    const saved=()=>page.evaluate(key=>localStorage.getItem(key),progress);
    const press=locator=>touch?locator.tap():locator.click();
    for(const {id,frame,button,clues,hint} of chapters){
     const pairMode=id==='ES'&&touch;
     await page.evaluate(({key,id,pairMode})=>{
      const core=window.CQ,state=core.fresh(42);
      if(pairMode)state.mode='pair';
      state.visitedIntro=true;
      state.currentCountry=id;
      state.completed=core.CHAPTERS.slice(0,core.CHAPTERS.indexOf(id));
      state.artifacts=state.completed.map(countryId=>({countryId,artifactId:core.rules(countryId).artifactId}));
      state.checkpoints[id]=core.rules(id).initial(777);
      if(!core.save(localStorage,state,key))throw Error('Could not write chapter fixture');
     },{key:progress,id,pairMode});
     await page.reload({waitUntil:'domcontentloaded'});
     await press(page.locator('#intro #resume'));
     const icon=page.locator(frame+' > '+button),gameFullscreen=page.locator('#fullscreenToggle');
     await icon.waitFor();
     assert.equal(await icon.getAttribute('aria-label'),'Expand scene',id);
     const bounds=await icon.boundingBox();
     assert.ok(bounds.width>=44&&bounds.height>=44,id+' usable tap target');
     if(height===390){
      const scene=await page.locator(frame).boundingBox();
      assert.ok(scene.y>=0&&scene.y+scene.height<=height+1,id+' scene fits before expanding');
      if(id==='IS')assert.equal(await page.locator('.camera-controls').isVisible(),false);
     }

     const nativeAvailable=await page.evaluate(()=>document.fullscreenEnabled);
     const nativeTrial=!touch&&id==='IS'&&nativeAvailable&&name==='chromium';
     if(nativeTrial){
      await gameFullscreen.click();
      await page.waitForFunction(()=>document.fullscreenElement===document.documentElement);
     }
     const before=await saved();
     await press(icon);
     assert.equal(await icon.getAttribute('aria-pressed'),'true',id);
     assert.equal(await icon.getAttribute('aria-label'),'Exit scene view',id);
     assert.equal(await page.evaluate(()=>!!document.fullscreenElement),nativeTrial,id+' native fullscreen independent');
     if(clues){
      const toggle=page.locator(clues),panel=page.locator(hint);
      if(await toggle.getAttribute('aria-pressed')==='true'||await toggle.innerText()==='Hide clues')await press(toggle);
      assert.equal(await toggle.innerText(),'Show clues',id);
      assert.equal(await panel.isVisible(),false,id);
      await press(toggle);
      await panel.waitFor();
     }
     if(!touch&&id==='IS'){
      await press(icon);
     }else if(!touch){
      await page.keyboard.press('Escape');
      assert.equal(await icon.evaluate(el=>document.activeElement===el),true,id+' focus after Escape');
     }else{
      await press(icon);
     }
     assert.equal(await icon.getAttribute('aria-pressed'),'false',id);
     assert.equal(await page.evaluate(()=>!!document.fullscreenElement),nativeTrial,id+' native fullscreen preserved');
     assert.equal(await page.locator('header.top').evaluate(el=>el.inert),false,id);
     assert.equal(await saved(),before,id+' save unchanged by view changes');
     if(nativeTrial){
      await gameFullscreen.click();
      await page.waitForFunction(()=>!document.fullscreenElement);
     }
     if(pairMode){
      await press(icon);
      await press(page.locator('#esSeal'));
      await press(page.locator('#esBegin'));
      const handoffView=page.locator('.es-top > '+button);
      await handoffView.waitFor();
      assert.equal(await page.locator(frame).isVisible(),false);
      await press(handoffView);
      assert.equal(await handoffView.getAttribute('aria-pressed'),'false');
      await press(page.locator('#esHandoff'));
      await press(page.locator('#esHandoff'));
      await icon.waitFor();
     }
    }
   });
  }

  for(const [width,height,touch] of [[1440,900,false],[390,844,true]]){
   await scenario('current instructions at '+width+'×'+height,{viewport:{width,height},hasTouch:touch,reducedMotion:'reduce'},async({page,loadGame})=>{
    await loadGame();
    const press=locator=>touch?locator.tap():locator.click();
    async function enter(id,pair=false,trailCount=3){
     const expected=await page.evaluate(({key,id,pair,trailCount})=>{
      const core=window.CQ,state=core.fresh(42),rules=core.rules(id);
      state.currentCountry=id;
      state.visitedIntro=true;
      state.mode=pair?'pair':'solo';
      state.completed=core.CHAPTERS.slice(0,core.CHAPTERS.indexOf(id));
      state.artifacts=state.completed.map(countryId=>({countryId,artifactId:core.rules(countryId).artifactId}));
      let checkpoint=rules.initial(777);
      const apply=action=>{
       const next=rules.reduce(checkpoint,action);
       if(next.result==='stale')throw Error('Invalid guidance fixture for '+id);
       checkpoint=next.checkpoint;
      };
      if(id==='IS'){
       for(let cell=0;cell<12;cell++)apply({type:'wipe',cell});
       for(let round=0;round<trailCount;round++)apply({type:'track',mark:'match',round});
       if(checkpoint.stage!==(trailCount===3?'sled':'tracks'))throw Error('Expected the selected Iceland stage');
      }
      if(id==='PH'){
       apply({type:'begin',band:'mid',level:'B1'});
       for(let slot=0;slot<5;slot++)apply({type:'frame',slot});
      }
      state.checkpoints[id]=checkpoint;
      if(!core.save(localStorage,state,key))throw Error('Could not write guidance fixture');
      if(id==='IS')return (rules.puzzle(checkpoint.seed).dial-checkpoint.payload.dial+4)%4;
     },{key:progress,id,pair,trailCount});
     await page.reload({waitUntil:'domcontentloaded'});
     await press(page.locator('#intro #resume'));
     await page.locator('#scene').waitFor();
     return expected;
    }
    const field=page.locator('.field-task');
    const turns=await enter('IS',false,0);
    const sample=page.locator('#sampleDialog');
    const trackClue=field.locator('#trackEvidenceClue');
    for(let round=0;round<3;round++){
     const expected=await trackClue.innerText();
     assert.match(expected,/Here, find the trail with/);
     await press(page.locator('#trailLayer [data-track="match"]'));
     const sampleClue=sample.locator('#trackSampleClue');
     await sampleClue.waitFor();
     assert.equal(await sampleClue.innerText(),expected);
     await press(sample.locator('#sampleConfirm'));
    }
    await sample.waitFor({state:'hidden'});
    assert.match(await field.innerText(),/03\/05 · Hidden symbol\s+Inspect the sled\./i);
    const openSled=()=>press(page.locator('.hotspot[data-area="sled"]'));
    await openSled();
    const dialog=page.locator('#detailDialog');
    const instructions=dialog.locator('#detailInstruction');
    const clue=dialog.locator('#dialNote');
    await clue.waitFor();
    assert.match(await instructions.innerText(),/Slide the ribbon aside/);
    assert.match(await clue.innerText(),/The note asks you to align .+ with the golden marker\./);
    assert.equal(await clue.evaluate(node=>node.previousElementSibling.id),'detailInstruction');
    for(let i=0;i<3;i++)await press(dialog.locator('#ribbonAction'));
    for(let i=0;i<turns;i++)await press(dialog.locator('#turnAction'));
    await press(dialog.locator('#alignAction'));
    await clue.waitFor({state:'hidden'});
    await press(dialog.locator('#detailContinue'));
    await field.locator('#hideoutEvidence').waitFor();
    assert.match(await field.innerText(),/bands?/i);
    await page.locator('#caseNotes #noteA').waitFor();

    const role=page.locator('.scene-grid #rolePanel'),handoff=role.locator('#roleAction');
    await enter('IS',true,0);
    await handoff.waitFor();
    await press(handoff);
    const privateTrack=await role.locator('#roleText').innerText();
    assert.match(privateTrack,/Here, find the trail with/);
    await press(handoff);
    await press(handoff);
    await press(page.locator('#trailLayer [data-track="match"]'));
    assert.equal(await sample.locator('#trackSampleClue').innerText(),'Ask your partner to describe the clue.');
    assert.equal((await sample.innerText()).includes(privateTrack.match(/Here, find the trail with.+/)[0]),false);

    await enter('IS',true);
    await handoff.waitFor();
    await press(handoff);
    const privateText=await role.locator('#roleText').innerText();
    const privateClue=privateText.match(/align .+ with the golden marker\./)?.[0];
    assert.ok(privateClue);
    await press(handoff);
    await press(handoff);
    assert.equal(await role.locator('#roleText').textContent(),'');
    await openSled();
    await clue.waitFor();
    assert.equal(await clue.innerText(),'Ask your partner to describe the clue.');
    assert.equal(await dialog.innerText().then(text=>text.includes(privateClue)),false);

    await enter('MX');
    {await press(page.locator('#mxJoin'));assert.ok(await page.locator('#mxPreview .mx-word').count()>0);await press(page.locator('#mxReady'));}
    if(touch){
     const pause=page.locator('#mxPause');
     assert.ok(await pause.evaluate(button=>button.offsetHeight>=44&&button.offsetWidth<button.parentElement.offsetWidth),'Pause fits its label and remains touch-sized');
    }
    const targets=page.locator((width>1000?'#mxSideClues':'#mxInline')+' #mxTargets');
    await targets.waitFor();
    assert.match(await targets.locator('.mx-current-task').innerText(),/Find the objects on your list/);
    assert.ok(await targets.locator('#mxList > *').count()>0);

    await enter('ES');
    await press(page.locator('#esSeal'));
    await press(page.locator('#esBegin'));
    const dispatch=page.locator('.es-current-task #esPlanDispatch');
    await dispatch.waitFor();
    await press(dispatch);
    const royal=page.locator('#esDispatchDialog[open]');
    await royal.locator('#esDialogList').waitFor();
    assert.ok(await royal.locator('#esDialogList > *').count()>0);

    await enter('PH');
    const workshop=page.locator('.ph-current-task');
    await workshop.locator('#phOrder').waitFor();
    assert.match(await workshop.locator('#phTask').innerText(),/Follow the workshop order/);
    assert.ok(await workshop.locator('#phOrderClues > li').count()>0);
   });
  }

  async function seedParol(page,effects=false){
   const design=await page.evaluate(({key,effects})=>{
    const core=window.CQ,save=core.fresh(42),rules=core.rules('PH');
    save.visitedIntro=true;save.currentCountry='PH';save.settings.effects=effects;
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
   },{key:progress,effects});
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
  async function finishPhilippines(page){
   await page.locator('[data-ph-lamp-button="2"]').click();
   await page.locator('#passport[data-chapter="PH"] #stampArt').waitFor();
   await page.locator('#earned').waitFor();
   assert.equal(await page.locator('#cultureDetails').getAttribute('open'),'');
   assert.ok((await page.locator('#cultureBody').innerText()).trim().length>0);
   assert.equal(await page.locator('#cqParolAtlas').isVisible(),false);
  }
  await scenario('the third lamp opens the Philippines journal and its stamp before the film',{},async({page,requests,loadGame})=>{
   await page.addInitScript(()=>{
    window.parolStampPlayed=[];
    document.addEventListener('playing',event=>{
     if(event.target instanceof HTMLAudioElement&&event.target.currentSrc.endsWith('/S05_razitko.mp3')){
      window.parolStampPlayed.push(document.querySelector('#passport[data-chapter="PH"]:not([hidden]) #stampArt')?.hidden===false);
     }
    },true);
   });
   await loadGame();
   const design=await seedParol(page,true);
   await finishPhilippines(page);
   assert.equal(requests.some(parolMedia),false);
   await page.waitForFunction(()=>window.parolStampPlayed.length===1);
   assert.deepEqual(await page.evaluate(()=>window.parolStampPlayed),[true]);
   assert.equal(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).artifacts.length,progress),4);

   await page.locator('#passTravel').click();
   await page.locator('#cqParolAtlas[data-stage="playing"]').waitFor();
   await assertColombia(page,design);
   assert.ok(requests.some(parolMedia));

   await page.locator('nav [data-go="passport"]').click();
   await page.locator('#passport[data-chapter="PH"] #stampArt').waitFor();
   assert.equal(await page.locator('audio[src$="S05_razitko.mp3"]').count(),0);
   assert.deepEqual(await page.evaluate(()=>window.parolStampPlayed),[true]);
  });
  await scenario('the parol transition skips media under reduced motion',{reducedMotion:'reduce'},async({page,requests,loadGame})=>{
   await loadGame();
   const design=await seedParol(page);
   await finishPhilippines(page);
   await page.locator('#passTravel').press('Enter');
   await assertColombia(page,design);
   assert.equal(requests.some(parolMedia),false);
  });
  await scenario('unavailable parol media still selects Colombia',{},async({context,page,loadGame})=>{
   await context.route(/parol-atlas-v1\.(mp4|webm)$/,route=>route.fulfill({status:404}));
   await loadGame();
   const design=await seedParol(page);
   await finishPhilippines(page);
   await page.locator('#passTravel').press('Enter');
   await assertColombia(page,design);
  });

  async function seedColombia(page,mode,round,lit){
   const checkpoint=await page.evaluate(({key,mode,round,lit})=>{
    const save=CQ.fresh(42);
    save.currentCountry='CO';
    save.visitedIntro=true;
    save.mode=mode;
    save.completed=CQ.CHAPTERS.slice(0,4);
    save.artifacts=save.completed.map(countryId=>({countryId,artifactId:CQ.rules(countryId).artifactId,
     ...(countryId==='PH'?{data:{design:['dots','stripes','waves','dots','stripes']}}:{})}));
    save.checkpoints.CO={seed:777,round,lit,started:true,pace:'step',discoveries:round+1};
    if(!CQ.save(localStorage,save,key))throw Error('Could not write Colombia fixture');
    return save.checkpoints.CO;
   },{key:progress,mode,round,lit});
   await page.reload();
   await page.locator('#intro #resume').click();
   return checkpoint;
  }
  for(const viewport of [{width:1366,height:768},{width:1920,height:1080}]){
   await scenario('Colombia touch board controls fit at '+viewport.width,{
    viewport,hasTouch:true,reducedMotion:'reduce'
   },async({page,loadGame})=>{
    await loadGame();
    await seedColombia(page,'solo',1,1);
    const child=await (await page.locator('#coArcade').elementHandle()).contentFrame();
    await child.locator('#modalRoute').waitFor();
    await child.waitForFunction(()=>performance.now()>=gate);
    await child.locator('#advance').press('Enter');
    await child.locator('#liveRoute').waitFor();
    for(const selector of ['#directionPad','#burst']){
     assert.ok(await child.locator(selector).evaluate(el=>{
      const r=el.getBoundingClientRect();
      return r.width>=44&&r.height>=44&&r.top>=0&&r.left>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1;
     }),selector+' entirely visible');
    }
   });
  }
  for(const mode of ['solo','pair']){
   await scenario('Colombia keeps the route and restarts the district in '+mode,{
    reducedMotion:'reduce',...(mode==='solo'?{viewport:{width:667,height:375},hasTouch:true}:{})
   },async({page,loadGame})=>{
    await loadGame();
    const checkpoint=await seedColombia(page,mode,1,1);

    const game=page.frameLocator('#coArcade');
    const activeFrame=async()=>(await page.locator('#coArcade').elementHandle()).contentFrame();
    const child=await activeFrame();
    const advance=async()=>{
     await (await activeFrame()).waitForFunction(()=>typeof gate==='number'&&performance.now()>=gate);
     await game.locator('#advance').click();
    };
    if(mode==='pair'){
     await game.getByRole('heading',{name:'Pass to Player B'}).waitFor();
     assert.deepEqual(await game.locator('#modalRoute li').allTextContents(),[]);
     await advance();
    }
    await game.locator('#modalRoute').waitFor();
    const route=await game.locator('#modalRoute li').allTextContents();
    assert.equal(new Set(route).size,3);
    await advance();
    if(mode==='pair'){
     assert.deepEqual(await game.locator('#modalRoute li').allTextContents(),[]);
     await advance();
    }
    const current=game.locator('#liveRoute li[aria-current="step"]');
    assert.equal(await game.locator('#count').textContent(),'1 / 3');
    if(mode==='solo'){
     assert.deepEqual(await game.locator('#liveRoute li').allTextContents(),route);
     assert.equal(await current.textContent(),route[1]);
     const panel=game.locator('.objective');
     assert.ok(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
     assert.ok(await game.locator('#burst').evaluate(el=>{
      const burst=el.getBoundingClientRect();
      const board=document.getElementById('board').getBoundingClientRect();
      const pad=document.getElementById('directionPad').getBoundingClientRect();
      return burst.left>=0&&burst.right<=board.left&&board.right<=pad.left
       &&burst.width>=44&&burst.height>=44&&burst.bottom<=innerHeight
       &&Math.abs(burst.bottom-pad.bottom)<=8;
     }), 'Glow burst and the joystick sit at opposite bottom corners without covering the maze');
     assert.ok(await game.locator('#directionPad').evaluate(el=>{
      const pad=el.getBoundingClientRect();
      const bounds=dir=>el.querySelector('[data-dir="'+dir+'"]').getBoundingClientRect();
      const x=rect=>rect.left+rect.width/2;
      const y=rect=>rect.top+rect.height/2;
      return Math.abs(pad.width-pad.height)<1
       &&[1,4].every(dir=>Math.abs(x(bounds(dir))-x(pad))<1)
       &&[2,3].every(dir=>Math.abs(y(bounds(dir))-y(pad))<1);
     }), 'the joystick stays round and all four arrows align with its centre');
     assert.ok(await game.locator('#liveGoal').evaluate(el=>{
      const goal=el.getBoundingClientRect();
      const panel=el.closest('.objective').getBoundingClientRect();
      return goal.top>=panel.top&&goal.bottom<=panel.bottom;
     }), 'the full current clue fits in the short landscape route panel');
     assert.equal(await current.evaluate(el=>getComputedStyle(el.parentElement).display),'flex');
     if(name==='chromium'){
      const pad=game.locator('#directionPad');
      const move=await child.evaluate(()=>{
       const dir=neighbors(player.x,player.y)[0];
       return {dir,x:player.x+DX[dir],y:player.y+DY[dir]};
      });
      const base=await pad.boundingBox();
      const arrow=await pad.locator('[data-dir="'+move.dir+'"]').boundingBox();
      const touch=await page.context().newCDPSession(page);
      await child.waitForFunction(()=>performance.now()>=gate);
      await touch.send('Input.dispatchTouchEvent',{
       type:'touchStart',touchPoints:[{x:base.x+base.width/2,y:base.y+base.height/2}]
      });
      await touch.send('Input.dispatchTouchEvent',{
       type:'touchMove',touchPoints:[{x:arrow.x+arrow.width/2,y:arrow.y+arrow.height/2}]
      });
      await pad.locator('.is-active').waitFor();
      await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      assert.equal(await pad.locator('.is-active').count(),0);
      assert.deepEqual(await child.evaluate(()=>({x:player.x,y:player.y})),{x:move.x,y:move.y});
      await touch.detach();
     }
    }else{
     assert.deepEqual(await game.locator('#liveRoute li').allTextContents(),[]);
    }

    // Put the shadow one legal move away, then trigger a collision using game input.
    const direction=await child.evaluate(()=>{
     const d=neighbors(player.x,player.y)[0];
     enemies[0]=newActor(player.x+DX[d],player.y+DY[d]);
     charge=7;
     return d;
    });
    await child.waitForFunction(()=>performance.now()>=gate);
    if(mode==='solo'){
     const pad=game.locator('#directionPad');
     assert.ok(await pad.evaluate(el=>{
      const padBounds=el.getBoundingClientRect();
      const board=document.getElementById('board').getBoundingClientRect();
      return board.right<=padBounds.left&&padBounds.bottom<=innerHeight+1;
     }), 'the joystick fits beside the board');
     await pad.locator('[data-dir="'+direction+'"]').tap();
     assert.equal(await pad.locator('.is-active').count(),0);
    }else{
     await game.locator('#city').press(['','ArrowUp','ArrowLeft','ArrowRight','ArrowDown'][direction]);
    }
    await game.getByText('A shadow caught you. Light all three faroles again.',{exact:true}).first().waitFor();
    assert.equal(await game.locator('#count').textContent(),'0 / 3');
    assert.equal(await game.locator('#chargeCount').textContent(),'0/8');
    assert.equal(await child.evaluate(()=>player.x===spawn.x&&player.y===spawn.y),true);
    if(mode==='solo')assert.equal(await current.textContent(),route[0]);
    else assert.deepEqual(await game.locator('#liveRoute li').allTextContents(),[]);
    await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).checkpoints.CO.lit===0,progress);
    assert.deepEqual(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).checkpoints.CO,progress),
     {...checkpoint,lit:0});
    if(mode==='solo'){
     await child.waitForFunction(()=>performance.now()>=gate);
     await child.evaluate(()=>{charge=8;updateHUD()});
     await game.locator('#burst').tap();
     assert.equal(await game.locator('#chargeCount').textContent(),'0/8');
     assert.ok(await child.evaluate(()=>protectUntil>worldTime));
    }
    await page.reload();
    await page.locator('#intro #resume').click();
    if(mode==='pair'){
     await game.getByRole('heading',{name:'Pass to Player B'}).waitFor();
     await advance();
    }
    await game.locator('#modalRoute').waitFor();
    assert.deepEqual(await game.locator('#modalRoute li').allTextContents(),route);
    assert.equal(await game.locator('#count').textContent(),'0 / 3');
   });
  }

  for(const viewport of [{width:1920,height:1080},{width:390,height:844}]){
   await scenario('Colombia centers the completion dialog at '+viewport.width+'×'+viewport.height,{
    reducedMotion:'reduce',viewport
   },async({page,loadGame})=>{
    await loadGame();
    await seedColombia(page,'solo',2,2);
    const game=page.frameLocator('#coArcade');
    const child=await (await page.locator('#coArcade').elementHandle()).contentFrame();
    await game.locator('#modalRoute').waitFor();
    if(viewport.width===1920){
     // WebKit rejects native fullscreen for this sandboxed document in CI.
     if(name==='webkit')await child.evaluate(()=>displayMode(true));
     else await game.locator('#fullscreen').click();
    }
    await child.waitForFunction(()=>document.body.classList.contains('immersive')&&performance.now()>=gate);
    // WebKit can stall scrolling a button into view inside this immersive iframe.
    const activate=button=>name==='webkit'?button.press('Enter'):button.click();
    await activate(game.locator('#advance'));
    await child.evaluate(()=>{
     const target=sites[order[2]];
     player.x=target.x;
     player.y=target.y;
     collect();
    });
    const modal=game.locator('#veil.ending #modal');
    await modal.getByRole('heading',{name:'The city is glowing.'}).waitFor();
    const rect=await modal.evaluate(el=>{
     const {x,y,width,height}=el.getBoundingClientRect();
     return {x:x+width/2,y:y+height/2,expectedX:innerWidth/2,expectedY:innerHeight/2};
    });
    assert.ok(Math.abs(rect.x-rect.expectedX)<2,JSON.stringify(rect));
    assert.ok(Math.abs(rect.y-rect.expectedY)<2,JSON.stringify(rect));
    await child.waitForFunction(()=>performance.now()>=gate);
    await activate(game.getByRole('button',{name:'Passport',exact:true}));
    await page.locator('#passport[data-chapter="CO"] #earned').waitFor();
   });
  }

  for(const viewport of [{width:667,height:375},{width:568,height:320}]){
   await scenario('Iceland dialogs fill a landscape phone without scrolling at '+viewport.width+'×'+viewport.height,{
    reducedMotion:'reduce',viewport,hasTouch:true,isMobile:true
   },async({page,loadGame})=>{
    await loadGame();
    // Replays real reducer actions up to the track stage, so sanitize() keeps the checkpoint.
    const puzzle=await page.evaluate(key=>{
     const rules=window.CQ.rules('IS');
     let checkpoint=rules.initial(777);
     for(let cell=0;cell<12;cell++)checkpoint=rules.reduce(checkpoint,{type:'wipe',cell}).checkpoint;
     const save=window.CQ.fresh(42);
     save.visitedIntro=true;save.mode='solo';save.currentCountry='IS';save.checkpoints.IS=checkpoint;
     if(!window.CQ.save(localStorage,save,key))throw Error('Iceland seed failed');
     const q=rules.puzzle(777);
     return {tracks:q.tracks.map(round=>round.findIndex(option=>option.id==='match')),target:q.target};
    },progress);
    await loadGame();
    await page.locator('#intro #resume').click();
    const fills=async id=>{
     const box=await page.locator('#'+id).evaluate(el=>{
      const r=el.getBoundingClientRect();
      const outside=[...el.querySelectorAll('h2,p,button,img')].filter(node=>node.getClientRects().length&&!node.closest('details:not([open])')&&!node.closest('.sled-detail')).filter(node=>{const b=node.getBoundingClientRect();return b.top<-1||b.bottom>innerHeight+1}).map(node=>node.id||node.tagName);
      return {open:el.open,x:r.x,y:r.y,width:r.width,height:r.height,scroll:el.scrollHeight-el.clientHeight,outside,vw:innerWidth,vh:innerHeight};
     });
     assert.ok(box.open&&box.x===0&&box.y===0&&Math.abs(box.width-box.vw)<1&&Math.abs(box.height-box.vh)<1,id+' fills the screen '+JSON.stringify(box));
     assert.ok(box.scroll<=1,id+' does not scroll '+JSON.stringify(box));
     assert.deepEqual(box.outside,[],id+' keeps every element on screen');
    };
    for(const [round,index] of puzzle.tracks.entries()){
     await page.locator('.trail-marker').nth(index).click();
     if(round===0)await fills('sampleDialog');
     await page.locator('#sampleConfirm').click();
    }
    await page.locator('.hotspot[data-area="sled"]').click();
    await fills('detailDialog');
    for(let i=0;i<3;i++)await page.locator('#ribbonAction').click();
    await fills('detailDialog');
    for(let i=0;i<4&&!(await page.locator('#detailContinue').isVisible());i++){
     await page.locator('#alignAction').click();
     if(!(await page.locator('#detailContinue').isVisible()))await page.locator('#turnAction').click();
    }
    await page.locator('#detailContinue').click();
    await page.locator('.mailbox-marker[data-shape="'+puzzle.target+'"]').first().click();
    await fills('rewardDialog');
    await page.locator('#rewardCollect').click();
    await fills('rewardDialog');
   });
   await scenario('Traveller’s passport fits a landscape phone without scrolling at '+viewport.width+'×'+viewport.height,{
    reducedMotion:'reduce',viewport,hasTouch:true,isMobile:true
   },async({page,loadGame})=>{
    for(const current of ['MX','ET']){
     await loadGame();
     await page.evaluate(({key,current})=>{
      const core=window.CQ,save=core.fresh(42);
      save.visitedIntro=true;save.mode='solo';
      save.completed=core.CHAPTERS.slice(0,core.CHAPTERS.indexOf(current));
      save.artifacts=save.completed.map(countryId=>({countryId,artifactId:core.rules(countryId).artifactId,...(countryId==='PH'?{data:{design:['dots','stripes','waves','dots','stripes']}}:{})}));
      save.currentCountry=current;save.checkpoints[current]=core.rules(current).initial(777);
      if(!core.save(localStorage,save,key))throw Error('Passport seed failed');
     },{key:progress,current});
     await loadGame();
     await page.locator('#intro #resume').click();
     // The compact in-chapter bar hides the top navigation on phones; use the app's own nav button.
     await page.locator('header.top [data-go="passport"]').evaluate(button=>button.click());
     await page.locator('#passport:not([hidden]) #earned:not([hidden])').waitFor();
     const layout=await page.evaluate(()=>{
      const view=document.querySelector('#passport'),page=document.scrollingElement;
      const outside=[...view.querySelectorAll('h1,h2,h3,p,button,img,summary')].filter(node=>node.getClientRects().length&&!node.closest('details:not([open])>:not(summary)')).filter(node=>{const b=node.getBoundingClientRect();return b.top<-1||b.bottom>innerHeight+1||b.right>innerWidth+1}).map(node=>node.id||node.tagName);
      const clipped=[...view.querySelectorAll('#passportReveal,.paper')].filter(node=>node.scrollHeight-node.clientHeight>1).map(node=>node.id||node.className);
      return {scroll:page.scrollHeight-innerHeight,outside,clipped,tabs:!document.querySelector('#passportChapters').hidden};
     });
     assert.equal(layout.tabs,current==='ET','chapter tabs appear once several chapters are complete');
     assert.ok(layout.scroll<=1,'passport page does not scroll '+current+' '+JSON.stringify(layout));
     assert.deepEqual(layout.outside,[],'passport keeps every element on screen '+current);
     assert.deepEqual(layout.clipped,[],'passport story text is not clipped '+current);
    }
   });
   await scenario('Parent chapters fit a landscape phone while playing at '+viewport.width+'×'+viewport.height,{
    reducedMotion:'reduce',viewport,hasTouch:true,isMobile:true
   },async({page,loadGame})=>{
    // One busy stage per chapter, reached through the real reducers so sanitize() keeps it.
    const stages={
     IS:{picture:'#sceneFrame',controls:'#trailEvidence'},
     MX:{picture:'#mxScene',controls:'#mxTargets'},
     ES:{picture:'#esMap',controls:'#esControls'},
     PH:{picture:'#phScene',controls:'#phControls'}
    };
    // A1-A2 picture choices in Mexico and the royal dispatch letters in Spain stay on one screen.
    await loadGame();
    await page.evaluate(key=>{
     const core=window.CQ,save=core.fresh(42),checkpoint=core.rules('MX').initial(777);
     Object.assign(checkpoint.payload,{band:'low',seconds:90,found:core.rules('MX').puzzle(777,'low').targets});
     save.visitedIntro=true;save.mode='solo';save.currentCountry='MX';save.completed=['IS'];
     save.artifacts=[{countryId:'IS',artifactId:core.rules('IS').artifactId}];save.checkpoints.MX=checkpoint;
     if(!core.save(localStorage,save,key))throw Error('Mexico picture-choice seed failed');
    },progress);
    await page.goto(gameUrl.replace('level=B1','level=A2'),{waitUntil:'domcontentloaded'});
    await page.locator('#intro #begin').waitFor();
    if(await page.locator('#phoneRotation[open] button').isVisible())await page.locator('#phoneRotation[open] button').click();
    await page.locator('#intro #resume').click();
    await page.locator('#mxPrepChoices button img').first().waitFor();
    const choices=await page.locator('#mxPrepChoices button').evaluateAll(buttons=>buttons.map(button=>{const b=button.getBoundingClientRect();return {top:b.top,bottom:b.bottom,vh:innerHeight}}));
    assert.ok(choices.length===3&&choices.every(choice=>choice.top>=-1&&choice.bottom<=choice.vh+1),'Mexico picture choices are all on screen '+JSON.stringify(choices));
    await loadGame();
    await page.evaluate(key=>{
     const core=window.CQ,save=core.fresh(42),rules=core.rules('ES');
     let checkpoint=rules.initial(777);
     checkpoint=rules.reduce(checkpoint,{type:'openLetter'}).checkpoint;
     checkpoint=rules.reduce(checkpoint,{type:'begin',band:'low'}).checkpoint;
     save.visitedIntro=true;save.mode='solo';save.currentCountry='ES';save.completed=core.CHAPTERS.slice(0,core.CHAPTERS.indexOf('ES'));
     save.artifacts=save.completed.map(countryId=>({countryId,artifactId:core.rules(countryId).artifactId}));save.checkpoints.ES=checkpoint;
     if(!core.save(localStorage,save,key))throw Error('Spain dispatch seed failed');
    },progress);
    await loadGame();
    await page.locator('#intro #resume').click();
    await page.locator('#esPlanDispatch').click();
    await page.locator('#esDispatchDialog[open] .es-letter').first().waitFor();
    const dispatch=await page.evaluate(()=>{const dialog=document.querySelector('#esDispatchDialog'),box=dialog.getBoundingClientRect();
     const outside=[...dialog.querySelectorAll('b,span,small,button')].filter(node=>{const b=node.getBoundingClientRect();return b.bottom>innerHeight+1||b.top<-1||b.right>innerWidth+1}).length;
     return {box:[box.left,box.top,box.width,box.height],scroll:dialog.scrollHeight-dialog.clientHeight,letters:[...dialog.querySelectorAll('.es-letter')].map(letter=>letter.scrollHeight-letter.clientHeight),outside,vw:innerWidth,vh:innerHeight};
    });
    assert.ok(Math.abs(dispatch.box[2]-dispatch.vw)<=1&&Math.abs(dispatch.box[3]-dispatch.vh)<=1&&dispatch.scroll<=1&&dispatch.outside===0&&dispatch.letters.every(extra=>extra<=1),'royal dispatch fills the phone without scrolling '+JSON.stringify(dispatch));
    await loadGame();
    await page.evaluate(key=>{
     const core=window.CQ,save=core.fresh(42),rules=core.rules('ES');
     const checkpoint=rules.reduce(rules.initial(777),{type:'openLetter'}).checkpoint;
     save.visitedIntro=true;save.mode='solo';save.currentCountry='ES';save.completed=core.CHAPTERS.slice(0,core.CHAPTERS.indexOf('ES'));
     save.artifacts=save.completed.map(countryId=>({countryId,artifactId:core.rules(countryId).artifactId}));save.checkpoints.ES=checkpoint;
     if(!core.save(localStorage,save,key))throw Error('Spain letter seed failed');
    },progress);
    await loadGame();
    await page.locator('#intro #resume').click();
    await page.locator('#esOpenedLetter:not([hidden])').waitFor();
    const letter=await page.evaluate(()=>{const rect=selector=>{const b=document.querySelector(selector).getBoundingClientRect();return [b.top,b.bottom,b.right]};
     return {scroll:document.scrollingElement.scrollHeight-innerHeight,letter:rect('#esOpenedLetter'),begin:rect('#esBegin'),vw:innerWidth,vh:innerHeight};
    });
    assert.ok(letter.scroll<=1&&letter.letter[0]>=-1&&letter.letter[1]<=letter.vh+1&&letter.begin[1]<=letter.vh+1&&letter.begin[2]<=letter.vw+1,'opened royal letter stays on screen '+JSON.stringify(letter));
    for(const [country,check] of Object.entries(stages)){
     await loadGame();
     await page.evaluate(({key,country})=>{
      const core=window.CQ,save=core.fresh(42),rules=core.rules(country);
      let checkpoint=rules.initial(777);
      const run=action=>{checkpoint=rules.reduce(checkpoint,action).checkpoint};
      if(country==='IS')for(let cell=0;cell<12;cell++)run({type:'wipe',cell});
      if(country==='MX'){checkpoint.payload.band='mid';checkpoint.payload.seconds=90}
      if(country==='ES'){run({type:'openLetter'});run({type:'begin',band:'mid'})}
      if(country==='PH'){run({type:'begin',band:'mid',level:'B1'});for(let slot=0;slot<5;slot++)run({type:'frame',slot})}
      save.visitedIntro=true;save.mode='solo';save.currentCountry=country;
      save.completed=core.CHAPTERS.slice(0,core.CHAPTERS.indexOf(country));
      save.artifacts=save.completed.map(countryId=>({countryId,artifactId:core.rules(countryId).artifactId}));
      save.checkpoints[country]=checkpoint;
      if(!core.save(localStorage,save,key))throw Error(country+' play seed failed');
     },{key:progress,country});
     await loadGame();
     await page.locator('#intro #resume').click();
     await page.locator('#scene:not([hidden]) '+check.controls+':not([hidden])').waitFor();
     const layout=await page.evaluate(check=>{
      const rect=selector=>{const b=document.querySelector(selector).getBoundingClientRect();return {top:b.top,bottom:b.bottom,left:b.left,right:b.right,height:b.height}};
      return {scroll:document.scrollingElement.scrollHeight-innerHeight,picture:rect(check.picture),controls:rect(check.controls),vw:innerWidth,vh:innerHeight};
     },check);
     assert.ok(layout.scroll<=1,country+' play screen does not scroll '+JSON.stringify(layout));
     assert.ok(layout.picture.top>=-1&&layout.picture.bottom<=layout.vh+1&&layout.picture.right<=layout.vw+1,country+' picture stays on screen '+JSON.stringify(layout));
     assert.ok(layout.picture.height>=100,country+' picture keeps a usable size '+JSON.stringify(layout));
     assert.ok(layout.controls.top>=-1&&layout.controls.top<layout.vh-40&&layout.controls.left>=layout.picture.right-1,country+' controls start beside the picture '+JSON.stringify(layout));
    }
   });
   await scenario('Chapter completion screens fit a landscape phone without scrolling at '+viewport.width+'×'+viewport.height,{
    reducedMotion:'reduce',viewport,hasTouch:true,isMobile:true
   },async({page,loadGame})=>{
    const fits=async(frame,label,root)=>{
     const layout=await frame.evaluate(root=>{
      const scope=document.querySelector(root)||document.body;
      const outside=[...scope.querySelectorAll('h1,h2,h3,p,button,img,select')].filter(node=>node.getClientRects().length&&getComputedStyle(node).visibility!=='hidden'&&!node.closest('[hidden],details:not([open])>:not(summary)')).filter(node=>{const b=node.getBoundingClientRect();return b.width>0&&(b.top<-1||b.bottom>innerHeight+1||b.left<-1||b.right>innerWidth+1)}).map(node=>node.id||node.className||node.tagName);
      const boxes=[...scope.querySelectorAll('#modal,.cover-panel')].filter(node=>node.getClientRects().length).map(node=>node.scrollHeight-node.clientHeight).filter(extra=>extra>1);
      return {scroll:document.scrollingElement.scrollHeight-innerHeight,outside,boxes};
     },root);
     assert.ok(layout.scroll<=1,label+' does not scroll '+JSON.stringify(layout));
     assert.deepEqual(layout.outside,[],label+' keeps every element on screen');
     assert.deepEqual(layout.boxes,[],label+' card does not scroll');
    };
    // Chapter bridge after every destination before the last one.
    for(const done of ['IS','PH','AU']){
     await loadGame();
     await page.evaluate(({key,done})=>{
      const core=window.CQ,save=core.fresh(42),index=core.CHAPTERS.indexOf(done),next=core.CHAPTERS[index+1];
      save.visitedIntro=true;save.mode='solo';save.completed=core.CHAPTERS.slice(0,index+1);
      save.artifacts=save.completed.map(countryId=>({countryId,artifactId:core.rules(countryId).artifactId,...(countryId==='PH'?{data:{design:['dots','stripes','waves','dots','stripes']}}:{})}));
      save.finalesSeen=[...save.completed];save.currentCountry=next;save.checkpoints[next]=core.rules(next).initial(777);
      if(!core.save(localStorage,save,key))throw Error('Bridge seed failed');
     },{key:progress,done});
     await loadGame();
     await page.locator('#intro #resume').click();
     await page.locator('#atlasFinale').evaluate(button=>button.click());
     await page.locator('#cqChapterBridge:not([hidden]) #bridgeContinue:not([hidden])').waitFor();
     await fits(page.mainFrame(),'chapter bridge after '+done,'#finale');
    }
    // Grand finale.
    await seedCompletedFinale(page,true);
    await page.locator('#grandFinale:not([hidden]) #grandArtifacts li:nth-child(8)').waitFor();
    await fits(page.mainFrame(),'grand finale','#finale');
    // Mexico reveal before and after collecting the keepsake.
    await loadGame();
    await page.evaluate(key=>{
     const core=window.CQ,save=core.fresh(42),rules=core.rules('MX'),checkpoint=rules.initial(777);
     Object.assign(checkpoint.payload,{band:'mid',found:rules.puzzle(777,'mid').targets,prepared:3,hits:5});
     save.visitedIntro=true;save.mode='solo';save.currentCountry='MX';save.completed=['IS'];
     save.artifacts=[{countryId:'IS',artifactId:core.rules('IS').artifactId}];save.checkpoints.MX=checkpoint;
     if(!core.save(localStorage,save,key))throw Error('Mexico seed failed');
    },progress);
    await loadGame();
    await page.locator('#intro #resume').click();
    await page.locator('#mxClaim').waitFor();
    await fits(page.mainFrame(),'Mexico reveal','#scene');
    await page.locator('#mxClaim').click();
    await page.locator('#scene[data-stage="complete"]').waitFor();
    await fits(page.mainFrame(),'Mexico keepsake','#scene');
    // Colombia completion card.
    await loadGame();
    await seedColombia(page,'solo',2,2);
    const colombia=page.frameLocator('#coArcade');
    const coChild=await (await page.locator('#coArcade').elementHandle()).contentFrame();
    await colombia.locator('#modalRoute').waitFor();
    await coChild.waitForFunction(()=>performance.now()>=gate);
    await colombia.locator('#advance').click();
    await coChild.evaluate(()=>{const target=sites[order[2]];player.x=target.x;player.y=target.y;collect()});
    await colombia.locator('#veil.ending #modal').waitFor();
    await fits(coChild,'Colombia completion','#veil');
    // Japan result card. Below 640 px Japan keeps its stacked phone layout, which this check does not cover.
    if(viewport.width<640)return;
    const fixture=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures/cq-jp5b-completed-pair.json'),'utf8'));
    fixture.checkpoints.JP.rounds.pop();fixture.currentCountry='JP';
    fixture.completed=fixture.completed.filter(id=>id!=='JP');fixture.artifacts=fixture.artifacts.filter(item=>item.countryId!=='JP');
    await loadGame();
    await page.evaluate(({fixture,key})=>{if(!CQ.save(localStorage,CQ.sanitize(fixture),key))throw Error('Japan seed failed')},{fixture,key:progress});
    await loadGame();
    await page.locator('#intro #resume').click();
    const japan=page.frameLocator('#jpArcade');
    await japan.locator('#go').waitFor();
    const jpChild=await (await page.locator('#jpArcade').elementHandle()).contentFrame();
    await fits(jpChild,'Japan briefing','#cover');
    await japan.locator('#go').click();
    await jpChild.evaluate(()=>{const required=rounds[ri].counts;counts=[...required];correct+=required.reduce((total,count)=>total+count,0);score+=2400;complete()});
    await japan.locator('#jpContinue:enabled').waitFor();
    await fits(jpChild,'Japan result','#cover');
   });
  }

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
      if(round===2){lastRound={type:'finishRound',round,stats:{...stats,fragments:[...stats.fragments].reverse()}};break}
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
  await scenario('Ethiopia opens the maze from its intro and accepts an out-of-order fragment',{
   reducedMotion:'reduce',viewport:{width:390,height:844},hasTouch:true
  },async({page,loadGame})=>{
   await loadGame();
   await page.evaluate(key=>{
    const save=CQ.fresh(42);
    save.visitedIntro=true;
    save.mode='pair';
    save.currentCountry='ET';
    save.completed=CQ.CHAPTERS.slice(0,7);
    save.artifacts=save.completed.map(countryId=>({countryId,artifactId:CQ.rules(countryId).artifactId,
     ...(countryId==='PH'?{data:{design:['dots','stripes','waves','dots','stripes']}}:{})}));
    save.checkpoints.ET=CQ.rules('ET').initial(777);
    if(!CQ.save(localStorage,save,key))throw Error('Could not write Ethiopia fixture');
   },progress);
   await page.reload();
   await page.locator('#intro #resume').click();
   const game=page.frameLocator('#etArcade');
   assert.match(await game.locator('#dlgBody').innerText(),/collect every fragment in any order/);
   await game.locator('#stepChoice').check();
   await game.getByRole('button',{name:'Start the maze',exact:true}).tap();
   const board=game.locator('body[data-phase="play"] #board');
   await board.waitFor();
   const pad=game.locator('#directionPad');
   const up=pad.getByRole('button',{name:'Move up'});
   await up.tap();
   assert.equal(await board.getAttribute('data-player'),'1,8');
   await page.setViewportSize({width:667,height:375});
   const child=await (await page.locator('#etArcade').elementHandle()).contentFrame();
   // WebKit can deliver the new viewport to the embedded game on a later frame.
   await child.waitForFunction(()=>{
    if(!matchMedia('(orientation:landscape) and (max-height:500px) and (min-width:480px)').matches)return false;
    const el=document.getElementById('directionPad');
    const pad=el.getBoundingClientRect();
    const board=document.getElementById('board').getBoundingClientRect();
    const pulse=document.getElementById('pulse').getBoundingClientRect();
    const arrows=[...el.querySelectorAll('button')].map(button=>button.getBoundingClientRect());
    return Math.abs(pad.width-pad.height)<1&&board.right<=pad.left
     &&pulse.left>=0&&pulse.right<=board.left&&Math.abs(board.bottom-pulse.bottom)<=12
     &&pulse.width>=44&&pulse.height>=44&&pad.right<=innerWidth&&pad.bottom<=innerHeight
     &&arrows.every(rect=>rect.width>=44&&rect.height>=44);
   },null,{timeout:5000});
   if(name==='chromium'){
    const base=await pad.boundingBox();
    const arrow=await up.boundingBox();
    const touch=await page.context().newCDPSession(page);
    await touch.send('Input.dispatchTouchEvent',{
     type:'touchStart',touchPoints:[{x:base.x+base.width/2,y:base.y+base.height/2}]
    });
    assert.equal(await board.getAttribute('data-player'),'1,8','neutral centre does not move Lumi');
    await touch.send('Input.dispatchTouchEvent',{
     type:'touchMove',touchPoints:[{x:arrow.x+arrow.width/2,y:arrow.y+arrow.height/2}]
    });
    await pad.locator('.is-active').waitFor();
    assert.equal(await board.getAttribute('data-player'),'1,7');
    await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    assert.equal(await pad.locator('.is-active').count(),0);
    await touch.detach();
   }else{
    await up.tap();
    assert.equal(await board.getAttribute('data-player'),'1,7');
   }
   // Seed 777 places the Star here. The old route required the Moon first.
   for(let move=0;move<4;move++)await board.press('ArrowUp');
   assert.equal(await board.getAttribute('data-player'),'1,3');
   assert.equal(await game.getByRole('button',{name:'Restart',exact:true}).count(),0);
   await game.locator('#pulse').tap();
   await game.locator('#pulse:disabled').waitFor();
   for(let step=0;step<3;step++)await game.locator('#wait').tap();
   await board.press('ArrowRight');
   await board.press('ArrowRight');
   assert.equal(await game.locator('#count').innerText(),'1 / 3');
   await game.locator('#frag-star.found').waitFor();
   assert.equal(await board.getAttribute('data-mistakes'),'0');

   await game.locator('#pause').tap();
   await game.getByRole('button',{name:'Restart area',exact:true}).tap();
   await game.getByRole('heading',{name:'Start this area again?'}).waitFor();
   await game.getByRole('button',{name:'Cancel',exact:true}).tap();
   await game.getByRole('button',{name:'Resume',exact:true}).tap();
   await board.waitFor();
   assert.equal(await game.locator('#count').innerText(),'1 / 3');
  });
  const finaleMedia=url=>/finale-v1\.(?:mp4|webm)$/.test(url);
  await scenario('the eighth artifact opens the film without a second navigation click',{},async({page,requests,loadGame})=>{
   await loadGame();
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
  async function checkFinaleScreen(page){
   const film=page.locator('#cqFinaleVideo');
   await page.waitForFunction(()=>document.querySelector('#cqFinaleVideo')?.currentTime>0.15);
   const layout=await page.locator('#cqFinaleFilm').evaluate(dialog=>{
    const rect=element=>element.getBoundingClientRect();
    const video=dialog.querySelector('video');
    const skip=dialog.querySelector('#cqFinaleContinue');
    const {x,y,width,height}=rect(video);
    const button=rect(skip);
    const frameScale=Math.min(width/video.videoWidth,height/video.videoHeight);
    return {
     screen:[innerWidth,innerHeight],video:[x,y,width,height],
     picture:[video.videoWidth*frameScale,video.videoHeight*frameScale],
     fit:getComputedStyle(video).objectFit,
     scrolls:dialog.scrollHeight>dialog.clientHeight||dialog.scrollWidth>dialog.clientWidth,
     skipReachable:button.height>=44&&button.top>=0&&button.left>=0
      &&button.right<=innerWidth&&button.bottom<=innerHeight
      &&document.elementFromPoint(button.x+button.width/2,button.y+button.height/2)===skip
    };
   });
   assert.deepEqual(layout.video,[0,0,...layout.screen]);
   assert.equal(layout.fit,'contain');
   assert.ok(layout.picture[0]===layout.screen[0]||layout.picture[1]===layout.screen[1]);
   assert.equal(layout.scrolls,false);
   assert.equal(layout.skipReachable,true);
   return film;
  }
  await scenario('finale fills the desktop, returns to the collection and can replay without rewriting the save',{
   viewport:{width:1920,height:1080}
  },async({page,requests,loadGame})=>{
   await loadGame();
   assert.equal(requests.some(finaleMedia),false);
   await seedCompletedFinale(page);
   const modal=page.locator('#cqFinaleFilm');
   const film=await checkFinaleScreen(page);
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
  for(const viewport of [{width:390,height:844},{width:844,height:390}]){
   await scenario('finale fills the '+viewport.width+'×'+viewport.height+' phone viewport',{
    viewport,hasTouch:true
   },async({page,loadGame})=>{
    await loadGame();
    await seedCompletedFinale(page);
    await checkFinaleScreen(page);
    await page.locator('#cqFinaleContinue').tap();
    await page.locator('#cqFinaleFilm').waitFor({state:'hidden'});
    assert.equal(await page.locator('#grandArtifacts li').count(),8);
   });
  }
  await scenario('mobile finale skip and missing media preserve the collection',{
   viewport:{width:390,height:844},hasTouch:true
  },async({context,page,loadGame})=>{
   await context.route(/finale-v1\.(mp4|webm)$/,route=>route.fulfill({status:404}));
   await loadGame();
   await seedCompletedFinale(page);
   await page.getByText('The closing film is unavailable.',{exact:false}).waitFor();
   await page.locator('#cqFinaleContinue').tap();
   await page.locator('#cqFinaleFilm').waitFor({state:'hidden'});
   assert.equal(await page.locator('#grandArtifacts li').count(),8);
  });
  await scenario('previously completed expedition goes directly to keepsakes',{},async({page,requests,loadGame})=>{
   await loadGame();
   await seedCompletedFinale(page,true);
   await page.locator('#grandArtifacts li').first().waitFor();
   assert.equal(await page.locator('#cqFinaleFilm').isVisible(),false);
   assert.equal(requests.some(finaleMedia),false);
  });

  for(const passport of [false,true]){
   await scenario('Australia completion opens Ethiopia '+(passport?'from the passport':'directly'),{
    reducedMotion:'reduce',viewport:passport?{width:360,height:780}:{width:844,height:390},hasTouch:true
   },async({page,loadGame})=>{
    await loadGame();
    await page.evaluate(key=>{
     const save=CQ.fresh(42);
     save.currentCountry='AU';
     save.visitedIntro=true;
     save.completed=CQ.CHAPTERS.slice(0,6);
     save.artifacts=save.completed.map(countryId=>({countryId,artifactId:CQ.rules(countryId).artifactId,
      ...(countryId==='PH'?{data:{design:['dots','stripes','waves','dots','stripes']}}:{})}));
     const rules=CQ.rules('AU');
     let checkpoint=rules.initial(777);
     for(const [round,hits] of [6,8].entries()){
      checkpoint=rules.reduce(checkpoint,{type:'start',round}).checkpoint;
      checkpoint=rules.reduce(checkpoint,{type:'finishRound',round,lang:'en',level:'B1',mode:'solo',
       stats:{score:1000*(round+1),hits,shots:hits,quizCorrect:0,powerUsed:0,emptyBoard:false}}).checkpoint;
     }
     save.checkpoints.AU=checkpoint;
     if(!CQ.save(localStorage,save,key))throw Error('Could not write Australia fixture');
    },progress);
    await page.reload();
    await page.locator('#intro #resume').click();

    const game=page.frameLocator('#auArcade');
    const onward=game.getByRole('button',{name:'Continue to Ethiopia',exact:true});
    await game.locator('#action').tap();
    const child=await (await page.locator('#auArcade').elementHandle()).contentFrame();
    await child.waitForFunction(()=>phase==='play'&&AU_BRIDGE.canStart());
    if(!passport){
     for(const selector of ['#game','#pause','#swap','#answers button:first-child','#answers button:last-child']){
      assert.ok(await game.locator(selector).evaluate(el=>{
       const {top,bottom}=el.getBoundingClientRect();
       return top>=0&&bottom<=innerHeight+1;
      }),selector+' fits landscape');
     }
    }else{
     assert.ok(await game.locator('#game').evaluate(canvas=>{
      const field=canvas.getBoundingClientRect();
      const stage=canvas.closest('.stage').getBoundingClientRect();
      return field.left>=stage.left&&field.right<=stage.right;
     }),'the whole field fits narrow portrait');
    }
    assert.equal(await onward.isVisible(),false);
    // Finish the last round through the normal shot and completion handlers.
    await child.evaluate(()=>{
     hits=9;
     turn=9;
     board.clear();
     put(0,4,current);
     put(0,5,current);
     shot={t:current,special:false};
     settle(null,xy(0,6).x,TOP);
     if(!$('auContinue').disabled)throw Error('Continue enabled before campaign acknowledgement');
    });
    await onward.waitFor();
    assert.equal(await onward.evaluate(button=>button===document.activeElement),true);
    const saved=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),progress);
    const finished=await saved();
    assert.equal(finished.checkpoints.AU.rounds.length,3);
    assert.equal(finished.artifacts.filter(item=>item.countryId==='AU').length,1);
    if(passport){
     await game.locator('#auPassport').tap();
     await page.locator('#passport[data-chapter="AU"]').getByText('Summer lantern',{exact:true}).first().waitFor();
     await page.locator('#passTravel').tap();
    }else{
     await onward.tap();
    }
    await page.frameLocator('#etArcade').locator('body:not(.et-awaiting)').waitFor();
    const after=await saved();
    assert.equal(after.currentCountry,'ET');
    assert.deepEqual(after.checkpoints.AU,finished.checkpoints.AU);
    assert.deepEqual(after.artifacts,finished.artifacts);
   });
  }

  for(const replay of [false,true]){
   await scenario(replay?'Japan replay preserves the Australia checkpoint':'first Japan completion opens Australia',{
    reducedMotion:'reduce',viewport:{width:390,height:844},hasTouch:true
   },async({page,loadGame})=>{
    const fixture=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures/cq-jp5b-completed-pair.json'),'utf8'));
    fixture.checkpoints.JP.rounds.pop();
    fixture.currentCountry='JP';
    if(!replay){
     fixture.completed=fixture.completed.filter(id=>id!=='JP');
     fixture.artifacts=fixture.artifacts.filter(item=>item.countryId!=='JP');
    }
    await loadGame();
    const previousAU=await page.evaluate(({fixture,key,replay})=>{
     const saved=CQ.sanitize(fixture);
     const au=replay?{...CQ.rules('AU').initial(12345),started:true}:null;
     if(au)saved.checkpoints.AU=au;
     if(!CQ.save(localStorage,saved,key))throw Error('Could not write fixture');
     return au;
    },{fixture,key:progress,replay});
    await page.reload();
    await page.locator('#intro #begin').click();
    await page.locator('.route-chapter[data-country="JP"]').first().click();
    await page.locator('#travel').click();
    const japan=page.frameLocator('#jpArcade');
    await japan.locator('#go').waitFor();
    assert.equal(await japan.locator('.pair-phrases').count(),0);
    assert.doesNotMatch(await japan.locator('.pair-prep').innerText(),/aloud|repeat|listen|spoken/i);
    await japan.locator('#go').click();
    assert.equal(await japan.locator('#jpContinue').count(),0);
    const child=await (await page.locator('#jpArcade').elementHandle()).contentFrame();
    // Finish via the production completion handler using a deterministic third-round result.
    await child.evaluate(()=>{
     const required=rounds[ri].counts;
     counts=[...required];
     correct+=required.reduce((total,count)=>total+count,0);
     score+=2400;
     complete();
     if(!$('jpContinue').disabled)throw Error('Continue enabled before campaign acknowledgement');
    });
    const onward=japan.getByRole('button',{name:'Continue to Australia',exact:true});
    await onward.waitFor();
    await japan.locator('#jpContinue:enabled').waitFor();
    assert.equal(await onward.evaluate(button=>button===document.activeElement),true);
    assert.equal(await japan.locator('#again').isVisible(),true);
    assert.equal(await japan.locator('.speak').count(),0);
    assert.doesNotMatch(await japan.locator('.cover-panel').innerText(),/optional|not scored/i);
    const saved=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),progress);
    const beforeTravel=await saved();
    assert.equal(beforeTravel.checkpoints.JP.rounds.length,3);
    assert.equal(beforeTravel.artifacts.filter(item=>item.countryId==='JP').length,1);
    await onward.tap();
    await page.frameLocator('#auArcade').locator('body:not(.au-awaiting) #game').waitFor();
    const afterTravel=await saved();
    assert.equal(afterTravel.currentCountry,'AU');
    assert.deepEqual(afterTravel.checkpoints.JP,beforeTravel.checkpoints.JP);
    if(previousAU)assert.deepEqual(afterTravel.checkpoints.AU,previousAU);
    else assert.deepEqual(afterTravel.checkpoints.AU.rounds,[]);
    assert.deepEqual(afterTravel.artifacts,beforeTravel.artifacts);
   });
  }

  await scenario('developer preview opt-out leaves public playback and save intact',{},async({context,page,loadGame,open})=>{
   await loadGame();
   const frame=await open();
   await frame.locator('#start-muted').click();
   await frame.locator('main[data-state=playing]').waitFor();
   const saved=await page.evaluate(key=>localStorage.getItem(key),progress);
   const other=await context.newPage();
   await other.goto(origin+'/control');
   await other.evaluate(key=>localStorage.setItem(key,'enabled'),gate);
   await other.evaluate(key=>localStorage.removeItem(key),gate);
   await frame.locator('main[data-state=playing]').waitFor();
   assert.equal(await page.locator('html').getAttribute('data-cq-access'),'public');
   assert.equal(await page.evaluate(key=>localStorage.getItem(key),progress),saved);
  });
 });
}
