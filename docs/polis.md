# DIA-002 · The Polis

Babylon is a playable settlement before the first march. Choose **The Partition** directly to start the original campaign. Once you have placed a building, changed a workforce or completed a harvest, you must dispatch a levy or reset the town before leaving.

## Running the town

The opening farm has two workers. The timber yard has one and a fourth is idle. Select a plot by tapping it, using Tab and Enter, or choosing it from the list. Construction consumes timber immediately. A building can be cleared once its workers are released and its storage is no longer needed. Clearing returns no timber.

| Building | Timber | Effect |
| --- | ---: | --- |
| Farm | 3 | One grain per farmer each harvest |
| Timber yard | 3 | One timber per cutter each harvest |
| Granary | 5 | Eight additional grain spaces, no workers needed |
| Drill yard | 4 | Each trainer uses two grain to muster one recruit per harvest |

There are four workers, with at most two per staffed building. Training represents the work of an instructor. Recruits come from a separate pool of three. Initial stocks are four grain and eight timber. Storage starts at eight grain and expands to 24. Timber storage is capped at 24.

A harvest first gathers grain and timber. Households consume one grain if available. Trainers then draw on the remaining harvest. Grain beyond capacity spoils. The preview shows the net change after those steps. A dry harvest produces no extra debt. Keeping a reserve is enforced at departure.

Work starts paused. **Start work** runs one harvest every five seconds at 1×. Use 3× to complete all twelve harvests in twenty seconds. You can issue orders while working or paused. Opening a dialog, changing maps or hiding the tab pauses work. An undo rewinds one action or harvest and pauses the clock. After harvest twelve, the player can dispatch, undo or reset.

## A winter test

1. Build a granary on plot 3 and a farm on plot 4. Assign the idle worker to the new farm. Run four harvests, then pause. Expect 12 grain and 4 timber.
2. Build a drill yard on plot 5. Move the woodcutter from plot 2 to the new yard. Run three more harvests. Three farmers feed the households and the trainer. Grain holds at 12 while recruits reach three.
3. Send six grain and three recruits. Babylon keeps six grain. The army starts with 17 grain and two silver.
4. March to Susa, Ecbatana, Thapsacus, Damascus and Babylon in that order without purchasing grain. At each arrival the army should hold 15, 14, 13, 12 and 6 grain respectively. Compare the same route without the levy. The unprovisioned escort stops short of Thapsacus in winter.

You may dispatch earlier with fewer supplies. Dispatch requires at least one recruit or one grain and leaves at least six grain in town. Each recruit scouts one of the opening marches, reducing that march's cost by one grain. Returning to town after dispatch shows the sealed ledger. To begin a new visit, restart the campaign.

## Replay and evidence

The browser schedules fixed harvest commands. The Blood export `polis_step(stock, plots, action, part)` returns one of three words for the same pure transition. Stores encode grain, timber, recruits, completed harvests and the closed shipment. Each of the six plots uses five bits for building type and workforce. The last word reports storage capacity and idle labour. The initial call uses −1 for both state words and action zero. Rejections return negative integers.

| Action | Meaning |
| --- | --- |
| 0 | Complete one harvest |
| 1–24 | Build on one of six plots, four building types per plot in table order |
| 25–30 | Assign a worker |
| 31–36 | Release a worker |
| 37–42 | Clear a plot |
| 43–49 | Dispatch zero through six grain and all recruits |

The single visit ID is `babylon-0` within one campaign. Dispatch is terminal in the town history. The browser derives the shipment from that history, then passes the same opening allocation into `partition_march` each time it reconstructs the campaign. A route preview or undo cannot add the levy again. The original `partition_replay` still starts with no shipment.

Version 2 stores a DIA-002 scenario tag, town actions and march orders. The code is bounded to 1,024 characters, 256 town actions and six marches. Space is reserved for all remaining harvests and a dispatch. Restoring validates and replays both histories before changing the active game. Only completed orders are saved. Partial clock time, speed, selection and uncommitted previews are local controls. Restored towns start paused. Saves without town actions retain the version 1 format. The browser slot and cross-tab protections are shared with [The Partition](partition.md).

The [independent economy test](../tests/polis.test.mjs) checks every command at 1,000 sampled states and a worked dispatch. The [browser suite](../tests/polis_browser.py) uses both controlled time and a real-time harvest. These are correctness checks. See the [build instructions](../README.md#build-and-verify) for local reproduction.

## Historical setting

[Polis](https://www.worldhistory.org/Polis/) is the Greek term often translated as city-state. [Babylon](https://www.worldhistory.org/babylon/) was a Mesopotamian city with its own traditions. The title describes the game's settlement layer. The tower, walls and Euphrates give the scene a local setting. The layout is schematic.

[Diodorus XVIII.2–3](https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Diodorus_Siculus/18A%2A.html#3) describes the political division after Alexander's death. The harvest schedule, workers, quotas and escort are invented to explore how provisioning an army competes with feeding a town.
