# Factions Specification

## Purpose

Record the 14 base factions with exact start state, costs, and income arrays. Board numbers were cross-checked against jsnell/terra-mystica faction modules and the current Feuerland English rulebook appendix.

## Requirements

### Requirement: Shared defaults
Unless the faction table says otherwise, a faction SHALL use the default start, costs, and income arrays listed in the faction data section. Dwelling income SHALL include the base worker, so 0 to 8 dwellings pay 1, 2, 3, 4, 5, 6, 7, 8, 8 workers.

#### Scenario: Default Witches start
- **GIVEN** a player chooses Witches
- **WHEN** faction setup finishes
- **THEN** that player SHALL have 3 workers, 15 coins, 0 priests, power 5/7/0, shipping 0, and Air 2

### Requirement: Faction table
The engine SHALL implement every start value, cost, and income array in the faction data section.

#### Scenario Outline: Faction start state
- **GIVEN** a player chooses `<faction>`
- **WHEN** faction setup finishes and no dwelling has been placed yet
- **THEN** workers, coins, priests, bowls, cults, and shipping SHALL match the faction table
- **AND** dwelling income SHALL equal the table value for 0 dwellings

Examples:
| faction |
| Fakirs |
| Nomads |
| Chaos Magicians |
| Giants |
| Swarmlings |
| Mermaids |
| Dwarves |
| Engineers |
| Halflings |
| Cultists |
| Alchemists |
| Darklings |
| Auren |
| Witches |

#### Scenario Outline: Faction costs and income arrays
- **GIVEN** `<faction>` is in play with the structures named by the table
- **WHEN** a legal build or upgrade is paid, or income is counted
- **THEN** the cost and the income arrays SHALL match the faction table exactly

Examples:
| faction |
| Fakirs |
| Nomads |
| Chaos Magicians |
| Giants |
| Swarmlings |
| Mermaids |
| Dwarves |
| Engineers |
| Halflings |
| Cultists |
| Alchemists |
| Darklings |
| Auren |
| Witches |

### Requirement: Swarmlings trading house cost
Swarmlings SHALL pay 3 workers and 8 coins to upgrade a dwelling to a trading house, or 4 coins when an opponent structure is directly adjacent.

#### Scenario: Swarmlings full trading-house price
- **GIVEN** a Swarmlings dwelling with no adjacent opponent structure
- **WHEN** Swarmlings upgrade it to a trading house
- **THEN** they SHALL pay 3 workers and 8 coins

#### Scenario: Swarmlings neighbor trading-house price
- **GIVEN** a Swarmlings dwelling directly adjacent to an opponent structure
- **WHEN** Swarmlings upgrade it to a trading house
- **THEN** they SHALL pay 3 workers and 4 coins

### Requirement: Engineers trading house cost
Engineers SHALL pay 1 worker and 4 coins to upgrade a dwelling to a trading house, or 2 coins when an opponent structure is directly adjacent.

#### Scenario: Engineers full trading-house price
- **GIVEN** an Engineers dwelling with no adjacent opponent structure
- **WHEN** Engineers upgrade it to a trading house
- **THEN** they SHALL pay 1 worker and 4 coins

#### Scenario: Engineers neighbor trading-house price
- **GIVEN** an Engineers dwelling directly adjacent to an opponent structure
- **WHEN** Engineers upgrade it to a trading house
- **THEN** they SHALL pay 1 worker and 2 coins

### Requirement: Swarmlings stronghold income
A built Swarmlings stronghold SHALL grant 4 power during income.

#### Scenario: Swarmlings stronghold pays 4 power
- **GIVEN** Swarmlings have built their stronghold
- **WHEN** income is paid
- **THEN** the stronghold SHALL grant 4 power

### Requirement: Shipping rewards
Shipping factions other than Mermaids SHALL score 2, 3, then 4 points for shipping steps 1, 2, and 3. Mermaids SHALL score 2, 3, 4, then 5 for steps 2, 3, 4, and 5.

