import { expect, test } from "vitest";
import { cueForCommand, cuesForUpdate } from "../src/sound";
import { readyGame } from "@terra-mystica/engine";

test("commands map to the approved sound cues", () => {
  expect(cueForCommand({ type: "build", seat: 0, hex: "A1" })).toBe("build-dwelling");
  expect(cueForCommand({ type: "upgrade", seat: 0, hex: "A1", to: "temple" })).toBe("upgrade-temple");
  expect(cueForCommand({ type: "leech", seat: 1, accept: false })).toBe("power-leech-declined");
  expect(cueForCommand({ type: "special", seat: 0, action: "engineerBridge" })).toBe("bridge");
});

test("a new round asks for round-end and income cues", () => {
  const before = readyGame(["witches", "nomads"]);
  const after = { ...before, round: before.round + 1 };
  expect(cuesForUpdate(before, after, null, [0])).toEqual(expect.arrayContaining(["round-end", "income"]));
});
