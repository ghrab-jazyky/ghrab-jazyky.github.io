'use strict';

const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const {createHash} = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const clash = require('./lsh-clash-release.cjs');
const {preCityQuestVersion} = require('./lsh-city-quest-release.cjs');
const {sha256: cqIntro, japanHotfix, sceneViewRelease, instructionsRelease, localeRelease, audioRelease, passportRelease, mexicoSceneRelease, chapterPlayRelease, colombiaCompletionRelease, ethiopiaRouteRelease, ethiopiaDirectPlayRelease, deviceLayoutRelease, playerCopyRelease, publicRelease, landscapeControlsRelease, finaleScreenRelease, phoneLandscapeRelease, mobileStageRelease, mobileFullscreenRelease, pictureAndJoystickRelease, glowBurstPositionRelease, roundJoystickRelease, ethiopiaJoystickRelease, ethiopiaPulseLayoutRelease, sceneZoomRelease, classroomRelease, mobileInstructionsRelease, icelandDialogsRelease, passportLandscapeRelease, landscapeCompletionRelease, landscapePlayRelease, landscapePlayFixRelease, landscapeLetterRelease, jpCoverRelease, etExplorerRelease, etDossierRelease, tabletRelease, lumiLandscapeRelease, noVocabRelease, phoneSceneRelease, noAltControlsRelease, taskFontRelease, esPhoneRelease} = require('./cq-intro-release.cjs');

const root = path.resolve(__dirname, '..');
const src = 'language-skills-hub/';
const baselineCommit = '5bbc46009d13350ab3e8b73782103d05c25bab29';
const id = 'cl-krizove-situace';
const files = Object.freeze({
  cards: src + 'data/cards.json',
  i18n: src + 'data/catalog-i18n.json',
  version: clash.files.version,
  vocabulary: src + 'slovnicek/vocabulary.js',
  vocabularyPage: src + 'slovnicek/index.html',
  card: src + 'konverzace/krizove-situace/index.html'
});
const sha256 = Object.freeze({
  cards: '51baa46051e8f9a9cb28ac86c5dbfe5c8871beac1c99d814ccbad4bdae19598c',
  i18n: '2e941f6c4ce768df409fc2bb22785a80e0db1d8041f7140d83751261bcb1e2e0',
  version: '66653faf99e68e14db725f40b9e85770d60d8ad2008dfce8f767d456232fd289',
  vocabulary: 'b52a5b0a42f4fadc77d0fe46925224737dbe1f4586d4b87dd4c2bf83bcd2a54a',
  vocabularyPage: '316809ce2a5c0c8e6a99165bab545f7c9bd1d36c3a2bcc1d671128b21c9a71ea',
  card: '8d18c6b9ee9da95520345f863be4d5b8a4729b40aa10ddf1dc21f1e443f72d3f'
});
// Typography-only successor: pin the new exact bytes and independently restore the certified predecessor.
const typographyHotfix = Object.freeze({
  card: '766f504fb32c337b51bd0a334d61b339e5f2180f31b4751d24de04c8b83436bf',
  version: 'e46ef2afef6b27762be19ce12b7250916f9155c6b63c833a373dd90e0539ae50'
});
const typographyChanges = Object.freeze([
  Object.freeze([".main-question{font-size:clamp(1.42rem,2.35vw,2.1rem);line-height:1.18;letter-spacing:-.023em;font-weight:880;",".main-question{font-size:clamp(1.25rem,1.65vw,1.55rem);line-height:1.3;letter-spacing:-.023em;font-weight:750;"]),
  Object.freeze([".main-question{font-size:1.5rem}",".main-question{font-size:1.25rem}"]),
  Object.freeze([".main-question{font-size:clamp(1.35rem,2vw,1.8rem);margin:8px 0 12px}",".main-question{font-size:clamp(1.25rem,1.65vw,1.55rem);margin:8px 0 12px}"]),
  Object.freeze([".main-question{font-size:1.42rem}",".main-question{font-size:1.2rem}"])
]);
// Content rework successor (2026-12-16): only the CSP script hash, CONTENT and CZ_GLOSSARY lines of the
// typography-certified card were rewritten (real crisis scenarios, official Czech guidance).
// The exact predecessor bytes are restored from Git and must match the typography pin.
const contentRelease = Object.freeze({
  card: '2b8d4ba76c5e3edf7f8c3798d91623ed3ae648e4348fb211e067f3ac2fbf5448',
  predecessorCommit: '6e44fe07e0650fd4ab319545f530360b3f7ce0e0',
  changedLines: Object.freeze(['<meta http-equiv="Content-Security-Policy"', 'const CONTENT = ', 'const CZ_GLOSSARY = ']),
  // Engine: the station count comes from the data (9 stations incl. cyber attack) instead of a fixed 8.
  engineChanges: Object.freeze([
    [
      "x.current>=0&&x.current<8)current=x.current;",
      "x.current>=0&&x.current<CONTENT[lang].levels[level].stations.length)current=x.current;"
    ],
    [
      "`${u.station} ${current+1} / 8`",
      "`${u.station} ${current+1} / ${data().stations.length}`"
    ],
    [
      "`${u.station} ${current+1} ${u.of} 8 · ${u.progress}`",
      "`${u.station} ${current+1} ${u.of} ${data().stations.length} · ${u.progress}`"
    ],
    [
      "current===7?u.stay:",
      "current===data().stations.length-1?u.stay:"
    ],
    [
      "$('nextBtn').disabled=current===7;",
      "$('nextBtn').disabled=current===data().stations.length-1;"
    ],
    [
      "${level} · 8 ${lang==='de'",
      "${level} · ${data().stations.length} ${lang==='de'"
    ],
    [
      "if(i<0||i>7)return;hideLookup();",
      "if(i<0||i>=data().stations.length)return;hideLookup();"
    ],
    [
      "if(n<0||n>7)return;e.preventDefault();",
      "if(n<0||n>=data().stations.length)return;e.preventDefault();"
    ]
  ])
});
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const at = file => execFileSync('git', ['show', baselineCommit + ':' + file], {cwd: root});
const read = file => fs.readFileSync(path.join(root, file));

