# Architecture proposal

This document describes the stack and runtime design.

## Recommended stack

Use TypeScript for the rules engine, the authoritative server, and the browser client. Keep the engine as a pure package with no I/O: given a state and a command, it returns either a rejection or a new state plus events. Run the server on Node.js with Fastify for HTTP and the `ws` library for live play. Persist games in SQLite through a small data layer, which is enough for a private table on one VM and keeps Docker simple. Build the GUI with React and Vite, and draw the map, boards, and pieces as original SVG so the table can scale from a desktop window down toward a phone later. Package the server and the built client in one container image, and run it with docker-compose on the VM. Publish the port on localhost only and put Tailscale Serve in front of it on the host. Do not expose the game on a public address.

Python plus a React client would also work, and the old starter used Flask, but one language lets the engine, protocol types, and UI share the same command and event definitions. That matters more than matching the discarded template.

## Authoritative server

The server owns the only legal game state. Clients send intents. The server validates each intent against the current state, applies it, appends an event, and broadcasts the public result.

### State model

A game record holds:

- Setup seed, player count, chosen factions, and the revealed scoring tiles, bonus cards, favor tiles, and town tiles.
- Map hexes, terrain, structures, bridges, and town markers.
- Per-player resources, power bowls, cult positions, shipping, spade exchange, pieces remaining, favor tiles, bonus card, and victory points.
- Round, phase, start player, current actor, pending leech decisions, and pending choices such as favor-tile or town-tile picks.
- The append-only event log.

Terra Mystica is almost entirely open information after setup. Hidden information is limited to unrevealed shuffle order before tiles are placed, and to a player's uncommitted UI plans. The server still withholds nothing that a player at the physical table could see.

### Deterministic validation

The engine must be deterministic. Random setup uses a stored seed. Replaying the seed and the event log must reproduce the same state. Illegal commands are rejected with a reason and do not change state. The engine never trusts a client-computed cost, adjacency, or score.

Pending reactions are part of state. After a build or upgrade, the engine waits for each eligible opponent, clockwise from the active player's left, to accept or refuse power. Only then does the active player finish follow-up choices such as a favor tile. That matches the official timing, including the BoardGameGeek FAQ note that snellman's moderator sometimes reorders those steps for speed.

### Event log and replay

Every accepted command becomes one or more events: resources paid, hex transformed, structure placed, power moved, cult advanced, tile taken, points scored. The log is the source of truth for audit and replay. Snapshots may be stored for faster load, but a snapshot must be rebuildable from the seed and log.

## Network protocol

Use a small JSON protocol over WebSocket, with HTTPS for login-less join on the tailnet.

Suggested messages:

- Client to server: `join`, `command`, `reset`, `ping`.
- Server to client: `welcome`, `state`, `event`, `reject`, `reset`, `pong`.

A command names the game, the acting seat, a client sequence number, and a typed payload such as `transformAndBuild`, `upgrade`, `leech`, or `pass`. The server ignores duplicate sequence numbers from the same seat. Spectators may join read-only.

A table can be reset in place, keeping its seats, links, and options and drawing a new random setup. During a game every seat must vote for it, and a vote can be withdrawn. Once the game is over one seat's vote is enough. Spectators cannot vote. Votes are not saved, so a server restart clears them.

For this private table, seat tokens issued at game creation are enough. Full accounts can wait. Tokens must not be guessable.

## Persistence

SQLite stores games, seats, events, and snapshots. Write the event and the new snapshot in one transaction before broadcasting. On restart, reload unfinished games from the log. Keep a data volume in docker-compose so games survive container replacement.

## Containers

One image holds the server, the engine, and the built client. `Dockerfile` builds the client in a first stage and copies the result into a slim Node runtime that runs as a non-root user. `docker-compose.yml` defines one `game` service with a named volume for SQLite, a restart policy, and a health check on `/api/health`.

Environment variables: `PORT`, `DATA_PATH`, `HOST`, and `ALLOWED_ORIGINS`. There are no secrets in the image.

The game speaks plain HTTP and does not know how players reach it. Outside a container it listens on `127.0.0.1`. Inside one it listens on all of the container's interfaces, and compose publishes that port on the host's `127.0.0.1` only.

See `docs/deployment.md` for how to run it.

## Access model

Whatever carries players to the game runs on the host, in front of the loopback port, and provides HTTPS and the decision about who may connect.

- **Tailscale Serve, the default.** Players join the owner's tailnet, or the owner shares the machine with them, and open the MagicDNS name. Only admitted devices can reach it.
- **Cloudflare Tunnel with Access, for players who will not install Tailscale.** The tunnel forwards a hostname to the loopback port, and an Access policy limits it to named people. A tunnel without a policy is open to the internet and must not be used.
- **Tailscale Funnel, as a fallback.** It is public, so the seat tokens are the only protection.

Not used: router port forwarding, a self-run VPN, or a rented relay server.

Because a tunnel can make the game reachable by people outside the group, the server does not rely on the network alone. Seat and spectator tokens are 32 random bytes, stored hashed, and sent in the first WebSocket message, never in a URL the proxy would log. WebSocket upgrades are checked against the Origin header. Game creation is rate-limited. Nothing is readable without a token.

## GUI

The first GUI is a desktop table:

- Center: hex map with terrain colors, rivers, bridges, and structures.
- Sides or bottom: faction boards with bowls, tracks, pieces, and income.
- Shared areas: cult board, scoring tiles, power actions, favor tiles, town tiles, bonus cards.
- A command tray that only offers legal actions for the current actor, plus conversion buttons on that player's turn.

Mouse is primary. Keyboard shortcuts should cover the common actions and confirm or cancel. Layout uses responsive regions so a later mobile pass can stack the map above the boards without changing the protocol.

Art must be original or openly licensed. Use flat terrain colors, simple structure glyphs, and original icons. Do not trace publisher boards or scan components.

## Milestone plan

1. Rules specs. This milestone. It stops at specs and this proposal.
2. Engine and tests. Implement the pure TypeScript engine against these specs. Cover setup, every action, leeching, towns, cults, faction abilities, and final scoring with scenario tests.
3. GUI. Build the table client against a local server. Verify a full hot-seat or multi-browser game on desktop.
4. Containers and access. Add the Dockerfile, compose file, volume, and health check, with the port published on loopback only. Confirm the game is reachable through Tailscale Serve and not otherwise.
5. Art polish. Replace placeholder glyphs with original table art, improve readability, and only then consider a mobile layout pass.

## Reasons for these choices

A pure engine makes the GIVEN/WHEN/THEN scenarios executable. An authoritative server prevents client-side rules drift. SQLite and a single container match a private VM game. Tailscale gives encrypted access by hostname without publishing the table. SVG keeps the board sharp and original. React and TypeScript are a practical fit for a dense, stateful table UI.
