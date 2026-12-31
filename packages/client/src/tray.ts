import { FACTIONS, type Command, type GameState } from "@terra-mystica/engine";
import {
  bonusLabel, BUILDING_NAMES, CULT_NAMES, FACTION_ABILITIES, FACTION_NAMES, favorLabel, powerActionLabel, seatName, townLabel,
} from "./labels";

/** One control in the tray. A targeted item needs a hex click; the others send their only command. */
export interface TrayItem {
  key: string;
  label: string;
  hint?: string;
  commands: Command[];
  targeted: boolean;
  /** Ask before sending. */
  confirm: boolean;
}

export interface TraySection {
  title: string;
  items: TrayItem[];
}

const SECTION_ORDER = [
  "Finish", "Choose a faction", "Starting dwelling", "Choose a bonus card", "Power offer", "Choose a favor tile", "Choose a town tile",
  "Cult step", "Cult bonus spades", "Build", "Transform", "Upgrade", "Improve", "Send priest", "Power action", "Special",
  "Convert", "Pass", "Other",
];

const SPECIAL_NAMES: Record<string, string> = {
  sandstorm: "Sandstorm: make a hex desert",
  ride: "Witches' Ride: free dwelling on forest",
  engineerBridge: "Bridge for 2 workers",
  chaosDouble: "Take two actions in a row",
  giantsDig: "2 free spades",
  swarmlingsTrade: "Free trading house upgrade",
  aurenCult: "Stronghold, 2 cult steps",
  bonusSpade: "Bonus card, 1 free spade",
  bonusCult: "Bonus card, 1 cult step",
  favorCult: "Favor tile, 1 cult step",
  mermaidTown: "Found a town across a river",
};

/** The hexes that select this command on the map. A bridge can be picked from either end. */
export function targets(cmd: Command): string[] {
  // The engine requires a hex on the bonus spade but ignores which one.
  if (cmd.type === "special" && cmd.action === "bonusSpade") return [];
  if ("bridge" in cmd && cmd.bridge) return cmd.bridge;
  if ("river" in cmd && cmd.river) return [cmd.river];
  if ("hex" in cmd && cmd.hex) return [cmd.hex];
  return [];
}

/** Section title and control label. Targeted commands with the same label share one control. */
function control(cmd: Command): [section: string, label: string] {
  switch (cmd.type) {
    case "chooseFaction": return ["Choose a faction", `${FACTION_NAMES[cmd.faction]} (${FACTIONS[cmd.faction].home})`];
    case "placeDwelling": return ["Starting dwelling", "Place a dwelling"];
    case "chooseBonus": return ["Choose a bonus card", bonusLabel(cmd.card)];
    case "build": return ["Build", "Dwelling"];
    case "transform": return ["Transform", "Transform a hex"];
    case "upgrade": return ["Upgrade", `To ${BUILDING_NAMES[cmd.to].toLowerCase()}`];
    case "advanceShipping": return ["Improve", "Advance shipping"];
    case "improveDig": return ["Improve", "Improve digging"];
    case "sendPriest": return ["Send priest", `${CULT_NAMES[cmd.cult]} +${cmd.steps}`];
    case "powerAction": return ["Power action", powerActionLabel(cmd.action)];
    case "special": {
      const name = SPECIAL_NAMES[cmd.action] ?? cmd.action;
      return ["Special", cmd.cult ? `${name}: ${CULT_NAMES[cmd.cult]}` : name];
    }
    case "pass": return ["Pass", cmd.card ? `Pass, take: ${bonusLabel(cmd.card)}` : "Pass"];
    case "leech": return ["Power offer", cmd.accept ? "Accept power" : "Decline"];
    case "chooseFavor": return ["Choose a favor tile", favorLabel(cmd.tile)];
    case "chooseTown": return ["Choose a town tile", townLabel(cmd.tile)];
    case "cultist": return ["Cult step", cmd.cult ? `${CULT_NAMES[cmd.cult]} +1` : "No step"];
    case "cultSpade": return ["Cult bonus spades", cmd.hex ? "Transform toward home terrain" : "Give up the spades"];
    case "convert": {
      const cost = cmd.from === "power" ? { priest: 5, worker: 3, coin: 1 }[cmd.to] : 1;
      return ["Convert", `${cost} ${cmd.from} → 1 ${cmd.to}`];
    }
    case "sacrifice": return ["Convert", `Burn ${cmd.amount} power to move ${cmd.amount} to bowl III`];
    case "alchemist": return ["Convert", cmd.direction === "vpToCoin" ? "1 VP → 1 coin" : "2 coins → 1 VP"];
    case "endTurn": return ["Finish", "End turn"];
    default: return ["Other", JSON.stringify(cmd)];
  }
}

