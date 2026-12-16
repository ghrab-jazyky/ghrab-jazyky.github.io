'use strict';

// City Quest audit release (2026-12-16): the only manifest change is the
// City Quest card hash. Every older release proof can be checked against
// the predecessor manifest by reversing exactly this one hash.
const assert = require('node:assert/strict');

const auditRelease = Object.freeze({
  id: 'cl-city-quest-f2',
  previous: '0f62b677fb3e0b29b01802acd5a762e7a12cde438d3e47e94c5a766f8f9f2e53',
  card: '9a899ea0a3d0098b157a81ff0f6ba4ebb3d586689e6e3ac51858c89a25dcd0dd'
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
