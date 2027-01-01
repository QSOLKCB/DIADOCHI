# DIADOCHI · Roadmap

**Who shall inherit the world?** The intended campaign runs from Babylon in 323 BCE to the struggle for succession in 281 BCE. The player may change what follows the opening. The historical record stays available for comparison.

## DIA-000 — The Inheritance

Playable in [The Nile Crossing](index.html). Three orders connect an economic choice to a military outcome. Blood/WASM owns the rules. The order book supports deterministic replay and undo. An illustrated map, historical notes, independent distance checks and an offline build accompany the scenario.

The next milestone should answer a question the crossing leaves open. If the army spends its last grain reaching the fort, who feeds the city next season?

## Planned milestones

| Mission | Player decision | Playable milestone |
| --- | --- | --- |
| DIA-001 — The Partition | Which province can spare its grain? | Begin in Babylon. Move an army on a turn-based regional map, settle a season of income and supply, save and reproduce the next turn. |
| DIA-002 — The Polis | Build a granary or muster troops? | Place buildings and allocate workers in a real-time settlement. Return its stocks and recruits to the campaign once. |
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