/** Full text of one command, used where several commands share a hex. */
export function describe(cmd: Command): string {
  const [section, label] = control(cmd);
  switch (cmd.type) {
    case "build": return `Build a dwelling on ${cmd.hex}${skip(cmd)}`;
    case "transform": return `Transform ${cmd.hex} to ${cmd.to}${skip(cmd)}`;
    case "upgrade": return `Upgrade ${cmd.hex} ${label.toLowerCase()}${cmd.priests ? `, turning ${cmd.priests} workers into priests` : ""}`;
    case "powerAction":
    case "special": {
      const where = cmd.bridge ? `, ${cmd.bridge.join(" to ")}` : targets(cmd).map((hex) => `, ${hex}`).join("");
      const tile = "tile" in cmd && cmd.tile ? `, ${townLabel(cmd.tile)}` : "";
      return `${label}${where}${tile}`;
    }
    default: return [`${section}: ${label}`, ...targets(cmd)].join(", ");
  }
}

function skip(cmd: { tunnel?: boolean; flight?: boolean }): string {
  return cmd.tunnel ? " by tunneling" : cmd.flight ? " by carpet flight" : "";
}

/** Groups legal commands into tray sections. Every command given ends up in exactly one item. */
export function groupCommands(commands: Command[]): TraySection[] {
  const sections = new Map<string, TrayItem[]>();
  commands.forEach((cmd, index) => {
    const [title, label] = control(cmd);
    const items = sections.get(title) ?? [];
    sections.set(title, items);
    const targeted = targets(cmd).length > 0;
    const shared = targeted && items.find((item) => item.targeted && item.label === label);
    if (shared) shared.commands.push(cmd);
    else {
      items.push({
        key: `${title}/${label}/${index}`, label, commands: [cmd], targeted, confirm: cmd.type === "pass",
        hint: cmd.type === "chooseFaction" ? FACTION_ABILITIES[cmd.faction] : undefined,
      });
    }
  });
  return [...sections]
    .map(([title, items]) => ({ title, items }))
    .sort((a, b) => SECTION_ORDER.indexOf(a.title) - SECTION_ORDER.indexOf(b.title));
}

/** The seat the game is waiting for, or null when the game is over. */
export function waitingSeat(state: GameState): number | null {
  if (state.phase === "over") return null;
  if (state.pending) return state.pending.kind === "leech" ? state.pending.queue[0].seat : state.pending.seat;
  if (state.phase === "conversion") return state.players.find((player) => !player.passed)?.seat ?? null;
  return state.activeSeat;
}

/** Seats that have legal commands, with the seat the game is waiting for first. */
export function actingSeats(state: GameState, legal: Command[]): number[] {
  const waiting = waitingSeat(state);
  const seats = [...new Set(legal.map((cmd) => cmd.seat))].sort((a, b) => a - b);
  return [...seats.filter((seat) => seat === waiting), ...seats.filter((seat) => seat !== waiting)];
}

/** What the game is waiting for, as a phrase that follows a player's name. */
export function decision(state: GameState, names: string[]): string {
  const pending = state.pending;
  switch (pending?.kind) {
    case "faction": return "choose a faction";
    case "dwelling": return "place a starting dwelling";
    case "bonus": return "choose a bonus card";
    case "leech": {
      const { power } = pending.queue[0];
      return `accept or decline up to ${power} power for up to ${power - 1} VP (${seatName(state, names, pending.builder)} built nearby)`;
    }
    case "favor": return `choose a favor tile${pending.left > 1 ? ` (${pending.left} to take)` : ""}`;
    case "town": return "choose a town tile";
    case "cultist": return "choose a cult step";
    case "cultBonus": return `use ${pending.spades} cult bonus spade${pending.spades === 1 ? "" : "s"}`;
  }
  if (state.phase === "conversion") return "make final conversions";
  if (!state.actionDone) return "take an action";
  const spades = state.players[state.activeSeat].freeSpades;
  return spades ? `use ${spades} spade${spades === 1 ? "" : "s"} or end the turn` : "end the turn";
}
