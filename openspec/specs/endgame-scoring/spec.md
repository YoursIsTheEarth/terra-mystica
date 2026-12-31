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

### Requirement: Cult scoring
Each cult SHALL be scored separately. First, second, and third place SHALL score 8, 4, and 2 points. A player on space 0 SHALL score nothing for that cult.

#### Scenario: Zero cult scores nothing
- **GIVEN** a player remains on Earth 0
- **WHEN** Earth is scored
- **THEN** that player SHALL receive 0 points from Earth

### Requirement: Resource scoring
After optional conversions, leftover priests, workers, and power SHALL be turned into coins. Most factions SHALL score 1 point per 3 coins. Alchemists SHALL score 1 point per 2 coins. Remainder coins SHALL score nothing.

#### Scenario: Ordinary leftover coins
- **GIVEN** a non-Alchemist ends with 8 coins after conversions
- **WHEN** resource scoring is paid
- **THEN** that player SHALL gain 2 points

### Requirement: Tie splits
If players tie for a scoring place, they SHALL share the points of the tied places and the places those ties consume, divided evenly and rounded down. Shared victory for the game is allowed: if final scores tie, each tied player is a winner.

#### Scenario: Two players tie for first cult
- **GIVEN** two players are tied highest on Fire
- **WHEN** Fire is scored
- **THEN** each SHALL receive 6 points, the floor of (8+4)/2

#### Scenario: Game tie
- **GIVEN** two players finish with the same highest score
- **WHEN** winners are declared
- **THEN** both SHALL be winners

### Requirement: Final conversion window
During final scoring, players MAY convert resources and MAY sacrifice power. They SHALL NOT take ordinary actions.

#### Scenario: Sacrifice during final scoring
- **GIVEN** final scoring has begun and a player has tokens in bowl II
- **WHEN** that player sacrifices power to reach a conversion
- **THEN** the sacrifice SHALL be allowed
