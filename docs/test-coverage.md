# Test coverage

Each OpenSpec scenario is named by a Vitest test in `packages/engine/test/openspec.test.ts` or `packages/engine/test/scenarios.test.ts`. Outline rows for the 14 factions are parameterized in `Faction start state` and `Faction costs and income arrays`.

| Spec | Scenario | Test |
| --- | --- | --- |
| setup | Four-player bonus row | setup > Four-player bonus row |
| setup | Two-player bonus row | setup > Two-player bonus row |
| setup | Spade tile kept out of late rounds | setup > Spade tile kept out of late rounds |
| setup | Final round has no cult bonus | constructed boards > Final round has no cult bonus |
| setup | Clockwise faction picks | setup > Clockwise faction picks |
| setup | Chaos Magicians place last | setup > Chaos Magicians place last |
| setup | No terraforming during setup | setup > No terraforming during setup |
| setup | Reverse bonus draft | setup > Reverse bonus draft |
| setup | Default current-rulebook start | setup > Default current-rulebook start |
| setup | Original 2012 start | setup > Original 2012 start |
| setup | Intro setup uses flat 20 | constructed boards > intro setup > Intro setup uses flat 20 |
| setup | Intro dwellings are placed | constructed boards > intro setup > Intro dwellings, tiles, and cards for N players |
| setup | Intro scoring tiles and bonus cards | constructed boards > intro setup > Intro dwellings, tiles, and cards for N players |
| setup | Two players have no dummy markers | setup > Two players have no dummy markers |
| map | River hex cannot be built on | map > River hex cannot be built on |
| map | Even-row neighbor offset | map > Even-row neighbor offset |
| map | Odd-row neighbor offset | map > Odd-row neighbor offset |
| map | Known corner hex | map > Known corner hex |
| map | Edge adjacency | map > Edge adjacency |
| map | Bridge creates direct adjacency | map > Bridge creates direct adjacency |
| map | Listed slot is legal | map > Listed slot is legal |
| map | Unlisted pair is illegal | map > Unlisted pair is illegal |
| map | Shipping 1 crosses one river | map > Shipping 1 crosses one river |
| map | Shipping 0 cannot reach D1 from B1 | map > Shipping 0 cannot reach D1 from B1 |
| map | Neighbor terrain costs 1 | map > Neighbor terrain costs 1 |
| map | Two steps cost 2 | map > Two steps cost 2 |
| map | Opposite terrain costs 3 | map > Opposite terrain costs 3 |
| map | Occupied hex cannot be transformed | map > Occupied hex cannot be transformed |
| map | Giants cannot take a one-step change | map > Giants cannot take a one-step change |
| factions | Default Witches start | factions > Default Witches start |
| factions | Faction start state | factions > Faction start state |
| factions | Faction costs and income arrays | factions > Faction costs and income arrays |
| factions | Swarmlings full trading-house price | constructed boards > Swarmlings full trading-house price |
| factions | Swarmlings neighbor trading-house price | constructed boards > Swarmlings neighbor trading-house price |
| factions | Engineers full trading-house price | constructed boards > Engineers full trading-house price |
| factions | Engineers neighbor trading-house price | constructed boards > Engineers neighbor trading-house price |
| factions | Swarmlings stronghold pays 4 power | constructed boards > Swarmlings stronghold pays 4 power |
| factions | First shipping step | factions > First shipping step |
| factions | Cultists gain a cult step | factions > Cultists gain a cult step |
| factions | Witches ride needs existing Forest | factions > Witches ride needs existing Forest |
| factions | Alchemists trade off turn | factions > Alchemists trade off turn |
| factions | Halflings stronghold dwelling on a later hex | abilities > the Halflings may put their stronghold dwelling on any hex dug that turn |
| factions | Darklings ordination only with the stronghold | abilities > the Darklings ordain workers when the stronghold is built, and only then |
| factions | Engineers build two bridges in one round | factions > Engineers build two bridges in one round |
| factions | Chaos Magicians double turn may pass | factions > Chaos Magicians double turn may pass |
| factions | Sandstorm is not a spade | factions > Sandstorm is not a spade |
| tiles | Each favor tile | remaining scenarios > Each favor tile |
| tiles | Each town tile | remaining scenarios > Each town tile |
| tiles | Each bonus card | constructed boards > Each bonus card |
| tiles | Coins on a passed card | remaining scenarios > Coins on a passed card |
| tiles | Each scoring tile | remaining scenarios > Each scoring tile |
| tiles | Multiple earth coins | remaining scenarios > Multiple earth coins |
| buildings | Dwelling cannot skip to a temple | remaining scenarios > Dwelling cannot skip to a temple |
| buildings | Trading house reduces dwelling income | constructed boards > Trading house reduces dwelling income |
| buildings | Adjacent opponent cheapens the upgrade | constructed boards > Adjacent opponent cheapens the upgrade |
| buildings | Stronghold power value | remaining scenarios > Stronghold power value |
| buildings | Chaos Magicians take two tiles | remaining scenarios > Chaos Magicians take two tiles |
| buildings | Chaos Magicians cannot take the same favor twice | remaining scenarios > Chaos Magicians cannot take the same favor twice |
| buildings | Dwelling scoring round | remaining scenarios > Dwelling scoring round |
| edge-cases | Cannot decline part of a leech | remaining scenarios > Cannot decline part of a leech |
| edge-cases | Low score limits a leech | remaining scenarios > Low score limits a leech |
| edge-cases | No dwellings left | remaining scenarios > No dwellings left |
| edge-cases | All refuse | remaining scenarios > All refuse |
| edge-cases | Flight refused when already adjacent | remaining scenarios > Flight refused when already adjacent |
| edge-cases | Used cult-bonus spade pays Halflings | remaining scenarios > Used cult-bonus spade pays Halflings |
| edge-cases | Unused spade does not pay | remaining scenarios > Unused spade does not pay |
| edge-cases | Alchemist power only for a used spade | remaining scenarios > Alchemist power only for a used spade |
| edge-cases | Unused Giants spade | constructed boards > Unused Giants spade |
| edge-cases | Fire 2 founds a town and unlocks space 10 | remaining scenarios > Fire 2 founds a town and unlocks space 10 |
| edge-cases | No conversion on another player's turn | remaining scenarios > No conversion on another player's turn |
| endgame | Shipping joins two clusters | constructed boards > Shipping joins two clusters |
| endgame | Dwarves connect by tunneling | constructed boards > Dwarves connect by tunneling |
| endgame | Fakirs connect by carpet flight | constructed boards > Fakirs connect by carpet flight |
| endgame | Fakirs stronghold connects across two hexes | constructed boards > Fakirs stronghold connects across two hexes |
| endgame | Zero cult scores nothing | constructed boards > Zero cult scores nothing |
| endgame | Ordinary leftover coins | constructed boards > Ordinary leftover coins |
| endgame | Bowl I power scores nothing | constructed boards > Bowl I power scores nothing |
| endgame | Bowl II pair becomes one coin | constructed boards > Bowl II pair becomes one coin |
| endgame | Two players tie for first cult | constructed boards > Two players tie for first cult |
| endgame | Area tie for first | constructed boards > Area tie for first |
| endgame | Game tie | constructed boards > Game tie |
| endgame | Auto conversion is the default | constructed boards > Auto conversion is the default |
| endgame | Sacrifice during final scoring | remaining scenarios > Sacrifice during final scoring |
| actions | Two builds in one turn rejected | remaining scenarios > Two builds in one turn rejected |
| actions | Build without transform | remaining scenarios > Build without transform |
| actions | Darklings cannot upgrade spades | remaining scenarios > Darklings cannot upgrade spades |
| actions | Stronghold unlocks ability | remaining scenarios > Stronghold unlocks ability |
| actions | Spade bonus card requires a legal transform | remaining scenarios > Spade bonus card requires a legal transform |
| actions | First passer starts next round | remaining scenarios > First passer starts next round |
| game-overview | Valid table size | remaining scenarios > Valid table size |
| game-overview | Reject too many players | remaining scenarios > Reject too many players |
| game-overview | Shared terrain rejected | remaining scenarios > Shared terrain rejected |
| game-overview | Priest supply is limited | remaining scenarios > Priest supply is limited |
| game-overview | Ninth dwelling blocked | remaining scenarios > Ninth dwelling blocked |
| game-overview | Base tile counts | remaining scenarios > Base tile counts |
| game-overview | Opponent resources visible | remaining scenarios > Opponent resources visible |
| towns | Four dwellings are not enough | constructed boards > Four dwellings are not enough |
| towns | Sanctuary lowers the structure count | constructed boards > Sanctuary lowers the structure count |
| towns | Bridge completes a town | constructed boards > Bridge completes a town |
| towns | Eleventh town blocked | constructed boards > Eleventh town blocked |
| towns | Expansion does not create a new town | constructed boards > Expansion does not create a new town |
| towns | Mermaid town across a river | remaining scenarios > Mermaid town across a river |
| towns | Key unlocks space 10 | remaining scenarios > Key unlocks space 10 |
| shipping | Default spade purchase | remaining scenarios > Default spade purchase |
| shipping | Leftover free spade | constructed boards > Leftover free spade |
| shipping | Shipping does not found towns | remaining scenarios > Shipping does not found towns |
| shipping | Bridge needs a neighboring structure | remaining scenarios > Bridge needs a neighboring structure |
| shipping | Fakirs second upgrade rejected | remaining scenarios > Fakirs second upgrade rejected |
| power | Gain crosses from bowl I | remaining scenarios > Gain crosses from bowl I |
| power | Spend requires bowl III | remaining scenarios > Spend requires bowl III |
| power | Convert after an action | remaining scenarios > Convert after an action |
| power | Sacrifice to afford an action | remaining scenarios > Sacrifice to afford an action |
| power | Adjacent dwelling and temple | remaining scenarios > Adjacent dwelling and temple |
| power | Partial take only when bowls are full | remaining scenarios > Partial take only when bowls are full |
| power | Left neighbor answers first | constructed boards > Left neighbor answers first |
| power | Passed player in round 6 | remaining scenarios > Passed player in round 6 |
| power | Six power actions | remaining scenarios > Six power actions |
| power | Second player blocked | remaining scenarios > Second player blocked |
| rounds | Round 1 starts with income | constructed boards > Round 1 starts with income |
| rounds | Dwelling workers | constructed boards > Dwelling workers |
| rounds | Base worker with no dwellings | constructed boards > Base worker with no dwellings |
| rounds | Last active player continues | constructed boards > Last active player continues |
| rounds | Spade bonus cannot buy more spades | remaining scenarios > Spade bonus cannot buy more spades |
| cults | Start positions applied | remaining scenarios > Start positions applied |
| cults | Jump pays skipped spaces | remaining scenarios > Jump pays skipped spaces |
| cults | Three-step order | remaining scenarios > Three-step order |
| cults | One-step return | remaining scenarios > One-step return |
| cults | Blocked from space 10 | remaining scenarios > Blocked from space 10 |
| cults | Second player cannot share space 10 | remaining scenarios > Second player cannot share space 10 |

