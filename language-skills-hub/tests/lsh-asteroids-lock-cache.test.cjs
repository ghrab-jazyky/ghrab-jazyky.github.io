'use strict';
/* Regression: stale browser caches must never silently hide the real Asteroids
 * rehearsal after a GitHub Pages release. Other labs remain unchanged. */
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const release='rl-lock-rehearsal-20261120-9';
const catalogRelease='cq-dev-preview-081';
test('Asteroids teacher and standalone mobile trainer pin fresh JS and CSS',()=>{
 const reading=read('self-check/reading/teacher.html');
 const mobile=read('self-check/session/gesture-trainer.html');
 const index=read('index.html');
 for(const asset of ['../session/teacher-ux.js','../session/session.css'])
  assert.ok(reading.includes(asset+'?v='+release),'Reading teacher misses '+asset);
 for(const asset of ['teacher-ux.js','session.css','gesture-trainer-page.js'])
  assert.ok(mobile.includes(asset+'?v='+release),'Mobile trainer misses '+asset);
 assert.ok(index.includes('assets/hub.js?v='+catalogRelease),'Catalog JS may be stale');
 const student=read('self-check/reading/index.html');
 const listeningStudent=read('self-check/listening/student.html');
 const listeningTeacher=read('self-check/listening/teacher.html');
 for(const [label,html,asset] of [
  ['Reading teacher',reading,'../session/unlock-gestures.js'],
  ['Reading student',student,'../session/unlock-gestures.js'],
  ['Listening student',listeningStudent,'../session/unlock-gestures.js'],
  ['Listening teacher',listeningTeacher,'../session/unlock-gestures.js'],
  ['QR mobile',mobile,'unlock-gestures.js']
 ])assert.ok(html.includes(asset+'?v='+release),label+' must load the new common recognizer');
 assert.ok(listeningTeacher.includes('../session/teacher-ux.js?v='+release),'Listening teacher must see the new instructions');
 const teacherUX=read('self-check/session/teacher-ux.js');
 assert.ok(teacherUX.includes("target.searchParams.set('rehearsalVersion','"+release+"')"),'Teacher QR must use current rehearsal version');
});
test('only Reading Asteroids TEST navigation pins the new teacher page',()=>{
 const hub=read('assets/hub.js');
 // Test the actual catalog URL function, not a particular implementation syntax.
 const start='/* BEGIN GENERATED RA09 CATALOG CAPABILITIES */',end='/* END GENERATED RA09 CATALOG CAPABILITIES */';
 const a=hub.indexOf(start),b=hub.indexOf(end);
 const c=hub.indexOf('function testSetupUrl(e){'),d=hub.indexOf('\nfunction practiceKeyUrl(e){',c);
 assert.ok(a>=0&&b>a&&c>b&&d>c,'Cannot locate exact registry and URL function');
 const vm=require('node:vm');
 const entries=JSON.parse(read('data/cards.json')).entries;
 const ast=entries.find(e=>e.id==='rl-asteroids');assert.ok(ast);
 const cases=[...entries,{...ast,relative:'cteni/plastic-ocean/index.html'},{...ast,languages:['en']},{...ast,levels:['B2']}];
 const run=hub.slice(a,b+end.length)+'\n'+hub.slice(c,d)+'\nJSON.stringify(JSON.parse(casesJson).map(e=>testSetupUrl(e)))';
 const urls=JSON.parse(vm.runInNewContext(run,{URL,casesJson:JSON.stringify(cases),
  document:{baseURI:'https://example.test/language-skills-hub/index.html'},
  byId:id=>({value:id==='language'?'en':'B2'})},{timeout:2000}));
 assert.equal(urls.length,cases.length);
 cases.forEach((entry,i)=>{
  if(!['cteni','poslech'].includes(entry.skill)){assert.equal(urls[i],'');return;}
  const url=new URL(urls[i]);
  assert.ok(url.pathname.endsWith(entry.skill==='cteni'?'/self-check/reading/teacher.html':'/self-check/listening/teacher.html'));
  assert.equal(url.searchParams.get('topic'),entry.id);
  assert.equal(url.searchParams.get('lang'),entry.languages.includes('en')?'en':null);
  assert.equal(url.searchParams.get('level'),entry.levels.includes('B2')?'B2':null);
  assert.equal(url.searchParams.get('rehearsalVersion'),i<entries.length&&entry.id==='rl-asteroids'?release:null);
 });
 const teacher=read('self-check/session/teacher-ux.js');
 assert.match(teacher,/new URLSearchParams\(location\.search\)\.get\('topic'\)/);
 assert.match(teacher,/return topic==='rl-asteroids'/);
});
