# Christmas Quest — LUMI launch invitation / dormant candidate

## Owner intent
Advertise the publicly released Christmas Quest in LSH for exactly 14 × 24 hours after the shared release instant. The game remains developer-locked until its separate public release is authorized. This change does not unlock or publish the game, change the PWA choice, or alter the existing changelog.

## Entry order
Existing welcome and unseen release notes → optional seasonal invitation → existing chooser, with its independent PWA banner. A direct lab URL bypasses this entire launch invitation. No overlapping modal, extra welcome timer, audio, analytics, backend or external request. The original LUMI artwork is extracted unchanged from the current certified game; only the active dialog requests the local portrait. The campaign preference uses a dedicated localStorage key. Storage denial suppresses the invitation; later/close/Escape delay for 24 hours, play and never suppress the same campaign. Preferences are per browser profile, not per teacher account. The client clock is used for the time window.

## Activation checklist (NOT authorized by this candidate)
1. Finish and certify removal of the Christmas Quest guest/developer lock in both the game and catalog, including public sharing. Verify direct guest access on actual production-like HTTPS, with no developer flag.
2. In the actual public-release commit, set CQ_LAUNCH_AT in assets/whats-new-app.js to the canonical UTC ISO 8601 release instant (e.g. YYYY-MM-DDTHH:mm:ss.sssZ). Do not use the candidate creation time; choose a coordinated publication instant.
3. In the existing hub.js initial-entry call, pass the explicit capability derived from the actual public availability check: LSHWhatsNew.offerInitial(goToChooser,{christmasQuestPublic: !isChristmasPreview({id:'cl-christmas-quest'})}). Adapt to the final unlock architecture if that predicate is removed. Never pass true while locked. The absent capability and null date both independently suppress the campaign.
4. Preserve all exact historical publication/certification proofs (hub.js and game are historically pinned). Certify the narrow approved successors rather than loosening old assertions. Update cache versioning if required by the release.
5. Update the dormant-candidate regression to assert the certified public configuration and keep simulated locked/expired/active test cases. The release PR must verify the live guest game CTA (candidate tests intentionally use a navigation-target fixture rather than bypassing the actual game lock). Run existing all-lab, PWA, teacher changelog, developer-lock/public-access successor, Chromium/WebKit and Pages publication gates. Inspect the screenshots.
6. Merge and use the explicit owner-approved Pages deployment workflow only after the actual public release is approved. Verify start/expiry and both modal sequences live. If the game is relocked, remove the public capability or revert the launch config.

The campaign ends automatically at launch + 14 days; no daily cron or manual cleanup is required. If the exact UTC instant must correspond to the completed Pages deployment, coordinate the timestamp and approval at release time; do not activate against an unknown future deployment.

## Candidate QA
Chromium and WebKit cover dormant/locked/invalid/future/expired state, real changelog sequencing, PWA coexistence, small and landscape viewports, keyboard dismissal, local preferences, expiry and direct navigation. Active mode is simulated only through Playwright routing; production bytes retain the null launch timestamp and absent public capability. No global access flag or preview URL is exposed.
