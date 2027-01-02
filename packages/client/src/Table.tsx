import type { Command } from "@terra-mystica/engine";
import type { TableView } from "@terra-mystica/protocol";
import { useEffect, useState } from "react";
import { SpriteDefs } from "./art/SpriteDefs";
import { MapView } from "./MapView";
import { isMuted, playCue, setMuted } from "./sound";
import { PlayerBoard } from "./PlayerBoard";
import { SharedBoard } from "./SharedBoard";
import { seatName } from "./labels";
import { Tray } from "./Tray";
import { actingSeats, groupCommands, targets, waitingSeat } from "./tray";

interface Props {
  view: TableView;
  seats: number[];
  connected: boolean;
  onCommand(command: Command): void;
  /** Sets the reset vote of every seat held here. */
  onReset(vote: boolean): void;
}

export function Table({ view, seats, connected, onCommand, onReset }: Props) {
  const { state, names, legal, winners, resetVotes } = view;
  const [selection, setSelection] = useState<{ version: number; key: string; hex?: string } | null>(null);
  const [colorblind, setColorblind] = useState(() => localStorage.getItem("tm-colorblind") === "1");
  const [muted, setMutedState] = useState(() => isMuted());

  useEffect(() => {
    const cancel = (event: KeyboardEvent) => { if (event.key === "Escape") setSelection(null); };
    window.addEventListener("keydown", cancel);
    return () => window.removeEventListener("keydown", cancel);
  }, []);

  const groups = connected
    ? actingSeats(state, legal).map((seat) => ({ seat, sections: groupCommands(legal.filter((cmd) => cmd.seat === seat)) }))
    : [];
  // A selection made against an older state is void.
  const current = selection?.version === view.version ? selection : null;
  const selected = groups.flatMap((group) => group.sections).flatMap((section) => section.items).find((item) => item.key === current?.key);
  const at = (hex: string) => selected!.commands.filter((cmd) => targets(cmd).includes(hex));

  const send = (command: Command) => {
    setSelection(null);
    playCue("ui-select");
    onCommand(command);
  };
  const clickHex = (hex: string) => {
    const commands = at(hex);
    if (commands.length === 1) send(commands[0]);
    else setSelection({ version: view.version, key: selected!.key, hex });
  };

  const waiting = waitingSeat(state);
  const over = state.phase === "over";
  const voted = seats.length > 0 && seats.every((seat) => resetVotes.includes(seat));
  // After the game one vote is enough. During it every seat must agree.
  const decisive = over || state.players.every(({ seat }) => seats.includes(seat) || resetVotes.includes(seat));
  const reset = () => {
    if (voted) onReset(false);
    else if (!decisive || window.confirm("Reset the table? The current game is discarded for everyone and a new one starts.")) onReset(true);
  };
  return (
    <main className="table">
      <SpriteDefs />
      <header>
        <strong>{state.phase === "setup" ? "Setup" : `Round ${state.round} of 6`}</strong> · phase: {state.phase}
        {waiting !== null && <> · waiting for {seatName(state, names, waiting)}</>}
        {!seats.length && <> · you are a spectator</>}
        <label className="toggle"><input type="checkbox" checked={colorblind} onChange={(event) => {
          setColorblind(event.target.checked);
          localStorage.setItem("tm-colorblind", event.target.checked ? "1" : "0");
        }} /> Colorblind marks</label>
        <button type="button" aria-pressed={muted} onClick={() => { const next = !muted; setMuted(next); setMutedState(next); }}>{muted ? "Unmute" : "Mute"}</button>
        {!over && (seats.length > 0 || resetVotes.length > 0) && (
          <span className="reset">
            {resetVotes.length > 0 && <>Reset votes {resetVotes.length} of {state.players.length}: {resetVotes.map((seat) => names[seat]).join(", ")} </>}
            {connected && seats.length > 0 && <button onClick={reset}>{voted ? "Withdraw reset vote" : "Vote to reset the game"}</button>}
          </span>
        )}
      </header>
      {state.phase === "over" && (
        <section className="game-over" aria-label="Game over">
          <h2>Game over. {winners.length > 1 ? "Winners" : "Winner"}: {winners.map((seat) => seatName(state, names, seat)).join(", ")}</h2>
          <ol>
            {[...state.players].sort((a, b) => b.vp - a.vp).map(({ seat, vp }) => <li key={seat}>{seatName(state, names, seat)}: {vp} VP</li>)}
          </ol>
          {connected && seats.length > 0 && <button onClick={reset}>Start a new game at this table</button>}
        </section>
      )}
      <SharedBoard state={state} names={names} />
      <MapView state={state} names={names} highlighted={new Set(selected?.commands.flatMap(targets))} colorblind={colorblind} onHex={clickHex} />
      <Tray
        view={view} seats={seats} groups={groups} selected={selected} choices={current?.hex && selected ? at(current.hex) : []}
        onSelect={(key) => { playCue("ui-select"); setSelection({ version: view.version, key }); }} onCancel={() => { playCue("ui-cancel"); setSelection(null); }} onSend={send}
      />
      <section className="players" aria-label="Players">
        {state.players.map((player) => <PlayerBoard key={player.seat} player={player} name={names[player.seat]} acting={player.seat === waiting} hexes={state.hexes} />)}
      </section>
    </main>
  );
}
