# ET3 — Ethiopia ET2.1 technical certification (NO DEPLOY)

## Exact source
- Owner-approved ET2.1 HTML SHA-256: `7b09434eae596dd826f1e429b790c7b8972786e63fb48c7f06e0ce8ffa94afd2`.
- Runtime blob: `d37fc213066b405e895dfd3ee5962393d4cd6d79`.
- Source checkpoint: `d0479a08b9a3a58400e164a45ac8154c9128c445`.
- Only the mist rendering and script CSP hash changed from ET2.0; strict CSP remains in force. Both inline hashes independently verified against the exact ET2.1 local file.
- Prior ET2.0 SHA-256: `db2a85221f2da47e35e80f455ed3ad724e380f5c47c41df42a1c2e8707a23105`.

## Prior evidence (ET2.0 only, not ET2.1 certification)
Run [46366597721](https://github.com/ghrab-jazyky/ghrab-jazyky.github.io/actions/runs/46366597721):
Chromium 67/67; WebKit 65 passed before final CSP assertion failed.
WebKit artifact 15352263710 contains all three round completions (3, 4, 5 fragments, 65/128/152 keyboard inputs; final score 4225), finale and mobile screenshots. Zero uncaught errors, zero extra network requests; fourteen blocked inline-style events, accompanied by console diagnostics, consistent with the fourteen screenshots taken via Playwright. This is a test-harness hypothesis, not proof of a clean runtime.

## Targeted correction and verification
- Keep exact runtime unchanged and pin the approved source SHA in the test.
- Skip screenshots in the strict WebKit run, retain Chromium visual evidence. Do not ignore CSP events or loosen policy.
- Add opaque, varied-pixel canvas rendering checks for every area in both engines.
- Execute exact-head browser certification on an isolated draft PR against the ET2 redesign branch. No merge or deploy authorized.
- Require completion of all three areas, replay, pause, power-ups, mobile touch sizing, no overflow, zero uncaught JS errors, CSP violations and extra network requests in both engines. Collect results and verify exact runtime SHA.
- If WebKit still reports CSP violations, diagnose them; do not waive.

## Deferred
Real physical devices, human pilot, localisation (EN/ES/DE/FR, A1–C2), cultural/didactic audit, atlas integration and campaign completion artifact, production release and developer lock integration remain distinct gates. No claim of completion until evidence exists.
