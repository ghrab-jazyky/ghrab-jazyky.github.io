'use strict';
// D11 laboratory benchmark only. No product modifications, external URLs or production access.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),https=require('node:https'),zlib=require('node:zlib'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process'),a=require('node:assert/strict');
const root=fs.realpathSync(process.argv[2]),out=fs.realpathSync(process.argv[3]),{chromium}=require(path.join(root,'node_modules/playwright'));
const r=require(path.join(root,'tools/cq-intro-release.cjs'));
const game='language-skills-hub/konverzace/christmas-quest/index.html',gate='lsh:temporary-test-lock:developer:v1',progress='lsh.cq.progress.v3';
const expected='3aeb84668cb39d51bc45122523d7d93d292bae0ccbb66282e2845f9ce6577a1d';
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
a.equal(hash(fs.readFileSync(path.join(root,game))),expected);
const types={'.html':'text/html; charset=utf-8','.svg':'image/svg+xml','.jpg':'image/jpeg','.webp':'image/webp','.mp3':'audio/mpeg','.mp4':'video/mp4','.webm':'video/webm'};
const routes=new Map();
for(const [id,p] of Object.entries(r.files)){
 if(!r.publicPaths.includes(p)||!p.startsWith('language-skills-hub/konverzace/christmas-quest/'))continue;
 const b=fs.readFileSync(path.join(root,p)),type=types[path.extname(p)];
 a.ok(type,p);a.equal(hash(b),r.sha256[id],p);
 routes.set('/'+p,{b,type,compressed:/\.(?:html|svg)$/.test(p)?zlib.gzipSync(b,{level:6}):null});
}
let records=[],share=false,queue=[],tokens=0,last=performance.now();
const RATE=12_500_000,CHUNK=16384;
const pump=setInterval(()=>{
 const now=performance.now();tokens=Math.min(RATE*.025,tokens+(now-last)*RATE/1000);last=now;
 if(!share)return;
 let attempts=queue.length;
 while(tokens>=1&&queue.length&&attempts>0){
  const job=queue.shift();
  if(job.res.destroyed){attempts--;continue}
  const n=Math.min(CHUNK,job.body.length-job.at,Math.floor(tokens));
  if(n<=0){queue.push(job);attempts--;continue}
  const b=job.body.subarray(job.at,job.at+n);job.at+=n;tokens-=n;
  job.record.bodyBytes+=n;
  const ok=job.res.write(b);
  if(job.at===job.body.length){job.res.end();attempts=Math.min(attempts-1,queue.length)}
  else if(ok){queue.push(job);attempts=queue.length}
  else {job.res.once('drain',()=>{if(!job.res.destroyed)queue.push(job)});attempts--}
 }
},5);
function serve(req,res){
 const pathname=new URL(req.url,'https://127.0.0.1').pathname;
 if(pathname==='/control'){res.writeHead(200,{'Content-Type':'text/html','Cache-Control':'no-store'});res.end('<!doctype html><title>Lab control</title>');return}
 const f=routes.get(pathname);
 if(!f){res.writeHead(404);res.end();return}
 const isMedia=/^(audio|video)\//.test(f.type),gz=!!f.compressed&&/\bgzip\b/.test(req.headers['accept-encoding']||'');
 let body=gz?f.compressed:f.b;
 const etag='"'+hash(body)+'"',headers={'Content-Type':f.type,'Cache-Control':'public, max-age=3600','ETag':etag,'Vary':'Accept-Encoding'};
 if(gz)headers['Content-Encoding']='gzip';
 let status=200;
 if(req.headers['if-none-match']===etag&&!req.headers.range){status=304;body=Buffer.alloc(0)}
 if(isMedia){
  headers['Accept-Ranges']='bytes';
  if(req.headers.range){const m=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range);if(!m||Number(m[1])>=body.length){res.writeHead(416,{'Content-Range':'bytes */'+body.length});res.end();return}
   const total=body.length,start=Number(m[1]),end=Math.min(Number(m[2]||total-1),total-1);if(end<start){res.writeHead(416);res.end();return}
   body=body.subarray(start,end+1);status=206;headers['Content-Range']='bytes '+start+'-'+end+'/'+total;
  }
 }
 headers['Content-Length']=body.length;
 const record={path:pathname,status,encoding:gz?'gzip':'identity',bodyBytes:0};records.push(record);
 res.writeHead(status,headers);
 if(req.method==='HEAD'||body.length===0){res.end();return}
 if(!share){record.bodyBytes=body.length;res.end(body);return}
 queue.push({res,body,at:0,record});
}
const bytes=()=>records.reduce((n,x)=>n+x.bodyBytes,0);
const filmRequests=()=>records.filter(x=>/\.mp4$|\.webm$/.test(x.path)).length;
const pctl=(arr,p)=>arr.slice().sort((x,y)=>x-y)[Math.max(0,Math.ceil(arr.length*p)-1)];
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'aurora-perf-'));
(async()=>{
 let browser,server;
 try{
  execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-days','1','-subj','/CN=localhost','-keyout',path.join(dir,'key.pem'),'-out',path.join(dir,'cert.pem')],{stdio:'ignore'});
  server=https.createServer({key:fs.readFileSync(path.join(dir,'key.pem')),cert:fs.readFileSync(path.join(dir,'cert.pem'))},serve);
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const origin='https://127.0.0.1:'+server.address().port,url=origin+'/'+game+'?lang=en&level=B1&zamek=1&practice=1';
  browser=await chromium.launch();
  const report={gameSha256:expected,method:'local HTTPS, gzip level 6, 1h cache, response body bytes (not HTTP/TLS overhead); Chromium CDP 10/2 Mb/s, 80ms, CPU 4x; shared cap via runner response token bucket, single runner CPU, not actual school network; film budget conservatively sums cold prechoice and repeat warm path through explicit intro (no deletion of protected saves)',cold:[],warm:[],shared:null,limits:{beforeChoiceBodyBytes:2000000,medianFirstControlMs:3500,withIntroBodyBytes:8000000,shared30P95Ms:10000}};
  async function reset(page){
   await page.goto(origin+'/control');
   await page.evaluate(gate=>localStorage.setItem(gate,'enabled'),gate);
  }
  async function run(page,includeFilm){
   await reset(page);records=[];
   const start=performance.now();
   await page.goto(url,{waitUntil:'domcontentloaded'});
   try{await page.locator('#intro #begin').waitFor()}catch(e){const state=await page.evaluate(()=>({gate:document.documentElement.dataset.cqAccess,notice:document.getElementById('cqDeveloperNotice')?.innerText.slice(0,140),introHidden:document.getElementById('intro')?.hidden}));console.log('PERF_PHASE gate diagnostic '+JSON.stringify(state));throw e}
   const firstControlMs=Math.round(performance.now()-start),firstControlBytes=bytes();
   await page.locator('#intro #begin').click();
   const frame=page.frameLocator('#cqVideoIntro iframe');
   await frame.locator('#start-sound').waitFor();
   const choiceMs=Math.round(performance.now()-start),beforeChoiceBytes=bytes(),beforeChoiceFilms=filmRequests();
   const nav=await page.evaluate(()=>{const n=performance.getEntriesByType('navigation')[0];return {transfer:n.transferSize,encoded:n.encodedBodySize,decoded:n.decodedBodySize}});
   const row={firstControlMs,firstControlBytes,choiceMs,beforeChoiceBytes,beforeChoiceFilms,nav,withIntroBytes:null,filmRequests:null};
   a.equal(beforeChoiceFilms,0,'no automatic film before choice');
   if(includeFilm){
    await frame.locator('#start-muted').click();
    await page.locator('#atlas').waitFor({timeout:60000});
    row.withIntroBytes=bytes();row.filmRequests=filmRequests();a.ok(row.filmRequests>0,'explicit film selection retrieves media');
   }
   return row;
  }
  for(let i=0;i<5;i++){
   const context=await browser.newContext({ignoreHTTPSErrors:true,viewport:{width:390,height:844},hasTouch:true,reducedMotion:'no-preference'});
   const page=await context.newPage();page.setDefaultTimeout(45000);
   const external=[];page.on('request',req=>{if(!req.url().startsWith(origin+'/')&&!req.url().startsWith('blob:'+origin+'/')&&!/^(about|data):/.test(req.url()))external.push(req.url().slice(0,150))});
   const cdp=await context.newCDPSession(page);
   await cdp.send('Network.enable');
   await cdp.send('Network.setCacheDisabled',{cacheDisabled:false});
   await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:80,downloadThroughput:1250000,uploadThroughput:250000,connectionType:'cellular4g'});
   await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
   const cold=await run(page,false);console.log('PERF_PHASE cold prechoice '+(i+1)+' '+JSON.stringify(cold));
   const warm=await run(page,true);console.log('PERF_PHASE warm plus explicit film '+(i+1)+' '+JSON.stringify(warm));
   cold.withIntroBytes=cold.beforeChoiceBytes+warm.withIntroBytes;report.cold.push(cold);report.warm.push(warm);
   a.deepEqual(external,[],'no external requests');await context.close();
   console.log('PERF_MOBILE '+JSON.stringify({sample:i+1,cold:report.cold.at(-1),warm:report.warm.at(-1)}));
  }
  report.mobileSummary={coldMedianFirstControlMs:pctl(report.cold.map(x=>x.firstControlMs),.5),coldMedianChoiceMs:pctl(report.cold.map(x=>x.choiceMs),.5),coldMaxBeforeChoiceBytes:Math.max(...report.cold.map(x=>x.beforeChoiceBytes)),coldMaxWithIntroBytes:Math.max(...report.cold.map(x=>x.withIntroBytes)),warmMedianFirstControlMs:pctl(report.warm.map(x=>x.firstControlMs),.5),warmGameCacheHits:report.warm.filter(x=>x.nav.transfer===0).length};
  console.log('PERF_SUMMARY '+JSON.stringify(report.mobileSummary));
  fs.writeFileSync(path.join(out,'PERFORMANCE_REPORT.json'),JSON.stringify(report,null,2));
  // 30 cold contexts, all start together after control page setup. Share
  // 100 Mbit/s response-body cap, no per-client CPU throttle; runner contention
  // is part of this benchmark, not representative of independent student CPUs.
  const contexts=[],pages=[];
  for(let i=0;i<30;i++){
   const context=await browser.newContext({ignoreHTTPSErrors:true,viewport:{width:390,height:844},hasTouch:true});
   const page=await context.newPage();page.setDefaultTimeout(60000);await reset(page);
   contexts.push(context);pages.push(page);
  }
  records=[];tokens=0;last=performance.now();share=true;
  const t=performance.now();
  const starts=await Promise.all(pages.map(async(page,i)=>{
   try{await page.goto(url,{waitUntil:'domcontentloaded',timeout:60000});await page.locator('#intro #begin').waitFor({timeout:60000});return {client:i+1,ms:Math.round(performance.now()-t),status:'PASS'}}
   catch(e){return {client:i+1,ms:Math.round(performance.now()-t),status:'FAIL',error:String(e.message).split('\n')[0].slice(0,160)}}
  }));
  share=false;
  const success=starts.filter(x=>x.status==='PASS'),p95=success.length===30?pctl(success.map(x=>x.ms),.95):null;
  report.shared={clients:30,bodyCapMbps:100,success:success.length,p95Ms:p95,bodyBytes:bytes(),automaticFilmRequests:filmRequests(),samples:starts};
  a.equal(report.shared.automaticFilmRequests,0,'no automatic film at class start');
  console.log('PERF_SHARED '+JSON.stringify({clients:30,success:success.length,p95Ms:p95,bodyBytes:bytes(),automaticFilmRequests:filmRequests()}));
  for(const c of contexts)await c.close();
  report.targets={beforeChoice:report.mobileSummary.coldMaxBeforeChoiceBytes<=report.limits.beforeChoiceBodyBytes,firstControl:report.mobileSummary.coldMedianFirstControlMs<=report.limits.medianFirstControlMs,withIntro:report.mobileSummary.coldMaxWithIntroBytes<=report.limits.withIntroBodyBytes,shared:p95!==null&&p95<=report.limits.shared30P95Ms};
  fs.writeFileSync(path.join(out,'PERFORMANCE_REPORT.json'),JSON.stringify(report,null,2));
  console.log('PERF_TARGETS '+JSON.stringify(report.targets)+' (targets are measured, not enforced as CI exit; failed target remains open)');
 }finally{clearInterval(pump);if(browser)await browser.close();if(server){server.closeAllConnections();server.close()}fs.rmSync(dir,{recursive:true,force:true})}
})().catch(e=>{console.error('PERF_ERROR '+String(e.message).split('\n').slice(0,4).join(' | ').slice(0,400));process.exitCode=1});
