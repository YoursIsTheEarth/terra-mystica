import type { PlayerState } from "@terra-mystica/engine";
import { bonusLabel, CULT_NAMES, CULTS, FACTION_ABILITIES, FACTION_NAMES, favorLabel, playerColor, townLabel } from "./labels";

export function PlayerBoard({ player, name, acting }: { player: PlayerState; name: string; acting: boolean }) {
  const { faction, bowls, cults } = player;
  return (
    <article className={acting ? "player acting" : "player"} style={{ borderTopColor: playerColor(player) }} aria-label={name}>
      <h3 title={faction ? FACTION_ABILITIES[faction] : undefined}>
        {player.seat + 1}. {name}, {faction ? FACTION_NAMES[faction] : "no faction yet"}
        {acting && <span className="tag">to act</span>}
        {player.passed && <span className="tag">passed</span>}
      </h3>
      <dl>
        <dt>VP</dt><dd>{player.vp}</dd>
        <dt>Coins</dt><dd>{player.coins}</dd>
        <dt>Workers</dt><dd>{player.workers}</dd>
        <dt>Priests</dt><dd>{player.priests}</dd>
        <dt>Power I / II / III</dt><dd>{bowls.join(" / ")}</dd>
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
