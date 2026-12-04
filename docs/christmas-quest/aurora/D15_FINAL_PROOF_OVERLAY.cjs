'use strict';
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto'),a=require('node:assert/strict');
const root=fs.realpathSync(process.argv[2]);
const git=(...args)=>cp.execFileSync('git',args,{cwd:root,encoding:'utf8'}).trim();
const at=p=>fs.readFileSync(path.join(root,p),'utf8'),write=(p,s)=>fs.writeFileSync(path.join(root,p),s,'utf8'),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const game='language-skills-hub/konverzace/christmas-quest/index.html',expected='0bf320be41bafbc7bc07f0371d1635d983d81b4b2e1573cb0da5a1b611377864';
a.equal(git('write-tree'),'b36e57ecfcfa7a7ab687b549aa6a48b64bd96fd5');
a.equal(sha(at(game)),expected);
const helper='language-skills-hub/tests/cq-r9-exact-successor.cjs',tests='language-skills-hub/tests/cq-r9-exact-successor.test.cjs';
for(const [p,h] of Object.entries({[helper]:'f9f03dc37fffc70d12eff2d63305feae9cc0d7f1',[tests]:'426c007bf3650f67057ebfe12ea19ffb78ad574e'}))a.equal(git('hash-object',p),h);
const once=(s,x,y)=>{a.equal(s.split(x).length,2,'Unique final proof anchor '+x.slice(0,90));return s.replace(x,()=>y)};
let h=at(helper);
const proof=String.raw`
const D15_GAME='0bf320be41bafbc7bc07f0371d1635d983d81b4b2e1573cb0da5a1b611377864';
const D11_COMMIT='bb7d3bd6aa9de1506bde766ca94897316db5f705';
const I01_SHA='a1a5fe38bf809a0daf2d05d90d01b203162c27a34adeaf67f5f642c151f324cd';
function d11Game(){const h=cp.execFileSync('git',['show',D11_COMMIT+':'+game],{cwd:root,encoding:'utf8',maxBuffer:40*1024*1024});a.equal(sha(h),D11_GAME,'immutable certified D11 runtime');return h}
function assertD15(html,previous){
 a.equal(sha(html),D15_GAME,'exact independent D15 remediation runtime SHA');
 const baseline=d11Game();assertPilot(baseline,previous);
 a.deepEqual(childDigests(html),childDigests(baseline),'all four D11 child documents byte-identical');
 const directives=h=>policy(h).replace(/'sha256-[^']+'/g,"'HASH'").replace(/\s+/g,' ').trim();
 a.equal(directives(html),directives(baseline),'no CSP directive or hash count change');
 for(const m of html.matchAll(/<(?:script|style)\b[^>]*>([\s\S]*?)<\/(?:script|style)>/g))a.ok(policy(html).includes(token(m[1])),'exact current CSP inline digest');
 a.match(html,/data-cq-access="locked"/);a.match(html,/lsh:temporary-test-lock:developer:v1/);a.match(html,/lsh\.cq\.progress\.v3/);
 return true;
}
`;
h=once(h,'function assertLive(){',proof+'\nfunction assertLive(){');
h=once(h," const d05=D05_IDS.some(k=>Object.hasOwn(intro.files,k)||Object.hasOwn(intro.sha256,k));"," const d05=D05_IDS.some(k=>Object.hasOwn(intro.files,k)||Object.hasOwn(intro.sha256,k));\n const d15=Object.hasOwn(intro.files,'auroraI01')||Object.hasOwn(intro.sha256,'auroraI01');\n if(d15){a.ok(d05,'D15 requires D05 media pins');a.equal(intro.files.auroraI01,'language-skills-hub/konverzace/christmas-quest/audio/I01_zvonek.mp3');a.equal(intro.sha256.auroraI01,I01_SHA);a.equal(sha(fs.readFileSync(path.join(root,intro.files.auroraI01))),I01_SHA);a.ok(intro.publicPaths.includes(intro.files.auroraI01));a.equal(sha(html),D15_GAME,'D15 cannot downgrade or repin runtime');}\n else a.notEqual(sha(html),D15_GAME,'D15 requires exact I01 media pins');");
h=once(h,'if(sha(html)===D11_GAME)assertPilot(html,previous);else assertD05Children(html,previous);','if(d15)assertD15(html,previous);else if(sha(html)===D11_GAME)assertPilot(html,previous);else assertD05Children(html,previous);');
h=once(h,'assertPilot,d05Game};','assertPilot,d05Game,assertD15,d11Game};');
write(helper,h);
let t=at(tests);
t=once(t,' const html=read(game);\n a.equal(C.assertPilot(html,previous),true);',' const html=C.d11Game();\n a.equal(C.assertPilot(html,previous),true);');
t+=String.raw`
test('D15 exact remediation preserves D11 proof and rejects altered or downgraded runtime',()=>{
 const previous=cp.execFileSync('git',['show',require('../../tools/cq-intro-release.cjs').historicalCommit+':'+game],{cwd:root,encoding:'utf8',maxBuffer:40*1024*1024});
 const html=read(game);
 a.equal(C.assertD15(html,previous),true);
 a.throws(()=>C.assertD15(html+'\n<!-- unapproved -->',previous),/exact independent D15 remediation runtime SHA/);
 a.throws(()=>C.assertD15(C.d11Game(),previous),/exact independent D15 remediation runtime SHA/);
 const p=C.runtime(previous).match(/window\.CQ_AU_DOCUMENT="([^"]+)";/)[1];
 const drift=html.replace(/window\.CQ_AU_DOCUMENT="[^"]+";/,()=> 'window.CQ_AU_DOCUMENT="'+p+'";');
 a.throws(()=>C.assertD15(drift,previous),/exact independent D15 remediation runtime SHA/);
});
`;
write(tests,t);
// Generate the original D05 targeted suite from the pinned unmodified fixture
// before adding the new I01 route. Keep the suite permanently on the candidate.
const overlay=path.resolve(process.argv[3]);
cp.execFileSync(process.execPath,[overlay,root],{stdio:'inherit'});
const browser='language-skills-hub/tests/christmas-quest-d05-evidence.browser.test.cjs';
const routeAnchor='files.auroraI02,files.auroraS02';
for(const p of [browser,'language-skills-hub/tests/christmas-quest-intro.browser.test.cjs','language-skills-hub/tests/christmas-quest-island-r1.browser.test.cjs']){
 let b=at(p);b=once(b,routeAnchor,'files.auroraI02,files.auroraI01,files.auroraS02');write(p,b);
}
let b=at(browser);
b=once(b,'    window.d05Played=[];','    window.d05Played=[];window.d15Volumes=[];');
b=once(b,"    window.d05Played=[];window.d15Volumes=[];\n    document.addEventListener('playing',event=>{",String.raw`    window.d05Played=[];window.d15Volumes=[];
    document.addEventListener('volumechange',event=>{
     const node=event.target;
     if(node instanceof HTMLAudioElement&&node.loop&&node.currentSrc.endsWith('/A2_teple_prostredi.mp3'))window.d15Volumes.push(node.volume);
    },true);
    document.addEventListener('playing',event=>{`);
