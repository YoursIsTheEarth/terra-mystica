import { describe, expect, it } from "vitest";
import { apply, createGame, defaultConfig, legalCommands, replay } from "../src/index.js";
import { createRng } from "../src/rng.js";

describe("fuzz", () => {
  it("finishes random legal games and replay matches", () => {
    for (let seed = 1; seed <= 8; seed++) {
      const config = defaultConfig(2, seed);
      let state = createGame(config);
      const events = [];
      const rng = createRng(seed + 100);
      let steps = 0;
      while (state.phase !== "over" && steps < 400) {
        const legal = legalCommands(state);
        expect(legal.length).toBeGreaterThan(0);
        const cmd = legal[Math.floor(rng.next() * legal.length)];
        const result = apply(state, cmd);
        state = result.state;
        events.push(...result.events);
        steps++;
      }
      expect(state.phase).toBe("over");
      expect(replay(config, events)).toEqual(state);
    }
  });
});
