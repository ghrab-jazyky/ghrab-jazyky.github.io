# F6 – Asteroids practice integration (NO DEPLOY)

Baseline main: 32857aa4b7a232788ad611d3c6064c60a6fde90b. Owner authorized F6 implementation, not publication.

## Didactic contract
- PRACTICE: existing skill check and check-all remain the trigger. Correct, wrong and unanswered questions receive state-specific Czech feedback; wrong choices get the exact distractor explanation and strategy, blanks get the existing unanswered strategy. Correct explanations and original-language quotations are available in a native disclosure. Retry focuses the answer controls; the learner decides whether to change the selection and recheck. The pre-existing first-attempt metric, scoring, evidence button, skill navigation, annotations, dictionary and vocabulary are preserved. No answer or hint is added before a skill has been checked.
- TEST: no runtime or content changes; details remain opt-in after successful submission, including timed tests. No practice UI or listeners on TEST.
- Existing PRACTICE correctness/solution display is preserved (not a hint-before-correction redesign). New quotations cannot expose a sentence still hidden by the structure exercise. Open reflection is not auto-graded.

## Technical contract
The existing practice bridge retains its exact original annotation bytes; an additive generated, Asteroids-only presentation bundle contains the exact existing reading-core validator in a private module scope and the F6 runtime. The published card, JSON bank, test runtime, manifest and 96 PDFs are byte-identical to baseline. No additional script request or API call; bank is the existing inert JSON in the loaded page. SHA-256 and full canonical validation use the already certified validator. Invalid bank or unavailable Web Crypto falls back to original practice. Rendering uses textContent; no new persistent data, scoring writes, guard bypass or teacher export changes. The observer is idempotent and removes stale feedback when the original verdict is hidden. Native details, keyboard retry focus and existing theme tokens; print hides additive UI.

## Evidence and gate
F6 workflow is read-only. Exact bundle build parity, historical prefix, unchanged TEST and data checks; 1,689 response states; Chromium and WebKit all 24 variants with offline check, three response states, quotes, retry, first attempt, skill switch, clear, invalid-bank fallback and TEST isolation. Browser screenshots and per-variant JSON are retained as artifacts. Actual results PENDING until CI evidence retrieved. No physical-device or external independent audit claimed. No merge or Pages publication without successful checks and owner release decision. Teacher changelog will be prepared at release approval, not published by this development commit.

## Internal review addendum
See [ACCEPTANCE_REVIEW.md](ACCEPTANCE_REVIEW.md) for completed predecessor evidence, copy/layout corrections, and the final exact-head gates.
