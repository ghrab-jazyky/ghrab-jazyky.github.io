// Test harness: serves a CQ build over local HTTPS and opens chapters in Chrome.
const fs=require('fs'),path=require('path'),https=require('https'),os=require('os'),{execFileSync}=require('child_process');
const {chromium}=require('playwright');
const repo=process.env.REPO||require('path').resolve(__dirname,'../../..');
const {files,auroraAudio}=require(path.join(repo,'tools/cq-intro-release.cjs'));
async function start(gameFile){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'cqh-')),key=path.join(dir,'k'),cert=path.join(dir,'c');
 execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-days','1','-subj','/CN=localhost','-keyout',key,'-out',cert],{stdio:'ignore'});
 const routes={['/'+files.game]:gameFile||path.join(repo,files.game),['/'+files.player]:path.join(repo,files.player)};
 for(const k of ['mp4','webm','finaleMp4','finaleWebm','parolAtlasMp4','parolAtlasWebm','atlasJingle','introAudioPrime'])routes['/'+files[k]]=path.join(repo,files[k]);
 for(const f of Object.values(auroraAudio))routes['/'+f]=path.join(repo,f);
 const type=p=>p.endsWith('.html')?'text/html; charset=utf-8':p.endsWith('.mp4')?'video/mp4':p.endsWith('.webm')?'video/webm':'audio/mpeg';
 const server=https.createServer({key:fs.readFileSync(key),cert:fs.readFileSync(cert)},(req,res)=>{const p=new URL(req.url,'https://x').pathname;if(!routes[p]){res.writeHead(404).end();return}const b=fs.readFileSync(routes[p]);res.writeHead(200,{'Content-Type':type(routes[p]),'Cache-Control':'no-store'}).end(b)});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin='https://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
 return {origin,browser,url:(q='lang=en&level=B1')=>origin+'/'+files.game+'?'+q+'&practice=1',close:async()=>{await browser.close();server.close()}};
}
// Seed progress so that `country` is current; opens it.
async function openChapter(page,country,{mode='solo',lang,level}={}){
 await page.evaluate(({country,mode,lang,level})=>{
  const save=CQ.fresh(42);save.visitedIntro=true;save.mode=mode;if(lang)save.language=lang;if(level)save.level=level;
  const idx=CQ.CHAPTERS.indexOf(country);save.completed=CQ.CHAPTERS.slice(0,idx);
  save.artifacts=save.completed.map(countryId=>({countryId,artifactId:CQ.rules(countryId).artifactId,...(countryId==='PH'?{data:{design:['dots','stripes','waves','dots','stripes']}}:{})}));
  save.currentCountry=country;save.checkpoints[country]=CQ.rules(country).initial(777);
  if(!CQ.save(localStorage,save,'lsh.cq.progress.v3'))throw Error('seed failed');
 },{country,mode,lang,level});
 await page.reload();
 const rot=page.locator('#phoneRotation[open] button');if(await rot.isVisible().catch(()=>false))await rot.click();
 await page.locator('#intro #resume').click();
}
async function newPage(h,{w,ht,touch=false,q,reduced='reduce'}){
 const ctx=await h.browser.newContext({ignoreHTTPSErrors:true,viewport:{width:w,height:ht},hasTouch:touch,isMobile:touch,deviceScaleFactor:1,reducedMotion:reduced});
 const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(/security policy|violates/i.test(m.text()))errors.push(m.text())});
 page.setDefaultTimeout(15000);
 await page.goto(h.url(q),{waitUntil:'domcontentloaded'});await page.locator('#intro #begin').waitFor();
 const rot=page.locator('#phoneRotation[open] button');if(await rot.isVisible().catch(()=>false))await rot.click();
 return {ctx,page,errors};
}
module.exports={start,openChapter,newPage};
