# Shipping and Spades Specification

## Purpose

Define how players buy spades, improve shipping and terraforming, and use bridges.

## Requirements

### Requirement: Buying spades
Most factions SHALL buy spades with workers at the current exchange rate of 3, then 2, then 1 worker per spade. Darklings SHALL pay 1 priest per spade and score 2 points for each such priest. Bought spades SHALL be used in the same action.

#### Scenario: Default spade purchase
- **GIVEN** a faction at the starting exchange rate
- **WHEN** it needs 2 spades and has 6 workers
- **THEN** it SHALL pay 6 workers for those 2 spades

### Requirement: Free spades
Power actions, the free-spade bonus card, Giants' stronghold, and Halflings' stronghold MAY grant free spades. If free spades are not enough to reach home terrain, the player MAY buy the missing spades. If a 2-spade grant needs only 1 spade, the leftover spade MAY transform a second hex, but a dwelling SHALL NOT be built on that second hex.

#### Scenario: Leftover free spade
- **GIVEN** a player takes the 2-spade power action and needs only 1 spade to reach home on the first hex
- **WHEN** the leftover spade is used on a second reachable hex
- **THEN** the second hex MAY change terrain
- **AND** a dwelling SHALL NOT be built on the second hex in that action

### Requirement: Shipping track
Shipping SHALL start at 0, except Mermaids start at 1. Each advance SHALL raise the number of river hexes that may be skipped for indirect adjacency. Shipping SHALL NOT make hexes directly adjacent.

#### Scenario: Shipping does not found towns
- **GIVEN** two of a player's structures separated by one river and shipping 1
- **WHEN** town founding is checked
- **THEN** those structures SHALL NOT be treated as directly adjacent

### Requirement: Bridges
A bridge SHALL join two land hexes that the map marks as bridgeable across a river. The builder SHALL have a structure on at least one of those hexes. Each player has 3 bridges. Bridges SHALL create direct adjacency for leeching, cheap trading houses, and towns. Engineers MAY build a bridge as an action for 2 workers, any number of times in a round, and MAY still use the 3-power bridge action.

#### Scenario: Bridge needs a neighboring structure
- **GIVEN** two bridgeable hexes with no structure of the acting player on either side
- **WHEN** that player tries to build a bridge there
- **THEN** the build SHALL be rejected

### Requirement: Fakirs dig limit
Fakirs SHALL be able to improve their spade rate only once, from 3 workers to 2.

#### Scenario: Fakirs second upgrade rejected
- **GIVEN** Fakirs have already improved spades to 2 workers
- **WHEN** they try to improve again
- **THEN** the action SHALL be rejected
