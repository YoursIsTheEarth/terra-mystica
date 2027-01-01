import type { Building, GameState, Terrain } from "@terra-mystica/engine";
import type { KeyboardEvent } from "react";
import { BUILDING_NAMES, playerColor, seatName, TERRAIN_COLORS } from "./labels";
import { HEX_POINTS, hexCenter, MAP, MAP_HEIGHT, MAP_WIDTH } from "./layout";

/** Original pieces, drawn around the hex center: the outline, then details drawn on it in white. */
const PIECES: Record<Building, [outline: string, details: string]> = {
  dwelling: ["M-10,10 V-2 L0,-12 L10,-2 V10 Z", "M-2.5,10 V3 H2.5 V10"],
  trading: ["M-15,10 V-1 L-8,-9 L-1,-1 V-14 H7 V-1 H15 V10 Z", "M-10.5,10 V3 H-5.5 V10 M5,4 H10"],
  temple: ["M-15,10 V6 H-12 V-3 H-15 L0,-15 L15,-3 H12 V6 H15 V10 Z", "M-6,6 V-3 M0,6 V-3 M6,6 V-3"],
  stronghold: ["M-15,11 V-13 H-9 V-8 H-3 V-13 H3 V-8 H9 V-13 H15 V11 Z", "M-4,11 V3 Q0,-2 4,3 V11 M-10,-2 H-8 M8,-2 H10"],
  sanctuary: ["M-15,11 V1 Q-15,-9 -4,-11 V-16 H4 V-11 Q15,-9 15,1 V11 Z", "M0,-9 V3 M-5,-3 H5 M-9,11 V7 M9,11 V7"],
};

/** Original line marks, so that an empty hex can be told apart by more than its color. */
const MARKS: Record<Terrain, string> = {
  plains: "M-13,-5 H-3 M1,-5 H5 M-7,2 H9 M-12,9 H-6 M-2,9 H12",
  swamp: "M-13,9 H13 M-7,9 V-5 M0,9 V-10 M7,9 V-3 M-7,-5 v-4 M0,-10 v-4 M7,-3 v-4",
  lakes: "M-14,-4 q3.5,-5 7,0 t7,0 t7,0 t7,0 M-14,6 q3.5,-5 7,0 t7,0 t7,0 t7,0",
  forest: "M-7,-12 L-14,3 H0 Z M-7,3 V9 M7,-6 L1,6 H13 Z M7,6 V11",
  mountains: "M-15,9 L-5,-10 L1,1 L5,-5 L15,9 M-8,-4 L-5,-1 L-3,-5",
  wasteland: "M-12,-7 L-4,-1 L-8,8 M-4,-1 L5,-4 L11,4 M5,-4 L7,-11 M1,9 L5,5",
  desert: "M-15,3 q7,-10 14,0 M-5,9 q8,-11 19,0 M9,-9 a2.5,2.5 0 1 0 0.1,0",
  river: "M-14,-4 q3.5,-5 7,0 t7,0 t7,0 t7,0 M-14,6 q3.5,-5 7,0 t7,0 t7,0 t7,0",
};

interface Props {
  state: GameState;
  names: string[];
  highlighted: Set<string>;
  onHex(hex: string): void;
}

export function MapView({ state, names, highlighted, onHex }: Props) {
  const riverTowns = new Set(state.players.flatMap((player) => player.riverTowns));
  // Highlighted hexes are drawn last so that their outline is not covered by a neighbor.
  const hexes = Object.values(MAP).sort((a, b) => Number(highlighted.has(a.id)) - Number(highlighted.has(b.id)));
  return (
    <svg className="map" viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`} role="group" aria-label="Map">
      {hexes.map((hex) => {
        const cell = state.hexes[hex.id];
        const { x, y } = hexCenter(hex);
        const target = highlighted.has(hex.id);
        const built = cell.building && cell.owner !== null
          ? `, ${BUILDING_NAMES[cell.building]} of ${seatName(state, names, cell.owner)}` : "";
        return (
          <g
            key={hex.id} data-hex={hex.id} transform={`translate(${x} ${y})`} className={target ? "hex target" : "hex"}
            {...(target && {
              role: "button", "aria-label": `Hex ${hex.id}`, tabIndex: 0, onClick: () => onHex(hex.id),
              // Tab moves between the highlighted hexes; Enter or Space picks one.
              onKeyDown: (event: KeyboardEvent<SVGGElement>) => {
                if (event.key !== "Enter" && event.key !== " ") return;
                event.preventDefault();
                onHex(hex.id);
              },
            })}
          >
            <title>{`${hex.id}: ${cell.terrain}${built}${cell.town !== null ? ", in a town" : ""}`}</title>
            <polygon points={HEX_POINTS} fill={TERRAIN_COLORS[cell.terrain]} className={cell.terrain === "river" ? "river" : undefined} />
            {!cell.building && (
              <path
                d={MARKS[cell.terrain]} fill="none" stroke={cell.terrain === "river" ? "#fff" : "#000"}
                strokeOpacity={cell.terrain === "river" ? 0.7 : 0.22} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"
              />
            )}
            {cell.building && cell.owner !== null && (
              <g className="piece">
                <ellipse cy="11" rx="17" ry="4.5" fill="#000" fillOpacity="0.28" />
                <path d={PIECES[cell.building][0]} fill={playerColor(state.players[cell.owner])} stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
                <path d={PIECES[cell.building][1]} fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
              </g>
            )}
            {(cell.town !== null || riverTowns.has(hex.id)) && (
              <path className="town" d="M12,-18 V-8 M12,-18 L20,-15 L12,-12" fill="#fff" stroke="#222" strokeWidth="1.5" />
            )}
            <text y="24" textAnchor="middle">{hex.id}</text>
          </g>
        );
      })}
      {state.players.flatMap((player) => player.bridges.map(([from, to]) => {
        const a = hexCenter(MAP[from]);
        const b = hexCenter(MAP[to]);
        // Leave the middle of each end hex free for its structure.
        const point = (t: number) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
        const line = { x1: point(0.22).x, y1: point(0.22).y, x2: point(0.78).x, y2: point(0.78).y };
        return (
          <g key={`${from}-${to}`} className="bridge">
            <line {...line} stroke="#fff" strokeWidth="9" />
            <line {...line} stroke={playerColor(player)} strokeWidth="6" />
          </g>
        );
      }))}
    </svg>
  );
}
