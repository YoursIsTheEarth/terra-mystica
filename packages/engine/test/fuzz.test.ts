import { describe, expect, it } from "vitest";
import { apply, createGame, defaultConfig, legalCommands, replay } from "../src/index.js";
import { createRng } from "../src/rng.js";

describe("fuzz", () => {
  it("finishes 200 seeded games across 2-5 players and replay matches", () => {
    const stats = { games: 0, finished: 0, replayed: 0, steps: 0, byPlayers: { 2: 0, 3: 0, 4: 0, 5: 0 } as Record<number, number> };
    for (let seed = 1; seed <= 200; seed++) {
      const playerCount = 2 + (seed % 4);
      // Every tenth game uses the fixed introductory setup.
      const config = { ...defaultConfig(playerCount, seed), setupMode: seed % 10 === 0 ? "intro" as const : "variable" as const };
      let state = createGame(config);
      const events = [];
      const rng = createRng(seed + 1000);
      let steps = 0;
      while (state.phase !== "over" && steps < 6000) {
        const legal = legalCommands(state);
        if (!legal.length) break;
        const cmd = legal[Math.floor(rng.next() * legal.length)];
        const result = apply(state, cmd);
        state = result.state;
        events.push(...result.events);
        for (const player of state.players) {
          const amounts = [player.workers, player.coins, player.priests, player.vp, ...player.bowls];
          if (amounts.some((n) => n < 0) || player.priests + player.priestsSent > 7 || player.bowls[0] + player.bowls[1] + player.bowls[2] > 12) {
            throw new Error(`invalid player state at seed ${seed} step ${steps} after ${JSON.stringify(cmd)}: ${JSON.stringify(player)}`);
          }
        }
        steps++;
      }
      stats.games++;
      stats.steps += steps;
      stats.byPlayers[playerCount]++;
      if (state.phase === "over") stats.finished++;
      if (state.phase === "over" && JSON.stringify(replay(config, events)) === JSON.stringify(state)) stats.replayed++;
      expect(state.phase).toBe("over");
      expect(replay(config, events)).toEqual(state);
    }
    expect(stats.finished).toBe(200);
    expect(stats.replayed).toBe(200);
    expect(stats.byPlayers).toEqual({ 2: 50, 3: 50, 4: 50, 5: 50 });
  }, 300000);
});
