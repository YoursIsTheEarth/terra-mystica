# Game Overview Specification

## Purpose

Define the Terra Mystica base game as a 2-to-5 player contest of terrain conversion, building, cult influence, and scoring, and list the components the digital table must represent.

## Requirements

### Requirement: Player count and goal
The system SHALL support 2 to 5 players. Each player SHALL control exactly one of the 14 base factions. The winner SHALL be the player with the most victory points after six rounds and final scoring.

#### Scenario: Valid table size
- **GIVEN** a new game lobby
- **WHEN** 4 players join and the game starts
- **THEN** the game SHALL begin with 4 seats and 4 distinct factions

#### Scenario: Reject too many players
- **GIVEN** a new game lobby
- **WHEN** a sixth player tries to join
- **THEN** the join SHALL be rejected

### Requirement: Home terrain
Each faction SHALL have one home terrain: Plains, Swamp, Lakes, Forest, Mountains, Wasteland, or Desert. A faction SHALL place structures only on its home terrain. Two factions in the same game SHALL NOT share a home terrain.

#### Scenario: Shared terrain rejected
- **GIVEN** one player has already chosen Witches, whose home is Forest
- **WHEN** another player tries to choose Auren, whose home is also Forest
- **THEN** the choice SHALL be rejected

### Requirement: Core resources
The system SHALL track workers, coins, priests, power, and victory points for each player. Workers and coins MAY be treated as unlimited in supply. Each player SHALL have at most 7 priests.

#### Scenario: Priest supply is limited
- **GIVEN** a player already has all 7 priests in hand or on the cult board
- **WHEN** that player would gain another priest
- **THEN** the extra priest SHALL NOT be gained

### Requirement: Structure set
Each faction color SHALL have 8 dwellings, 4 trading houses, 3 temples, 1 stronghold, 1 sanctuary, 7 priests, and 3 bridges. A player SHALL NOT place more pieces of a type than that color owns.

#### Scenario: Ninth dwelling blocked
- **GIVEN** a player already has 8 dwellings on the map
- **WHEN** that player tries to build another dwelling
- **THEN** the build SHALL be rejected

### Requirement: Shared components
The default table SHALL include the base map, the cult board, 6 power actions, 12 favor-tile types, 9 bonus cards, 8 scoring tiles, and 10 town tiles. The temple scoring tile, shipping bonus card, and 4 Essen promo town tiles SHALL be optional modules, off by default.

#### Scenario: Base tile counts
- **GIVEN** a new base-game setup
- **WHEN** scoring tiles, bonus cards, and town tiles are prepared
- **THEN** the game SHALL use 8 scoring tiles, 9 bonus cards, and 10 town tiles

### Requirement: Open information
After setup, the system SHALL treat the board, resources, tiles, and scores as public. The only hidden value SHALL be the unused remainder of a shuffle before those pieces are revealed.

#### Scenario: Opponent resources visible
- **GIVEN** a game in progress
- **WHEN** any seated player requests the current state
- **THEN** the response SHALL include every player's workers, coins, priests, power bowls, cult positions, and victory points
