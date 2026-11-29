# Christmas Quest JP5b — checkpoint 2026-11-28

**Status: integrated v0.9.0 source persisted; catalog gate PASS; targeted Chromium controlled harness PASS; merged-current-main candidate undergoing integration gates; NO-GO for production.**

## Authoritative recovery
- Branch: cq/japan-v0.9.0-jp5b. Original baseline d8d032ee1fc51a009df3d20d8fb64135f9b23be3.
- Candidate source commit: adfeae9179158ef7a1d541d18309c2ccd2b72aff. This is the exact code under test; later documentation-only commits do not replace it.
- Exact user-uploaded recovery archive: docs/christmas-quest/jp5b-recovery/INTEGRATION_HANDOFF.zip.b64, stored at commit 40b37aebd2f312abfd9cb72409637531c6dfcda2; Git blob 8241b493500742f5909a827b0a43537a7cbef229. Decode with base64 -d; original ZIP SHA-256 80e13ea8f58c3a3dc61745fd488cbf9444247e8767c5eb2da731a446f4d8b7b8.
- Approved source JP5a SHA-256 1155be298079e37d8d64b4cc20a401cd0b50c1e7878c36fff77f8ccb33f9053a. Integrated child SHA-256 0ce40f4d57a71730f45d391f95b478d0126cca3ac1e6e43625146875d4dd096b.
- Full candidate SHA-256 7f29f1048e3c6a53c8bc621ff98559cf32bb52948c5d13643afc69606c269d96; gated runtime CSP hash tswruc8n3IZ5HGCdHFVpAYaFWGRJbgeuCUwhJjgXErw=. Two independent build routes produced matching candidate hashes. GitHub Actions Python builder and runtime JS syntax passed; exact source and synchronized version/catalog-test/documentation pins persisted.
- GitHub Actions run 46156226979: https://github.com/ghrab-jazyky/ghrab-jazyky.github.io/actions/runs/46156226979. Recovery build, persistence, existing catalog release test and Chromium preparation PASS. Initial harness failed at Playwright wait_for_function because it uses eval forbidden by the unchanged hash CSP; the game initialized and transport started, but round checkpoint certification is not complete. Evidence upload passed. Targeted harness-only fix commit 21bdf2f13c2a40f18a4da89763bfdb0f08fc0e02 changes polling to direct page.evaluate and preserves CSP; exact same candidate pinned. Retest run 46156353345: https://github.com/ghrab-jazyky/ghrab-jazyky.github.io/actions/runs/46156353345 (completed successfully; see update below). Do not rebuild candidate.
- Local checkout and local HTTP are blocked (DNS, ERR_BLOCKED_BY_ADMINISTRATOR). Large connector write failed. Use existing GitHub Actions for builds; avoid repeated failed routes.

## Historical evidence (from exact uploaded archive, not newly executed)
- JP5a: 48/48 variants, 1056/1056 controlled fixture checks, 0 JS errors and 0 external requests; not natural uninterrupted gameplay/physical device certification.
- JP5b reducer: 2595 assertions, 48 variants; archived static source/CSP checks PASS. Source and child hashes matched. No need to rerun unchanged hash-matched tests absent a specific reason.
- Other previous-thread reports without exact candidate provenance are not treated as certified.

## Next action
1. Inspect actual workflow run and evidence. Resolve any Chromium harness failure with targeted changes, then persist code and test evidence tied to exact hashes.
2. Reconcile with current main before complete LSH gate. At observation main=2bd5812d58158e2e5c6b32d6c0719cec0abd9e01, 31 commits ahead of old common base, 174 changed files; overlap with JP5b modifications is language-skills-hub/version.json. Do not overwrite concurrent LSH changes; merge/rebase in isolated development branch, retaining all unrelated current pins. Re-check actual latest main before doing so.
3. Full LSH build and regression, natural gameplay, lock, CSP, offline/network, persistence, other missions, replay/reset and migration/rollback. Physical iPad/Safari requires real device evidence or explicit limitation. Teacher changelog without invented release date.
4. Final release gate; explicit owner approval required for merge or deployment. Developer lock retained.

## Working rules
ChatGPT implements and audits. No Codex. Claude only on explicit owner decision. Persist exact source after meaningful checkpoints, compact reports in repository; avoid duplicate certs, scope creep and repeated technical failure. Keep recovery archive outside allowlisted LSH publish path. No new runtime network requests. This document and original archive are sufficient for next thread; no reupload required.

