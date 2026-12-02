# CQ-INTRO v1.2 — integration recovery checkpoint (2026-12-02)

Historical checkpoint: HOLD on original source recovery. The recovery and candidate implementation are recorded below.
Owner previously approved the intro design and its production deployment, with developer lock retained. The earlier conversation reported 64/64 Chromium regression checks for the standalone v1.2 prototype, including a correction for overlapping controls at 1280×500 and a sound-readiness screen. Original proof and prototype bytes are not available in the current context; the reported checks are historical, not verified here.

## Verified baseline
- main and integration branch at ebc0b08961aede42133271f5d98c57cc78f1437a before this documentation commit.
- PR #207 merged; Christmas Quest v0.12.0 locked developer preview.
- Published game source: language-skills-hub/konverzace/christmas-quest/index.html, Git blob 7d54215dd2cba8b723969cb33cbf34e169216724, SHA-256 0ff699ed43cef8d93f319c21031b671fcaea91811bbd8f718251fb3a0dc52939 (existing certified pin).
- Publisher tools/build-lsh-pages-preview.cjs currently allows only index.html in the CQ directory and requires the exact R9 runtime and manifest hashes.
- Existing publisher workflow requires explicit exact-main-SHA approval and confirmation PUBLISH APPROVED LSH. Do not weaken or bypass.
- No intro asset or prototype present on the inspected branch; no production modification.

## Recovery gate
Recover original approved CQ-INTRO v1.2 source (HTML/ZIP or equivalent) and actual Kling media bytes (original upload: kling_20261201_VIDEO_Create_a_b_4710_0.mp4), plus existing QA report if available. If bundled media is identical and usable, a separate MP4 is not required. Record byte hashes, format, duration, and asset provenance before implementing. Do not regenerate the approved clip, invent prior evidence, or silently replace the approved design.

## Integration scope
1. Integrate the recovered intro only against the pinned current runtime, recheck branch/main before editing. Do not copy an older full game over v0.12.0.
2. Keep the existing default-locked guest behavior, storage-denial/no-JS behavior, opt-out/revocation, disabled student QR/sharing, v3 progress and all eight destination payloads. Intro must not become an alternative access path, initialize for locked guests, or reset progress.
3. Preserve the approved sound-readiness gate, controls and responsive layout; explicit user activation for audible playback. Provide usable fallback when media fails or playback is denied, preserving approved interaction behavior. Test Chromium and WebKit across relevant PC/tablet/phone viewports, especially 1280×500, keyboard focus, media failure, reentry and lock revocation. Test that guest does not request the video. No external media or new external network requests.
4. If separate local assets are used, add only exact required paths to the publication allowlist; keep original/unlocked HTML and private audit materials excluded. Recompute CSP hashes and manifest/runtime pins only for the actual new certified candidate. Historical R9 exact proof remains independently pinned, not rewritten to imply original bytes were different. Preserve RA10 and all 96 PDF files byte-for-byte.
5. Update the changelog append-only under the existing schema, preserving prior entries and release gates; verify candidate static/browser checks, publication manifest, exact PR head, and rollback. Merge and publish only through existing gates. Verify actual live runtime/asset and guest lock after publication.

This checkpoint is documentation only, not a release, not approval of any unknown candidate SHA, and not a substitute for missing approved source.

## Obnovený zdroj a integrace

Zdroj `Christmas_Quest_Premium_Intro_v1.2.html` má SHA-256 `8c66fed4baec0c8fbbd920837216dbf037f037cb3aa79cafa033019700715190`. Původní přiložený export Kling má SHA-256 `2532387134ea55a91b1b6c930cee35825dacd02f7362ae933549fd256dd700ec`. Varianta MP4 je přesně video vložené do schváleného HTML. Má 4 993 786 bajtů, trvá 10,041667 s a obsahuje H.264 (1920 × 1080) a AAC. Jeho SHA-256 je `7e3d62e2efddabb44017501f305c305595b0716429cc0c58f3c22382fbc76cd7`.

Přehrávač se načte po volbě zahájit první výpravu v aktivní vývojářské relaci. Video se vyžádá po volbě přehrávání. Prohlížeče s podporou VP9 a Opus použijí WebM se stejnou stopáží a rozlišením. Ostatní použijí původní MP4. Ukončení intra přejde na mapu přes stávající akci `intro` a stávající ukládání v3. Rozpracovanou výpravu lze dál otevřít tlačítkem pro pokračování. Při chybě média zůstává dostupné tlačítko pro otevření mapy. Při výpadku přehrávače přejde hra na mapu po uplynutí časového limitu. Odebrání zámku zavře přehrávač i relaci. Publikační allowlist přidává přesné cesty `intro-v1.2.html`, `intro-v1.2.webm` a `intro-v1.2.mp4`.

Návrat k dřívějšímu úvodu může použít herní HTML z nasazeného commitu `ebc0b08961aede42133271f5d98c57cc78f1437a`. Tento commit používá stejné ukládání v3. Zachovejte historii a sekvenci changelogu a proveďte návrat jako vlastní zkontrolované vydání přes ruční publikační workflow.
