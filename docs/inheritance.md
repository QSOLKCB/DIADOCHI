# The Nile Crossing · scenario and implementation

## What the player can discover

A ferry is cheap to hire. It takes a long march to reach it. A bridge costs almost the whole treasury. By the time the rear guard arrives, the bridge has been attacked. Can an investment still pay off after it has been destroyed?

Start with 56 grain and six silver. Each of three columns must reach the western fort. A step costs one grain. The first use of a route pays for access for the whole expedition.

| ID | Route | Steps | First fee | Disruption |
| --- | --- | ---: | ---: | --- |
| 0 | North ferry | 22 | 2 | None |
| 1 | Pontoon bridge | 14 | 5 | Raid closes it to column three |
| 2 | South ford | 20 | 0 | Flood closes it to column two |

An unaffordable or closed route cannot be ordered. A grain shortfall is different. The player can commit the march after seeing a warning and find out where the column stops. Undo returns the stores and the fee as if the order had never been issued.

<details>
<summary>Compare three plans · spoilers</summary>

- Ferry, ferry, ford spends only two silver. The rear guard falls eight steps short.
- Pontoon, pontoon, ford leaves eight grain. The second column benefits from the first one's construction cost.
- Ford, pontoon, ford leaves two grain. The army still makes it, but loses six grain by delaying construction.

Of 27 three-order sequences, 21 contain a rejected order, four strand the rear guard and two supply the fort. This is an exhaustive count for this puzzle. It says nothing about the probability of success for a human player.
</details>

## Historical basis

Alexander died at Babylon in 323 BCE. In the ensuing struggle, the regent Perdiccas led an expedition into Egypt against Ptolemy. His failure at the Nile and his death at the hands of his own men give the scenario its setting.

- [Diodorus Siculus, Library of History, XVIII.34–36](https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Diodorus_Siculus/18B%2A.html#34) describes the river crossing, the use of elephants and horsemen, the increasing depth of the ford and the consequences for Perdiccas. This is an ancient narrative written after the events. Treat its explanations as claims by the author.
- [Donald L. Wasson, Wars of the Diadochi](https://www.worldhistory.org/Wars_of_the_Diadochi/) provides an overview of the division of power at Babylon and the First War of the Successors.

The number of columns, map geography, fort objective, tariffs, food costs, timed flood and raid are fictional. The Nile episode takes place after the opening at Babylon. The game makes no claim to identify an exact ford, crossing date or historical ration scale. A successful supply run is a possible outcome in this exercise only.

## What owns the state

For The Nile Crossing, the browser stores an ordered array of at most three IDs. Each preview uses a fresh candidate array. Committing appends an ID once and undo removes one. There is no save across page reloads. The turn, stocks, route payments and result come from the same pure Blood function each time.

The shared module also contains [The Partition](partition.md). For this scenario the host calls `nile_replay(count, first, second, third) -> i32` with four i32 arguments. Unused arguments are ignored. The module has no imports. Negative results indicate an invalid count (−1), unknown route (−2), closure (−3) or insufficient silver (−4). In an accepted result, bits 0–6 store grain plus 16, 7–9 store silver, 10–12 store visited routes, 13–14 store the order count and 15–16 store the outcome (0 marching, 1 supplied, 2 stranded). The smallest possible balance is −10. Validate these bounds before extending the scenario.

The drawing is schematic. Each crossing has a 17 × 11 grid with the same endpoints. [VANILLAJS](../web/navigation.mjs) computes the path while [2DLab](../web/field.mjs) independently measures distance on the same traversable cells. A disagreement between these costs or Blood's first-order cost stops play. Animation interpolates along a corresponding SVG path and never feeds distances back into the rules.

## Reproduction

The reference build used the [Blood 0.0.30 Linux x86-64 release](https://github.com/anomalyco/blood/releases/tag/v0.0.30), Clang and wasm-ld 19.1.7. The compiler archive `blood-0.0.30-linux-x86_64.tar.gz` had SHA-256 `634709a5df3dcea0b6922ad6d48c426cfe92987f1457c4a13e678ab4915cf1ab`. See [web/build.json](../web/build.json) for flags and source and binary digests. The build sets `BLOOD_TOOLCHAIN=local` and uses a temporary project.

Run the [README commands](../README.md#build-and-verify) from the repository root. The unprivileged Bash subshell limits virtual address space to 4 GiB per process on Linux. The helper limits captured stdout and stderr to 256 KiB each and sets a timeout per compiler call. Neither limits aggregate memory across descendants. Use a separate cgroup for larger experiments. Keep benchmark work in blood-labs.

The quick check compares local sources and module to a committed receipt and rebuilds the HTML in memory. Only `--compile --check` compares an independently compiled module to the committed bytes. The Bun suite checks every order prefix against independent rules, repeats the three static route searches 1,000 times and checks malformed input. The optional browser suite plays from a file URL with networking disabled.