function successorVersion(previous) {
  assert.equal(sha(previous), clash.sha256.version, 'CL-CRISIS manifest predecessor');
  const old = JSON.parse(previous);
  assert.deepEqual([old.topicCount, old.variantCount, Object.keys(old.contentHashes).length], [36, 750, 36]);
  assert.ok(!Object.hasOwn(old.contentHashes, id));
  const next = {
    ...old,
    topicCount: 37,
    variantCount: 774,
    contentHashes: {...old.contentHashes, [id]: sha256.card}
  };
  return JSON.stringify(next, null, 2) + '\n';
}

function historicalCards(bytes) {
  const digest = sha(bytes);
  assert.ok([sha256.cards, playerCopyRelease.cards].includes(digest), 'CL-CRISIS exact catalog successor');
  const old = at(files.cards);
  assert.equal(sha(old), 'a59529530a3e9b707d757447608f7f5b063a31bb94f27f8121c5602d36f1438a');
  const current = JSON.parse(bytes);
  const added = current.entries.pop();
  assert.equal(added.id, id);
  assert.equal(added.relative, files.card.slice(src.length));
  assert.deepEqual(added.languages, ['en', 'es', 'de', 'fr']);
  assert.deepEqual(added.levels, ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']);
  assert.equal(current.entries.length, 36);
  if (digest === playerCopyRelease.cards) {
    const baseline = JSON.parse(old);
    const quest = current.entries.find(({id}) => id === 'cl-christmas-quest');
    quest.summary = baseline.entries.find(({id}) => id === quest.id).summary;
  }
  assert.deepEqual(current, JSON.parse(old), 'CL-CRISIS retains every historical catalog entry');
  return old;
}

function historicalI18n(bytes) {
  const digest = sha(bytes);
  assert.ok([sha256.i18n, playerCopyRelease.i18n].includes(digest), 'CL-CRISIS exact i18n successor');
  const current = JSON.parse(bytes);
  const added = current.entries[id];
  assert.deepEqual(Object.keys(added).sort(), ['cs', 'de', 'en', 'es', 'fr']);
  delete current.entries[id];
  const old = at(files.i18n);
  if (digest === playerCopyRelease.i18n) {
    const baseline = JSON.parse(old);
    const quest = current.entries['cl-christmas-quest'];
    for (const locale of Object.keys(quest)) {
      quest[locale].summary = baseline.entries['cl-christmas-quest'][locale].summary;
    }
  }
  assert.deepEqual(current, JSON.parse(old), 'CL-CRISIS retains every historical translation');
  return old;
}

function typographyVersion(previous) {
  assert.equal(sha(previous), japanHotfix.version, 'CL-CRISIS exact pre-typography version successor');
  assert.equal(previous.split(sha256.card).length, 2, 'CL-CRISIS single manifest hash replacement');
  const next = previous.replace(sha256.card, typographyHotfix.card);
  assert.equal(sha(next), typographyHotfix.version, 'CL-CRISIS exact typography version successor');
  return next;
}

function restorePreTypography(bytes) {
  assert.equal(sha(bytes), typographyHotfix.card, 'CL-CRISIS exact typography card successor');
  let previous = bytes.toString('utf8');
  for (const [before, after] of typographyChanges) {
    assert.equal(previous.split(after).length, 2, 'CL-CRISIS exact typography replacement');
    previous = previous.replace(after, before);
  }
  assert.equal(sha(previous), sha256.card, 'CL-CRISIS original certified card bytes');
  return previous;
}

function contentPredecessor(bytes) {
  assert.equal(sha(bytes), contentRelease.card, 'CL-CRISIS exact content card successor');
  const previous = execFileSync('git', ['show', contentRelease.predecessorCommit + ':' + files.card], {cwd: root, maxBuffer: 16 * 1024 * 1024});
  assert.equal(sha(previous), typographyHotfix.card, 'CL-CRISIS content predecessor is the typography card');
  let engine = bytes.toString('utf8');
  for (const [before, after] of contentRelease.engineChanges) {
    assert.equal(engine.split(after).length, 2, 'CL-CRISIS exact engine change: ' + after);
    engine = engine.replace(after, before);
  }
  const now = engine.split('\n'), before = previous.toString('utf8').split('\n');
  assert.equal(now.length, before.length, 'CL-CRISIS content rework keeps the card layout');
  const changed = now.map((line, i) => line === before[i] ? null : i).filter(i => i !== null);
  assert.deepEqual(changed.map(i => contentRelease.changedLines.find(p => now[i].startsWith(p) && before[i].startsWith(p)) || null),
    contentRelease.changedLines, 'CL-CRISIS content rework changes only CSP hash, CONTENT, CZ_GLOSSARY and the listed engine lines');
  const scripts = [...bytes.toString('utf8').matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.equal(scripts.length, 1, 'CL-CRISIS single inline script');
  const scriptHash = 'sha256-' + createHash('sha256').update(scripts[0][1], 'utf8').digest('base64');
  const csp = now.find(line => line.startsWith(contentRelease.changedLines[0]));
  assert.ok(csp.includes(scriptHash), 'CL-CRISIS CSP allows exactly the reworked inline script');
  assert.equal(csp.replace(scriptHash, ''), before.find(line => line.startsWith(contentRelease.changedLines[0])).replace(/sha256-[A-Za-z0-9+\/=]{44}/, ''), 'CL-CRISIS CSP otherwise unchanged');
  return previous;
}

function preContentVersion(text) {
  text = text.toString('utf8');
  assert.equal(text.split(contentRelease.card).length, 2, 'CL-CRISIS single content manifest hash');
  return text.replace(contentRelease.card, typographyHotfix.card);
}

function contentVersion(text) {
  assert.equal(text.split(typographyHotfix.card).length, 2, 'CL-CRISIS single typography manifest hash');
  return text.replace(typographyHotfix.card, contentRelease.card);
}

function beforeSceneViewVersion(bytes) {
  const text = bytes.toString('utf8');
  const digest = sha(bytes);
  const release = [sceneViewRelease, instructionsRelease, localeRelease, audioRelease, passportRelease, mexicoSceneRelease, chapterPlayRelease, colombiaCompletionRelease, ethiopiaRouteRelease, ethiopiaDirectPlayRelease, deviceLayoutRelease, playerCopyRelease, publicRelease, landscapeControlsRelease, finaleScreenRelease, phoneLandscapeRelease, mobileStageRelease, mobileFullscreenRelease, pictureAndJoystickRelease, glowBurstPositionRelease, roundJoystickRelease, ethiopiaJoystickRelease, ethiopiaPulseLayoutRelease, sceneZoomRelease, classroomRelease, mobileInstructionsRelease, icelandDialogsRelease, passportLandscapeRelease, landscapeCompletionRelease, landscapePlayRelease, landscapePlayFixRelease, landscapeLetterRelease, jpCoverRelease, etExplorerRelease, etDossierRelease, tabletRelease, lumiLandscapeRelease, noVocabRelease, phoneSceneRelease, noAltControlsRelease, taskFontRelease, esPhoneRelease].find(({version}) => version === digest);
  return release ? text.replace(release.game, japanHotfix.game) : text;
}

function assertLive(readFile = read) {
  historicalCards(readFile(files.cards));
  historicalI18n(readFile(files.i18n));
  const liveManifest = beforeSceneViewVersion(Buffer.from(preContentVersion(preCityQuestVersion(readFile(files.version)).replace('96207030659b4b4edc676bbbcd9a3e6ff1fa586d8eb655a386f3dd3867888c3f', 'a4b30257375b85f861fc2ed3de017f4b7c36a9408c448a81f3d3529f53de08c1'))));
  assert.equal(sha(liveManifest), typographyHotfix.version, 'CL-CRISIS exact typography version successor');
  const preTypography = liveManifest.toString('utf8').replace(typographyHotfix.card, sha256.card);
  assert.equal(sha(preTypography), japanHotfix.version, 'CL-CRISIS exact pre-typography version successor');
  assert.equal(typographyVersion(preTypography), liveManifest.toString('utf8'));
  const manifest = preTypography.replace(japanHotfix.game, cqIntro.game);
  assert.equal(sha(manifest), sha256.version, 'CL-CRISIS exact version successor');
  for (const kind of ['vocabulary', 'vocabularyPage']) {
    assert.equal(sha(readFile(files[kind])), sha256[kind], 'CL-CRISIS exact ' + kind + ' successor');
  }
  restorePreTypography(contentPredecessor(readFile(files.card)));
  const previous = at(files.version).toString('utf8');
  clash.assertPair(readFile(clash.files.card).toString('utf8'), previous, clash.baselinePair());
  assert.equal(manifest, successorVersion(previous));
  return true;
}

module.exports = {assertLive, beforeSceneViewVersion, contentPredecessor, contentRelease, contentVersion, preContentVersion, files, historicalCards, historicalI18n, sha256, successorVersion, typographyHotfix, restorePreTypography, typographyVersion};
