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
const routes={
 ['/'+files.game]:['text/html; charset=utf-8',fs.readFileSync(path.join(repo,files.game))],
 ['/'+files.player]:['text/html; charset=utf-8',fs.readFileSync(path.join(repo,files.player))],
 ['/'+files.mp4]:['video/mp4',fs.readFileSync(path.join(repo,files.mp4))],
 ['/'+files.webm]:['video/webm',fs.readFileSync(path.join(repo,files.webm))],
 '/control':['text/html','<!doctype html><title>Control tab</title>']
};

function serve(req,res){
 const pathname=new URL(req.url,'https://127.0.0.1').pathname;
 if(!routes[pathname]){res.writeHead(404).end();return}
 const [type,body]=routes[pathname];
 const bytes=Buffer.isBuffer(body)?body:Buffer.from(body);
 const headers={'Content-Type':type,'Cache-Control':'no-store','Content-Length':bytes.length};
 const range=req.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
 if(type.startsWith('video/')){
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
 test('CQ cinematic intro through the real developer gate in '+name,{timeout:240000},async t=>{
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
    assert.deepEqual(errors,[],label+' browser errors');
    assert.ok(requests.every(url=>url.startsWith(origin+'/')||/^(about|data):/.test(url)),label+' external request');
    console.log('PASS '+name+' '+label);
   }finally{await context.close()}
  }

  await scenario('guest, direct player URL, no video requests',{},async({page,requests})=>{
   await page.goto(gameUrl,{waitUntil:'domcontentloaded'});
   await page.locator('#cqDeveloperNotice').waitFor();
   assert.equal(await page.evaluate(()=>typeof window.CQ),'undefined');
   assert.equal(await page.locator(frameSelector).count(),0);
   assert.ok(requests.every(url=>!url.includes('intro-v1.2')));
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

  await scenario('1280×500 audible, keyboard, atlas and replay without changing progress',{viewport:{width:1280,height:500}},async({page,requests,unlock,open,pass})=>{
   await unlock();
   const frame=await open();
   const film=frame.locator('#film'),playWithSound=frame.locator('#start-sound');
   assert.equal(await film.evaluate(video=>video.paused&&video.muted),true);
   assert.ok(requests.every(url=>!/\.(mp4|webm)$/.test(url)));
   await film.evaluate(video=>video.addEventListener('ended',()=>{video.dataset.playbackEnded='true'},{once:true}));
   await playWithSound.press('Enter');
   await frame.locator('main[data-state=playing]').waitFor();
   assert.equal(await film.evaluate(video=>video.muted),false);
   assert.ok(requests.some(url=>url.endsWith('/intro-v1.2.webm')));
   await checkLayout(frame);
   const begin=frame.locator('#begin');
   await begin.waitFor({timeout:20000});
   const playback=await film.evaluate(video=>({time:video.currentTime,duration:video.duration,ended:video.dataset.playbackEnded,error:video.error?.code}));
   assert.equal(playback.ended,'true',JSON.stringify(playback));
   assert.ok(playback.duration>=10&&playback.duration<10.1,JSON.stringify(playback));
   await checkLayout(frame);
   await begin.press('Enter');
   await pass();
   assert.equal(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).visitedIntro,progress),true);
   await page.reload();
   await page.locator('#intro #begin').click();
   await pass();
   assert.equal(await page.locator(frameSelector).count(),0);

   await page.reload();
   const replay=page.getByRole('button',{name:'Play cinematic intro',exact:true});
   const saved=await page.evaluate(key=>localStorage.getItem(key),progress);
   await replay.click();
   await frame.locator('#start-sound').waitFor();
   await frame.locator('#gate-skip').click();
   await frame.locator('#begin').click();
   await pass();
   assert.equal(await page.evaluate(key=>localStorage.getItem(key),progress),saved);
  });

  for(const [label,width,height] of [['phone portrait',390,844],['phone landscape',844,390],['tablet portrait',768,1024]]){
   await scenario(label+' muted, pause, resume and skip',{viewport:{width,height},hasTouch:true},async({unlock,open,pass})=>{
    await unlock();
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
    await checkLayout(frame);
    await frame.locator('#begin').tap();
    await pass();
   });
  }

  await scenario('preflight skip without downloading video',{},async({requests,unlock,open,pass})=>{
   await unlock();
   const frame=await open();
   await frame.locator('#gate-skip').click();
   await frame.locator('#begin').click();
   await pass();
   assert.ok(requests.every(url=>!/\.(mp4|webm)$/.test(url)));
  });
  await scenario('missing media fallback',{},async({context,unlock,open,pass})=>{
   await context.route(/intro-v1\.2\.(mp4|webm)$/,route=>route.fulfill({status:404}));
   await unlock();
   const frame=await open();
   await frame.locator('#start-sound').click();
   await frame.locator('#begin').waitFor();
   assert.match(await frame.locator('#notice').innerText(),/Video unavailable|Playback could not start/);
   await frame.locator('#begin').click();
   await pass();
  });
  await scenario('missing player fallback',{},async({context,page,unlock,pass})=>{
   await context.route('**/intro-v1.2.html',route=>route.fulfill({status:404}));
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
