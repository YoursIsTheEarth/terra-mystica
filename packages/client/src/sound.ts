import manifest from "./sound-manifest.json";
import type { Command, GameState } from "@terra-mystica/engine";

type Cue = keyof typeof manifest.sounds;

const MUTE_KEY = "tm-muted";
const PRIORITY: Cue[] = [
  "game-over", "final-scoring", "your-turn-alert", "power-leech-offered", "choose-town", "invalid-action",
  "upgrade-stronghold", "upgrade-sanctuary", "upgrade-temple", "round-end", "income", "build-dwelling",
  "transform", "pass", "choose-favor", "choose-bonus", "send-priest", "power-leech-accepted", "power-leech-declined",
  "bridge", "upgrade-trading", "special", "cult-spade", "advance-shipping", "improve-dig", "sacrifice",
  "power-action-priest", "power-action-workers", "power-action-coins", "power-action-spade", "cultist",
  "advance-on-cult", "choose-faction", "convert", "alchemist", "power-move-bowls", "end-turn", "ui-select", "ui-cancel",
];

let unlocked = false;
let muted = readMute();
const lastPlayed = new Map<string, number>();

function readMute(): boolean {
  try { return localStorage.getItem(MUTE_KEY) === "1"; } catch { return false; }
}

export function isMuted(): boolean {
  return muted;
}

export function setMuted(next: boolean) {
  muted = next;
  try { localStorage.setItem(MUTE_KEY, next ? "1" : "0"); } catch { /* private mode */ }
}

/** Browsers block audio until a user gesture. Call this from the first click or key. */
export function unlockAudio() {
  unlocked = true;
}

export function playCue(cue: Cue) {
  if (muted || !unlocked) return;
  const now = Date.now();
  if ((lastPlayed.get(cue) ?? 0) + 180 > now) return;
  lastPlayed.set(cue, now);
  const entry = manifest.sounds[cue];
  const audio = new Audio();
  audio.volume = entry.suggestedVolume;
  audio.src = `/audio/${audio.canPlayType("audio/ogg") ? entry.ogg : entry.mp3}`;
  void audio.play().catch(() => undefined);
}

export function cueForCommand(command: Command): Cue | null {
  if (command.type === "chooseFaction") return "choose-faction";
  if (command.type === "placeDwelling" || command.type === "build") return "build-dwelling";
  if (command.type === "chooseBonus") return "choose-bonus";
  if (command.type === "transform") return "transform";
  if (command.type === "upgrade") {
    if (command.to === "trading") return "upgrade-trading";
    if (command.to === "temple") return "upgrade-temple";
    if (command.to === "sanctuary") return "upgrade-sanctuary";
    if (command.to === "stronghold") return "upgrade-stronghold";
  }
  if (command.type === "powerAction") {
    if (command.action === "bridge") return "bridge";
    if (command.action === "priest") return "power-action-priest";
    if (command.action === "workers") return "power-action-workers";
    if (command.action === "coins") return "power-action-coins";
    if (command.action === "spade1" || command.action === "spade2") return "power-action-spade";
  }
  if (command.type === "special") {
    if (command.action === "engineerBridge") return "bridge";
    if (command.action === "mermaidTown") return "choose-town";
    return "special";
  }
  if (command.type === "advanceShipping") return "advance-shipping";
  if (command.type === "improveDig") return "improve-dig";
  if (command.type === "leech") return command.accept ? "power-leech-accepted" : "power-leech-declined";
  if (command.type === "sacrifice") return "sacrifice";
  if (command.type === "convert") return "convert";
  if (command.type === "alchemist") return "alchemist";
  if (command.type === "sendPriest") return "send-priest";
  if (command.type === "cultist") return "cultist";
  if (command.type === "chooseFavor") return "choose-favor";
  if (command.type === "chooseTown") return "choose-town";
  if (command.type === "cultSpade") return "cult-spade";
  if (command.type === "pass") return "pass";
  if (command.type === "endTurn") return "end-turn";
  return null;
}

export function cuesForUpdate(before: GameState | null, after: GameState, command: Command | null, seats: number[]): Cue[] {
  const cues: Cue[] = [];
  if (command) {
    const cue = cueForCommand(command);
    if (cue) cues.push(cue);
  }
  if (before) {
    const cultUp = after.players.some((player, index) =>
      (["fire", "water", "earth", "air"] as const).some((cult) => player.cults[cult] > before.players[index].cults[cult]));
    if (cultUp) cues.push("advance-on-cult");
    const bowlsMoved = after.players.some((player, index) => player.bowls.join() !== before.players[index].bowls.join());
    if (bowlsMoved) cues.push("power-move-bowls");
    if (after.pending?.kind === "leech" && seats.includes(after.pending.queue[0]?.seat) && before.pending?.kind !== "leech") {
      cues.push("power-leech-offered");
    }
    if (after.round > before.round) {
      cues.push("round-end");
      cues.push("income");
    }
    if (before.phase !== "conversion" && after.phase === "conversion") cues.push("final-scoring");
    if (before.phase !== "over" && after.phase === "over") cues.push("game-over");
  }
  return cues;
}

export function playBest(cues: Cue[]) {
  const ranked = [...new Set(cues)].sort((a, b) => PRIORITY.indexOf(a) - PRIORITY.indexOf(b));
  if (ranked[0]) playCue(ranked[0]);
}
