import type { GameState } from "@terra-mystica/engine";
import { Art, CARD_BOX, TILE_BOX } from "./art/SpriteDefs";
import { tileTooltip } from "./art/tooltips";
import { CULT_NAMES, CULTS, playerColor, powerActionLabel, seatName } from "./labels";

const SPACES = [10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0];

// Geometry of the `cult-track` artwork: four 44-wide columns, eleven 28-high rows, and four order spaces per cult.
const COLUMN_X = (column: number) => -58 + 50 * column;
const SPACE_Y = (space: number) => -144 + 28 * (10 - space);
const MARKER = 12;

export function SharedBoard({ state, names }: { state: GameState; names: string[] }) {
  return (
    <aside className="shared" aria-label="Shared boards">
      <h3>Scoring tiles</h3>
      <ol className="scoring tile-row">
        {state.scoreTiles.map((tile, index) => (
          <li
            key={`${tile}-${index}`} title={tileTooltip(tile)} aria-current={index + 1 === state.round || undefined}
            className={index + 1 === state.round ? "current" : index + 1 < state.round ? "used" : undefined}
          >
            <Art id={tile} box={TILE_BOX} label={tileTooltip(tile)} />
            <small>Round {index + 1}</small>
          </li>
        ))}
      </ol>

      <h3>Cult tracks</h3>
      <svg className="cult-board" viewBox="-150 -220 300 440" role="group" aria-label="Cult tracks">
        <use href="#cult-track" x={-150} y={-220} width={300} height={440} />
        {CULTS.map((cult, column) => (
          <g key={cult}>
            {state.cultOrders[cult].map((taken, index) => taken && (
              <rect key={index} x={COLUMN_X(column) - 27 + 14 * index} y={168} width={12} height={16} rx={2} fill="#3b3842">
                <title>{`${CULT_NAMES[cult]} order space, taken`}</title>
              </rect>
            ))}
            {SPACES.map((space) => {
              const here = state.players.filter((player) => player.faction && player.cults[cult] === space);
              // Markers sit side by side and close up when five share a space.
              const step = Math.min(MARKER, 32 / Math.max(1, here.length - 1));
              return here.map((player, index) => {
                const label = `${seatName(state, names, player.seat)}: ${CULT_NAMES[cult]} ${space}`;
                return (
                  <g key={`${space}-${player.seat}`} role="img" aria-label={label} style={{ color: playerColor(player) }}>
                    <title>{label}</title>
                    <use
                      href="#cult-marker" width={MARKER} height={MARKER}
                      x={COLUMN_X(column) + (index - (here.length - 1) / 2) * step - MARKER / 2} y={SPACE_Y(space) - MARKER / 2}
                    />
                  </g>
                );
              });
            })}
          </g>
        ))}
      </svg>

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
            <Art id={card} box={CARD_BOX} label={tileTooltip(card)} />
            {state.bonusCoins[card] > 0 && <small>+{state.bonusCoins[card]} {state.bonusCoins[card] === 1 ? "coin" : "coins"}</small>}
          </li>
        ))}
      </ul>

      <h3>Town tiles</h3>
      <ul className="tile-row">{Object.entries(state.townPool).map(([tile, left]) => (
        <li key={tile} className={left ? undefined : "used"} title={tileTooltip(tile)}>
          <Art id={`town-${tile}`} box={TILE_BOX} label={tileTooltip(tile)} />
          <small>{left} left</small>
        </li>
      ))}</ul>

      <h3>Favor tiles</h3>
      <ul className="tile-row">{Object.entries(state.favorPool).map(([tile, left]) => (
        <li key={tile} className={left ? undefined : "used"} title={tileTooltip(tile)}>
          <Art id={tile} box={TILE_BOX} label={tileTooltip(tile)} />
          <small>{left} left</small>
        </li>
      ))}</ul>
    </aside>
  );
}
