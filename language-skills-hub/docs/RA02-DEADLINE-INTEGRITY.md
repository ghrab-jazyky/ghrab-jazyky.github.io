# RA-02 — RA01-F01 timed attempt integrity

Base: `4d8cc333e02c65bcd83d6a5304d6d389eeccf608`. Isolated candidate; no production authorization.

## Design contract

- All timed Reading radio/reflection and Listening single/multiple choice, sequence, matching and cloze changes are accepted only in the running, non-expired attempt.
- The attempt engine rechecks the deadline immediately before committing a validated snapshot. Session save returns an acceptance boolean; storage-unavailable mode retains the existing accepted in-memory snapshot and persistence warning.
- Submission never resamples form input. Automatic, manual (including a confirmation crossing the deadline) and restored results use the accepted engine snapshot. Unaccepted controls are restored, including previously unanswered controls. Reading's result reflection is frozen at submission. Annotations, original capacity warnings, grading formulas, content, feedback bank, gestures, lock and export renderer remain unchanged.
- Both student entrypoints use updated cache-version URLs; no additional network round trips are introduced by answer handling.
- Existing R30 contract and browser workflow runs additional exact-deadline tests in Chromium and WebKit. New tests exercise every response type, locked attempt, confirmation crossing deadline, accepted snapshots, independently calculated score, complete export model, actual CSV (ignoring export-time metadata only), and reload. Real PDF rendering remains covered by the existing branded PDF suites; physical devices require separate acceptance.
- Historical F1/F6 byte pins for expressly superseded files are verified against the certified RA-01 commit. Live unaffected paths retain their existing equality checks. Changed runtime requires new R30 behavioral certification.

## Draft teacher changelog (publish only after approval)

CZ: Časované testy ve čtení a poslechu nyní respektují časový limit i při zpoždění časovače nebo potvrzovacího dialogu. Výsledky a exporty vycházejí ze stejného posledního přijatého stavu odpovědí a zůstávají konzistentní po obnovení stránky.

## Release gate

Candidate only. CI, review and owner approval required; no production workflow dispatch or change to main. Physical-device acceptance and other RA-01 findings remain open.
