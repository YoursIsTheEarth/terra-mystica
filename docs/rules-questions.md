# Rules decisions

Luke decided these items. The specs follow the decisions below. All questions are decided.

## 1. Starting victory points

Decided. The default is the current-rulebook per-faction table (rulebook p.6 and p.20): Fakirs 30; Auren, Alchemists, and Giants 25; Darklings, Cultists, and Engineers 15; every other base faction 20. The original-2012 flat 20 is a config option. The fixed intro setup always uses 20.

## 2. Which printing is the base game

Decided. The default uses the original 8 scoring tiles, 9 bonus cards, and 10 town tiles. The v3.0 extras are optional modules, off by default: the temple scoring tile, the shipping bonus card, and the 4 Essen 2013 promo town tiles.

## 3. Scoring-tile shuffle

Decided. Keep the spade scoring tile out of rounds 5 and 6 with the rulebook set-aside-and-redraw (p.6). Do not reshuffle the six tiles.

## 4. Two-player game

Decided. Use the printed 2-player rules only. No dummy cult markers.

## 5. Turn order after passing

Decided. No variable turn order. The first player to pass starts the next round (p.14). Everyone else continues clockwise from that player.

## 6. Introductory fixed setup

Decided. Include the fixed intro setup (p.4-5, p.8) as an option. The variable main game remains the default.

## 7. End-game conversion order

Decided. Final scoring auto-converts leftovers greedily (p.16). Config flag `finalConversion` is `auto` by default, or `manual`.

## 8. Favor-tile copy counts versus unique types

Decided. Chaos Magicians cannot take two of the same favor tile (p.18).

## 9. Unused Halfling and Alchemist spades

Decided. Halflings victory points and Alchemists post-stronghold power pay only for spades actually used to terraform. This reverses the earlier pay-on-gain reading. Sources: BGG FAQ sections 3.2 and 3.3, and https://boardgamegeek.com/thread/893170/article/10686717. Rulebook p.20 wording and snellman pay on gain; that reading is recorded, and the default config flag `spadeReward` is `used`. The alternate value is `gained`.

## 10. Default branch

Decided. The default branch stays `master`.
