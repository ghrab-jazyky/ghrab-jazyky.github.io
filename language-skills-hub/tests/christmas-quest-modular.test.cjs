'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'../..');
const {files,sha256,publicPaths}=require('../../tools/cq-intro-release.cjs');
const {assertGenerated}=require('../../tools/build-cq-modular.cjs');
const {audit}=require('../../tools/cq-context-guard.cjs');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const read=p=>fs.readFileSync(path.join(root,p));
test('CQ modular sources reproduce both public HTML artifacts exactly',()=>{
 const reports=assertGenerated(root);assert.equal(reports.length,2);
});
test('CQ published image files have exact explicit release pins and no direct static inline image payloads',()=>{
 const images=Object.entries(files).filter(([id])=>id.startsWith('modImage_'));
 assert.ok(images.length>=107);
 for(const [id,p] of images){
  assert.match(p,/^language-skills-hub\/konverzace\/christmas-quest\/media\/images\/[a-f0-9]{64}\.(?:webp|svg|jpg)$/);
  assert.equal(sha(read(p)),sha256[id]);assert.ok(p.includes(sha256[id]));assert.ok(publicPaths.includes(p));
 }
 for(const p of [files.game,files.player])assert.doesNotMatch(read(p).toString('utf8'),/data:image\/(?:jpeg|webp|svg\+xml);base64,[A-Za-z0-9+/=]+/);
 assert.equal(new Set(publicPaths).size,publicPaths.length);
});
test('CQ Context Guard checks real checkout: frozen media and no new inline payloads',()=>{
 const result=audit(root);assert.equal(result.status,'PASS',JSON.stringify(result.issues));assert.equal(result.frozenVerified + result.retired,result.frozenExpected);
 assert.equal(result.retired,1);
});
require('../../tools/build-cq-modular.test.cjs');
require('../../tools/cq-context-guard.test.cjs');
