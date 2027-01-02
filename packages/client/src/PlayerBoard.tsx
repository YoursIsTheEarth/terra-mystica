import type { Building, GameState, PlayerState } from "@terra-mystica/engine";
import { useEffect, useState } from "react";
import { boardWithPiecesTaken } from "./art/factionBoard";
import { SymbolUse } from "./art/SpriteDefs";
import { tileTooltip } from "./art/tooltips";
import { bonusLabel, CULT_NAMES, CULTS, FACTION_NAMES, favorLabel, playerColor, townLabel } from "./labels";

interface Props {
  player: PlayerState;
  name: string;
  acting: boolean;
  hexes: GameState["hexes"];
}

export function PlayerBoard({ player, name, acting, hexes }: Props) {
  const { faction, bowls, cults } = player;
  const [board, setBoard] = useState("");
  useEffect(() => {
    if (!faction) { setBoard(""); return; }
    let live = true;
    fetch(`/art/sprite/symbols/faction-board-${faction}.svg`).then((res) => res.text()).then((svg) => {
      if (!live) return;
      const placed: Record<string, number> = { dwelling: 0, trading: 0, temple: 0, stronghold: 0, sanctuary: 0 };
      for (const hex of Object.values(hexes)) {
        if (hex.owner === player.seat && hex.building) placed[hex.building]++;
      }
      setBoard(boardWithPiecesTaken(svg, placed));
    }).catch(() => undefined);
    return () => { live = false; };
  }, [faction, hexes, player.seat]);

  return (
    <article className={acting ? "player acting" : "player"} style={{ borderTopColor: playerColor(player) }} aria-label={name}>
      <h3>
        {player.seat + 1}. {name}, {faction ? FACTION_NAMES[faction] : "no faction yet"}
        {acting && <span className="tag">to act</span>}
        {player.passed && <span className="tag">passed</span>}
      </h3>
      {board && <div className="faction-board" aria-label={`${faction} faction board`} dangerouslySetInnerHTML={{ __html: board }} />}
      <ul className="stats">
        <li title="Victory points"><strong>{player.vp}</strong> <small>VP</small></li>
        <li title="Coins"><svg viewBox="-12 -12 24 24" aria-hidden="true"><SymbolUse id="resource-coin" x={-12} y={-12} width={24} height={24} /></svg> <strong>{player.coins}</strong></li>
        <li title="Workers"><svg viewBox="-12 -12 24 24" aria-hidden="true"><SymbolUse id="resource-worker" x={-12} y={-12} width={24} height={24} /></svg> <strong>{player.workers}</strong></li>
        <li title="Priests"><svg viewBox="-12 -12 24 24" aria-hidden="true"><SymbolUse id="resource-priest" x={-12} y={-12} width={24} height={24} /></svg> <strong>{player.priests}</strong></li>
      </ul>
      <svg className="bowls-art" viewBox="-90 -22 180 50" aria-label={`Power bowls I / II / III: ${bowls.join(" / ")}`}>
        <SymbolUse id="board-power-bowls" x={-90} y={-22} width={180} height={50} />
      </svg>
      <p className="bowl-counts">{bowls.join(" / ")}</p>
      <dl>
        <dt>Shipping</dt><dd>{player.shipping}</dd>
        <dt>Dig level</dt><dd>{player.dig}</dd>
        <dt>Town keys</dt><dd>{player.keys}</dd>
        <dt>Cults</dt><dd>{CULTS.map((cult) => `${CULT_NAMES[cult]} ${cults[cult]}`).join(", ")}</dd>
        <dt>Bonus card</dt><dd>{player.bonus ? <Tile id={player.bonus} kind="bonus" label={bonusLabel(player.bonus)} /> : "none"}</dd>
        <dt>Favor tiles</dt><dd className="tile-row">{player.favors.map((tile) => <Tile key={tile} id={tile} kind="favor" label={favorLabel(tile)} />)}{player.favors.length === 0 && "none"}</dd>
        <dt>Town tiles</dt><dd className="tile-row">{player.towns.map((tile) => <Tile key={tile} id={`town-${tile}`} kind="town" label={townLabel(tile)} tip={tile} />)}{player.towns.length === 0 && "none"}</dd>
      </dl>
    </article>
  );
}

function Tile({ id, kind, label, tip }: { id: string; kind: "bonus" | "favor" | "town"; label: string; tip?: string }) {
  const text = tileTooltip(tip ?? id);
  const box = kind === "bonus" ? { w: 36, h: 48, vb: "-55 -75 110 150" } : { w: 40, h: 40, vb: "-60 -60 120 120" };
  return (
    <span className="tile" title={text}>
      <svg viewBox={box.vb} width={box.w} height={box.h} aria-label={text}><use href={`#${id}`} /></svg>
      <span className="sr-only">{label}</span>
    </span>
  );
}

export type { Building };
