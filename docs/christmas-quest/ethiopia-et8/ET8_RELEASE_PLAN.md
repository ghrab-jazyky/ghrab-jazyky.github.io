# ET8 — release candidate (NO DEPLOY)

- Exact ET6/ET7 runtime SHA-256: 4e33b4db6b4cc5923bae7ad772ffaca487b3ef465fa8fc0abb9fe2ec725f5142
- Exact Git blob: 55824cfbb6c39f189961b456a6500bb94c0a44ab
- Exact manifest blob: d611bbb7b720941b9a9adef20299b0f33a424152
- ET6 CI 46498697748: 3/3 success. ET7 CI 46500022556: 4/4 success, including actual grand finale and developer lock.
- Proposed changelog publication date: 2026-12-01; owner confirmation required before actual publication. All 13 prior announcements preserved. Release notes remain on the isolated candidate branch until approval.
- ET8 materializes the deterministic candidate, runs existing static regression tests and the publication allowlist, and commits only known release files on the ET8 branch. The workflow never writes main, dispatches Pages, or enables sharing.
- AU6's historical proof remains on its exact old runtime. On the exact ET6-certified runtime, the AU6 job checks unchanged payload identity instead of replaying the unchanged AU mission. Existing developer lock gate remains in place.
- A final exact-head PR gate and owner-approved main SHA publication are still required.

## ET8-B01 resolution
The first run (46500739963) passed static regressions and publication checks, but the restricted Actions token was correctly denied permission to change a workflow. The exact already-tested AU6 compatibility change is now committed separately through the authorized repository connector. The materialization job verifies its Git blob and is forbidden to stage workflow changes. No permission grants, policy bypasses, changes to the certified runtime, or main writes are required.
