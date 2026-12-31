# Rounds and Phases Specification

## Purpose

Define the six rounds and the income, action, and cleanup phases.

## Requirements

### Requirement: Six rounds
A game SHALL last 6 rounds. Each of rounds 1 to 5 SHALL run income, actions, then cult bonuses and cleanup. Round 6 SHALL run income and actions, then skip cult bonuses and go to final scoring.

#### Scenario: Round 1 starts with income
- **GIVEN** setup has finished
- **WHEN** play begins
- **THEN** round 1 income SHALL be paid before any action

### Requirement: Income phase
In income, every player SHALL receive workers, coins, priests, and power from the uncovered faction-board spaces, the current bonus card, and owned favor tiles. Dwelling income SHALL use the 0-to-8 table, including the base worker. Income SHALL be paid in round 1 after starting resources.

#### Scenario: Dwelling workers
- **GIVEN** Witches have 2 dwellings on the map and no worker income from tiles
- **WHEN** income is paid
- **THEN** Witches SHALL receive 3 workers from the dwelling track

#### Scenario: Base worker with no dwellings
- **GIVEN** a default faction has 0 dwellings on the map
- **WHEN** income is paid
- **THEN** dwelling income SHALL be 1 worker

### Requirement: Action phase
Starting with the start player, each player who has not passed SHALL take exactly one action, then play SHALL continue clockwise. The phase SHALL end only when every player has passed. A player who has not passed MAY keep acting after others have passed.

#### Scenario: Last active player continues
- **GIVEN** three players have passed and one has not
- **WHEN** the action phase continues
- **THEN** the remaining player SHALL keep taking actions until passing

### Requirement: Cleanup
After rounds 1 to 5, cult bonuses SHALL be paid in the next round's turn order. This order is printed in the rulebook cult-bonus section. Spade bonuses SHALL be placed immediately, with no extra purchased spades and no building. Action tokens SHALL be cleared. Each of the 3 leftover bonus cards SHALL gain 1 coin. The current scoring tile SHALL be turned down.

#### Scenario: Spade bonus cannot buy more spades
- **GIVEN** a player receives 1 spade from a cult bonus and needs 2 to reach home terrain
- **WHEN** the bonus is applied
- **THEN** the player SHALL NOT spend workers or priests for the missing spade
- **AND** SHALL NOT build a dwelling in that phase
