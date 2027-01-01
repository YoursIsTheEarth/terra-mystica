import { describe, expect, it } from "vitest";
import { apply, legalCommands, readyGame, validate } from "../src/index.js";
import type { FactionId } from "../src/data.js";
import type { Building, Command, GameState } from "../src/types.js";
import type { Terrain } from "../src/map.js";

const act = (state: GameState, cmd: Command) => apply(state, cmd).state;
const ok = (state: GameState, cmd: Command) => validate(state, cmd).ok;

/** A started round-1 game with seat 0 to act. */
function game(factions: FactionId[] = ["witches", "nomads"]): GameState {
  const state = readyGame(factions);
  state.activeSeat = 0;
  state.pending = null;
  return state;
}

function clearBoard(state: GameState) {
  for (const cell of Object.values(state.hexes)) if (cell.owner !== null) { cell.owner = null; cell.building = null; }
}

function put(state: GameState, hex: string, seat: number, building: Building, terrain: Terrain) {
  state.hexes[hex] = { terrain, owner: seat, building, town: null };
}

function declineLeeches(state: GameState): GameState {
  let next = state;
  while (next.pending?.kind === "leech") next = act(next, { type: "leech", seat: next.pending.queue[0].seat, accept: false });
  return next;
}

/** Ends seat 0's turn and hands the next turn straight back to seat 0. */
function nextTurn(state: GameState): GameState {
  const next = act(state, { type: "endTurn", seat: 0 });
  next.activeSeat = 0;
  return next;
}

describe("reach", () => {
  it("shipping follows a river chain and does not continue across land", () => {
    const state = game();
    clearBoard(state);
    put(state, "B1", 0, "dwelling", "forest");
    state.players[0].shipping = 1;
    // D1 is across r6/r7 from B1. I11 is Forest on the far side of the map.
    expect(ok(state, { type: "build", seat: 0, hex: "D1" })).toBe(true);
    expect(ok(state, { type: "build", seat: 0, hex: "I11" })).toBe(false);
    expect(ok(state, { type: "transform", seat: 0, hex: "I12", to: "forest" })).toBe(false);
    state.players[0].shipping = 0;
    expect(ok(state, { type: "build", seat: 0, hex: "D1" })).toBe(false);
  });

  it("Mermaids with shipping 1 cannot build on distant Lakes", () => {
    const state = game(["mermaids", "witches"]);
    const lakes = Object.keys(state.hexes).filter((id) => state.hexes[id].terrain === "lakes" && !state.hexes[id].building);
    expect(lakes.filter((hex) => ok(state, { type: "build", seat: 0, hex }))).toEqual([]);
  });

  it("final area scoring does not join clusters across land", () => {
    const state = game();
    clearBoard(state);
    put(state, "B1", 0, "dwelling", "forest");
    put(state, "I11", 0, "dwelling", "forest");
    put(state, "A13", 1, "dwelling", "desert");
    put(state, "A12", 1, "dwelling", "desert");
    state.players[0].shipping = 1;
    state.round = 6;
    state.players[0].passed = true;
    // No cult points, so the only scoring besides leftover coins is the area bonus.
    for (const player of state.players) player.cults = { fire: 0, water: 0, earth: 0, air: 0 };
    const before = state.players.map((p) => p.vp);
    const over = act({ ...state, activeSeat: 1 }, { type: "pass", seat: 1 });
    expect(over.phase).toBe("over");
    // Seat 1 has two adjacent dwellings and seat 0 has two separate ones, so seat 1 takes first place.
    const area = over.players.map((p, seat) => p.vp - before[seat] - Math.floor(p.coins / 3));
    expect(area).toEqual([12, 18]);
  });

  it("tunneling awards 4 points and its workers are checked with the spade cost", () => {
    const state = game(["dwarves", "witches"]);
    clearBoard(state);
    put(state, "A2", 0, "dwelling", "mountains");
    // A4 is two hexes from A2, with A3 between them. Lakes to Mountains costs 2 spades.
    state.players[0].workers = 8;
    const next = act(state, { type: "transform", seat: 0, hex: "A4", to: "mountains", tunnel: true });
    expect(next.players[0].vp).toBe(state.players[0].vp + 4);
    expect(next.players[0].workers).toBe(0);
    state.players[0].workers = 7;
    expect(ok(state, { type: "transform", seat: 0, hex: "A4", to: "mountains", tunnel: true })).toBe(false);
  });

  it("a dwelling can be built by tunneling or carpet flight", () => {
    const dwarves = game(["dwarves", "witches"]);
    clearBoard(dwarves);
    put(dwarves, "A2", 0, "dwelling", "mountains");
    dwarves.hexes.A4.terrain = "mountains";
    expect(ok(dwarves, { type: "build", seat: 0, hex: "A4" })).toBe(false);
    const built = act(dwarves, { type: "build", seat: 0, hex: "A4", tunnel: true });
    expect(built.hexes.A4.building).toBe("dwelling");
    expect(built.players[0].vp).toBe(dwarves.players[0].vp + 4);
    expect(built.players[0].workers).toBe(dwarves.players[0].workers - 3);

    const fakirs = game(["fakirs", "witches"]);
    clearBoard(fakirs);
    put(fakirs, "A2", 0, "dwelling", "desert");
    fakirs.hexes.A4.terrain = "desert";
    fakirs.players[0].priests = 1;
    const flown = act(fakirs, { type: "build", seat: 0, hex: "A4", flight: true });
    expect(flown.players[0].vp).toBe(fakirs.players[0].vp + 4);
    expect(flown.players[0].priests).toBe(0);
  });
});

