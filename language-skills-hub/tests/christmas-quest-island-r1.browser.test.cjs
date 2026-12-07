'use strict';

const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const https=require('node:https');
const {execFileSync}=require('node:child_process');
const {chromium,webkit,firefox}=require('playwright');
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

const engines={chromium,webkit,firefox};
for(const name of (process.env.CQ_INTRO_ENGINE?[process.env.CQ_INTRO_ENGINE]:['chromium','webkit'])){
 test('CQ Island R1 full-motion and geometry through the real gate in '+name,{timeout:name==='webkit'?360000:240000},async t=>{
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

    assert.equal(await page.locator('#scene').getAttribute('data-aurora-motion'),'full');
    assert.ok(first.every(x=>x.name==='none'&&x.pointer==='none'),'decorations do not create an additional CSS animation timeline or intercept input');
    const samples=[first];
    for(let i=0;i<3;i++){await page.waitForTimeout(400);samples.push(await appearance(page))}
    const second=samples.at(-1);
    console.log('R1B_PHASES '+label+' '+JSON.stringify(samples).slice(0,2500));
    for(const [i,key] of [[0,'opacity'],[1,'opacity'],[2,'transform'],[3,'transform']])assert.ok(new Set(samples.map(x=>x[i][key])).size>1,'actual rendered decorative phase varies at 100%: '+i+' '+key);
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
     const frozen=await appearance(page);assert.ok(frozen.every(x=>x.name==='none'));
     await page.waitForTimeout(350);const frozenLater=await appearance(page);console.log('R1B_FREEZE '+JSON.stringify({frozen,frozenLater}).slice(0,1500));assert.deepEqual(frozenLater,frozen,'pause freezes exact rendered phase');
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
