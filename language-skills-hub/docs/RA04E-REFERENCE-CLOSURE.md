# RA-04E: reference audit continuation and visual findings

## Confirmed RA04D checkpoint
Exact CI 46364160565: four jobs succeeded, build commit 44531e1e98f957dd9ba11e4dee7d92acca14b968.
Eight C2 worksheets independently downloaded from artifact 15351985631. All 8 SHA-256 values match the committed manifest exactly. Re-rendered using PyMuPDF and inspected all 48 A4 pages (6 per worksheet). Poppler original renders were available for comparison. No text bounding boxes outside the page, no visible clipped questions or answer options. School logo retained; newly revised cohesion items visible on final pages. The Spanish test splits the cohesion group between pages 5 and 6 but not an individual question. No additional page relative to certified corpus; total remains 258 pages.

**Visual finding:** repeated-gradient reflection lines can appear faded, blank or as a grey band in PyMuPDF depending on file, and alternate pale strokes in the Poppler output. This is not a content-loss issue but is unacceptable for a reference worksheet. RA04E replaces the gradient with real borders and extends ES/FR C1 reflection from three to five lines, keeping the 20pt handwriting pitch. Print-only scope, all 48 worksheets; text-only PDFs are to remain byte-identical. Page-count non-increase and actual vector line geometry are mandatory gates. No visual acceptance of the new files until generated and independently reviewed.

## Disclosure copy
Integrate previously prepared commit 4063dd3311d8fb60cb82b7ed911c49d83d892a03 onto the certified PDF head; three paths verified against their common base. Targeted actual Chromium/WebKit retest of the 16 gap variants in wrong and blank states before and after explicit disclosure, retry, first-attempt preservation and zero runtime requests. No change to session, test runtime or data.

## F05: classroom assessment policy
The practice and test modes share the same public source question bank; the test hides answers during an attempt and proposes a grade locally, but is not a secure examination. If students have practised the exact same card and variant, treat the test as formative self-check; for summative grading use an independently authored unseen equivalent task under supervision. Do not claim that screen lock establishes exam integrity. Use a new teacher link for a new attempt; collect verified results separately. Anonymise classroom evidence. No claim of independent practice/test question sets.

## F06: C2 workload
Do not normalise times from word count alone. Use a short supervised pilot with comparable cohorts: record anonymous variant, completion time, unanswered count and item-level correctness, record whether the text was previously seen, distinguish reading comprehension from vocabulary lookup. Compare completion and performance within each language first; small samples are descriptive, not CEFR calibration. Use evidence to revisit teacher-selected limits. Until then keep existing times.

## Remaining
- The 23 C2 items marked UPGRADE_LATER (12 scanning, 11 critical reading) still require authoring and linguistic review. Do not label their current form invalid.
- Review new PDF render artifacts, cache/version integration, reconcile with current main and full exact-head certification; add teacher changelog at approved release.
- No production deployment. Historical timed content versioning is explicitly out of scope by owner decision; no local student data deletion.