describe("towns", () => {
  function fourTradingHouses(): GameState {
    const state = game();
    clearBoard(state);
    put(state, "A13", 0, "dwelling", "forest");
    for (const hex of ["E5", "E6", "E7"]) put(state, hex, 0, "trading", "forest");
    put(state, "E8", 0, "dwelling", "forest");
    state.players[0].workers = 30;
    state.players[0].coins = 60;
    let next = act(state, { type: "upgrade", seat: 0, hex: "E8", to: "trading" });
    expect(next.pending?.kind).toBe("town");
    next = act(next, { type: "chooseTown", seat: 0, tile: "coins" });
    return next;
  }

  it("marks the group that qualified, not an unrelated structure", () => {
    const state = fourTradingHouses();
    for (const hex of ["E5", "E6", "E7", "E8"]) expect(state.hexes[hex].town).toBe(1);
    expect(state.hexes.A13.town).toBeNull();
  });

  it("does not found a second town from the same group", () => {
    let state = nextTurn(fourTradingHouses());
    state = act(state, { type: "upgrade", seat: 0, hex: "E5", to: "temple" });
    state = act(state, { type: "chooseFavor", seat: 0, tile: "FAV9" });
    expect(state.pending).toBeNull();
    expect(state.players[0].towns).toEqual(["coins"]);
  });

  it("a structure built next to a town joins it", () => {
    let state = nextTurn(fourTradingHouses());
    state.hexes.D5.terrain = "forest";
    state = declineLeeches(act(state, { type: "build", seat: 0, hex: "D5" }));
    expect(state.hexes.D5.town).toBe(1);
    expect(state.pending).toBeNull();
  });

  it("a bridge that completes a town founds it", () => {
    const state = game();
    clearBoard(state);
    put(state, "A1", 0, "trading", "forest");
    put(state, "A2", 0, "trading", "forest");
    put(state, "B1", 0, "dwelling", "forest");
    put(state, "D1", 0, "trading", "forest");
    state.players[0].bowls = [0, 0, 12];
    const next = act(state, { type: "powerAction", seat: 0, action: "bridge", bridge: ["B1", "D1"] });
    expect(next.pending?.kind).toBe("town");
  });

  describe("Mermaid river town", () => {
    function banks(): GameState {
      const state = game(["mermaids", "witches"]);
      clearBoard(state);
      put(state, "E3", 0, "dwelling", "lakes");
      for (const hex of ["E4", "E5", "G1"]) put(state, hex, 0, "trading", "lakes");
      return state;
    }
    const found = (river: string): Command => ({ type: "special", seat: 0, action: "mermaidTown", river, tile: "priest" });

    it("needs structures that meet the town conditions across the river", () => {
      expect(ok(game(["mermaids", "witches"]), found("r20"))).toBe(false);
      const short = banks();
      short.hexes.G1.building = "dwelling";
      expect(ok(short, found("r20"))).toBe(false);
    });

    it("rejects a land hex and a river with structures on one bank only", () => {
      expect(ok(banks(), found("E2"))).toBe(false);
      expect(ok(banks(), found("r14"))).toBe(false);
    });

    it("founds one town, is not an action, and cannot reuse the river", () => {
      const state = act(banks(), found("r20"));
      expect(state.players[0].towns).toEqual(["priest"]);
      expect(state.players[0].keys).toBe(1);
      for (const hex of ["E3", "E4", "E5", "G1"]) expect(state.hexes[hex].town).toBe(1);
      expect(state.actionDone).toBe(false);
      expect(ok(state, found("r20"))).toBe(false);
    });
  });
});

