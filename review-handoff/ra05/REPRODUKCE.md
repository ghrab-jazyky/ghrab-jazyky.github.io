# Reprodukce — přesné revize a příkazy

Založ čistou pracovní kopii, nikoli produkční prostředí:

```bash
git clone https://github.com/ghrab-jazyky/ghrab-jazyky.github.io.git lsh-audit
cd lsh-audit
git fetch --all --tags
git checkout --detach 4f2b25863632216e1d215bc09f71753429146e4f
git rev-parse HEAD
git diff --stat 1f0d03c0e7bb71e1885c4e8a4d5c0100a6021c04 HEAD
node --version  # Node 24, CI uses 24.22.3
node language-skills-hub/scripts/certify-ra04f-applied.cjs
node language-skills-hub/scripts/smart-feedback-practice-bundle.cjs --check
find language-skills-hub/tests -maxdepth 1 -name '*.test.cjs' ! -name '*browser*' -print0 | sort -z | xargs -0 node --test --test-concurrency=2
npm install --no-save --ignore-scripts playwright@1.56.1 hyphen@1.14.1
npx playwright install chromium webkit
python3 -m http.server 8765 --bind 127.0.0.1
```

Druhý terminál (ve stejné pracovní kopii):
```bash
node --test --test-concurrency=1 language-skills-hub/tests/ra04f-c2-depth.browser.test.cjs language-skills-hub/tests/r30-attempt.browser.test.cjs language-skills-hub/tests/ra03a-asteroids-ui.browser.test.cjs
node --test --test-concurrency=1 language-skills-hub/tests/smart-feedback-asteroids-f6.browser.test.cjs language-skills-hub/tests/ra04e-disclosure-print.browser.test.cjs language-skills-hub/tests/rl-pdf-hardening.browser.test.cjs language-skills-hub/tests/rl-pdf-annotations-pilot.browser.test.cjs
# Linux: install qpdf, poppler-utils. Optional Python: PyMuPDF.
node language-skills-hub/scripts/verify-reading-print-assets.cjs
node tools/build-lsh-pages-preview.cjs
```

Use existing workflow definitions for the exact environmental setup and test paths. For RA05 historical exact-tree script run at its certified candidate `69618bc97c091af6cf803c32c48ff06c38f2869d` (it pins the integration tree; publication tooling was subsequently fixed). Do not invoke actual publish workflow. Optional rebuild in a scratch clone only with the pinned Chromium renderer; compare canonical PDF hashes and text using `verify-reading-print-assets.cjs --compare <saved-original-pdf-directory>`. Do not change checked-in PDFs in a live checkout. For geometry/visual comparison inspect the exact RA04E and RA04F workflow and python scripts. The SOURCE subtree is intentionally not a full Git checkout; do not pretend tests needing history can run there unchanged.

GitHub references:
- [RA05 final integration](https://github.com/ghrab-jazyky/ghrab-jazyky.github.io/actions/runs/46375398337)
- [PR #191](https://github.com/ghrab-jazyky/ghrab-jazyky.github.io/pull/191)
- [PR #193](https://github.com/ghrab-jazyky/ghrab-jazyky.github.io/pull/193)
- [Publication preflight](https://github.com/ghrab-jazyky/ghrab-jazyky.github.io/actions/runs/46406448530)
- [Actual deployment](https://github.com/ghrab-jazyky/ghrab-jazyky.github.io/actions/runs/46425208692)
- [Full diff](https://github.com/ghrab-jazyky/ghrab-jazyky.github.io/compare/1f0d03c0e7bb71e1885c4e8a4d5c0100a6021c04...4f2b25863632216e1d215bc09f71753429146e4f)

Only local/synthetic student data; no real records; network after READY tested via browser request interception and offline context.
