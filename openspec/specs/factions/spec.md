# Factions Specification

## Purpose

Record the 14 base factions: home terrain, starting resources, cult starts, power split, tracks, income, upgrade costs, and abilities. Board numbers were cross-checked against terra.snellman.net.

## Requirements

### Requirement: Shared defaults
Unless a faction entry says otherwise, a faction SHALL start with 3 workers, 15 coins, 0 priests, power 5 in bowl I and 7 in bowl II, shipping 0, and spade cost 3 workers. Dwelling income SHALL be 1 worker per dwelling on the map. Trading-house income SHALL be 2/4/6/8 coins and 1/2/4/6 power for 1 to 4 trading houses. Temple income SHALL be 1/2/3 priests. Stronghold income SHALL be 2 power. Sanctuary income SHALL be 1 priest. Standard upgrade costs SHALL be dwelling 1 worker and 2 coins; trading house 2 workers and 6 coins, or 3 coins if an opponent structure is directly adjacent; temple 2 workers and 5 coins; stronghold and sanctuary as listed per faction.

#### Scenario: Default Witches start
- **GIVEN** a player chooses Witches
- **WHEN** faction setup finishes
- **THEN** that player SHALL have 3 workers, 15 coins, power 5/7/0, and Air cult 2

### Requirement: Faction table
The engine SHALL implement the following faction data.

| Faction | Home | Start workers / coins / priests | Power I/II | Cult start | Notes |
| --- | --- | --- | --- | --- | --- |
| Fakirs | Desert | 3 / 15 / 0 | 7 / 5 | Fire 1, Air 1 | No shipping. One spade upgrade only, to 2 workers. Stronghold costs 4 workers 10 coins and pays 1 priest. Carpet flight. |
| Nomads | Desert | 2 / 15 / 0 | 5 / 7 | Fire 1, Earth 1 | Three starting dwellings. Trading-house coins 2/4/7/11 and power 1/2/3/4. Stronghold 4 workers 8 coins. Sandstorm. |
| Chaos Magicians | Wasteland | 4 / 15 / 0 | 5 / 7 | Fire 2 | One starting dwelling. Stronghold 4 workers 4 coins and pays 2 workers. Sanctuary 4 workers 8 coins. Two favor tiles per temple or sanctuary. |
| Giants | Wasteland | 3 / 15 / 0 | 5 / 7 | Fire 1, Air 1 | Always 2 spades. Stronghold pays 4 power. |
| Swarmlings | Lakes | 8 / 20 / 0 | 3 / 9 | all cults 1 | Higher build costs and income. Towns give 3 workers. Sanctuary pays 2 priests. |
| Mermaids | Lakes | 3 / 15 / 0 | 3 / 9 | Water 2 | Shipping starts at 1 and can reach 5. Stronghold pays 4 power. Sanctuary 4 workers 8 coins. |
| Dwarves | Mountains | 3 / 15 / 0 | 5 / 7 | Earth 2 | No shipping. Trading-house coins 3/5/7/10. Tunneling. |
| Engineers | Mountains | 2 / 10 / 0 | 3 / 9 | none | Cheaper builds, weaker dwelling income, temple power, bridge action. |
| Halflings | Plains | 3 / 15 / 0 | 3 / 9 | Earth 1, Air 1 | 1 point per spade. Spade upgrade costs 2 workers, 1 coin, 1 priest. Stronghold 4 workers 8 coins. |
| Cultists | Plains | 3 / 15 / 0 | 5 / 7 | Fire 1, Earth 1 | Cult step or 1 power from leech decisions. Stronghold 4 workers 8 coins and 7 points. Sanctuary 4 workers 8 coins. |
| Alchemists | Swamp | 3 / 15 / 0 | 5 / 7 | Fire 1, Water 1 | Point-coin trades. Trading-house coins 2/4/7/11 and power 1/2/3/4. Stronghold pays 6 coins, not power. |
| Darklings | Swamp | 1 / 15 / 1 | 5 / 7 | Water 1, Earth 1 | Priests buy spades. No spade track. Sanctuary 4 workers 10 coins and 2 priests. |
| Auren | Forest | 3 / 15 / 0 | 5 / 7 | Water 1, Air 1 | No start ability. Sanctuary 4 workers 8 coins. Stronghold gives a favor tile and a 2-step cult action. |
| Witches | Forest | 3 / 15 / 0 | 5 / 7 | Air 2 | 5 extra points per town. Stronghold gives Witches' Ride. |

