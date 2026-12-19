'use strict';
const astRelease=require('../../tools/asteroids-practice-release.cjs');

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const crisis = require('../../tools/lsh-crisis-release.cjs');
const clash = require('../../tools/lsh-clash-release.cjs');

const root = path.resolve(__dirname, '../..');
const read = file => fs.readFileSync(path.join(root, file));

test('CL-CRISIS is the exact additive successor of all 36 certified cards', () => {
  assert.equal(crisis.assertLive(), true);
  const old = JSON.parse(crisis.historicalCards(read(crisis.files.cards)));
  const current = JSON.parse(read(crisis.files.cards));
  const manifest = JSON.parse(read(crisis.files.version));
  assert.equal(new Set(current.entries.map(entry => entry.id)).size, 37);
  const unchanged = current.entries.slice(0, -1).filter(entry => entry.id !== 'cl-christmas-quest');
  assert.deepEqual(unchanged, old.entries.filter(entry => entry.id !== 'cl-christmas-quest'));
  assert.equal(current.entries.reduce((n, entry) => n + entry.languages.length * entry.levels.length, 0), 774);

  for (const id of old.entries.map(entry => entry.id)) {
    assert.throws(() => crisis.assertLive(file => {
      if (file !== crisis.files.version) return read(file);
      const mutated = JSON.parse(read(file));
      mutated.contentHashes[id] = '0'.repeat(64);
      return Buffer.from(JSON.stringify(mutated, null, 2) + '\n');
    }), /exact typography version successor/, id);
    assert.ok(Object.hasOwn(manifest.contentHashes, id), id);
  }
});

for (const [kind, file] of Object.entries(crisis.files)) {
  test('CL-CRISIS rejects changed ' + kind + ' bytes', () => {
    assert.throws(() => crisis.assertLive(p => p === file
      ? Buffer.concat([read(p), Buffer.from('\n')]) : read(p)), /exact .*successor/);
  });
}

test('CL-CRISIS retains the independent certified CL clash card proof', () => {
  assert.throws(() => crisis.assertLive(p => p === clash.files.card
    ? Buffer.concat([read(p), Buffer.from('\n')]) : read(p)), /exact card SHA/);
});

test('Vocabulary reveals its return link only after resolving the destination', () => {
  const {runInNewContext} = require('node:vm');
  const source = read(crisis.files.vocabulary).toString('utf8');
  assert.match(read(crisis.files.vocabularyPage).toString('utf8'), /id="backLink"[^>]* hidden>/);

  const route = '/' + crisis.files.card;
  const legacy = '/language-skills-hub/konverzace/rodina/index.html';
  const cases = [
    [{zpet: route, lang: 'es', level: 'A2'}, route + '?practice=1&lang=es&level=A2'],
    [{zpet: route, lang: 'en', level: 'B2', zamek: '1'}, route + '?practice=1&lang=en&level=B2&zamek=1'],
    [{zpet: route, lang: 'en', level: 'invalid'}, '/language-skills-hub/index.html?skill=konverzace'],
    [{zpet: legacy}, legacy],
    [{}, '../index.html']
  ];
  for (const [params, expected] of cases) {
    const link = {href: '../index.html', set hidden(value) {
      assert.equal(value, false);
      assert.equal(this.href, expected);
      this.revealed = true;
    }};
    const status = {};
    runInNewContext(source, {
      document: {getElementById: id => id === 'backLink' ? link : status},
      window: {},
      location: {search: new URLSearchParams(params).toString()},
      URLSearchParams
    });
    assert.equal(link.revealed, true);
    assert.match(status.textContent, /Nelze načíst moduly/);
  }
});

// Only the main-question font declarations may differ from the original certified card.
test('CL-CRISIS typography successor preserves the certified content and script', () => {
  const {createHash} = require('node:crypto');
  const card = crisis.contentPredecessor(read(crisis.files.card));
  const original = crisis.restorePreTypography(card);
  const digest = value => createHash('sha256').update(value).digest('hex');
  const live = card.toString('utf8');
  assert.equal(digest(original), crisis.sha256.card);
  assert.equal(digest(card), crisis.typographyHotfix.card);
  assert.equal(JSON.parse(read(crisis.files.version)).contentHashes['cl-krizove-situace'], digest(read(crisis.files.card)));
  const withoutStyles = html => html.replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '<style></style>');
  assert.equal(withoutStyles(live), withoutStyles(original));
  assert.ok(live.includes('.main-question{font-size:clamp(1.25rem,1.65vw,1.55rem);line-height:1.3;letter-spacing:-.023em;font-weight:750;'));
  assert.ok(live.includes('.main-question{font-size:1.25rem}'));
  assert.ok(live.includes('.main-question{font-size:clamp(1.25rem,1.65vw,1.55rem);margin:8px 0 12px}'));
  assert.ok(live.includes('.main-question{font-size:1.2rem}'));
  assert.throws(() => crisis.restorePreTypography(Buffer.from(live.replace('font-weight:750;margin:9px', 'font-weight:751;margin:9px'))), /exact typography card successor/);
});

