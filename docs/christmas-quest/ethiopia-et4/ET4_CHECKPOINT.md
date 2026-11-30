# ET4 – Ethiopia multilingual candidate (NO DEPLOY)

Baseline: ET3 exact head `29749988ae25af675c18a2c0149bfda4a8b4ca87`, CI run 46376037410, 70/70 Chromium and 70/70 WebKit. ET4 source SHA-256 `a89789261d0e68c195999b450dcdda59c64c0c3a86ea323e8b26156773046432`; Git blob `849ad0d87c101eb44b6449c48b6a078933dd3bd5`.

## Scope
- EN, ES, DE, FR; A1–C2; SOLO and PAIR. 24 content records, 48 selectable configurations.
- 72 distinct ordered route briefings, 72 distinct cultural discovery texts, 24 distinct PAIR oral mediation prompts. A1/A2 mechanics text and compass scaffold. The map and fragment sequence are common across variants.
- 133 authored interface translation keys per ES/DE/FR plus dynamic formatting. Language/level selectable only at arrival, locked during a playthrough; replay returns to arrival. Private PAIR briefing and neutral handover retained.
- Cultural source review: https://www.ethiopianorthodox.org/english/calendar.html and https://www.ena.et/web/eng/w/en_41847 ; generally 7 January, no universal claim; twelve 30-day months plus a 5/6-day final month; fictional setting clearly identified.
- Original ET3 runtime kept untouched in its directory. Deterministic builder derives offline ET4 HTML, refreshes script/style CSP hashes and asserts pinned ET3 source. No network permissions, storage writes or external assets added.

## Executed static checks
- Candidate script, builder, test syntax parsed successfully.
- Rebuilt candidate byte-for-byte identical using pinned input and recorded hash values; CI independently recomputes hashes with Node crypto.
- 72/72 unique clues, 72/72 unique cultural texts, 24/24 unique mediation prompts.
- Level/map definitions, simulation/scoring/enemies and frame/input-control code checked byte-identical to ET3. Non-physics changes include translation of display strings, selection, briefing/reveal text and select focus trap.

## CI planned
Exact-head PR only, 8 jobs: Chromium/WebKit × EN/ES/DE/FR. Each job tests six levels × two modes at arrival/briefing, actual input, PAIR conceal/reopen, step timing; representative full three-area playthrough (EN/B1 SOLO, ES/A1 SOLO, DE/C2 PAIR, FR/B2 PAIR), culture text at all three rewards, finale, replay, mobile touch, strict CSP, no external/extra network and no page errors. Chromium captures screenshot evidence; strict WebKit avoids the screenshot injection issue. No redundant re-run of all full 48 configurations because maps and physics are invariant. Do not equate 48 variant smoke coverage with 48 complete three-area playthroughs.

## Release gate
Browser matrix not yet certified at checkpoint authoring. Targeted human linguistic/didactic review of A1–C2 calibration, idiomatic translation and map-language correspondence remains necessary; no CEFR empirical calibration/student pilot or physical-device certification claimed. ET5 shell integration, campaign artifact, config ownership, restoration and lock remain outstanding. No production modification, no merge or deployment authorized.
