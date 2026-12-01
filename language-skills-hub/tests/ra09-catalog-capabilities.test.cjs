'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const core=require('../self-check/reading/reading-core.js');
const {createReadingCatalogRegistry,readingCatalogRegistry:r}=require('../scripts/reading-catalog-capabilities.cjs');
const {expected,targets}=require('../scripts/reading-catalog-capabilities-bundle.cjs');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const catalog=JSON.parse(read('data/cards.json'));
const entry=catalog.entries.find(e=>e.id==='rl-asteroids');
test('F10 exact generated registry, one enabled card and legacy URLs',()=>{
 for(const file of targets)assert.equal(read(file),expected(file));
 const p=r.forEntry(entry);assert.ok(Object.isFrozen(p)&&Object.isFrozen(p.pdf)&&Object.isFrozen(p.languages));
 assert.equal(p.rehearsalVersion,'rl-lock-rehearsal-20261120-9');assert.equal(p.titleCaseActions,true);
 for(const e of catalog.entries)assert.equal(!!r.forEntry(e),e.id==='rl-asteroids');
 assert.deepEqual(p.languages,core.referenceProfileForCatalog(entry).languages);
 assert.deepEqual(p.levels,core.referenceProfileForCatalog(entry).levels);
 const manifest=JSON.parse(read(p.pdf.manifestPath));assert.equal(manifest.files.length,96);assert.ok(r.validManifest(p,manifest));
 for(const lang of p.languages)for(const level of p.levels)for(const mode of ['practice','test'])for(const format of ['text','all']){
  const f=r.pdfFile(p,lang,level,mode,format);
  assert.equal(f.path,'printouts/rl-asteroids/'+lang+'/'+level+'/'+mode+'-'+format+'.pdf');
  assert.equal(f.download,'Reading-Lab-Asteroids-'+lang+'-'+level+'-'+mode+'-'+format+'.pdf');
  assert.ok(manifest.files.some(x=>x.path===f.path));
 }
 for(const change of [{skill:'poslech'},{relative:'cteni/plastic-ocean/index.html'},{languages:['en']},{levels:['B2']},{id:'rl-plastic-ocean'}])assert.equal(r.forEntry({...entry,...change}),null);
 assert.equal(r.pdfFile({...p},'en','B2','test','all'),null);
});
test('F10 synthetic two-variant registry: explicit capability and fail-closed paths',()=>{
 const config={topicId:'rl-f10-canary',relative:'cteni/f10-canary/index.html',languages:['es','fr'],levels:['B1'],titleCaseActions:false,rehearsalVersion:null,pdfDownloadStem:'Reading-Lab-Canary'};
 const canary=createReadingCatalogRegistry([config]),p=canary.forTopic(config.topicId),e={id:config.topicId,skill:'cteni',relative:config.relative,languages:config.languages,levels:config.levels};
 assert.equal(r.forTopic(config.topicId),null);assert.equal(r.forEntry(e),null);assert.equal(canary.forEntry(e),p);
 assert.equal(p.pdf.manifestPath,'printouts/rl-f10-canary/manifest-all.json');
 const file=canary.pdfFile(p,'es','B1','test','all');
 assert.equal(file.path,'printouts/rl-f10-canary/es/B1/test-all.pdf');assert.equal(file.download,'Reading-Lab-Canary-es-B1-test-all.pdf');
 for(const args of [['en','B1','test','all'],['es','B2','test','all'],['es','B1','../','all'],['es','B1','test','../']])assert.equal(canary.pdfFile(p,...args),null);
 assert.equal(r.pdfFile(p,'es','B1','test','all'),null);
 const noPdf=createReadingCatalogRegistry([{...config,pdfDownloadStem:null}]);assert.equal(noPdf.forTopic(config.topicId).pdf,null);assert.equal(noPdf.pdfFile(noPdf.forTopic(config.topicId),'es','B1','test','all'),null);
 for(const change of [{topicId:'../rl-bad'},{relative:'../evil/index.html'},{languages:['es','es']},{levels:['C3']},{pdfDownloadStem:'../evil'},{rehearsalVersion:'?bad'}])assert.throws(()=>createReadingCatalogRegistry([{...config,...change}]));
 assert.throws(()=>createReadingCatalogRegistry([config,config]));
 const record={path:file.path,bytes:30000,sha256:'a'.repeat(64)},manifest={schema:'RL_PDF_PRINT_ASSET_V1',topic:p.topicId,sourceSha256:'b'.repeat(64),files:[record]};
 assert.ok(canary.validManifest(p,manifest));assert.ok(canary.validManifest(p,{...manifest,files:[]}));
 for(const bad of [{...manifest,topic:'rl-asteroids'},{...manifest,files:[record,record]},{...manifest,files:[{...record,path:'printouts/rl-asteroids/es/B1/test-all.pdf'}]},{...manifest,files:[{...record,path:'../bad.pdf'}]},{...manifest,files:[{...record,bytes:'30000'}]},{...manifest,files:[{...record,sha256:'bad'}]}])assert.equal(canary.validManifest(p,bad),false);
});