#### Scenario: First shipping step
- **GIVEN** Witches at shipping 0
- **WHEN** they advance shipping
- **THEN** they SHALL gain 2 victory points

### Requirement: Faction abilities
The engine SHALL enforce every faction ability in the faction data section, including the exact costs and rewards written there.

#### Scenario: Cultists gain a cult step
- **GIVEN** Cultists build next to an opponent who accepts the offered power
- **WHEN** leech decisions finish
- **THEN** Cultists SHALL advance 1 step on a cult of their choice

#### Scenario: Witches ride needs existing Forest
- **GIVEN** Witches have a stronghold and an empty hex that is not Forest
- **WHEN** they try to use Witches' Ride on that hex
- **THEN** the action SHALL be rejected
- **AND** the Ride SHALL NOT transform the hex

#### Scenario: Alchemists trade off turn
- **GIVEN** it is another player's action and Alchemists have 2 coins
- **WHEN** Alchemists trade those 2 coins for 1 victory point
- **THEN** the trade SHALL succeed

#### Scenario: Halflings stronghold dwelling on a later hex
- **GIVEN** Halflings build their stronghold and use the 3 spades on two hexes, the second of which becomes Plains
- **WHEN** they build a dwelling on the second hex in the same action
- **THEN** the dwelling SHALL be placed

#### Scenario: Darklings ordination only with the stronghold
- **GIVEN** Darklings built their stronghold in an earlier turn without converting workers
- **WHEN** they try to convert workers into priests with the stronghold ability
- **THEN** the conversion SHALL be rejected

#### Scenario: Engineers build two bridges in one round
- **GIVEN** Engineers have 4 workers and two legal bridge sites
- **WHEN** they take the 2-worker bridge action twice in the same round
- **THEN** both bridges SHALL be built

#### Scenario: Chaos Magicians double turn may pass
- **GIVEN** Chaos Magicians have built their stronghold and have not used the double turn this round
- **WHEN** they use the double turn and choose pass as the second action
- **THEN** the pass SHALL be legal

#### Scenario: Sandstorm is not a spade
- **GIVEN** Nomads have a stronghold and the current scoring tile awards 2 points per spade
- **WHEN** Nomads use Sandstorm to change one hex sharing an edge with their structure to Desert
- **THEN** the change SHALL count as 0 spades
- **AND** the spade scoring tile SHALL award 0 points
- **AND** the same non-spade change SHALL award Halflings 0 points and post-stronghold Alchemists 0 power

## Faction data

Default start: 3 workers, 15 coins, 0 priests, bowls 5/7/0, shipping 0, spade price 3 workers. Default dwelling income for 0 to 8 dwellings: 1, 2, 3, 4, 5, 6, 7, 8, 8. Default trading-house income for 1 to 4 trading houses: 2/4/6/8 coins and 1/2/4/6 power. Default temple income: 1/2/3 priests. Default stronghold income: 2 power. Default sanctuary income: 1 priest. Default costs: dwelling 1 worker and 2 coins; trading house 2 workers and 6 coins, or 3 coins with an adjacent opponent; temple 2 workers and 5 coins; stronghold 4 workers and 6 coins; sanctuary 4 workers and 6 coins.

Trading-house coin costs below are full price / neighbor price. Income arrays start at 0 structures.

