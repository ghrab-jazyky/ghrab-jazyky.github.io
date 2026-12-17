'use strict';
// Audit 2026-12-16: fixed links, saved progress, game layer, phone dock,
// no age data and level-specific clues. Real UI in Chromium, no state injection.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const BASE='http://127.0.0.1:8765/language-skills-hub/konverzace/city-quest-f2/index.html';

async function open(browser,query,width=1280,height=900,touch=false){
 const context=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch&&width<900});
 const page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await page.goto(BASE+query,{waitUntil:'load'});
 await page.locator('#f1Stations button').first().waitFor();
 return {page,context,errors};
}
async function solveExplore(page,language,level){
 const total=await page.evaluate(l=>window.CityQuestF2Engine.answerCount(l),level);
 for(let round=0;round<total;round++){
  const index=await page.evaluate(({language,level,round})=>{
   const F=window.CityQuestF1Engine,G=window.CityQuestF2Engine,q=F.explore[round];
   return G.orderChoices(G.exploreChoices(q,level,round),language,level,1,round).indexOf(q.correct);
  },{language,level,round});
  await page.locator('#f1Panel .f2-choice-list button').nth(index).click();
 }
}

test('Fixed catalogue link locks language and level; free link stays free',{timeout:90000},async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{
  let {page,context,errors}=await open(browser,'?practice=1&lang=de&level=B2&zamek=1');
  assert.equal(await page.locator('#f2Language').isDisabled(),true);
  assert.equal(await page.locator('#f2Level').isDisabled(),true);
  assert.match(await page.locator('#cqLockedBadge').innerText(),/Deutsch · B2/);
  assert.equal(await page.locator('#cqBackLink').isVisible(),false);
  assert.equal(await page.locator('#metroPilotToggle').isDisabled(),false,'journey mode stays free');
  assert.deepEqual(errors,[]);await context.close();
  ({page,context,errors}=await open(browser,'?practice=1&lang=de&level=B2'));
  assert.equal(await page.locator('#f2Language').isDisabled(),false);
  assert.equal(await page.locator('#cqLockedBadge').isVisible(),false);
  await context.close();
  ({page,context,errors}=await open(browser,'?lang=xx&level=B2&zamek=1'));
  assert.equal(await page.locator('#f2Language').isDisabled(),false,'invalid pair is not locked');
  assert.equal(await page.locator('#cqBackLink').count(),0,'any zamek link has no way back to LSH');
  await context.close();
  // 17. 12. 2026: phones, landscape phones and tablets keep students in the game too.
  for(const [w,h] of [[390,844],[844,390],[768,1024]]){
   ({page,context,errors}=await open(browser,'?practice=1&lang=es&level=A2&zamek=1',w,h,true));
   assert.equal(await page.locator('#cqBackLink').count(),0,'no LSH link on '+w+'x'+h);
   assert.equal(await page.locator('a[href*="index.html"]').count(),0,'no catalogue link on '+w+'x'+h);
   assert.deepEqual(errors,[]);await context.close();
  }
  ({page,context,errors}=await open(browser,'?practice=1',390,844,true));
  assert.equal(await page.locator('#cqBackLink').isVisible(),true,'catalogue preview keeps the LSH link');
  await context.close();
 }finally{await browser.close();}
});

test('Progress, stars and journey mode survive a reload in the same tab',{timeout:90000},async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{
  const {page,context,errors}=await open(browser,'?lang=es&level=B1');
  await page.locator('#metroPilotToggle').click();
  await solveExplore(page,'es','B1');
  assert.match(await page.locator('#f1ProgressText').innerText(),/^1\s*\/\s*8/);
  assert.equal(await page.locator('#cqStarTotal').innerText(),'★ 3 / 24');
  assert.equal(await page.locator('#f1Panel .cq-stamp').count(),1);
  await page.reload({waitUntil:'load'});await page.locator('#f1Stations button').first().waitFor();
  assert.match(await page.locator('#f1ProgressText').innerText(),/^1\s*\/\s*8/);
  assert.equal(await page.locator('#cqStarTotal').innerText(),'★ 3 / 24');
  assert.equal(await page.locator('#metroPilotToggle').getAttribute('aria-pressed'),'true');
  // A different launch language starts a new session.
  await page.goto(BASE+'?lang=fr&level=B1');await page.locator('#f1Stations button').first().waitFor();
  assert.match(await page.locator('#f1ProgressText').innerText(),/^0\s*\/\s*8/);
  assert.deepEqual(errors,[]);await context.close();
 }finally{await browser.close();}
});

