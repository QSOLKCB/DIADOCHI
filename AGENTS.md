# Working on DIADOCHI

DIADOCHI owns the playable game, scenarios, historical interpretation, build and release files. Keep compiler experiments, comparative benchmarks and BLOOD-001 evidence in blood-labs. Do not change other repositories to build this one.

## Before editing

- Read README.md, ROADMAP.md and docs/inheritance.md. Inspect the current diff and preserve unrelated work.
- Before writing Blood, read `~/.blood/toolchains/v0.0.30/share/skill/SKILL.md` or the equivalent `share/skill/SKILL.md` in the installed 0.0.30 distribution. Check syntax, ownership, exports and flags against that installation. Use `BLOOD_TOOLCHAIN=local blood --version`. Never automatically upgrade Blood.
- Keep the default game offline, dependency-free and playable from a single file. Use native HTML, CSS and JavaScript, Python standard library via uv and Bun for tests. Keep browser automation optional.

## Change the source

- Edit `blood/*.blood` for authoritative rules. Keep the browser ABI explicit and bounded. The JavaScript reference in tests is an independent oracle. Never silently replace a failed module with it.
- Edit `web/page.html`, `web/style.css`, `web/river.svg` and `web/*.mjs` for presentation and integration. The bundler supports single-line named imports and named exports with unique top-level names. Preserve dependency order in `tools/build.py`.
- Regenerate `index.html` with `uv run --offline --no-project python -B tools/build.py`. For Blood changes use `--compile` and include `web/nile.wasm` and `web/build.json` in the same change. Review the resulting hashes.
- Keep ordered inputs sufficient to reproduce state. Frame timing, sound and animation must never decide the outcome. Support reduced motion, keyboard play and narrow screens.
- Mark invented mechanics, disputed claims and historical evidence separately. Give book and section or a stable reference. Let choices teach consequences. Keep extended reading optional.
- Pin borrowed code in `docs/sources.json`, preserve licences and record adaptations in `NOTICE`. No runtime fetches from sibling labs.

## Check the result

Run `uv run --offline --no-project python -B tools/build.py --check`, `bun test` and `git diff --check`. After a Blood edit also run the bounded `--compile --check` command in README.md. Keep compiler concurrency low and cap output, memory and time separately. Avoid unbounded disassembly or process capture.

For UI changes run `python3 -B tests/browser.py` with local Playwright and Chromium where available. Check the standalone file offline, including undo after defeat, route costs after a rewind and startup without WebAssembly. In the PR report actual runs, omissions and limits. Distinguish a repeatability test from a performance measurement.
