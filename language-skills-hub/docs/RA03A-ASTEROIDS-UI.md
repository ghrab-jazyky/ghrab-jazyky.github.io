# RA-03A — Asteroids practice presentation and preferences

Stacked candidate base: `b2cb4c65d6e6f4de20df3f241b3136fc424ec281` (RA-02 candidate 2). Separate branch; do not merge or deploy before RA-02 certification and owner approval.

## Implemented

- RA01-F11: restore valid language preference along with existing level/theme. Explicit valid URL parameters take precedence, including teacher-locked practice and offline-wrapper query. Invalid inherited object names and duplicate query values do not override the stored variant. Correct the latent true/false/not-stated fallback to the existing localized `notstated` string.
- RA01-F12: replace the unconditional 100% offline label and privacy assertion in all four languages. The loaded practice card and dictionary work offline; opening or reloading may require internet. No added runtime resource, API, storage key, or service worker.
- Only twelve exact reversible HTML literals are changed. All printable DATA, answer keys, feedback bank, grading, annotations, gestures and application test runtime remain identical to the RA-02 base. The live manifest content hash is updated; the old release proofs remain exactly reconstructible through the pinned reversible UI-edit ledger.
- The previous PDF source manifest remains historical evidence. The verifier may recover the exact historical card bytes only through the fully hash-pinned reversible edit ledger. It still checks the current raw source digest for newly rebuilt assets and requires full-byte PDF parity apart from existing metadata timestamps. No PDF bytes, layout, or printable content have changed in this stage. Full PDF gate remains required before release.

## QA

Four new static tests and four real Chromium/WebKit cases: all languages and reload, explicit teacher preset, invalid or duplicate query inputs, malformed prefs, exact byte reversal, unchanged content/bank, truthful offline labels and actual no-network variant switching after load. The isolated branch triggers only its targeted RA03A workflow; a later integrated candidate must pass the normal release gates.

## Remaining RA-03

F02: text-only practice handout currently intentionally contains the full gap sentence. To make it a companion to interactive practice, redact the gap in all four projections and regenerate the affected 16 B1-C2 practice-text assets with the pinned PDF toolchain. Verify all 96 assets, school logo, layout, text order and provenance. Do not silently relabel old PDFs as rebuilt.

F09: revise the three non-English B2 gist-1 tips using actual target-language textual clues; keep Czech explanation language. Validate the complete bank and fingerprints.

No production changelog publication yet. Draft: Procvičování si pamatuje zvolený jazyk; karta přesněji vysvětluje, kdy lze pracovat bez připojení. Opraveno zobrazení vysvětlení u odpovědi „v textu neuvedeno“.
