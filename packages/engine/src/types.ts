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
  priests: number;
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
}

export interface HexState {
  terrain: Terrain;
  owner: number | null;
  building: Building | null;
}

export type Pending =
  | { kind: "faction"; seat: number }
  | { kind: "dwelling"; seat: number; remaining: number }
  | { kind: "bonus"; seat: number }
  | { kind: "leech"; queue: Array<{ seat: number; power: number }>; builder: number }
  | { kind: "favor"; seat: number; left: number }
  | { kind: "town"; seat: number }
  | { kind: "cultist"; seat: number }
  | null;

export interface GameState {
  config: GameConfig;
  round: number;
  phase: "setup" | "income" | "actions" | "over";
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
  pending: Pending;
  dwellingsPlaced: number[];
  setupPass: number;
}

export type Command =
  | { type: "chooseFaction"; seat: number; faction: FactionId }
  | { type: "placeDwelling"; seat: number; hex: string }
  | { type: "chooseBonus"; seat: number; card: string }
  | { type: "build"; seat: number; hex: string }
  | { type: "transform"; seat: number; hex: string; to: Terrain }
  | { type: "upgrade"; seat: number; hex: string; to: Building }
  | { type: "advanceShipping"; seat: number }
  | { type: "improveDig"; seat: number }
  | { type: "sendPriest"; seat: number; cult: Cult; steps: 1 | 2 | 3 }
  | { type: "powerAction"; seat: number; action: string; hex?: string; bridge?: [string, string] }
  | { type: "pass"; seat: number; card?: string }
  | { type: "leech"; seat: number; accept: boolean }
  | { type: "chooseFavor"; seat: number; tile: string }
  | { type: "chooseTown"; seat: number; tile: string }
  | { type: "convert"; seat: number; from: "power" | "priest" | "worker"; to: "priest" | "worker" | "coin" }
  | { type: "alchemist"; seat: number; direction: "vpToCoin" | "coinToVp" };

export interface GameEvent {
  type: string;
  detail: Record<string, unknown>;
}

export interface SetupInput {
  config: GameConfig;
}
