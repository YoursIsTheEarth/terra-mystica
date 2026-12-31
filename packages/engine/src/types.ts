import type { FactionId } from "./data.js";
import type { Terrain } from "./map.js";

export type Cult = "fire" | "water" | "earth" | "air";
export type Building = "dwelling" | "trading" | "temple" | "stronghold" | "sanctuary";

export interface GameConfig {
  playerCount: number;
  seed: number;
  startingVp: "current-rulebook" | "original-2012";
  setupMode: "variable" | "intro";
  finalConversion: "auto" | "manual";
  spadeReward: "used" | "gained";
  modules: { templeScoring: boolean; shippingBonus: boolean; promoTowns: boolean };
}

export interface PlayerState {
  seat: number;
  faction: FactionId | null;
  workers: number;
  coins: number;
  /** Priests in hand. */
  priests: number;
  /** Priests left on cult order spaces for the rest of the game. They still count toward the 7-priest limit. */
  priestsSent: number;
  vp: number;
  bowls: [number, number, number];
  cults: Record<Cult, number>;
  shipping: number;
  dig: number;
  passed: boolean;
  bonus: string | null;
  favors: string[];
  towns: string[];
  keys: number;
  bridges: Array<[string, string]>;
  stronghold: boolean;
  sanctuary: boolean;
  /** Once-per-round abilities used this round. Cleared at the start of each round. */
  used: Record<string, boolean>;
  riverTowns: string[];
  freeSpades: number;
}

export interface HexState {
  terrain: Terrain;
  owner: number | null;
  building: Building | null;
  town: number | null;
}

export type Pending =
  | { kind: "faction"; seat: number }
  | { kind: "dwelling"; seat: number; remaining: number }
  | { kind: "bonus"; seat: number }
  | { kind: "leech"; queue: Array<{ seat: number; power: number }>; builder: number; accepted: boolean; favors: number }
  | { kind: "favor"; seat: number; left: number }
  | { kind: "town"; seat: number }
  | { kind: "cultist"; seat: number; favors?: number }
  | { kind: "cultBonus"; seat: number; spades: number }
  | null;

export interface GameState {
  config: GameConfig;
  round: number;
  /** "conversion" is the final window for manual conversions when `finalConversion` is `manual`. */
  phase: "setup" | "income" | "actions" | "cleanup" | "conversion" | "over";
  startSeat: number;
  activeSeat: number;
  players: PlayerState[];
  hexes: Record<string, HexState>;
  scoreTiles: string[];
  bonusRow: string[];
  bonusCoins: Record<string, number>;
  favorPool: Record<string, number>;
  townPool: Record<string, number>;
  powerActions: Record<string, boolean>;
  cultOrders: Record<Cult, boolean[]>;
  pending: Pending;
  dwellingsPlaced: number[];
  setupPass: number;
  actionDone: boolean;
  /** The first hex transformed in the current action. A dwelling may still be built there before the turn ends. */
  digHex: string | null;
  /** Every hex transformed in the current action, in order. */
  dugHexes: string[];
  /** True while the Halflings' stronghold spades are in use: their one dwelling may go on any hex dug this action. */
  digAny: boolean;
  chaosExtra: boolean;
  cult10: Record<Cult, number | null>;
}

export type Command =
  | { type: "chooseFaction"; seat: number; faction: FactionId }
  | { type: "placeDwelling"; seat: number; hex: string }
  | { type: "chooseBonus"; seat: number; card: string }
  | { type: "build"; seat: number; hex: string; tunnel?: boolean; flight?: boolean }
  | { type: "transform"; seat: number; hex: string; to: Terrain; tunnel?: boolean; flight?: boolean }
  | { type: "upgrade"; seat: number; hex: string; to: Building; priests?: number }
  | { type: "advanceShipping"; seat: number }
  | { type: "improveDig"; seat: number }
  | { type: "sendPriest"; seat: number; cult: Cult; steps: 1 | 2 | 3 }
  | { type: "powerAction"; seat: number; action: string; hex?: string; bridge?: [string, string] }
  | { type: "special"; seat: number; action: string; hex?: string; cult?: Cult; bridge?: [string, string]; river?: string; tile?: string }
  | { type: "pass"; seat: number; card?: string }
  | { type: "leech"; seat: number; accept: boolean }
  | { type: "chooseFavor"; seat: number; tile: string }
  | { type: "chooseTown"; seat: number; tile: string }
  | { type: "cultist"; seat: number; cult?: Cult }
  | { type: "cultSpade"; seat: number; hex: string }
  | { type: "convert"; seat: number; from: "power" | "priest" | "worker"; to: "priest" | "worker" | "coin" }
  | { type: "sacrifice"; seat: number; amount: number }
  | { type: "alchemist"; seat: number; direction: "vpToCoin" | "coinToVp" }
  | { type: "endTurn"; seat: number };

export interface GameEvent {
  type: string;
  detail: Record<string, unknown>;
}
