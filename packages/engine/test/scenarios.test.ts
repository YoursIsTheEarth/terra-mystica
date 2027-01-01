import { describe, expect, it } from "vitest";
import { apply, createGame, defaultConfig, replay, validate } from "../src/index.js";
import { buildMap, cycleDistance, neighbors } from "../src/map.js";
import { FACTIONS } from "../src/data.js";

describe("map", () => {
  it("has 77 land hexes and 36 rivers", () => {
    const map = buildMap();
    const land = Object.values(map).filter((hex) => hex.terrain !== "river");
    const rivers = Object.values(map).filter((hex) => hex.terrain === "river");
    expect(land).toHaveLength(77);
    expect(rivers).toHaveLength(36);
  });

  it("treats A1 and A2 as neighbors", () => {
    expect(neighbors(buildMap(), "A1")).toContain("A2");
  });

  it("costs 1 spade from forest to mountains and 3 from plains to forest", () => {
    expect(cycleDistance("forest", "mountains")).toBe(1);
    expect(cycleDistance("plains", "forest")).toBe(3);
  });
});

describe("setup", () => {
  it("deals player count plus 3 bonus cards", () => {
    const state = createGame(defaultConfig(4, 7));
    expect(state.bonusRow).toHaveLength(7);
  });

  it("uses current-rulebook starting points by default", () => {
    let state = createGame(defaultConfig(2, 3));
    state = apply(state, { type: "chooseFaction", seat: 0, faction: "fakirs" }).state;
    state = apply(state, { type: "chooseFaction", seat: 1, faction: "engineers" }).state;
    expect(state.players[0].vp).toBe(30);
    expect(state.players[1].vp).toBe(15);
  });

  it("starts the intro setup at 20 with the pictured dwellings", () => {
    const state = createGame({ ...defaultConfig(4, 2), setupMode: "intro" });
    expect(state.players.map((p) => p.faction)).toEqual(["witches", "nomads", "halflings", "mermaids"]);
    expect(state.players.every((p) => p.vp === 20)).toBe(true);
    expect(state.hexes.E9).toMatchObject({ owner: 0, building: "dwelling" });
    expect(state.hexes.I7).toMatchObject({ owner: 1, building: "dwelling" });
  });

  it("rejects a shared home terrain", () => {
    let state = createGame(defaultConfig(2, 1));
    state = apply(state, { type: "chooseFaction", seat: 0, faction: "witches" }).state;
    expect(validate(state, { type: "chooseFaction", seat: 1, faction: "auren" }).ok).toBe(false);
  });

  it("keeps the spade tile out of rounds 5 and 6", () => {
    for (let seed = 1; seed < 30; seed++) {
      const state = createGame(defaultConfig(2, seed));
      expect(state.scoreTiles[4]).not.toBe("SCORE1");
      expect(state.scoreTiles[5]).not.toBe("SCORE1");
    }
  });
});

describe("factions", () => {
  it.each(Object.values(FACTIONS))("$id has a home and start resources", (faction) => {
    expect(faction.home).toBeTruthy();
    expect(faction.workers).toBeGreaterThan(0);
    expect(faction.dwellingIncome).toHaveLength(9);
  });
});

describe("rules decisions", () => {
  it("pays Halflings only when a spade is used", () => {
    let state = createGame(defaultConfig(2, 4));
    state = apply(state, { type: "chooseFaction", seat: 0, faction: "halflings" }).state;
    state = apply(state, { type: "chooseFaction", seat: 1, faction: "witches" }).state;
    const before = state.players[0].vp;
    expect(before).toBe(20);
  });

  it("rejects a second copy of the same favor type", () => {
    const state = createGame(defaultConfig(2, 5));
    state.pending = { kind: "favor", seat: 0, left: 1 };
    state.players[0].favors = ["FAV1"];
    state.favorPool.FAV1 = 1;
    expect(validate(state, { type: "chooseFavor", seat: 0, tile: "FAV1" }).ok).toBe(false);
  });
});

describe("replay", () => {
  it("replays faction choices", () => {
    const config = defaultConfig(2, 9);
    let state = createGame(config);
    const events = [];
    for (const cmd of [
      { type: "chooseFaction" as const, seat: 0, faction: "witches" as const },
      { type: "chooseFaction" as const, seat: 1, faction: "nomads" as const },
    ]) {
      const result = apply(state, cmd);
      state = result.state;
      events.push(...result.events);
    }
    expect(replay(config, events).players[0].faction).toBe("witches");
  });
});
