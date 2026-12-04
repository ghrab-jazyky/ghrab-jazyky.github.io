'use strict';
// D14: test-only CSS pause diagnostic on the exact statically validated R1 tree.
// Keep the full set of eight real gameplay scenarios and all CSP checks.
// CSSAnimation.pause() can be pending until the next rendering update.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto'),a=require('node:assert/strict');
const root=fs.realpathSync(process.argv[2]),p='language-skills-hub/tests/christmas-quest-island-r1.browser.test.cjs';
a.equal(cp.execFileSync('git',['write-tree'],{cwd:root,encoding:'utf8'}).trim(),'d95d38c1fc0f093e7bdedd58a4567aa42cfae3f8');
const game=fs.readFileSync(path.join(root,'language-skills-hub/konverzace/christmas-quest/index.html'));
a.equal(crypto.createHash('sha256').update(game).digest('hex'),'04e359428eebbd34957f16ea9bff3cc32ce921aefc8b5330e62071df8a40fa09');
let s=fs.readFileSync(path.join(root,p),'utf8');
const old="     const frozen=await appearance(page);assert.ok(frozen.every(x=>x.play==='paused'));\n     await page.waitForTimeout(350);assert.deepEqual(await appearance(page),frozen,'pause freezes existing frame');";
const replacement=String.raw`
     const clock=()=>page.locator(layer).evaluateAll(es=>es.map(e=>{
      const a=e.getAnimations().find(x=>x.animationName?.startsWith('aurora-r1-'));
      if(!a)throw Error('Missing active CSS animation');
      return {name:a.animationName,time:Number(a.currentTime),state:a.playState,pending:a.pending};
     }));
     const immediate={clock:await clock(),appearance:await appearance(page)};
     // Wait for pending pause tasks, not for an arbitrary period of motion.
     await page.locator(layer).evaluateAll(async es=>{
      const list=es.flatMap(e=>e.getAnimations().filter(a=>a.animationName?.startsWith('aurora-r1-')));
      if(list.length!==4)throw Error('Expected exactly four decoration animations');
      await Promise.race([Promise.all(list.map(a=>a.ready)),new Promise((_,reject)=>setTimeout(()=>reject(Error('CSS pause pending timeout')),1000))]);
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
     });
     const settled=await clock(),frozen=await appearance(page);
     assert.ok(settled.every(x=>x.state==='paused'&&!x.pending&&Number.isFinite(x.time)),'all four clocks genuinely paused');
     assert.ok(frozen.every(x=>x.play==='paused'));
     await page.waitForTimeout(350);
     const later=await clock(),afterFreeze=await appearance(page);
     console.log('R1_PAUSE_DIAGNOSTIC '+JSON.stringify({immediate,settled,later,frozen,afterFreeze}).slice(0,3500));
     assert.deepEqual(later,settled,'paused CSS animation clocks must not advance');
     assert.deepEqual(afterFreeze,frozen,'settled rendered frame must not change during pause');
`.trimEnd();
a.equal(s.split(old).length,2,'Exact historical pause assertion');
s=s.replace(old,()=>replacement.trimStart().padStart(replacement.trimStart().length+5,' '));
fs.writeFileSync(path.join(root,p),s);
console.log('R1 diagnostic-only test revision: animation ready, actual clocks, strict settled frame equality.');
