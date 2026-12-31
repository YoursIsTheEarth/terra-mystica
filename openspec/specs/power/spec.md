# Power Specification

## Purpose

Define the three power bowls, gaining and spending power, conversions, sacrificing, leeching, and the six board power actions.

## Requirements

### Requirement: Twelve tokens
Each player SHALL have 12 power tokens split among bowls I, II, and III. Gaining power SHALL move tokens from I to II, then from II to III only after I is empty. Spending power SHALL move tokens from III to I. Tokens SHALL NOT be created by ordinary gains.

#### Scenario: Gain crosses from bowl I
- **GIVEN** bowls 5 / 7 / 0
- **WHEN** the player gains 3 power
- **THEN** bowls SHALL become 2 / 10 / 0

#### Scenario: Spend requires bowl III
- **GIVEN** bowls 5 / 7 / 0
- **WHEN** the player tries to take a 3-power action
- **THEN** the action SHALL be rejected unless power is sacrificed first

### Requirement: Conversions
On a player's own turn, before or after the action, that player MAY convert 5 power to 1 priest, 3 power to 1 worker, 1 power to 1 coin, 1 priest to 1 worker, or 1 worker to 1 coin, any number of times. Conversions SHALL NOT happen in the middle of another player's turn.

#### Scenario: Convert after an action
- **GIVEN** it is a player's turn and the action is finished
- **WHEN** the player converts 3 power into 1 worker
- **THEN** bowl III SHALL lose 3 tokens to bowl I and workers SHALL increase by 1

### Requirement: Sacrificing power
If bowl III is short, a player MAY move tokens from bowl II to bowl III and remove one bowl II token from the game for each token moved. Bowl I need not be empty. A player SHALL NOT sacrifice if only 1 token remains in bowl II.

#### Scenario: Sacrifice to afford an action
- **GIVEN** bowls 4 / 6 / 2 and a needed 4-power action
- **WHEN** the player sacrifices 2 power
- **THEN** 2 tokens SHALL move from bowl II to bowl III and 2 tokens SHALL leave the game

### Requirement: Leeching power
When a player builds or upgrades a structure, each opponent with directly adjacent structures MAY take power equal to the sum of those structures' power values, paying victory points equal to power taken minus 1. The opponent SHALL take all possible power or none, except when bowls cannot hold it all or the point cost would drive the score below 0. Decisions SHALL proceed in current turn order, starting with the player after the active player.

#### Scenario: Three power costs two points
- **GIVEN** an opponent has a dwelling and a temple directly adjacent to a newly built dwelling
- **WHEN** that opponent accepts the leech
- **THEN** the opponent SHALL gain 3 power and lose 2 victory points

#### Scenario: Partial take only when bowls are full
- **GIVEN** an opponent is offered 3 power but can move only 2 tokens into bowl III
- **WHEN** the opponent accepts
- **THEN** the opponent SHALL gain 2 power and lose 1 victory point

### Requirement: Board power actions
The six board actions SHALL cost 3 power for a bridge, 3 for a priest, 4 for 2 workers, 4 for 7 coins, 4 for 1 spade plus transform-and-build, and 6 for 2 spades plus transform-and-build. Each SHALL be usable once per round. A player MAY take a resource power action even if the resource cannot be received, except that a priest cannot be taken if the player already has 7 priests.

#### Scenario: Bridge action taken once
- **GIVEN** the bridge power action is still free this round
- **WHEN** a player spends 3 power and builds a legal bridge
- **THEN** the action SHALL be closed until cleanup

#### Scenario: Second player blocked
- **GIVEN** the 7-coin power action is already taken this round
- **WHEN** another player tries to take it
- **THEN** the action SHALL be rejected
