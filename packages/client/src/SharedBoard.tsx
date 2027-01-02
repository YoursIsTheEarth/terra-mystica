import type { GameState } from "@terra-mystica/engine";
import { tileTooltip } from "./art/tooltips";
import { CULT_NAMES, CULTS, playerColor, powerActionLabel, seatName } from "./labels";

const SPACES = [10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0];

export function SharedBoard({ state, names }: { state: GameState; names: string[] }) {
  return (
    <aside className="shared" aria-label="Shared boards">
      <h3>Scoring tiles</h3>
      <ol className="scoring tile-row">
        {state.scoreTiles.map((tile, index) => (
          <li key={`${tile}-${index}`} className={index + 1 === state.round ? "current" : undefined} title={tileTooltip(tile)}>
            <svg viewBox="-60 -60 120 120" width="44" height="44" aria-label={tileTooltip(tile)}><use href={`#${tile}`} /></svg>
          </li>
        ))}
      </ol>

      <h3>Cult tracks</h3>
      <table className="cults">
        <thead><tr><th>Power</th>{CULTS.map((cult) => <th key={cult}><svg viewBox="-12 -12 24 24" width="18" height="18" aria-label={CULT_NAMES[cult]}><use href={`#cult-${cult}`} /></svg></th>)}</tr></thead>
        <tbody>
          {SPACES.map((space) => (
            <tr key={space}>
              <th>{space}</th>
              {CULTS.map((cult) => (
                <td key={cult}>
                  {state.players.filter((player) => player.faction && player.cults[cult] === space).map((player) => (
                    <svg key={player.seat} className="cult-chip" viewBox="-10 -10 20 20" width="16" height="16" style={{ color: playerColor(player) }} aria-label={seatName(state, names, player.seat)}>
                      <use href="#cult-marker" />
                      <text y="3" textAnchor="middle" fontSize="8" fill="#fff">{player.seat + 1}</text>
                    </svg>
                  ))}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>

      <h3>Power actions</h3>
      <ul>
        {Object.entries(state.powerActions).map(([action, open]) => (
          <li key={action} className={open ? undefined : "used"}>{powerActionLabel(action)}{!open && ", used"}</li>
        ))}
      </ul>

      <h3>Bonus cards</h3>
      <ul className="tile-row">
        {state.bonusRow.map((card) => (
          <li key={card} title={tileTooltip(card)}>
            <svg viewBox="-55 -75 110 150" width="36" height="48" aria-label={tileTooltip(card)}><use href={`#${card}`} /></svg>
            {state.bonusCoins[card] > 0 && <strong> +{state.bonusCoins[card]}</strong>}
          </li>
        ))}
      </ul>

      <h3>Town tiles</h3>
      <ul className="tile-row">{Object.entries(state.townPool).map(([tile, left]) => (
        <li key={tile} className={left ? undefined : "used"} title={tileTooltip(tile)}>
          <svg viewBox="-60 -60 120 120" width="40" height="40" aria-label={tileTooltip(tile)}><use href={`#town-${tile}`} /></svg>
          <small> {left}</small>
        </li>
      ))}</ul>

      <h3>Favor tiles</h3>
      <ul className="tile-row">{Object.entries(state.favorPool).map(([tile, left]) => (
        <li key={tile} className={left ? undefined : "used"} title={tileTooltip(tile)}>
          <svg viewBox="-60 -60 120 120" width="40" height="40" aria-label={tileTooltip(tile)}><use href={`#${tile}`} /></svg>
          <small> {left}</small>
        </li>
      ))}</ul>
    </aside>
  );
}
