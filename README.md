![DIADOCHI — The Inheritance. A fleet on the Nile at sunset.](docs/banner.svg)

# DIADOCHI

**Babylon · 323 BCE**

Alexander is dead. His heir is unborn. His generals are gathering. His empire is yours to lose.

*Who shall inherit the world?*

## DIA-002 — The Polis

**[Play DIADOCHI](https://qsolkcb.github.io/DIADOCHI/)** · [Offline game file](index.html) · [Settlement guide](docs/polis.md) · [Roadmap](ROADMAP.md) · [Contributing](AGENTS.md)

The escort wants grain for the road. Babylon needs six grain for its people. You have four workers, six plots beside the Euphrates and twelve harvests to decide how much the city can spare.

1. Select an open plot on the map or in the list. A **granary** raises your storage limit. A **drill yard** turns grain into recruits. Farms and timber yards need workers to produce anything.
2. Use **+** and **−** to assign and release workers. Check the forecast, then **Start work**. Each harvest takes five seconds at normal speed. Pause to plan or switch to 3×.
3. Choose how much grain to send. **Dispatch** transfers up to six surplus grain and all recruits to The Partition. Each recruit scouts one opening march, saving one grain.
4. Use **Save / Load** to keep a town in progress or return to a provisioned campaign. You can undo town orders until dispatch. Undoing marches never duplicates the shipment.

**Try this first.** Build a granary and a second farm. Put your idle worker on the new farm and run four harvests. You have enough grain to fill the escort’s wagons. Do you leave now, or train scouts before departing?

## DIA-001 — The Partition

**[Start the original campaign](https://qsolkcb.github.io/DIADOCHI/#partition)** · [Campaign guide](docs/partition.md)

The council will sit for six seasons. You have eleven grain, two silver and an escort in Babylon. Bring back four city seals before the governors go their separate ways.

Susa offers silver. Thapsacus has grain. Memphis offers the largest harvest, but only one road leads home from Egypt. Winter adds three grain to the third march. A city can only feed you **after you reach it**.

1. Select a connected city on the map or in the destination list. Read the march cost and the supplies due on arrival.
2. If necessary, buy four grain for three silver. **March** settles the season. Each city outside Babylon gives its seal and supplies once. Tax income arrives on every successful march.
3. Collect four different seals and get back to Babylon by the end of season six. Undo a season to try another route.
4. Use **Save / Load** to save a campaign in the browser or copy a portable campaign code. Saves include committed marches and any town orders. Version 1 campaign codes still work. Keep the code before clearing browser data or moving the HTML file.

Open **Field notes** to compare the fictional commission with the historical settlement at Babylon. Switch maps from the header. If you have started building, dispatch supplies or reset the town before marching.

## DIA-000 — The Inheritance

**[The Nile Crossing](https://qsolkcb.github.io/DIADOCHI/#nile)** · [Design and sources](docs/inheritance.md)

Three columns wait on the east bank. The fort lies across the Nile. The boatmen want two silver. The engineers want five. There are six in the treasury.

1. Select a numbered crossing on the map or use the route buttons. Tab and Enter work throughout.
2. Check the forecast. Grain pays for every step. Silver pays for access to a route once.
3. Choose **March west**. Get all three columns across before the grain runs out.
4. Use **Undo order** to try a different first move. Open **Field notes** for the story of Perdiccas and Ptolemy.

The river changes between marches. See if you can find two ways to supply the fort, then compare the grain left over. Nile orders last until you restart or close the page.

## Play offline

Save [index.html](index.html) using **Download raw file** on GitHub. Open it with JavaScript and WebAssembly enabled. All three maps, credits and the compiled module travel in this file. Neither a server nor WebGL2 is required. The Polis opens first. The Partition and The Nile Crossing remain available in the header.

## What runs today

The Polis is the real-time opening to The Partition, a short turn-based campaign. The Nile Crossing is an independent logistics puzzle. The [roadmap](ROADMAP.md) covers real-time battles and the wider succession wars.

- [Blood 0.0.30](blood/main.blood) determines construction, worker limits, production, recruitment, dispatch and campaign outcomes. The browser replays the order book through [WebAssembly](web/nile.wasm) for every preview and move. Undo removes one order and replays the rest.
- VANILLAJS A* and a separate 2DLab flow field check the three Nile distances against Blood at startup. The map is an illustration of those corridors.
- [blood-labs](https://github.com/QSOLKCB/blood-labs) supplies a bounded compiler output helper. Its benchmarks, releases and toolchain history stay independent. [Pinned sources](docs/sources.json) distinguish incorporated code from candidates for future work.

## Build and verify

From the repository root with Python 3.10+, uv and Bun (tested with 1.5.0), run the following to verify the offline edition and exercise the actual WASM.

```sh
uv run --offline --no-project python -B tools/build.py --check
uv run --offline --no-project python -B -m unittest discover -s tests
bun test
```

Omit `--check` to regenerate `index.html` after a web edit. The build uses the Python standard library. GitHub Actions checks the committed module, receipt, bundle and Bun suite. The settlement tests exercise 50 commands across 1,000 deterministic states. The original campaign tests check all 12,622 reachable order histories against independent rules, including save recovery and the next move. For a source rebuild, use the exact installed Blood 0.0.30 with Clang and wasm-ld on PATH (tested with LLVM 19.1.7 on Linux x86-64).

```sh
(ulimit -v 4194304 && uv run --offline --no-project python -B tools/build.py --compile --check)
```

This checks the compiler version, runs Blood check, lint and native tests, then compares the fresh binary and HTML byte for byte. Omit `--check` to update the generated files deliberately. See the [build receipt](web/build.json) and [reproduction notes](docs/inheritance.md#reproduction).

With Python Playwright and Chromium already installed, run `python3 -B tests/polis_browser.py` and `python3 -B tests/browser.py` for the optional offline browser checks. Set `CHROMIUM` to a local executable if needed.

For an isolated offline WebGL2 fallback check, use `python3 -B tests/browser.py --renderer fallback`. The test prints the renderer it actually observed. SwiftShader results count towards functional coverage only. See [renderer and hardware qualification rules](AGENTS.md#browser-rendering-and-hardware-qualification).

## Licence

[Apache-2.0](LICENSE) · [Attribution](NOTICE) · [Blood licence](docs/Blood-LICENSE)
