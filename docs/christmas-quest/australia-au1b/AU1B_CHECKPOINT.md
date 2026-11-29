# CQ Australia AU1B - hybrid arcade checkpoint

Status: standalone owner-playtest prototype; no integration or deployment. Parent AU1: f17a94f1b9cfaddc5db9771ad4fe6a7d2e92441b. Production base: 74f9ce793a2146a13d079ee77f2c2a89b7e20b8c.

## Approved design revision
- Preserve the original beach environment, three rounds and SOLO/PAIR roles. Replace neutral CLUE ammunition with real coloured ammunition, visible current and next colours and a single swap per resolved shot. Use symbols plus colour labels. Three or more adjacent lights of one colour pop; disconnected lights fall; successful clears reset tide pressure. Four, five and six colours across rounds.
- Optional English B1 reference quiz, four questions per round. Correct answer earns 50 points and one Sunburst charge. A charged Sunburst may be armed/cancelled, then clears the connected group struck and unsupported lights. Regular ammunition queue is preserved when a Sunburst is fired. Wrong answer adds one tide-pressure point and reveals the explanation. Answers lock until two shots resolve, and no new reward can be claimed while charged. The regular arcade route remains playable without quiz answers.
- B1 reference content for secondary pupils aged 15-19; lexical/cultural comprehension, collocations and meaningful cooperative explanation. Estimated 5-10 minutes of independent practice, not measured in student trials. Later lower-level scaffolding and higher-level contextual questions; full multilingual and CEFR banks are deferred to AU3. Spoken explanations in PAIR are not machine-scored.
- No external requests, no production storage, no LSH integration or student release.

## Evidence and limits
AU1B_QA_RESULTS.json records 38/38 Chromium checks. AU1B_qa.py uses read-only board and collision geometry to choose actual pointer or touch shots, not direct state mutation. All three rounds completed with ordinary coloured ammunition, no quiz bonus. Correct/incorrect quiz answers, once-only reward, special shot and queue preservation, two-shot cooldown, swap, tide, pause/reset, roles, keyboard, touch viewport, bank shot and fullscreen checked. Screenshots retained in the local handoff package. This is a targeted prototype smoke suite, not a full release certification. No physical iPad/Safari, long randomised playtest, student trial, multilingual audit, LSH persistence/migration/lock or integration checks yet. The initial board and queue are deterministic; natural human difficulty has not been measured. AU2 must address balancing and remaining edge cases after owner playtest.

Prototype SHA-256: 810cde172e63c7472d3ebb33b7da9f204b77a296c6fc04626511990e0cfaa19f
