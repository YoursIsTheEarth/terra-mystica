import type { Command } from "@terra-mystica/engine";
import type { TableView } from "@terra-mystica/protocol";
import { seatName } from "./labels";
import { decision, describe, waitingSeat, type TrayItem, type TraySection } from "./tray";

interface Props {
  view: TableView;
  seats: number[];
  groups: Array<{ seat: number; sections: TraySection[] }>;
  selected: TrayItem | undefined;
  /** Commands to choose between after clicking a hex that several of them share. */
  choices: Command[];
  onSelect(key: string): void;
  onCancel(): void;
  onSend(command: Command): void;
}

export function Tray({ view, seats, groups, selected, choices, onSelect, onCancel, onSend }: Props) {
  const { state, names } = view;
  const waiting = waitingSeat(state);
  return (
    <section className="tray" aria-label="Commands">
      {waiting !== null && !groups.some((group) => group.seat === waiting) && (
        <p>{seats.includes(waiting) ? "Connecting to the table." : `Waiting for ${seatName(state, names, waiting)} to ${decision(state, names)}.`}</p>
      )}
      {selected && (
        <div className="selection">
          <strong>{selected.label}</strong>
          {selected.targeted && !choices.length && <p>Click a highlighted hex.</p>}
          {choices.map((cmd) => <button key={JSON.stringify(cmd)} onClick={() => onSend(cmd)}>{describe(cmd)}</button>)}
          {selected.confirm && <button key={selected.key} autoFocus onClick={() => onSend(selected.commands[0])}>Confirm (Enter)</button>}
          <button onClick={onCancel}>Cancel (Esc)</button>
        </div>
      )}
      {groups.map(({ seat, sections }) => (
        <div key={seat}>
          <h2>{seatName(state, names, seat)}{seat === waiting ? `: ${decision(state, names)}` : ": available at any time"}</h2>
          {sections.map(({ title, items }) => (
            <fieldset key={title}>
              <legend>{title}</legend>
              {items.map((item) => (
                <button
                  key={item.key} title={item.hint} aria-pressed={item.key === selected?.key}
                  onClick={() => (item.targeted || item.confirm ? onSelect(item.key) : onSend(item.commands[0]))}
                >
                  {item.label}
                </button>
              ))}
            </fieldset>
          ))}
        </div>
      ))}
    </section>
  );
}
