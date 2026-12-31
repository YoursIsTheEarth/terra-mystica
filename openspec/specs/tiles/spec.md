# Tiles Specification

## Purpose

Define favor tiles, town tiles, bonus cards, and scoring tiles for the base game.

## Requirements

### Requirement: Favor tiles
There SHALL be 12 favor-tile types and 28 tiles: one copy of each 3-step cult tile, and three copies of each other type. Taking a tile SHALL immediately apply its cult steps. Ongoing effects SHALL last for the rest of the game.

#### Scenario Outline: Each favor tile
- **GIVEN** a player takes favor tile `<id>`
- **WHEN** the tile resolves
- **THEN** the player SHALL gain `<cult>` and the listed effect `<effect>`

Examples:
| id | cult | effect |
| FAV1 | Fire +3 | none |
| FAV2 | Water +3 | none |
| FAV3 | Earth +3 | none |
| FAV4 | Air +3 | none |
| FAV5 | Fire +2 | towns need power 6 |
| FAV6 | Water +2 | once per round, advance 1 cult step |
| FAV7 | Earth +2 | income 1 worker and 1 power |
| FAV8 | Air +2 | income 4 power |
| FAV9 | Fire +1 | income 3 coins |
| FAV10 | Water +1 | 3 points per trading house built |
| FAV11 | Earth +1 | 2 points per dwelling built |
| FAV12 | Air +1 | pass points 2/3/3/4 for 1/2/3/4 trading houses |

### Requirement: Town tiles
The default game SHALL have two copies of each of 5 town tiles. The 4 Essen promo town tiles SHALL be an optional module, off by default. A player MAY hold more than one copy of the same town tile. Founding a town SHALL award the tile's points and its one-time reward, plus any town points on the current scoring tile. If no town tile remains, a new town SHALL NOT be founded.

#### Scenario Outline: Each town tile
- **GIVEN** a player founds a town and chooses `<tile>`
- **WHEN** the tile is taken
- **THEN** the player SHALL gain `<points>` victory points and `<reward>`

Examples:
| tile | points | reward |
| coins | 5 | 6 coins |
| workers | 7 | 2 workers |
| priest | 9 | 1 priest |
| power | 6 | 8 power |
| cults | 8 | 1 step on each cult |

### Requirement: Bonus cards
The default game SHALL use the 9 base bonus cards below. The shipping bonus card SHALL be an optional module, off by default. Passing SHALL return the current card and take one of the three face-up cards, collecting any coins on it. The returned card SHALL NOT be taken back immediately. Round 6 SHALL NOT award a new card.

#### Scenario Outline: Each bonus card
- **GIVEN** a player holds bonus card `<id>`
- **WHEN** income, the action phase, or passing is resolved as applicable
- **THEN** the card SHALL grant `<income>` and `<extra>`

Examples:
| id | income | extra |
| BON1 | 2 coins | once per round, 1 free spade and transform-and-build |
| BON2 | 4 coins | once per round, advance 1 cult step |
| BON3 | 6 coins | none |
| BON4 | 3 power | shipping +1 during this action phase only |
| BON5 | 1 worker and 3 power | none |
| BON6 | 2 workers | pass: 4 points for a stronghold and/or 4 for a sanctuary |
| BON7 | 1 worker | pass: 2 points per trading house |
| BON8 | 1 priest | none |
| BON9 | 2 coins | pass: 1 point per dwelling |

#### Scenario: Coins on a passed card
- **GIVEN** a face-up bonus card holds 2 coins
- **WHEN** a passing player takes that card
- **THEN** the player SHALL receive those 2 coins

### Requirement: Scoring tiles
The default game SHALL use the 8 base scoring tiles below. The temple scoring tile SHALL be an optional module, off by default. Cult bonuses SHALL pay as many times as the requirement is met. Positions SHALL NOT be spent. SCORE1 counts spades according to config flag `spadeReward` in the edge-cases spec. Round 6 pays the action-phase half only.

#### Scenario Outline: Each scoring tile
- **GIVEN** scoring tile `<id>` is the current round tile
- **WHEN** the named action happens, and later the cult bonus is paid if the round is 1 to 5
- **THEN** the tile SHALL award `<action>` and `<bonus>`

Examples:
| id | action | bonus |
| SCORE1 | 2 points per spade | 1 coin per Earth step |
| SCORE2 | 5 points per town | 1 spade per 4 Earth steps |
| SCORE3 | 2 points per dwelling | 1 priest per 4 Water steps |
| SCORE4 | 5 points for stronghold or sanctuary | 1 worker per 2 Fire steps |
| SCORE5 | 2 points per dwelling | 4 power per 4 Fire steps |
| SCORE6 | 3 points per trading house | 1 spade per 4 Water steps |
| SCORE7 | 5 points for stronghold or sanctuary | 1 worker per 2 Air steps |
| SCORE8 | 3 points per trading house | 1 spade per 4 Air steps |

#### Scenario: Multiple earth coins
- **GIVEN** SCORE1 and a player on Earth 6
- **WHEN** the cult bonus is paid
- **THEN** that player SHALL gain 6 coins
