'use strict';
// ET5.1/ET6 candidate integration: actual old-to-new loopback origin, real keyboard/touch controls.
// Prior seven destinations use a synthetic valid save, not repeated gameplay.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),https=require('node:https'),a=require('node:assert/strict'),crypto=require('node:crypto');
const {chromium,webkit}=require('playwright');
const {build,root,rel,BASE_SHA}=require('./ET5_candidate_build.cjs');
const source=fs.readFileSync(path.join(__dirname,'ET4_1_CERTIFIED_SOURCE.html'),'utf8'),rules=fs.readFileSync(path.join(__dirname,'ET5_rules.cjs'),'utf8');
const old=fs.readFileSync(path.join(root,rel),'utf8'),candidate=build(old,source,rules);
const cfg=JSON.parse(source.match(/const LEVELS=(.*);/)[1]);
const name=process.env.CQ_ENGINE||'chromium',tls=process.env.CQ_TLS==='1';
a.ok(['chromium','webkit'].includes(name));
const lang=name==='webkit'?'fr':'en',level=name==='webkit'?'B2':'B1',mode=name==='webkit'?'solo':'pair';
const prefix=['IS','MX','ES','PH','CO','JP','AU'],key='lsh.cq.progress.v2',gate='lsh:temporary-test-lock:developer:v1';
const fixture=JSON.parse(fs.readFileSync(path.join(root,'language-skills-hub/tests/fixtures/cq-jp5b-completed-pair.json'),'utf8'));
const out=path.join(root,'cq-et5-evidence',name);fs.mkdirSync(out,{recursive:true});
const result={scope:'Actual ET5 candidate loopback integration; synthetic seven-country save; no Pages or physical-device certification',candidateSha:candidate.report.sha256,engine:name,tls,lang,level,mode,checks:[],rounds:[],requests:[],serverRequests:[],errors:[],csp:[],workers:[]};
function record(label,detail={}){result.checks.push({label,...detail});console.log('PASS '+label+' '+JSON.stringify(detail))}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn,label,ms=20000){const limit=Date.now()+ms;while(Date.now()<limit){const v=await fn();if(v)return v;await sleep(75)}throw Error('Timeout: '+label)}
const dirs=[[1,0,'ArrowRight'],[-1,0,'ArrowLeft'],[0,1,'ArrowDown'],[0,-1,'ArrowUp']];
const coord=(x,y)=>x+','+y;
function pathTo(grid,from,to,allowMist=false,avoid=null){
 const q=[{x:from[0],y:from[1],path:[]}],seen=new Set([from.join(',')]);
 for(let j=0;j<q.length;j++){const v=q[j];if(v.x===to[0]&&v.y===to[1])return v.path;
  for(const [dx,dy,k] of dirs){const x=v.x+dx,y=v.y+dy,t=grid[y]?.[x],id=coord(x,y);
   if(!seen.has(id)&&(t==='.'||allowMist&&t==='M')&&(!avoid||!avoid.has(id))){seen.add(id);q.push({x,y,path:[...v.path,{x,y,k}]})}}}
 return null;
}
function blastZone(grid,pos,radius){const hit=new Set([pos.join(',')]);for(const [dx,dy] of dirs)for(let k=1;k<=radius;k++){const x=pos[0]+dx*k,y=pos[1]+dy*k,v=grid[y]?.[x];if(!v||v==='#')break;hit.add(coord(x,y));if(v==='M')break}return hit}
let inputCount=0;
async function input(f,k){await f.locator('#board').press(k);inputCount++}
async function state(f){return f.locator('#board').evaluate(c=>({pos:c.dataset.player.split(',').map(Number),grid:c.dataset.grid.split('/').map(r=>r.split('')),round:Number(c.dataset.round),phase:document.body.dataset.phase,count:Number(document.querySelector('#count').textContent.split('/')[0]),charge:document.body.dataset.phase==='play'&&document.querySelector('#pulse').disabled,score:Number(document.querySelector('#score').textContent),hp:document.querySelector('#hearts').textContent.split('♥').length-1}))}
async function finishCharge(f){
 let s=await state(f);if(!s.charge)return;
 const avoid=blastZone(s.grid,s.pos,3);let best=null;
 for(let y=1;y<s.grid.length-1;y++)for(let x=1;x<s.grid[0].length-1;x++){if(s.grid[y][x]!=='.'||avoid.has(coord(x,y)))continue;const route=pathTo(s.grid,s.pos,[x,y]);if(route&&route.length<=3&&(!best||route.length<best.length))best=route}
 for(const v of best||[]){s=await state(f);if(s.phase!=='play'||!s.charge)return;await input(f,v.k)}
 for(let j=0;j<3;j++){s=await state(f);if(s.phase!=='play'||!s.charge)break;await input(f,'.')}
}
async function navigate(f,to,expectedCount){
 for(let j=0;j<520;j++){const s=await state(f);
  if(s.phase!=='play'||(expectedCount!==null&&s.count>=expectedCount)||(expectedCount===null&&s.pos.join(',')===to.join(',')))return s;
  if(s.charge){await finishCharge(f);continue}
  const route=pathTo(s.grid,s.pos,to,true);a.ok(route&&route.length,'path to '+to+' from '+s.pos);
  const v=route[0];if(s.grid[v.y][v.x]==='M'){await input(f,'Space');await finishCharge(f)}else await input(f,v.k);
 }throw Error('navigation exhausted to '+to)
}
let serving=old;
async function run(){
 const handler=(req,res)=>{const u=new URL(req.url,'http://127.0.0.1');result.serverRequests.push(u.pathname);
  if(u.pathname==='/'+rel){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(serving)}
  else if(u.pathname==='/favicon.ico'){res.writeHead(204);res.end()}else{res.writeHead(404);res.end('Not found')}};
 const server=tls?https.createServer({key:fs.readFileSync(process.env.CQ_TLS_KEY),cert:fs.readFileSync(process.env.CQ_TLS_CERT)},handler):http.createServer(handler);
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin=(tls?'https':'http')+'://127.0.0.1:'+server.address().port,url=origin+'/'+rel+'?lang='+lang+'&level='+level+'&zamek=1&practice=1';
 let browser,page,context;
 try{
  browser=await ({chromium,webkit})[name].launch({headless:true});
  // Do not inject a service-worker blocker or screenshot CSS into WebKit sandbox.
  context=await browser.newContext({viewport:{width:1366,height:820},hasTouch:true,ignoreHTTPSErrors:tls,serviceWorkers:'allow',reducedMotion:'reduce'});
  context.on('serviceworker',w=>result.workers.push(w.url()));
  await context.addInitScript(()=>document.addEventListener('securitypolicyviolation',e=>console.log('CQ_ET_CSP '+JSON.stringify({directive:e.effectiveDirective,blocked:e.blockedURI,source:e.sourceFile,line:e.lineNumber}))));
  page=await context.newPage();page.on('pageerror',e=>result.errors.push(e.stack||e.message));
  page.on('console',m=>{if(/content security policy|violates the following|CQ_ET_CSP/i.test(m.text()))result.csp.push(m.text())});
  page.on('request',r=>result.requests.push(r.url()));
  await context.route('**/*',r=>r.request().url().startsWith(origin+'/')||/^(about|data):/.test(r.request().url())?r.continue():r.abort());
  const loaded=()=>page.waitForFunction(()=>typeof window.CQ==='object'&&document.documentElement.dataset.cqAccess==='developer',null,{timeout:20000});
  const storage=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  const campaign=()=>page.evaluate(k=>CQ.campaign(JSON.parse(localStorage.getItem(k))),key);
  const primary=f=>f.locator('#dlgActions button.primary');
  async function getFrame(){
   return until(async()=>{const f=page.frames().find(x=>x.parentFrame()===page.mainFrame()&&x.url()==='about:srcdoc');
    if(!f)return null;return await f.evaluate(()=>!!document.querySelector('#board')&&!['connecting',undefined].includes(document.body.dataset.phase)).catch(()=>false)?f:null;},'ET iframe handshake');
  }
  async function openET(){
   if(await page.locator('#etArcade').isVisible())return getFrame();
   const nav=page.locator('[data-go="atlas"]').filter({visible:true}).first();if(await nav.count())await nav.click();
   const chapter=page.locator('.route-chapter[data-country="ET"]').first();await chapter.waitFor({state:'visible'});await chapter.click();await page.locator('#travel').click();
   await page.locator('#etArcade').waitFor({state:'visible'});return getFrame();
  }
  async function checkStyles(label,frames=[page.mainFrame()]){
   for(const f of frames){const info=await f.evaluate(()=>({policy:document.querySelector('meta[http-equiv="Content-Security-Policy" i]')?.content||'',styles:[...document.querySelectorAll('style')].map(e=>({id:e.id,text:e.textContent,sheet:!!e.sheet,rules:e.sheet?.cssRules?.length??0}))}));
    a.ok(info.styles.length>0,label+' styles');for(const style of info.styles){const hash=crypto.createHash('sha256').update(style.text).digest('base64');a.ok(style.sheet&&style.rules>0&&info.policy.includes("'sha256-"+hash+"'"),label+' stylesheet '+style.id)}
   }await sleep(120);a.deepEqual(result.errors,[],label+' JS');a.deepEqual(result.csp,[],label+' CSP')
  }
  async function checkLayout(f,label,width,height){
   await page.setViewportSize({width,height});
   await f.waitForFunction(w=>innerWidth===w,width,{timeout:10000});
   const layout=await f.evaluate(()=>{
    const selectors=['.topright button','#dlgActions button','.dpad button','.act button','.actions button'];
    const rects=[...document.querySelectorAll(selectors.join(','))].filter(e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden').map(e=>{const r=e.getBoundingClientRect();return {id:e.id||e.textContent.trim(),left:r.left,right:r.right,width:r.width,height:r.height}});
    const board=document.querySelector('#board').getBoundingClientRect(),vw=document.documentElement.clientWidth;
    return {width:innerWidth,clientWidth:vw,scroll:document.documentElement.scrollWidth,board:{left:board.left,right:board.right,width:board.width,height:board.height},controls:rects};
   });
   a.ok(layout.scroll<=layout.width+3&&layout.board.width>0&&layout.board.height>0&&layout.board.left>=-1&&layout.board.right<=layout.width+1,label+' document/board: '+JSON.stringify(layout));
   for(const r of layout.controls){a.ok(r.left>=-1&&r.right<=layout.width+1,label+' clipped control: '+JSON.stringify(r));a.ok(r.width>=43&&r.height>=43,label+' undersized control: '+JSON.stringify(r))}
   const shell=await page.evaluate(()=>({w:innerWidth,scroll:document.documentElement.scrollWidth}));
   a.ok(shell.scroll<=shell.w+3,label+' shell overflow '+JSON.stringify(shell));
   record('responsive '+label+' '+width+'x'+height,{width:layout.width,scroll:layout.scroll,controlCount:layout.controls.length});
  }
  async function start(f){
   await f.locator('#stepChoice').check();await primary(f).click();
   await f.locator('.brief').waitFor({state:'visible'});
   if(mode==='pair'){await primary(f).click();await f.waitForFunction(()=>document.body.dataset.phase==='handoff');a.equal(await f.locator('.brief,.et4-pair').count(),0,'private briefing concealed')}
   await primary(f).click();await f.waitForFunction(()=>document.body.dataset.phase==='play');
  }
  const capture=async(file)=>{if(name==='chromium')await page.screenshot({path:path.join(out,file)})};
  await page.goto(url);await page.evaluate(k=>localStorage.setItem(k,'enabled'),gate);await page.reload();await loaded();
  a.ok(!(await page.evaluate(()=>CQ.PLAYABLE)).includes('ET'));
  const seeded=await page.evaluate(({fixture,key,lang,level,mode,prefix})=>{
   const scores=[900,2100,3645],hits=[6,8,10];
   const au={missionVersion:1,seed:123456,started:true,rounds:scores.map((score,round)=>({round,stats:{score,hits:hits[round],shots:hits[round],quizCorrect:0,powerUsed:0,emptyBoard:false},lang,level,mode}))};
   const raw={...fixture,language:lang,level,mode,currentCountry:'AU',completed:prefix,artifacts:[...fixture.artifacts,{countryId:'AU',artifactId:'au-summer-lantern'}],checkpoints:{...fixture.checkpoints,AU:au},visitedIntro:true,settings:{...fixture.settings,music:false,effects:false,reducedMotion:'on'}};
   const s=CQ.sanitize(raw);if(!CQ.save(localStorage,s,key))throw Error('fixture save');return s;
  },{fixture,key,lang,level,mode,prefix});
  a.deepEqual(seeded.completed,prefix,'valid synthetic seven-country legacy save');a.equal(seeded.artifacts.length,7);
  await page.reload();await loaded();a.deepEqual((await storage()).completed,prefix);
  serving=candidate.html;await page.reload();await loaded();
  let s=await storage();a.deepEqual(s.completed,prefix);a.deepEqual(s.artifacts,seeded.artifacts);a.deepEqual(s.checkpoints.AU,seeded.checkpoints.AU);
  a.ok((await page.evaluate(()=>CQ.PLAYABLE)).includes('ET'));a.equal(await page.evaluate(()=>CQ.canEnter(CQ.fresh(123),'ET')),false);
  a.equal((await campaign()).chapters.find(c=>c.id==='ET').status,'available');
  record('actual 0.10.0 -> 0.11.0 migration, seven prior rewards and ET gating');
  await checkStyles('candidate atlas');
  let f=await openET();
  a.equal(await page.locator('#etArcade').getAttribute('sandbox'),'allow-scripts');
  a.equal(await f.locator('html').getAttribute('lang'),lang);a.equal(await f.locator('body').getAttribute('data-cq-level'),level);
  a.equal(await f.locator('#et4Lang,#et4Level,#soloChoice,#pairChoice').count(),0);
  a.equal(await f.evaluate(()=>{try{void parent.localStorage;return false}catch{return true}}),true);
  await checkStyles('ET iframe initial',[page.mainFrame(),f]);record('isolated iframe and parent-owned language, CEFR and mode');
  for(let r=0;r<3;r++){
   a.equal((await state(f)).round,r+1);await start(f);
   await until(async()=>((await storage()).checkpoints.ET?.activeRound)===r,'saved start '+r);
   if(r===1){
    const checkpoint=(await storage()).checkpoints.ET;await input(f,'ArrowRight');await page.reload();await loaded();f=await openET();
    a.deepEqual((await storage()).checkpoints.ET,checkpoint);const initial=await state(f);
    a.deepEqual(initial.pos,cfg[r].start);a.equal(initial.score,checkpoint.rounds[0].stats.score);a.equal(initial.count,0);
    record('interrupted second room restarts without discarding first');await start(f)
   }
   const before=inputCount;
   for(let j=0;j<cfg[r].pieces.length;j++){const piece=cfg[r].pieces[j],s=await navigate(f,piece.slice(0,2),j+1);a.ok(s.count>=j+1,'real controls recovered fragment '+piece[2])}
   await navigate(f,cfg[r].exit,null);
   await f.waitForFunction(()=>document.body.dataset.phase==='reveal',null,{timeout:15000});
   await until(async()=>((await storage()).checkpoints.ET?.rounds?.length||0)===r+1,'durable round '+r);
   s=await storage();const rec=s.checkpoints.ET.rounds[r],child=await state(f);
   a.deepEqual(rec.stats.fragments,cfg[r].pieces.map(x=>x[2]));a.equal(rec.stats.score,child.score);a.equal(rec.stats.hearts,child.hp);
   a.equal(rec.lang,lang);a.equal(rec.level,level);a.equal(rec.mode,mode);
   a.deepEqual(s.artifacts.filter(x=>x.countryId!=='ET'),seeded.artifacts);
   a.equal(s.artifacts.filter(x=>x.countryId==='ET').length,r===2?1:0);
   result.rounds.push({...rec,inputs:inputCount-before});record('real controls and acknowledged round '+(r+1),rec);
   await capture('round-'+(r+1)+'.png');await checkStyles('round '+(r+1),[page.mainFrame(),f]);
   if(r<2){await page.reload();await loaded();f=await openET();a.equal((await state(f)).round,r+2,'reopen resumes next room')}
  }
  s=await storage();a.deepEqual(s.completed,[...prefix,'ET']);a.equal(s.artifacts.find(x=>x.countryId==='ET').artifactId,'et-lost-calendar');
  const summary=await campaign();a.equal(summary.chapters.filter(c=>c.status==='completed').length,8,'all campaign chapters complete');a.equal(summary.complete,true);a.equal(summary.next,null);result.campaign=summary;
  await primary(f).click();await f.waitForFunction(()=>document.body.dataset.phase==='final');
  a.equal(await f.locator('.et4-reflection').count(),1);await capture('final.png');
  for(const [w,h] of [[320,700],[390,844],[844,390]])await checkLayout(f,'final dialog',w,h);
  await page.setViewportSize({width:1366,height:820});
  const passportName=lang==='fr'?'Passeport':'Passport';
  await f.locator('#dlgActions button').filter({hasText:passportName}).last().click();
  await page.locator('#passportArtifactName').waitFor({state:'visible'});
  await until(async()=>/Lost Calendar|calendrier perdu/i.test(await page.locator('#passportArtifactName').innerText()),'ET passport artifact');
  record('eight campaign artifacts and actual passport');await capture('passport.png');
  await checkStyles('passport');
  const beforeReplay=await storage();await page.locator('[data-go="atlas"]').filter({visible:true}).first().click();await page.locator('.route-chapter[data-country="ET"]').first().click();
  await page.locator('#travel').click();const dialog=page.locator('dialog[open]').first();await dialog.waitFor({state:'visible'});await dialog.locator('#confirmNo').click();await dialog.waitFor({state:'hidden'});
  a.deepEqual(await storage(),beforeReplay,'cancel replay keeps all progress');
  await page.locator('#travel').click();await dialog.waitFor({state:'visible'});await dialog.locator('#confirmYes').click();await dialog.waitFor({state:'hidden'});
  f=await getFrame();s=await storage();a.deepEqual(s.completed,beforeReplay.completed);a.deepEqual(s.artifacts,beforeReplay.artifacts);a.equal(s.checkpoints.ET.rounds.length,0);
  record('confirmed replay preserves earned artifact');
  for(const [width,height] of [[320,700],[360,780],[390,844],[844,390],[768,1024]]){
   await checkLayout(f,'replay arrival',width,height);await capture('viewport-'+width+'x'+height+'.png')
  }
  await page.setViewportSize({width:390,height:844});await start(f);
  for(const [width,height] of [[320,700],[390,844],[844,390],[768,1024]])await checkLayout(f,'active game',width,height);
  await page.setViewportSize({width:390,height:844});
  const beforeTouch=await state(f),direction=f.locator('[data-dir="1,0"]');await direction.tap();
  const afterTouch=await state(f);a.equal(afterTouch.phase,'play');a.deepEqual(afterTouch.pos,[beforeTouch.pos[0]+1,beforeTouch.pos[1]],'touch direction moves exactly one tile');
  record('touch input on mobile viewport',{from:beforeTouch.pos,to:afterTouch.pos});
  await checkStyles('mobile',[page.mainFrame(),f]);
  await sleep(400);
  const outside=result.requests.filter(u=>!u.startsWith(origin+'/')&&!/^(about|data):/.test(u));
  a.deepEqual(outside,[]);a.deepEqual(result.errors,[]);a.deepEqual(result.csp,[]);a.deepEqual(result.workers,[]);
  a.ok(result.serverRequests.every(p=>['/'+rel,'/favicon.ico'].includes(p)));
  record('strict offline and browser/CSP checks passed');
 }catch(e){result.failure=String(e.stack||e);if(page&&name==='chromium')await page.screenshot({path:path.join(out,'failure.png')}).catch(()=>{});throw e}
 finally{fs.writeFileSync(path.join(out,'results.json'),JSON.stringify(result,null,2));if(browser)await browser.close();await new Promise(r=>server.close(r))}
}
run().catch(e=>{console.error(e);process.exitCode=1});