## Partial checks

- Faction costs and income arrays checks the cost tables, not a live paid upgrade for every faction.
- "Two players have no dummy markers" and "Opponent resources visible" check the shape of the state. The engine has no dummy markers and no hidden player state to leak.
- The intro setup tests check every pictured dwelling against the faction's home terrain. They cannot check the transcription against the rulebook diagrams themselves.

Scenarios that used to check a constant or a value the test had just set now drive the engine on a constructed board. They are in `packages/engine/test/constructed.test.ts`, with shared setup in `test/helpers.ts`.

## Regression tests

`packages/engine/test/regressions.test.ts` holds one or more tests for each engine bug found in review. Each test builds the board it needs and fails against the engine as it was before the fix.

- Reach: shipping follows a single river chain; final area scoring uses the same rule; tunneling and carpet flight award 4 points and can be used to build.
- Towns: the qualifying group is the one marked; a group founds one town; a neighboring structure joins the town; a bridge can complete a town; a Mermaid river town needs a river hex and a qualifying group.
- Priests and power: a one-step cult advance costs the priest; order spaces stay filled; priests on orders count toward the limit of 7; a sacrifice needs two bowl II tokens per token moved.
- Abilities: a marker on cult space 10 stays there; Cultists and Auren keep their favor tile through leech decisions; a Chaos Magicians pass ends the double turn; the Mermaids, Darklings, and Halflings stronghold abilities work once per game.
- Bridges, bonus spades, and passing: a bridge is direct adjacency for both players; cult-bonus spades need ordinary reach; a pass in rounds 1 to 5 takes a bonus card.

