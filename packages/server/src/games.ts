import { createHash, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { apply, createGame, defaultConfig, legalCommands, validate, winners, type Command, type GameConfig, type GameEvent, type GameState } from "@terra-mystica/engine";
import type { CreateGameRequest, CreateGameResponse, TableView } from "@terra-mystica/protocol";
import { parseCommand } from "./commands.js";

interface Game {
  config: GameConfig;
  /** Seats that want the table reset. Kept in memory only, so a restart clears the votes. */
  resetVotes: Set<number>;
  names: string[];
  seatHashes: string[];
  spectatorHash: string;
  version: number;
  state: GameState;
  /** Legal commands for every seat. */
  legal: Command[];
}

/** A saved game that cannot be loaded. Other games are unaffected. */
export class DamagedGame extends Error {}

export type SubmitResult = { ok: true; command: Command; events: GameEvent[] } | { ok: false; reason: string };

const newToken = () => randomBytes(32).toString("base64url");
const hash = (token: string) => createHash("sha256").update(token).digest("hex");
const matches = (token: string, stored: string) => timingSafeEqual(Buffer.from(hash(token)), Buffer.from(stored));

/** Every game on this server. All methods are synchronous, so commands are processed strictly one at a time. */
export class Games {
  readonly #db: DatabaseSync;
  readonly #loaded = new Map<string, Game>();

  constructor(dataPath: string) {
    mkdirSync(dirname(dataPath), { recursive: true });
    this.#db = new DatabaseSync(dataPath);
    this.#db.exec(`
      CREATE TABLE IF NOT EXISTS games (
        id TEXT PRIMARY KEY,
        config TEXT NOT NULL,
        names TEXT NOT NULL,
        seat_hashes TEXT NOT NULL,
        spectator_hash TEXT NOT NULL,
        snapshot TEXT NOT NULL,
        version INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS commands (
        game_id TEXT NOT NULL REFERENCES games (id),
        idx INTEGER NOT NULL,
        command TEXT NOT NULL,
        PRIMARY KEY (game_id, idx)
      );
    `);
  }

  /** The request must already have the shape of `CreateGameRequest`. */
  create(request: CreateGameRequest): CreateGameResponse {
    const { playerCount } = request;
    const config: GameConfig = { ...defaultConfig(playerCount, randomInt(2 ** 32)), ...request.config };
    const state = createGame(config);
    const names = state.players.map(({ seat }) => request.names?.[seat]?.trim() || `Player ${seat + 1}`);
    const gameId = randomBytes(9).toString("base64url");
    const seatTokens = state.players.map(newToken);
    const spectatorToken = newToken();
    this.#db.prepare("INSERT INTO games (id, config, names, seat_hashes, spectator_hash, snapshot, version) VALUES (?, ?, ?, ?, ?, ?, 0)")
      .run(gameId, JSON.stringify(config), JSON.stringify(names), JSON.stringify(seatTokens.map(hash)), hash(spectatorToken), JSON.stringify(state));
    return { gameId, seatTokens, spectatorToken };
  }

  /** The seats these tokens control, empty for a spectator, or null when no token is valid. */
  join(gameId: string, tokens: string[]): number[] | null {
    const game = this.#find(gameId);
    if (!game) return null;
    const seats = game.seatHashes.flatMap((stored, seat) => (tokens.some((token) => matches(token, stored)) ? [seat] : []));
    return seats.length || tokens.some((token) => matches(token, game.spectatorHash)) ? seats : null;
  }

  view(gameId: string, seats: number[]): TableView {
    const { names, version, state, legal, resetVotes } = this.#get(gameId);
    return {
      gameId, names, version, state, legal: legal.filter((cmd) => seats.includes(cmd.seat)), winners: winners(state),
      resetVotes: [...resetVotes].sort((a, b) => a - b),
    };
  }

  /** Applies and saves one command from someone who controls `seats`. A refusal changes nothing. */
  submit(gameId: string, seats: number[], input: unknown): SubmitResult {
    const game = this.#get(gameId);
    const command = parseCommand(input);
    if (!command) return { ok: false, reason: "malformed command" };
    if (!seats.includes(command.seat)) return { ok: false, reason: "you do not control that seat" };
    const verdict = validate(game.state, command);
    if (!verdict.ok) return verdict;
    const { state, events } = apply(game.state, command);
    const legal = legalCommands(state);
    this.#save(gameId, game.version, command, state);
    game.version++;
    game.state = state;
    game.legal = legal;
    return { ok: true, command, events };
  }

  /**
   * Records or withdraws the reset vote of `seats`. The table starts again, with the same seats, tokens and options
   * but a new seed, once every seat has voted, or on the first vote when the game is over.
   */
  voteReset(gameId: string, seats: number[], vote: boolean): void {
    const game = this.#get(gameId);
    for (const seat of seats) {
      if (vote) game.resetVotes.add(seat);
      else game.resetVotes.delete(seat);
    }
    const agreed = game.state.phase === "over" ? game.resetVotes.size > 0 : game.resetVotes.size === game.seatHashes.length;
    if (!agreed) return;
    const config = { ...game.config, seed: randomInt(2 ** 32) };
    const state = createGame(config);
    this.#db.exec("BEGIN");
    try {
      this.#db.prepare("DELETE FROM commands WHERE game_id = ?").run(gameId);
      this.#db.prepare("UPDATE games SET config = ?, snapshot = ?, version = 0 WHERE id = ?").run(JSON.stringify(config), JSON.stringify(state), gameId);
      this.#db.exec("COMMIT");
    } catch (error) {
      if (this.#db.isTransaction) this.#db.exec("ROLLBACK");
      throw error;
    }
    Object.assign(game, { config, state, version: 0, legal: legalCommands(state) });
    game.resetVotes.clear();
  }

  /** Recomputes the state from the config and the command log, without the snapshot. Throws if the log does not replay. */
  rebuild(gameId: string): GameState {
    const row = this.#db.prepare("SELECT config FROM games WHERE id = ?").get(gameId) as { config: string };
    const log = this.#db.prepare("SELECT idx, command FROM commands WHERE game_id = ? ORDER BY idx").all(gameId) as Array<{ idx: number; command: string }>;
    let state = createGame(JSON.parse(row.config));
    log.forEach(({ idx, command }, position) => {
      const parsed = parseCommand(JSON.parse(command));
      if (idx !== position || !parsed) throw new Error(`command ${position} is missing or malformed`);
      const verdict = validate(state, parsed);
      if (!verdict.ok) throw new Error(`command ${position} is illegal: ${verdict.reason}`);
      state = apply(state, parsed).state;
    });
    return state;
  }

  close() {
    this.#db.close();
  }

  #save(gameId: string, index: number, command: Command, state: GameState) {
    this.#db.exec("BEGIN");
    try {
      this.#db.prepare("INSERT INTO commands (game_id, idx, command) VALUES (?, ?, ?)").run(gameId, index, JSON.stringify(command));
      this.#db.prepare("UPDATE games SET snapshot = ?, version = ? WHERE id = ?").run(JSON.stringify(state), index + 1, gameId);
      this.#db.exec("COMMIT");
    } catch (error) {
      if (this.#db.isTransaction) this.#db.exec("ROLLBACK");
      throw error;
    }
  }

  #get(gameId: string): Game {
    const game = this.#find(gameId);
    if (!game) throw new Error("unknown game");
    return game;
  }

  #find(gameId: string): Game | undefined {
    const loaded = this.#loaded.get(gameId);
    if (loaded) return loaded;
    const row = this.#db.prepare("SELECT * FROM games WHERE id = ?").get(gameId) as Record<string, string> | undefined;
    if (!row) return undefined;
    // The command log is the source of truth. The snapshot and version are checked against it on every load.
    let game: Game;
    try {
      const state = this.rebuild(gameId);
      const { count } = this.#db.prepare("SELECT COUNT(*) AS count FROM commands WHERE game_id = ?").get(gameId) as { count: number };
      if (Number(row.version) !== Number(count)) throw new Error(`version ${row.version} does not match ${count} logged commands`);
      if (JSON.stringify(state) !== JSON.stringify(JSON.parse(row.snapshot))) throw new Error("snapshot does not match the command log");
      game = {
        config: JSON.parse(row.config), resetVotes: new Set(),
        names: JSON.parse(row.names), seatHashes: JSON.parse(row.seat_hashes), spectatorHash: row.spectator_hash,
        version: Number(row.version), state, legal: legalCommands(state),
      };
    } catch (error) {
      console.error(`game ${gameId} is damaged:`, error);
      throw new DamagedGame("saved game is damaged");
    }
    this.#loaded.set(gameId, game);
    return game;
  }
}
