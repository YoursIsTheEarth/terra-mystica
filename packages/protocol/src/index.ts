/**
 * Wire protocol between the table client and the authoritative server.
 * Types only. The server owns the game state; clients send intents.
 */
import type { Command, GameConfig, GameEvent, GameState } from "@terra-mystica/engine";

/** Default address of the local server. It listens on loopback only. */
export const DEFAULT_PORT = 8787;
export const API_PREFIX = "/api";
export const WS_PATH = "/ws";

// ---- HTTP ----

/** POST /api/games */
export interface CreateGameRequest {
  playerCount: number;
  /** Omitted fields take the engine defaults from `defaultConfig`. A missing seed is chosen by the server. */
  config?: Partial<Omit<GameConfig, "playerCount">>;
  /** Display names by seat. Missing names default to "Player N". */
  names?: string[];
}

export interface CreateGameResponse {
  gameId: string;
  /** One secret token per seat, in seat order. Shown once, to the creator only. */
  seatTokens: string[];
  /** Read-only access. Spectators need it too: nothing is readable without a token. */
  spectatorToken: string;
}

export interface ErrorResponse {
  error: string;
}

// ---- WebSocket, client to server ----

export type ClientMessage =
  /** First message on every socket. Tokens travel here, never in the URL. Several seat tokens allow hot-seat play. */
  | { type: "join"; gameId: string; tokens: string[] }
  /** `clientSeq` rises by one per command from this socket. The server ignores a repeat. */
  | { type: "command"; clientSeq: number; command: Command }
  | { type: "ping" };

// ---- WebSocket, server to client ----

export interface TableView {
  gameId: string;
  names: string[];
  /** Count of accepted commands so far. */
  version: number;
  state: GameState;
  /** Legal commands for the seats this socket controls. Empty for spectators. */
  legal: Command[];
  /** Winning seats once the game is over, otherwise empty. */
  winners: number[];
}

export type ServerMessage =
  /** Reply to `join`. `seats` are the seats this socket controls; empty means spectator. */
  | { type: "welcome"; seats: number[]; view: TableView }
  /** Sent to every socket in the game after each accepted command. */
  | { type: "state"; view: TableView; command: Command; events: GameEvent[] }
  /** The command was refused and the state is unchanged. `clientSeq` is absent when the join itself failed. */
  | { type: "reject"; clientSeq?: number; reason: string }
  | { type: "pong" };