A second group covers the later fixes: transform and build as one action, free spades lost at the end of the turn, the Mermaids and Halflings stronghold effects applied when the stronghold is built, the Darklings ordination, leech capacity, the coin on leftover bonus cards after the first draft, the manual final-conversion window, the priest power action with an empty supply, and Giants on Wasteland.

A third group covers the audit findings: the Halflings' stronghold dwelling on any hex dug that turn, the Darklings ordination as part of the stronghold upgrade, and the spade scoring tile under `spadeReward=gained`.

Four older tests asserted the wrong behavior and were corrected: "One-step return", "Mermaid town across a river", "Alchemist power only for a used spade", and "Spade bonus cannot buy more spades".

## Fuzz

After every command the fuzz run also checks that no resource, score, or power bowl is negative, that no player has more than 7 priests, and that no player has more than 12 power tokens.

`fuzz > finishes 200 seeded games across 2-5 players and replay matches` runs seeds 1 through 200. Player count is `2 + (seed % 4)`, so each table size gets 50 games. Each finished game is replayed from its command events.

`legalCommands` now offers conversions, sacrifice, Alchemist trades, bridges, tunneling, carpet flight, and the faction and tile special actions, so the fuzz games use them. A game may take up to 6000 commands. Every tenth game uses the introductory setup.
