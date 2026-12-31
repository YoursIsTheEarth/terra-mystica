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
- **GIVEN** a player has 3 directly adjacent structures on one side of a river and 1 structure on the far side, total power at least 7
- **WHEN** that player builds a bridge joining those groups
- **THEN** a town SHALL be founded

### Requirement: Town tiles can run out
The base game has 10 town tiles. If a town would be founded and no town tile remains, the town SHALL NOT be founded and no key SHALL be granted. The printed rulebook caps towns at the number of town tiles.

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
Mermaids MAY ignore one river hex when founding a town, and SHALL place the town tile on that river. The river SHALL still count as river for other adjacency. The BoardGameGeek FAQ, citing designer answers, says Mermaids found such a town only on their own turn and SHALL NOT use a river that already touches one of their existing towns.

#### Scenario: Mermaid town across a river
- **GIVEN** Mermaids have structures on both sides of one river hex and the groups together meet town rules if the river is ignored
- **WHEN** Mermaids choose to found that town on their turn
- **THEN** a town SHALL be founded and the town tile SHALL sit on the river hex

### Requirement: Keys
Each founded town that receives a town tile SHALL grant one key. Each key SHALL allow one cult marker to enter space 10.

#### Scenario: Key unlocks space 10
- **GIVEN** a player founds a first town while on Earth 9
- **WHEN** the player then advances Earth by 1
- **THEN** the marker MAY move to 10 if no other player already holds Earth 10
