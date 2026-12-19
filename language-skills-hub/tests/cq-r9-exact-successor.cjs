'use strict';
const astRelease=require('../../tools/asteroids-practice-release.cjs');
// Exact successor proof shared by historical tests. Immutable ET8/RA10
// assertions stay on their original bytes; live runtime independently pinned.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto'),a=require('node:assert/strict');
const root=path.resolve(__dirname,'../..');
const intro=require('../../tools/cq-intro-release.cjs');
const clashRelease=require('../../tools/lsh-clash-release.cjs');
const crisis=require('../../tools/lsh-crisis-release.cjs');
const BASE='b0b5c6a2b432f4530954a660956e991a4ecf96e5',OLD='4e33b4db6b4cc5923bae7ad772ffaca487b3ef465fa8fc0abb9fe2ec725f5142',FORWARD='0ff699ed43cef8d93f319c21031b671fcaea91811bbd8f718251fb3a0dc52939',FORWARD_BLOB='7d54215dd2cba8b723969cb33cbf34e169216724',CHILD='6a6768bd697104b0383bfec298162c48d91ab15a288875a3d50a3478a866d248',VERSION='cf85dd3b7998fcef2799fd81a35f241841107995d4fc93c4c1e54341a12d06d8',AST='a4b30257375b85f861fc2ed3de017f4b7c36a9408c448a81f3d3529f53de08c1';
const game='language-skills-hub/konverzace/christmas-quest/index.html',version='language-skills-hub/version.json';
const sha=x=>crypto.createHash('sha256').update(x).digest('hex'),blob=x=>crypto.createHash('sha1').update('blob '+Buffer.byteLength(x)+'\0').update(x).digest('hex'),token=x=>"'sha256-"+crypto.createHash('sha256').update(x).digest('base64')+"'";
const at=p=>cp.execFileSync('git',['show',BASE+':'+p],{cwd:root,encoding:'utf8',maxBuffer:40*1024*1024}),read=p=>fs.readFileSync(path.join(root,p),'utf8');
function historicalGame(){const h=at(game);a.equal(sha(h),OLD);a.equal(blob(h),'55824cfbb6c39f189961b456a6500bb94c0a44ab');return h}
function historicalVersion(){const v=at(version);a.equal(blob(v),'eb3ca5954065d6a1ecda6e3ec24f1ba4d0d8f863');return v}
function successorVersion(v){a.equal(v,historicalVersion());a.equal(v.split(OLD).length,2);const n=v.replace(OLD,FORWARD);a.equal(sha(n),VERSION);return n}
function runtime(h){return h.match(/<script type="application\/x-cq-gated" id="cqGatedRuntime">([\s\S]*?)<\/script>/)[1]}
function policy(h){return h.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1]}
const payloads=h=>Object.fromEntries([...runtime(h).matchAll(/window\.(CQ_[A-Z]+_DOCUMENT)="([^"]+)";/g)].map(m=>[m[1],m[2]]));
function assertPair(html,v){
 a.equal(sha(html),FORWARD,'exact certified CQ runtime SHA');a.equal(blob(html),FORWARD_BLOB,'exact certified CQ blob');
 a.equal(v,successorVersion(historicalVersion()),'exact single CQ manifest change');a.equal(sha(v),VERSION);
 const manifest=JSON.parse(v);a.equal(manifest.contentHashes['cl-christmas-quest'],FORWARD);a.equal(manifest.contentHashes['rl-asteroids'],AST);
 const p=payloads(html),old=payloads(historicalGame());
 a.deepEqual(Object.keys(p).sort(),Object.keys(old).sort());
 for(const key of Object.keys(old).filter(k=>k!=='CQ_ET_DOCUMENT'))a.equal(p[key],old[key],key+' immutable legacy payload');
 const child=Buffer.from(p.CQ_ET_DOCUMENT,'base64').toString('utf8');a.equal(sha(child),CHILD);
 for(const [doc,csp] of [[html,policy(html)],[child,policy(child)],[child,policy(html)]]){
  for(const m of doc.matchAll(/<(?:script|style)\b[^>]*>([\s\S]*?)<\/(?:script|style)>/g))a.ok(csp.includes(token(m[1])),'exact CSP inline digest');
  a.match(csp,/connect-src 'none'/);a.doesNotMatch(csp,/unsafe-inline|unsafe-eval/);
 }
 a.match(html,/data-cq-access="locked"/);a.match(html,/lsh:temporary-test-lock:developer:v1/);a.match(html,/lsh\.cq\.progress\.v3/);
 return true;
}
function introVersion(r9Version){
 a.equal(sha(r9Version),VERSION,'immutable R9 manifest');
 return r9Version.replace(FORWARD,intro.sha256.game);
}
function currentVersion(r9Version){return clashRelease.successorVersion(introVersion(r9Version));}
const {cityQuestVersion}=require('../../tools/lsh-city-quest-release.cjs');
const liveVersion=(r9Version,gamePin=intro.currentSha256.game)=>astRelease.withPractice(cityQuestVersion(crisis.contentVersion(crisis
 .typographyVersion(crisis.successorVersion(currentVersion(r9Version)).replace(intro.sha256.game,intro.japanHotfix.game))
 .replace(intro.japanHotfix.game,gamePin))));
function assertLive(){
 const html=read(game),v=read(version);
 const gamePin=sha(html);
 if(gamePin===FORWARD)return assertPair(html,v);
 const pinned=(p)=>cp.execFileSync('git',['show',intro.historicalCommit+':'+p],{cwd:root,encoding:'utf8',maxBuffer:40*1024*1024});
 const previous=pinned(game),previousVersion=pinned(version);
 assertPair(previous,previousVersion);
 a.ok([intro.japanHotfix.game,intro.sceneViewRelease.game,intro.instructionsRelease.game,intro.localeRelease.game,intro.audioRelease.game,intro.passportRelease.game,intro.mexicoSceneRelease.game,intro.chapterPlayRelease.game,intro.colombiaCompletionRelease.game,intro.ethiopiaRouteRelease.game,intro.ethiopiaDirectPlayRelease.game,intro.deviceLayoutRelease.game,intro.playerCopyRelease.game,intro.publicRelease.game,intro.landscapeControlsRelease.game,intro.finaleScreenRelease.game,intro.phoneLandscapeRelease.game,intro.mobileStageRelease.game,intro.mobileFullscreenRelease.game,intro.pictureAndJoystickRelease.game,intro.glowBurstPositionRelease.game,intro.roundJoystickRelease.game,intro.ethiopiaJoystickRelease.game,intro.ethiopiaPulseLayoutRelease.game,intro.sceneZoomRelease.game,intro.classroomRelease.game,intro.mobileInstructionsRelease.game,intro.icelandDialogsRelease.game,intro.passportLandscapeRelease.game,intro.landscapeCompletionRelease.game,intro.landscapePlayRelease.game,intro.landscapePlayFixRelease.game,intro.landscapeLetterRelease.game,intro.jpCoverRelease.game,intro.etExplorerRelease.game,intro.etDossierRelease.game,intro.tabletRelease.game,intro.lumiLandscapeRelease.game,intro.noVocabRelease.game,intro.phoneSceneRelease.game,intro.noAltControlsRelease.game,intro.taskFontRelease.game,intro.currentSha256.game].includes(gamePin),'exact CQ release successor');
 a.equal(v,liveVersion(previousVersion,gamePin),'exact CQ and CL-CRISIS typography successors');
 crisis.assertLive();
 const current=payloads(html),legacy=payloads(previous);
 if([intro.audioRelease.game,intro.passportRelease.game,intro.mexicoSceneRelease.game,intro.chapterPlayRelease.game,intro.colombiaCompletionRelease.game,intro.ethiopiaRouteRelease.game,intro.ethiopiaDirectPlayRelease.game,intro.deviceLayoutRelease.game,intro.playerCopyRelease.game,intro.publicRelease.game,intro.landscapeControlsRelease.game,intro.finaleScreenRelease.game,intro.phoneLandscapeRelease.game,intro.mobileStageRelease.game,intro.mobileFullscreenRelease.game,intro.pictureAndJoystickRelease.game,intro.glowBurstPositionRelease.game,intro.roundJoystickRelease.game,intro.ethiopiaJoystickRelease.game,intro.ethiopiaPulseLayoutRelease.game,intro.sceneZoomRelease.game,intro.classroomRelease.game,intro.mobileInstructionsRelease.game,intro.icelandDialogsRelease.game,intro.passportLandscapeRelease.game,intro.landscapeCompletionRelease.game,intro.landscapePlayRelease.game,intro.landscapePlayFixRelease.game,intro.landscapeLetterRelease.game,intro.jpCoverRelease.game,intro.etExplorerRelease.game,intro.etDossierRelease.game,intro.tabletRelease.game,intro.lumiLandscapeRelease.game,intro.noVocabRelease.game,intro.phoneSceneRelease.game,intro.noAltControlsRelease.game,intro.taskFontRelease.game,intro.esPhoneRelease.game].includes(gamePin)){
  const predecessor=cp.execFileSync('git',['show','8903b35829bdd102fc7d01ed7a525355deb8f09d:'+game],{cwd:root,encoding:'utf8',maxBuffer:40*1024*1024});
  a.equal(sha(predecessor),intro.localeRelease.game,'exact pre-Aurora localization release');
  const predecessorPolicy=policy(predecessor);
  const omitInlineHashes=csp=>csp.replace(/((?:script|style)-src) [^;]+/g,'$1 [hashes]');
  a.equal(omitInlineHashes(policy(html)),omitInlineHashes(predecessorPolicy),'unchanged application CSP directives');
  a.deepEqual(Object.keys(current).sort(),Object.keys(intro.audioRelease.childDocuments).sort());
  const chapterRelease=[intro.chapterPlayRelease,intro.colombiaCompletionRelease,intro.ethiopiaRouteRelease,intro.ethiopiaDirectPlayRelease,intro.deviceLayoutRelease,intro.playerCopyRelease,intro.publicRelease,intro.landscapeControlsRelease,intro.finaleScreenRelease,intro.phoneLandscapeRelease,intro.mobileStageRelease,intro.mobileFullscreenRelease,intro.pictureAndJoystickRelease,intro.glowBurstPositionRelease,intro.roundJoystickRelease,intro.ethiopiaJoystickRelease,intro.ethiopiaPulseLayoutRelease,intro.sceneZoomRelease,intro.classroomRelease,intro.mobileInstructionsRelease,intro.icelandDialogsRelease,intro.passportLandscapeRelease,intro.landscapeCompletionRelease,intro.landscapePlayRelease,intro.landscapePlayFixRelease,intro.landscapeLetterRelease,intro.jpCoverRelease,intro.etExplorerRelease,intro.etDossierRelease,intro.tabletRelease,intro.lumiLandscapeRelease,intro.noVocabRelease,intro.phoneSceneRelease,intro.noAltControlsRelease,intro.taskFontRelease,intro.esPhoneRelease].find(({game})=>game===gamePin);
  const updatedDocuments=chapterRelease
   ?{CQ_CO_DOCUMENT:chapterRelease.colombiaDocument,CQ_JP_DOCUMENT:chapterRelease.japanDocument,
    CQ_AU_DOCUMENT:chapterRelease.australiaDocument,CQ_ET_DOCUMENT:chapterRelease.ethiopiaDocument}:{};
  for(const [key,encoded] of Object.entries(current)){
   const child=Buffer.from(encoded,'base64').toString('utf8');
   const expected=updatedDocuments[key]??intro.audioRelease.childDocuments[key];
   a.equal(sha(child),expected,key+' exact destination document');
   for(const [,body] of child.matchAll(/<(?:script|style)\b[^>]*>([\s\S]*?)<\/(?:script|style)>/g)){
    a.ok(policy(child).includes(token(body))&&policy(html).includes(token(body)),key+' CSP inline digest');
   }
  }
  for(const [,body] of html.matchAll(/<(?:script|style)\b[^>]*>([\s\S]*?)<\/(?:script|style)>/g)){
   a.ok(policy(html).includes(token(body)),'exact current CSP inline digest');
  }
  return true;
 }
 const japan=Buffer.from(current.CQ_JP_DOCUMENT,'base64').toString('utf8');
 a.equal(sha(japan),intro.japanHotfix.japanDocument,'exact Japan document');
 const preserved={...current,CQ_JP_DOCUMENT:legacy.CQ_JP_DOCUMENT};
 if(gamePin===intro.localeRelease.game){
  const australia=Buffer.from(current.CQ_AU_DOCUMENT,'base64').toString('utf8');
  a.equal(sha(australia),intro.localeRelease.australiaDocument,'exact Australia localization successor');
  const historicalAustralia=Buffer.from(legacy.CQ_AU_DOCUMENT,'base64').toString('utf8');
  for(const key of ['BANKS','QUIZ_TEXT']){
   const definition=new RegExp('^const '+key+'=(.+);$','m');
   a.equal(australia.match(definition)[1],historicalAustralia.match(definition)[1],'Australia retains the complete certified '+key);
  }
  for(const m of australia.matchAll(/<(?:script|style)\b[^>]*>([\s\S]*?)<\/(?:script|style)>/g)){
   a.ok(policy(australia).includes(token(m[1]))&&policy(html).includes(token(m[1])),'exact Australia CSP inline digest');
  }
  preserved.CQ_AU_DOCUMENT=legacy.CQ_AU_DOCUMENT;
 }
 a.deepEqual(preserved,legacy,'all other destination documents byte-identical');
 for(const m of japan.matchAll(/<(?:script|style)\b[^>]*>([\s\S]*?)<\/(?:script|style)>/g)){
  a.ok(policy(japan).includes(token(m[1]))&&policy(html).includes(token(m[1])),'exact Japan CSP inline digest');
 }
 for(const m of html.matchAll(/<(?:script|style)\b[^>]*>([\s\S]*?)<\/(?:script|style)>/g))a.ok(policy(html).includes(token(m[1])),'exact current CSP inline digest');
 return true;
}
module.exports={BASE,OLD,FORWARD,FORWARD_BLOB,CHILD,VERSION,sha,blob,token,runtime,policy,historicalGame,historicalVersion,successorVersion,introVersion,currentVersion,liveVersion,assertPair,assertLive};
