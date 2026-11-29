'use strict';
// Exact integrated app, real local HTTP and localStorage; no mock parent/runtime.
// Inspection mode is deliberately not a gameplay certification.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../..');
const rel='language-skills-hub/konverzace/christmas-quest/index.html';
const pin='7f29f1048e3c6a53c8bc621ff98559cf32bb52948c5d13643afc69606c269d96';
const bytes=fs.readFileSync(path.join(root,rel));
assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),pin);
const out=path.resolve(root,'cq-full-app-evidence');
fs.mkdirSync(out,{recursive:true});
const runtime=bytes.toString('utf8').match(/<script type="application\/x-cq-gated" id="cqGatedRuntime">([\s\S]*?)<\/script>/)[1];
const compact=runtime.replace(/[A-Za-z0-9+/=]{400,}/g,'[EMBEDDED ASSET]');
const anchors=[/(?:window|root|globalThis)\.CQ\s*=/g,/lsh\.cq\.progress\.v2/g,/\bfunction\s+(?:defaultState|initialState|normalizeState|loadState|migrate|reduce|act|nav|renderAtlas|renderPassport|render|reset|replay|unlocked|canTravel|createState|completeMission|persist|saveState|missionAct)\s*\(/g,/\bcase\s+['"](?:[A-Z_]{3,}|[a-z-]+)['"]/g];
const excerpts=[];
for(const re of anchors){
 let m,n=0;
 while((m=re.exec(compact))&&n++<35){
  excerpts.push({anchor:m[0],source:compact.slice(Math.max(0,m.index-150),m.index+Math.min(1200,re===anchors[3]?550:1200))});
 }
}
(async()=>{
 const server=http.createServer((req,res)=>{
  const u=new URL(req.url,'http://127.0.0.1');
  if(u.pathname==='/'+rel){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(bytes)}
  else if(u.pathname==='/favicon.ico'){res.writeHead(204);res.end()}
  else{res.writeHead(404);res.end('Not found')}
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({headless:true});
 try {
  const ctx=await browser.newContext({viewport:{width:1366,height:768},serviceWorkers:'block',reducedMotion:'reduce'});
  const page=await ctx.newPage(),errors=[],violations=[],requests=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(/content security policy|violates the following/i.test(m.text()))violations.push(m.text())});
  page.on('request',r=>requests.push(r.url()));
  await ctx.route('**/*',r=>r.request().url().startsWith(origin+'/')||/^(about|data):/.test(r.request().url())?r.continue():r.abort());
  await page.goto(origin+'/'+rel+'?lang=en&level=B2&zamek=1&practice=1');
  for(let i=0;i<100&&!await page.evaluate(()=>typeof window.CQ==='object');i++)await new Promise(r=>setTimeout(r,50));
  assert.equal(await page.evaluate(()=>typeof window.CQ),'object');
  const snapshot=await page.evaluate(()=>{
   const cq=window.CQ;
   return {
    api:Object.fromEntries(Object.keys(cq).map(k=>[k,typeof cq[k]==='function'?String(cq[k]).slice(0,1800):typeof cq[k]])),
    storage:Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith('lsh.cq.')).map(k=>[k,localStorage.getItem(k)])),
    buttons:Array.from(document.querySelectorAll('button,a,[data-action]')).filter(e=>e.getClientRects().length).slice(0,100).map(e=>({tag:e.tagName,id:e.id,text:e.textContent.trim().slice(0,160),attrs:Object.fromEntries(Array.from(e.attributes).filter(a=>a.name.startsWith('data-')||['class','href','aria-label','disabled'].includes(a.name)).map(a=>[a.name,a.value]))})),
    main:document.getElementById('main')?.innerText.slice(0,5000),
    access:document.documentElement.dataset.cqAccess
   };
  });
  const result={scope:'exact integrated app initial runtime and storage inspection on real loopback HTTP; NOT gameplay certification',pin,snapshot,errors,violations,requests,excerpts};
  fs.writeFileSync(path.join(out,'runtime-contract.json'),JSON.stringify(result,null,2));
  await page.screenshot({path:path.join(out,'initial.png')});
  console.log('CQ_INSPECTION '+JSON.stringify({scope:result.scope,snapshot,errors,violations,requests}));
  for(const item of excerpts)console.log('CQ_SOURCE '+JSON.stringify(item));
  assert.equal(snapshot.access,'developer');
  assert.ok(snapshot.storage['lsh.cq.progress.v2'],'Missing real campaign storage');
  assert.deepEqual(errors,[]);assert.deepEqual(violations,[]);
  assert.deepEqual(requests.filter(u=>!u.startsWith(origin+'/')&&!/^(about|data):/.test(u)),[]);
  await ctx.close();
 }finally{await browser.close();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e);process.exitCode=1});
