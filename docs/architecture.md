# Architecture proposal

This document recommends a stack and runtime design. It does not implement them. Milestone 1 stops at specs.

## Recommended stack

Use TypeScript for the rules engine, the authoritative server, and the browser client. Keep the engine as a pure package with no I/O: given a state and a command, it returns either a rejection or a new state plus events. Run the server on Node.js with Fastify for HTTP and the `ws` library for live play. Persist games in SQLite through a small data layer, which is enough for a private table on one VM and keeps Docker simple. Build the GUI with React and Vite, and draw the map, boards, and pieces as original SVG so the table can scale from a desktop window down toward a phone later. Package the server and the built client in one container image, and run it with docker-compose on the VM. Put Tailscale on the host, bind the published port to the Tailscale interface or to localhost plus Tailscale Serve, and do not expose the game on a public address.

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

## Containerization plan

Later milestones should add:

- A multi-stage Dockerfile: install, test, build the client, then a slim Node runtime that serves the API, WebSocket, and static files.
- `docker-compose.yml` with one `game` service, a named volume for SQLite, restart policy, and health check.
- Environment variables for port, data path, and public hostname. No secrets in the image.
- The compose file should publish the port only on the Tailscale address or on `127.0.0.1`.

Do not add these files in Milestone 1.

## Tailscale access model

The VM joins the owner's tailnet. Players install Tailscale and open the MagicDNS name, for example `https://terra.<tailnet>.ts.net`. Tailscale Serve or a reverse proxy on the host terminates HTTPS on the tailnet. The game process must not listen on a public interface. Firewall rules should deny the game port on the public NIC. There is no public matchmaking and no internet exposure.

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
4. Containers and Tailscale. Add the Dockerfile, compose file, volume, health check, and tailnet-only bind. Confirm the game is unreachable off the tailnet.
5. Art polish. Replace placeholder glyphs with original table art, improve readability, and only then consider a mobile layout pass.

## Reasons for these choices

A pure engine makes the GIVEN/WHEN/THEN scenarios executable. An authoritative server prevents client-side rules drift. SQLite and a single container match a private VM game. Tailscale gives encrypted access by hostname without publishing the table. SVG keeps the board sharp and original. React and TypeScript are a practical fit for a dense, stateful table UI.
