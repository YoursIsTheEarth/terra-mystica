import type { Command } from "@terra-mystica/engine";
import type { TableView } from "@terra-mystica/protocol";
import { useEffect, useState } from "react";
import { MapView } from "./MapView";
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
}

export function Table({ view, seats, connected, onCommand }: Props) {
  const { state, names, legal, winners } = view;
  const [selection, setSelection] = useState<{ version: number; key: string; hex?: string } | null>(null);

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
    onCommand(command);
  };
  const clickHex = (hex: string) => {
    const commands = at(hex);
    if (commands.length === 1) send(commands[0]);
    else setSelection({ version: view.version, key: selected!.key, hex });
  };

  const waiting = waitingSeat(state);
  return (
    <main className="table">
      <header>
        <strong>{state.phase === "setup" ? "Setup" : `Round ${state.round} of 6`}</strong> · phase: {state.phase}
        {waiting !== null && <> · waiting for {seatName(state, names, waiting)}</>}
        {!seats.length && <> · you are a spectator</>}
      </header>
      {state.phase === "over" && (
        <section className="game-over" aria-label="Game over">
          <h2>Game over. {winners.length > 1 ? "Winners" : "Winner"}: {winners.map((seat) => seatName(state, names, seat)).join(", ")}</h2>
          <ol>
            {[...state.players].sort((a, b) => b.vp - a.vp).map(({ seat, vp }) => <li key={seat}>{seatName(state, names, seat)}: {vp} VP</li>)}
          </ol>
        </section>
      )}
      <SharedBoard state={state} names={names} />
      <MapView state={state} names={names} highlighted={new Set(selected?.commands.flatMap(targets))} onHex={clickHex} />
      <Tray
        view={view} seats={seats} groups={groups} selected={selected} choices={current?.hex && selected ? at(current.hex) : []}
        onSelect={(key) => setSelection({ version: view.version, key })} onCancel={() => setSelection(null)} onSend={send}
      />
      <section className="players" aria-label="Players">
        {state.players.map((player) => <PlayerBoard key={player.seat} player={player} name={names[player.seat]} acting={player.seat === waiting} />)}
      </section>
    </main>
  );
}