Standard stronghold and sanctuary cost is 4 workers and 6 coins unless the table says otherwise.

#### Scenario: Darklings start with a priest
- **GIVEN** a player chooses Darklings
- **WHEN** faction setup finishes
- **THEN** that player SHALL have 1 worker, 15 coins, and 1 priest

### Requirement: Swarmlings and Engineers costs
Swarmlings SHALL pay dwelling 2 workers 3 coins; trading house 3 workers 7 coins, or 4 coins if adjacent to an opponent; temple 3 workers 6 coins; stronghold and sanctuary 5 workers 8 coins. Swarmling dwelling income SHALL be 2 workers with no dwellings on the map, then +1 per dwelling. Swarmling trading houses SHALL pay 2/4/6/9 coins and 2/4/6/8 power. Engineers SHALL pay dwelling 1 worker 1 coin; trading house 1 worker 5 coins, or 2 coins if adjacent; temple 1 worker 4 coins; stronghold and sanctuary 3 workers 6 coins. Engineer dwelling income SHALL be 0/1/2/2/3/4/4/5/6 for 0 to 8 dwellings. Engineer temples SHALL pay 1/1/2 priests, and the second temple SHALL also pay 5 power.

#### Scenario: Swarmling dwelling cost
- **GIVEN** Swarmlings with enough resources
- **WHEN** they build a dwelling
- **THEN** they SHALL pay 2 workers and 3 coins

### Requirement: Shipping rewards
Most shipping factions SHALL score 2, 3, then 4 points for shipping steps 1 to 3. Mermaids SHALL score 2, 3, 4, then 5 for steps 2 to 5, having started at 1.

#### Scenario: First shipping step
- **GIVEN** Witches at shipping 0
- **WHEN** they advance shipping
- **THEN** they SHALL gain 2 victory points

### Requirement: Faction abilities
The engine SHALL enforce these abilities.

- Auren: no start ability. Stronghold: take one favor tile, then once per round advance 2 steps on one cult track.
- Witches: +5 points per town. Stronghold: once per round, place a free dwelling on any empty Forest hex that was Forest at the start of the action, ignoring adjacency.
- Alchemists: on their turn, trade 1 point for 1 coin or 2 coins for 1 point. Stronghold: gain 12 power once, then 2 power for each spade gained.
- Darklings: pay 1 priest per spade and score 2 points per priest spent this way. Stronghold: once, convert up to 3 workers into priests.
- Halflings: +1 point per spade used. Stronghold: gain 3 spades at once, usable on several hexes, with at most one dwelling.
- Mermaids: may ignore one river hex when founding a town, placing the town tile on that river. Stronghold: free shipping step and its points.
- Swarmlings: +3 workers per town. Stronghold: once per round, upgrade a dwelling to a trading house for free.
- Chaos Magicians: two favor tiles per temple or sanctuary. Stronghold: once per round, take two actions in a row.
- Giants: always 2 spades. Stronghold: once per round, 2 free spades to turn one reachable hex into Wasteland and optionally build.
- Cultists: if at least one opponent takes power from their build or upgrade, advance 1 cult step; if every eligible opponent refuses, gain 1 power; if nobody could take power, gain nothing.
- Fakirs: carpet flight skips one hex for 1 priest and 4 points, only when needed, during transform-and-build. Stronghold: skip up to two hexes. Area scoring treats carpet-reachable structures as connected.
- Nomads: third starting dwelling. Stronghold: once per round, turn a directly adjacent land hex into Desert with no spade, then optionally build. Bridges and shipping do not extend this.
- Engineers: as an action, build a bridge for 2 workers. Stronghold: when passing, 3 points per bridge that joins two of their structures.
- Dwarves: tunneling skips one hex for 2 workers and 4 points, only when needed. Stronghold: tunneling costs 1 worker. Area scoring treats tunnel-reachable structures as connected.

#### Scenario: Cultists gain a cult step
- **GIVEN** Cultists build next to an opponent who accepts the offered power
- **WHEN** leech decisions finish
- **THEN** Cultists SHALL advance 1 step on a cult of their choice

#### Scenario: Witches ride needs existing Forest
- **GIVEN** Witches have a stronghold and a reachable non-Forest hex
- **WHEN** they try to use Witches' Ride on that hex after transforming it to Forest in the same action
- **THEN** the action SHALL be rejected
