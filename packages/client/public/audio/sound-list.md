# Terra Mystica sound list (step 1)

Source of names: read-only clone of https://github.com/YoursIsTheEarth/terra-mystica at master `c3407f9` (Dec 31, 2026, 6:07 PM CT), in `/workspace/terra-mystica-audio/repo`. The engine lives in `packages/engine/src/` (not a top-level `engine/`).

How sound can be triggered: the server sends `{ type: "state", view, command, events }` after every accepted command, and `{ type: "reject", reason }` for a refused one (`packages/protocol/src/index.ts`). The engine's `events` array currently holds only one entry per command, `{ type: "command", detail: { cmd } }` (`engine.ts` `run()`), so the client would pick a sound from `command.type` (plus `command.to` / `command.action` / `command.accept`), and spot follow-on results such as a leech offer, a town, income or game over by comparing `view.state` before and after (for example `pending.kind`, `phase`, `round`). Nothing in the client plays audio today.

Make = synthesized by us (original). Source = CC0/CC-BY recording, only where real foley would clearly beat synthesis. Candidate sources are listed in [CREDITS.md](CREDITS.md).

| # | Game action | Engine / client name | Sound | Target length | Priority | Make or source |
|---|---|---|---|---|---|---|
| 1 | Choose faction (setup) | `chooseFaction` | Soft wooden token set down | 0.3 s | nice-to-have | Make |
| 2 | Place starting dwelling (setup) | `placeDwelling` | Same as build dwelling (#3) | 0.3-0.45 s | core | Make |
| 3 | Build dwelling | `build` | Wooden dwelling set on the board: cloth brush, then a short wood knock | 0.3-0.45 s | core | Make (A sample made). Optional CC0 layer: Freesound "wooden crokinole disc piece placed on board" by 5ro4 |
| 4 | Terraform / dig | `transform` (also `tunnel` / `flight` variants) | Two short spade scoops in earth, dry and soft | 0.5-0.8 s | core | Source preferred (granular dirt is hard to synthesize convincingly). Candidates: Freesound "Digging dirt shovel 05" by TRP, "shoveling-dirt" by JeffPearson; Kenney Impact Sounds |
| 5 | Upgrade to trading house | `upgrade` with `to: "trading"` | Dwelling knock plus a slightly larger wooden knock, one step up in pitch | 0.4-0.5 s | core | Make |
| 6 | Upgrade to temple | `upgrade` with `to: "temple"` | Heavier wood/stone placement plus a soft bell or kalimba tone | 0.6-0.8 s | core | Make |
| 7 | Upgrade to sanctuary | `upgrade` with `to: "sanctuary"` | Temple sound, fuller, with a short rising two-note figure | 0.8-1.0 s | core | Make |
| 8 | Upgrade to stronghold | `upgrade` with `to: "stronghold"` | Solid stone-and-wood thud plus a low warm tone | 0.7-0.9 s | core | Make |
| 9 | Bridge | `powerAction` with `action: "bridge"`; Engineers: `special` `engineerBridge` | Two wooden planks laid down, short | 0.4-0.6 s | core | Make (wood knocks synthesize well). Optional CC0: OpenGameArt "100 CC0 metal and wood SFX" |
| 10 | Shipping upgrade | `advanceShipping` | Soft water lap plus a small wooden tick | 0.5-0.7 s | core | Make |
| 11 | Digging upgrade (spade track) | `improveDig` | Spade tap on stone, short | 0.3-0.5 s | nice-to-have | Make |
| 12 | Power action: priest / workers / coins / spades | `powerAction` with `action: "priest" \| "workers" \| "coins" \| "spade1" \| "spade2"` | Soft power whoosh into the matching piece sound (reuse #20 for coins) | 0.4-0.6 s | nice-to-have | Make |
| 13 | Power leech offered | `pending.kind === "leech"` appears for your seat (no command of its own) | Gentle rising two-note question with a small token tap | 0.6-0.8 s | core | Make (both samples made) |
| 14 | Power leech accepted | `leech` with `accept: true` | Power tokens sliding: 2-3 soft glassy ticks moving up | 0.4-0.6 s | core | Make |
| 15 | Power leech declined | `leech` with `accept: false` | Soft muted tick, falling slightly | 0.25-0.4 s | core | Make |
| 16 | Power moving between bowls | Result of `gainPower` / `spendPower` after many commands (compare `bowls` before/after) | Quiet token click, one per step, max 3 clicks | 0.15-0.4 s | nice-to-have | Make |
| 17 | Burning power | `sacrifice` (bowl II to bowl III) | Short breathy flame puff with a low warm tone | 0.4-0.6 s | core | Make |
| 18 | Conversions / exchange | `convert` (power, priest or worker to priest, worker or coin); `alchemist` | Small swap: two quick soft ticks, second one pitched by what you get | 0.3-0.4 s | nice-to-have | Make |
| 19 | Send priest to cult track | `sendPriest` | Priest piece placed (soft wood tap) plus a short step up the track | 0.5-0.7 s | core | Make |
| 20 | Income | `phase` passes through `"income"` in `beginRound()` | A few quiet coin clinks and token ticks | 0.6-0.9 s | core | Source preferred for coins (metal clinks are hard to synthesize). Candidate: Freesound "3) Coins in glass" by 16FPanskaLipovska_Katerina; Kenney Casino Audio (chips) |
| 21 | Advance on cult | `advanceCult()` via `sendPriest`, `cultist`, `special` `bonusCult` / `favorCult` / `aurenCult`, favor tiles | Ascending 3-note figure, one step per cult space | 0.6-0.9 s | core | Make (both samples made) |
| 22 | Cultists' choice | `cultist` | Cult step (#21) or a small power tick | 0.4-0.7 s | nice-to-have | Make |
| 23 | Gain favor tile | `chooseFavor` (pending `favor`) | Tile lifted and set down, with a soft chime | 0.5-0.7 s | core | Make |
| 24 | Found town | `chooseTown` (pending `town`); `special` `mermaidTown` | Warm low chord with a small bell, a little grander | 0.9-1.2 s | core | Make |
| 25 | Cult bonus spades at round end | `cultSpade` (pending `cultBonus`) | Short dig (#4), quieter | 0.4-0.6 s | nice-to-have | Source preferred (same as #4) |
| 26 | Take bonus card | `chooseBonus` (setup); `pass` with `card` | Card picked up and laid on the board | 0.3-0.5 s | core | Source preferred (paper handling). Candidates: Freesound "place_card.mp3" by eggdeng; Kenney Casino Audio |
| 27 | Pass | `pass` | Soft hand of cards set down, low and final for the round | 0.4-0.6 s | core | Make, or reuse #26 |
| 28 | End turn | `endTurn` | Very soft tick, or no sound | 0.15-0.25 s | nice-to-have | Make |
| 29 | Round end | `round` increases / `phase` goes to `"cleanup"` | Short low wooden phrase, 2 notes down | 0.8-1.0 s | core | Make |
| 30 | Faction special actions | `special`: `sandstorm`, `ride`, `chaosDouble`, `giantsDig`, `swarmlingsTrade`, `bonusSpade`, `mermaidTown` | Reuse the matching base sound (dig, build, upgrade, cult) with a light faction color | 0.4-0.8 s | nice-to-have | Make |
| 31 | Final scoring | `phase` goes to `"conversion"` (manual) or scoring runs in `finalScore()` | Gentle counting: soft ascending ticks | 1.0-1.5 s | nice-to-have | Make |
| 32 | Game over | `phase === "over"`; `view.winners` | Short warm closing cadence, 3-4 notes | 1.5-2.5 s | core | Make |
| 33 | UI select (tray item, hex, confirm) | Client only: `Tray.tsx` buttons, `onSelect` | Tiny soft wood or glass tick | 0.08-0.15 s | core | Make |
| 34 | UI cancel | Client only: "Cancel (Esc)" in `Tray.tsx` | Tiny soft tick, lower | 0.08-0.15 s | nice-to-have | Make |
| 35 | Invalid action | Server `reject` message (`Game.tsx` shows "The server refused") or a client-side blocked click | Dull, low, muted knock, clearly "no" but not harsh | 0.2-0.35 s | core | Make (both samples made) |
| 36 | Your-turn alert | Client only: the seat the game waits for (`actingSeats()` in `tray.ts`) becomes yours | Gentle 3-note call, noticeable but calm | 1.2-1.4 s | core | Make (both samples made) |

Counts: 36 rows. Make: 32. Source preferred: 4 (#4 dig, #20 income coins, #25 cult bonus spades which reuses the dig, #26 bonus card). Two more (#3 dwelling, #9 bridge) list optional CC0 foley layers, but are planned as Make.

Note: the invalid-action sound is tied to the server `reject` message, which is the only explicit failure signal the client gets today.