describe("priests and power", () => {
  it("a one-step cult advance costs the priest", () => {
    const state = game();
    state.players[0].priests = 1;
    const next = nextTurn(act(state, { type: "sendPriest", seat: 0, cult: "water", steps: 1 }));
    expect(next.players[0].priests).toBe(0);
    expect(ok(next, { type: "sendPriest", seat: 0, cult: "water", steps: 1 })).toBe(false);
  });

  it("cult order spaces stay filled in later rounds", () => {
    let state = game();
    state.players[0].priests = 1;
    state = nextTurn(act(state, { type: "sendPriest", seat: 0, cult: "fire", steps: 3 }));
    state = act(state, { type: "pass", seat: 0, card: state.bonusRow[0] });
    state = act(state, { type: "pass", seat: 1, card: state.bonusRow[0] });
    expect(state.round).toBe(2);
    expect(state.cultOrders.fire[0]).toBe(true);
    state.players[state.activeSeat].priests = 1;
    expect(ok(state, { type: "sendPriest", seat: state.activeSeat, cult: "fire", steps: 3 })).toBe(false);
  });

  it("priests on cult orders count toward the limit of 7", () => {
    const state = game();
    state.players[0].priests = 3;
    state.players[0].priestsSent = 4;
    state.players[0].bowls = [0, 0, 12];
    // With no priest in supply the power action is still legal, costs 3 power, and grants nothing.
    const none = act(state, { type: "powerAction", seat: 0, action: "priest" });
    expect(none.players[0].priests).toBe(3);
    expect(none.players[0].bowls).toEqual([3, 0, 9]);
    expect(ok(state, { type: "convert", seat: 0, from: "power", to: "priest" })).toBe(false);
    state.players[0].priestsSent = 3;
    expect(act(state, { type: "powerAction", seat: 0, action: "priest" }).players[0].priests).toBe(4);
  });

  it("sacrifice needs two bowl II tokens for each token moved", () => {
    const state = game();
    state.players[0].bowls = [0, 3, 0];
    expect(ok(state, { type: "sacrifice", seat: 0, amount: 2 })).toBe(false);
    expect(act(state, { type: "sacrifice", seat: 0, amount: 1 }).players[0].bowls).toEqual([0, 1, 1]);
  });
});

