# Buildings Specification

## Purpose

Define structure types, upgrade paths, costs, income, and power values.

## Requirements

### Requirement: Upgrade paths
A dwelling SHALL upgrade only to a trading house. A trading house SHALL upgrade to a stronghold or a temple. A temple SHALL upgrade to a sanctuary. Each player SHALL build at most one stronghold and one sanctuary.

#### Scenario: Dwelling cannot skip to a temple
- **GIVEN** a dwelling on the map
- **WHEN** the owner tries to upgrade it directly to a temple
- **THEN** the upgrade SHALL be rejected

### Requirement: Piece return and income
When a structure is upgraded, the old piece SHALL return to the faction board and the new piece SHALL occupy the same hex. Income SHALL follow uncovered faction-board spaces. Returning a dwelling covers one worker of dwelling income, but the base worker remains.

#### Scenario: Trading house reduces dwelling income
- **GIVEN** a default faction with 3 dwellings and dwelling income of 4 workers
- **WHEN** one dwelling is upgraded to a trading house
- **THEN** dwelling income SHALL become 3 workers

### Requirement: Trading house discount
A trading house SHALL cost the lower coin price only if at least one opponent structure is directly adjacent to the dwelling being upgraded. Own structures and shipping SHALL NOT grant the discount. Default prices are 6 coins, or 3 with a neighbor. Swarmlings pay 8, or 4 with a neighbor. Engineers pay 4, or 2 with a neighbor.

#### Scenario: Adjacent opponent cheapens the upgrade
- **GIVEN** a default-faction dwelling directly adjacent to an opponent temple
- **WHEN** the owner upgrades that dwelling to a trading house
- **THEN** the coin cost SHALL be 3

### Requirement: Power values
Dwellings SHALL have power value 1. Trading houses and temples SHALL have power value 2. Strongholds and sanctuaries SHALL have power value 3.

#### Scenario: Stronghold power value
- **GIVEN** a stronghold on the map
- **WHEN** power value is read
- **THEN** the value SHALL be 3

### Requirement: Favor tiles from sacred buildings
Building a temple or sanctuary SHALL grant favor tiles: one for most factions, two for Chaos Magicians. The player SHALL NOT take a favor-tile type already held.

#### Scenario: Chaos Magicians take two tiles
- **GIVEN** Chaos Magicians upgrade a trading house to a temple
- **WHEN** favor tiles are awarded
- **THEN** they SHALL take 2 different available favor-tile types

#### Scenario: Chaos Magicians cannot take the same favor twice
- **GIVEN** Chaos Magicians already hold the Fire +3 favor tile and build a temple
- **WHEN** they try to take a second Fire +3 tile
- **THEN** that choice SHALL be rejected

### Requirement: Round scoring for builds
If the current scoring tile names dwellings, trading houses, strongholds, or sanctuaries, the matching build or upgrade SHALL award that tile's points immediately.

#### Scenario: Dwelling scoring round
- **GIVEN** the current scoring tile awards 2 points per dwelling
- **WHEN** a player builds a dwelling
- **THEN** that player SHALL gain 2 victory points
