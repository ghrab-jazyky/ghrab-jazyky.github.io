# RA-02 — RA01-F01 timed attempt integrity

Base: `4d8cc333e02c65bcd83d6a5304d6d389eeccf608`. Isolated candidate; no production authorization.

## Design contract

- All timed Reading radio/reflection and Listening single/multiple choice, sequence, matching and cloze changes are accepted only in the running, non-expired attempt.
- The attempt engine rechecks the deadline immediately before committing a validated snapshot. Session save returns an acceptance boolean; storage-unavailable mode retains the existing accepted in-memory snapshot and persistence warning.
- Submission never resamples form input. Automatic, manual (including a confirmation crossing the deadline) and restored results use the accepted engine snapshot. Unaccepted controls are restored, including previously unanswered controls. Reading's result reflection is frozen at submission. Annotations, original capacity warnings, grading formulas, content, feedback bank, gestures, lock and export renderer remain unchanged.
- Both student entrypoints use updated cache-version URLs; no additional network round trips are introduced by answer handling.
- Existing R30 contract and browser workflow runs additional exact-deadline tests in Chromium and WebKit. New tests exercise every response type, locked attempt, confirmation crossing deadline, accepted snapshots, independently calculated score, complete export model, actual CSV (ignoring export-time metadata only), and reload. Real PDF rendering remains covered by the existing branded PDF suites; physical devices require separate acceptance.
- Historical F1/F6 byte pins for expressly superseded files are verified against the certified RA-01 commit. Live unaffected paths retain their existing equality checks. Changed runtime requires new R30 behavioral certification.

## Candidate 1 evidence and targeted gate corrections

Candidate: `78ae6bc399b48219f922b5d97e9138ce0d2eb066`. PR #187, R30 workflow 46300204225: 45/45 contract and 54/54 browser cases passed, including all 12 new deadline scenarios. Overall: 30/36 workflows passed. Six static jobs each passed 459/460 tests; their common failure was the historical R73 pin on an intentionally changed shared runtime. R35 browser shard 5 passed 58/60; the two F1 failures were exact bootstrap URL parity mismatches.

- B01: R73 retains exact live SHA-1 blob checks for all eight paths, with only the three deliberately changed runtime pins advanced to the reviewed candidate. All eight pins independently checked against the candidate Git objects. All other E4 assertions remain unchanged.
- B02: F1 derives the expected bootstrap multiset from its historical baseline with only the three exact RA-02 cache-version substitutions. Each original request must occur exactly once; request count, method, path, other query parameters and all post-READY zero-traffic checks remain strict. Replayed both actual CI request arrays (18 each) and rejected ten negative mutations (removed, duplicated, incorrect version, extra request, changed method).
- Only certification tests and this document change in the follow-up commit. The previously tested application runtime, bank, scoring, exports and gesture assets are unchanged byte-for-byte.

New candidate CI must pass before closure; prior evidence is not a new certification.

## Draft teacher changelog (publish only after approval)

CZ: Časované testy ve čtení a poslechu nyní respektují časový limit i při zpoždění časovače nebo potvrzovacího dialogu. Výsledky a exporty vycházejí ze stejného posledního přijatého stavu odpovědí a zůstávají konzistentní po obnovení stránky.

## Release gate

Candidate only. CI, review and owner approval required; no production workflow dispatch or change to main. Physical-device acceptance and other RA-01 findings remain open.
