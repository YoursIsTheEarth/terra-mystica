import type { GameState } from "@terra-mystica/engine";
import { bonusLabel, CULT_NAMES, CULTS, favorLabel, playerColor, powerActionLabel, SCORE_TILES, seatName, townLabel } from "./labels";

const SPACES = [10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0];
const SPACE_POWER: Record<number, string> = { 3: "+1", 5: "+2", 7: "+2", 10: "+3" };

export function SharedBoard({ state, names }: { state: GameState; names: string[] }) {
  return (
    <aside className="shared" aria-label="Shared boards">
      <h3>Scoring tiles</h3>
      <ol className="scoring">
        {state.scoreTiles.map((tile, index) => (
          <li key={tile} className={index + 1 === state.round ? "current" : undefined} aria-current={index + 1 === state.round || undefined}>
            {SCORE_TILES[tile]?.action ?? tile}
            {/* Round 6 has no cult bonus. */}
            {index < 5 && SCORE_TILES[tile] && <small> · then {SCORE_TILES[tile].bonus}</small>}
          </li>
        ))}
      </ol>

      <h3>Cult tracks</h3>
      <table className="cults">
        <thead><tr><th title="Power gained on reaching the space">Power</th>{CULTS.map((cult) => <th key={cult}>{CULT_NAMES[cult]}</th>)}</tr></thead>
        <tbody>
          {SPACES.map((space) => (
            <tr key={space}>
              <th>{space} <small>{SPACE_POWER[space]}</small></th>
              {CULTS.map((cult) => (
                <td key={cult}>
                  {state.players.filter((player) => player.faction && player.cults[cult] === space).map((player) => (
                    <span key={player.seat} className="chip" style={{ background: playerColor(player) }} title={seatName(state, names, player.seat)}>
                      {player.seat + 1}
                    </span>
                  ))}
                </td>
              ))}
            </tr>
          ))}
          <tr>
            <th title="Priest order spaces. A filled square is taken.">Orders</th>
            {CULTS.map((cult) => (
              <td key={cult}>{state.cultOrders[cult].map((taken, i) => <span key={i} title={taken ? "taken" : "open"}>{taken ? "■" : i === 0 ? "3" : "2"} </span>)}</td>
            ))}
          </tr>
        </tbody>
      </table>

      <h3>Power actions</h3>
      <ul>
        {Object.entries(state.powerActions).map(([action, open]) => (
          <li key={action} className={open ? undefined : "used"}>{powerActionLabel(action)}{!open && ", used"}</li>
        ))}
      </ul>

      <h3>Bonus cards</h3>
      <ul>
        {state.bonusRow.map((card) => <li key={card}>{bonusLabel(card)}{state.bonusCoins[card] > 0 && <strong> +{state.bonusCoins[card]} coins</strong>}</li>)}
      </ul>

      <h3>Town tiles</h3>
      <ul>{Object.entries(state.townPool).map(([tile, left]) => <li key={tile} className={left ? undefined : "used"}>{left}× {townLabel(tile)}</li>)}</ul>

      <h3>Favor tiles</h3>
      <ul>{Object.entries(state.favorPool).map(([tile, left]) => <li key={tile} className={left ? undefined : "used"}>{left}× {favorLabel(tile)}</li>)}</ul>
    </aside>
  );
}
