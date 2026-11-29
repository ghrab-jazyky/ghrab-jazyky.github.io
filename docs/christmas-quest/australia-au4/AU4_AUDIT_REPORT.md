# CQ Australia AU4 — standalone didactic and technical audit

**Decision:** GO for AU5 integration engineering only. Not a production release or student-pilot approval. This is a separate review pass by ChatGPT, not a third-party/native-speaker or externally calibrated CEFR assessment.

## Identity and scope
- AU2 approved mechanics checkpoint `7075350ca6828ee90a74bbed7ce2f5649da6d473`.
- AU3 preserved on GitHub in `0c758c5435aa758a6589e8972d9ea8bceff283e1`; SHA-256 `1d61c078ac9ae6c962e8d04b6f0c722776a4ef3745e7e7f0dcee95f9d1c7b486`.
- AU4 exact HTML SHA-256 `22381228bb7dd5f37dd4af627c21a7d06d0a6b235ea91a6704cc540a554a7720`; Git blob `126657bbf59597b3c1eeaae3988b19f436a5d920`.
- 288 items reviewed across 24 variants (EN/ES/DE/FR, A1–C2); 25 revised (EN 8, ES 6, DE 5, FR 6), 263 unchanged. Complete before/after and rationale in AU4_PATCH.json. Answer positions, bank size and three-round allocation unchanged.
- Ages 15–19. Aim: vocabulary, constructions, contextual/pragmatic meaning through optional quiz rewards. Estimated 5–10 minutes, not measured with learners. Weaker learners: easier level, feedback explanations. Stronger learners: C1/C2 items and justification in PAIR. Arcade alone is playable by design, so game score is not a measure of proficiency.

## Findings and disposition
| ID | Severity | Finding | Resolution |
| --- | --- | --- | --- |
| AU4-D01 | High | EN/C1 R2Q1 inserted `contingent on` before extra `to` | Rephrased with conditional context and valid answer |
| AU4-D02 | Medium | A few ambiguous gap distractors / contextual imprecision | Clarified destinations, concession, bathing restrictions, word choice; recorded individually in patch |
| AU4-D03 | Medium | Some advanced items used implausible alternatives | Reworked selected C1/C2 options and explanations in all four languages; CEFR remains indicative, not calibrated |
| AU4-T01 | Medium | Holding a charged Sunburst for two shots advanced the question and lost the previous explanation while answer choices remained disabled | Delay `syncQuiz` advancement until charge has been spent; actual pointer-shot retest passed |
| AU4-L01 | Limitation | Shared arcade UI remains English; quiz panel localized | Retain approved AU3 scope; resolve localization/embedding contract at AU5 |
| AU4-L02 | Limitation | No physical iPad, Safari/WebKit or learner pilot; deterministic boards and questions | Owner review only; no student pilot or formal CEFR/grade claim |

## Cultural reference checks
- Tourism Australia: https://www.australia.com/en/facts-and-planning/when-to-go/australias-seasons/summer.html and https://www.australia.com/en/facts-and-planning/about-australia/everyday-aussie-things-to-try.html (summer, beach celebrations; avoid universal claims).
- Australian English: https://australiandictionary.org/barbie and https://australiandictionary.org/bring-a-plate ; https://www.sbs.com.au/language/english/en/article/from-barbies-to-banh-mi-aussie-food-slang-explained-ep-3/r8ji89oog .

## Verification
- 973/973 AU4 audit checks, including 576 per-item correct/incorrect actual DOM handler paths with controlled quiz fixtures. This is exhaustive feedback/reward checking, not 576 naturally played games. Duplicate reward and wrong-answer penalties checked. Reproduced old charge-hold defect and verified two genuine normal pointer shots plus a genuine Sunburst shot.
- 44/44 arcade regression: ordinary colored shots complete all rounds in 6/8/10 shots; no quiz bonuses required. Touch, keyboard, reflected shots, fullscreen, tide and PAIR confirmed. 28/28 URL parser unit tests in Node.
- Combined 1045/1045, no browser exceptions or observed network requests. Earlier audit harness attempted reuse of a page after controlled state mutation, timed out; fixed by using a fresh page. The tested HTML remained identical; final completed run 973/973.
- Exact source diff: only embedded question data, build labels/comments and a `!charged` quiz scheduling guard. No unapproved gameplay, storage, network or scoring changes. Tests use in-memory Chromium HTML; file and real HTTP browser navigation were not certified.

## AU5 handoff / boundaries
- Current main observed `4d8cc333e02c65bcd83d6a5304d6d389eeccf608`: Asteroids Smart Feedback changes include changelog and related regression tests. Integrate against current main, not the older AU2 ancestor; preserve all unrelated work and append-only changelog. Do not copy standalone owner review HTML into the production allowlist.
- Preserve the existing Christmas Quest developer UI lock and disabled student sharing/QR; use current catalog lang/level routing, CSP hashes, progress checkpoint/migration and SOLO/PAIR contract. Keep AU2 balance and 25 reviewed item fixes; map the AU4 charge guard into the integrated engine. Review progression and passport artifact, restore/retry round semantics, persistence across refresh, and physical-device limitations. No external requests or backend. No deploy or student pilot before audit, release gates, exact owner approval, and separate publication.
- Reproduce: `python AU4_audit_qa.py`, `python AU4_arcade_regression.py` (Playwright/Chromium), `node AU4_url_qa.cjs`; build via `python audit_build.py` from sibling AU3 source. Standalone bank and patch manifest included. For tests use the supplied AU4 exact HTML and sibling AU3 exact HTML. Full evidence in ZIP.
