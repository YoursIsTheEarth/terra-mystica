# Map and Terraforming Specification

## Purpose

Define the base map, the snellman coordinate scheme, adjacency, bridge slots, the terrain cycle, and how spades change a hex.

## Requirements

### Requirement: Base map contents
The system SHALL use the original Terra Mystica map: 77 land hexes and 36 river hexes. Structures SHALL occupy land hexes only. River hexes SHALL never hold a structure.

#### Scenario: River hex cannot be built on
- **GIVEN** river hex r0 next to a player's dwelling
- **WHEN** that player tries to build a dwelling on r0
- **THEN** the build SHALL be rejected

### Requirement: Coordinate scheme
The engine SHALL label hexes with the scheme in the map data section. Odd rows sit half a hex to the right of even rows.

#### Scenario: Even-row neighbor offset
- **GIVEN** the loaded base map
- **WHEN** neighbors of A1 are listed
- **THEN** the land neighbors SHALL be A2 and B1

#### Scenario: Odd-row neighbor offset
- **GIVEN** the loaded base map
- **WHEN** neighbors of B2 are listed
- **THEN** the neighbors SHALL include A4, A5, B3, and C2

### Requirement: Canonical terrain layout
The engine SHALL load every hex terrain from the map data section, which matches jsnell/terra-mystica `Constants.pm` `@base_map`.

#### Scenario: Known corner hex
- **GIVEN** a new game on the base map
- **WHEN** the map is loaded
- **THEN** A1 SHALL be Plains
- **AND** I12 SHALL be Wasteland

### Requirement: Direct adjacency
Two land hexes SHALL be directly adjacent if they share an edge, or if a bridge joins them. Direct adjacency SHALL govern power leeching, cheap trading-house upgrades, and towns. Nomads' Sandstorm is the one exception: it SHALL reach only hexes that share an edge with a Nomads structure, and a bridge SHALL NOT count. A2 and r0 share an edge, but a river is never a structure hex.

#### Scenario: Edge adjacency
- **GIVEN** the loaded base map
- **WHEN** adjacency of A2 is evaluated
- **THEN** A1, A3, and B1 SHALL be directly adjacent to A2

#### Scenario: Bridge creates direct adjacency
- **GIVEN** a bridge built on the B1-D1 slot
- **WHEN** adjacency is evaluated
- **THEN** B1 and D1 SHALL be directly adjacent

#### Scenario: Sandstorm does not cross a bridge
- **GIVEN** Nomads have a stronghold, a structure on B1, and a bridge on B1-D1
- **WHEN** they try to use Sandstorm on D1
- **THEN** the action SHALL be rejected

### Requirement: Bridge slots
A bridge SHALL be legal only on a slot listed in the map data section. Those slots are the ones produced by the snellman `setup_valid_bridges` rule on this map.

#### Scenario: Listed slot is legal
- **GIVEN** a player has a structure on B1 and an unused bridge
- **WHEN** the player builds a bridge on B1-D1
- **THEN** the bridge SHALL be placed

#### Scenario: Unlisted pair is illegal
- **GIVEN** a player has a structure on A1
- **WHEN** the player tries to bridge A1 to C1
- **THEN** the build SHALL be rejected

### Requirement: Indirect adjacency
Two land hexes SHALL be indirectly adjacent if the river chain between them is no longer than the player's shipping value. Shipping 1 crosses one river hex. Indirect adjacency SHALL allow transforming and building, and SHALL count for final area scoring. It SHALL NOT found towns or trigger power leeching.

#### Scenario: Shipping 1 crosses one river
- **GIVEN** a player with shipping 1 and a dwelling on B1
- **WHEN** D1 is empty home terrain
- **THEN** the player MAY build on D1
- **AND** B1 and D1 SHALL NOT be directly adjacent
- **AND** the only separation SHALL be river hexes r6 and r7
- **AND** B1-D1 SHALL be a listed bridge slot

#### Scenario: Shipping 0 cannot reach D1 from B1
- **GIVEN** a player with shipping 0, no bridge on B1-D1, and a dwelling on B1
- **WHEN** the player tries to build on empty home terrain at D1
- **THEN** the build SHALL be rejected

