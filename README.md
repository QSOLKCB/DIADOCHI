![DIADOCHI — The Inheritance. A fleet on the Nile at sunset.](docs/banner.svg)

# DIADOCHI

**Babylon · 323 BCE**

Alexander is dead. His heir is unborn. His generals are gathering. His empire is yours to lose.

*Who shall inherit the world?*

## DIA-000 — The Inheritance

**[The Nile Crossing](index.html)** · [Roadmap](ROADMAP.md) · [Design and sources](docs/inheritance.md) · [Contributing](AGENTS.md)

Three columns wait on the east bank. The fort lies across the Nile. The boatmen want two silver. The engineers want five. There are six in the treasury.

Save [index.html](index.html) using **Download raw file** on GitHub, then open it in a browser with JavaScript and WebAssembly enabled. The game, map, Blood module and credits travel in that one file. Play offline without installing a compiler, running a server or signing in.

1. Select a numbered crossing on the map or use the route buttons. Tab and Enter work throughout.
2. Check the forecast. Grain pays for every step. Silver pays for access to a route once.
3. Choose **March west**. Get all three columns across before the grain runs out.
4. Use **Undo order** to try a different first move. Open **Field notes** for the story of Perdiccas and Ptolemy.

The river changes between marches. See if you can find two ways to supply the fort, then compare the grain left over. Orders last until you restart or close the page.

## What runs today

The Nile Crossing is a playable logistics puzzle set during the wars after Alexander's death. Its routes, resources and events are fictional. The wider campaign, settlement building and real-time battles are planned in the [roadmap](ROADMAP.md).

- [Blood 0.0.30](blood/main.blood) determines route access, fees, supplies and the outcome. The browser replays the order book through [WebAssembly](web/nile.wasm) for every preview and move. Undo removes one order and replays the rest.
- VANILLAJS A* and a separate 2DLab flow field check the three distances against Blood at startup. The map is an illustration of those corridors.
- [blood-labs](https://github.com/QSOLKCB/blood-labs) supplies a bounded compiler output helper. Its benchmarks, releases and toolchain history stay independent. [Pinned sources](docs/sources.json) distinguish incorporated code from candidates for future work.

## Build and verify

From the repository root with Python 3.10+, uv and Bun (tested with 1.5.0), run the following to verify the offline edition and exercise the actual WASM.

```sh
uv run --offline --no-project python -B tools/build.py --check
uv run --offline --no-project python -B -m unittest discover -s tests
bun test
```

Omit `--check` to regenerate `index.html` after a web edit. The build uses the Python standard library. GitHub Actions checks the committed module, receipt, bundle and Bun suite. For a source rebuild, use the exact installed Blood 0.0.30 with Clang and wasm-ld on PATH (tested with LLVM 19.1.7 on Linux x86-64).

```sh
(ulimit -v 4194304 && uv run --offline --no-project python -B tools/build.py --compile --check)
```

This checks the compiler version, runs Blood check, lint and native tests, then compares the fresh binary and HTML byte for byte. Omit `--check` to update the generated files deliberately. See the [build receipt](web/build.json) and [reproduction notes](docs/inheritance.md#reproduction).

With Python Playwright and Chromium already installed, run `python3 -B tests/browser.py` for the optional offline browser checks. Set `CHROMIUM` to a local executable if needed.

## Licence

[Apache-2.0](LICENSE) · [Attribution](NOTICE) · [Blood licence](docs/Blood-LICENSE)
