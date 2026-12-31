export type Terrain =
  | "plains"
  | "swamp"
  | "lakes"
  | "forest"
  | "mountains"
  | "wasteland"
  | "desert"
  | "river";

export interface Hex {
  id: string;
  terrain: Terrain;
  row: number;
  col: number;
}

const RAW = [
  "plains mountains forest lakes desert wasteland plains swamp wasteland forest lakes wasteland swamp",
  "desert river river plains swamp river river desert swamp river river desert",
  "river river swamp river mountains river forest river forest river mountains river river",
  "forest lakes desert river river wasteland lakes river wasteland river wasteland plains",
  "swamp plains wasteland lakes swamp plains mountains desert river river forest swamp lakes",
  "mountains forest river river desert forest river river river plains mountains plains",
  "river river river mountains river wasteland river forest river desert swamp lakes desert",
  "desert lakes plains river river river lakes swamp river mountains plains mountains",
  "wasteland swamp mountains lakes wasteland forest desert plains mountains river lakes forest wasteland",
].map((row) => row.split(" "));

export const CYCLE: Terrain[] = [
  "plains",
  "swamp",
  "lakes",
  "forest",
  "mountains",
  "wasteland",
  "desert",
];

export const BRIDGE_SLOTS: Array<[string, string]> = [
  ["A3", "C1"], ["A7", "C3"], ["A11", "C5"], ["B1", "C1"], ["B1", "D1"],
  ["B2", "C1"], ["B3", "C3"], ["B4", "C3"], ["B5", "C5"], ["B6", "C5"],
  ["B6", "D8"], ["C2", "D3"], ["C2", "D4"], ["C2", "E5"], ["C4", "D5"],
  ["C5", "D6"], ["D6", "E8"], ["D6", "E9"], ["E4", "G1"], ["E8", "G3"],
  ["F1", "H1"], ["F2", "G1"], ["F2", "H2"], ["F3", "G1"], ["F4", "G3"],
  ["G2", "H4"], ["G2", "I6"], ["G4", "H5"], ["H6", "I9"],
];

export function buildMap(): Record<string, Hex> {
  const hexes: Record<string, Hex> = {};
  const rows = "ABCDEFGHI";
  let river = 0;
  RAW.forEach((cells, row) => {
    let land = 1;
    cells.forEach((terrain, col) => {
      const id = terrain === "river" ? `r${river++}` : `${rows[row]}${land++}`;
      hexes[id] = { id, terrain: terrain as Terrain, row, col };
    });
  });
  return hexes;
}

const NEIGHBOR_CACHE = new WeakMap<Record<string, Hex>, Map<string, string[]>>();

/** Edge neighbors of a hex. The result is cached per map and must not be mutated. */
export function neighbors(hexes: Record<string, Hex>, id: string): string[] {
  let cache = NEIGHBOR_CACHE.get(hexes);
  if (!cache) NEIGHBOR_CACHE.set(hexes, (cache = new Map()));
  let found = cache.get(id);
  if (!found) cache.set(id, (found = computeNeighbors(hexes, id)));
  return found;
}

function computeNeighbors(hexes: Record<string, Hex>, id: string): string[] {
  const hex = hexes[id];
  const found: string[] = [];
  for (const other of Object.values(hexes)) {
    if (other.id === id) continue;
    const sameRow = other.row === hex.row && Math.abs(other.col - hex.col) === 1;
    const even = hex.row % 2 === 0;
    const adjRow = Math.abs(other.row - hex.row) === 1;
    const cols = even ? [hex.col - 1, hex.col] : [hex.col, hex.col + 1];
    if (sameRow || (adjRow && cols.includes(other.col))) found.push(other.id);
  }
  return found;
}

export function cycleDistance(from: Terrain, to: Terrain): number {
  const a = CYCLE.indexOf(from);
  const b = CYCLE.indexOf(to);
  if (a < 0 || b < 0) return 99;
  const diff = Math.abs(a - b);
  return Math.min(diff, 7 - diff);
}

export function slotKey(a: string, b: string): string {
  return [a, b].sort().join("-");
}
