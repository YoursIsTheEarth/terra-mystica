import type { GameState } from "@terra-mystica/engine";
import type { KeyboardEvent } from "react";
import { SymbolUse } from "./art/SpriteDefs";
import { BUILDING_NAMES, playerColor, seatName } from "./labels";
import { HEX_POINTS, hexCenter, MAP, MAP_HEIGHT, MAP_WIDTH } from "./layout";

interface Props {
  state: GameState;
  names: string[];
  highlighted: Set<string>;
  colorblind: boolean;
  onHex(hex: string): void;
}

export function MapView({ state, names, highlighted, colorblind, onHex }: Props) {
  const riverTowns = new Set(state.players.flatMap((player) => player.riverTowns));
  const hexes = Object.values(MAP).sort((a, b) => Number(highlighted.has(a.id)) - Number(highlighted.has(b.id)));
  return (
    <svg className="map" viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`} role="group" aria-label="Map">
      {hexes.map((hex) => {
        const cell = state.hexes[hex.id];
        const { x, y } = hexCenter(hex);
        const target = highlighted.has(hex.id);
        const built = cell.building && cell.owner !== null
          ? `, ${BUILDING_NAMES[cell.building]} of ${seatName(state, names, cell.owner)}` : "";
        const owner = cell.owner !== null ? state.players[cell.owner] : null;
        return (
          <g
            key={hex.id} data-hex={hex.id} transform={`translate(${x} ${y})`} className={target ? "hex target" : "hex"}
            {...(target && {
              role: "button", "aria-label": `Hex ${hex.id}`, tabIndex: 0, onClick: () => onHex(hex.id),
              onKeyDown: (event: KeyboardEvent<SVGGElement>) => {
                if (event.key !== "Enter" && event.key !== " ") return;
                event.preventDefault();
                onHex(hex.id);
              },
            })}
          >
            <title>{`${hex.id}: ${cell.terrain}${built}${cell.town !== null ? ", in a town" : ""}`}</title>
            {cell.terrain === "river"
              ? <polygon points={HEX_POINTS} fill="#d5e7ef" className="river" />
              : <SymbolUse id={`terrain-${cell.terrain}`} x={-30} y={-30} width={60} height={60} />}
            {cell.building && owner && (
              <g className="piece" style={{ color: playerColor(owner) }}>
                <SymbolUse id={`building-${cell.building}`} x={-18} y={-18} width={36} height={36} color={playerColor(owner)} />
                {colorblind && owner.faction && (
                  <SymbolUse id={`mark-${homeOf(owner.faction)}`} x={-8} y={10} width={16} height={16} />
                )}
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

function homeOf(faction: string): string {
  const homes: Record<string, string> = {
    fakirs: "desert", nomads: "desert", chaos: "wasteland", giants: "wasteland", swarmlings: "lakes", mermaids: "lakes",
    dwarves: "mountains", engineers: "mountains", halflings: "plains", cultists: "plains", alchemists: "swamp",
    darklings: "swamp", auren: "forest", witches: "forest",
  };
  return homes[faction] ?? "plains";
}
