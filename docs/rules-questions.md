# Open rules questions

These items need a decision from Luke before or during the engine milestone. Specs currently follow the reading named in each item.

## 1. Starting victory points

- The 2012 printing starts every faction at 20.
- The current Feuerland English rulebook appendix prints per-faction starting points: Fakirs 30; Auren, Alchemists, and Giants 25; Darklings, Cultists, and Engineers 15; every other base faction 20.
- The September 2020 Feuerland sheet matches that current-rulebook table on the base map.
- Specs store both presets in a config table and default to `current-rulebook` until Luke chooses.

Decision needed: keep the current-rulebook default, switch the default to 20, or expose both as a lobby option.

## 2. Which printing is "the base game"

Later English rulebooks list 9 scoring tiles, 10 bonus cards, and 14 town tiles. Those extra pieces are the Fire & Ice temple scoring tile, the shipping-scoring bonus card, and the Essen promo town tiles.

Decision needed: lock Milestone 2 to the original 8 / 9 / 10 counts, or include the later extras as optional modules.

## 3. Scoring-tile shuffle

The official update forbids the spade scoring tile in rounds 5 and 6 by setting it aside and redrawing. The FAQ notes that this slightly lowers that tile's chance of appearing. jsnell/terra-mystica instead reshuffles the six tiles until the spade tile is not in round 5 or 6.

Decision needed: implement the official set-aside redraw, or the snellman reshuffle.

## 4. Two-player game

The printed 2-player game uses the same map and rules, with 5 bonus cards. Community variants add dummy cult markers. No official dummy-player rule is in the base rulebook.

Decision needed: ship printed 2-player rules only.

## 5. Turn order after passing

Printed rules make the first passer the next start player; everyone else continues clockwise from that player. Fire & Ice adds optional variable turn order.

Decision needed: confirm that variable turn order stays out of the base engine.

## 6. Introductory fixed setup

The rulebook includes a teaching setup with preset factions, dwellings, scoring tiles, and bonus cards.

Decision needed: implement only the variable main game, or also the teaching setup.

## 7. End-game conversion order

Final resource scoring converts leftover priests, workers, and convertible power into coins, then awards points per coins. Bowl III power converts 1-for-1 to coins. Bowl II power converts only by sacrificing. Bowl I power does not convert. Because 1 power already buys 1 coin, spending 3 power for a worker or 5 power for a priest cannot produce more coins than converting that power directly. Greedy conversion is therefore always optimal, so auto-convert is safe.

Decision needed: none for correctness. Auto-convert may still be offered as a convenience.

## 8. Favor-tile copy counts versus unique types

There are 12 favor-tile types and 28 physical tiles. A player may hold only one tile of each type.

Decision needed: none if the engine tracks types and remaining copies. Confirm that Chaos Magicians still cannot take two copies of the same type.

## 9. Unused Halfling and Alchemist spades

The specs pay Halfling points and post-stronghold Alchemist power when a spade is gained. The rulebook awards those rewards for each spade received, regardless of source. Snellman scores the gain and forces leftover spades into a transform step. A BoardGameGeek FAQ line says an unused spade does not pay. That FAQ claim is unverified here and is not treated as fact.

Decision needed: none unless a primary source is found that contradicts payment on gain.
