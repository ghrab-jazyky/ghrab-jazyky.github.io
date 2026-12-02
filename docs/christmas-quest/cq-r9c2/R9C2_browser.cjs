'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),a=require('node:assert/strict');
const {chromium,webkit}=require('playwright'),B=require('./R9C2_build.cjs');
const root=path.resolve(__dirname,'../../..'),base=path.join(root,'cq-r9c1-b02-build'),dir=path.join(root,'cq-r9c2-build');
const read=(d,n)=>fs.readFileSync(path.join(d,n),'utf8'),sha=s=>crypto.createHash('sha256').update(s).digest('hex'),report=JSON.parse(read(dir,'build-report.json'));
const docs={candidate:read(dir,'candidate.html'),rollback:read(dir,'rollback.html')};
for(const [name,expected] of [['candidate',B.FORWARD],['rollback',B.ROLLBACK]])a.equal(sha(docs[name]),B.transform(read(base,name+'.html'),expected).candidateSha);
a.equal(sha(docs.candidate),report.c2.candidateSha);a.equal(sha(docs.rollback),report.c2.rollbackSha);
const engine=process.env.CQ_ENGINE||'chromium',lang=process.env.CQ_LANG||'en',origin='https://cq-r9c2.example',KEY='lsh.cq.progress.v3',GATE='lsh:temporary-test-lock:developer:v1';
const out=path.join(root,'cq-r9c2-browser-matrix',engine+'-'+lang);fs.mkdirSync(out,{recursive:true});
const evidence={engine,lang,sha:sha(docs.candidate),checks:[],errors:[],external:[],csp:[]};
function pass(name,detail={}){evidence.checks.push({name,...detail});console.log('PASS '+name+' '+JSON.stringify(detail))}
async function context(browser,html,storage=[]){
 const c=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce',storageState:{cookies:[],origins:[{origin,localStorage:[{name:GATE,value:'enabled'},...storage]}]}});
 c.on('request',r=>{if(new URL(r.url()).origin!==origin&&!['about:','data:'].includes(new URL(r.url()).protocol))evidence.external.push(r.url())});
 c.on('page',p=>{p.on('pageerror',e=>evidence.errors.push(String(e)));p.on('console',m=>{if(/violates the following Content Security Policy|C2_CSP/i.test(m.text()))evidence.csp.push(m.text())})});
 await c.addInitScript(()=>document.addEventListener('securitypolicyviolation',e=>console.log('C2_CSP '+e.effectiveDirective)));
 await c.route('**/*',r=>new URL(r.request().url()).origin===origin?r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html}):r.abort());
 return c;
}
const open=p=>p.goto(origin+'/game.html?lang='+lang+'&level=B1&zamek=1');
const session=(p,kind)=>p.waitForFunction(k=>document.documentElement.dataset.cqSession===k,kind,{timeout:30000});
const stored=p=>p.evaluate(k=>localStorage.getItem(k),KEY);
async function owner(p){await session(p,'owner');await p.locator('#begin').waitFor({state:'visible'});a.equal(await p.evaluate(()=>CQ_SESSION_GUARD.canWrite()),true)}
async function assertNotice(p,kind,heading,body){
 await session(p,kind);
 const n=p.locator('#cqDeveloperNotice');await n.waitFor({state:'visible'});
 a.equal(await n.getAttribute('lang'),lang);
 a.equal(await n.locator('h1').textContent(),heading);
 if(body)a.equal(await n.locator('p').first().textContent(),body);
 a.equal(await n.locator('p').first().getAttribute('role'),'alert');
 a.ok(await n.locator('#cqSessionReload').isVisible());a.ok(await n.locator('a').isVisible());
 a.equal(await p.locator('#main').isVisible(),false);
 a.equal(await p.evaluate(()=>CQ_SESSION_GUARD.canWrite()),false);
 a.equal(await p.evaluate(()=>document.activeElement?.id),'cqDeveloperTitle');
}
async function run(){
 const browser=await ({chromium,webkit})[engine].launch({headless:true});let active=null;
 try{
  for(const [name,html] of Object.entries(docs)){
   // Normal startup, four-language journal data and valid persisted bytes.
   let c=await context(browser,html),p=await c.newPage();active=p;
   let before;
   try{
    await open(p);await owner(p);
    const j=await p.evaluate(async lang=>(await CQ_CONTENT.journal('ET'))[lang],lang);
    for(const [band,i] of [['low',0],['mid',2],['high',4]])a.equal(j.bands[band].etFact0,B.facts[lang][i]);
    a.ok(j.sources.includes(B.church));a.ok(j.sources.includes(B.law));
    before=await stored(p);a.ok(before);a.equal(await p.evaluate(k=>localStorage.getItem(k+'.initialized.v1'),KEY),'1');
    pass('normal startup and live ET journal locale',{name});
   }finally{await c.close();active=null}
   for(const fault of ['quota','silent','startup-read']){
    c=await context(browser,html,[{name:KEY,value:before},{name:KEY+'.initialized.v1',value:'1'}]);p=await c.newPage();active=p;
    try{
     if(fault==='startup-read'){
      await c.addInitScript(key=>{const get=Storage.prototype.getItem;Storage.prototype.getItem=function(k){if(k===key)throw new DOMException('Injected storage read denial','SecurityError');return get.call(this,k)};window.C2_originalGet=get},KEY);
      await open(p);await session(p,'storage');
      const n=p.locator('#cqDeveloperNotice');a.ok(await n.isVisible());a.equal(await n.getAttribute('lang'),lang);
      a.notEqual(await n.locator('h1').textContent(),B.saveNotice[lang][0]);
      a.equal(await n.locator('p').first().getAttribute('role'),'alert');
      a.equal(await p.evaluate(()=>CQ_SESSION_GUARD.canWrite()),false);
      a.equal(await p.evaluate(k=>C2_originalGet.call(localStorage,k),KEY),before);
      a.ok(await n.locator('#cqSessionReload').isVisible());
      pass('startup read failure remains distinct and preserves protected bytes',{name});
     }else{
      await open(p);await owner(p);
      const old=await stored(p);
      a.equal(old,before);
      await p.locator('header button[data-go="settings"]').click();await p.locator('#settings').waitFor({state:'visible'});
      const toggle=p.locator('#graphicsConfig button[data-setting="music"][aria-pressed="false"]');a.equal(await toggle.count(),1);
      await p.evaluate(({key,fault})=>{const set=Storage.prototype.setItem;window.C2_attempts=0;Storage.prototype.setItem=function(k,v){if(k===key){window.C2_attempts++;if(fault==='quota')throw new DOMException('Injected quota failure','QuotaExceededError');return}return set.call(this,k,v)}},{key:KEY,fault});
      await toggle.click();
      await assertNotice(p,'storageWrite',...B.saveNotice[lang]);
      a.equal(await p.evaluate(()=>C2_attempts),1);a.equal(await stored(p),before);
      a.equal(await p.evaluate(k=>localStorage.getItem(k+'.initialized.v1'),KEY),'1');
      // Reload reopens the prior verified save; injection was local to the retired document.
      await p.locator('#cqSessionReload').click();await owner(p);a.equal(await stored(p),before);
      pass('real UI write '+fault+' stops, reports unconfirmed action, and reloads verified bytes',{name});
     }
    }finally{await c.close();active=null}
   }
  }
  a.equal(evidence.checks.length,8);a.deepEqual(evidence.errors,[]);a.deepEqual(evidence.external,[]);a.deepEqual(evidence.csp,[]);
  pass('zero external requests, JS errors and CSP violations');
 }catch(e){evidence.failure=String(e.stack||e);if(active&&!active.isClosed())await active.screenshot({path:path.join(out,'failure.png')}).catch(()=>{});throw e}
 finally{fs.writeFileSync(path.join(out,'results.json'),JSON.stringify(evidence,null,2));await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
