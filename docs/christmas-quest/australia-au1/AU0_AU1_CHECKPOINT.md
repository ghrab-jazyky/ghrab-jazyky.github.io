# Australia / Beach Lights Pop - AU0 + AU1 checkpoint

Status: standalone reference slice, awaiting owner playtest and approval. Not a release candidate.
Base: Christmas Quest v0.9.0, main 74f9ce793a2146a13d079ee77f2c2a89b7e20b8c. Production is unchanged.

## Design contract
- Destination 07, Australian summer Christmas setting. Reference EN/B1, ages 15-19, estimated 5-10 min; not timed with students.
- Objective: interpret definitions, collocations and contextual clues, then execute a meaningful target selection. Colors alone do not reveal the answer: the launcher is neutral and the board displays words plus symbols.
- Six reference lexical targets: SUN, BEACH, BBQ, SURF, LIGHTS, SHADE. Three rounds: 3, 4 and 5 group clears; 4, 5 and 6 starting rows; tide threshold 4, 4 and 3 non-clearing shots.
- Real reflected projectile geometry, staggered board, 3+ connected matching bubbles, detached-group removal, score/combo, 20-point wrong-hit penalty bounded by score at round start, tide escalation, round retry. Clue selection scans actual ray paths to avoid hidden/unreachable targets. Wrong shots retain the clue when reachable; otherwise a new clue is displayed. Visual randomness is separate from game randomness.
- SOLO and PAIR (A shoots/B explains, then switch each resolved shot). Spoken explanations are peer activity, not automatically scored. Mouse, pointer/touch and keyboard; fullscreen, pause, restart; reduced-motion mode. Original procedural artwork, no external assets, no network requests or production storage writes.
- Differentiation for later AU3: direct definitions and optional visual support for lower levels; contextual/cultural clues and follow-up explanation for higher levels. EN/ES/DE/FR A1-C2 not yet authored or audited.

## Evidence and limits
- AU1_QA_RESULTS.json: browser-based automated smoke checks, including all three rounds via real pointer input and a final win; no direct game-state mutation. The initial prototype had an unreachable clue issue, fixed by exact ray-based selection and retested. Browser file:// navigation was blocked by the test environment, so exact standalone source was loaded using Playwright set_content.
- AU1_qa.py: reproducible smoke check (requires Python Playwright, Chromium at /usr/bin/chromium; generates separate QA_RESULTS.json and QA_EXTRA.json and screenshots). No workflow or production integration added.
- No physical iPad/Safari, long stochastic playtest, complete PAIR route, real student trial, content audit, persistence/rollback or LSH lock verification for this standalone slice yet. AU2/AU3/AU4 must close relevant gates before integration. Keep the existing LSH developer lock and no student sharing when integrating.

## Next gate
Owner reviews gameplay/visual direction. AU2 strengthens physics/pressure/lifecycle and edge-case test coverage; AU3 authors differentiated multilingual banks; AU4 certifies the standalone candidate. No production merge or deployment from this checkpoint.

Prototype SHA-256: 4517a5e29f3511dbbb646bb43787771162f3af51951d42d1eb2a010b0eb3f4fb
Git blob SHA-1: 89d597cd327244e9b02fb03d7e413ccda4995fff
