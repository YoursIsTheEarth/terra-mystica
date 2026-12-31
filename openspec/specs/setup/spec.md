# Setup Specification

## Purpose

Define how a variable main game is prepared for each legal player count, including tiles, factions, starting pieces, starting points, and the first bonus-card draft.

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
The start player SHALL choose a faction first. Other players SHALL choose in clockwise order. After factions are chosen, each player SHALL receive that faction's starting resources, power split, cult advances, shipping, spade rate, and starting victory points from the active preset.

#### Scenario: Clockwise faction picks
- **GIVEN** player A is start player in a 3-player game
- **WHEN** factions are chosen
- **THEN** A SHALL pick first, then B, then C

### Requirement: Starting dwellings
Most factions SHALL place two opening dwellings on empty home terrain. The first placement SHALL proceed clockwise from the start player. The second placement SHALL proceed counterclockwise from the last player. Nomads SHALL place their third dwelling after every second dwelling. Chaos Magicians SHALL place their single dwelling after every other opening dwelling.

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

### Requirement: Starting victory point presets
Starting victory points SHALL use the `current-rulebook` preset by default (p.6, p.20): Fakirs 30; Auren, Alchemists, and Giants 25; Darklings, Cultists, and Engineers 15; all other base factions 20. The `original-2012` option SHALL start every faction at 20. The intro setup SHALL use 20.

#### Scenario: Default current-rulebook start
- **GIVEN** a game using the default starting-point preset
- **WHEN** setup finishes for Fakirs and Engineers
- **THEN** Fakirs SHALL have 30 victory points and Engineers SHALL have 15

#### Scenario: Original 2012 start
- **GIVEN** a game using the original-2012 preset
- **WHEN** setup finishes
- **THEN** every faction SHALL have 20 victory points

### Requirement: Fixed intro setup option
The engine SHALL offer the fixed intro setup from rulebook p.4-6 as an option. Factions, starting dwellings, scoring tiles, and bonus cards SHALL be those in the intro setup data section. Starting victory points SHALL be 20. Play SHALL begin with the first bonus-card choice, last seat first. The variable main game SHALL remain the default.

#### Scenario: Intro setup uses flat 20
- **GIVEN** a 4-player game with the intro setup option
- **WHEN** setup finishes
- **THEN** the factions SHALL be Witches, Nomads, Halflings, and Mermaids
- **AND** every faction SHALL start at 20 victory points

#### Scenario: Intro dwellings are placed
- **GIVEN** a 4-player game with the intro setup option
- **WHEN** the game is created
- **THEN** Witches SHALL have dwellings on E9 and F4, and Nomads on D3, E8, and I7
- **AND** Halflings SHALL have dwellings on E6 and F5, and Mermaids on D5 and E4
- **AND** no player SHALL be asked to place a dwelling

#### Scenario: Intro scoring tiles and bonus cards
- **GIVEN** a 2-player game with the intro setup option
- **WHEN** the game is created
- **THEN** the scoring tiles for rounds 1 to 6 SHALL be SCORE5, SCORE7, SCORE1, SCORE6, SCORE4, and SCORE8
- **AND** the bonus cards SHALL be BON1, BON3, BON4, BON5, and BON6

### Requirement: Two-player printed rules
A 2-player game SHALL use the printed rules only. The engine SHALL NOT add dummy cult markers.

#### Scenario: Two players have no dummy markers
- **GIVEN** a 2-player game
- **WHEN** cult markers are placed
- **THEN** only the two player markers SHALL be on each cult track

## Intro setup data

Transcribed from the board diagrams on pages 5 and 6 of the Feuerland English rulebook. Seats follow the faction order listed. Every hex is that faction's home terrain on the base map.

| Players | Factions and starting dwellings | Bonus cards |
| --- | --- | --- |
| 2 | Witches C3, F4; Nomads E8, F3, I7 | BON1, BON3, BON4, BON5, BON6 |
| 3 | Witches E9, F4; Nomads F3, G4, I7; Alchemists E5, G5 | BON1, BON3, BON4, BON5, BON6, BON8 |
| 4 | Witches E9, F4; Nomads D3, E8, I7; Halflings E6, F5; Mermaids D5, E4 | BON1, BON2, BON3, BON4, BON5, BON6, BON8 |
| 5 | Witches C3, E9; Nomads A5, D3, I7; Halflings E6, F5; Mermaids E4, H4; Giants D4, D7 | BON1, BON2, BON3, BON4, BON5, BON6, BON8, BON9 |

Scoring tiles, rounds 1 to 6: SCORE5, SCORE7, SCORE1, SCORE6, SCORE4, SCORE8. The diagram covers the cult-bonus half of the round 6 tile. It is a trading-house tile, and SCORE6 is already in round 4, so it is SCORE8.
