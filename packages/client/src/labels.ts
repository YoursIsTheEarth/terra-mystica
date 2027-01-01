import { FACTIONS, type Building, type Cult, type FactionId, type GameState, type PlayerState, type Terrain } from "@terra-mystica/engine";

export const CULTS: Cult[] = ["fire", "water", "earth", "air"];

export const CULT_NAMES: Record<Cult, string> = { fire: "Fire", water: "Water", earth: "Earth", air: "Air" };

export const BUILDING_NAMES: Record<Building, string> = {
  dwelling: "Dwelling", trading: "Trading house", temple: "Temple", stronghold: "Stronghold", sanctuary: "Sanctuary",
};

export const TERRAIN_COLORS: Record<Terrain, string> = {
  plains: "#c9a26a", swamp: "#55525c", lakes: "#4a94c8", forest: "#5a9e5c",
  mountains: "#a3a8ae", wasteland: "#c65b45", desert: "#e8d267", river: "#d5e7ef",
};

/** Darker than the terrain, so that a structure stands out on its own home hex. */
const PIECE_COLORS: Record<Terrain, string> = {
  plains: "#74491a", swamp: "#17151c", lakes: "#0c4a7a", forest: "#1a5423",
  mountains: "#555c66", wasteland: "#7c1d10", desert: "#a67f00", river: "#777777",
};

export function playerColor(player: PlayerState): string {
  return player.faction ? PIECE_COLORS[FACTIONS[player.faction].home] : "#777777";
}

export const FACTION_NAMES: Record<FactionId, string> = {
  fakirs: "Fakirs", nomads: "Nomads", chaos: "Chaos Magicians", giants: "Giants", swarmlings: "Swarmlings",
  mermaids: "Mermaids", dwarves: "Dwarves", engineers: "Engineers", halflings: "Halflings", cultists: "Cultists",
  alchemists: "Alchemists", darklings: "Darklings", auren: "Auren", witches: "Witches",
};

export const FACTION_ABILITIES: Record<FactionId, string> = {
  fakirs: "Carpet flight skips 1 hex for 1 priest and scores 4 VP. Stronghold: skip up to 2 hexes.",
  nomads: "Third starting dwelling. Stronghold: once per round, turn an adjacent land hex into desert.",
  chaos: "2 favor tiles per temple or sanctuary. Stronghold: once per round, take two actions in a row.",
  giants: "Always pay 2 spades to make wasteland. Stronghold: 2 free spades once per round.",
  swarmlings: "+3 workers per town. Stronghold: once per round, a free trading house upgrade.",
  mermaids: "May skip one river hex when founding a town. Stronghold: a free shipping step.",
  dwarves: "Tunneling skips 1 hex for 2 workers and scores 4 VP. Stronghold: tunneling costs 1 worker.",
  engineers: "Bridges for 2 workers. Stronghold: when passing, 3 VP per bridge joining two own structures.",
  halflings: "+1 VP per spade. Stronghold: 3 spades at once.",
  cultists: "1 cult step when an opponent takes power from your building, or 1 power if all refuse.",
  alchemists: "Trade 1 VP for 1 coin, or 2 coins for 1 VP. Stronghold: 12 power, then 2 power per spade.",
  darklings: "Pay 1 priest per spade and score 2 VP for each. Stronghold: turn up to 3 workers into priests once.",
  auren: "Stronghold: 1 favor tile, then once per round 2 steps on one cult.",
  witches: "+5 VP per town. Stronghold: once per round, a free dwelling on any empty forest hex.",
};

export const SCORE_TILES: Record<string, { action: string; bonus: string }> = {
  SCORE1: { action: "2 VP per spade", bonus: "1 coin per Earth step" },
  SCORE2: { action: "5 VP per town", bonus: "1 spade per 4 Earth" },
  SCORE3: { action: "2 VP per dwelling", bonus: "1 priest per 4 Water" },
  SCORE4: { action: "5 VP per stronghold or sanctuary", bonus: "1 worker per 2 Fire" },
  SCORE5: { action: "2 VP per dwelling", bonus: "4 power per 4 Fire" },
  SCORE6: { action: "3 VP per trading house", bonus: "1 spade per 4 Water" },
  SCORE7: { action: "5 VP per stronghold or sanctuary", bonus: "1 worker per 2 Air" },
  SCORE8: { action: "3 VP per trading house", bonus: "1 spade per 4 Air" },
};

const BONUS_CARDS: Record<string, string> = {
  BON1: "2 coins; 1 free spade each round",
  BON2: "4 coins; 1 cult step each round",
  BON3: "6 coins",
  BON4: "3 power; shipping +1",
  BON5: "1 worker, 3 power",
  BON6: "2 workers; pass: 4 VP for stronghold, 4 VP for sanctuary",
  BON7: "1 worker; pass: 2 VP per trading house",
  BON8: "1 priest",
  BON9: "2 coins; pass: 1 VP per dwelling",
};

const FAVOR_TILES: Record<string, string> = {
  FAV1: "Fire +3",
  FAV2: "Water +3",
  FAV3: "Earth +3",
  FAV4: "Air +3",
  FAV5: "Fire +2; towns need power 6",
  FAV6: "Water +2; 1 cult step each round",
  FAV7: "Earth +2; income 1 worker, 1 power",
  FAV8: "Air +2; income 4 power",
  FAV9: "Fire +1; income 3 coins",
  FAV10: "Water +1; 3 VP per trading house built",
  FAV11: "Earth +1; 2 VP per dwelling built",
  FAV12: "Air +1; pass: 2/3/3/4 VP for 1/2/3/4 trading houses",
};

const TOWN_TILES: Record<string, string> = {
  coins: "5 VP, 6 coins",
  workers: "7 VP, 2 workers",
  priest: "9 VP, 1 priest",
  power: "6 VP, 8 power",
  cults: "8 VP, 1 step on each cult",
};

const POWER_ACTIONS: Record<string, string> = {
  bridge: "Bridge (3 power)",
  priest: "1 priest (3 power)",
  workers: "2 workers (4 power)",
  coins: "7 coins (4 power)",
  spade1: "1 spade (4 power)",
  spade2: "2 spades (6 power)",
};

// Tiles from optional modules have no text yet, so they show their id.
export const bonusLabel = (card: string) => BONUS_CARDS[card] ?? card;
export const favorLabel = (tile: string) => FAVOR_TILES[tile] ?? tile;
export const townLabel = (tile: string) => TOWN_TILES[tile] ?? tile;
export const powerActionLabel = (action: string) => POWER_ACTIONS[action] ?? action;

export function seatName(state: GameState, names: string[], seat: number): string {
  const faction = state.players[seat].faction;
  return faction ? `${names[seat]} (${FACTION_NAMES[faction]})` : names[seat];
}