### Requirement: Terrain cycle
The cycle SHALL be Plains, Swamp, Lakes, Forest, Mountains, Wasteland, Desert, then back to Plains. The cost SHALL be the shorter distance around the cycle: 1, 2, or 3 spades. Forest and Mountains are neighbors on the cycle, so that change costs 1 spade. Plains to Forest costs 3 spades.

#### Scenario: Neighbor terrain costs 1
- **GIVEN** a Forest faction and a Mountains hex
- **WHEN** the faction transforms that hex to Forest
- **THEN** the cost SHALL be 1 spade

#### Scenario: Two steps cost 2
- **GIVEN** a Forest faction and a Swamp hex
- **WHEN** the faction transforms that hex to Forest
- **THEN** the cost SHALL be 2 spades

#### Scenario: Opposite terrain costs 3
- **GIVEN** a Forest faction and a Plains hex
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

## Map data

Rows are A through I from top to bottom. Each row is scanned left to right. Land hexes in a row are numbered from 1, skipping rivers. Rivers are r0 through r35 in scan order. Even rows A, C, E, G, and I use grid columns 0-12. Odd rows B, D, F, and H use grid columns 0-11. For an even-row hex, adjacent-row neighbors are grid column minus one and the same grid column. For an odd-row hex, those neighbors are the same grid column and grid column plus one.

- A: A1 Plains; A2 Mountains; A3 Forest; A4 Lakes; A5 Desert; A6 Wasteland; A7 Plains; A8 Swamp; A9 Wasteland; A10 Forest; A11 Lakes; A12 Wasteland; A13 Swamp
- B: B1 Desert; r0 river; r1 river; B2 Plains; B3 Swamp; r2 river; r3 river; B4 Desert; B5 Swamp; r4 river; r5 river; B6 Desert
- C: r6 river; r7 river; C1 Swamp; r8 river; C2 Mountains; r9 river; C3 Forest; r10 river; C4 Forest; r11 river; C5 Mountains; r12 river; r13 river
- D: D1 Forest; D2 Lakes; D3 Desert; r14 river; r15 river; D4 Wasteland; D5 Lakes; r16 river; D6 Wasteland; r17 river; D7 Wasteland; D8 Plains
- E: E1 Swamp; E2 Plains; E3 Wasteland; E4 Lakes; E5 Swamp; E6 Plains; E7 Mountains; E8 Desert; r18 river; r19 river; E9 Forest; E10 Swamp; E11 Lakes
- F: F1 Mountains; F2 Forest; r20 river; r21 river; F3 Desert; F4 Forest; r22 river; r23 river; r24 river; F5 Plains; F6 Mountains; F7 Plains
- G: r25 river; r26 river; r27 river; G1 Mountains; r28 river; G2 Wasteland; r29 river; G3 Forest; r30 river; G4 Desert; G5 Swamp; G6 Lakes; G7 Desert
- H: H1 Desert; H2 Lakes; H3 Plains; r31 river; r32 river; r33 river; H4 Lakes; H5 Swamp; r34 river; H6 Mountains; H7 Plains; H8 Mountains
- I: I1 Wasteland; I2 Swamp; I3 Mountains; I4 Lakes; I5 Wasteland; I6 Forest; I7 Desert; I8 Plains; I9 Mountains; r35 river; I10 Lakes; I11 Forest; I12 Wasteland

Bridge slots: A3-C1, A7-C3, A11-C5, B1-C1, B1-D1, B2-C1, B3-C3, B4-C3, B5-C5, B6-C5, B6-D8, C2-D3, C2-D4, C2-E5, C4-D5, C5-D6, D6-E8, D6-E9, E4-G1, E8-G3, F1-H1, F2-G1, F2-H2, F3-G1, F4-G3, G2-H4, G2-I6, G4-H5, H6-I9.

A slot exists when a land hex can cross river to the land hex two rows away in the same grid column, or diagonally to a neighboring-row land hex when both side cells of that crossing are river.
