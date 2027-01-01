# Working on DIADOCHI

DIADOCHI owns the playable game, scenarios, historical interpretation, build and release files. Keep compiler experiments, comparative benchmarks and BLOOD-001 evidence in blood-labs. Do not change other repositories to build this one.

## Before editing

- Read README.md, ROADMAP.md and docs/inheritance.md. Inspect the current diff and preserve unrelated work.
- Before writing Blood, read `~/.blood/toolchains/v0.0.30/share/skill/SKILL.md` or the equivalent `share/skill/SKILL.md` in the installed 0.0.30 distribution. Check syntax, ownership, exports and flags against that installation. Use `BLOOD_TOOLCHAIN=local blood --version`. Never automatically upgrade Blood.
- Keep the default game offline, dependency-free and playable from a single file. Use native HTML, CSS and JavaScript, Python standard library via uv and Bun for tests. Keep browser automation optional.

## Change the source

- Edit `blood/*.blood` for authoritative rules. Keep the browser ABI explicit and bounded. The JavaScript reference in tests is an independent oracle. Never silently replace a failed module with it.
- Edit `web/page.html`, `web/style.css`, `web/river.svg`, `web/partition.svg`, `web/polis.svg`, `web/cartography.svg` and `web/*.mjs` for presentation and integration. The bundler supports single-line named imports and named exports with unique top-level names. Preserve dependency order in `tools/build.py`. The supported launch file is the generated `index.html`. The page template and source modules require the embedded WASM and map assets.
- Regenerate `index.html` with `uv run --offline --no-project python -B tools/build.py`. For Blood changes use `--compile` and include `web/nile.wasm` and `web/build.json` in the same change. Review the resulting hashes.
- Keep ordered inputs sufficient to reproduce state. Frame timing, sound and animation must never decide the outcome. Support reduced motion, keyboard play and narrow screens.
- Mark invented mechanics, disputed claims and historical evidence separately. Give book and section or a stable reference. Let choices teach consequences. Keep extended reading optional.
- Pin borrowed code in `docs/sources.json`, preserve licences and record adaptations in `NOTICE`. No runtime fetches from sibling labs.

## Check the result

Run `uv run --offline --no-project python -B tools/build.py --check`, `bun test` and `git diff --check`. After a Blood edit also run the bounded `--compile --check` command in README.md. Keep compiler concurrency low and cap output, memory and time separately. Avoid unbounded disassembly or process capture.

For UI changes run `python3 -B tests/browser.py` with local Playwright and Chromium where available. Check the standalone file offline, including undo after defeat, route costs after a rewind and startup without WebAssembly. In the PR report actual runs, omissions and limits. Distinguish a repeatability test from a performance measurement.

## Browser rendering and hardware qualification

The Polis, The Partition and The Nile Crossing render with SVG and the DOM. Neither scenario needs WebGL2. Keep them playable when a WebGL context is unavailable. A successful WebGL probe describes the browser and does not establish which renderer drew a particular scene.

1. Start with `python3 -B tests/browser.py`. The harness records Chromium, OS, requested mode, extra flags, WebGL2 availability, vendor and renderer where exposed. Preserve the JSON line with the test result. If the context is missing, still run functional checks.
2. When a WebGL2 test needs a context, run `python3 -B tests/browser.py --renderer fallback`. This tries the default configuration first and retries a missing context in a fresh browser using `--use-gl=angle`, `--use-angle=swiftshader` and `--enable-unsafe-swiftshader`. Use `--renderer swiftshader` for an explicit software check. Confirm the reported renderer. A launch flag alone proves nothing.
3. Confine SwiftShader opt-in to disposable, offline automation of trusted local builds. Keep the flags out of releases, normal browser profiles, external sites and hardware runs. Use software rendering for controls, screenshots, save/load, determinism and functional WebGL coverage. Exclude it from GPU, FPS, frame pacing, latency and hardware comparisons.
4. For hardware preflight, use `python3 -B tests/browser.py --renderer hardware` on a physical workstation. Use the normal driver, a visible foreground window and no software fallback flags. Missing, masked, unknown or software renderers leave hardware qualification pending. Cross-check the unmasked renderer against the active GPU and driver. The preflight itself never awards a hardware pass.
5. For an actual performance claim record the commit, artifact digest, CPU, GPU, driver, OS, browser and flags, viewport, resolution, refresh rate, workload, inputs, warm-up, sampling window, losses of focus and raw timings. Keep CPU work, GPU time and frame intervals distinct. Identify the tested rendering path. Report unmeasured quantities explicitly. Never pool software and hardware samples.

## The Partition

- Read `docs/partition.md`. Change campaign rules in `blood/main.blood` and keep the independent test model in `tests/campaign.test.mjs`. All three scenarios share `web/nile.wasm`. Preserve the Nile export and its tests.
- Edit `web/partition.svg` and `web/campaign.mjs` for the map and orders. Keep shared symbols in `web/cartography.svg` outside the scenario panels. Verify both scenarios after switching.
- Version saves when the meaning of an order changes. Restore by validating and replaying from Babylon. Reject malformed codes without replacing the active campaign.
- Run `uv run --offline --no-project python -B -m unittest discover -s tests` as well as the checks above.

## The Polis

- Read `docs/polis.md` before changing settlement actions, capacity or dispatch. Keep the clock and presentation in `web/polis.mjs`, the shared ABI and save validation in `web/simulation.mjs`, and settlement rules in Blood.
- Reconstruct a dispatch from validated town orders. Never trust imported resource totals. Preserve version 1 order codes and the one-way town closure on dispatch.
- Run `python3 -B tests/polis_browser.py` in addition to the earlier scenarios. Cover paused work, a real elapsed harvest, desktop and mobile controls, save restoration and the next march after undo.
