# Christmas Quest – authoritative authoring source
CG-07/08, MOD-03/04: source/build modularization; generated runtime remains byte-exact to f22d263. Do not edit the generated index.html or intro-v1.2.html directly. The public allowlist excludes this entire authoring directory.
- content/: shared and per-destination language/didactic registrations; changes still require existing owner approvals.
- runtime/: ordered JS fragments assembled into the original gated script. Fragments are not independent ES modules and some share the campaign closure.
- runtime/30-audio.js: CQ-CINE-01 / D05 audio work; retain D04 and existing cue manager. Relevant scene adapters are named by destination.
- styles/: shell, destination styles, gate CSS. intro/: separate player code/style.
- missions/{co,jp,au,et}/: decoded source templates, styles and scripts for the existing sandboxed srcdoc documents. The JP original WebP is binary in media/, reinjected only during build to preserve the sandbox and zero extra runtime calls. Never open it into the AI context.
- assets/asset-map.js maps original logical names to the approved published content-addressed images. Use names and hashes, never read binary payloads into context.
- build-spec.json defines exact assembly order and CSP digests. Source fragments may not run independently. Keep UTF-8 and LF; do not reformat entire generated files.
Commands: node --test tools/build-cq-modular.test.cjs; node tools/build-cq-modular.cjs --check. After an authorized source change in a cq/ development branch, node tools/build-cq-modular.cjs --write; review diff, pins, Context Guard and mandatory game/CI certification. The builder refuses --write on main. Pages preflight checks source/generated consistency. It never deploys.
The authoring tree is the source of truth for further CQ work. The public HTML is a generated artifact; do not load it routinely. Existing runtime child Base64 is generated deliberately and remains pending a separately validated runtime redesign.

- D05: `runtime/30-audio-events.js` is the pure event/scene mapping; `runtime/30-audio.js` is the existing single parent sample manager. Sound preferences, validated child actions and child pause state remain separate from mission state. No new runtime dependency. A3 remains inactive until a verified fireplace scene is available.
