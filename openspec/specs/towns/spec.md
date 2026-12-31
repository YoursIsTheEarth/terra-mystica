# Towns Specification

## Purpose

Define when a town is founded, how town tiles and keys work, and how towns grow or merge.

## Requirements

### Requirement: Founding conditions
A town SHALL be founded automatically when at least 4 of a player's structures are directly adjacent and their combined power value is at least 7. If a sanctuary is in that group, 3 structures SHALL suffice. The Fire 2 favor tile SHALL lower the power need to 6. A bridge SHALL count as direct adjacency for this check.

#### Scenario: Four dwellings are not enough
- **GIVEN** 4 directly adjacent dwellings with total power 4
- **WHEN** town founding is checked
- **THEN** no town SHALL be founded

#### Scenario: Sanctuary lowers the structure count
- **GIVEN** a sanctuary and two trading houses directly adjacent, total power 7
- **WHEN** town founding is checked
- **THEN** a town SHALL be founded

#### Scenario: Bridge completes a town
- **GIVEN** a player has a trading house on A1, a trading house on A2, a dwelling on B1, and a trading house on D1
- **AND** A1, A2, and B1 are directly adjacent, D1 is not directly adjacent to them, and no bridge is on B1-D1
- **WHEN** that player builds a bridge on B1-D1
- **THEN** the four structures SHALL have power 2+2+1+2 = 7
- **AND** a town SHALL be founded

### Requirement: Town tiles can run out
The base game has 10 town tiles. If no town tile remains, a new town SHALL NOT be founded and no key SHALL be granted. Snellman founds a town only while a tile remains. A 2013 publisher ruling says no town forms if no tile can be taken.

#### Scenario: Eleventh town blocked
- **GIVEN** all 10 base town tiles have been taken
- **WHEN** a player meets the structure and power conditions for another town
- **THEN** no new town SHALL be founded

### Requirement: Town membership
Every structure directly adjacent to the founding group SHALL join that town. A new structure built next to an existing town SHALL enlarge that town and SHALL NOT found a second town. If a build joins two towns, both towns SHALL keep their tiles and keys.

#### Scenario: Expansion does not create a new town
- **GIVEN** a player already has a town
- **WHEN** a new dwelling is built directly adjacent to that town
- **THEN** the dwelling SHALL join the existing town
- **AND** no new town tile SHALL be taken

### Requirement: Mermaids river skip
Mermaids MAY ignore one river hex when founding a town, and SHALL place the town tile on that river. The river SHALL still count as river for other adjacency. Founding SHALL happen only on the Mermaids' turn, and SHALL NOT use a river that already touches one of their towns. After that town exists, the two sides SHALL count as connected for growing it.

#### Scenario: Mermaid town across a river
- **GIVEN** Mermaids have structures on both sides of one river hex and the groups together meet town rules if the river is ignored
- **WHEN** Mermaids choose to found that town on their turn
- **THEN** a town SHALL be founded and the town tile SHALL sit on the river hex
- **AND** a later Mermaid structure built next to either side SHALL join that same town

### Requirement: Keys
Each founded town that receives a town tile SHALL grant one key. Each key SHALL allow one cult marker to enter space 10.

#### Scenario: Key unlocks space 10
- **GIVEN** a player founds a first town while on Earth 9
- **WHEN** the player then advances Earth by 1
- **THEN** the marker MAY move to 10 if no other player already holds Earth 10

## Source notes

- Town cap: snellman `towns.pm` lines 77-83 found a town only while a town tile remains. RulesPal relays a 2013 publisher ruling: if no town tile can be taken, no town is formed. https://www.rulespal.com/terra-mystica/faq/town-tile-repeat-none-left
- Mermaid limits: the rulebook says only that the Mermaids decide if and when to skip a river. Snellman `towns.pm` lines 89-96 and `commands.pm` lines 1283-1288, plus the BoardGameGeek FAQ, limit the founding to the Mermaids' turn and reject a river that already touches one of their towns.
- Mermaid growth: snellman `map.pm` lines 281-282 treat the skipped river as adjacency for the Mermaids' own buildings.