test('A wrong answer costs a star; the story frame and passport are localized',{timeout:90000},async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{
  const {page,context,errors}=await open(browser,'?lang=de&level=A2');
  assert.match(await page.locator('#f1Panel .cq-story').innerText(),/Lena/);
  const wrong=await page.evaluate(()=>{
   const F=window.CityQuestF1Engine,G=window.CityQuestF2Engine,q=F.explore[0];
   const ordered=G.orderChoices(G.exploreChoices(q,'A2',0),'de','A2',1,0);
   return ordered.findIndex(id=>id!==q.correct);
  });
  await page.locator('#f1Panel .f2-choice-list button').nth(wrong).click();
  await solveExplore(page,'de','A2');
  assert.equal(await page.locator('#f1Panel .cq-stamp').getAttribute('data-stars'),'2');
  assert.equal(await page.locator('#cqStarTotal').innerText(),'★ 2 / 24');
  assert.match(await page.locator('#f1Panel .cq-stamp').innerText(),/Stempel erhalten/);
  assert.deepEqual(errors,[]);await context.close();
 }finally{await browser.close();}
});

test('A2 and B1 have their own clues; B1 offers four places',{timeout:90000},async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{
  const clue={};
  for(const level of ['A1','A2','B1']){
   const {page,context}=await open(browser,'?lang=en&level='+level);
   clue[level]=await page.locator('#f1Panel .f2-prompt').innerText();
   if(level==='B1')assert.equal(await page.locator('#f1Panel .f2-choice-list button').count(),4);
   await context.close();
  }
  assert.notEqual(clue.A1,clue.A2);assert.notEqual(clue.A1,clue.B1);assert.notEqual(clue.A2,clue.B1);
 }finally{await browser.close();}
});

test('Phone portrait docks the metro decision next to the network; landscape shows map and task together',{timeout:90000},async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{
  let {page,context,errors}=await open(browser,'?lang=en&level=B2',390,844,true);
  await page.locator('#metroPilotToggle').click();
  await page.locator('#f1Stations button').nth(4).click();
  await page.waitForTimeout(300);
  const dock=await page.evaluate(()=>{
   const row=document.querySelector('#f1Panel .cq-dock'),r=row?.getBoundingClientRect(),map=document.getElementById('metroNetworkViewport').getBoundingClientRect();
   return row&&{position:getComputedStyle(row).position,bottom:r.bottom,top:r.top,mapVisible:map.bottom>0&&map.top<innerHeight,h:innerHeight};
  });
  assert.ok(dock,'docked decision');
  assert.equal(dock.position,'fixed');
  assert.ok(dock.bottom<=dock.h&&dock.top>dock.h/2,'dock sits in the lower half');
  assert.ok(dock.mapVisible,'network visible together with the decision');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth<=1),true);
  assert.deepEqual(errors,[]);await context.close();
  ({page,context,errors}=await open(browser,'?lang=en&level=B2',844,390,true));
  await page.locator('#f1Stations button').nth(1).click();
  const side=await page.evaluate(()=>{
   const m=document.querySelector('.layout>.map-card').getBoundingClientRect(),p=document.querySelector('.layout>.sidebar').getBoundingClientRect();
   return {sideBySide:m.right<=p.left+2,sameRow:Math.abs(m.top-p.top)<4};
  });
  assert.deepEqual(side,{sideBySide:true,sameRow:true});
  assert.deepEqual(errors,[]);await context.close();
 }finally{await browser.close();}
});

test('Teacher panel has no age data; M08 gives a real reason in four languages',{timeout:90000},async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{
  const reason={en:/has never travelled on the metro alone/,es:/nunca ha viajado sola en metro/,de:/noch nie allein U-Bahn gefahren/,fr:/n'a jamais pris le métro seule/};
  for(const language of ['en','es','de','fr']){
   const {page,context,errors}=await open(browser,'?lang='+language+'&level=B2');
   assert.doesNotMatch(await page.locator('#cqTeacherMeta').textContent(),/let\b|\d+\s*[–-]\s*\d+\s*let/);
   await page.locator('#metroPilotToggle').click();
   await page.locator('#f1Stations button').nth(7).click();
   assert.match(await page.locator('#f1Panel').innerText(),reason[language]);
   assert.deepEqual(errors,[]);await context.close();
  }
 }finally{await browser.close();}
});
