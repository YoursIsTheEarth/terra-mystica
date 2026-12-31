# Actions Specification

## Purpose

Define the eight action types a player may take on a turn, including passing.

## Requirements

### Requirement: One action per turn
On a turn, a player SHALL take exactly one of: transform and build, advance shipping, improve spades, upgrade a structure, send a priest to a cult, take a power action, take a special action, or pass. Conversions and sacrificing MAY accompany the turn and SHALL NOT count as the action.

#### Scenario: Two builds in one turn rejected
- **GIVEN** a player has already built a dwelling this turn
- **WHEN** the player tries to build a second dwelling before the turn ends
- **THEN** the second build SHALL be rejected

### Requirement: Transform and build
The player MAY transform one reachable empty hex, and MAY then build a dwelling on that hex if it is home terrain. The player MAY also build on a reachable empty home hex without transforming. Leftover free spades MAY transform further hexes as the shipping-and-spades spec allows. The action SHALL place at most one dwelling. All transforms in the action SHALL finish before any dwelling is placed.

#### Scenario: Build without transform
- **GIVEN** an empty reachable home-terrain hex
- **WHEN** the player pays the dwelling cost
- **THEN** a dwelling SHALL be placed and no spade SHALL be spent

### Requirement: Shipping and spade upgrades
Advancing shipping SHALL cost 1 priest and 4 coins and SHALL award the printed points. Improving the spade rate SHALL cost 2 workers, 5 coins, and 1 priest, or the Halflings' cheaper coin cost, and SHALL award 6 points. Darklings SHALL NOT take the spade-upgrade action. Fakirs and Dwarves SHALL NOT take the shipping action.

#### Scenario: Darklings cannot upgrade spades
- **GIVEN** Darklings have workers, coins, and a priest
- **WHEN** they try to improve a spade exchange track
- **THEN** the action SHALL be rejected

### Requirement: Upgrade action
An upgrade SHALL replace one owned structure with the next legal structure on the same hex, pay the faction cost, and trigger leeching, favor tiles, stronghold effects, scoring, and town checks as applicable.

#### Scenario: Stronghold unlocks ability
- **GIVEN** Witches upgrade a trading house to their stronghold
- **WHEN** the upgrade resolves
- **THEN** Witches' Ride SHALL become available

### Requirement: Special actions
A special action SHALL be free, usable once per round, and legal only if its effect can be carried out. After use it SHALL be marked spent until cleanup. Power actions MAY be taken even if the resource cannot be gained; special actions SHALL NOT. The Engineers' bridge action is a special action with two exceptions: it SHALL cost 2 workers, and it MAY be taken any number of times per round, one bridge per turn. It SHALL NOT be marked spent.

#### Scenario: Engineers bridge is a paid, repeatable special action
- **GIVEN** Engineers took the 2-worker bridge action on an earlier turn this round and have 2 workers and a legal bridge site
- **WHEN** they take the bridge action again as their action for this turn
- **THEN** the bridge SHALL be built for 2 workers

#### Scenario: Spade bonus card requires a legal transform
- **GIVEN** a player holds the free-spade bonus card but has no reachable hex that can be transformed
- **WHEN** the player tries to take that special action
- **THEN** the action SHALL be rejected

### Requirement: Passing
A player who cannot or will not act SHALL pass. The first passer SHALL become start player next round (rulebook p.14). Later passers SHALL NOT change that order. Variable turn order SHALL NOT be used. Passing SHALL score any pass points from the bonus card, favor tiles, or Engineers stronghold, then take a new bonus card except in round 6.

#### Scenario: First passer starts next round
- **GIVEN** player C is the first to pass in round 2
- **WHEN** round 3 begins
- **THEN** player C SHALL be the start player