| Faction | Home | W/C/P | Bowls | Cults | Ship | Dwelling income | Trading-house coins | Trading-house power | Temple priests | Stronghold income | Sanctuary income | Dwelling cost | Trading house | Temple | Stronghold | Sanctuary |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Fakirs | Desert | 3/15/0 | 7/5/0 | Fire 1, Air 1 | none | 1,2,3,4,5,6,7,8,8 | 0,2,4,6,8 | 0,1,2,4,6 | 0,1,2,3 | 1 priest | 1 priest | 1W 2C | 2W 6/3C | 2W 5C | 4W 10C | 4W 6C |
| Nomads | Desert | 2/15/0 | 5/7/0 | Fire 1, Earth 1 | 0-3 | 1,2,3,4,5,6,7,8,8 | 0,2,4,7,11 | 0,1,2,3,4 | 0,1,2,3 | 2 power | 1 priest | 1W 2C | 2W 6/3C | 2W 5C | 4W 8C | 4W 6C |
| Chaos Magicians | Wasteland | 4/15/0 | 5/7/0 | Fire 2 | 0-3 | 1,2,3,4,5,6,7,8,8 | 0,2,4,6,8 | 0,1,2,4,6 | 0,1,2,3 | 2 workers | 1 priest | 1W 2C | 2W 6/3C | 2W 5C | 4W 4C | 4W 8C |
| Giants | Wasteland | 3/15/0 | 5/7/0 | Fire 1, Air 1 | 0-3 | 1,2,3,4,5,6,7,8,8 | 0,2,4,6,8 | 0,1,2,4,6 | 0,1,2,3 | 4 power | 1 priest | 1W 2C | 2W 6/3C | 2W 5C | 4W 6C | 4W 6C |
| Swarmlings | Lakes | 8/20/0 | 3/9/0 | Fire 1, Water 1, Earth 1, Air 1 | 0-3 | 2,3,4,5,6,7,8,9,9 | 0,2,4,6,9 | 0,2,4,6,8 | 0,1,2,3 | 4 power | 2 priests | 2W 3C | 3W 8/4C | 3W 6C | 5W 8C | 5W 8C |
| Mermaids | Lakes | 3/15/0 | 3/9/0 | Water 2 | 1-5 | 1,2,3,4,5,6,7,8,8 | 0,2,4,6,8 | 0,1,2,4,6 | 0,1,2,3 | 4 power | 1 priest | 1W 2C | 2W 6/3C | 2W 5C | 4W 6C | 4W 8C |
| Dwarves | Mountains | 3/15/0 | 5/7/0 | Earth 2 | none | 1,2,3,4,5,6,7,8,8 | 0,3,5,7,10 | 0,1,2,4,6 | 0,1,2,3 | 2 power | 1 priest | 1W 2C | 2W 6/3C | 2W 5C | 4W 6C | 4W 6C |
| Engineers | Mountains | 2/10/0 | 3/9/0 | none | 0-3 | 0,1,2,2,3,4,4,5,6 | 0,2,4,6,8 | 0,1,2,4,6 | 0,1,1,2 | 2 power | 1 priest | 1W 1C | 1W 4/2C | 1W 4C | 3W 6C | 3W 6C |
| Halflings | Plains | 3/15/0 | 3/9/0 | Earth 1, Air 1 | 0-3 | 1,2,3,4,5,6,7,8,8 | 0,2,4,6,8 | 0,1,2,4,6 | 0,1,2,3 | 2 power | 1 priest | 1W 2C | 2W 6/3C | 2W 5C | 4W 8C | 4W 6C |
| Cultists | Plains | 3/15/0 | 5/7/0 | Fire 1, Earth 1 | 0-3 | 1,2,3,4,5,6,7,8,8 | 0,2,4,6,8 | 0,1,2,4,6 | 0,1,2,3 | 2 power | 1 priest | 1W 2C | 2W 6/3C | 2W 5C | 4W 8C | 4W 8C |
| Alchemists | Swamp | 3/15/0 | 5/7/0 | Fire 1, Water 1 | 0-3 | 1,2,3,4,5,6,7,8,8 | 0,2,4,7,11 | 0,1,2,3,4 | 0,1,2,3 | 6 coins | 1 priest | 1W 2C | 2W 6/3C | 2W 5C | 4W 6C | 4W 6C |
| Darklings | Swamp | 1/15/1 | 5/7/0 | Water 1, Earth 1 | 0-3 | 1,2,3,4,5,6,7,8,8 | 0,2,4,6,8 | 0,1,2,4,6 | 0,1,2,3 | 2 power | 2 priests | 1W 2C | 2W 6/3C | 2W 5C | 4W 6C | 4W 10C |
| Auren | Forest | 3/15/0 | 5/7/0 | Water 1, Air 1 | 0-3 | 1,2,3,4,5,6,7,8,8 | 0,2,4,6,8 | 0,1,2,4,6 | 0,1,2,3 | 2 power | 1 priest | 1W 2C | 2W 6/3C | 2W 5C | 4W 6C | 4W 8C |
| Witches | Forest | 3/15/0 | 5/7/0 | Air 2 | 0-3 | 1,2,3,4,5,6,7,8,8 | 0,2,4,6,8 | 0,1,2,4,6 | 0,1,2,3 | 2 power | 1 priest | 1W 2C | 2W 6/3C | 2W 5C | 4W 6C | 4W 6C |

