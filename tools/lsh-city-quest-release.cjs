'use strict';

// City Quest audit release (2026-12-16): the only manifest change is the
// City Quest card hash. Every older release proof can be checked against
// the predecessor manifest by reversing exactly this one hash.
const assert = require('node:assert/strict');

const auditRelease = Object.freeze({
  id: 'cl-city-quest-f2',
  previous: '0f62b677fb3e0b29b01802acd5a762e7a12cde438d3e47e94c5a766f8f9f2e53',
  card: '3f80f11d7fedd7d5fa3eb54f244ef01975b579c7aeba1b5383d137b8d038cec6'
});

function cityQuestVersion(text) {
  text = String(text);
  assert.equal(text.split(auditRelease.previous).length, 2, 'CITY-QUEST single predecessor manifest hash');
  return text.replace(auditRelease.previous, auditRelease.card);
}

function preCityQuestVersion(text) {
  text = Buffer.isBuffer(text) ? text.toString('utf8') : String(text);
  if (text.split(auditRelease.card).length !== 2) return text;
  return text.replace(auditRelease.card, auditRelease.previous);
}

module.exports = {auditRelease, cityQuestVersion, preCityQuestVersion};
