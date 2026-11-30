'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {createHash}=require('node:crypto');
const root=path.resolve(__dirname,'..'),ra=require('../scripts/ra03a-asteroids-ui-edits.cjs'),core=require('../self-check/reading/reading-core.js');
const ra03b=require('../scripts/ra03b-feedback-edits.cjs');
const history=p=>require('node:child_process').execFileSync('git',['show','d7c235f88dd5f237878bb491d3b5716f0f0a9b75:language-skills-hub/'+p],{cwd:path.dirname(root),maxBuffer:6000000}).toString('utf8');
const read=p=>fs.readFileSync(path.join(root,p),'utf8'),source=ra03b.revertSource(history('cteni/asteroids/index.html'));
const ra03aVersion=ra03b.revertVersion(history('version.json'));
const previous=ra.revertSource(source);
const languages=['en','es','de','fr'],levels=['A1','A2','B1','B2','C1','C2'];
test('RA03A exact source changes, live manifest hash and unchanged data/bank',()=>{
 assert.equal(ra.applySource(previous),source);
 assert.throws(()=>ra.revertSource(source+'\n'));
 assert.equal(JSON.parse(ra03aVersion).contentHashes['rl-asteroids'],ra.AFTER);
 assert.equal(JSON.parse(ra.revertVersion(ra03aVersion)).contentHashes['rl-asteroids'],ra.BEFORE);
 assert.equal(createHash('sha256').update(source).digest('hex'),ra.AFTER);
 assert.deepEqual(core.parseReadingData(source),core.parseReadingData(previous));
 assert.deepEqual(core.parseSmartFeedback(source),core.parseSmartFeedback(previous));
 for(const m of source.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(m[1]);
});
const live=read('cteni/asteroids/index.html');
const load=live.split('\n').find(l=>l.startsWith('function load(){'));
const bootstrap=live.split('\n').find(l=>l.startsWith('load();try{'));
function stateAfter(prefs,search='',offlineQuery){
 const state={language:'en',level:'B1',theme:'dark'},DATA=Object.fromEntries(languages.map(l=>[l,{}]));
 let rendered=0,saved=0;
 vm.runInNewContext(load+'\n'+bootstrap,{
  state,DATA,LEVELS:levels,LOCAL:{getItem:()=>prefs},SESSION:{getItem:()=>null},prefsKey:'p',memoryKey:'m',answerBook:{},
  URLSearchParams,location:{search},window:{LSH_OFFLINE_QS:offlineQuery},render:()=>rendered++,save:()=>saved++
 });
 assert.equal(rendered,1);assert.equal(saved,1);return state;
}
test('RA03A restores every valid language and preserves level/theme',()=>{
 for(const language of languages)assert.deepEqual(stateAfter(JSON.stringify({language,level:'C1',theme:'light'})),{language,level:'C1',theme:'light'});
});
test('RA03A URL preset wins; invalid and duplicate values cannot poison stored preferences',()=>{
 const prefs=JSON.stringify({language:'de',level:'B2',theme:'light'});
 assert.deepEqual(stateAfter(prefs,'?lang=fr&level=C2'),{language:'fr',level:'C2',theme:'light'});
 for(const q of ['?lang=__proto__','?lang=constructor','?lang=toString','?lang=xx','?lang=en&lang=fr','?level=A1&level=C2'])
  assert.deepEqual(stateAfter(prefs,q),{language:'de',level:'B2',theme:'light'},q);
 assert.deepEqual(stateAfter(prefs,'?lang=en','?lang=es&level=A2'),{language:'es',level:'A2',theme:'light'});
 for(const language of ['__proto__','constructor','toString','xx',null,42,[],{}]){
  assert.deepEqual(stateAfter(JSON.stringify({language,level:'B2',theme:'light'})),{language:'en',level:'B2',theme:'light'});
 }
 for(const bad of [null,'{bad json','null'])assert.deepEqual(stateAfter(bad),{language:'en',level:'B1',theme:'dark'});
});
test('RA03A all four localized offline disclosures and not-stated fallback are present',()=>{
 for(const label of ['Offline once loaded','Sin conexión tras cargar','Offline nach dem Laden','Hors ligne après chargement'])assert.ok(source.includes(label));
 assert.doesNotMatch(source,/offline:'100\s*%/);
 assert.doesNotMatch(source,/more\(\)\.notGiven/);
 assert.match(live,/q\.kind==='tf'&&q\.answer==='NG'\)solution\.append\(el\('p','reason',i18n\(\)\.notstated\)\)/);
 const labels=source.split('\n').filter(l=>l.includes("dictOn:")&&l.includes("notstated:"));
 assert.equal(labels.length,4);for(const l of labels)assert.match(l,/notstated:'[^']+'/);
});
