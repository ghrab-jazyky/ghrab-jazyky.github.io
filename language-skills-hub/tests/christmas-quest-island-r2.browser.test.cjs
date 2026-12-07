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
 test('CQ D14 actual Island bell, secret and pause in '+name,{timeout:name==='webkit'?360000:240000},async t=>{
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
    assert.deepEqual(errors,[],label+' browser errors');
    // WebKit reports media-control resources as same-origin blob URLs.
    const external=requests.filter(url=>!url.startsWith(origin+'/')&&!url.startsWith('blob:'+origin+'/')&&!/^(about|data):/.test(url));
    assert.deepEqual(external,[],label+' external requests');
    console.log('PASS '+name+' '+label);
   }finally{await context.close()}
  }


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
    const playedElements=new WeakSet();
    document.addEventListener('playing',event=>{
     const audio=event.target;
     // Resuming after buffering can fire playing again for the same cue.
     if(!(audio instanceof HTMLAudioElement)||playedElements.has(audio))return;
     playedElements.add(audio);
     window.d14Played.push(audio.currentSrc.split('/').at(-1));
    },true);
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