b=once(b,"   await waitForSound(page,files.auroraA2);console.log('D05 QA MX A2 heard');",String.raw`   await waitForSound(page,files.auroraA2);console.log('D05 QA MX A2 heard');
   await page.waitForFunction(()=>window.d15Volumes.some(v=>v>0&&v<1)&&window.d15Volumes.includes(1));
   assert.equal(await page.locator('audio[src$="A2_teple_prostredi.mp3"]').evaluate(e=>e.volume),1);
   console.log('D15_PASS actual A2 volume ramp to original gain '+JSON.stringify(await page.evaluate(()=>window.d15Volumes.slice(0,15))));`);
b=once(b,"   await page.waitForTimeout(500);assert.equal(await page.locator('audio').count(),0);\n   await page.locator('#mxPause').click();","   await page.waitForTimeout(500);assert.equal(await page.locator('audio').count(),0);\n   console.log('D15_PASS pause remains silent beyond envelope deadline');\n   await page.locator('#mxPause').click();");
write(browser,b);
const ci='.github/workflows/cq-intro-v12.yml';
let w=at(ci);
w=once(w,"      - 'language-skills-hub/tests/christmas-quest-island*.cjs'","      - 'language-skills-hub/tests/christmas-quest-island*.cjs'\n      - 'language-skills-hub/tests/christmas-quest-d05-evidence.browser.test.cjs'");
w=once(w,'          node --test language-skills-hub/tests/christmas-quest-island-r2.browser.test.cjs','          node --test language-skills-hub/tests/christmas-quest-island-r2.browser.test.cjs\n          node --test language-skills-hub/tests/christmas-quest-d05-evidence.browser.test.cjs');
write(ci,w);
console.log('D15_PROOF PASS fixed exact runtime, old D05/D11 proofs, permanent real audio test; runtime unchanged.');