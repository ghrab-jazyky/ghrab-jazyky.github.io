# AU6 v0.10.0 release candidate

2026-11-29: owner requested proceeding with release preparation and production-branch gate. Planned changelog date selected as 2026-11-29 (current date, not evidence that deployment has occurred); public note stays developer-preview only, sharing disabled. Date and exact main SHA must be reconfirmed before actual Pages publication if release slips to another day.

## Evidence accepted for promotion to final PR
- AU4 1045/1045 and AU5 39/39: prior standalone/integration evidence, not substitute for final CI.
- Static 462/462 and targeted 10/10: run 46303141312. QR/catalog 4/4: run 46302956408. Existing lock/catalog browser job PASS in 46302668755.
- Chromium actual HTTP full PASS: run 46303817365, job 141474529985. WebKit actual TLS full PASS: run 46304550216, job 141476796798. 3 rounds in each engine, 6/8/10 actual shots, 3645 score; six historic rewards restored; AU artifact once; replay, checkpoint reload, touch and responsive smoke checks. No external requests, uncaught application JS errors, CSP violations or worker registrations in the strict gameplay sessions.
- Script-free control confirms Playwright service-worker blocking injection and WebKit screenshot instrumentation are responsible for the original diagnostic errors. Screenshot control is separate, no filtering of gameplay errors or CSP weakening. CSS hash/CSSOM checks passed in WebKit. Physical iPad and live Pages not certified.
- Runtime blob 80d7cefa121a6aff67cf12f29195f3d7e8f7e08f, SHA-256 2a4387c10e0154f33198d5b9f6055eb38353676c9b0dd5b3f18ff4e7126f3848; manifest blob 629e05b57f53c30f3d2fa765b407c3ddfff2cd72. Developer lock, hub and catalog blobs unchanged from main. All 12 previous public notes byte-preserved on historical projection. Release sequence 13 / revision 9.

## Decision
GO for exact-head PR certification. NO-GO for merge until final CI is verified; NO-GO for Pages until the explicit approved-main-SHA publication gate is satisfied. No deployment from this candidate branch.
