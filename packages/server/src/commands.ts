import { CYCLE, FACTIONS, type Command } from "@terra-mystica/engine";

type Check = (value: unknown) => boolean;
type Fields<T extends Command["type"]> = Record<Exclude<keyof Extract<Command, { type: T }>, "type" | "seat">, Check>;

const oneOf = (...allowed: unknown[]): Check => (value) => allowed.includes(value);
const optional = (check: Check): Check => (value) => value === undefined || check(value);
const flag: Check = (value) => typeof value === "boolean";
const integer: Check = (value) => Number.isInteger(value);
// The engine uses ids as keys into plain objects, so names inherited from Object.prototype must not get through.
const id: Check = (value) => typeof value === "string" && /^[A-Za-z0-9]{0,20}$/.test(value) && !(value in {});
const bridge: Check = (value) => Array.isArray(value) && value.length === 2 && value.every(id);
const cult = oneOf("fire", "water", "earth", "air");

const COMMANDS: { [T in Command["type"]]: Fields<T> } = {
  chooseFaction: { faction: oneOf(...Object.keys(FACTIONS)) },
  placeDwelling: { hex: id },
  chooseBonus: { card: id },
  build: { hex: id, tunnel: optional(flag), flight: optional(flag) },
  transform: { hex: id, to: oneOf(...CYCLE), tunnel: optional(flag), flight: optional(flag) },
  upgrade: { hex: id, to: id, priests: optional(integer) },
  advanceShipping: {},
  improveDig: {},
  sendPriest: { cult, steps: oneOf(1, 2, 3) },
  powerAction: { action: id, hex: optional(id), bridge: optional(bridge) },
  special: { action: id, hex: optional(id), cult: optional(cult), bridge: optional(bridge), river: optional(id), tile: optional(id) },
  pass: { card: optional(id) },
  leech: { accept: flag },
  chooseFavor: { tile: id },
  chooseTown: { tile: id },
  cultist: { cult: optional(cult) },
  cultSpade: { hex: id },
  convert: { from: oneOf("power", "priest", "worker"), to: oneOf("priest", "worker", "coin") },
  sacrifice: { amount: integer },
  alchemist: { direction: oneOf("vpToCoin", "coinToVp") },
  endTurn: {},
};

/**
 * Checks the shape of a command from the network. The engine checks the rules but trusts the
 * types: it would, for example, accept a priest sent 9 steps up a cult track.
 */
export function parseCommand(input: unknown): Command | null {
  if (typeof input !== "object" || input === null) return null;
  const { type, seat, ...rest } = input as Record<string, unknown>;
  if (typeof type !== "string" || !Object.hasOwn(COMMANDS, type) || !Number.isInteger(seat)) return null;
  const fields: Record<string, Check> = COMMANDS[type as Command["type"]];
  if (Object.keys(rest).some((key) => !Object.hasOwn(fields, key))) return null;
  if (Object.entries(fields).some(([key, check]) => !check(rest[key]))) return null;
  return input as Command;
}
