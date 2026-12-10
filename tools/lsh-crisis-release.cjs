'use strict';

const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const {createHash} = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const clash = require('./lsh-clash-release.cjs');
const {sha256: cqIntro, japanHotfix} = require('./cq-intro-release.cjs');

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
  assert.equal(sha(bytes), sha256.cards, 'CL-CRISIS exact catalog successor');
  const old = at(files.cards);
  assert.equal(sha(old), 'a59529530a3e9b707d757447608f7f5b063a31bb94f27f8121c5602d36f1438a');
  const current = JSON.parse(bytes);
  const added = current.entries.pop();
  assert.equal(added.id, id);
  assert.equal(added.relative, files.card.slice(src.length));
  assert.deepEqual(added.languages, ['en', 'es', 'de', 'fr']);
  assert.deepEqual(added.levels, ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']);
  assert.equal(current.entries.length, 36);
  assert.deepEqual(current, JSON.parse(old), 'CL-CRISIS retains every historical catalog entry');
  return old;
}

function historicalI18n(bytes) {
  assert.equal(sha(bytes), sha256.i18n, 'CL-CRISIS exact i18n successor');
  const current = JSON.parse(bytes);
  const added = current.entries[id];
  assert.deepEqual(Object.keys(added).sort(), ['cs', 'de', 'en', 'es', 'fr']);
  delete current.entries[id];
  const old = at(files.i18n);
  assert.deepEqual(current, JSON.parse(old), 'CL-CRISIS retains every historical translation');
  return old;
}

function assertLive(readFile = read) {
  historicalCards(readFile(files.cards));
  historicalI18n(readFile(files.i18n));
  const liveManifest = readFile(files.version);
  const manifest = sha(liveManifest) === japanHotfix.version
    ? liveManifest.toString('utf8').replace(japanHotfix.game, cqIntro.game)
    : liveManifest.toString('utf8');
  assert.equal(sha(manifest), sha256.version, 'CL-CRISIS exact version successor');
  for (const kind of ['vocabulary', 'vocabularyPage', 'card']) {
    assert.equal(sha(readFile(files[kind])), sha256[kind], 'CL-CRISIS exact ' + kind + ' successor');
  }
  const previous = at(files.version).toString('utf8');
  clash.assertPair(readFile(clash.files.card).toString('utf8'), previous, clash.baselinePair());
  assert.equal(manifest, successorVersion(previous));
  return true;
}

module.exports = {assertLive, files, historicalCards, historicalI18n, sha256, successorVersion};