describe("abilities", () => {
  it("a marker on cult space 10 stays there and spends no further key", () => {
    const state = game();
    state.players[0].cults.fire = 10;
    state.cult10.fire = 0;
    state.players[0].favors = ["FAV6"];
    state.players[0].keys = 0;
    expect(act(state, { type: "special", seat: 0, action: "favorCult", cult: "fire" }).players[0].cults.fire).toBe(10);
    state.players[0].keys = 1;
    expect(act(state, { type: "special", seat: 0, action: "favorCult", cult: "fire" }).players[0].keys).toBe(1);
  });

  it("Cultists still take their favor tile after choosing a cult step", () => {
    let state = game(["cultists", "witches"]);
    clearBoard(state);
    put(state, "E5", 0, "trading", "plains");
    put(state, "E6", 1, "dwelling", "forest");
    state.players[0].workers = 9;
    state.players[0].coins = 20;
    state = act(state, { type: "upgrade", seat: 0, hex: "E5", to: "temple" });
    state = act(state, { type: "leech", seat: 1, accept: true });
    expect(state.pending?.kind).toBe("cultist");
    state = act(state, { type: "cultist", seat: 0, cult: "fire" });
    expect(state.pending).toEqual({ kind: "favor", seat: 0, left: 1 });
    state = act(state, { type: "chooseFavor", seat: 0, tile: "FAV9" });
    expect(state.players[0].favors).toEqual(["FAV9"]);
    expect(state.actionDone).toBe(true);
  });

  it("Auren take their stronghold favor tile after leech decisions", () => {
    let state = game(["auren", "nomads"]);
    clearBoard(state);
    put(state, "E5", 0, "trading", "forest");
    put(state, "E6", 1, "dwelling", "desert");
    state.players[0].workers = 9;
    state.players[0].coins = 20;
    state = act(state, { type: "upgrade", seat: 0, hex: "E5", to: "stronghold" });
    expect(state.pending?.kind).toBe("leech");
    state = act(state, { type: "leech", seat: 1, accept: false });
    expect(state.pending).toEqual({ kind: "favor", seat: 0, left: 1 });
  });

  it("a Chaos Magicians double turn that passes does not give the next player an extra action", () => {
    let state = game(["chaos", "witches"]);
    state.players[0].stronghold = true;
    state = act(state, { type: "special", seat: 0, action: "chaosDouble" });
    state = act(state, { type: "pass", seat: 0, card: state.bonusRow[0] });
    expect(state.chaosExtra).toBe(false);
    expect(state.activeSeat).toBe(1);
  });

  /** Seat 0 with a trading house on E5 and the resources to make it a stronghold. */
  function beforeStronghold(faction: FactionId, terrain: Terrain): GameState {
    const state = game([faction, "witches"]);
    clearBoard(state);
    put(state, "E5", 0, "trading", terrain);
    state.players[0].workers = 9;
    state.players[0].coins = 20;
    state.scoreTiles[0] = "NONE";
    return state;
  }

  it("the Mermaids stronghold advances shipping once, when it is built", () => {
    const before = beforeStronghold("mermaids", "lakes");
    const state = act(before, { type: "upgrade", seat: 0, hex: "E5", to: "stronghold" });
    expect(state.players[0].shipping).toBe(2);
    expect(state.players[0].vp).toBe(before.players[0].vp + 2);
    expect(ok(nextTurn(state), { type: "special", seat: 0, action: "mermaidShip" })).toBe(false);
  });

  it("the Halflings stronghold gives 3 spades for the same turn only", () => {
    const before = beforeStronghold("halflings", "plains");
    // E4 is Lakes, 2 spades from Plains. E6 is made Wasteland, also 2 spades from Plains. Both touch E5.
    before.hexes.E6.terrain = "wasteland";
    let state = act(before, { type: "upgrade", seat: 0, hex: "E5", to: "stronghold" });
    expect(state.players[0].freeSpades).toBe(3);
    state = act(state, { type: "transform", seat: 0, hex: "E4", to: "plains" });
    expect(state.players[0].vp).toBe(before.players[0].vp + 2);
    expect(state.players[0].workers).toBe(5);
    // One spade is left. It may move another hex one step, but no more spades may be bought for it.
    expect(ok(state, { type: "transform", seat: 0, hex: "E6", to: "plains" })).toBe(false);
    expect(ok(state, { type: "transform", seat: 0, hex: "E6", to: "desert" })).toBe(true);
    state = nextTurn(state);
    expect(state.players[0].freeSpades).toBe(0);
    expect(ok(state, { type: "special", seat: 0, action: "halflingsDig" })).toBe(false);
  });

  it("the Halflings may put their stronghold dwelling on any hex dug that turn", () => {
    const before = beforeStronghold("halflings", "plains");
    before.hexes.E6.terrain = "wasteland";
    let state = act(before, { type: "upgrade", seat: 0, hex: "E5", to: "stronghold" });
    // The first spade stops E6 short of Plains. The other two make E4 Plains, and the dwelling goes there.
    state = act(state, { type: "transform", seat: 0, hex: "E6", to: "desert" });
    state = act(state, { type: "transform", seat: 0, hex: "E4", to: "plains" });
    expect(ok(state, { type: "build", seat: 0, hex: "E6" })).toBe(false);
    state = act(state, { type: "build", seat: 0, hex: "E4" });
    expect(state.hexes.E4.building).toBe("dwelling");
    // At most one dwelling.
    expect(ok(state, { type: "build", seat: 0, hex: "E4" })).toBe(false);
    expect(nextTurn(state).digAny).toBe(false);
  });

  it("the Darklings ordain workers when the stronghold is built, and only then", () => {
    const before = beforeStronghold("darklings", "swamp");
    const priests = before.players[0].priests;
    expect(ok(before, { type: "upgrade", seat: 0, hex: "E5", to: "stronghold", priests: 4 })).toBe(false);
    // The stronghold costs 4 of the 9 workers, so 6 cannot be ordained.
    before.players[0].workers = 6;
    expect(ok(before, { type: "upgrade", seat: 0, hex: "E5", to: "stronghold", priests: 3 })).toBe(false);
    before.players[0].workers = 9;
    const state = act(before, { type: "upgrade", seat: 0, hex: "E5", to: "stronghold", priests: 2 });
    expect(state.players[0].priests).toBe(priests + 2);
    expect(state.players[0].workers).toBe(9 - 4 - 2);
    // There is no later chance: the old special action is gone.
    expect(ok(nextTurn(state), { type: "special", seat: 0, action: "darklingsPriests" })).toBe(false);
    const none = act(before, { type: "upgrade", seat: 0, hex: "E5", to: "stronghold" });
    expect(none.players[0].priests).toBe(priests);
  });

  it("only the Darklings stronghold takes an ordination count", () => {
    const nomads = beforeStronghold("nomads", "desert");
    expect(ok(nomads, { type: "upgrade", seat: 0, hex: "E5", to: "stronghold", priests: 1 })).toBe(false);
    const darklings = beforeStronghold("darklings", "swamp");
    expect(ok(darklings, { type: "upgrade", seat: 0, hex: "E5", to: "temple", priests: 1 })).toBe(false);
  });
});

