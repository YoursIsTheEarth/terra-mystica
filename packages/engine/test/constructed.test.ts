import { describe, expect, it } from "vitest";
import { createGame, defaultConfig, FACTIONS, INTRO_FACTIONS, INTRO_SCORE_TILES, INTRO_SETUP, readyGame, winners } from "../src/index.js";
import type { GameState } from "../src/types.js";
import { act, declineLeeches, finish, nextTurn, ok, passRound, put, strip, table } from "./helpers.js";

/** Spec scenarios that need a real board. Each one drives the engine instead of checking a constant. */
describe("constructed boards", () => {
  describe("intro setup", () => {
    const intro = (players: number) => createGame({ ...defaultConfig(players, 2), setupMode: "intro" });

    it("Intro setup uses flat 20", () => {
      const state = intro(4);
      expect(state.players.map((p) => p.faction)).toEqual(["witches", "nomads", "halflings", "mermaids"]);
      expect(state.players.map((p) => p.vp)).toEqual([20, 20, 20, 20]);
    });

    it.each([2, 3, 4, 5])("Intro dwellings, tiles, and cards for %i players", (players) => {
      const state = intro(players);
      const setup = INTRO_SETUP[players];
      expect(state.players.map((p) => p.faction)).toEqual(INTRO_FACTIONS[players]);
      state.players.forEach((player, seat) => {
        const hexes = setup.dwellings[player.faction!]!;
        // Nomads start with three dwellings and everyone else here with two.
        expect(hexes).toHaveLength(player.faction === "nomads" ? 3 : 2);
        for (const hex of hexes) {
          expect(state.hexes[hex]).toMatchObject({ owner: seat, building: "dwelling", terrain: FACTIONS[player.faction!].home });
        }
      });
      const placed = Object.values(state.hexes).filter((cell) => cell.building).length;
      expect(placed).toBe(players * 2 + 1);
      expect(state.scoreTiles).toEqual(INTRO_SCORE_TILES);
      expect(state.bonusRow).toHaveLength(players + 3);
      expect(new Set(state.bonusRow).size).toBe(players + 3);
    });

    it("Intro game starts with the bonus-card draft, last seat first", () => {
      let state = intro(4);
      expect(state.pending).toEqual({ kind: "bonus", seat: 3 });
      for (const seat of [3, 2, 1, 0]) state = act(state, { type: "chooseBonus", seat, card: state.bonusRow[0] });
      expect(state.round).toBe(1);
      expect(state.phase).toBe("actions");
      expect(state.bonusRow).toHaveLength(3);
      for (const card of state.bonusRow) expect(state.bonusCoins[card]).toBe(1);
      // Nomads start with 2 workers and collect 4 from the dwelling track with three dwellings.
      const cardWorkers: Record<string, number> = { BON5: 1, BON6: 2, BON7: 1 };
      expect(state.players[1].workers).toBe(6 + (cardWorkers[state.players[1].bonus!] ?? 0));
    });
  });

  it("Round 1 starts with income", () => {
    const state = readyGame(["witches", "nomads"]);
    const cardWorkers: Record<string, number> = { BON5: 1, BON6: 2, BON7: 1 };
    expect(state.round).toBe(1);
    expect(state.phase).toBe("actions");
    // 3 starting workers plus 3 from the dwelling track with two dwellings, plus any on the bonus card.
    expect(state.players[0].workers).toBe(6 + (cardWorkers[state.players[0].bonus!] ?? 0));
  });

  describe("income", () => {
    /** Seat 0's resources at the start of round 2, having started the round change with nothing. */
    function incomeFor(state: GameState) {
      strip(state, 0);
      const player = passRound(state).players[0];
      // Seat 0 takes BON3 on passing, which pays 6 coins.
      return { workers: player.workers, coins: player.coins - 6, priests: player.priests, power: player.bowls[1] };
    }

    it("Dwelling workers", () => {
      const state = table();
      put(state, "E5", 0, "dwelling", "forest");
      put(state, "E7", 0, "dwelling", "forest");
      expect(incomeFor(state).workers).toBe(3);
    });

    it("Base worker with no dwellings", () => {
      expect(incomeFor(table()).workers).toBe(1);
    });

    it("Trading house reduces dwelling income", () => {
      let state = table();
      for (const hex of ["E5", "E6", "E7"]) put(state, hex, 0, "dwelling", "forest");
      state.players[0].workers = 2;
      state.players[0].coins = 6;
      state = nextTurn(act(state, { type: "upgrade", seat: 0, hex: "E5", to: "trading" }));
      const income = incomeFor(state);
      expect(income.workers).toBe(3);
      expect(income.coins).toBe(2);
      expect(income.power).toBe(1);
    });

    it("Swarmlings stronghold pays 4 power", () => {
      const state = table(["swarmlings", "witches"]);
      put(state, "E5", 0, "stronghold", "lakes");
      state.players[0].stronghold = true;
      expect(incomeFor(state).power).toBe(4);
    });

    it.each([
      ["BON1", { coins: 2 }], ["BON2", { coins: 4 }], ["BON3", { coins: 6 }], ["BON4", { power: 3 }],
      ["BON5", { workers: 1, power: 3 }], ["BON6", { workers: 2 }], ["BON7", { workers: 1 }],
      ["BON8", { priests: 1 }], ["BON9", { coins: 2 }],
    ] as Array<[string, { coins?: number; workers?: number; priests?: number; power?: number }]>)("Each bonus card: %s", (card, pays) => {
      const state = table();
      const others = ["BON1", "BON2", "BON3", "BON4", "BON5", "BON6", "BON7", "BON8", "BON9"].filter((id) => id !== card);
      state.players[0].bonus = others[0];
      state.players[1].bonus = others[1];
      state.bonusRow = [card, others[2], others[3]];
      strip(state, 0);
      const player = passRound(state).players[0];
      expect(player.bonus).toBe(card);
      // With no structures the faction board pays only the base worker.
      expect({ workers: player.workers, coins: player.coins, priests: player.priests, power: player.bowls[1] })
        .toEqual({ workers: 1 + (pays.workers ?? 0), coins: pays.coins ?? 0, priests: pays.priests ?? 0, power: pays.power ?? 0 });
    });
  });

  describe("trading-house prices", () => {
    function upgradeCost(faction: "swarmlings" | "engineers" | "witches", neighbor: boolean) {
      const state = table([faction, "nomads"]);
      put(state, "E5", 0, "dwelling", "forest");
      if (neighbor) put(state, "E6", 1, "dwelling", "desert");
      state.players[0].workers = 10;
      state.players[0].coins = 10;
      const next = act(state, { type: "upgrade", seat: 0, hex: "E5", to: "trading" });
      return { workers: 10 - next.players[0].workers, coins: 10 - next.players[0].coins };
    }

    it("Swarmlings full trading-house price", () => expect(upgradeCost("swarmlings", false)).toEqual({ workers: 3, coins: 8 }));
    it("Swarmlings neighbor trading-house price", () => expect(upgradeCost("swarmlings", true)).toEqual({ workers: 3, coins: 4 }));
    it("Engineers full trading-house price", () => expect(upgradeCost("engineers", false)).toEqual({ workers: 1, coins: 4 }));
    it("Engineers neighbor trading-house price", () => expect(upgradeCost("engineers", true)).toEqual({ workers: 1, coins: 2 }));
    it("Adjacent opponent cheapens the upgrade", () => {
      expect(upgradeCost("witches", false)).toEqual({ workers: 2, coins: 6 });
      expect(upgradeCost("witches", true)).toEqual({ workers: 2, coins: 3 });
    });
  });

  describe("turn order and leeching", () => {
    it("Left neighbor answers first", () => {
      const state = table(["witches", "nomads", "giants"]);
      put(state, "E5", 0, "dwelling", "forest");
      put(state, "E7", 2, "dwelling", "wasteland");
      put(state, "D4", 1, "dwelling", "desert");
      state.hexes.E6.terrain = "forest";
      const next = act(state, { type: "build", seat: 0, hex: "E6" });
      expect(next.pending).toMatchObject({ kind: "leech", queue: [{ seat: 1, power: 1 }, { seat: 2, power: 1 }] });
      expect(ok(next, { type: "leech", seat: 2, accept: true })).toBe(false);
      expect(ok(next, { type: "leech", seat: 1, accept: true })).toBe(true);
    });

    it("Last active player continues", () => {
      let state = table(["witches", "nomads", "giants"]);
      state.players[1].passed = true;
      state.players[2].passed = true;
      state.players[0].priests = 2;
      state = act(state, { type: "sendPriest", seat: 0, cult: "fire", steps: 3 });
      state = act(state, { type: "endTurn", seat: 0 });
      expect(state.activeSeat).toBe(0);
      expect(ok(state, { type: "sendPriest", seat: 0, cult: "water", steps: 3 })).toBe(true);
    });
  });

  describe("spades", () => {
    it("Leftover free spade", () => {
      let state = table();
      put(state, "A3", 0, "dwelling", "forest");
      state.players[0].bowls = [0, 0, 12];
      state.players[0].workers = 5;
      state = act(state, { type: "powerAction", seat: 0, action: "spade2" });
      // A2 is Mountains and A4 is Lakes. Each is one spade from Forest and next to A3.
      state = act(state, { type: "transform", seat: 0, hex: "A2", to: "forest" });
      state = act(state, { type: "transform", seat: 0, hex: "A4", to: "forest" });
      expect(state.hexes.A4.terrain).toBe("forest");
      expect(state.players[0].workers).toBe(5);
      expect(ok(state, { type: "build", seat: 0, hex: "A4" })).toBe(false);
      state = act(state, { type: "build", seat: 0, hex: "A2" });
      expect(state.hexes.A2.building).toBe("dwelling");
    });

    it("Unused Giants spade", () => {
      const state = table(["giants", "witches"]);
      put(state, "E5", 0, "dwelling", "wasteland");
      // SCORE2 pays 1 spade per 4 Earth steps. Giants need 2 spades for any change, so a single spade is lost.
      state.scoreTiles[0] = "SCORE2";
      state.players[0].cults.earth = 4;
      const terrain = Object.fromEntries(Object.entries(state.hexes).map(([id, cell]) => [id, cell.terrain]));
      let next = act(state, { type: "pass", seat: 0, card: state.bonusRow[0] });
      next = act(next, { type: "pass", seat: 1, card: next.bonusRow[0] });
      expect(next.round).toBe(2);
      expect(next.pending).toBeNull();
      expect(Object.fromEntries(Object.entries(next.hexes).map(([id, cell]) => [id, cell.terrain]))).toEqual(terrain);
    });

    it("Final round has no cult bonus", () => {
      const state = table();
      put(state, "E5", 0, "dwelling", "forest");
      state.scoreTiles[5] = "SCORE2";
      state.players[0].cults.earth = 8;
      const { over } = finish(state);
      // In rounds 1 to 5 this would stop for two bonus spades.
      expect(over.phase).toBe("over");
      expect(over.pending).toBeNull();
    });
  });

  describe("towns", () => {
    function row(buildings: Array<"dwelling" | "trading" | "temple">): GameState {
      const state = table();
      buildings.forEach((building, i) => put(state, `E${5 + i}`, 0, building, "forest"));
      state.players[0].workers = 30;
      state.players[0].coins = 60;
      return state;
    }

    it("Four dwellings are not enough", () => {
      const state = row(["dwelling", "dwelling", "dwelling"]);
      state.hexes.E8.terrain = "forest";
      const next = act(state, { type: "build", seat: 0, hex: "E8" });
      expect(next.pending).toBeNull();
      expect(next.players[0].towns).toEqual([]);
    });

    it("Sanctuary lowers the structure count", () => {
      let state = row(["temple", "trading", "trading"]);
      state = act(state, { type: "upgrade", seat: 0, hex: "E5", to: "sanctuary" });
      state = act(state, { type: "chooseFavor", seat: 0, tile: "FAV9" });
      // Three structures with power 3 + 2 + 2.
      expect(state.pending).toEqual({ kind: "town", seat: 0 });
    });

    it("Bridge completes a town", () => {
      const state = table();
      put(state, "A1", 0, "trading", "forest");
      put(state, "A2", 0, "trading", "forest");
      put(state, "B1", 0, "dwelling", "forest");
      put(state, "D1", 0, "trading", "forest");
      state.players[0].bowls = [0, 0, 12];
      let next = act(state, { type: "powerAction", seat: 0, action: "bridge", bridge: ["B1", "D1"] });
      expect(next.pending).toEqual({ kind: "town", seat: 0 });
      next = act(next, { type: "chooseTown", seat: 0, tile: "workers" });
      expect(next.players[0].keys).toBe(1);
      for (const hex of ["A1", "A2", "B1", "D1"]) expect(next.hexes[hex].town).toBe(1);
    });

    it("Eleventh town blocked", () => {
      const state = row(["trading", "trading", "trading", "dwelling"]);
      for (const tile of Object.keys(state.townPool)) state.townPool[tile] = 0;
      const next = act(state, { type: "upgrade", seat: 0, hex: "E8", to: "trading" });
      expect(next.pending).toBeNull();
      expect(next.players[0].keys).toBe(0);
      expect(next.players[0].towns).toEqual([]);
    });

    it("Expansion does not create a new town", () => {
      let state = row(["trading", "trading", "trading", "dwelling"]);
      state = act(state, { type: "upgrade", seat: 0, hex: "E8", to: "trading" });
      state = nextTurn(act(state, { type: "chooseTown", seat: 0, tile: "coins" }));
      // D5 touches E7 and E8.
      state.hexes.D5.terrain = "forest";
      state = declineLeeches(act(state, { type: "build", seat: 0, hex: "D5" }));
      expect(state.hexes.D5.town).toBe(1);
      expect(state.pending).toBeNull();
      expect(state.players[0].towns).toEqual(["coins"]);
    });
  });

  describe("final scoring", () => {
    /** Two seats with one dwelling each, so they tie for area and each gain 15 from it. */
    function level(): GameState {
      const state = table();
      put(state, "A1", 0, "dwelling", "forest");
      put(state, "I12", 1, "dwelling", "desert");
      strip(state, 0);
      strip(state, 1);
      return state;
    }
    const AREA_TIE = 15;

    it("Shipping joins two clusters", () => {
      const state = level();
      put(state, "B1", 0, "dwelling", "forest");
      put(state, "D1", 0, "dwelling", "forest");
      state.hexes.A1 = { terrain: "plains", owner: null, building: null, town: null };
      put(state, "I1", 1, "dwelling", "desert");
      state.players[0].shipping = 1;
      // Seat 0's two dwellings are one river apart. Seat 1's are at opposite corners.
      expect(finish(state).gain).toEqual([18, 12]);
      state.players[0].shipping = 0;
      expect(finish(state).gain).toEqual([15, 15]);
    });

    function skipping(faction: "dwarves" | "fakirs", far: string, stronghold: boolean) {
      const state = table([faction, "witches"]);
      put(state, "A2", 0, "dwelling", "mountains");
      put(state, far, 0, stronghold ? "stronghold" : "dwelling", "mountains");
      put(state, "I1", 1, "dwelling", "forest");
      put(state, "I12", 1, "dwelling", "forest");
      strip(state, 0);
      strip(state, 1);
      state.players[0].stronghold = stronghold;
      const { over, gain } = finish(state);
      return { gain, workers: over.players[0].workers, priests: over.players[0].priests };
    }

    it("Dwarves connect by tunneling", () => {
      // A4 is one hex beyond A2. No worker is charged for the connection.
      expect(skipping("dwarves", "A4", false)).toEqual({ gain: [18, 12], workers: 0, priests: 0 });
      expect(skipping("dwarves", "A5", false).gain).toEqual([15, 15]);
    });

    it("Fakirs connect by carpet flight", () => {
      expect(skipping("fakirs", "A4", false)).toEqual({ gain: [18, 12], workers: 0, priests: 0 });
      expect(skipping("fakirs", "A5", false).gain).toEqual([15, 15]);
    });

    it("Fakirs stronghold connects across two hexes", () => {
      expect(skipping("fakirs", "A5", true).gain).toEqual([18, 12]);
      expect(skipping("fakirs", "A6", true).gain).toEqual([15, 15]);
    });

    it("Area tie for first", () => {
      const state = table(["witches", "nomads", "giants"]);
      put(state, "A1", 0, "dwelling", "forest");
      put(state, "A2", 0, "dwelling", "forest");
      put(state, "E1", 1, "dwelling", "desert");
      put(state, "E2", 1, "dwelling", "desert");
      put(state, "I12", 2, "dwelling", "wasteland");
      for (const seat of [0, 1, 2]) strip(state, seat);
      expect(finish(state).gain).toEqual([15, 15, 6]);
    });

    it("Zero cult scores nothing", () => {
      const state = level();
      state.players[1].cults.earth = 3;
      expect(finish(state).gain).toEqual([AREA_TIE, AREA_TIE + 8]);
    });

    it("Two players tie for first cult", () => {
      const state = level();
      state.players[0].cults.fire = 5;
      state.players[1].cults.fire = 5;
      expect(finish(state).gain).toEqual([AREA_TIE + 6, AREA_TIE + 6]);
    });

    it("Ordinary leftover coins", () => {
      const state = level();
      state.players[0].coins = 8;
      expect(finish(state).gain[0]).toBe(AREA_TIE + 2);
    });

    it("Alchemists score 1 point per 2 coins", () => {
      const state = table(["alchemists", "witches"]);
      put(state, "A1", 0, "dwelling", "swamp");
      put(state, "I12", 1, "dwelling", "forest");
      strip(state, 0);
      strip(state, 1);
      state.players[0].coins = 8;
      expect(finish(state).gain[0]).toBe(AREA_TIE + 4);
    });

    it("Bowl I power scores nothing", () => {
      const state = level();
      state.players[0].bowls = [4, 0, 0];
      const { over, gain } = finish(state);
      expect(over.players[0].coins).toBe(0);
      expect(gain[0]).toBe(AREA_TIE);
    });

    it("Bowl II pair becomes one coin", () => {
      const state = level();
      state.players[0].bowls = [0, 2, 0];
      state.players[0].coins = 2;
      const { over, gain } = finish(state);
      expect(over.players[0].coins).toBe(3);
      expect(gain[0]).toBe(AREA_TIE + 1);
    });

    it("Auto conversion is the default", () => {
      const state = level();
      expect(state.config.finalConversion).toBe("auto");
      state.players[0].workers = 3;
      const { over, gain } = finish(state);
      expect(over.phase).toBe("over");
      expect(over.players[0].coins).toBe(3);
      expect(gain[0]).toBe(AREA_TIE + 1);
    });

    it("Game tie", () => {
      const state = level();
      state.players[0].vp = 40;
      state.players[1].vp = 40;
      expect(winners(state)).toEqual([]);
      expect(winners(finish(state).over)).toEqual([0, 1]);
      state.players[1].vp = 41;
      expect(winners(finish(state).over)).toEqual([1]);
    });
  });
});
