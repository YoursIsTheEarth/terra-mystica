import type { Building, GameState, PlayerState } from "@terra-mystica/engine";
import { bonusLabel, BUILDING_NAMES, CULT_NAMES, CULTS, FACTION_ABILITIES, FACTION_NAMES, favorLabel, playerColor, townLabel } from "./labels";

/** Original resource tokens, 16 units square. */
const TOKENS = {
  VP: <path d="M8,1 L10,6 H15 L11,9.5 L12.5,15 L8,11.5 L3.5,15 L5,9.5 L1,6 H6 Z" fill="#7a4fb5" />,
  Coins: <><circle cx="8" cy="8" r="7" fill="#d9a520" /><circle cx="8" cy="8" r="4" fill="none" stroke="#fff" strokeWidth="1.2" /></>,
  Workers: <path d="M8,1 L15,4.5 V11.5 L8,15 L1,11.5 V4.5 Z M1,4.5 L8,8 L15,4.5 M8,8 V15" fill="#9a6b3c" stroke="#fff" strokeWidth="1" strokeLinejoin="round" />,
  Priests: <path d="M8,1 a3,3 0 1 1 -0.1,0 M5,7 H11 L13,15 H3 Z" fill="#4a4f57" />,
};

const ORDER: Building[] = ["dwelling", "trading", "temple", "stronghold", "sanctuary"];

interface Props {
  player: PlayerState;
  name: string;
  acting: boolean;
  hexes: GameState["hexes"];
}

export function PlayerBoard({ player, name, acting, hexes }: Props) {
  const { faction, bowls, cults } = player;
  const own = Object.values(hexes).filter((hex) => hex.owner === player.seat);
  const structures = ORDER.map((kind) => [kind, own.filter((hex) => hex.building === kind).length] as const).filter(([, count]) => count);
  const amounts = { VP: player.vp, Coins: player.coins, Workers: player.workers, Priests: player.priests };
  return (
    <article className={acting ? "player acting" : "player"} style={{ borderTopColor: playerColor(player) }} aria-label={name}>
      <h3 title={faction ? FACTION_ABILITIES[faction] : undefined}>
        {player.seat + 1}. {name}, {faction ? FACTION_NAMES[faction] : "no faction yet"}
        {acting && <span className="tag">to act</span>}
        {player.passed && <span className="tag">passed</span>}
      </h3>
      <ul className="stats">
        {Object.entries(amounts).map(([label, amount]) => (
          <li key={label} title={label}>
            <svg viewBox="0 0 16 16" aria-hidden="true">{TOKENS[label as keyof typeof TOKENS]}</svg>
            <strong>{amount}</strong> <small>{label}</small>
          </li>
        ))}
      </ul>
      <ol className="bowls" aria-label={`Power bowls I / II / III: ${bowls.join(" / ")}`}>
        {bowls.map((tokens, bowl) => <li key={bowl} className={bowl === 2 ? "spendable" : undefined}><strong>{tokens}</strong><small>{["I", "II", "III"][bowl]}</small></li>)}
      </ol>
      <dl>
        <dt>Structures</dt><dd>{structures.map(([kind, count]) => `${count} ${BUILDING_NAMES[kind].toLowerCase()}`).join(", ") || "none"}</dd>
        <dt>Shipping</dt><dd>{player.shipping}</dd>
        <dt>Dig level</dt><dd>{player.dig}</dd>
        <dt>Town keys</dt><dd>{player.keys}</dd>
        <dt>Cults</dt><dd>{CULTS.map((cult) => `${CULT_NAMES[cult]} ${cults[cult]}`).join(", ")}</dd>
        <dt>Bonus card</dt><dd>{player.bonus ? bonusLabel(player.bonus) : "none"}</dd>
        <dt>Favor tiles</dt><dd>{player.favors.map(favorLabel).join(" · ") || "none"}</dd>
        <dt>Town tiles</dt><dd>{player.towns.map(townLabel).join(" · ") || "none"}</dd>
      </dl>
    </article>
  );
}
