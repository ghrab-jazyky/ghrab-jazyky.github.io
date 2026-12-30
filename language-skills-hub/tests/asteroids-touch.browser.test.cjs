'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {chromium} = require('playwright');

// Serve the repository root on port 8765 or set LSH_ORIGIN.
const root = (process.env.LSH_ORIGIN || 'http://127.0.0.1:8765') + '/language-skills-hub/';
for (const slug of ['asteroids','can-mistakes','plastic-ocean','email-friend','instant-messages']) for (const practice of [true, false]) {
  test(slug + ' touch navigation in ' + (practice ? 'practice' : 'test'), async t => {
    const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH});
    t.after(() => browser.close());
    const page = await browser.newPage({
      viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true, reducedMotion: 'reduce'
    });
    await page.goto(root + (practice ? 'cteni/'+slug+'/' :
      'self-check/reading/index.html?topic=rl-'+slug+'&lang=de&level=C2'));
    if (practice) {
      await page.selectOption('#language', 'de');
      await page.locator('[data-level=C2]').tap();
    }
    const row = page.locator('.asteroid-navigation');
    const arrows = row.locator(':scope > button');
    const tabs = row.locator('[role=tab]');
    await tabs.first().waitFor();
    await arrows.last().waitFor();
    const selected = row.locator('[aria-selected=true]');
    const initial = await selected.getAttribute('data-skill');
    for (const arrow of [arrows.last(), arrows.first()]) {
      assert.ok(await arrow.isEnabled());
      const count = await tabs.count();
      for (let i = 0; i < count && await arrow.isEnabled(); i++) {
        const before = await row.locator('[role=tablist]').evaluate(el => el.scrollLeft);
        await arrow.tap();
        await page.waitForFunction(x =>
          document.querySelector('.asteroid-navigation [role=tablist]').scrollLeft !== x, before);
      }
      assert.ok(await arrow.isDisabled());
      assert.equal(await selected.getAttribute('data-skill'), initial);
    }
    await page.setViewportSize({width: 915, height: 412});
    assert.notEqual(await page.locator('.topbar').evaluate(el => getComputedStyle(el).position), 'sticky');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    if (practice) {
      await page.locator('#checkAll').tap();
      await page.locator('#questions summary').first().waitFor();
      const heights = await page.locator('#questions summary:visible, #questions .evidence-button:visible')
        .evaluateAll(items => items.map(el => el.offsetHeight));
      assert.ok(heights.length && heights.every(h => h >= 44));
    }
  });
}

test('All five cards isolate saved answers and require feedback opt-in', async t => {
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH});
  t.after(() => browser.close());
  const page = await browser.newPage({viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true});
  page.on('dialog', dialog => dialog.accept());
  const catalog = require('../data/cards.json').entries;
  const profiles = require('../scripts/reading-profiles.json');
  assert.equal(profiles.length, 5);
  for (const {topicId} of profiles) {
    const entry = catalog.find(e => e.id === topicId);
    await page.goto(root + (entry.lockSource || entry.relative) + '?lang=de&level=B1');
    await page.locator('.asteroid-navigation').waitFor();
    assert.equal(await page.locator('.choice input:checked').count(), 0, topicId);
    await page.locator('.choice').first().tap();
    await page.reload();
    await page.locator('.choice input:checked').first().waitFor({state: 'attached'});
    assert.equal(await page.locator('#openAnswer').count(), 0, topicId);
    await page.goto(root + 'self-check/reading/index.html?topic=' + topicId + '&lang=de&level=B1');
    await page.locator('#submitButton').tap();
    await page.locator('.grade-number').waitFor();
    assert.equal(await page.locator('.review').count(), 0, topicId);
    await page.locator('#sfTextToggle').waitFor();
    await page.locator('#sfAccept').tap();
    assert.ok(await page.locator('.review.wrong').count() > 0, topicId);
  }
});
