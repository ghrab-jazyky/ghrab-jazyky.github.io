'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),crypto=require('node:crypto'),cp=require('node:child_process');
const {chromium,webkit}=require('playwright');
const root=path.resolve(__dirname,'../..'),rel='language-skills-hub/konverzace/christmas-quest/index.html';
const pin='7f29f1048e3c6a53c8bc621ff98559cf32bb52948c5d13643afc69606c269d96',oldPin='efb43df3583bf3a920c5d3ec27b36ee7d7e9840f0a1fb4a0d864ecbe3e5283d0';
const bytes=fs.readFileSync(path.join(root,rel)),oldBytes=cp.execFileSync('git',['-c','safe.directory='+root,'show','d8d032ee1fc51a009df3d20d8fb64135f9b23be3:'+rel],{maxBuffer:30*1024*1024,cwd:root});
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
assert.equal(sha(bytes),pin);assert.equal(sha(oldBytes),oldPin);
const engineName=process.env.CQ_ENGINE||'chromium',engine=engineName==='webkit'?webkit:chromium;
const mode=engineName==='webkit'?'solo':'pair',locale=engineName==='webkit'?'fr':'en',level=engineName==='webkit'?'A2':'B2';
const scope=process.env.CQ_SCOPE||'natural',lifecycleOnly=scope!=='natural',resetOnly=scope==='reset';
const out=path.join(root,'cq-gameplay-evidence');fs.mkdirSync(out,{recursive:true});
const result={schema:1,scope:resetOnly?'Focused expedition reset using exact completed PAIR checkpoint from run 46236001808':lifecycleOnly?'WebKit lifecycle using prior synthetic campaign fixture and actual FR/A2 SOLO round records from run 46236556639; reconstructed checkpoint, not a fresh gameplay run':'Exact old/new integrated campaign; prior IS/MX/ES/PH/CO completion fixtures; natural JP spawned objects and actual keyboard controls; simulated browser, not physical devices',engine:engineName,mode,locale,level,pin,oldPin,checks:[],rounds:[],errors:[],violations:[],requests:[]};
function record(name,data={}){result.checks.push({name,pass:true,...data});console.log('PASS '+name+' '+JSON.stringify(data));}
function sleep(ms){return new Promise(r=>setTimeout(r,ms))}
async function until(fn,label,ms=12000){const stop=Date.now()+ms;let v;while(Date.now()<stop){v=await fn();if(v)return v;await sleep(50)}throw Error('Timed out: '+label+' last='+JSON.stringify(v))}
const prefix=['IS','MX','ES','PH','CO'],key='lsh.cq.progress.v2';
let serving=oldBytes;
(async()=>{
 const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://127.0.0.1');if(u.pathname==='/'+rel){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(serving)}else if(u.pathname==='/favicon.ico'){res.writeHead(204);res.end()}else{res.writeHead(404);res.end('Not found')}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port,url=origin+'/'+rel+'?lang='+locale+'&level='+level+'&zamek=1&practice=1';
 let browser,page,stage='baseline',capture=false;
 try{
  browser=await engine.launch({headless:true});
  const ctx=await browser.newContext({viewport:{width:1366,height:768},reducedMotion:'reduce'});
  page=await ctx.newPage();page.on('pageerror',e=>result.errors.push({stage,capture,message:e.message,stack:e.stack}));page.on('console',m=>{if(/content security policy|violates the following/i.test(m.text()))result.violations.push({stage,capture,message:m.text(),location:m.location()});if(m.text().startsWith('CQ_CSP '))result.violations.push({stage,capture,event:m.text().slice(7)})});
  await ctx.addInitScript(()=>document.addEventListener('securitypolicyviolation',e=>console.log('CQ_CSP '+JSON.stringify({directive:e.effectiveDirective,blocked:e.blockedURI,source:e.sourceFile,line:e.lineNumber,column:e.columnNumber,sample:e.sample,target:e.target?.tagName||e.target?.nodeName||null,targetId:e.target?.id||null,document:location.href}))))
  page.on('request',r=>result.requests.push(r.url()));
  await ctx.route('**/*',r=>r.request().url().startsWith(origin+'/')||/^(about|data):/.test(r.request().url())?r.continue():r.abort());
  const loaded=()=>until(()=>page.evaluate(()=>typeof window.CQ==='object'&&document.documentElement.dataset.cqAccess==='developer'),'developer app loaded');
  const storage=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  const campaign=()=>page.evaluate(k=>CQ.campaign(JSON.parse(localStorage.getItem(k))),key);
  async function shot(name){if(process.env.CQ_CAPTURE!=='1')return;capture=true;try{await page.screenshot({path:path.join(out,name),caret:'initial',animations:'allow'});await sleep(250)}finally{capture=false}}
  async function styles(label,frames=[page.mainFrame()]){for(const frame of frames){const info=await frame.evaluate(()=>({document:location.href,policy:document.querySelector('meta[http-equiv="Content-Security-Policy" i]')?.content||'',styles:[...document.querySelectorAll('style')].map(e=>({id:e.id,media:e.media,text:e.textContent,sheet:!!e.sheet,rules:e.sheet?.cssRules?.length??null})),body:getComputedStyle(document.body).backgroundColor}));const row={label,document:info.document,body:info.body,styles:info.styles.map(({text,...x})=>{const hash='sha256-'+crypto.createHash('sha256').update(text).digest('base64');return {...x,hash,declared:info.policy.includes("'"+hash+"'"),length:text.length,prefix:text.slice(0,120)}})};console.log('STYLE_AUDIT '+JSON.stringify(row));(result.styles??=[]).push(row);assert.ok(row.styles.every(x=>x.sheet&&x.declared&&x.rules>0),'Each runtime style must be authorized and applied: '+label);}}
  let seeded,s;
  if(!lifecycleOnly){await page.goto(url);await loaded();
  assert.ok(!(await page.evaluate(()=>CQ.PLAYABLE)).includes('JP'));
  // Controlled, explicitly labeled fixture: restore five genuine-format prior rewards through the old app sanitizer.
  seeded=await page.evaluate(({key,prefix,mode,locale,level})=>{
   const C=window.CQ;let raw=C.fresh(123);raw.visitedIntro=true;raw.language=locale;raw.level=level;raw.mode=mode;raw.settings={quality:'balanced',reducedMotion:'on',music:false,effects:false};
   const diagnostic=[];
   for(let i=0;i<prefix.length;i++){
    const id=prefix[i],a=C.rules(id),checkpoint=a.initial(123+i);let data;
    if(a.sanitizeArtifact){
     diagnostic.push({id,keys:Object.keys(a),sanitizer:String(a.sanitizeArtifact),initial:checkpoint});
     const candidates=[checkpoint.payload,checkpoint,{},null];
     const p=checkpoint.payload||{};
     // Derive a valid five-panel fixture using the actual PH adapter's predicate.
     const patterns=Array.isArray(a.patterns)?a.patterns.map(x=>typeof x==='string'?x:x?.id||x?.key||x?.value).filter(Boolean):Object.keys(a.patterns||{});
     diagnostic.at(-1).patterns=patterns;diagnostic.at(-1).validDesign=String(a.validDesign);
     let valid=null;
     const find=(arr)=>{if(arr.length===5){if(a.validDesign(arr))valid=arr;return}for(const p of patterns){if(valid)return;find([...arr,p])}};
     find([]);
     if(valid)candidates.unshift({design:valid,center:p.center,ribbon:p.ribbon});
     for(const v of candidates){try{const accepted=a.sanitizeArtifact(v);if(accepted){data=accepted;break}}catch{}}
     if(!data)return {ok:false,diagnostic};
    }
    raw.completed.push(id);const reward={countryId:id,artifactId:a.artifactId};if(data!==undefined)reward.data=data;raw.artifacts.push(reward);raw.checkpoints[id]=checkpoint;
   }
   const canonical=C.sanitize(raw);
   if(JSON.stringify(canonical.completed)!==JSON.stringify(prefix))return {ok:false,diagnostic,canonical};
   const ok=C.save(localStorage,canonical,key);
   return {ok,canonical,diagnostic};
  },{key,prefix,mode,locale,level});
  console.log('PRIOR_FIXTURE '+JSON.stringify(seeded));
  assert.equal(seeded.ok,true,'old campaign fixture validation');assert.deepEqual(seeded.canonical.completed,prefix);
  const baselineRaw=await page.evaluate(k=>localStorage.getItem(k),key);
  assert.ok(baselineRaw);
  // Actual v1-to-v2 fallback on old bytes, and then real 0.8.1 -> 0.9.0 upgrade.
  await page.evaluate(({key,baselineRaw})=>{localStorage.setItem('lsh.cq.progress.v1',baselineRaw);localStorage.removeItem(key)},{key,baselineRaw});
  await page.reload();await loaded();assert.deepEqual((await storage()).completed,prefix);
  assert.equal(await page.evaluate(k=>localStorage.getItem(k+'.legacy-backup'),key),baselineRaw);
  record('v1 fallback backup and five existing rewards');
  stage='candidate';serving=bytes;await page.reload();await loaded();
  s=await storage();assert.deepEqual(s.completed,prefix);assert.deepEqual(s.artifacts,seeded.canonical.artifacts);assert.ok((await page.evaluate(()=>CQ.PLAYABLE)).includes('JP'));
  assert.equal((await campaign()).chapters.find(c=>c.id==='JP').status,'available');record('0.8.1 -> 0.9.0 preserves prior rewards; JP unlocked');
  // Independently verify locked state and reducer rejection before CO.
  const guards=await page.evaluate(()=>{const s=CQ.fresh(321),v=CQ.reduce(s,{type:'enter',country:'JP'});return {can:CQ.canEnter(s,'JP'),state:v.state.currentCountry,result:v.result}});
  assert.equal(guards.can,false);assert.equal(guards.state,null);assert.equal(guards.result,'chapterUnavailable');record('JP locked without prior countries');
  await styles('candidate atlas before game');
  }else{stage='candidate';serving=bytes;await page.goto(url);await loaded();const fixture=JSON.parse(fs.readFileSync(path.join(__dirname,engineName==='webkit'?'fixtures/cq-jp5b-reconstructed-solo.json':'fixtures/cq-jp5b-completed-pair.json'),'utf8'));await page.evaluate(({key,fixture})=>{const verified=CQ.sanitize(fixture);if(!CQ.save(localStorage,verified,key))throw Error('fixture save');},{key,fixture});await page.reload();await loaded();s=await storage();assert.deepEqual(s.completed,[...prefix,'JP']);assert.deepEqual(s.checkpoints.JP,fixture.checkpoints.JP);assert.equal(s.artifacts.filter(a=>a.countryId==='JP'&&a.artifactId==='jp-christmas-cake').length,1);assert.deepEqual(s.artifacts.filter(a=>a.countryId!=='JP'),fixture.artifacts.filter(a=>a.countryId!=='JP'));assert.equal((await campaign()).next,'AU');record(engineName==='webkit'?'reconstructed completed SOLO checkpoint from actual WebKit round records; canonical unique reward and AU unlock':'exact completed JP fixture from run 46236001808');await styles('candidate restored atlas');}
  let f;let backup;
  async function confirmAction(cancel=false){const dialog=page.locator('dialog[open]').first();await dialog.waitFor({state:'visible',timeout:6000});const buttons=await dialog.locator('button').evaluateAll(es=>es.map(e=>({id:e.id,text:e.textContent.trim(),disabled:e.disabled})));console.log('CONFIRM '+JSON.stringify(buttons));const target=dialog.locator(cancel?'#confirmNo':'#confirmYes');assert.equal(await target.count(),1,'expected confirmation button');await target.click();await dialog.waitFor({state:'hidden',timeout:6000});}
  async function openJapan({replay=false}={}){
   const nav=page.locator('[data-go="atlas"]').filter({visible:true}).first();if(await nav.count())await nav.click();
   const chapter=page.locator('.route-chapter[data-country="JP"]').first();await chapter.waitFor({state:'visible',timeout:12000});await chapter.click();
   const actions=await page.locator('#atlas button').evaluateAll(es=>es.filter(e=>e.getClientRects().length&&!e.disabled).map(e=>({id:e.id,text:e.textContent.trim(),className:e.className})));
   console.log('ATLAS_ACTIONS '+JSON.stringify(actions));
   const travel=page.locator('#travel');
   await travel.click();
   if(replay)await confirmAction();
   await page.locator('#jpArcade').waitFor({state:'visible',timeout:16000});
   return until(async()=>{let f=page.frames().find(f=>f.url()==='about:srcdoc');if(!f)return null;return await f.evaluate(()=>!document.body.classList.contains('jp-awaiting')).catch(()=>false)?f:null},'JP sandbox handshake',16000);
  }
  const loc=()=>page.frameLocator('#jpArcade');
  if(!lifecycleOnly){
  f=await openJapan();
  assert.equal(await page.locator('#jpArcade').getAttribute('sandbox'),'allow-scripts');
  assert.equal(await f.evaluate(()=>mode),mode);
  assert.equal(await f.evaluate(()=>lang),locale);
  assert.equal(await f.evaluate(()=>level),level);
  assert.equal(await loc().locator('#languageSelect').count(),0);
  record('real atlas travel, sandbox and teacher variant');await styles('candidate mounted JP',[page.mainFrame(),f]);
  // The actual game loop spawns the targets. Only read their state; inputs go via real keyboard or UI.
  const snap=()=>f.evaluate(()=>({state,ri,counts:[...counts],correct,wrong,bombHits,score,best,energy,slowUses,time,keys,targets:[...rounds[ri].targets],limits:[...rounds[ri].counts],available:available().map(o=>({slot:o.slot,type:o.type}))}));
  async function startRound(r){
   let st=await snap();
   if(st.state==='intro'){await loc().locator('#keyStart').click();st=await snap()}
   if(st.state==='ready'){if(mode==='pair'){assert.match(await loc().locator('.pair-card').first().innerText(),r%2===0?/Student A/:/Student B/)}await loc().locator('#go').click()}
   await until(async()=>['playing','paused'].includes((await snap()).state),'game playing');
   if(!(await snap()).keys){const k=loc().locator('#keys');if(await k.isVisible())await k.click();else await loc().locator('#mobileKeys').click()}
   assert.equal((await snap()).keys,true);
   await until(async()=>!!(await storage()).checkpoints.JP?.started,'start checkpoint');
  }
  async function playRound(r,penalty=false){
   const deadline=Date.now()+105000;
   let bomb=false,decoy=false,pauseChecked=false;let last=null;
   while(Date.now()<deadline){
    const st=await snap();last=st;
    if(st.state==='paused'){await loc().locator('#resume').click();continue}
    if(st.state==='won'||st.counts.every((n,i)=>n===st.limits[i])||(await storage()).checkpoints.JP?.rounds?.length===r+1)break;
    assert.equal(st.state,'playing','unexpected game state '+JSON.stringify(st));
    if(penalty&&!pauseChecked&&st.correct>=2){await page.keyboard.press('Escape');await until(async()=>(await snap()).state==='paused','pause');const paused=await snap();await sleep(150);assert.equal((await snap()).time,paused.time);await loc().locator('#resume').click();pauseChecked=true;continue}
    let item;
    // In one run intentionally hit a real bomb and a decoy, but never mutate objects or score.
    if(penalty&&!bomb)item=st.available.find(o=>o.type==='bomb');
    if(!item&&penalty&&!decoy)item=st.available.find(o=>o.type!=='bomb'&&!st.targets.includes(o.type));
    const remaining=st.limits.reduce((n,x,i)=>n+x-st.counts[i],0);
    if(!item&&(!penalty||bomb&&decoy||remaining>1))item=st.available.find(o=>{const i=st.targets.indexOf(o.type);return i>=0&&st.counts[i]<st.limits[i]});
    if(item){
     const before=st;
     await page.keyboard.press(String(item.slot));
     const after=await snap();
     if(after.bombHits>before.bombHits){bomb=true;assert.ok(after.score<=before.score)}
     if(after.wrong>before.wrong&&after.bombHits===before.bombHits){decoy=true;assert.ok(after.score<=before.score)}
    }
    await sleep(55);
   }
   await until(async()=>(await storage()).checkpoints.JP?.rounds?.length===r+1,'persisted round '+(r+1),5000);
   const v=await storage(),rec=v.checkpoints.JP.rounds[r];
   assert.deepEqual(rec.counts,[[5,5],[6,6],[7,7]][r]);assert.equal(rec.stats.correct,[10,22,36][r]);assert.equal(rec.mode,mode);assert.equal(rec.lang,locale);assert.equal(rec.level,level);
   assert.equal(v.completed.includes('JP'),r===2);
   if(penalty){assert.ok(bomb&&decoy&&pauseChecked,'real penalties/pause not exercised '+JSON.stringify(last));assert.ok(rec.stats.bombHits>=1&&rec.stats.wrong>=2)}
   result.rounds.push({round:r+1,record:rec,penalty,pauseChecked});record('natural round '+(r+1),{stats:rec.stats,penalty});
   await shot('round-'+(r+1)+'.png');
  }
  await startRound(0);await playRound(0,engineName==='chromium');
  // WebKit plays uninterrupted; Chromium also exercises a true document reload at boundary.
  if(engineName==='chromium'){
   const saved=(await storage()).checkpoints.JP;
   await page.reload();await loaded();
   if(!await page.locator('#jpArcade').isVisible())f=await openJapan();
   else f=await until(async()=>{const x=page.frames().find(x=>x.url()==='about:srcdoc');return x&&await x.evaluate(()=>!document.body.classList.contains('jp-awaiting')).catch(()=>false)?x:null},'reload handshake');
   assert.deepEqual((await storage()).checkpoints.JP,saved);record('reload preserves finished round; next role');
  }else await loc().locator('#next').click();
  await startRound(1);await playRound(1);
  await loc().locator('#next').click();await startRound(2);await playRound(2);
  s=await storage();assert.deepEqual(s.completed,[...prefix,'JP']);assert.equal(s.artifacts.filter(a=>a.countryId==='JP'&&a.artifactId==='jp-christmas-cake').length,1);assert.deepEqual(s.artifacts.filter(a=>a.countryId!=='JP'),seeded.canonical.artifacts);
  assert.equal((await campaign()).next,'AU');record('artifact awarded once; Australia next; prior artifacts intact');
  await loc().locator('#jpPassport').click();await page.locator('#passportArtifactName').waitFor({state:'visible'});
  await until(async()=>{let t=await page.locator('#passportArtifactName').innerText();return /Christmas cake|Gâteau de Noël/i.test(t)},'JP passport content');
  record('real passport Japanese artifact and journal');await shot('passport.png');
  // Explicit backup/rollback and return. Existing old engine does not preserve JP without backup.
  backup=await page.evaluate(k=>localStorage.getItem(k),key);fs.writeFileSync(path.join(out,'test-campaign-backup.json'),backup);
  stage='rollback-baseline';serving=oldBytes;await page.reload();await loaded();assert.deepEqual((await storage()).completed,prefix);
  stage='candidate-restored';serving=bytes;await page.evaluate(({key,backup})=>localStorage.setItem(key,backup),{key,backup});await page.reload();await loaded();
  s=await storage();assert.deepEqual(s.completed,[...prefix,'JP']);assert.deepEqual(s.checkpoints.JP,JSON.parse(backup).checkpoints.JP);record('explicit backup rollback to 0.8.1 and restoration to 0.9.0');
  }else{backup=await page.evaluate(k=>localStorage.getItem(k),key);
    if(!resetOnly){
      await page.locator('[data-go="passport"]').filter({visible:true}).first().click();
      await page.locator('#passportArtifactName').waitFor({state:'visible',timeout:10000});
      await until(async()=>/Gâteau de Noël/i.test(await page.locator('#passportArtifactName').innerText()),'JP passport content');record('restored SOLO passport Japanese artifact and journal');
      const restored=await storage();stage='rollback-baseline';serving=oldBytes;await page.reload();await loaded();assert.deepEqual((await storage()).completed,prefix);
      stage='candidate-restored';serving=bytes;await page.evaluate(({key,backup})=>localStorage.setItem(key,backup),{key,backup});await page.reload();await loaded();s=await storage();assert.deepEqual(s.completed,restored.completed);assert.deepEqual(s.artifacts,restored.artifacts);assert.deepEqual(s.checkpoints.JP,restored.checkpoints.JP);record('WebKit backup rollback to 0.8.1 and restoration to 0.9.0');
    }
  }
  // Completed chapter's Atlas action opens a real replay confirmation. Cancel must preserve the checkpoint.
  const prior=await storage();
  if(!resetOnly){
  await page.locator('[data-go="atlas"]').filter({visible:true}).first().click();
  await page.locator('.route-chapter[data-country="JP"]').first().click();
  await page.locator('#travel').click();await confirmAction(true);
  assert.deepEqual((await storage()).checkpoints.JP,prior.checkpoints.JP);assert.deepEqual((await storage()).artifacts,prior.artifacts);record('cancel replay preserves all progress');
  f=await openJapan({replay:true});
  await until(async()=>(await storage()).checkpoints.JP?.rounds?.length===0,'replay reset');
  let s2=await storage();assert.deepEqual(s2.completed,[...prefix,'JP']);assert.deepEqual(s2.artifacts,prior.artifacts);assert.notEqual(s2.checkpoints.JP.seed,prior.checkpoints.JP.seed);record('atlas replay clears JP checkpoint, keeps artifact exactly once');
  // Child-side reset path: start a replay, pause, and confirm the child request in parent.
  if((await f.evaluate(()=>state))==='intro')await loc().locator('#keyStart').click();
  if((await f.evaluate(()=>state))==='ready')await loc().locator('#go').click();
  await until(async()=>!!(await storage()).checkpoints.JP.started,'replayed round start');
  const replaySeed=(await storage()).checkpoints.JP.seed;
  if((await f.evaluate(()=>state))==='playing'){const pause=loc().locator('#pause');if(await pause.isVisible())await pause.click();else await page.keyboard.press('Escape')}
  await loc().locator('#resetPause').waitFor({state:'visible',timeout:6000});await loc().locator('#resetPause').click();await confirmAction();
  await until(async()=>(await storage()).checkpoints.JP.seed!==replaySeed,'child replay seed changed');
  s2=await storage();assert.deepEqual(s2.artifacts,prior.artifacts);assert.equal(s2.checkpoints.JP.rounds.length,0);record('child pause/reset routes through parent confirmation');
  }else{f=await openJapan({replay:true});record('entered JP replay for child-to-atlas navigation');}
  // JP is an immersive iframe; return via its own real navigation, not hidden parent controls.
  await loc().locator('#jpAtlas').click();await page.locator('#quickReset').waitFor({state:'visible',timeout:10000});record('JP child-to-atlas navigation');
  // User's quick reset is an expedition reset, not a destructive account reset.
  await page.locator('#quickReset').click();await confirmAction();
  await until(async()=>(await storage()).completed.length===0,'reset expedition');const resetState=await storage();assert.deepEqual(resetState.artifacts,[]);assert.equal(resetState.checkpoints.JP,undefined);assert.equal((await campaign()).chapters.find(x=>x.id==='JP').status,'locked');record('reset expedition relocks JP and clears expedition rewards');
  await sleep(250);console.log('CSP_EVIDENCE '+JSON.stringify({errors:result.errors,violations:result.violations}));assert.deepEqual(result.errors,[]);assert.deepEqual(result.violations.filter(v=>v.stage.startsWith('candidate')&&!v.capture),[],'candidate application CSP violations (optional screenshot instrumentation separately recorded)');assert.deepEqual(result.requests.filter(u=>!u.startsWith(origin+'/')&&!/^(about|data):/.test(u)),[]);record('zero page errors, CSP violations and external requests');
  result.pass=true;
 }catch(e){result.pass=false;result.failure=String(e.stack||e);console.error(result.failure);if(page){try{result.failureState=await page.evaluate(k=>({storage:localStorage.getItem(k),main:document.getElementById('main')?.innerText.slice(0,3500),dialog:document.querySelector('dialog[open]')?.innerText}),key)}catch{}try{await shot('failure.png')}catch{}}process.exitCode=1}
 finally{fs.writeFileSync(path.join(out,'result.json'),JSON.stringify(result,null,2));console.log('CQ_GAMEPLAY_RESULT '+JSON.stringify(result));if(browser)await browser.close();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e);process.exitCode=1});
