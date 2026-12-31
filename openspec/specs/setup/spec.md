# Setup Specification

## Purpose

Define how a variable main game is prepared for each legal player count, including tiles, factions, starting pieces, and the first bonus-card draft.

## Requirements

### Requirement: Bonus cards by player count
The system SHALL shuffle the 9 base bonus cards and deal a face-up row of player-count plus 3 cards. Unused cards SHALL leave the game.

#### Scenario: Four-player bonus row
- **GIVEN** a 4-player game
- **WHEN** setup deals bonus cards
- **THEN** 7 bonus cards SHALL be face up and 2 SHALL be unused

#### Scenario: Two-player bonus row
- **GIVEN** a 2-player game
- **WHEN** setup deals bonus cards
- **THEN** 5 bonus cards SHALL be face up

### Requirement: Scoring tiles
The system SHALL shuffle the 8 base scoring tiles and place 6 of them face up as rounds 6 down to 1. If the spade scoring tile would be placed in round 5 or 6, it SHALL be set aside and another tile drawn, then shuffled back. Round 6 SHALL hide the cult-bonus half of its tile.

#### Scenario: Spade tile kept out of late rounds
- **GIVEN** the next tile for round 6 is the spade scoring tile
- **WHEN** scoring tiles are placed
- **THEN** that tile SHALL NOT occupy round 5 or 6

#### Scenario: Final round has no cult bonus
- **GIVEN** scoring tiles have been placed
- **WHEN** round 6 begins
- **THEN** the cult-bonus half of the round 6 tile SHALL be inactive

### Requirement: Faction draft
The start player SHALL choose a faction first. Other players SHALL choose in clockwise order. After factions are chosen, each player SHALL receive that faction's starting resources, power split, cult advances, shipping, and spade rate.

#### Scenario: Clockwise faction picks
- **GIVEN** player A is start player in a 3-player game
- **WHEN** factions are chosen
- **THEN** A SHALL pick first, then B, then C

### Requirement: Starting dwellings
Most factions SHALL place 2 dwellings on empty home-terrain hexes. Placement SHALL go clockwise for the first dwelling, then counterclockwise for the second. Nomads SHALL place a third dwelling after every faction has placed its second. Chaos Magicians SHALL place their only dwelling after all other starting dwellings, including the Nomads' third.

#### Scenario: Chaos Magicians place last
- **GIVEN** Nomads and Chaos Magicians are both in the game
- **WHEN** starting dwellings are placed
- **THEN** the Nomads' third dwelling SHALL be placed before the Chaos Magicians' dwelling
- **AND** the Chaos Magicians' dwelling SHALL be last

#### Scenario: No terraforming during setup
- **GIVEN** a player is placing a starting dwelling
- **WHEN** the chosen hex is not already that faction's home terrain
- **THEN** the placement SHALL be rejected

### Requirement: First bonus cards
After dwellings are placed, players SHALL take bonus cards in reverse order, starting with the last player. Each leftover card SHALL receive 1 coin.

#### Scenario: Reverse bonus draft
- **GIVEN** 4 players have placed starting dwellings
- **WHEN** the first bonus cards are chosen
- **THEN** the last player SHALL choose first and the start player SHALL choose last
- **AND** each of the 3 unchosen cards SHALL hold 1 coin

### Requirement: Printed starting points
Unless a lobby option selects the 2020 map-balanced table, every faction SHALL start at 20 victory points. The first income phase of round 1 SHALL still occur after setup.

#### Scenario: Default start score
- **GIVEN** a game using printed starting points
- **WHEN** setup finishes
- **THEN** every player SHALL have 20 victory points before round 1 income
