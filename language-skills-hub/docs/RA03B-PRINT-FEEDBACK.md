# RA-03B — companion print text and target-language feedback

Stacked base: `cee927a7db1141799624016fbca55bc02e935a99` (RA-03A candidate).
RA-02 and RA-03A certificates must be closed before any integration/production approval.

## F02 — print companion

Product decision: all four student-facing projections accompany the interactive tasks. In B1–C2 the missing sentence is absent from the printed reading body in every projection; text-only files must not reveal it anywhere. Worksheets retain their unchanged answer options, with no marked key. A1/A2 remain complete. The practice text-only preview shows a localized note referring to the corresponding practice activity; the existing test note is unchanged. The two preview scripts have exact cache-version pins. No change to layout CSS, school logo, exercises, original texts or scoring.

Direct 96-model comparison: exactly 16 practice-text projections change, 80 are identical. There are 64 gap-bearing projections across the four modes/formats. The new isolated workflow uses the existing pinned generator (Playwright 1.56.1, Chromium container, hyphen 1.14.1), rebuilds all 96, compares every PDF's canonical bytes with the historical corpus, retains the original 80 unaffected PDFs byte-for-byte, and requires exactly 16 corrected PDFs plus the manifest in its fast-forward-only development-branch commit. Full qpdf/Poppler integrity, text, logo loading, A4 and browser hardening checks run before saving. Old PDF hashes are historical; the new manifest must match actual current raw source bytes. No production publishing.

## F09 — target-language tips

Only three distractor tips change (ES/B2 gist-1 option 0; DE/B2 gist-1 option 0; FR/B2 gist-1 option 3). Compare actual modality/quantifier phrases from paragraph 1 with the exaggerated distractor wording. Czech feedback language remains; source clues are verbatim in the studied language. All 24 variants, 360 questions, correct keys and evidence stay unchanged. Exact reversible bank edit ledger preserves historical proofs and verifies the live content hash. No new runtime requests or assets.

Targeted contract checks and 12 real browser cases (3 languages × 2 modes × 2 engines) verify the new tips and no post-READY traffic. Screenshots of all changed PDF pages and feedback cases will be archived by the workflow. Independent visual review, integrated final CI and owner approval remain mandatory.

Draft teacher changelog: Textové PDF k procvičování nyní zachovává vynechanou větu jako v interaktivním cvičení. Nápovědy u hlavní myšlenky v B2 pracují s autentickými výrazy ve studovaném jazyce.
