'use strict';
// Exact materialization on isolated integration branch. No merge or deploy.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto'),a=require('node:assert/strict');
const root=path.resolve(__dirname,'../../..'),P=require('./PINS.json'),dir=path.resolve(process.argv[2]||'missing-artifact');
const game='language-skills-hub/konverzace/christmas-quest/index.html',version='language-skills-hub/version.json',publisher='tools/build-lsh-pages-preview.cjs',notes='language-skills-hub/docs/CHRISTMAS-QUEST-DEVELOPER-PREVIEW.md';
const git=(...args)=>cp.execFileSync('git',args,{cwd:root,encoding:'utf8',maxBuffer:40*1024*1024}).trim();
const at=(ref,p)=>cp.execFileSync('git',['show',ref+':'+p],{cwd:root,maxBuffer:40*1024*1024});
const read=p=>fs.readFileSync(path.join(root,p)),write=(p,b)=>fs.writeFileSync(path.join(root,p),b);
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),blob=b=>crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),token=v=>"'sha256-"+crypto.createHash('sha256').update(v).digest('base64')+"'";
const from=n=>fs.readFileSync(path.join(dir,n)),extract=h=>Buffer.from(h.match(/window\.CQ_ET_DOCUMENT="([^"]+)";/)[1],'base64');
const rt=h=>h.match(/<script type="application\/x-cq-gated" id="cqGatedRuntime">([\s\S]*?)<\/script>/)[1];
const payloads=h=>Object.fromEntries([...rt(h).matchAll(/window\.(CQ_[A-Z]+_DOCUMENT)="([^"]+)";/g)].map(m=>[m[1],sha(m[2])]));
const expectedBranch='refs/heads/'+P.branch;
a.equal(process.env.GITHUB_REF,expectedBranch);a.equal(git('rev-parse','HEAD'),process.env.GITHUB_SHA);
a.equal(git('rev-parse','origin/main'),P.main);git('merge-base','--is-ancestor',P.main,'HEAD');a.equal(git('diff','--name-only','HEAD'),'');
const report=JSON.parse(from('build-report.json'));a.equal(report.c2.exactReverse,true);a.equal(report.c2.candidateSha,P.forward);a.equal(report.c2.rollbackSha,P.rollback);a.equal(report.c2.childSha,P.child);
const f=from('candidate.html'),r=from('rollback.html'),child=from('child.html');
a.equal(sha(f),P.forward);a.equal(sha(r),P.rollback);a.equal(sha(child),P.child);a.deepEqual(extract(f.toString('utf8')),child);a.deepEqual(extract(r.toString('utf8')),child);
a.equal(sha(read(game)),P.old);a.deepEqual(read(game),at(P.main,game));
for(const [p,b] of [[version,P.manifestBlob],['language-skills-hub/data/teacher-changelog.json',P.changelogBlob]]){a.equal(blob(read(p)),b);a.deepEqual(read(p),at(P.main,p))}
const prior=payloads(read(game).toString('utf8'));a.deepEqual(Object.keys(prior).sort(),['CQ_AU_DOCUMENT','CQ_CO_DOCUMENT','CQ_ET_DOCUMENT','CQ_JP_DOCUMENT']);
for(const candidate of [f,r]){
 const h=candidate.toString('utf8'),ch=extract(h).toString('utf8'),p=h.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1],q=ch.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1];
 const next=payloads(h);a.deepEqual(Object.keys(next).sort(),Object.keys(prior).sort());
 for(const key of Object.keys(prior).filter(x=>x!=='CQ_ET_DOCUMENT'))a.equal(next[key],prior[key],key+' unchanged historical payload');
 for(const [doc,policy] of [[h,p],[ch,q],[ch,p]]){
  for(const m of doc.matchAll(/<(?:script|style)\b[^>]*>([\s\S]*?)<\/(?:script|style)>/g))a.ok(policy.includes(token(m[1])),'exact inline hash');
  a.match(policy,/connect-src 'none'/);a.doesNotMatch(policy,/unsafe-inline|unsafe-eval/);
 }
 a.match(h,/data-cq-access="locked"/);a.match(h,/lsh:temporary-test-lock:developer:v1/);
}
const oldVersion=read(version).toString('utf8');a.equal(oldVersion.split(P.old).length,2);
const nextVersion=oldVersion.replace(P.old,P.forward);
const v=JSON.parse(nextVersion),oldV=JSON.parse(oldVersion);
a.equal(v.contentHashes['rl-asteroids'],P.asteroids);
a.deepEqual({...v,contentHashes:{...v.contentHashes,'cl-christmas-quest':P.old}},oldV,'only CQ manifest field changed');
const publisherSource=read(publisher).toString('utf8'),oldPublisher=at(P.main,publisher).toString('utf8');
a.equal(blob(Buffer.from(oldPublisher)),P.publisherBlob);
const start=publisherSource.indexOf('// CQ R9-E: independent exact forward identity.'),end=publisherSource.indexOf("const pdfManifestPath=",start);
a.ok(start>=0&&end>start);a.equal(publisherSource.slice(0,start)+publisherSource.slice(end),oldPublisher,'RA10 publisher logic byte-preserved');
a.ok(publisherSource.slice(start,end).includes(P.forward));
const oldDoc=read(notes).toString('utf8');a.deepEqual(read(notes),at(P.main,notes));
const newDoc=oldDoc.replace(/^# Christmas Quest 0\.11\.0 v Language Skills Hub \(kandidát\)/,'# Christmas Quest 0.12.0 v Language Skills Hub (integrační kandidát – NEPUBLIKOVÁNO)')
 .replace(P.old,P.forward).replace('Původní neuzamčené HTML a podklady rollbacku patří mimo repozitář.','Původní neuzamčené HTML a podklady rollbacku se nesmějí publikovat. Přesná dvojice je v artefaktu CI 15580765307.')
 +'\n## CQ R9 – aktuální kandidát a kompatibilní návrat\n\nPředchozí pokyny pro 0.11.0 jsou historické. Po migraci do v3 nepoužívat starší HTML 0.10/0.11. Zachovat v1/v2/v3, inicializační marker a migrační zálohy. Kompatibilní rollback SHA-256 '+P.rollback+' v artefaktu 15580765307 zachovává jazykový plán a v3; pouze po samostatné integraci, certifikaci a výslovném schválení. R9-E přejímka a datum vydání zůstávají otevřené. Zákaz sdílení/QR a vývojářský zámek beze změny. Viz docs/christmas-quest/cq-r9d/R9D_HANDOFF.md.\n';
write(game,f);write(version,nextVersion);write(notes,newDoc);
const changed=git('diff','--name-only').split('\n').filter(Boolean).sort();a.deepEqual(changed,[game,version,notes].sort());
git('add','--',game,version,notes);a.deepEqual(git('diff','--cached','--name-only').split('\n').sort(),changed);
cp.execFileSync('git',['-c','user.name=github-actions[bot]','-c','user.email=41898282+github-actions[bot]@users.noreply.github.com','commit','-m','CQ-R9-E: materialize exact C2 runtime on current RA10 main baseline (NO DEPLOY)'],{cwd:root,stdio:'inherit'});
const head=git('rev-parse','HEAD');
const delta=git('diff','--name-only',P.main,'HEAD').split('\n').filter(Boolean);
for(const p of delta)a.ok([game,version,publisher,notes,'.github/workflows/cq-r9e.yml'].includes(p)||p.startsWith('docs/christmas-quest/cq-r9e/')||p.startsWith('docs/christmas-quest/cq-r9d/'), 'unexpected change vs main '+p);
for(const p of ['language-skills-hub/cteni/asteroids/index.html','language-skills-hub/data/cards.json','language-skills-hub/data/catalog-i18n.json','language-skills-hub/data/teacher-changelog.json','language-skills-hub/assets/hub.js','language-skills-hub/assets/temporary-test-lock.js','language-skills-hub/sw.js','language-skills-hub/printouts/rl-asteroids/manifest-all.json'])a.deepEqual(read(p),at(P.main,p),p+' current main bytes');
a.equal(sha(read('language-skills-hub/cteni/asteroids/index.html')),P.asteroids);
const execPublisher=()=>cp.spawnSync(process.execPath,[publisher],{cwd:root,encoding:'utf8',maxBuffer:40*1024*1024});
function reject(label,html,manifest,expected){
 try{write(game,html);write(version,manifest);const x=execPublisher();a.notEqual(x.status,0,label);a.match((x.stdout||'')+(x.stderr||''),expected,label);console.log('PASS publisher rejected '+label)}finally{write(game,f);write(version,nextVersion)}
}
reject('rollback even with matching manifest',r,nextVersion.replace(P.forward,P.rollback),/CQ R9 exact certified forward mismatch/);
const altered=Buffer.concat([f,Buffer.from('\n<!-- tampered -->')]);
reject('modified runtime even with matching manifest',altered,nextVersion.replace(P.forward,sha(altered)),/CQ R9 exact certified forward mismatch/);
reject('stale CQ manifest',f,oldVersion,/cl-christmas-quest SHA256|CQ R9 exact forward manifest mismatch/);
a.equal(git('diff','--name-only','HEAD'),'');
const positive=execPublisher();process.stdout.write(positive.stdout||'');process.stderr.write(positive.stderr||'');a.equal(positive.status,0,'RA10 original publication checks and R9 forward pin');
const proof=JSON.parse(read('release-preview/evidence/publication-manifest.json'));
a.equal(proof.sha,head);a.equal(proof.cardChecks.length,36);a.equal(proof.pdfs,96);a.equal(proof.asteroids.sha256,P.asteroids);
a.deepEqual(proof.cardChecks.filter(x=>x.id==='cl-christmas-quest'),[{id:'cl-christmas-quest',path:game,sha256:P.forward}]);
a.deepEqual(proof.files.filter(x=>x.path.startsWith('language-skills-hub/konverzace/christmas-quest/')).map(x=>x.path),[game]);
a.ok(!proof.files.some(x=>x.path.startsWith('docs/christmas-quest/')||x.path.includes('cq-r9c2-build')||x.path.includes('cq-r9e')));
a.deepEqual(read('release-preview/site/'+game),f);a.deepEqual(read('release-preview/site/'+version),Buffer.from(nextVersion));
const evidence={status:'MATERIALIZED; FULL STATIC AND BROWSER CERTIFICATION REQUIRED; NO DEPLOY',head,base:P.main,forward:P.forward,rollback:P.rollback,child:P.child,changed,delta,manifestSha256:sha(read(version)),gameBlob:blob(f),cards:36,pdfs:96,asteroids:P.asteroids,publisherNegativeTests:3,unchangedChangelog:true};
fs.writeFileSync(path.join(root,'release-preview/evidence/CQ_R9E_TREE.json'),JSON.stringify(evidence,null,2)+'\n');
console.log('R9E_TREE '+JSON.stringify(evidence));
a.equal(git('diff','--name-only','HEAD'),'');
git('fetch','origin','main',P.branch);
a.equal(git('rev-parse','origin/main'),P.main,'main advanced; stop, no push');
a.equal(git('rev-parse','origin/'+P.branch),process.env.GITHUB_SHA,'branch advanced; stop, no push');
cp.execFileSync('git',['push','origin','HEAD:'+expectedBranch],{cwd:root,stdio:'inherit'});
fs.appendFileSync(process.env.GITHUB_OUTPUT,'candidate_sha='+head+'\n');
