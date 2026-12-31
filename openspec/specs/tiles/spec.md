# Tiles Specification

## Purpose

Define favor tiles, town tiles, bonus cards, and scoring tiles for the base game.

## Requirements

### Requirement: Favor tiles
There SHALL be 12 favor-tile types and 28 tiles: one copy of each 3-step cult tile, and three copies of each other type. Taking a tile SHALL immediately apply its cult steps. Ongoing effects SHALL last for the rest of the game.

Favor types:

- Fire 3, Water 3, Earth 3, Air 3: cult steps only.
- Fire 2: towns need power 6 instead of 7.
- Water 2: once per round, advance 1 cult step.
- Earth 2: income of 1 worker and 1 power.
- Air 2: income of 4 power.
- Fire 1: income of 3 coins.
- Water 1: 3 points whenever a trading house is built.
- Earth 1: 2 points whenever a dwelling is built.
- Air 1: when passing, 2/3/3/4 points for 1/2/3/4 trading houses.

#### Scenario: Town threshold drops
- **GIVEN** a player takes the Fire 2 favor tile
- **WHEN** that player later checks town founding
- **THEN** a town SHALL need power value 6 instead of 7

### Requirement: Town tiles
The base game SHALL have two copies of each of these town tiles: 5 points and 6 coins; 7 points and 2 workers; 9 points and 1 priest; 6 points and 8 power; 8 points and 1 step on every cult. A player MAY hold more than one copy of the same town tile. Founding a town SHALL award the tile's points and its one-time reward, plus any town points on the current scoring tile.

#### Scenario: Cult town tile
- **GIVEN** a player founds a town and chooses the 8-point cult tile
- **WHEN** the tile is taken
- **THEN** the player SHALL gain 8 points and advance 1 step on each cult

### Requirement: Bonus cards
The 9 base bonus cards SHALL be:

- 1 priest income.
- 1 worker and 3 power income.
- 6 coins income.
- 3 power income, and shipping +1 during that round's action phase only.
- 2 coins income, plus a once-per-round special action for 1 free spade and transform-and-build.
- 4 coins income, plus a once-per-round special action to advance 1 cult step.
- 2 coins income, and 1 point per dwelling when passing.
- 1 worker income, and 2 points per trading house when passing.
- 2 workers income, and 4 points for a built stronghold and/or 4 points for a built sanctuary when passing.

Passing SHALL return the current card and take one of the three face-up cards, collecting any coins on it. The returned card SHALL NOT be taken back immediately. Round 6 SHALL NOT award a new card.

#### Scenario: Coins on a passed card
- **GIVEN** a face-up bonus card holds 2 coins
- **WHEN** a passing player takes that card
- **THEN** the player SHALL receive those 2 coins

### Requirement: Scoring tiles
The 8 base scoring tiles SHALL be:

- 2 points per spade used; end of round, 1 coin per Earth step.
- 5 points per town founded; end of round, 1 spade per 4 Earth steps.
- 2 points per dwelling; end of round, 1 priest per 4 Water steps.
- 2 points per dwelling; end of round, 4 power per 4 Fire steps.
- 3 points per trading house; end of round, 1 spade per 4 Air steps.
- 3 points per trading house; end of round, 1 spade per 4 Water steps.
- 5 points for a stronghold or sanctuary; end of round, 1 worker per 2 Air steps.
- 5 points for a stronghold or sanctuary; end of round, 1 worker per 2 Fire steps.

Cult bonuses SHALL pay as many times as the requirement is met. Positions SHALL NOT be spent.

#### Scenario: Multiple earth coins
- **GIVEN** the earth-coin scoring tile and a player on Earth 6
- **WHEN** the cult bonus is paid
- **THEN** that player SHALL gain 6 coins