Engineers' second temple also grants 5 power income. Darklings sanctuary costs 4 workers / 10 coins; income 2 priests. Fakirs may improve the spade price only once, from 3 workers to 2. Halflings pay 2 workers, 1 coin, and 1 priest to improve the spade price. Darklings have no spade-price track.

Abilities:

- Auren: no starting ability. Stronghold: take 1 favor tile, then once per round advance 2 steps on one cult track.
- Witches: +5 points per town. Stronghold: once per round, place a free dwelling on any empty Forest hex that was Forest at the start of the action, ignoring adjacency.
- Alchemists: may exchange points and coins in either direction whenever they choose, including off turn. One point buys one coin; two coins buy one point. Stronghold: gain 12 power once, then 2 power for each spade actually used to terraform when `spadeReward` is `used`.
- Darklings: pay 1 priest per spade and score 2 points for each such priest. Stronghold: at the moment it is built, convert up to 3 workers into priests. This cannot be done in a later turn.
- Halflings: +1 point for each spade actually used to terraform when `spadeReward` is `used`. Stronghold: gain 3 spades at once, usable on several hexes, with at most one dwelling. The dwelling may go on any hex transformed with those spades.
- Mermaids: may ignore one river hex when founding a town, placing the town tile on that river. The rulebook only says the player decides if and when to use this. Snellman towns.pm and commands.pm, and the BoardGameGeek FAQ, restrict it to the Mermaids' own turn and forbid a river that already touches one of their towns. After that town exists, the two sides count as connected for growing it. Stronghold: free shipping step and its points.
- Swarmlings: +3 workers per town. Stronghold: once per round, upgrade a dwelling to a trading house for free.
- Chaos Magicians: 2 favor tiles per temple or sanctuary. Stronghold: once per round, take two actions in a row. Either action MAY be passing.
- Giants: always pay 2 spades to change a hex to Wasteland. A single cult-bonus spade is forfeited. Stronghold: once per round, 2 free spades to turn one reachable hex into Wasteland and optionally build.
- Cultists: if at least one opponent takes power from their build or upgrade, advance 1 cult step; if every eligible opponent refuses, gain 1 power; if nobody could take power, gain nothing.
- Fakirs: carpet flight skips 1 hex, only when needed. It costs 1 priest and awards 4 victory points. Stronghold: skip up to 2 hexes. Area scoring treats carpet-reachable structures as connected, with no priest cost.
- Nomads: third starting dwelling. Stronghold: once per round, turn a land hex that shares an edge with one of their structures into Desert. This is not a spade. Bridges and shipping do not extend it, so this is narrower than direct adjacency in the map spec.
- Engineers: bridge action for 2 workers, any number of times per round, up to 3 bridges. Stronghold: when passing, 3 points per bridge joining two of their structures.
- Dwarves: tunneling skips 1 hex, only when needed. It costs 2 workers and awards 4 victory points. Stronghold: tunneling costs 1 worker. Area scoring treats tunnel-reachable structures as connected, with no worker cost.

