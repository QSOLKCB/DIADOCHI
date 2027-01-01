# DIA-001 · The Partition

You are carrying orders from Babylon after Alexander's death. Five other cities can pledge support. Bring four seals home by autumn 322 BCE. The escort starts with 11 grain and 2 silver. The council accepts a return on the last season.

## Arriving from The Polis

The original start and version 1 saves retain 11 grain, 2 silver and no scouts. If you dispatch a levy from [The Polis](polis.md), its grain is added once to those 11. Each recruit saves one grain on one of the first marches, including winter and desert routes. The forecast includes that discount. The town balance remains visible in both views. Restarting the campaign also starts a fresh town.

## The roads

| ID | City | Connected cities | First gift in grain / silver |
| --- | --- | --- | --- |
| 0 | Babylon | Susa, Ecbatana, Thapsacus, Damascus | 0 / 0 |
| 1 | Susa | Babylon, Ecbatana | 1 / 4 |
| 2 | Ecbatana | Babylon, Susa, Thapsacus | 2 / 2 |
| 3 | Thapsacus | Babylon, Ecbatana, Damascus | 5 / 0 |
| 4 | Damascus | Babylon, Thapsacus, Memphis | 3 / 1 |
| 5 | Memphis | Damascus | 9 / 0 |

A march takes one season. First, optionally spend 3 silver for 4 grain. Next, pay 4 grain for the road, plus 2 on either desert route from Damascus to Babylon or Memphis in either direction. Winter, the third march, adds another 3 on every road.

If the balance falls below zero, the escort stops short. There is no tax, gift or seal. Otherwise the destination pays one silver in tax, including on a return visit. Each city outside Babylon adds its gift and seal on the first visit. A balance of exactly zero on arrival is enough to collect the gift. An illegal order consumes no time.

<details>
<summary>Try the same winter twice · spoilers</summary>

March to Susa, then Ecbatana. You have 6 grain, 10 silver and two seals. Save the campaign. Thapsacus offers 5 grain but the winter march costs 7. Leave immediately and the escort runs out of food. Reload, buy grain and make the same march. You arrive with 3 grain and finish the season with 8 grain and 8 silver. Continue through Damascus and return to Babylon with 1 grain and 11 silver.

A different winning itinerary goes through Ecbatana, Thapsacus, Damascus, Memphis and Damascus again. Buy grain for the final march to Babylon. The council receives you on the last day.
</details>

## Historical basis

[Diodorus Siculus, Library of History XVIII.2–3](https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Diodorus_Siculus/18A%2A.html#3) describes the allocation of provincial authority after Alexander's death. [Donald L. Wasson, Wars of the Diadochi](https://www.worldhistory.org/Wars_of_the_Diadochi/) gives a modern overview of the settlement and its aftermath. A satrapy was a province. The map uses cities as stops and does not draw the borders of satrapies.

The escort, gifts, council deadline, routes and seals are gameplay inventions. No ancient source describes this particular commission. Seasons are a simplified game calendar. The displayed dates do not date an actual itinerary. The Nile scenario is a separate episode and has no effect on this campaign.

## Save and replay contract

Version 1 stores only a scenario ID, a version and the ordered decisions. For example, after two marches the browser can export the following code.

```json
{"scenario":"DIA-001","version":1,"orders":[1,2]}
```

The browser slot is `diadochi.partition.v1`. A write checks the slot against the last browser save loaded or written by this tab. If another campaign is present, choose whether to load it or explicitly replace it. Web Locks serialize simultaneous saves. Browsers without Web Locks use an exclusive IndexedDB transaction for the same check and write. If neither is available, copy the portable code. Browser storage may depend on the file URL and profile. Copy the code to move between devices or when storage is blocked. Reloading the page starts a new campaign until you explicitly load a save. The code is editable and makes no authenticity claim. Restoration validates the schema and replays all orders through Blood before replacing active orders.

Each order uses bits 0–2 for the city ID and bit 3 for a purchase. The first order occupies the low nibble of the book. The ABI is `partition_replay(count: i32, book: i32) -> i32`. Six orders use at most 24 bits. The existing Nile export remains independent. Rejections are −1 for count or padding, −2 for destination, −3 for unavailable roads, −4 for funds and −5 for orders after an ending.

| Result bits | Meaning |
| --- | --- |
| 0–6 | Grain plus 16, including the shortfall on defeat |
| 7–11 | Silver |
| 12–17 | City seals by ID, with bit 0 unused |
| 18–20 | Last city reached |
| 21–23 | Seasons committed |
| 24–25 | Marching, united, starved or expired in that order |
| 26–29 | Most recent march cost in grain |

The [Bun suite](../tests/campaign.test.mjs) derives the eight roads and expected transitions independently of the WASM implementation. It checks 2,331 ongoing histories, 347 victories, 3,053 supply failures and 6,891 expired mandates. These are counts of order histories rather than win probabilities. The browser suite tests the journey above, portable restore, local reload, undo after both kinds of defeat and switching back from the Nile.
