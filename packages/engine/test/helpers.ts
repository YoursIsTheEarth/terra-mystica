import { apply, readyGame, validate } from "../src/index.js";
import type { FactionId } from "../src/data.js";
import type { Terrain } from "../src/map.js";
import type { Building, Command, GameState } from "../src/types.js";

export const act = (state: GameState, cmd: Command) => apply(state, cmd).state;
export const ok = (state: GameState, cmd: Command) => validate(state, cmd).ok;

/**
 * A started round-1 game with seat 0 to act, an empty board, and nothing random left in play:
 * no scoring tile for the round, fixed bonus cards, and no coins on the cards.
 */
export function table(factions: FactionId[] = ["witches", "nomads"]): GameState {
  const state = readyGame(factions);
  state.activeSeat = 0;
  state.pending = null;
  state.scoreTiles[0] = "NONE";
  for (const cell of Object.values(state.hexes)) if (cell.owner !== null) { cell.owner = null; cell.building = null; }
  const held = ["BON8", "BON9", "BON1", "BON2", "BON4"];
  state.players.forEach((player, seat) => { player.bonus = held[seat]; });
  state.bonusRow = ["BON3", "BON6", "BON7"];
  state.bonusCoins = {};
  return state;
}

export function put(state: GameState, hex: string, seat: number, building: Building, terrain: Terrain) {
  state.hexes[hex] = { terrain, owner: seat, building, town: null };
}

/** Leaves a player with nothing that scores or converts, and an empty bowl III. */
export function strip(state: GameState, seat: number) {
  const player = state.players[seat];
  player.workers = 0;
  player.coins = 0;
  player.priests = 0;
  player.bowls = [12, 0, 0];
  player.cults = { fire: 0, water: 0, earth: 0, air: 0 };
}

export function declineLeeches(state: GameState): GameState {
  let next = state;
  while (next.pending?.kind === "leech") next = act(next, { type: "leech", seat: next.pending.queue[0].seat, accept: false });
  return next;
}

/** Ends seat 0's turn and hands the next turn straight back to seat 0. */
export function nextTurn(state: GameState): GameState {
  const next = act(state, { type: "endTurn", seat: 0 });
  next.activeSeat = 0;
  return next;
}

/** Every player passes, taking the first card in the row, and unused cult-bonus spades are given up. */
export function passRound(state: GameState): GameState {
  const round = state.round;
  let next = state;
  while ((next.round === round && next.phase === "actions") || next.phase === "cleanup") {
    if (next.pending?.kind === "cultBonus") next = act(next, { type: "cultSpade", seat: next.pending.seat, hex: "" });
    else if (next.actionDone) next = act(next, { type: "endTurn", seat: next.activeSeat });
    else next = act(next, { type: "pass", seat: next.activeSeat, card: next.round < 6 ? next.bonusRow[0] : undefined });
  }
  return next;
}

/** Plays the last pass of round 6 and returns the finished game with each seat's points from final scoring. */
export function finish(state: GameState): { over: GameState; gain: number[] } {
  const last = state.players.length - 1;
  state.round = 6;
  state.players.forEach((player, seat) => { player.passed = seat !== last; });
  state.activeSeat = last;
  state.actionDone = false;
  // BON3 scores nothing on passing, so the gain is final scoring alone.
  state.players[last].bonus = "BON3";
  const before = state.players.map((player) => player.vp);
  const over = act(state, { type: "pass", seat: last });
  return { over, gain: over.players.map((player, seat) => player.vp - before[seat]) };
}
