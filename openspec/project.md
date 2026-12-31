# Terra Mystica digital table

## Purpose

These specifications describe a faithful digital implementation of the Terra Mystica base game for 2 to 5 players. Later milestones will build a deterministic server-side rules engine, a table-style GUI, and a Docker deployment reachable only on a Tailscale network.

## Scope

In scope for the rules engine:

- The printed base game: 14 factions, the original map, 8 scoring tiles, 9 bonus cards, 12 favor-tile types, and 10 town tiles.
- Official errata that later rulebooks folded in: scoring-tile placement, Mermaids Stronghold wording, and the Cultists leech reward.
- Designer and publisher clarifications collected in the BoardGameGeek FAQ.

Out of scope unless Luke later expands the project:

- Fire & Ice, Merchants of the Sea, and special landscapes.
- Variable turn order, faction auctions, and unofficial 2-player dummy factions.
- Publisher artwork.

Optional modules, off by default: the temple scoring tile, the shipping bonus card, and the 4 Essen 2013 promo town tiles.

## Spec conventions

Each capability lives in `openspec/specs/<capability>/spec.md`. Requirements use SHALL. Scenarios use GIVEN / WHEN / THEN so engine tests can be written directly from them.

Numbers that appear only on faction boards (starting resources, income tracks, upgrade costs, shipping rewards) were cross-checked against the open implementation at terra.snellman.net. Starting victory points default to the current Feuerland rulebook preset. See `docs/sources.md` and `docs/rules-questions.md`.

## Decisions

Owner decisions are recorded in `docs/rules-questions.md`. Defaults: current-rulebook starting points, original tile counts, set-aside scoring-tile redraw, printed 2-player rules, no variable turn order, intro setup as an option, `finalConversion=auto`, and `spadeReward=used`.
