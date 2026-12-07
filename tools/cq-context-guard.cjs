'use strict';
// Read-only, CQ-scoped guard. Never print data URI payloads or binary bytes.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const {execFileSync} = require('node:child_process');
const SCOPE = 'language-skills-hub/konverzace/christmas-quest/';
const MANIFEST = 'docs/christmas-quest/aurora/AURORA_MEDIA_MANIFEST.json';
const RELEASE = 'tools/cq-intro-release.cjs';
const TEXT = /\.(?:html?|css|[cm]?js|json|svg|xml|md|txt|tsx?|jsx|map)$/i;
const MAX = 64 * 1024 * 1024;
const hash = b => crypto.createHash('sha256').update(b).digest('hex');
const run = (root, args) => execFileSync('git', args, {cwd:root, maxBuffer:MAX, stdio:['ignore','pipe','pipe']});
const list = b => b.toString('utf8').split('\0').filter(Boolean);
function read(root, rel) {
  const abs = path.resolve(root, rel);
  if (!abs.startsWith(root + path.sep) || fs.realpathSync(abs) !== abs) throw Error('unsafe-path');
  const stat = fs.statSync(abs);
  if (!stat.isFile() || stat.size > MAX) throw Error('not-regular-or-too-large');
  return fs.readFileSync(abs);
}
function releaseMaps(raw) {
  const obj = name => {
    const m = raw.match(new RegExp('const '+name+'\\s*=\\s*Object\\.freeze\\((\\{[\\s\\S]*?\\})\\);'));
    if (!m) throw Error('release-format');
    return JSON.parse(m[1]);
  };
  return {files:obj('files'), sha256:obj('sha256')};
}
function fingerprints(buf) {
  const counts = new Map(), types = {};
  let occurrences = 0, base64Chars = 0;
  // Match literal data URIs, including non-base64 image/audio/video/font payloads.
  const re = /data:([\w.+-]+\/[\w.+-]+)((?:;[\w.+-]+(?:=[\w.+%-]+)?)*)\s*,([^\s"'`<>\\)]+)/gi;
  for (const m of buf.toString('utf8').matchAll(re)) {
    const mime = m[1].toLowerCase(), is64 = /(?:^|;)base64(?:;|$)/i.test(m[2]);
    if (!is64 && !/^(?:image|audio|video|font)\//.test(mime)) continue;
    const key = hash(m[0]);
    counts.set(key, (counts.get(key)||0)+1);
    types[mime] = (types[mime]||0)+1;
    occurrences++;
    if (is64) base64Chars += m[3].length;
  }
  return {counts,types,occurrences,base64Chars};
}
function audit(root) {
  root = fs.realpathSync(root);
  const manifest = JSON.parse(read(root,MANIFEST));
  if (!/^[a-f0-9]{40}$/.test(manifest.baselineCommit) || !Array.isArray(manifest.media) || !manifest.media.length) throw Error('manifest-format');
  // Re-derive frozen identities from the pinned release manifest; do not trust edited JSON alone.
  const pinned = releaseMaps(run(root,['show',manifest.baselineCommit+':'+RELEASE]).toString('utf8'));
  const current = releaseMaps(read(root,RELEASE).toString('utf8'));
  const frozen = Object.keys(pinned.files).filter(k=>/\.(?:mp3|mp4|webm)$/i.test(pinned.files[k]));
  const failures = [], details = [];
  const fail = (code, file) => failures.push({code,file});
  if (new Set(manifest.media.map(m=>m.id)).size !== manifest.media.length || frozen.length !== manifest.media.length) fail('MANIFEST_COVERAGE',MANIFEST);
  let verified = 0, retired = 0;
  for (const id of frozen) {
    const rel = pinned.files[id], sha = pinned.sha256[id], m = manifest.media.find(e=>e.id===id);
    if (!rel.startsWith(SCOPE) || !/^[a-f0-9]{64}$/.test(sha) || !m || m.path!==rel || m.sha256!==sha) {fail('MANIFEST_DRIFT',rel);continue;}
    if (id==='atlasJingle' && m.status==='retired D30' && rel===SCOPE+'atlas-jingle-v1.mp3') {
      if (Object.hasOwn(current.files,id)||Object.values(current.files).includes(rel)||Object.hasOwn(current.sha256,id)||fs.existsSync(path.resolve(root,rel))) fail('RETIRED_MEDIA_PRESENT',rel);
      else if (hash(run(root,['show',manifest.baselineCommit+':'+rel]))!==sha) fail('RETIRED_HISTORY_DRIFT',rel);
      else retired++;
      continue;
    }
    if (current.files[id]!==rel || current.sha256[id]!==sha) fail('RELEASE_DRIFT',rel);
    try {
      const b = read(root,rel);
      if (hash(b)!==sha || (m.bytes!==null && b.length!==m.bytes)) fail('FROZEN_MEDIA_CHANGED',rel);
      else verified++;
    } catch {fail('FROZEN_MEDIA_UNAVAILABLE',rel);}
  }
  const basePaths = new Set(list(run(root,['ls-tree','-r','--name-only','-z',manifest.baselineCommit,'--',SCOPE])).filter(p=>TEXT.test(p)));
  const workPaths = new Set(list(run(root,['ls-files','-z','--cached','--others','--exclude-standard','--',SCOPE])).filter(p=>TEXT.test(p)));
  const total = {baselineOccurrences:0,currentOccurrences:0,baselineBase64Chars:0,currentBase64Chars:0,newOccurrences:0,duplicateOccurrences:0,textFiles:workPaths.size};
  const allCounts = new Map();
  for (const rel of new Set([...basePaths,...workPaths])) {
    const before = fingerprints(basePaths.has(rel)?run(root,['show',manifest.baselineCommit+':'+rel]):Buffer.alloc(0));
    const after = fingerprints(workPaths.has(rel)&&fs.existsSync(path.resolve(root,rel))?read(root,rel):Buffer.alloc(0));
    total.baselineOccurrences+=before.occurrences; total.currentOccurrences+=after.occurrences;
    total.baselineBase64Chars+=before.base64Chars; total.currentBase64Chars+=after.base64Chars;
    let added=0;
    for (const [k,n] of after.counts) {added+=Math.max(0,n-(before.counts.get(k)||0));allCounts.set(k,(allCounts.get(k)||0)+n);}
    total.newOccurrences+=added;
    if (added) fail('NEW_INLINE_DATA_URI',rel);
    if (before.occurrences||after.occurrences) details.push({file:rel,bytes:workPaths.has(rel)&&fs.existsSync(path.resolve(root,rel))?fs.statSync(path.resolve(root,rel)).size:0,baseline:before.occurrences,current:after.occurrences,base64Chars:after.base64Chars,types:after.types,new:added});
  }
  total.duplicateOccurrences=[...allCounts.values()].reduce((s,n)=>s+Math.max(0,n-1),0);
  return {status:failures.length?'FAIL':'PASS',baseline:manifest.baselineCommit,frozenExpected:frozen.length,frozenVerified:verified,retired,total,failures:failures.length,issues:failures.slice(0,12),details:details.slice(0,12),omittedDetails:Math.max(0,details.length-12)};
}
function compact(result) {
  let r={...result};
  while(Buffer.byteLength(JSON.stringify(r))>7900 && (r.details?.length||r.issues?.length)) {
    if(r.details?.length) {r.details=r.details.slice(0,-1);r.omittedDetails=(r.omittedDetails||0)+1;}
    else r.issues=r.issues.slice(0,-1);
  }
  const out=JSON.stringify(r);
  return Buffer.byteLength(out)<=7900?out:JSON.stringify({status:r.status,failures:r.failures,error:'output-limit'});
}
if (require.main===module) {
  try {const root=process.argv[2]||path.resolve(__dirname,'..');const result=audit(root);console.log(compact(result));process.exitCode=result.status==='PASS'?0:1;}
  catch {console.log('{"status":"BLOCKED","reason":"checkout, pinned baseline, manifest or bounded read unavailable; inspect locally"}');process.exitCode=2;}
}
module.exports={audit,fingerprints,compact,releaseMaps};
