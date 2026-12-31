import type { Terrain } from "./map.js";

export type FactionId =
  | "fakirs" | "nomads" | "chaos" | "giants" | "swarmlings" | "mermaids"
  | "dwarves" | "engineers" | "halflings" | "cultists" | "alchemists"
  | "darklings" | "auren" | "witches";

export interface FactionDef {
  id: FactionId;
  home: Terrain;
  workers: number;
  coins: number;
  priests: number;
  bowls: [number, number, number];
  cults: Partial<Record<"fire" | "water" | "earth" | "air", number>>;
  shipping: number;
  shippingMax: number;
  dwellingIncome: number[];
  dwellingCost: [number, number];
  tradeCost: [number, number, number];
  templeCost: [number, number];
  strongholdCost: [number, number];
  sanctuaryCost: [number, number];
  startVp: number;
}

const DW = [1, 2, 3, 4, 5, 6, 7, 8, 8];

export const FACTIONS: Record<FactionId, FactionDef> = {
  fakirs: f("fakirs", "desert", 3, 15, 0, [7, 5, 0], { fire: 1, air: 1 }, 0, 0, DW, [1, 2], [2, 6, 3], [2, 5], [4, 10], [4, 6], 30),
  nomads: f("nomads", "desert", 2, 15, 0, [5, 7, 0], { fire: 1, earth: 1 }, 0, 3, DW, [1, 2], [2, 6, 3], [2, 5], [4, 8], [4, 6], 20),
  chaos: f("chaos", "wasteland", 4, 15, 0, [5, 7, 0], { fire: 2 }, 0, 3, DW, [1, 2], [2, 6, 3], [2, 5], [4, 4], [4, 8], 20),
  giants: f("giants", "wasteland", 3, 15, 0, [5, 7, 0], { fire: 1, air: 1 }, 0, 3, DW, [1, 2], [2, 6, 3], [2, 5], [4, 6], [4, 6], 25),
  swarmlings: f("swarmlings", "lakes", 8, 20, 0, [3, 9, 0], { fire: 1, water: 1, earth: 1, air: 1 }, 0, 3, [2, 3, 4, 5, 6, 7, 8, 9, 9], [2, 3], [3, 8, 4], [3, 6], [5, 8], [5, 8], 20),
  mermaids: f("mermaids", "lakes", 3, 15, 0, [3, 9, 0], { water: 2 }, 1, 5, DW, [1, 2], [2, 6, 3], [2, 5], [4, 6], [4, 8], 20),
  dwarves: f("dwarves", "mountains", 3, 15, 0, [5, 7, 0], { earth: 2 }, 0, 0, DW, [1, 2], [2, 6, 3], [2, 5], [4, 6], [4, 6], 20),
  engineers: f("engineers", "mountains", 2, 10, 0, [3, 9, 0], {}, 0, 3, [0, 1, 2, 2, 3, 4, 4, 5, 6], [1, 1], [1, 4, 2], [1, 4], [3, 6], [3, 6], 15),
  halflings: f("halflings", "plains", 3, 15, 0, [3, 9, 0], { earth: 1, air: 1 }, 0, 3, DW, [1, 2], [2, 6, 3], [2, 5], [4, 8], [4, 6], 20),
  cultists: f("cultists", "plains", 3, 15, 0, [5, 7, 0], { fire: 1, earth: 1 }, 0, 3, DW, [1, 2], [2, 6, 3], [2, 5], [4, 8], [4, 8], 15),
  alchemists: f("alchemists", "swamp", 3, 15, 0, [5, 7, 0], { fire: 1, water: 1 }, 0, 3, DW, [1, 2], [2, 6, 3], [2, 5], [4, 6], [4, 6], 25),
  darklings: f("darklings", "swamp", 1, 15, 1, [5, 7, 0], { water: 1, earth: 1 }, 0, 3, DW, [1, 2], [2, 6, 3], [2, 5], [4, 6], [4, 10], 15),
  auren: f("auren", "forest", 3, 15, 0, [5, 7, 0], { water: 1, air: 1 }, 0, 3, DW, [1, 2], [2, 6, 3], [2, 5], [4, 6], [4, 8], 25),
  witches: f("witches", "forest", 3, 15, 0, [5, 7, 0], { air: 2 }, 0, 3, DW, [1, 2], [2, 6, 3], [2, 5], [4, 6], [4, 6], 20),
};

function f(
  id: FactionId, home: Terrain, workers: number, coins: number, priests: number,
  bowls: [number, number, number], cults: FactionDef["cults"], shipping: number, shippingMax: number,
  dwellingIncome: number[], dwellingCost: [number, number], tradeCost: [number, number, number],
  templeCost: [number, number], strongholdCost: [number, number], sanctuaryCost: [number, number], startVp: number,
): FactionDef {
  return { id, home, workers, coins, priests, bowls, cults, shipping, shippingMax, dwellingIncome, dwellingCost, tradeCost, templeCost, strongholdCost, sanctuaryCost, startVp };
}

export const INTRO_FACTIONS: Record<number, FactionId[]> = {
  2: ["witches", "nomads"],
  3: ["witches", "nomads", "alchemists"],
  4: ["witches", "nomads", "halflings", "mermaids"],
  5: ["witches", "nomads", "halflings", "mermaids", "giants"],
};

export const SCORE_TILES = ["SCORE1", "SCORE2", "SCORE3", "SCORE4", "SCORE5", "SCORE6", "SCORE7", "SCORE8"] as const;
export const BONUS_CARDS = ["BON1", "BON2", "BON3", "BON4", "BON5", "BON6", "BON7", "BON8", "BON9"] as const;
export const FAVOR_TILES = ["FAV1", "FAV2", "FAV3", "FAV4", "FAV5", "FAV6", "FAV7", "FAV8", "FAV9", "FAV10", "FAV11", "FAV12"] as const;
export const TOWN_TILES = ["coins", "workers", "priest", "power", "cults"] as const;
export const PROMO_TOWNS = ["TW6", "TW7", "TW8"] as const;

/** TODO: intro dwelling hexes, scoring-tile order, and bonus-card sets are only in the rulebook diagrams (p.5-6). No snellman or other open source transcribed them. */
export const INTRO_HEXES: Record<number, Record<string, string[]>> | null = null;
