import { apply, createGame, defaultConfig, legalCommands } from "@terra-mystica/engine";
import { expect, it } from "vitest";
import { parseCommand } from "../src/commands.js";

it("accepts every command the engine offers, across varied games", () => {
  const seen = new Set<string>();
  for (let seed = 1; seed <= 8; seed++) {
    let state = createGame({ ...defaultConfig(2 + (seed % 4), seed), finalConversion: seed % 2 ? "auto" : "manual" });
    // A fixed stride through the legal list varies the play without random numbers.
    for (let step = 0; state.phase !== "over" && step < 3000; step++) {
      const legal = legalCommands(state);
      for (const command of legal) {
        const wire = JSON.parse(JSON.stringify(command));
        if (!parseCommand(wire)) throw new Error(`refused ${JSON.stringify(wire)}`);
        seen.add(command.type);
      }
      state = apply(state, legal[(step * 7919 + seed) % legal.length]).state;
    }
  }
  // These games reach most of the 21 command types. Which ones depends on the engine's legal-list order.
  expect(seen.size).toBeGreaterThanOrEqual(17);
}, 30_000);
