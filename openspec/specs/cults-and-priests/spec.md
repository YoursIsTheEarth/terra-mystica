# Cults and Priests Specification

## Purpose

Define the four cult tracks, priest orders, power from climbing, keys, and the send-priest action.

## Requirements

### Requirement: Four tracks
The cult board SHALL have Fire, Water, Earth, and Air tracks numbered 0 to 10. A marker SHALL NOT move below 0 or above 10.

#### Scenario: Start positions applied
- **GIVEN** Witches start on Air 2 and 0 on the other cults
- **WHEN** faction setup finishes
- **THEN** only the Air marker SHALL be on space 2

### Requirement: Power on the climb
A player SHALL gain 1, 2, 2, and 3 power when reaching or passing spaces 3, 5, 7, and 10 of a track. Each of those rewards SHALL be paid once per track.

#### Scenario: Jump pays skipped spaces
- **GIVEN** a player on Earth 2
- **WHEN** that player advances 3 steps to Earth 5
- **THEN** the player SHALL gain 1 power for space 3 and 2 power for space 5

### Requirement: Priest orders
Each cult SHALL have four order spaces: one advances 3 steps and three advance 2 steps. Each space SHALL hold one priest. Sending a priest to an open order space SHALL be an action and SHALL leave that priest there for the rest of the game. A player MAY instead return the priest to supply and advance 1 step, even if every order space is full.

#### Scenario: Three-step order
- **GIVEN** the 3-step Fire order is empty and the player has a priest
- **WHEN** the player sends that priest to the 3-step Fire order
- **THEN** the Fire marker SHALL advance 3 steps and the priest SHALL stay on the order

#### Scenario: One-step return
- **GIVEN** a player has a priest
- **WHEN** the player advances 1 step on Water and returns the priest to supply
- **THEN** Water SHALL increase by 1 and the player SHALL have one priest fewer in hand
- **AND** that priest SHALL be back in the player's supply, where later priest income can grant it again

### Requirement: Space 10 needs a key
A player SHALL need one unused town key to enter space 10 of a cult. Only one player SHALL occupy space 10 of a given cult. A player MAY send a priest to an order even if the full advance cannot be taken.

#### Scenario: Blocked from space 10
- **GIVEN** a player on Air 9 with no town key
- **WHEN** the player would advance 2 steps on Air
- **THEN** the marker SHALL stop on 9

#### Scenario: Second player cannot share space 10
- **GIVEN** one player already occupies Fire 10
- **WHEN** another player with a key tries to enter Fire 10
- **THEN** that advance SHALL stop on 9
