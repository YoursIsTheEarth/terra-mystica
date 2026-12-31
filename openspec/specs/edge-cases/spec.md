# Edge Cases Specification

## Purpose

List rules edge cases the engine tests must cover so the digital table matches table play.

## Requirements

### Requirement: Leech all or nothing
A player offered power from an opponent's build SHALL take the full offer or none, unless bowls cannot hold the full offer or the point cost would make the score negative. The player SHALL NOT take a smaller amount just to save points.

#### Scenario: Cannot decline part of a leech
- **GIVEN** a player is offered 4 power and can hold all 4
- **WHEN** the player tries to take only 2
- **THEN** the choice SHALL be rejected

### Requirement: Score cannot go negative
A player SHALL NOT lose victory points for a leech if that loss would make the score negative. The player MAY take only as much power as keeps the score at 0 or higher.

#### Scenario: Low score limits a leech
- **GIVEN** a player has 1 victory point and is offered 4 power
- **WHEN** the player accepts as much as the score allows
- **THEN** the player SHALL take 2 power and finish at 0 points

### Requirement: Piece limits
If a player has no dwelling left, a build SHALL be illegal. If a player has no priest left in supply, priest income and the priest power action SHALL grant no priest. The priest power action SHALL remain legal and SHALL still cost its power. Bridges SHALL be limited to 3.

#### Scenario: No dwellings left
- **GIVEN** all 8 dwellings of a faction are already on the map
- **WHEN** that player tries to build
- **THEN** the build SHALL be rejected

### Requirement: Cultists timing
Opponents SHALL finish leech decisions before Cultists choose a cult step. If every eligible opponent refuses, Cultists SHALL gain 1 power. If no opponent could take power, Cultists SHALL gain nothing.

#### Scenario: All refuse
- **GIVEN** Cultists upgrade next to two opponents and both refuse power
- **WHEN** decisions finish
- **THEN** Cultists SHALL gain 1 power and SHALL NOT gain a cult step

### Requirement: Tunnel and flight only when needed
Dwarves and Fakirs SHALL use tunneling or carpet flight only if the target is not already reachable. They SHALL use it at most once per transform-and-build. Each use SHALL award 4 victory points; the points are a reward, not a cost. They SHALL NOT use it for cult-bonus spades.

#### Scenario: Flight refused when already adjacent
- **GIVEN** Fakirs can already reach a hex from a neighboring dwelling
- **WHEN** they try to carpet-fly to that hex to gain 4 points
- **THEN** the flight SHALL be rejected

#### Scenario: Tunneling awards points
- **GIVEN** Dwarves without a stronghold and a hex that is reachable only by skipping one hex
- **WHEN** they tunnel to that hex in a transform-and-build
- **THEN** they SHALL pay 2 workers on top of the usual costs
- **AND** they SHALL gain 4 victory points

### Requirement: Spade rewards for used spades
Config flag `spadeReward` SHALL be `used` by default, or `gained`. With `used`, Halflings SHALL score 1 point, and post-stronghold Alchemists SHALL gain 2 power, only for a spade actually used to terraform. An unused spade SHALL NOT pay. The spade scoring tile SHALL follow the same flag: with `used`, it SHALL award its 2 points only for a spade actually used to terraform, and with `gained`, for each spade received. Giants still forfeit a single cult-bonus spade.

#### Scenario: Used cult-bonus spade pays Halflings
- **GIVEN** default `spadeReward` and Halflings receive 2 spades from a cult bonus and use both to terraform
- **WHEN** the bonus resolves
- **THEN** Halflings SHALL gain 2 victory points

#### Scenario: Unused spade does not pay
- **GIVEN** default `spadeReward` and Halflings receive 1 spade they cannot use
- **WHEN** the spade is left unused
- **THEN** Halflings SHALL gain 0 victory points

#### Scenario: Alchemist power only for a used spade
- **GIVEN** default `spadeReward`, Alchemists with a stronghold, and 1 cult-bonus spade that is used to terraform
- **WHEN** the bonus resolves
- **THEN** Alchemists SHALL gain 2 power

#### Scenario: Unused Giants spade
- **GIVEN** Giants receive 1 spade from a cult bonus
- **WHEN** the bonus resolves
- **THEN** the spade SHALL be lost and no hex SHALL change

#### Scenario: Unused spade scores nothing on the spade tile
- **GIVEN** default `spadeReward`, the current scoring tile awards 2 points per spade, and a player takes the 2-spade power action
- **AND** the first hex needs only 1 spade and no second reachable hex can be transformed
- **WHEN** the action resolves with 1 spade used
- **THEN** the player SHALL gain 2 points from the scoring tile, not 4

### Requirement: Favor and town timing
If taking a favor tile founds a town, the key SHALL arrive in time to use that tile's cult steps to enter space 10. Chaos Magicians MAY choose the order of their two favor tiles. Power leech decisions SHALL finish before the active player chooses favor or town tiles.

#### Scenario: Fire 2 founds a town and unlocks space 10
- **GIVEN** a player on Fire 8 takes the Fire 2 tile, and that tile's town rule immediately founds a town
- **WHEN** the tile's 2 Fire steps are applied
- **THEN** the new key MAY be used to enter Fire 10

### Requirement: Resource conversion limits
Players SHALL convert ordinary resources only on their own turn, before or after the action, or during final scoring. Rulebook page 13 allows conversions anytime during that player's turn, before or after the action. They SHALL NOT convert in the middle of an action or on another player's turn. Alchemists' point and coin trades are exempt and MAY happen at any time.

#### Scenario: No conversion on another player's turn
- **GIVEN** player A is resolving a build
- **WHEN** player B tries to convert power before deciding a leech
- **THEN** the conversion SHALL be rejected

## Source notes

Default `spadeReward=used` follows BGG FAQ 3.2 and 3.3 and https://boardgamegeek.com/thread/893170/article/10686717. Rulebook p.20 says the reward is for each spade received. Snellman `resources.pm` lines 389-392 score on gain, and `acting.pm` lines 607-613 force leftover spades into a transform.
