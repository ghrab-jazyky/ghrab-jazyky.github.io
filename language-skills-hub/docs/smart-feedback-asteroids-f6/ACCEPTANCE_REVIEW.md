# F6 internal acceptance review — 2026-11-29

Reviewed exact candidate `36746050121a8c3d356e69469c84491b65f8e74e`, production baseline `32857aa4b7a232788ad611d3c6064c60a6fde90b`.
Evidence: [F6 workflow 46244420852](https://github.com/ghrab-jazyky/ghrab-jazyky.github.io/actions/runs/46244420852), [artifact 15302942891](https://github.com/ghrab-jazyky/ghrab-jazyky.github.io/actions/runs/46244420852/artifacts/15302942891). All 35 PR workflows passed; 7 static contracts and 4 browser suites passed. Downloaded evidence ZIP independently inspected: 24 unique variant records for Chromium and 24 for WebKit, all PASS, zero post-READY HTTP traffic/page errors/workers/WebSocket entries. Four EN/B2 screenshots (1280×900 dark desktop and 390×844 light mobile in both engines) visually inspected.

## Didactic acceptance (internal, not external sign-off)
- D1 PASS: practice feedback appears after the learner requests checking, not before. Original immediate solution/score and first-attempt metric remain; the learner can revise and recheck. This is post-correction practice, not a second blind test or hint-before-reveal redesign.
- D2 PASS: exact certified correct rationale, selected distractor explanation/strategy and blank strategy reused; no generic AI-generated feedback at runtime. Correct answers can be explored voluntarily. Original-language quotations remain subordinate to the Czech explanation.
- D3 PASS: original evidence navigation, CEFR-sensitive precheck location policy, annotations, dictionary, vocabulary and open ungraded reflection unchanged. New quotes are withheld if not present in the currently visible paragraph. Do not equate this practice behavior with secure exam isolation.
- D4 PASS: no official practice grades or export alterations. TEST remains byte-identical; its opt-in follows successful submission and existing time/lock behavior.
- D5 PASS WITH COPY CORRECTION: former “Ještě jeden pokus” could imply a limit; former “Zkusit znovu” only returned focus. Use “Můžeš odpověď opravit” and “Vrátit se k odpovědím”, explicitly preserving existing unlimited practice workflow. Simplify explanation heading.

## Visual review
- Smart Feedback panels themselves render with readable dark/light colors, wrapped Czech text, compact heading, clear strategy, native disclosure and original-language quote blocks in all four inspected screenshots. The original mobile WebKit answer choice labels appeared tightly fitted with the second line touching/exceeding the lower border. Scoped mobile grid layout and 44px retry target added; new browser checks measure text range containment at 390px for every variant and at 320px for EN/B2 and DE/C2, and collect full feedback-panel screenshots for correct/wrong/unanswered EN/B2 in both themes/engines.
- Initial visual evidence applies to the predecessor only. Corrected candidate visual approval remains PENDING until the new exact-head artifact is reviewed.

## Release preparation
- Candidate-only teacher note sequence 11 / revision 7, planned date 2026-11-29, preserving all ten previous entries by exact canonical Git blob projection. Update regression contracts without weakening the earlier history assertions.
- Exact postpublication verification workflow will compare the deployed practice bridge and changelog bytes to the successful approved main publication, rather than accepting the old site. Existing explicit owner approval publisher unchanged.
- No physical iPad/Android/Windows, real assistive technology or external independent audit claimed. No merge or deploy before final CI and release decision, including explicit treatment of remaining manual evidence. Actual publication date may differ; update note and retest if necessary.

## Narrow-screen corrective revision

Predecessor `13b5e520398f65f5c2e94708bb52851dbe32b638`: [run 46252140748](https://github.com/ghrab-jazyky/ghrab-jazyky.github.io/actions/runs/46252140748) passed static contracts and three of four browser suites. The WebKit matrix failed the strict 320px EN/B2 dark answer text containment check: five options had glyph bounding boxes extending 5–7 CSS px below the label border. Chromium matrix, variant switching, invalid-bank fallback, TEST isolation, changelog and PWA checks passed. The observed condition is a rendered-text/layout mismatch; automatic text inflation or grid sizing is a suspected contributor, not a separately established browser-engine diagnosis.

Corrective change: replace mobile grid sizing with natural block flow and a separately positioned native radio input; ensure the answer span determines the label height, use an explicit 1rem font with 1.5 line-height and consistent text-size adjustment scoped to the mobile practice choices. No clipping, fixed maximum height, hidden text or disabled pinch zoom. Existing labels, answer indices, event handlers, scoring, annotation bridge prefix, bank and TEST runtime remain unchanged.

Verification: preserve the original 2 CSS px containment tolerance and feedback overflow limit. Add computed CSS diagnostics on failure, expand 320px checks to every variant and every checked skill, recheck after returning to 390px, test direct 320px startup, and retain new narrow screenshots. Evidence remains pending until this corrective head completes CI. No release sign-off is implied by implementing the fix.
