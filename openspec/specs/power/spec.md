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
On a player's own turn, before or after the action, that player MAY convert 5 power to 1 priest, 3 power to 1 worker, 1 power to 1 coin, 1 priest to 1 worker, or 1 worker to 1 coin, any number of times. Conversions SHALL NOT happen in the middle of another player's turn. Alchemists' coin and point trades are a separate ability and MAY happen at any time.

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
When a player builds or upgrades a structure, each opponent with directly adjacent structures MAY take power equal to the sum of those structures' power values. The point cost SHALL be one less than the power taken. The opponent SHALL take the whole offer or none, except when bowls cannot hold it all or the point cost would drive the score below 0.

#### Scenario: Adjacent dwelling and temple
- **GIVEN** an opponent has a dwelling and a temple sharing edges with a newly built dwelling
- **WHEN** that opponent accepts the offered power
- **THEN** the opponent SHALL gain 3 power and lose 2 victory points

#### Scenario: Partial take only when bowls are full
- **GIVEN** an opponent with bowls 0 / 2 / 10 is offered 3 power, so the bowls can absorb only 2
- **WHEN** the opponent accepts
- **THEN** the opponent SHALL gain 2 power and lose 1 victory point

### Requirement: Leech order
Leech offers SHALL be answered clockwise, beginning with the seat immediately left of the active player and continuing around the table.

#### Scenario: Left neighbor answers first
- **GIVEN** seats A, B, and C in clockwise order, and A builds next to both B and C
- **WHEN** leech decisions begin
- **THEN** B SHALL decide before C

### Requirement: Passed players still leech
A player who has already passed, including in round 6, SHALL still accept or decline power offered by a later build or upgrade.

#### Scenario: Passed player in round 6
- **GIVEN** round 6, player B has passed, and player A then builds next to B
- **WHEN** the leech offer is made
- **THEN** B SHALL still be asked to accept or decline

### Requirement: Board power actions
Each board power action SHALL be usable once per round. A player MAY take a resource power action even if the resource cannot be received. A player whose 7 priests are all in hand or on the cult board MAY still take the priest power action, SHALL pay its power, and SHALL gain no priest.

#### Scenario Outline: Six power actions
- **GIVEN** the `<action>` power action is free and the player has enough bowl III power
- **WHEN** the player takes that action
- **THEN** the player SHALL pay `<cost>` power and receive `<effect>`
- **AND** the action SHALL be closed until cleanup

Examples:
| action | cost | effect |
| bridge | 3 | one legal bridge |
| priest | 3 | 1 priest |
| workers | 4 | 2 workers |
| coins | 4 | 7 coins |
| one spade | 4 | 1 spade and a transform-and-build |
| two spades | 6 | 2 spades and a transform-and-build |

#### Scenario: Priest action with no priest in supply
- **GIVEN** a player has all 7 priests in hand or on the cult board and 3 power in bowl III
- **WHEN** the player takes the priest power action
- **THEN** the action SHALL be accepted and 3 power SHALL be paid
- **AND** the player SHALL gain no priest

#### Scenario: Second player blocked
- **GIVEN** the 7-coin power action is already taken this round
- **WHEN** another player tries to take it
- **THEN** the action SHALL be rejected
