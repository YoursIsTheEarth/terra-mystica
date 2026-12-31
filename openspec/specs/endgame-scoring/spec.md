# End-game Scoring Specification

## Purpose

Define final scoring for area, cult majorities, leftover resources, and ties.

## Requirements

### Requirement: Area scoring
Each player SHALL score only the largest group of structures connected by direct adjacency, shipping, and, for Dwarves and Fakirs, tunneling or carpet flight. Witches' Ride SHALL NOT connect structures for this scoring. First, second, and third place SHALL score 18, 12, and 6 points.

#### Scenario: Shipping joins two clusters
- **GIVEN** a player has two clusters separated by one river and shipping 1
- **WHEN** area size is counted
- **THEN** those clusters SHALL count as one connected group

#### Scenario: Dwarves connect by tunneling
- **GIVEN** Dwarves have two structures separated by exactly one hex and no shipping
- **WHEN** area size is counted
- **THEN** those structures SHALL count as connected
- **AND** no worker SHALL be charged for that connection

#### Scenario: Fakirs connect by carpet flight
- **GIVEN** Fakirs without a stronghold have two structures separated by exactly one hex
- **WHEN** area size is counted
- **THEN** those structures SHALL count as connected
- **AND** no priest SHALL be charged for that connection

#### Scenario: Fakirs stronghold connects across two hexes
- **GIVEN** Fakirs have a stronghold and two structures separated by exactly two hexes
- **WHEN** area size is counted
- **THEN** those structures SHALL count as connected

### Requirement: Cult scoring
Each cult SHALL be scored separately. First, second, and third place SHALL score 8, 4, and 2 points. A player on space 0 SHALL score nothing for that cult.

#### Scenario: Zero cult scores nothing
- **GIVEN** a player remains on Earth 0
- **WHEN** Earth is scored
- **THEN** that player SHALL receive 0 points from Earth

### Requirement: Resource scoring
Only power in bowl III, plus power moved to bowl III by sacrificing from bowl II, SHALL convert to coins. Bowl I power SHALL convert to nothing. A leftover bowl II token that cannot be sacrificed SHALL convert to nothing. Priests and workers SHALL convert to coins by the usual chain. Most factions SHALL score 1 point per 3 coins. Alchemists SHALL score 1 point per 2 coins. Remainder coins SHALL score nothing.

#### Scenario: Ordinary leftover coins
- **GIVEN** a non-Alchemist ends with 8 coins after conversions
- **WHEN** resource scoring is paid
- **THEN** that player SHALL gain 2 points

#### Scenario: Bowl I power scores nothing
- **GIVEN** a player ends with 4 power in bowl I, 0 in bowl II, and 0 in bowl III
- **WHEN** final conversion runs
- **THEN** those 4 tokens SHALL produce 0 coins

#### Scenario: Bowl II pair becomes one coin
- **GIVEN** a player ends with 2 power in bowl II and 0 in bowl III
- **WHEN** that power is sacrificed during final scoring
- **THEN** 1 token SHALL be removed and 1 token SHALL reach bowl III and convert to 1 coin

### Requirement: Tie splits
If players tie for a scoring place, they SHALL share the points of the tied places and the places those ties consume, divided evenly and rounded down. Shared victory for the game is allowed: if final scores tie, each tied player is a winner.

#### Scenario: Two players tie for first cult
- **GIVEN** two players are tied highest on Fire
- **WHEN** Fire is scored
- **THEN** each SHALL receive 6 points, the floor of (8+4)/2

#### Scenario: Area tie for first
- **GIVEN** two players tie for the largest connected area, with sizes 10 and 10, and the next player has 8
- **WHEN** area scoring is paid
- **THEN** each tied player SHALL receive 15 points, the floor of (18+12)/2
- **AND** the player with 8 SHALL receive 6 points

#### Scenario: Game tie
- **GIVEN** two players finish with the same highest score
- **WHEN** winners are declared
- **THEN** both SHALL be winners

### Requirement: Final conversion window
Config flag `finalConversion` SHALL be `auto` by default, or `manual`. In `auto`, leftovers SHALL be converted greedily (rulebook p.16), including every bowl II sacrifice that yields a coin, with no player choice. In `manual`, players MAY convert resources and MAY sacrifice power. They SHALL NOT take ordinary actions.

#### Scenario: Auto conversion is the default
- **GIVEN** a finished game with default config and leftover workers
- **WHEN** final scoring runs
- **THEN** those workers SHALL be converted to coins without a player choice

#### Scenario: Auto conversion sacrifices bowl II
- **GIVEN** a finished game with default config and a player with bowls 0 / 4 / 0
- **WHEN** final scoring runs
- **THEN** 2 tokens SHALL be removed, 2 SHALL reach bowl III, and the player SHALL gain 2 coins without a player choice

#### Scenario: Manual sacrifice during final scoring
- **GIVEN** `finalConversion` is `manual`, final scoring has begun, and a player has tokens in bowl II
- **WHEN** that player sacrifices power to reach a conversion
- **THEN** the sacrifice SHALL be allowed