test('CL-CRISIS typography manifest extends the exact Japan successor by one card hash', () => {
  const {japanHotfix, currentSha256} = require('../../tools/cq-intro-release.cjs');
  const {cityQuestVersion, preCityQuestVersion} = require('../../tools/lsh-city-quest-release.cjs');
  const manifestBytes = read(crisis.files.version);
  const live = crisis.preContentVersion(astRelease.beforePractice(preCityQuestVersion(manifestBytes)));
  const typography = crisis.beforeSceneViewVersion(Buffer.from(live));
  const previous = typography.replace(crisis.typographyHotfix.card, crisis.sha256.card);
  const digest = bytes => require('node:crypto').createHash('sha256').update(bytes).digest('hex');
  assert.equal(digest(previous), japanHotfix.version);
  assert.equal(crisis.typographyVersion(previous), typography);
  assert.equal(live, typography.replace(japanHotfix.game, currentSha256.game));
  assert.equal(currentSha256.version, digest(manifestBytes));
  assert.equal(astRelease.withPractice(cityQuestVersion(crisis.contentVersion(live))), manifestBytes.toString('utf8'));
  assert.throws(() => crisis.typographyVersion(previous + '\n'), /exact pre-typography version successor/);
  assert.throws(() => crisis.typographyVersion(manifestBytes.toString('utf8')), /exact pre-typography version successor/);
});

// Content rework 2026-12-16: real crisis scenarios (9 stations incl. cyber attack).
test('CL-CRISIS content rework keeps the engine and covers every word offline', () => {
  const html = read(crisis.files.card).toString('utf8');
  crisis.contentPredecessor(Buffer.from(html));
  const pick = name => JSON.parse(html.split('\n').find(l => l.startsWith('const ' + name + ' = ')).slice(('const ' + name + ' = ').length).replace(/;\s*$/, ''));
  const content = pick('CONTENT'), glossary = pick('CZ_GLOSSARY');
  const levels = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
  const strings = (o, out = []) => (typeof o === 'string' ? out.push(o) : Object.values(o || {}).forEach(v => strings(v, out)), out);
  for (const lang of ['en', 'es', 'de', 'fr']) {
    for (const level of levels) {
      const data = content[lang].levels[level];
      assert.equal(data.stations.length, 9, lang + level);
      for (const station of data.stations) {
        assert.equal(station.questions.length, 3);
        const explain = levels.indexOf(level) >= 3;
        assert.equal(Array.isArray(station.explanations), explain, lang + level + ' Explain only from B2');
        assert.equal(typeof station.mainExplain === 'string', explain);
      }
      const text = strings(data).join(' ');
      assert.doesNotMatch(text, /not practical preparation|not emergency procedures|Do not draft/i, 'no blanket ban on preparedness');
    }
    assert.match(content[lang].ui.privacy, /112/);
    const words = new Set(strings(content[lang]).flatMap(t => [...t.matchAll(/[\p{L}\p{M}]+(?:[’'-][\p{L}\p{M}]+)*/gu)].map(m => m[0].toLocaleLowerCase().replace(/[’‘]/g, "'"))));
    const dict = glossary.words[lang];
    const missing = [...words].filter(w => !Object.hasOwn(dict, w) && !(lang === 'de' && /^(sie|ihnen|ihr|ihre|ihren|ihrem|ihrer)$/.test(w)));
    assert.deepEqual(missing, [], lang + ' offline glossary coverage');
  }
  assert.match(content.en.levels.B1.stations[5].challenge, /158/);
  assert.match(content.en.levels.B1.stations[7].challenge, /NÚKIB/);
  assert.match(content.en.levels.B1.stations[8].challenge, /25 kg/);
  assert.doesNotMatch(html, /\/ 8`|current===7|i>7\)|n>7\)/, 'engine has no fixed station count');
});
