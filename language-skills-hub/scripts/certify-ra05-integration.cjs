'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process'),{createHash}=require('node:crypto');
const root=path.resolve(__dirname,'..'),repo=path.dirname(root),main='1f0d03c0e7bb71e1885c4e8a4d5c0100a6021c04',audit='55995658901aa9e43031688fc0893709ea217a21',base='4d8cc333e02c65bcd83d6a5304d6d389eeccf608';
const git=(...args)=>execFileSync('git',args,{cwd:repo,maxBuffer:16000000}).toString('utf8');
const read=p=>fs.readFileSync(path.join(repo,p));
function tree(ref){return new Map(git('ls-tree','-r','-z',ref).split('\0').filter(Boolean).map(row=>{const tab=row.indexOf('\t');return [row.slice(tab+1),row.slice(0,tab)]}))}
const b=tree(base),m=tree(main),a=tree(audit),h=tree('HEAD');
const exceptions=new Set(["language-skills-hub/tests/city-quest-d3-integrity.test.cjs","language-skills-hub/tests/smart-feedback-asteroids-f6.test.cjs","language-skills-hub/tests/smart-feedback-asteroids-f1.test.cjs","language-skills-hub/tests/smart-feedback-asteroids-f42.test.cjs","language-skills-hub/tests/ra03a-asteroids-ui.test.cjs","language-skills-hub/tests/ra03b-feedback.test.cjs","language-skills-hub/tests/ra04d-reference-quality.test.cjs","language-skills-hub/version.json","language-skills-hub/docs/RA05-INTEGRATION.md","language-skills-hub/docs/ra05-teacher-changelog-draft.json","language-skills-hub/scripts/certify-ra05-integration.cjs",".github/workflows/lsh-ra05-integration.yml"]);
for(const p of new Set([...b.keys(),...m.keys(),...a.keys(),...h.keys()])){
 if(exceptions.has(p))continue;
 const old=b.get(p),ours=a.get(p),theirs=m.get(p);
 if(ours!==old&&theirs!==old)assert.equal(ours,theirs,'unresolved concurrent path '+p);
 const want=ours!==old?ours:theirs;
 assert.equal(h.get(p),want,'unapproved integration tree drift '+p);
}
const v=JSON.parse(read('language-skills-hub/version.json')),expected=JSON.parse(git('show',main+':language-skills-hub/version.json'));
expected.contentHashes['rl-asteroids']='b2f1e441f0fab4d55909b1ebf606f56dc2ba3a6ae5040ad3656b46826c087bd1';assert.deepEqual(v,expected);
const manifest=JSON.parse(read('language-skills-hub/printouts/rl-asteroids/manifest-all.json'));
assert.equal(manifest.files.length,96);
// The PDF manifest binds all nine generator inputs, not just the card HTML.
const inputDigest=createHash('sha256');
for(const filename of [
 'data/cards.json','cteni/asteroids/index.html','assets/school-logo.png',
 'self-check/reading/reading-core.js','self-check/reading/print-core.js',
 'self-check/reading/print-page.html','self-check/reading/print-page.js',
 'self-check/reading/print-page.css','scripts/build-reading-print-pdfs.cjs'
]){
 const bytes=read('language-skills-hub/'+filename);
 inputDigest.update(filename+'\0'+bytes.length+'\0');inputDigest.update(bytes);
}
assert.equal(manifest.sourceSha256,inputDigest.digest('hex'),'complete PDF generator input digest');
const sha=x=>createHash('sha256').update(x).digest('hex');
assert.equal(sha(read('language-skills-hub/cteni/asteroids/index.html')),v.contentHashes['rl-asteroids']);
for(const f of manifest.files){const raw=read('language-skills-hub/'+f.path);assert.equal(raw.length,f.bytes,f.path);assert.equal(sha(raw),f.sha256,f.path);}
assert.equal(sha(read('language-skills-hub/konverzace/christmas-quest/index.html')),v.contentHashes['cl-christmas-quest']);
assert.equal(h.get('language-skills-hub/data/teacher-changelog.json'),m.get('language-skills-hub/data/teacher-changelog.json'));
assert.equal(JSON.parse(read('language-skills-hub/docs/ra05-teacher-changelog-draft.json')).publishedAt,null);
assert.equal(h.get('language-skills-hub/sw.js'),m.get('language-skills-hub/sw.js'));
console.log('PASS exact three-way tree, independent content hashes, all 96 committed PDFs, untouched published changelog and network-only SW');