describe("transform and build as one action", () => {
  function witches(): GameState {
    const state = game();
    clearBoard(state);
    put(state, "A3", 0, "dwelling", "forest");
    state.players[0].workers = 9;
    state.players[0].coins = 10;
    state.scoreTiles[0] = "NONE";
    return state;
  }

  it("a dwelling can be built on the hex transformed this turn", () => {
    // A2 is Mountains next to A3, one spade from Forest.
    let state = act(witches(), { type: "transform", seat: 0, hex: "A2", to: "forest" });
    expect(ok(state, { type: "transform", seat: 0, hex: "A4", to: "forest" })).toBe(false);
    expect(ok(state, { type: "build", seat: 0, hex: "A4" })).toBe(false);
    state = act(state, { type: "build", seat: 0, hex: "A2" });
    expect(state.hexes.A2.building).toBe("dwelling");
    expect(state.players[0].workers).toBe(9 - 3 - 1);
    expect(ok(state, { type: "build", seat: 0, hex: "A2" })).toBe(false);
    state = nextTurn(state);
    expect(state.digHex).toBeNull();
  });

  it("the hex transformed last turn needs a new action to build on", () => {
    let state = act(witches(), { type: "transform", seat: 0, hex: "A2", to: "forest" });
    state = nextTurn(state);
    state = act(state, { type: "build", seat: 0, hex: "A2" });
    expect(state.actionDone).toBe(true);
    expect(ok(state, { type: "transform", seat: 0, hex: "A4", to: "forest" })).toBe(false);
  });

  it("a free spade must be used in the same turn", () => {
    let state = witches();
    state.players[0].bowls = [0, 0, 12];
    state = act(state, { type: "powerAction", seat: 0, action: "spade1" });
    expect(state.players[0].freeSpades).toBe(1);
    state = nextTurn(state);
    expect(state.players[0].freeSpades).toBe(0);
  });

  it("missing spades may be bought for the first hex of a free-spade action", () => {
    let state = witches();
    state.players[0].bowls = [0, 0, 12];
    state = act(state, { type: "powerAction", seat: 0, action: "spade1" });
    // A4 is Lakes, one spade from Forest; make it Swamp so that it needs two.
    state.hexes.A4.terrain = "swamp";
    state = act(state, { type: "transform", seat: 0, hex: "A4", to: "forest" });
    expect(state.players[0].workers).toBe(9 - 3);
    state = act(state, { type: "build", seat: 0, hex: "A4" });
    expect(state.hexes.A4.building).toBe("dwelling");
  });

  it("a dwelling reached by tunneling is paid for once", () => {
    let state = game(["dwarves", "witches"]);
    clearBoard(state);
    put(state, "A2", 0, "dwelling", "mountains");
    state.players[0].workers = 9;
    const vp = state.players[0].vp;
    // A4 is Lakes, two hexes from A2 and 2 spades from Mountains.
    state = act(state, { type: "transform", seat: 0, hex: "A4", to: "mountains", tunnel: true });
    state = act(state, { type: "build", seat: 0, hex: "A4" });
    expect(state.hexes.A4.building).toBe("dwelling");
    expect(state.players[0].vp).toBe(vp + 4);
    expect(state.players[0].workers).toBe(9 - 2 - 6 - 1);
  });

  it("Giants cannot spend spades on a hex that is already Wasteland", () => {
    const state = game(["giants", "witches"]);
    clearBoard(state);
    put(state, "A5", 0, "dwelling", "wasteland");
    state.players[0].workers = 9;
    // A6 is Wasteland next to A5.
    expect(ok(state, { type: "transform", seat: 0, hex: "A6", to: "wasteland" })).toBe(false);
    expect(ok(state, { type: "transform", seat: 0, hex: "A4", to: "wasteland" })).toBe(true);
  });
});

