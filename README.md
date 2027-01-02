# Terra Mystica (unofficial digital table)

A networked multiplayer table for the Terra Mystica base game. The rules engine is authoritative on the server. Players connect over a private Tailscale network. The interface is meant to feel like sitting at the physical board: map, faction boards, pieces, cult tracks, and resources, with mouse and keyboard first and a layout that can later support phones.

Milestone 1 is the rules specs. Milestone 2 adds the pure TypeScript rules engine in `packages/engine`. Run `npm install`, then `npm test`.

## Disclaimer

This is an unofficial fan implementation. It is not affiliated with, endorsed by, or sponsored by Feuerland Spiele, Z-Man Games, Capstone Games, or the designers Helge Ostertag and Jens Drögemüller. Terra Mystica and related names are trademarks of their owners. Specs paraphrase the rules in original wording. No publisher art, scans, or logos are included.

## Specs and design

- [OpenSpec project notes](openspec/project.md)
- [Game overview and components](openspec/specs/game-overview/spec.md)
- [Setup](openspec/specs/setup/spec.md)
- [Map and terraforming](openspec/specs/map-and-terraforming/spec.md)
- [Factions](openspec/specs/factions/spec.md)
- [Buildings](openspec/specs/buildings/spec.md)
- [Power](openspec/specs/power/spec.md)
- [Cults and priests](openspec/specs/cults-and-priests/spec.md)
- [Favor, town, bonus, and scoring tiles](openspec/specs/tiles/spec.md)
- [Rounds and phases](openspec/specs/rounds-and-phases/spec.md)
- [Actions](openspec/specs/actions/spec.md)
- [Shipping and spades](openspec/specs/shipping-and-spades/spec.md)
- [Towns](openspec/specs/towns/spec.md)
- [End-game scoring and tie-breakers](openspec/specs/endgame-scoring/spec.md)
- [Edge cases](openspec/specs/edge-cases/spec.md)
- [Running the table in a container](docs/deployment.md)
- [How to play: a refresher](docs/how-to-play.md)
- [Art credits](packages/client/public/art/CREDITS.md)
- [Sound credits](packages/client/public/audio/CREDITS.md)
- [Architecture proposal](docs/architecture.md)
- [Sources](docs/sources.md)
- [Rules decisions and open items](docs/rules-questions.md)
