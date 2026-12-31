import type { Building, GameState } from "@terra-mystica/engine";
import type { KeyboardEvent } from "react";
import { BUILDING_NAMES, playerColor, seatName, TERRAIN_COLORS } from "./labels";
import { HEX_POINTS, hexCenter, MAP, MAP_HEIGHT, MAP_WIDTH } from "./layout";

/** Original glyphs, drawn around the hex center. */
const GLYPHS: Record<Building, string> = {
  dwelling: "M-8,8 V-2 L0,-10 L8,-2 V8 Z",
  trading: "M-13,9 V-3 L-7,-10 L-1,-3 H13 V9 Z",
  temple: "M-13,-3 L0,-13 L13,-3 H9 V6 H13 V10 H-13 V6 H-9 V-3 Z",
  stronghold: "M-13,11 V-12 H-7 V-7 H-3 V-12 H3 V-7 H7 V-12 H13 V11 Z",
  sanctuary: "M0,-15 L5,-5 L15,0 L5,5 L0,15 L-5,5 L-15,0 L-5,-5 Z",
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
            <polygon points={HEX_POINTS} fill={TERRAIN_COLORS[cell.terrain]} />
            {cell.building && cell.owner !== null && (
              <path d={GLYPHS[cell.building]} fill={playerColor(state.players[cell.owner])} stroke="#fff" strokeWidth="1.5" />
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