describe("command timing and shape", () => {
  it("the Alchemists cannot trade after the game is over", () => {
    const state = readyGame(["alchemists", "witches"], 3);
    expect(ok({ ...state, activeSeat: 1 }, { type: "alchemist", seat: 0, direction: "vpToCoin" })).toBe(true);
    // A waiting leech decision or favor-tile choice does not block the trade.
    const choices: GameState["pending"][] = [{ kind: "leech", queue: [{ seat: 1, power: 1 }], builder: 0, accepted: false, favors: 0 }, { kind: "favor", seat: 1, left: 1 }];
    for (const pending of choices) {
      const waiting = { ...state, pending };
      expect(ok(waiting, { type: "alchemist", seat: 0, direction: "vpToCoin" })).toBe(true);
      expect(legalCommands(waiting)).toContainEqual({ type: "alchemist", seat: 0, direction: "vpToCoin" });
    }
    expect(ok({ ...state, phase: "over" as const }, { type: "alchemist", seat: 0, direction: "vpToCoin" })).toBe(false);
  });

  it("legalCommands offers every pass card and every reachable terrain", () => {
    const state = readyGame(["witches", "nomads"], 3);
    const legal = legalCommands(state);
    const cards = legal.filter((c) => c.type === "pass").map((c) => c.type === "pass" && c.card);
    expect(cards.sort()).toEqual([...state.bonusRow].sort());
    const terrains = new Set(legal.filter((c) => c.type === "transform").map((c) => c.type === "transform" && c.to));
    expect(terrains.size).toBeGreaterThan(1);
    for (const cmd of legal) expect(ok(state, cmd)).toBe(true);
  });

  it("legalCommands offers conversions to every unfinished seat in the final window", () => {
    const state = readyGame(["witches", "nomads"], 3);
    state.phase = "conversion";
    state.players[1].workers = 2;
    const legal = legalCommands(state);
    expect(legal.filter((c) => c.type === "endTurn").map((c) => c.seat)).toEqual([0, 1]);
    expect(legal).toContainEqual({ type: "convert", seat: 1, from: "worker", to: "coin" });
  });

  it("a priest is sent for 1, 2, or 3 steps only", () => {
    const state = readyGame(["witches", "nomads"], 3);
    state.players[state.activeSeat].priests = 2;
    const seat = state.activeSeat;
    expect(ok(state, { type: "sendPriest", seat, cult: "fire", steps: 9 as 3 })).toBe(false);
    expect(ok(state, { type: "sendPriest", seat, cult: "fire", steps: 0 as 1 })).toBe(false);
    expect(ok(state, { type: "sendPriest", seat, cult: "fire", steps: 3 })).toBe(true);
  });
});

describe("spade scoring tile and spadeReward", () => {
  function digger(reward: "used" | "gained"): GameState {
    const state = game();
    clearBoard(state);
    put(state, "A3", 0, "dwelling", "forest");
    state.config = { ...state.config, spadeReward: reward };
    state.scoreTiles[0] = "SCORE1";
    state.players[0].bowls = [0, 0, 12];
    state.players[0].workers = 9;
    return state;
  }

  it("with `used`, the tile pays for spades that change a hex", () => {
    const before = digger("used");
    let state = act(before, { type: "powerAction", seat: 0, action: "spade2" });
    expect(state.players[0].vp).toBe(before.players[0].vp);
    // A2 is one spade from Forest. The second spade is never used.
    state = nextTurn(act(state, { type: "transform", seat: 0, hex: "A2", to: "forest" }));
    expect(state.players[0].vp).toBe(before.players[0].vp + 2);
  });

  it("with `gained`, the tile pays for every spade received, used or not", () => {
    const before = digger("gained");
    let state = act(before, { type: "powerAction", seat: 0, action: "spade2" });
    expect(state.players[0].vp).toBe(before.players[0].vp + 4);
    state = nextTurn(act(state, { type: "transform", seat: 0, hex: "A2", to: "forest" }));
    expect(state.players[0].vp).toBe(before.players[0].vp + 4);
  });

  it("with `gained`, a bought spade pays once", () => {
    const before = digger("gained");
    const state = act(before, { type: "transform", seat: 0, hex: "A2", to: "forest" });
    expect(state.players[0].vp).toBe(before.players[0].vp + 2);
  });
});

