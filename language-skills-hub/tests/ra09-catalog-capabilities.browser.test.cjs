'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),{chromium,webkit}=require('playwright');
const base='http://127.0.0.1:8765/language-skills-hub/',requested=process.env.RA07_ENGINE;
const engines={chromium,webkit};
if(requested!==undefined)assert.ok(Object.hasOwn(engines,requested),'RA07_ENGINE');
for(const name of requested===undefined?Object.keys(engines):[requested]){
const engine=engines[name];
test('F10 '+name+' catalog capability scope and exact PDF/teacher URL compatibility',{timeout:120000},async()=>{
 const b=await engine.launch({headless:true});
 const ctx=await b.newContext({viewport:{width:1280,height:900},serviceWorkers:'block',reducedMotion:'reduce'});
 try{
  const page=await ctx.newPage(),errors=[],requests=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push(r.url()));
  await page.goto(base+'index.html?skill=cteni');
  const ast=page.locator('[data-topic-id="rl-asteroids"]'),other=page.locator('[data-topic-id="rl-plastic-ocean"]');
  await ast.waitFor();await other.waitFor();
  assert.equal(await page.getByRole('button',{name:/Materiály PDF pro učitele/}).count(),1);
  assert.equal(await ast.getByText('Výsledky',{exact:true}).count(),1);assert.equal(await other.getByText('VÝSLEDKY',{exact:true}).count(),1);
  const teacher=ast.getByText('Test',{exact:true});
  if(await teacher.count()){
   assert.equal(new URL(await teacher.getAttribute('href')).searchParams.get('rehearsalVersion'),'rl-lock-rehearsal-20261120-9');
   const old=other.getByText('TEST',{exact:true});assert.equal(new URL(await old.getAttribute('href')).searchParams.has('rehearsalVersion'),false);
  }
  assert.equal(requests.filter(u=>u.includes('/printouts/')).length,0);
  assert.equal(requests.filter(u=>u.includes('reading-catalog-capabilities')).length,0);
  await ast.getByRole('button',{name:/Materiály PDF pro učitele/}).click();
  await page.waitForFunction(()=>document.querySelector('#materialsPracticeAll')?.hasAttribute('download'));
  assert.equal(requests.filter(u=>u.includes('/manifest-all.json')).length,1);
  await page.locator('#materialsLanguage').selectOption('fr');await page.locator('#materialsLevel').selectOption('C1');
  const href=new URL(await page.locator('#materialsTestAll').getAttribute('href'));
  assert.ok(href.pathname.endsWith('/printouts/rl-asteroids/fr/C1/test-all.pdf'));
  assert.match(href.searchParams.get('v'),/^[a-f0-9]{16}$/);
  assert.equal(await page.locator('#materialsTestAll').getAttribute('download'),'Reading-Lab-Asteroids-fr-C1-test-all.pdf');
  assert.equal(requests.filter(u=>u.includes('/manifest-all.json')).length,1);
  await page.locator('#materialsClose').click();
  await page.route('**/printouts/rl-asteroids/manifest-all.json',r=>r.fulfill({contentType:'application/json',body:JSON.stringify({schema:'RL_PDF_PRINT_ASSET_V1',topic:'rl-asteroids',sourceSha256:'a'.repeat(64),files:[{path:'printouts/rl-plastic-ocean/en/B2/test-all.pdf',bytes:30000,sha256:'b'.repeat(64)}]})}));
  await ast.getByRole('button',{name:/Materiály PDF pro učitele/}).click();
  await page.waitForFunction(()=>document.querySelector('#materialsStatus').textContent.includes('Předgenerovaná PDF nejsou dostupná'));
  assert.match(await page.locator('#materialsTestAll').getAttribute('href'),/print-page\.html/);
  requests.length=0;
  await page.goto(base+'self-check/reading/print-page.html?topic=rl-plastic-ocean&lang=en&level=B2');
  await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('Materiál nelze připravit'));
  assert.equal(await page.locator('#paper').isVisible(),false);assert.equal(await page.locator('#printButton').isEnabled(),false);
  assert.equal(requests.filter(u=>u.includes('/data/cards.json')||u.includes('/cteni/plastic-ocean/')).length,0);
  assert.deepEqual(errors,[]);
 }finally{await ctx.close();await b.close();}
});
}
