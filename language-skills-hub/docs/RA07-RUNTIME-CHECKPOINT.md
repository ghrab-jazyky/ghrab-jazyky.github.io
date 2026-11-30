# RA-07 initial runtime checkpoint — NO DEPLOY

Parent RA06C f718075a2779fd7ae61d291ca783b73ea37a463c; final RA06C browser retest still pending at branch creation. The RA06C candidate must be regenerated from its exact tip-only baseline and hash verified before testing RA07. No production authorization.

F07 observed: practice accepts single exact lang/level with getAll and separately handles practice/zamek; reading TEST and print use get and || defaults (reading.js 112–118, print-page.js 6–9). Duplicate/empty/invalid URL handling and localization differ. Need define shared validation/default contract, check legacy URLs and timed-test semantics, reject ambiguity before session/data mutation. Do not silently select wrong variant.

F08 initial patch: replace the Smart Feedback legacy-disclosure CSS :has() dependency with an explicit data-sf-practice-ready attribute on the verdict. The attribute is present only while validated feedback with a detail panel is installed. Clear it on unchecked/hidden/pending, missing bank, invalid selection, or failed panel creation; restore on unchanged signature. Legacy fallback remains visible when bank is invalid. The same exact runtime replacement is applied to the generated practice bridge. No changes to scoring, DATA, bank, annotation logic, PDF, or test-result runtime. Must certify normal practice, retries, disclosure, fallback, variant switch, gap state, CSS rule without :has(), and bundle parity before closure. Other :has() usage for reduced-motion styling is outside this specific disclosure finding.

F09: investigate stale manifest cache path; do not assume the network-only service worker is its cause. Compare fresh/update/invalid/offline behavior without adding runtime requests after initial load or trusting stale content pins. Exact independent audit report was not available in this turn; findings recovered from the prior checkpoint and F07/F08 confirmed in actual source. F09 not yet reproduced.

No release claim. F08 is a code candidate, not runtime-certified. F07 and F09 remain open.