describe("leeching, bonus cards, and final scoring", () => {
  function builderNextTo(bowls: [number, number, number]): GameState {
    const state = game();
    clearBoard(state);
    put(state, "E5", 0, "dwelling", "forest");
    put(state, "E7", 1, "trading", "desert");
    state.hexes.E6.terrain = "forest";
    state.players[1].bowls = bowls;
    return act(state, { type: "build", seat: 0, hex: "E6" });
  }

  it("a bowl I token counts twice toward the power a player can take", () => {
    let state = builderNextTo([1, 0, 11]);
    expect(state.pending).toMatchObject({ kind: "leech", queue: [{ seat: 1, power: 2 }] });
    const vp = state.players[1].vp;
    state = act(state, { type: "leech", seat: 1, accept: true });
    expect(state.players[1].bowls).toEqual([0, 0, 12]);
    expect(state.players[1].vp).toBe(vp - 1);
  });

  it("a player with full bowls is not offered power", () => {
    expect(builderNextTo([0, 0, 12]).pending).toBeNull();
  });

  it("Cultists gain nothing when no opponent could take power", () => {
    const state = game(["cultists", "witches"]);
    clearBoard(state);
    put(state, "E5", 0, "dwelling", "plains");
    put(state, "E7", 1, "dwelling", "forest");
    state.hexes.E6.terrain = "plains";
    state.players[1].bowls = [0, 0, 12];
    const next = act(state, { type: "build", seat: 0, hex: "E6" });
    expect(next.pending).toBeNull();
    expect(next.players[0].bowls).toEqual(state.players[0].bowls);
  });

  it("each bonus card left after the first draft holds 1 coin", () => {
    const state = readyGame(["witches", "nomads"]);
    expect(state.bonusRow).toHaveLength(3);
    for (const card of state.bonusRow) expect(state.bonusCoins[card]).toBe(1);
    const coins = state.players[0].coins;
    expect(act(state, { type: "pass", seat: 0, card: state.bonusRow[0] }).players[0].coins).toBe(coins + 1);
  });

  it("the Swarmlings free upgrade respects the limit of 4 trading houses", () => {
    const state = game(["swarmlings", "witches"]);
    clearBoard(state);
    for (const hex of ["E1", "E2", "E3", "E4"]) put(state, hex, 0, "trading", "lakes");
    put(state, "E5", 0, "dwelling", "lakes");
    state.players[0].stronghold = true;
    expect(ok(state, { type: "special", seat: 0, action: "swarmlingsTrade", hex: "E5" })).toBe(false);
    state.hexes.E1.building = "dwelling";
    expect(ok(state, { type: "special", seat: 0, action: "swarmlingsTrade", hex: "E5" })).toBe(true);
  });

  /** Round 6 with seat 0 passed, seat 1 about to pass, and nothing but area left to score. */
  function lastPass(state: GameState) {
    state.round = 6;
    state.scoreTiles[5] = "NONE";
    state.players[0].passed = true;
    state.activeSeat = 1;
    for (const player of state.players) {
      player.cults = { fire: 0, water: 0, earth: 0, air: 0 };
      player.workers = 0; player.coins = 0; player.priests = 0; player.bowls = [12, 0, 0];
    }
    state.players[1].bonus = "BON3";
    return state;
  }

  it("the bonus card's shipping does not count in final area scoring", () => {
    const state = game();
    clearBoard(state);
    put(state, "B1", 0, "dwelling", "forest");
    put(state, "D1", 0, "dwelling", "forest");
    put(state, "A13", 1, "dwelling", "desert");
    put(state, "I1", 1, "dwelling", "desert");
    state.players[0].bonus = "BON4";
    const before = state.players.map((p) => p.vp);
    const over = act(lastPass(state), { type: "pass", seat: 1 });
    // Without the card's shipping both players have a largest area of 1 and share first and second place.
    expect(over.players.map((p, seat) => p.vp - before[seat])).toEqual([15, 15]);
  });

  it("manual final conversion opens a window before scoring", () => {
    const state = game();
    clearBoard(state);
    put(state, "A1", 0, "dwelling", "forest");
    put(state, "I12", 1, "dwelling", "desert");
    state.config = { ...state.config, finalConversion: "manual" };
    const before = state.players.map((p) => p.vp);
    lastPass(state);
    state.players[0].workers = 3;
    state.players[1].workers = 3;
    let next = act(state, { type: "pass", seat: 1 });
    expect(next.phase).toBe("conversion");
    expect(ok(next, { type: "build", seat: 0, hex: "A2" })).toBe(false);
    for (let i = 0; i < 3; i++) next = act(next, { type: "convert", seat: 0, from: "worker", to: "coin" });
    next = act(next, { type: "endTurn", seat: 0 });
    expect(next.phase).toBe("conversion");
    expect(ok(next, { type: "convert", seat: 0, from: "worker", to: "coin" })).toBe(false);
    next = act(next, { type: "endTurn", seat: 1 });
    expect(next.phase).toBe("over");
    // Seat 0 converted 3 workers into 3 coins for 1 point. Seat 1 converted nothing.
    expect(next.players.map((p, seat) => p.vp - before[seat])).toEqual([16, 15]);
  });

  it("the temple scoring tile pays for priests on cult orders, not priests in hand", () => {
    const state = game();
    clearBoard(state);
    state.scoreTiles[0] = "SCORE9";
    state.bonusCoins = {};
    state.players[0].priests = 3;
    state.players[0].priestsSent = 2;
    state.players[0].bonus = "BON8";
    state.players[1].bonus = "BON9";
    state.bonusRow = ["BON6", "BON7", "BON5"];
    const coins = state.players[0].coins;
    let next = act(state, { type: "pass", seat: 0, card: "BON6" });
    next = act(next, { type: "pass", seat: 1, card: "BON7" });
    expect(next.round).toBe(2);
    expect(next.players[0].coins).toBe(coins + 4);
  });
});