## Continuation 2026-11-29 — verified evidence and safe synchronization
- Reviewed actual Actions job 141013754665, run 46156353345. All steps successful, including exact candidate/child hash checks. Controlled EN/B2 PAIR Chromium parent/child harness: 3/3 round checkpoints, artifact awarded only after third round, 36 correct answers, zero JS errors, CSP violations and external requests. Artifact 15267439896, SHA256 19eb1bee1482d7646b7e80f0f0e9980d4edb8d65f81503ecbaa8a2374111b881. Not natural gameplay or full LSH.
- Main snapshot 2bd5812d58158e2e5c6b32d6c0719cec0abd9e01 has 31 commits/174 changed files since common base. Intersection of change paths: language-skills-hub/version.json only. Constructed merge tree from exact main tree with JP5b changed blobs; version.json based on main, only cl-christmas-quest pin updated; Asteroids 6776eb422a143ed03a442abb057aa9e39d8175fdcbe9b01d4e126076630a8bc1 preserved. Candidate HTML blob 99c8ae3abe860a2a75e1146f73d12d3459a0d97e unchanged. No production write or publish approval.
- Read-only branch-only integrated gate verifies exact candidate, all 36 catalog hashes and 96 PDFs via existing allowlisted preview build, targeted static regressions and existing full LSH developer-lock browser test (Chromium/WebKit). Results must be inspected; not certified until actual completion. Remaining: real integrated gameplay/replay/reset/migration/rollback, cross-engine/device evidence, full relevant PR checks and owner release decision. Do not equate lock browser checks with JP5b gameplay checks.
- Teacher changelog draft (not published; no owner-confirmed date): "Christmas Quest: Japonsko — Vývojářská verze hry nově obsahuje Japonsko se třemi koly, samostatnou hru i práci ve dvojicích a ukládání postupu po dokončení kola. Karta nadále zůstává uzamčena pro běžné použití." Preserve announcement sequence 10 and existing history. No public changelog change before date/approval.

## Integrated gate result — 2026-11-29
- Exact synchronized code commit 62c6421a341185b1eb3fc622682dd22c449bb4f5; main 2bd5812d58158e2e5c6b32d6c0719cec0abd9e01 unchanged, behind=0 at verification.
- Run 46232758518 (https://github.com/ghrab-jazyky/ghrab-jazyky.github.io/actions/runs/46232758518): both jobs completed SUCCESS. Verified candidate and all unrelated LSH pins; existing targeted regression passed. Actual preview build: 36/36 cards, 96/96 PDFs, 342 allowlisted, 372 excluded files. Artifact 15298453584.
- Actual Chromium/WebKit lock and catalog regression: 4/4 test cases (guest/direct link, opt-in/out, independent profile, other labs, no JS and storage denial default locked). Artifact 15298044973. Simulated production HTTPS origin with real browsers/routed files; not natural JP play or physical Safari.
- Further gate uses exact integrated HTML on real isolated local HTTP to inspect actual campaign runtime/storage/DOM before targeted gameplay tests. No production modification; preserve candidate bytes. Browser and static evidence already passed must not be rerun unless affected.

## Full-app startup gate — 2026-11-29
- Run 46234330101, exact commit 7c153cd1c64658e8e5c7d7dba6a10c509774b07d, job 141256884256 SUCCESS. Real local HTTP loaded exact 0.9.0 integrated HTML, production game initialized, correct localStorage v2, no JS/CSP violations, only initial same-origin request. Artifact 15298783588. This is a startup/contract inspection, not gameplay.
- Main moved to 32857aa4b7a232788ad611d3c6064c60a6fde90b, solely Plural historical regression CI workflow; incorporated that exact blob, candidate runtime and all content unchanged.
- Added real gameplay/lifecycle E2E gate. It establishes a controlled prior-campaign fixture using real v0.8.1 engine, then plays naturally spawned JP targets with actual browser controls (no invented game objects, no direct score manipulation), checks checkpoints/reload, artifact/passport, replay, reset, legacy migration and explicit backup/rollback. Inspect actual job results; no PASS claim until run completes. Prior destinations are seeded fixtures, not a new end-to-end certification of their gameplay.

## Natural gameplay gate status
- First matrix run 46235853931: both jobs blocked before gameplay by Git's dubious ownership protection in the Playwright container. Fixed exact checkout-only safe.directory (a8d454e6f286bb95773f7017240143b60b18c349); no global disabling.
- Second run 46235911752: both jobs rejected the synthetic prior PH reward before JP gameplay. Old PH adapter requires validDesign(design), not five identical patterns. WebKit additionally logged a stylesheet CSP refusal on the actual 0.8.1 baseline (Chromium no violation). Fixed fixture generation by actual adapter validDesign predicate; capture version-specific CSP events and location. Candidate HTML and CSP still unchanged.
- Corrected run 46236001808 at 216e9b7408e2973e419e889ad0fd2a1adce1ca8d is authoritative for natural gameplay. Inspect actual job evidence before any PASS/NO-GO change. Do not rerun startup/lock/integrated preview gates absent a runtime change. Main at 32857aa4b7a232788ad611d3c6064c60a6fde90b; behind=0 at last comparison. No production authorization.
