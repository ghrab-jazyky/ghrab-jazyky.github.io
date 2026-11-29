# CQ-E4.ET1 — The Lost Calendar / The Archive of Lanterns

**Owner review checkpoint. NO INTEGRATION / NO DEPLOY.**
Baseline: v0.10.0 main 1f0d03c0e7bb71e1885c4e8a4d5c0100a6021c04. Source: CHRISTMAS_QUEST_PREMIUM_ARCADE_GAME_BIBLE_v1.0 (27 November 2026), sections 2, 6, 7, 8.

The original fixed 13x9 civilian fictional archive has three mist-sealed fragments, eastern exit, one wandering shade, visible non-destructive light pulse countdown and area, recoverable collision penalty, score, pause, briefing, restart confirmation and fullscreen request. SOLO/PAIR EN/B1 sample, private briefing with guarded handoff, no public HUD order cue, safe reopening. Keyboard, touch D-pad, adjacent cell tap, real-time and step mode. Required Genna/7 January cultural reveal and a prototype page reward. Original procedural Canvas/CSS only; no external assets, API or audio. Later areas, bonuses, language variants and role switching are deferred until the owner approves ET1. No final campaign artifact or actual atlas integration.

Exact tested HTML: SHA256 8b36e8e4ffcceaff002655762ae096c2ebfd47c41898ab22c7d9a26ac805e918; Git blob 6cadbe2979c0fd76489756eaab66716fd3482a44; 35,407 bytes.

## Executed local evidence
- Chromium Playwright in-memory HTML: 45/45 step-mode / UI checks, complete actual-keyboard mission, private PAIR handoff and reopen, preserved pause countdown, restart cancellation, emulated real touch, 1280x720, 1366x768, 320x568, 390x844, 768x1024, 844x390. Essential movement controls at least 44x44 CSS px; no horizontal overflow. Primary desktop controls visible; secondary panels at 320x568 may require vertical scroll.
- Chromium real-time: 18/18 checks, complete actual-keyboard mission, timed discharges, real-time pause freeze, first reward. Both runs observed 0 external requests, uncaught JavaScript errors or CSP violations. Static CSP hashes checked. Initial touch-size issue and HUD order cue corrected before final checks. Exact byte identity confirmed before Git commit.
- Local HTTP and file navigation were blocked by managed browser policy. Therefore no real-origin certification claimed. WebKit, physical iOS/Android, fullscreen behavior, human pilot, screen reader, full 48 variants, persistence, randomized maps, full campaign integration and final production certification remain NOT TESTED. Test scripts, JSON and screenshots provided in local ET1 review ZIP; no claims of executing CI yet.

Next: owner assessment of fun, design, ergonomics and difficulty before ET2. Cultural source review and localisation pending. Preserve developer lock and no student sharing at eventual integration. No production modification.
