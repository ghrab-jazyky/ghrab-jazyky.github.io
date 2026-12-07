'use strict';
// Authoring fragments are compiled in their exact original order. No runtime loader.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const SOURCE='language-skills-hub/authoring/christmas-quest';
const CQ='language-skills-hub/konverzace/christmas-quest/';
const TARGETS=[CQ+'index.html',CQ+'intro-v1.2.html'];
const RELEASE='tools/cq-intro-release.cjs',VERSION='language-skills-hub/version.json';
const digest=(b,encoding='hex')=>crypto.createHash('sha256').update(b).digest(encoding);
function read(root,rel){
 if(typeof rel!=='string'||!rel||rel.includes('\\')||rel.split('/').some(s=>!s||s==='.'||s==='..'))throw Error('Invalid relative path');
 const full=path.resolve(root,rel);
 if(!full.startsWith(root+path.sep)||fs.realpathSync(full)!==full||!fs.statSync(full).isFile())throw Error('Unsafe input path');
 return fs.readFileSync(full);
}
function text(b){const s=b.toString('utf8');assert.ok(Buffer.from(s).equals(b),'Invalid UTF-8');return s;}
function assemble(root){
 root=fs.realpathSync(root);const src=path.join(root,SOURCE),spec=JSON.parse(text(read(src,'build-spec.json')));
 assert.equal(spec.schemaVersion,1);assert.deepEqual(spec.outputs.map(o=>o.target),TARGETS);
 const cache=new Map(),active=new Set(),used=new Set();
 function expand(s){return s.replace(/@@CQ_(SLOT|HASH):([a-z0-9_-]+)@@/g,(_,kind,id)=>kind==='HASH'?"'sha256-"+digest(resolve(id),'base64')+"'":resolve(id));}
 function resolve(id){
  if(cache.has(id))return cache.get(id);if(active.has(id))throw Error('Cyclic slot '+id);
  assert.ok(Object.hasOwn(spec.slots,id),'Unknown slot '+id);active.add(id);used.add(id);const x=spec.slots[id];let value;
  if(x.kind==='text')value=expand(text(read(src,x.path)));
  else if(x.kind==='concat')value=x.paths.map(p=>expand(text(read(src,p)))).join('');
  else if(x.kind==='shared-vocabulary'){
   const assets='language-skills-hub/assets/lsh/v3/';
   value=['model.js','store.js'].map(file=>text(read(root,assets+file))).join('\n');
   assert.doesNotMatch(value,/<\/script/i,'Shared vocabulary scripts must be safe to inline');
  }
  else if(x.kind==='base64')value=Buffer.from(expand(text(read(src,x.path))),'utf8').toString('base64');
  else if(x.kind==='data-uri'){
   assert.match(x.mime,/^image\/(?:webp|jpeg|png|svg\+xml)$/);const b=read(src,x.path);assert.equal(digest(b),x.sha256,'Source asset digest');value='data:'+x.mime+';base64,'+b.toString('base64');
  }else throw Error('Unsupported slot kind '+id);
  if(/@@CQ_(?:SLOT|HASH):/.test(value))throw Error('Unresolved marker '+id);
  active.delete(id);cache.set(id,value);return value;
 }
 const outputs=spec.outputs.map(o=>{const value=expand(text(read(src,o.template)));assert.ok(!/@@CQ_(?:SLOT|HASH):/.test(value),'Unresolved marker in output');return {target:o.target,bytes:Buffer.from(value,'utf8')};});
 assert.equal(used.size,Object.keys(spec.slots).length,'Unused source slots');return outputs;
}
function pins(root){const release=text(read(root,RELEASE)),version=text(read(root,VERSION));const m=release.match(/const sha256=Object\.freeze\((\{[\s\S]*?\})\);/);assert.ok(m,'Release pin structure');const hashes=JSON.parse(m[1]);assert.equal(JSON.parse(version).contentHashes['cl-christmas-quest'],hashes.game,'Catalog pin');assert.equal(digest(version),hashes.version,'Version pin');for(const [i,k] of ['game','player'].entries())assert.equal(digest(read(root,TARGETS[i])),hashes[k],'Existing generated pin '+k);return {release,version,hashes};}
function assertGenerated(root){root=fs.realpathSync(root);const outputs=assemble(root);pins(root);for(const x of outputs)assert.ok(x.bytes.equals(read(root,x.target)),'Generated artifact differs: '+x.target);return outputs.map(x=>({path:x.target,bytes:x.bytes.length,sha256:digest(x.bytes)}));}
function regenerate(root){root=fs.realpathSync(root);const branch=execFileSync('git',['symbolic-ref','--short','HEAD'],{cwd:root,encoding:'utf8'}).trim();assert.match(branch,/^cq\/[a-z0-9][a-z0-9._/-]*$/,'Write only on an explicit CQ development branch');const old=pins(root),outputs=assemble(root),game=digest(outputs[0].bytes),player=digest(outputs[1].bytes);assert.equal(old.version.split(old.hashes.game).length,2,'Unique catalog pin');const version=old.version.replace(old.hashes.game,game),next={...old.hashes,game,player,version:digest(version)};const release=old.release.replace(/const sha256=Object\.freeze\(\{[\s\S]*?\}\);/,'const sha256=Object.freeze('+JSON.stringify(next,null,2)+');');for(const x of outputs)fs.writeFileSync(path.join(root,x.target),x.bytes);fs.writeFileSync(path.join(root,VERSION),version);fs.writeFileSync(path.join(root,RELEASE),release);return assertGenerated(root);}
if(require.main===module){try{const flag=process.argv[2]||'--check';assert.ok(['--check','--write'].includes(flag)&&process.argv.length<=3,'Usage: node tools/build-cq-modular.cjs [--check|--write]');const root=path.resolve(__dirname,'..');const result=flag==='--write'?regenerate(root):assertGenerated(root);console.log(JSON.stringify({status:'PASS',outputs:result}));}catch(e){console.error(JSON.stringify({status:'FAIL',reason:String(e.message).slice(0,350)}));process.exitCode=1;}}
module.exports={assemble,assertGenerated,regenerate};
