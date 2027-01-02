import { apply, createGame, defaultConfig, FACTIONS, legalCommands, readyGame, type Command, type FactionId, type GameState } from "@terra-mystica/engine";
import { expect, test } from "vitest";
import { actingSeats, decision, describe as describeCommand, groupCommands, targets, waitingSeat } from "../src/tray";

const items = (commands: Command[]) => groupCommands(commands).flatMap((section) => section.items);

/** Commands a user can send: single commands from a button, targeted ones from a button and then a hex. */
function reachable(commands: Command[]): Command[] {
  return items(commands).flatMap((item) => (item.targeted ? item.commands.filter((cmd) => targets(cmd).length) : item.commands.slice(0, 1)));
}

/** Small deterministic generator, so that a failure can be repeated. */
function random(seed: number) {
  return () => (seed = (seed * 48271) % 2147483647) / 2147483647;
}

test("every legal command stays reachable and labeled through random games with every faction", () => {
  const seen = new Set<string>();
  const factions = Object.keys(FACTIONS) as FactionId[];
  factions.forEach((faction, index) => {
    const rival = factions.find((other) => FACTIONS[other].home !== FACTIONS[faction].home)!;
    const next = random(index + 1);
    let state: GameState = createGame(defaultConfig(2, index + 1));
    for (let step = 0; step < 400 && state.phase !== "over"; step++) {
      const legal = legalCommands(state);
      const sections = groupCommands(legal);
      expect(new Set(reachable(legal))).toEqual(new Set(legal));
      expect(sections.map((section) => section.title)).not.toContain("Other");
      for (const item of items(legal)) {
        // Commands offered as alternatives on one hex must read differently.
        for (const hex of new Set(item.commands.flatMap(targets))) {
          const texts = item.commands.filter((cmd) => targets(cmd).includes(hex)).map(describeCommand);
          expect(new Set(texts).size).toBe(texts.length);
        }
      }
      expect(actingSeats(state, legal)[0]).toBe(waitingSeat(state));
      expect(decision(state, ["Ann", "Bob"])).not.toContain("undefined");
      legal.forEach((cmd) => seen.add(cmd.type));

      // Passing and converting are picked rarely, so that games reach buildings and towns.
      const wanted = legal.filter((cmd) => !["pass", "convert", "sacrifice", "alchemist"].includes(cmd.type));
      const pool = wanted.length && next() < 0.95 ? wanted : legal;
      const pick: Command = state.pending?.kind === "faction"
        ? { type: "chooseFaction", seat: state.pending.seat, faction: state.pending.seat === 0 ? faction : rival }
        : pool[Math.floor(next() * pool.length)];
      state = apply(state, pick).state;
    }
  });
  for (const type of ["chooseFaction", "placeDwelling", "chooseBonus", "build", "transform", "upgrade", "sendPriest", "powerAction", "special", "pass", "leech", "chooseFavor", "convert", "sacrifice", "alchemist", "endTurn"]) {
    expect(seen).toContain(type);
  }
}, 90_000);

test("pending choices that random games rarely reach have their own controls", () => {
  expect(groupCommands([{ type: "chooseTown", seat: 0, tile: "coins" }])[0]).toMatchObject({ title: "Choose a town tile", items: [{ label: "5 VP, 6 coins", targeted: false }] });
  expect(items([{ type: "cultist", seat: 0 }, { type: "cultist", seat: 0, cult: "air" }]).map((item) => item.label)).toEqual(["No step", "Air +1"]);
  expect(items([{ type: "cultSpade", seat: 0, hex: "E9" }, { type: "cultSpade", seat: 0, hex: "F1" }, { type: "cultSpade", seat: 0, hex: "" }])
    .map(({ targeted, commands }) => [targeted, commands.length])).toEqual([[true, 2], [false, 1]]);
});

test("transforms of one hex to different terrains share a control and read differently", () => {
  const commands: Command[] = [
    { type: "transform", seat: 0, hex: "E9", to: "forest" },
    { type: "transform", seat: 0, hex: "E9", to: "lakes" },
    { type: "transform", seat: 0, hex: "E9", to: "forest", tunnel: true },
  ];
  expect(items(commands)).toHaveLength(1);
  expect(commands.map(describeCommand)).toEqual(["Transform E9 to forest", "Transform E9 to lakes", "Transform E9 to forest by tunneling"]);
});

test("a bridge can be picked from either end", () => {
  expect(targets({ type: "powerAction", seat: 0, action: "bridge", bridge: ["A3", "C1"] })).toEqual(["A3", "C1"]);
});

test("an unknown command type falls to the generic list", () => {
  const unknown = { type: "dance", seat: 0 } as unknown as Command;
  expect(groupCommands([unknown])).toMatchObject([{ title: "Other", items: [{ label: '{"type":"dance","seat":0}', commands: [unknown] }] }]);
});

test("a leech decision belongs to the first seat in the queue, not the active seat", () => {
  const state = readyGame(["witches", "nomads"]);
  state.activeSeat = 0;
  state.pending = { kind: "leech", queue: [{ seat: 1, power: 3 }], builder: 0, accepted: false, favors: 0 };
  expect(waitingSeat(state)).toBe(1);
  expect(actingSeats(state, legalCommands(state))).toEqual([1]);
  expect(decision(state, ["Ann", "Bob"])).toBe("accept or decline up to 3 power for up to 2 VP (Ann (Witches) built nearby)");
});

test("off-turn commands from a second seat are kept after the waiting seat", () => {
  const state = readyGame(["alchemists", "nomads"]);
  state.activeSeat = 1;
  expect(actingSeats(state, [{ type: "alchemist", seat: 0, direction: "vpToCoin" }, { type: "pass", seat: 1 }])).toEqual([1, 0]);
});
