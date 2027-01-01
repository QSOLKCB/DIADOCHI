# DIADOCHI · Roadmap

**Who shall inherit the world?** The intended campaign runs from Babylon in 323 BCE to the struggle for succession in 281 BCE. The player may change what follows the opening. The historical record stays available for comparison.

## DIA-000 — The Inheritance

Playable in [The Nile Crossing](index.html). Three orders connect an economic choice to a military outcome. Blood/WASM owns the rules. The order book supports deterministic replay and undo. An illustrated map, historical notes, independent distance checks and an offline build accompany the scenario.

## DIA-001 — The Partition

Playable in [DIADOCHI](index.html#partition) alongside The Nile Crossing. The army starts at Babylon in summer 323 BCE. Six seasons, six cities and eight roads put a price on promises of future supplies. Deliver four city seals to the council before time runs out.

- Blood/WASM resolves movement, winter costs, optional grain purchases, tax income, city gifts, starvation, victory and the deadline.
- The regional map shows legal roads and the selected march. Field notes distinguish the historical partition from the fictional commission.
- Undo, a browser save and a portable versioned order code reproduce the campaign from the beginning. The independent model checks every reachable history and continuation.
- All scenarios run offline with SVG. Browser tests record renderer evidence separately from hardware qualification.

See [the campaign guide](docs/partition.md) for the economy, source and reproducible examples.

## DIA-002 — The Polis

[The Polis](index.html) opens in Babylon before the escort’s first march. A governor has twelve real-time harvests to supply the escort while keeping at least six grain for the town.

- Build farms, timber yards, granaries and drill yards across six plots. Assign four workers and watch production at normal or triple speed. Pause to plan.
- Blood/WASM settles food, timber, capacity, training and the reserve. A single dispatch closes the visit and carries up to six grain and three recruits into the campaign.
- The town retains its balance. Replaying, reloading and undoing marches cannot repeat the transfer. New saves replay the town and the campaign together. Existing campaign codes keep the original economy.
- The [settlement guide](docs/polis.md) includes a worked example, the replay contract and verification steps.

## Next decision · DIA-003 — The Phalanx

Should the escort hold a narrow crossing or turn to meet a threat on the flank? Start with one small pausable field engagement. Give facing, cohesion and terrain visible consequences, then replay the same orders at different viewing speeds. Keep army losses and campaign settlement for The Anvil.

## Planned milestones

| Mission | Player decision | Playable milestone |
| --- | --- | --- |
| DIA-003 — The Phalanx | Hold the line or turn to protect the flank? | Command a formation in a pausable real-time engagement. Terrain, facing and cohesion affect contact. |
| DIA-004 — The Anvil | When should the cavalry commit? | Resolve a combined-arms battle and carry survivors, losses and morale into the next campaign turn. |
| DIA-005 — The Besieger | Assault the walls or wait out the defenders? | Resolve a siege using stores, engineers, relief forces and the cost of another season. |
| DIA-006 — The Usurper | Can a victorious general still be trusted? | Let pay, loyalty and legitimacy change an alliance or provoke a defection. Show the decisions that led to it. |
| DIA-007 — The Elephant | Can the line leave room for a retreat? | Model elephants, panic and friendly disruption. Replay the same charge against two deployments. |
| DIA-008 — The Successors | Which rival benefits from a truce? | Give competing courts distinct objectives, diplomacy and supply constraints on one campaign map. |
| DIA-009 — The Legacy | Where did your history diverge? | Compare a campaign chronicle with sourced events. Label counterfactual branches and uncertain dates. |
| DIA-010 — To the Strongest | What will survive your reign? | Complete a campaign, review rival outcomes and reproduce the ending from a versioned save and orders. |

## How the modes connect

A season starts from one campaign state. Entering a town or battle reserves people and stores from that state. Resolving it returns a single result with a unique event ID. Replaying the encounter must never duplicate soldiers or grain. Establish that round trip on a tiny map before expanding the world.

Keep research and tooling in their respective labs. Evaluate [candidate components](docs/sources.json) against a playable decision, offline size, memory and replay consistency before adopting them.
