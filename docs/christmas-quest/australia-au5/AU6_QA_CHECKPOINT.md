# AU6 targeted certification checkpoint

Parent: a6fc4736355f574f0988119b7fa40cc72734b15e. AU5 runtime and public teacher changelog are untouched. This branch is separate from PR #188 while its baseline CI runs, so that unrelated regression jobs are not restarted prematurely. NO DEPLOY.

New tests: immutable sequence-12 changelog prefix, dry-run sequence 13 with mandatory explicit date, exact AU5 parent and embedded script hashes, real localStorage 0.9.0 -> 0.10.0 using the existing JP5b six-country fixture, genuine pointer shots across three rounds, round-boundary persistence, pause, spoofed parent message rejection, passport, replay cancel/confirm, touchscreen tap and responsive viewport smoke checks. Chromium on loopback HTTP and WebKit on real loopback TLS (self-signed certificate accepted in test context). Existing routed HTTPS developer-lock/catalog tests cover both engines. No live Pages or physical iPad claim. Real origin tests use one fixture per engine and read-only trajectory planning; not learner playtesting. QA result must be obtained from workflow logs and artifacts; this checkpoint is test implementation, not a PASS report.

Do not publish the undated Australia changelog. Do not merge or deploy before exact candidate CI, final review and owner approval.
