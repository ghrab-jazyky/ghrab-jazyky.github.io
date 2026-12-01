'use strict';
// Exact staged candidate, no gameplay replay. Synthetic valid save reproduces
// the scores/fragments already certified by real input in CI 46498697748.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),https=require('node:https'),a=require('node:assert/strict'),crypto=require('node:crypto');
const {chromium,webkit}=require('playwright'),{PIN,root,rel}=require('./ET7_release_preflight.cjs');
const bytes=fs.readFileSync(path.join(root,rel));a.equal(crypto.createHash('sha256').update(bytes).digest('hex'),PIN);
const fixture=JSON.parse(fs.readFileSync(path.join(root,'language-skills-hub/tests/fixtures/cq-jp5b-completed-pair.json'),'utf8'));
const engine=process.env.CQ_ENGINE||'chromium',tls=process.env.CQ_TLS==='1',lang=engine==='webkit'?'fr':'en',level=engine==='webkit'?'B2':'B1',mode=engine==='webkit'?'solo':'pair';
const prefix=['IS','MX','ES','PH','CO','JP','AU'],key='lsh.cq.progress.v2',gate='lsh:temporary-test-lock:developer:v1';
const out=path.join(root,'cq-et7-evidence',engine);fs.mkdirSync(out,{recursive:true});
const result={scope:'exact ET6 candidate, actual shell finale navigation and eight-artifact gate; synthetic save, not replay or live deployment',engine,lang,level,mode,checks:[],requests:[],errors:[],csp:[],workers:[]};
function pass(label,detail={}){result.checks.push({label,...detail});console.log('PASS '+label+' '+JSON.stringify(detail))}
async function run(){
 const handler=(req,res)=>{const u=new URL(req.url,'http://127.0.0.1');if(u.pathname==='/'+rel){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(bytes)}else if(u.pathname==='/favicon.ico'){res.writeHead(204);res.end()}else{res.writeHead(404);res.end('Not found')}};
 const server=tls?https.createServer({key:fs.readFileSync(process.env.CQ_TLS_KEY),cert:fs.readFileSync(process.env.CQ_TLS_CERT)},handler):http.createServer(handler);
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin=(tls?'https':'http')+'://127.0.0.1:'+server.address().port,url=origin+'/'+rel+'?lang='+lang+'&level='+level+'&zamek=1&practice=1';
 let browser,page;
 try{
  browser=await ({chromium,webkit})[engine].launch({headless:true});
  const context=await browser.newContext({viewport:{width:1366,height:820},hasTouch:true,ignoreHTTPSErrors:tls,serviceWorkers:'allow',reducedMotion:'reduce'});
  context.on('serviceworker',w=>result.workers.push(w.url()));
  await context.addInitScript(()=>document.addEventListener('securitypolicyviolation',e=>console.log('CQ_ET7_CSP '+JSON.stringify({directive:e.effectiveDirective,blocked:e.blockedURI}))));
  page=await context.newPage();page.on('pageerror',e=>result.errors.push(e.stack||e.message));
  page.on('console',m=>{if(/content security policy|violates the following|CQ_ET7_CSP/i.test(m.text()))result.csp.push(m.text())});
  page.on('request',r=>result.requests.push(r.url()));
  await context.route('**/*',r=>r.request().url().startsWith(origin+'/')||/^(about|data):/.test(r.request().url())?r.continue():r.abort());
  const loaded=()=>page.waitForFunction(()=>typeof window.CQ==='object'&&document.documentElement.dataset.cqAccess==='developer',null,{timeout:20000});
  const stored=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  const journey=()=>page.evaluate(k=>CQ.campaign(JSON.parse(localStorage.getItem(k))),key);
  const snap=()=>page.evaluate(()=>({views:[...document.querySelectorAll('main .view')].filter(e=>e.getClientRects().length).map(e=>({id:e.id,text:e.innerText.slice(0,3500)})),buttons:[...document.querySelectorAll('button,a')].filter(e=>e.getClientRects().length).map(e=>({id:e.id,text:e.innerText.trim().slice(0,150),go:e.dataset.go,disabled:e.disabled})),finale:document.querySelector('#finale')?.innerText.slice(0,6000)}));
  await page.goto(url);
  // HTTP loopback intentionally bypasses the production guest lock; the separate
  // developer-lock job tests real locked behavior on a simulated production origin.
  if(tls){await page.locator('#cqDeveloperNotice').waitFor({state:'visible'});a.equal(await page.evaluate(()=>typeof CQ),'undefined');}
  else await page.waitForFunction(()=>typeof CQ==='object'||document.documentElement.dataset.cqAccess==='locked');
  await page.evaluate(k=>localStorage.setItem(k,'enabled'),gate);await page.reload();await loaded();
  async function seed(complete){
   const s=await page.evaluate(({fixture,key,lang,level,mode,prefix,complete})=>{
    const au={missionVersion:1,seed:123456,started:true,rounds:[900,2100,3645].map((score,round)=>({round,stats:{score,hits:[6,8,10][round],shots:[6,8,10][round],quizCorrect:0,powerUsed:0,emptyBoard:false},lang,level,mode}))};
    const orders=[['moon','star','sun'],['bell','moon','flame','star'],['flame','moon','sun','bell','star']];
    const et={missionVersion:1,seed:777,started:true,activeRound:null,rounds:[1170,2600,4510].map((score,round)=>({round,stats:{score,hearts:[3,1,1][round],fragments:orders[round]},lang,level,mode}))};
    const raw={...fixture,language:lang,level,mode,currentCountry:complete?'ET':'AU',completed:complete?[...prefix,'ET']:prefix,artifacts:[...fixture.artifacts,{countryId:'AU',artifactId:'au-summer-lantern'},...(complete?[{countryId:'ET',artifactId:'et-lost-calendar'}]:[])],checkpoints:{...fixture.checkpoints,AU:au,...(complete?{ET:et}:{})},visitedIntro:true,finalesSeen:[],settings:{...fixture.settings,music:false,effects:false,reducedMotion:'on'}};
    const s=CQ.sanitize(raw);if(!CQ.save(localStorage,s,key))throw Error('fixture save');return s;
   },{fixture,key,lang,level,mode,prefix,complete});
   a.equal(s.artifacts.length,complete?8:7);await page.reload();await loaded();
  }
  async function atlas(){const nav=page.locator('[data-go="atlas"]').filter({visible:true}).first();if(await nav.count())await nav.click();await page.locator('#atlas').waitFor({state:'visible'});}
  async function finaleButton(){return page.locator('#atlasFinale,[data-go="finale"]').filter({visible:true}).first()}
  await seed(false);await atlas();const partial=await journey();a.equal(partial.complete,false);a.equal(partial.next,'ET');result.partial=await snap();console.log('ET7_PARTIAL '+JSON.stringify(result.partial));
  const partialButton=await finaleButton();if(await partialButton.count()&&await partialButton.isEnabled()){await partialButton.click();await page.locator('#finale').waitFor({state:'visible'});result.partialFinale=await snap();console.log('ET7_PARTIAL_FINALE '+JSON.stringify(result.partialFinale));}
  a.ok(!(await stored()).finalesSeen.includes('grand'),'grand finale not earned with seven artifacts');
  pass('seven artifacts do not mark campaign complete');
  await seed(true);await atlas();const full=await journey();a.equal(full.complete,true);a.equal(full.count,8);a.equal(full.next,null);
  result.fullAtlas=await snap();console.log('ET7_FULL_ATLAS '+JSON.stringify(result.fullAtlas));
  let btn=await finaleButton();
  if(!await btn.count()){
    const pp=page.locator('[data-go="passport"]').filter({visible:true}).first();
    if(await pp.count()){await pp.click();await page.locator('#passportArtifactName').waitFor({state:'visible'});result.fullPassport=await snap();console.log('ET7_FULL_PASSPORT '+JSON.stringify(result.fullPassport));btn=await finaleButton();}
  }
  a.ok(await btn.count(),'full campaign must expose an actual finale navigation control');
  a.equal(await btn.isEnabled(),true,'finale enabled');await btn.click();await page.locator('#finale').waitFor({state:'visible'});
  result.fullFinale=await snap();console.log('ET7_FULL_FINALE '+JSON.stringify(result.fullFinale));
  a.ok(result.fullFinale.finale?.trim().length>20,'real shell finale content');
  a.ok((await stored()).finalesSeen.includes('grand'),'grand finale recorded by shell only after all eight artifacts');
  a.match(result.fullFinale.finale,lang==='fr'?/atlas/i:/atlas/i,'finale story');
  a.doesNotMatch(result.fullFinale.finale,lang==='fr'?/jeu ne figure pas encore|pas encore dans cet aperçu/i:/not included in this preview|not yet.*preview/i,'no unfinished-preview placeholder');
  if(result.partialFinale)a.notEqual(result.fullFinale.finale,result.partialFinale.finale,'full finale differs from partial finale');
  a.equal((await stored()).artifacts.length,8);a.equal((await journey()).complete,true);
  pass('eight-artifact campaign opens real shell finale, not child mock');
  for(const [w,h] of [[320,700],[390,844],[844,390],[768,1024]]){
   await page.setViewportSize({width:w,height:h});
   const box=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,finale:!!document.querySelector('#finale')?.getClientRects().length}));
   a.ok(box.finale&&box.scroll<=box.width+3,JSON.stringify(box));pass('responsive shell finale '+w+'x'+h,box)
  }
  if(engine==='chromium')await page.screenshot({path:path.join(out,'shell-finale.png')});
  await atlas();a.equal((await stored()).artifacts.length,8);pass('atlas return preserves all artifacts');
  a.deepEqual(result.errors,[]);a.deepEqual(result.csp,[]);a.deepEqual(result.workers,[]);
  a.deepEqual(result.requests.filter(u=>!u.startsWith(origin+'/')&&!/^(about|data):/.test(u)),[]);
  pass('strict offline shell finale, zero JS/CSP violations');
 }catch(e){result.failure=String(e.stack||e);if(page&&engine==='chromium')await page.screenshot({path:path.join(out,'failure.png')}).catch(()=>{});throw e}
 finally{fs.writeFileSync(path.join(out,'results.json'),JSON.stringify(result,null,2));if(browser)await browser.close();await new Promise(r=>server.close(r))}
}
run().catch(e=>{console.error(e);process.exitCode=1});