describe("bridges, bonus spades, and passing", () => {
  it("the builder's own bridge gives the opponent a leech offer and the builder the cheap trading house", () => {
    const state = game();
    clearBoard(state);
    put(state, "B1", 0, "dwelling", "forest");
    put(state, "D1", 1, "trading", "desert");
    state.players[0].bridges = [["B1", "D1"]];
    state.players[0].workers = 9;
    state.players[0].coins = 20;
    const next = act(state, { type: "upgrade", seat: 0, hex: "B1", to: "trading" });
    expect(next.players[0].coins).toBe(17);
    expect(next.pending).toMatchObject({ kind: "leech", queue: [{ seat: 1, power: 2 }] });
  });

  it("cult-bonus spades need ordinary reach", () => {
    const state = game();
    clearBoard(state);
    put(state, "A3", 0, "dwelling", "forest");
    state.pending = { kind: "cultBonus", seat: 0, spades: 1 };
    // A2 is Mountains next to A3. H8 is Mountains on the far side of the map.
    expect(ok(state, { type: "cultSpade", seat: 0, hex: "H8" })).toBe(false);
    expect(act(state, { type: "cultSpade", seat: 0, hex: "A2" }).hexes.A2.terrain).toBe("forest");
  });

  it("a bonus spade cannot use tunneling", () => {
    const state = game(["dwarves", "witches"]);
    clearBoard(state);
    put(state, "A2", 0, "dwelling", "mountains");
    state.pending = { kind: "cultBonus", seat: 0, spades: 1 };
    expect(ok(state, { type: "cultSpade", seat: 0, hex: "A4" })).toBe(false);
  });

  it("passing in rounds 1 to 5 must take a bonus card", () => {
    const state = game();
    expect(ok(state, { type: "pass", seat: 0 })).toBe(false);
    expect(ok(state, { type: "pass", seat: 0, card: state.players[0].bonus! })).toBe(false);
    expect(ok(state, { type: "pass", seat: 0, card: state.bonusRow[0] })).toBe(true);
    state.round = 6;
    expect(ok(state, { type: "pass", seat: 0 })).toBe(true);
  });
});
