# Map and Terraforming Specification

## Purpose

Define the base map, adjacency, the terrain cycle, and how spades change a hex so a faction can build on it.

## Requirements

### Requirement: Base map contents
The system SHALL use the original Terra Mystica map: land hexes of the seven terrains, separated by river hexes. Structures SHALL occupy land hexes only. River hexes SHALL never hold a structure.

#### Scenario: River hex cannot be built on
- **GIVEN** a river hex next to a player's dwelling
- **WHEN** that player tries to build a dwelling on the river hex
- **THEN** the build SHALL be rejected

### Requirement: Canonical terrain layout
The engine SHALL load the base map as 9 rows of alternating 13 and 12 hexes. Terrain letters used by public map dumps are: brown Plains, black Swamp, blue Lakes, green Forest, gray Mountains, red Wasteland, yellow Desert, and river. The layout, row by row, SHALL be:

```
brown gray green blue yellow red brown black red green blue red black
yellow river river brown black river river yellow black river river yellow
river river black river gray river green river green river gray river river
green blue yellow river river red blue river red river red brown
black brown red blue black brown gray yellow river river green black blue
gray green river river yellow green river river river brown gray brown
river river river gray river red river green river yellow black blue yellow
yellow blue brown river river river blue black river gray brown gray
red black gray blue red green yellow brown gray river blue green red
```

#### Scenario: Known corner hex
- **GIVEN** a new game on the base map
- **WHEN** the map is loaded
- **THEN** the first hex of the first row SHALL be Plains

### Requirement: Direct adjacency
Two land hexes SHALL be directly adjacent if they share an edge, or if a bridge joins them across a river. Direct adjacency SHALL govern power leeching, cheap trading-house upgrades, and towns.

#### Scenario: Bridge creates direct adjacency
- **GIVEN** two land hexes separated by a river and joined by a player's bridge
- **WHEN** adjacency is evaluated
- **THEN** those hexes SHALL be directly adjacent

### Requirement: Indirect adjacency
Two land hexes SHALL be indirectly adjacent if a chain of river hexes between them is no longer than the player's shipping value. Indirect adjacency SHALL allow transforming and building, and SHALL count for final area scoring. It SHALL NOT found towns or trigger power leeching.

#### Scenario: Shipping 1 crosses one river
- **GIVEN** a player with shipping 1 and a dwelling beside a single river hex
- **WHEN** the far land hex is empty and already home terrain
- **THEN** the player MAY build there if other build rules are met

### Requirement: Terrain cycle
The cycle SHALL be Plains, Swamp, Lakes, Forest, Mountains, Wasteland, Desert, then back to Plains. The cost to change one hex SHALL be the shorter distance around the cycle, from 1 to 3 spades. A transform SHALL move only one direction and SHALL stop on home terrain if the action is a transform-and-build that then builds.

#### Scenario: Opposite terrain costs 3
- **GIVEN** a Forest faction and a Mountains hex, which sits opposite Forest on the cycle
- **WHEN** the faction transforms that hex to Forest
- **THEN** the cost SHALL be 3 spades

### Requirement: Transform target rules
A player MAY transform an empty reachable hex and MAY stop on a terrain that is not home. A player SHALL NOT transform a hex that holds a structure. Spades SHALL be spent immediately and SHALL NOT be saved.

#### Scenario: Occupied hex cannot be transformed
- **GIVEN** an opponent dwelling on a reachable hex
- **WHEN** a player tries to transform that hex
- **THEN** the transform SHALL be rejected

### Requirement: Giants always pay two
Giants SHALL pay exactly 2 spades to change any non-Wasteland hex into Wasteland. They SHALL NOT transform Wasteland into another terrain, and SHALL NOT stop a transform on a non-home terrain.

#### Scenario: Giants cannot take a one-step change
- **GIVEN** Giants and a neighboring Mountains hex
- **WHEN** Giants transform that hex
- **THEN** the cost SHALL be 2 spades, not 1
