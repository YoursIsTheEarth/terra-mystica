import { BONUS_CARDS, FACTIONS, FAVOR_TILES, INTRO_FACTIONS, INTRO_SCORE_TILES, INTRO_SETUP, SCORE_TILES, TOWN_TILES, type FactionId } from "./data.js";
import { BRIDGE_SLOTS, buildMap, CYCLE, cycleDistance, neighbors, slotKey, type Terrain } from "./map.js";
import { createRng, shuffle } from "./rng.js";
import type { Building, Command, Cult, GameConfig, GameEvent, GameState, PlayerState } from "./types.js";

const CULTS: Cult[] = ["fire", "water", "earth", "air"];
const POWER_COST: Record<string, number> = { bridge: 3, priest: 3, workers: 4, coins: 4, spade1: 4, spade2: 6 };
export const BUILD_POWER: Record<Building, number> = { dwelling: 1, trading: 2, temple: 2, stronghold: 3, sanctuary: 3 };
const MAP = buildMap();

const TRADE_COINS: Record<string, number[]> = {
  nomads: [0, 2, 4, 7, 11],
  alchemists: [0, 2, 4, 7, 11],
  dwarves: [0, 3, 5, 7, 10],
  swarmlings: [0, 2, 4, 6, 9],
};
const TRADE_POWER: Record<string, number[]> = {
  nomads: [0, 1, 2, 3, 4],
  alchemists: [0, 1, 2, 3, 4],
  swarmlings: [0, 2, 4, 6, 8],
};
const STRONGHOLD_INCOME: Record<string, { power?: number; coins?: number; workers?: number; priests?: number }> = {
  fakirs: { priests: 1 }, nomads: { power: 2 }, chaos: { workers: 2 }, giants: { power: 4 },
  swarmlings: { power: 4 }, mermaids: { power: 4 }, dwarves: { power: 2 }, engineers: { power: 2 },
  halflings: { power: 2 }, cultists: { power: 2 }, alchemists: { coins: 6 }, darklings: { power: 2 },
  auren: { power: 2 }, witches: { power: 2 },
};

export function defaultConfig(playerCount = 2, seed = 1): GameConfig {
  return {
    playerCount, seed, startingVp: "current-rulebook", setupMode: "variable",
    finalConversion: "auto", spadeReward: "used",
    modules: { templeScoring: false, shippingBonus: false, promoTowns: false },
  };
}

export function createGame(config: GameConfig): GameState {
  if (config.playerCount < 2 || config.playerCount > 5) throw new Error("player count");
  const rng = createRng(config.seed);
  const hexes: GameState["hexes"] = {};
  for (const hex of Object.values(MAP)) hexes[hex.id] = { terrain: hex.terrain, owner: null, building: null, town: null };
  const cards = [...BONUS_CARDS, ...(config.modules.shippingBonus ? ["BON10"] : [])];
  const bonusRow = shuffle(cards, rng).slice(0, config.playerCount + 3);
  const favorPool: Record<string, number> = {};
  for (const tile of FAVOR_TILES) favorPool[tile] = Number(tile.slice(3)) <= 4 ? 1 : 3;
  const townPool: Record<string, number> = {};
  for (const tile of TOWN_TILES) townPool[tile] = 2;
  if (config.modules.promoTowns) {
    townPool.TW6 = 1;
    townPool.TW7 = 2;
    townPool.TW8 = 1;
  }
  const state: GameState = {
    config, round: 0, phase: "setup", startSeat: 0, activeSeat: 0,
    players: Array.from({ length: config.playerCount }, (_, seat) => emptyPlayer(seat)),
    hexes, scoreTiles: placeScores(rng, config), bonusRow,
    bonusCoins: Object.fromEntries(bonusRow.map((card) => [card, 0])),
    favorPool, townPool,
    powerActions: { bridge: true, priest: true, workers: true, coins: true, spade1: true, spade2: true },
    cultOrders: { fire: [false, false, false, false], water: [false, false, false, false], earth: [false, false, false, false], air: [false, false, false, false] },
    pending: { kind: "faction", seat: 0 },
    dwellingsPlaced: Array(config.playerCount).fill(0),
    setupPass: 0, actionDone: false, digHex: null, dugHexes: [], digAny: false, chaosExtra: false,
    cult10: { fire: null, water: null, earth: null, air: null },
  };
  if (config.setupMode === "intro") {
    // The introductory game fixes the factions, starting dwellings, scoring tiles, and bonus cards.
    // Play starts with the first bonus-card choice, last seat first.
    const intro = INTRO_SETUP[config.playerCount];
    INTRO_FACTIONS[config.playerCount].forEach((faction, seat) => {
      assignFaction(state, seat, faction, true);
      for (const hex of intro.dwellings[faction] ?? []) {
        place(state, seat, hex, "dwelling");
        state.dwellingsPlaced[seat]++;
      }
    });
    state.scoreTiles = [...INTRO_SCORE_TILES];
    state.bonusRow = [...intro.bonus];
    state.bonusCoins = Object.fromEntries(intro.bonus.map((card) => [card, 0]));
    state.pending = { kind: "bonus", seat: config.playerCount - 1 };
  }
  return state;
}

function placeScores(rng: ReturnType<typeof createRng>, config: GameConfig): string[] {
  const pool: string[] = [...SCORE_TILES];
  if (config.modules.templeScoring) pool.push("SCORE9");
  let bag = shuffle(pool, rng);
  const placed: string[] = [];
  for (let round = 6; round >= 1; round--) {
    let tile = bag.pop()!;
    if ((round === 5 || round === 6) && tile === "SCORE1") {
      const rest = bag;
      const next = rest.pop();
      bag = shuffle([...rest, tile], rng);
      tile = next ?? bag.pop()!;
    }
    placed[round - 1] = tile;
  }
  return placed;
}

function emptyPlayer(seat: number): PlayerState {
  return {
    seat, faction: null, workers: 0, coins: 0, priests: 0, vp: 0, bowls: [0, 0, 0],
    cults: { fire: 0, water: 0, earth: 0, air: 0 }, shipping: 0, dig: 0, passed: false,
    bonus: null, favors: [], towns: [], keys: 0, bridges: [], stronghold: false, sanctuary: false,
    used: {}, priestsSent: 0, riverTowns: [], freeSpades: 0,
  };
}

function assignFaction(state: GameState, seat: number, faction: FactionId, intro: boolean) {
  const def = FACTIONS[faction];
  const player = state.players[seat];
  player.faction = faction;
  player.workers = def.workers;
  player.coins = def.coins;
  player.priests = def.priests;
  player.bowls = [...def.bowls];
  player.shipping = def.shipping;
  player.vp = intro || state.config.startingVp === "original-2012" ? 20 : def.startVp;
  for (const cult of CULTS) player.cults[cult] = def.cults[cult] ?? 0;
}

export function validate(state: GameState, cmd: Command): { ok: true } | { ok: false; reason: string } {
  try {
    check(state, cmd);
    return { ok: true };
  } catch (error) {
    return { ok: false, reason: error instanceof Error ? error.message : "illegal" };
  }
}

export function apply(state: GameState, cmd: Command): { state: GameState; events: GameEvent[] } {
  const verdict = validate(state, cmd);
  if (!verdict.ok) throw new Error(verdict.reason);
  const next = structuredClone(state);
  const events: GameEvent[] = [];
  run(next, cmd, events);
  return { state: next, events };
}

export function replay(setup: GameConfig, events: GameEvent[]): GameState {
  let state = createGame(setup);
  for (const event of events) {
    if (event.type !== "command") continue;
    state = apply(state, event.detail.cmd as Command).state;
  }
  return state;
}

function actor(state: GameState, seat: number) {
  if (state.phase !== "actions" || state.activeSeat !== seat) throw new Error("not your action");
  if (state.players[seat].passed) throw new Error("already passed");
}

function check(state: GameState, cmd: Command) {
  if (cmd.type === "alchemist") {
    // The Alchemists may trade whenever they choose: off turn, and while a leech or tile choice is waiting. Not once the game is over.
    const player = state.players[cmd.seat];
    if (state.phase === "over") throw new Error("game over");
    if (player?.faction !== "alchemists") throw new Error("not alchemists");
    if (cmd.direction !== "vpToCoin" && cmd.direction !== "coinToVp") throw new Error("unknown trade");
    if (cmd.direction === "vpToCoin" && player.vp < 1) throw new Error("no vp");
    if (cmd.direction === "coinToVp" && player.coins < 2) throw new Error("no coins");
    return;
  }
  if (cmd.type === "chooseFaction") {
    if (state.pending?.kind !== "faction" || state.pending.seat !== cmd.seat) throw new Error("not faction turn");
    if (state.players.some((p) => p.faction === cmd.faction)) throw new Error("faction taken");
    if (state.players.some((p) => p.faction && FACTIONS[p.faction].home === FACTIONS[cmd.faction].home)) throw new Error("home taken");
    return;
  }
  if (cmd.type === "placeDwelling") {
    if (state.pending?.kind !== "dwelling" || state.pending.seat !== cmd.seat) throw new Error("not dwelling turn");
    const player = state.players[cmd.seat];
    const hex = state.hexes[cmd.hex];
    if (!player.faction || !hex || hex.terrain === "river" || hex.terrain !== FACTIONS[player.faction].home || hex.building) throw new Error("bad dwelling hex");
    return;
  }
  if (cmd.type === "chooseBonus") {
    if (state.pending?.kind !== "bonus" || state.pending.seat !== cmd.seat) throw new Error("not bonus turn");
    if (!state.bonusRow.includes(cmd.card)) throw new Error("bonus unavailable");
    return;
  }
  if (cmd.type === "leech") {
    if (state.pending?.kind !== "leech" || state.pending.queue[0]?.seat !== cmd.seat) throw new Error("not leech turn");
    return;
  }
  if (cmd.type === "chooseFavor") {
    if (state.pending?.kind !== "favor" || state.pending.seat !== cmd.seat) throw new Error("not favor turn");
    if ((state.favorPool[cmd.tile] ?? 0) < 1) throw new Error("favor gone");
    if (state.players[cmd.seat].favors.includes(cmd.tile)) throw new Error("favor already held");
    return;
  }
  if (cmd.type === "chooseTown") {
    if (state.pending?.kind !== "town" || state.pending.seat !== cmd.seat) throw new Error("not town turn");
    if ((state.townPool[cmd.tile] ?? 0) < 1) throw new Error("town tile gone");
    return;
  }
  if (cmd.type === "cultist") {
    if (state.pending?.kind !== "cultist" || state.pending.seat !== cmd.seat) throw new Error("not cultist turn");
    return;
  }
  if (cmd.type === "cultSpade") {
    if (state.pending?.kind !== "cultBonus" || state.pending.seat !== cmd.seat) throw new Error("not cult bonus");
    if (!cmd.hex) return;
    const hex = state.hexes[cmd.hex];
    const player = state.players[cmd.seat];
    if (!hex || hex.building || hex.terrain === "river") throw new Error("cannot transform");
    // Bonus spades need ordinary reach. Tunneling and carpet flight are not allowed.
    if (!reachable(state, player, cmd.hex)) throw new Error("unreachable");
    const cost = transformCost(player, hex.terrain, FACTIONS[player.faction!].home);
    if (cost < 1 || (player.faction === "giants" && cost > state.pending.spades)) throw new Error("no transform");
    return;
  }
  if (state.pending) throw new Error("resolve pending first");
  if (cmd.type === "convert" || cmd.type === "sacrifice" || cmd.type === "endTurn") {
    // In the manual final-conversion window every player who is not finished may convert, in any order.
    const converting = state.phase === "conversion" && state.players[cmd.seat] && !state.players[cmd.seat].passed;
    if (!converting && (state.phase !== "actions" || state.activeSeat !== cmd.seat)) throw new Error("not your turn");
    if (cmd.type === "endTurn" && !converting && !state.actionDone) throw new Error("action required");
    if (cmd.type === "sacrifice") {
      const player = state.players[cmd.seat];
      if (!Number.isInteger(cmd.amount) || cmd.amount < 1 || player.bowls[1] < cmd.amount * 2) throw new Error("cannot sacrifice");
    }
    if (cmd.type === "convert") checkConvert(state.players[cmd.seat], cmd);
    return;
  }
  actor(state, cmd.seat);
  const player = state.players[cmd.seat];
  // Founding a Mermaid river town is not an action, so it is legal before or after the turn's action.
  const freeTiming = cmd.type === "special" && cmd.action === "mermaidTown";
  // Transform and build are one action: spades still in hand may be used, and a dwelling may go on the first hex dug.
  const digging = (cmd.type === "transform" && player.freeSpades > 0) || (cmd.type === "build" && canBuildDug(state, cmd.hex));
  if (state.actionDone && !freeTiming && !digging) throw new Error("end the turn first");
  if (cmd.type === "pass") {
    if (state.round < 6 && (!cmd.card || !state.bonusRow.includes(cmd.card) || cmd.card === player.bonus)) throw new Error("bad bonus");
    return;
  }
  if (cmd.type === "build") {
    assertBuild(state, player, cmd.hex, false, cmd.tunnel, cmd.flight, state.actionDone && canBuildDug(state, cmd.hex));
    return;
  }
  if (cmd.type === "transform") {
    const hex = state.hexes[cmd.hex];
    if (!hex || hex.building || hex.terrain === "river") throw new Error("cannot transform");
    if (!canReach(state, player, cmd.hex, cmd.tunnel, cmd.flight)) throw new Error("unreachable");
    if (cmd.tunnel || cmd.flight) assertSkip(state, player, cmd.hex, Boolean(cmd.tunnel), Boolean(cmd.flight));
    const cost = transformCost(player, hex.terrain, cmd.to);
    if (cost < 1) throw new Error("no transform");
    // Spades left over after the first hex may change another hex, but no further spades may be bought for it.
    if (state.actionDone && state.digHex !== null && (state.dugHexes.includes(cmd.hex) || cost > player.freeSpades)) throw new Error("leftover spades only");
    if (player.faction === "giants" && cmd.to !== "wasteland") throw new Error("giants only wasteland");
    paySpades(player, Math.max(cost, player.faction === "giants" ? 2 : cost), true, cmd.tunnel ? tunnelWorkers(player) : 0);
    return;
  }
  if (cmd.type === "upgrade") {
    const hex = state.hexes[cmd.hex];
    if (!hex || hex.owner !== cmd.seat || !hex.building) throw new Error("no structure");
    if (!nextBuildings(hex.building).includes(cmd.to)) throw new Error("bad upgrade");
    if (cmd.to === "stronghold" && player.stronghold) throw new Error("stronghold built");
    if (cmd.to === "sanctuary" && player.sanctuary) throw new Error("sanctuary built");
    const [workers, coins] = upgradeCost(state, player, cmd.hex, cmd.to);
    if (player.workers < workers || player.coins < coins) throw new Error("cannot afford");
    if (cmd.to === "trading" && countBuildings(state, cmd.seat, "trading") >= 4) throw new Error("no trading houses");
    if (cmd.to === "temple" && countBuildings(state, cmd.seat, "temple") >= 3) throw new Error("no temples");
    if (cmd.priests !== undefined) {
      // The Darklings ordain up to 3 workers as priests at the moment the stronghold is built, and never again.
      if (player.faction !== "darklings" || cmd.to !== "stronghold") throw new Error("no ordination");
      if (!Number.isInteger(cmd.priests) || cmd.priests < 0 || cmd.priests > 3) throw new Error("ordain 0 to 3 workers");
      if (player.workers - workers < cmd.priests || priestSupply(player) < cmd.priests) throw new Error("cannot ordain");
    }
    return;
  }
  if (cmd.type === "advanceShipping") {
    const def = FACTIONS[player.faction!];
    if (def.shippingMax === 0 || player.shipping >= def.shippingMax || player.priests < 1 || player.coins < 4) throw new Error("cannot ship");
    return;
  }
  if (cmd.type === "improveDig") {
    if (player.faction === "darklings" || player.dig >= (player.faction === "fakirs" ? 1 : 2)) throw new Error("cannot dig");
    const coins = player.faction === "halflings" ? 1 : 5;
    if (player.workers < 2 || player.coins < coins || player.priests < 1) throw new Error("cannot afford");
    return;
  }
  if (cmd.type === "sendPriest") {
    if (![1, 2, 3].includes(cmd.steps) || !Object.hasOwn(state.cultOrders, cmd.cult)) throw new Error("unknown cult space");
    if (player.priests < 1 && cmd.steps > 1) throw new Error("no priest");
    if (cmd.steps === 1 && player.priests < 1) throw new Error("no priest");
    if (cmd.steps > 1) {
      const slot = cmd.steps === 3 ? 0 : state.cultOrders[cmd.cult].findIndex((taken, i) => i > 0 && !taken);
      if (slot < 0 || state.cultOrders[cmd.cult][cmd.steps === 3 ? 0 : slot]) throw new Error("order full");
    }
    return;
  }
  if (cmd.type === "powerAction") {
    if (!state.powerActions[cmd.action]) throw new Error("power action used");
    if (player.bowls[2] < (POWER_COST[cmd.action] ?? 99)) throw new Error("not enough power");
    // The priest action stays legal with no priest in supply. It then costs its power and grants nothing.
    if (cmd.action === "bridge" && (!cmd.bridge || !legalBridge(state, player, cmd.bridge))) throw new Error("bad bridge");
    return;
  }
  if (cmd.type === "special") {
    checkSpecial(state, player, cmd);
    return;
  }
  throw new Error("unknown command");
}

function checkConvert(player: PlayerState, cmd: Extract<Command, { type: "convert" }>) {
  if (cmd.from === "power" && player.bowls[2] < (cmd.to === "priest" ? 5 : cmd.to === "worker" ? 3 : 1)) throw new Error("no power");
  if (cmd.from === "priest" && (player.priests < 1 || cmd.to === "priest")) throw new Error("no priest");
  if (cmd.from === "worker" && (player.workers < 1 || cmd.to !== "coin")) throw new Error("no worker");
  if (cmd.to === "priest" && priestSupply(player) < 1) throw new Error("priest supply");
}

function checkSpecial(state: GameState, player: PlayerState, cmd: Extract<Command, { type: "special" }>) {
  const once = (key: string) => { if (player.used[key]) throw new Error("already used"); };
  if (cmd.action === "sandstorm") {
    if (player.faction !== "nomads" || !player.stronghold) throw new Error("no sandstorm");
    once("sandstorm");
    if (!cmd.hex || !directlyAdjacentToOwn(state, player, cmd.hex) || state.hexes[cmd.hex].terrain === "river" || state.hexes[cmd.hex].building) throw new Error("bad sandstorm");
    return;
  }
  if (cmd.action === "ride") {
    if (player.faction !== "witches" || !player.stronghold) throw new Error("no ride");
    once("ride");
    const hex = cmd.hex ? state.hexes[cmd.hex] : undefined;
    if (!hex || hex.building || hex.terrain !== "forest") throw new Error("ride needs forest");
    assertBuild(state, player, cmd.hex!, true);
    return;
  }
  if (cmd.action === "engineerBridge") {
    if (player.faction !== "engineers" || player.workers < 2 || !cmd.bridge || !legalBridge(state, player, cmd.bridge)) throw new Error("bad bridge");
    return;
  }
  if (cmd.action === "chaosDouble") {
    if (player.faction !== "chaos" || !player.stronghold) throw new Error("no double turn");
    once("chaos");
    return;
  }
  if (cmd.action === "giantsDig") {
    if (player.faction !== "giants" || !player.stronghold) throw new Error("no giants dig");
    once("giants");
    return;
  }
  if (cmd.action === "swarmlingsTrade") {
    if (player.faction !== "swarmlings" || !player.stronghold || !cmd.hex) throw new Error("no free trade");
    once("swarm");
    if (countBuildings(state, player.seat, "trading") >= 4) throw new Error("no trading houses");
    const hex = state.hexes[cmd.hex];
    if (!hex || hex.owner !== player.seat || hex.building !== "dwelling") throw new Error("not a dwelling");
    return;
  }
  if (cmd.action === "aurenCult") {
    if (player.faction !== "auren" || !player.stronghold || !cmd.cult) throw new Error("no auren cult");
    once("auren");
    return;
  }
  if (cmd.action === "bonusSpade") {
    if (player.bonus !== "BON1") throw new Error("no spade card");
    once("bon1");
    if (!cmd.hex || !Object.keys(state.hexes).some((id) => validate(state, { type: "transform", seat: player.seat, hex: id, to: FACTIONS[player.faction!].home }).ok)) throw new Error("no transform");
    return;
  }
  if (cmd.action === "bonusCult" || cmd.action === "favorCult") {
    if (cmd.action === "bonusCult" && player.bonus !== "BON2") throw new Error("no cult card");
    if (cmd.action === "favorCult" && !player.favors.includes("FAV6")) throw new Error("no favor cult");
    once(cmd.action);
    if (!cmd.cult) throw new Error("cult required");
    return;
  }
  if (cmd.action === "mermaidTown") {
    if (player.faction !== "mermaids" || !cmd.river || !cmd.tile) throw new Error("no river town");
    if ((state.townPool[cmd.tile] ?? 0) < 1) throw new Error("town tile gone");
    if (!mermaidTownGroup(state, player, cmd.river)) throw new Error("no town across that river");
    return;
  }
  throw new Error("unknown special");
}

function run(state: GameState, cmd: Command, events: GameEvent[]) {
  events.push({ type: "command", detail: { cmd } });
  if (cmd.type === "alchemist") {
    const player = state.players[cmd.seat];
    if (cmd.direction === "vpToCoin") { player.vp--; player.coins++; }
    else { player.coins -= 2; player.vp++; }
    return;
  }
  if (cmd.type === "chooseFaction") {
    assignFaction(state, cmd.seat, cmd.faction, false);
    const next = cmd.seat + 1;
    state.pending = next < state.players.length ? { kind: "faction", seat: next } : { kind: "dwelling", seat: dwellingOrder(state)[0], remaining: 1 };
    return;
  }
  if (cmd.type === "placeDwelling") {
    place(state, cmd.seat, cmd.hex, "dwelling");
    state.dwellingsPlaced[cmd.seat]++;
    advanceDwellingSetup(state);
    return;
  }
  if (cmd.type === "chooseBonus") {
    takeBonus(state, cmd.seat, cmd.card);
    const next = cmd.seat - 1;
    if (next >= 0) state.pending = { kind: "bonus", seat: next };
    else {
      // Each card left after the first draft receives 1 coin.
      for (const card of state.bonusRow) state.bonusCoins[card] = (state.bonusCoins[card] ?? 0) + 1;
      beginRound(state, 1);
    }
    return;
  }
  if (cmd.type === "leech") {
    const pending = state.pending;
    if (pending?.kind !== "leech") return;
    const offer = pending.queue.shift()!;
    if (cmd.accept) {
      acceptLeech(state.players[cmd.seat], offer.power);
      pending.accepted = true;
    }
    if (pending.queue.length) return;
    const builder = state.players[pending.builder];
    const favors = pending.favors;
    const accepted = pending.accepted;
    state.pending = null;
    if (builder.faction === "cultists") {
      if (accepted) {
        // The favor tiles and town check wait until the Cultists have chosen their cult step.
        state.pending = { kind: "cultist", seat: builder.seat, favors };
        return;
      }
      // Every opponent who could take power refused.
      gainPower(builder, 1);
    }
    finishStructure(state, builder.seat, favors);
    return;
  }
  if (cmd.type === "cultist") {
    const favors = state.pending?.kind === "cultist" ? state.pending.favors ?? 0 : 0;
    if (cmd.cult) advanceCult(state, state.players[cmd.seat], cmd.cult, 1);
    state.pending = null;
    finishStructure(state, cmd.seat, favors);
    return;
  }
  if (cmd.type === "chooseFavor") {
    const player = state.players[cmd.seat];
    player.favors.push(cmd.tile);
    state.favorPool[cmd.tile]--;
    applyFavor(state, player, cmd.tile);
    const left = state.pending?.kind === "favor" ? state.pending.left - 1 : 0;
    state.pending = left > 0 ? { kind: "favor", seat: cmd.seat, left } : null;
    if (!state.pending) maybeTown(state, cmd.seat);
    if (!state.pending) markActionDone(state);
    return;
  }
  if (cmd.type === "chooseTown") {
    awardTown(state, cmd.seat, cmd.tile);
    state.pending = null;
    maybeTown(state, cmd.seat);
    if (!state.pending) markActionDone(state);
    return;
  }
  if (cmd.type === "cultSpade") {
    const pending = state.pending;
    if (pending?.kind !== "cultBonus") return;
    const player = state.players[cmd.seat];
    if (!cmd.hex) {
      finishCultBonus(state);
      return;
    }
    const hex = state.hexes[cmd.hex];
    const home = FACTIONS[player.faction!].home;
    // A bonus spade moves the hex one step toward home, so it may stop short of home terrain.
    const steps = Math.min(pending.spades, transformCost(player, hex.terrain, home));
    hex.terrain = player.faction === "giants" ? home : stepToward(hex.terrain, home, steps);
    pending.spades -= steps;
    rewardUsed(state, player, steps);
    if (pending.spades <= 0) finishCultBonus(state);
    return;
  }
  const player = state.players[cmd.seat];
  if (cmd.type === "convert") { convert(player, cmd.from, cmd.to); return; }
  if (cmd.type === "sacrifice") {
    player.bowls[1] -= cmd.amount * 2;
    player.bowls[2] += cmd.amount;
    return;
  }
  if (cmd.type === "endTurn") {
    if (state.phase === "conversion") {
      player.passed = true;
      if (state.players.every((p) => p.passed)) {
        finalScore(state);
        state.phase = "over";
      }
      return;
    }
    // Spades not used by the end of the action are lost.
    player.freeSpades = 0;
    clearDig(state);
    state.actionDone = false;
    if (state.chaosExtra) { state.chaosExtra = false; return; }
    advanceActive(state);
    return;
  }
  if (cmd.type === "pass") {
    scorePass(state, player);
    if (state.round < 6 && cmd.card) {
      const returned = player.bonus;
      takeBonus(state, cmd.seat, cmd.card);
      if (returned) {
        state.bonusRow.push(returned);
        state.bonusCoins[returned] = state.bonusCoins[returned] ?? 0;
      }
    }
    player.passed = true;
    state.actionDone = false;
    // A Chaos Magicians double turn ends with the pass. The extra action must not carry over to the next seat.
    state.chaosExtra = false;
    if (state.players.every((p) => p.passed)) endRound(state);
    else advanceActive(state);
    return;
  }
  if (cmd.type === "build") {
    // A dwelling on the hex dug this action was already reached, and paid for if it was tunneled to.
    if (!(state.actionDone && canBuildDug(state, cmd.hex))) paySkip(player, cmd.tunnel, cmd.flight);
    payBuild(state, player, cmd.hex, false);
    // All transforms finish before the dwelling is placed, so any spades left are lost.
    player.freeSpades = 0;
    clearDig(state);
    afterStructure(state, cmd.seat, cmd.hex, 0, "dwelling");
    return;
  }
  if (cmd.type === "transform") {
    paySkip(player, cmd.tunnel, cmd.flight);
    const hex = state.hexes[cmd.hex];
    const cost = player.faction === "giants" ? 2 : transformCost(player, hex.terrain, cmd.to);
    const beforeFree = player.freeSpades;
    const used = paySpades(player, cost, false);
    hex.terrain = cmd.to;
    if (state.config.spadeReward === "gained") rewardSpades(state, player, Math.max(0, cost - beforeFree));
    rewardUsed(state, player, used);
    if (state.digHex === null) state.digHex = cmd.hex;
    state.dugHexes.push(cmd.hex);
    markActionDone(state);
    return;
  }
  if (cmd.type === "upgrade") {
    const [workers, coins] = upgradeCost(state, player, cmd.hex, cmd.to);
    player.workers -= workers;
    player.coins -= coins;
    state.hexes[cmd.hex].building = cmd.to;
    if (cmd.to === "stronghold") {
      player.stronghold = true;
      if (player.faction === "alchemists") gainPower(player, 12);
      // Mermaids advance shipping at once and score that step.
      if (player.faction === "mermaids" && player.shipping < FACTIONS.mermaids.shippingMax) { player.shipping++; player.vp += player.shipping; }
      // Halflings receive 3 spades to use before this turn ends.
      if (player.faction === "halflings") { grantSpades(state, player, 3); state.digAny = true; }
      if (player.faction === "darklings") player.workers -= gainPriests(player, cmd.priests ?? 0);
    }
    if (cmd.to === "sanctuary") player.sanctuary = true;
    // The Auren stronghold favor tile is queued with the temple and sanctuary tiles so that leech decisions cannot drop it.
    const favors = cmd.to === "temple" || cmd.to === "sanctuary" ? (player.faction === "chaos" ? 2 : 1)
      : cmd.to === "stronghold" && player.faction === "auren" ? 1 : 0;
    afterStructure(state, cmd.seat, cmd.hex, favors, cmd.to);
    return;
  }
  if (cmd.type === "advanceShipping") {
    player.priests--;
    player.coins -= 4;
    player.shipping++;
    player.vp += player.faction === "mermaids" ? player.shipping : player.shipping + 1;
    markActionDone(state);
    return;
  }
  if (cmd.type === "improveDig") {
    player.workers -= 2;
    player.coins -= player.faction === "halflings" ? 1 : 5;
    player.priests--;
    player.dig++;
    player.vp += 6;
    markActionDone(state);
    return;
  }
  if (cmd.type === "sendPriest") {
    player.priests--;
    if (cmd.steps === 1) advanceCult(state, player, cmd.cult, 1);
    else {
      player.priestsSent++;
      const index = cmd.steps === 3 ? 0 : state.cultOrders[cmd.cult].findIndex((taken, i) => i > 0 && !taken);
      state.cultOrders[cmd.cult][index] = true;
      advanceCult(state, player, cmd.cult, cmd.steps);
    }
    markActionDone(state);
    return;
  }
  if (cmd.type === "powerAction") {
    spendPower(player, POWER_COST[cmd.action]);
    state.powerActions[cmd.action] = false;
    if (cmd.action === "priest") gainPriests(player, 1);
    if (cmd.action === "workers") player.workers += 2;
    if (cmd.action === "coins") player.coins += 7;
    if (cmd.action === "bridge" && cmd.bridge) { player.bridges.push(cmd.bridge); maybeTown(state, player.seat); }
    if (cmd.action === "spade1" || cmd.action === "spade2") grantSpades(state, player, cmd.action === "spade1" ? 1 : 2);
    markActionDone(state);
    return;
  }
  if (cmd.type === "special") applySpecial(state, player, cmd);
}

function applySpecial(state: GameState, player: PlayerState, cmd: Extract<Command, { type: "special" }>) {
  if (cmd.action === "sandstorm") {
    state.hexes[cmd.hex!].terrain = "desert";
    player.used.sandstorm = true;
  } else if (cmd.action === "ride") {
    payBuild(state, player, cmd.hex!, true);
    player.used.ride = true;
    afterStructure(state, player.seat, cmd.hex!, 0, "dwelling");
    return;
  } else if (cmd.action === "engineerBridge") {
    player.workers -= 2;
    player.bridges.push(cmd.bridge!);
    maybeTown(state, player.seat);
  } else if (cmd.action === "chaosDouble") {
    player.used.chaos = true;
    state.chaosExtra = true;
    state.actionDone = false;
    return;
  } else if (cmd.action === "giantsDig") {
    grantSpades(state, player, 2);
    player.used.giants = true;
  } else if (cmd.action === "swarmlingsTrade") {
    state.hexes[cmd.hex!].building = "trading";
    player.used.swarm = true;
    afterStructure(state, player.seat, cmd.hex!, 0, "trading");
    return;
  } else if (cmd.action === "aurenCult") {
    advanceCult(state, player, cmd.cult!, 2);
    player.used.auren = true;
  } else if (cmd.action === "bonusSpade") {
    grantSpades(state, player, 1);
    player.used.bon1 = true;
  } else if (cmd.action === "bonusCult" || cmd.action === "favorCult") {
    advanceCult(state, player, cmd.cult!, 1);
    player.used[cmd.action] = true;
  } else if (cmd.action === "mermaidTown") {
    const group = mermaidTownGroup(state, player, cmd.river)!;
    player.riverTowns.push(cmd.river!);
    awardTown(state, player.seat, cmd.tile!, group);
    // Not an action: leave actionDone as it was.
    return;
  }
  markActionDone(state);
}

function markActionDone(state: GameState) {
  state.actionDone = true;
}

function assertBuild(state: GameState, player: PlayerState, hexId: string, free: boolean, tunnel?: boolean, flight?: boolean, dug = false) {
  const hex = state.hexes[hexId];
  const def = FACTIONS[player.faction!];
  if (!hex || hex.building || hex.terrain !== def.home) throw new Error("cannot build");
  if (!free) {
    // A hex dug earlier in this action was reached then, by tunnel or flight if needed.
    if (!dug && !canReach(state, player, hexId, tunnel, flight)) throw new Error("unreachable");
    if (!dug && (tunnel || flight)) assertSkip(state, player, hexId, Boolean(tunnel), Boolean(flight));
    const reserved = !dug && tunnel ? tunnelWorkers(player) : 0;
    if (player.workers - reserved < def.dwellingCost[0] || player.coins < def.dwellingCost[1]) throw new Error("cannot afford");
  }
  if (countBuildings(state, player.seat, "dwelling") >= 8) throw new Error("no dwellings");
}

function payBuild(state: GameState, player: PlayerState, hex: string, free: boolean) {
  const def = FACTIONS[player.faction!];
  if (!free) {
    player.workers -= def.dwellingCost[0];
    player.coins -= def.dwellingCost[1];
  }
  place(state, player.seat, hex, "dwelling");
  if (player.favors.includes("FAV11")) player.vp += 2;
  scoreBuild(state, player, "dwelling");
}

function scoreBuild(state: GameState, player: PlayerState, building: Building) {
  const tile = state.scoreTiles[state.round - 1];
  if ((tile === "SCORE3" || tile === "SCORE5") && building === "dwelling") player.vp += 2;
  if ((tile === "SCORE6" || tile === "SCORE8") && building === "trading") player.vp += 3;
  if ((tile === "SCORE4" || tile === "SCORE7") && (building === "stronghold" || building === "sanctuary")) player.vp += 5;
  if (tile === "SCORE9" && building === "temple") player.vp += 4;
  if (building === "trading" && player.favors.includes("FAV10")) player.vp += 3;
}

function afterStructure(state: GameState, seat: number, hex: string, favors: number, building: Building) {
  if (building !== "dwelling") scoreBuild(state, state.players[seat], building);
  const offers = leechOffers(state, seat, hex);
  if (offers.length) {
    state.pending = { kind: "leech", queue: offers, builder: seat, accepted: false, favors };
    return;
  }
  // No opponent could take power, so Cultists gain nothing.
  finishStructure(state, seat, favors);
}

/** Runs once leech decisions and the Cultists' cult step are settled: favor tiles first, then the town check. */
function finishStructure(state: GameState, seat: number, favors: number) {
  if (favors) {
    state.pending = { kind: "favor", seat, left: favors };
    return;
  }
  maybeTown(state, seat);
  if (!state.pending) markActionDone(state);
}

function dwellingOrder(state: GameState): number[] {
  const seats = state.players.map((p) => p.seat);
  const first = seats.filter((seat) => state.players[seat].faction !== "chaos");
  const second = [...first].reverse();
  const nomad = seats.find((seat) => state.players[seat].faction === "nomads");
  const chaos = seats.find((seat) => state.players[seat].faction === "chaos");
  return [...first, ...second, ...(nomad === undefined ? [] : [nomad]), ...(chaos === undefined ? [] : [chaos])];
}

function advanceDwellingSetup(state: GameState) {
  const order = dwellingOrder(state);
  const nextIndex = state.dwellingsPlaced.reduce((a, b) => a + b, 0);
  if (nextIndex >= order.length) {
    state.pending = { kind: "bonus", seat: state.players.length - 1 };
    return;
  }
  state.pending = { kind: "dwelling", seat: order[nextIndex], remaining: 1 };
}

function takeBonus(state: GameState, seat: number, card: string) {
  state.players[seat].bonus = card;
  state.players[seat].coins += state.bonusCoins[card] ?? 0;
  state.bonusCoins[card] = 0;
  state.bonusRow = state.bonusRow.filter((item) => item !== card);
}

function place(state: GameState, seat: number, hex: string, building: Building) {
  state.hexes[hex].owner = seat;
  state.hexes[hex].building = building;
}

function reachable(state: GameState, player: PlayerState, hex: string) {
  return canReach(state, player, hex, false, false);
}

function canReach(state: GameState, player: PlayerState, hex: string, tunnel?: boolean, flight?: boolean) {
  const owned = Object.entries(state.hexes).filter(([, value]) => value.owner === player.seat).map(([id]) => id);
  if (!owned.length) return true;
  if (owned.some((from) => connected(state, player, from, hex))) return true;
  const range = flight ? (player.stronghold ? 2 : 1) : tunnel ? 1 : 0;
  if (!range) return false;
  return owned.some((from) => hexDistance(from, hex) === range + 1 || (range === 2 && hexDistance(from, hex) === 2));
}

function hexDistance(a: string, b: string): number {
  const seen = new Set([a]);
  let frontier = [a];
  let dist = 0;
  while (frontier.length) {
    dist++;
    const next: string[] = [];
    for (const id of frontier) {
      for (const n of neighbors(MAP, id)) {
        if (seen.has(n)) continue;
        if (n === b) return dist;
        seen.add(n);
        next.push(n);
      }
    }
    frontier = next;
  }
  return 99;
}

function assertSkip(state: GameState, player: PlayerState, hex: string, tunnel: boolean, flight: boolean) {
  if (reachable(state, player, hex)) throw new Error("skip not needed");
  if (tunnel && player.faction !== "dwarves") throw new Error("no tunnel");
  if (flight && player.faction !== "fakirs") throw new Error("no flight");
  if (tunnel && flight) throw new Error("one skip only");
  if (tunnel && player.workers < tunnelWorkers(player)) throw new Error("no workers");
  if (flight && player.priests < 1) throw new Error("no flight cost");
}

function tunnelWorkers(player: PlayerState) {
  return player.stronghold ? 1 : 2;
}

/** Tunneling costs workers and carpet flight costs a priest. Each awards 4 victory points. */
function paySkip(player: PlayerState, tunnel?: boolean, flight?: boolean) {
  if (tunnel) { player.workers -= tunnelWorkers(player); player.vp += 4; }
  if (flight) { player.priests--; player.vp += 4; }
}

/** Priests the player can still gain: 7 minus those in hand and those left on cult order spaces. */
function priestSupply(player: PlayerState) {
  return Math.max(0, 7 - player.priests - player.priestsSent);
}

function gainPriests(player: PlayerState, count: number): number {
  const gained = Math.min(count, priestSupply(player));
  player.priests += gained;
  return gained;
}

function connected(state: GameState, player: PlayerState, from: string, to: string, withBonus = true): boolean {
  if (from === to) return true;
  if (directNeighbors(state, player, from).includes(to)) return true;
  // The bonus card's extra shipping lasts for the action phase only and is ignored in final scoring.
  const ship = player.shipping + (withBonus && player.bonus === "BON4" ? 1 : 0);
  if (ship <= 0) return false;
  // Shipping follows one unbroken chain of river hexes, at most `ship` long. It never continues across land.
  const isRiver = (id: string) => MAP[id].terrain === "river";
  let frontier = neighbors(MAP, from).filter(isRiver);
  const seen = new Set<string>(frontier);
  for (let length = 1; length <= ship && frontier.length; length++) {
    const next: string[] = [];
    for (const river of frontier) {
      const around = neighbors(MAP, river);
      if (around.includes(to)) return true;
      for (const id of around) {
        if (isRiver(id) && !seen.has(id)) { seen.add(id); next.push(id); }
      }
    }
    frontier = next;
  }
  return false;
}

/** Hexes joined to this one by a bridge. A bridge makes its two ends directly adjacent for every player. */
function bridgeEnds(state: GameState, hex: string): string[] {
  const ends: string[] = [];
  for (const owner of state.players) {
    for (const [a, b] of owner.bridges) {
      if (a === hex) ends.push(b);
      if (b === hex) ends.push(a);
    }
  }
  return ends;
}

function directNeighbors(state: GameState, player: PlayerState, hex: string): string[] {
  const found = neighbors(MAP, hex).filter((id) => state.hexes[id].terrain !== "river");
  found.push(...bridgeEnds(state, hex));
  for (const river of player.riverTowns) {
    if (neighbors(MAP, river).includes(hex)) {
      for (const other of neighbors(MAP, river)) if (other !== hex && state.hexes[other]?.owner === player.seat) found.push(other);
    }
  }
  return found;
}

function directlyAdjacentToOwn(state: GameState, player: PlayerState, hex: string) {
  return Object.entries(state.hexes).some(([id, cell]) => cell.owner === player.seat && neighbors(MAP, id).includes(hex));
}

function transformCost(player: PlayerState, from: Terrain, to: Terrain): number {
  if (player.faction === "giants") return to === "wasteland" && from !== "wasteland" ? 2 : 0;
  return cycleDistance(from, to);
}

function stepToward(from: Terrain, to: Terrain, steps: number): Terrain {
  const a = CYCLE.indexOf(from);
  const b = CYCLE.indexOf(to);
  const direction = (b - a + 7) % 7 <= 3 ? 1 : -1;
  return CYCLE[(((a + direction * steps) % 7) + 7) % 7];
}

function paySpades(player: PlayerState, cost: number, dry: boolean, reservedWorkers = 0): number {
  let left = cost;
  const free = Math.min(player.freeSpades, left);
  left -= free;
  if (!dry) player.freeSpades -= free;
  if (left <= 0) return cost;
  if (player.faction === "darklings") {
    if (player.priests < left) throw new Error("not enough priests");
    if (!dry) { player.priests -= left; player.vp += left * 2; }
    return cost;
  }
  const rate = Math.max(1, 3 - player.dig);
  if (player.workers - reservedWorkers < left * rate) throw new Error("not enough workers");
  if (!dry) player.workers -= left * rate;
  return cost;
}

/** With `spadeReward` set to `used`, spades pay when they change a hex. */
function rewardUsed(state: GameState, player: PlayerState, used: number) {
  if (state.config.spadeReward === "used") rewardSpades(state, player, used);
}

/** Everything a spade pays: the Halflings' point, the Alchemists' stronghold power, and the spade scoring tile. */
function rewardSpades(state: GameState, player: PlayerState, count: number) {
  if (player.faction === "halflings") player.vp += count;
  if (player.faction === "alchemists" && player.stronghold) gainPower(player, count * 2);
  if (state.scoreTiles[state.round - 1] === "SCORE1") player.vp += count * 2;
}

/** With `spadeReward` set to `gained`, spades pay when they are received, used or not. */
function grantSpades(state: GameState, player: PlayerState, count: number) {
  player.freeSpades += count;
  if (state.config.spadeReward === "gained") rewardSpades(state, player, count);
}

/** Whether a dwelling may still go on this hex as part of the current transform-and-build action. */
function canBuildDug(state: GameState, hex: string) {
  return state.digAny ? state.dugHexes.includes(hex) : hex === state.digHex;
}

function clearDig(state: GameState) {
  state.digHex = null;
  state.dugHexes = [];
  state.digAny = false;
}

function upgradeCost(state: GameState, player: PlayerState, hex: string, to: Building): [number, number] {
  const def = FACTIONS[player.faction!];
  if (to === "trading") return [def.tradeCost[0], hasOpponentNeighbor(state, player.seat, hex) ? def.tradeCost[2] : def.tradeCost[1]];
  if (to === "temple") return def.templeCost;
  if (to === "stronghold") return def.strongholdCost;
  return def.sanctuaryCost;
}

function nextBuildings(from: Building): Building[] {
  if (from === "dwelling") return ["trading"];
  if (from === "trading") return ["temple", "stronghold"];
  if (from === "temple") return ["sanctuary"];
  return [];
}

function hasOpponentNeighbor(state: GameState, seat: number, hex: string): boolean {
  return [...neighbors(MAP, hex), ...bridgeEnds(state, hex)].some((id) => state.hexes[id].owner !== null && state.hexes[id].owner !== seat);
}

function leechOffers(state: GameState, builder: number, hex: string) {
  const offers: Array<{ seat: number; power: number }> = [];
  for (let step = 1; step < state.players.length; step++) {
    const seat = (builder + step) % state.players.length;
    let power = 0;
    for (const id of neighbors(MAP, hex)) {
      const cell = state.hexes[id];
      if (cell.owner === seat && cell.building) power += BUILD_POWER[cell.building];
    }
    for (const far of bridgeEnds(state, hex)) {
      if (state.hexes[far].owner === seat && state.hexes[far].building) power += BUILD_POWER[state.hexes[far].building!];
    }
    // A player whose bowls cannot take any power is not asked.
    if (power > 0 && powerRoom(state.players[seat]) > 0) offers.push({ seat, power });
  }
  return offers;
}

/** Power the bowls can still absorb. A bowl I token can move twice, so it counts double. */
function powerRoom(player: PlayerState) {
  return player.bowls[0] * 2 + player.bowls[1];
}

function acceptLeech(player: PlayerState, offered: number) {
  let power = Math.min(offered, powerRoom(player));
  if (power - 1 > player.vp) power = player.vp + 1;
  if (power <= 0) return;
  gainPower(player, power);
  player.vp -= Math.max(0, power - 1);
}

export function gainPower(player: PlayerState, amount: number) {
  for (let i = 0; i < amount; i++) {
    if (player.bowls[0] > 0) { player.bowls[0]--; player.bowls[1]++; }
    else if (player.bowls[1] > 0) { player.bowls[1]--; player.bowls[2]++; }
  }
}

function spendPower(player: PlayerState, amount: number) {
  player.bowls[2] -= amount;
  player.bowls[0] += amount;
}

function maybeTown(state: GameState, seat: number) {
  joinExistingTowns(state, state.players[seat]);
  if (!Object.values(state.townPool).some((n) => n > 0)) return;
  if (townGroup(state, seat)) state.pending = { kind: "town", seat };
}

/** A structure directly adjacent to one of its owner's towns joins that town and cannot found another. */
function joinExistingTowns(state: GameState, player: PlayerState) {
  let changed = true;
  while (changed) {
    changed = false;
    for (const [id, cell] of Object.entries(state.hexes)) {
      if (cell.owner !== player.seat || !cell.building || cell.town !== null) continue;
      const town = directNeighbors(state, player, id).map((n) => state.hexes[n]).find((n) => n?.owner === player.seat && n.town !== null);
      if (town) { cell.town = town.town; changed = true; }
    }
  }
}

function qualifiesAsTown(state: GameState, player: PlayerState, group: string[]): boolean {
  const power = group.reduce((sum, hex) => sum + BUILD_POWER[state.hexes[hex].building!], 0);
  const need = player.favors.includes("FAV5") ? 6 : 7;
  const sanctuary = group.some((hex) => state.hexes[hex].building === "sanctuary");
  return power >= need && group.length >= (sanctuary ? 3 : 4);
}

/** The first group of the player's structures, not yet in a town, that meets the town conditions. */
function townGroup(state: GameState, seat: number): string[] | null {
  const player = state.players[seat];
  const owned = Object.keys(state.hexes).filter((id) => state.hexes[id].owner === seat && state.hexes[id].building && state.hexes[id].town === null);
  const seen = new Set<string>();
  for (const id of owned) {
    if (seen.has(id)) continue;
    const group = floodTown(state, player, id, seen);
    if (qualifiesAsTown(state, player, group)) return group;
  }
  return null;
}

/** The group a Mermaid town would cover if this river hex is ignored, or null if no town can be founded there. */
function mermaidTownGroup(state: GameState, player: PlayerState, river: string | undefined): string[] | null {
  if (!river || MAP[river]?.terrain !== "river") return null;
  const banks = neighbors(MAP, river).filter((id) => state.hexes[id].owner === player.seat && state.hexes[id].building);
  // The river must not already touch one of the Mermaids' towns, and it must have structures to join.
  if (banks.length < 2 || banks.some((id) => state.hexes[id].town !== null)) return null;
  const seen = new Set<string>();
  const group: string[] = [];
  for (const id of banks) {
    if (!seen.has(id)) group.push(...floodTown(state, player, id, seen));
  }
  return qualifiesAsTown(state, player, group) ? group : null;
}

function floodTown(state: GameState, player: PlayerState, start: string, seen: Set<string>): string[] {
  const group: string[] = [];
  const queue = [start];
  seen.add(start);
  while (queue.length) {
    const id = queue.pop()!;
    group.push(id);
    for (const next of directNeighbors(state, player, id)) {
      if (!seen.has(next) && state.hexes[next]?.owner === player.seat && state.hexes[next].building && state.hexes[next].town === null) {
        seen.add(next);
        queue.push(next);
      }
    }
  }
  return group;
}

function awardTown(state: GameState, seat: number, tile: string, founding?: string[]) {
  const player = state.players[seat];
  // Mark the group that met the town conditions, so that it cannot found a second town.
  const group = founding ?? townGroup(state, seat) ?? [];
  state.townPool[tile]--;
  player.towns.push(tile);
  player.keys += tile === "TW6" ? 2 : 1;
  const townId = player.towns.length;
  for (const id of group) state.hexes[id].town = townId;
  if (tile === "coins") { player.vp += 5; player.coins += 6; }
  if (tile === "workers") { player.vp += 7; player.workers += 2; }
  if (tile === "priest") { player.vp += 9; gainPriests(player, 1); }
  if (tile === "power") { player.vp += 6; gainPower(player, 8); }
  if (tile === "cults") { player.vp += 8; for (const cult of CULTS) advanceCult(state, player, cult, 1); }
  if (tile === "TW6") { player.vp += 2; for (const cult of CULTS) advanceCult(state, player, cult, 2); }
  if (tile === "TW7") { player.vp += 4; if (player.shipping < FACTIONS[player.faction!].shippingMax) player.shipping++; }
  if (tile === "TW8") player.vp += 11;
  if (player.faction === "witches") player.vp += 5;
  if (player.faction === "swarmlings") player.workers += 3;
  if (state.scoreTiles[state.round - 1] === "SCORE2") player.vp += 5;
}

function applyFavor(state: GameState, player: PlayerState, tile: string) {
  const cult: Record<string, Cult> = { FAV1: "fire", FAV2: "water", FAV3: "earth", FAV4: "air", FAV5: "fire", FAV6: "water", FAV7: "earth", FAV8: "air", FAV9: "fire", FAV10: "water", FAV11: "earth", FAV12: "air" };
  const n = Number(tile.slice(3));
  advanceCult(state, player, cult[tile], n <= 4 ? 3 : n <= 8 ? 2 : 1);
}

function advanceCult(state: GameState, player: PlayerState, cult: Cult, steps: number) {
  const before = player.cults[cult];
  // A marker already on space 10 stays there. It needs no further key and never moves back.
  if (before >= 10) return;
  let target = Math.min(10, before + steps);
  if (target === 10 && (player.keys < 1 || (state.cult10[cult] !== null && state.cult10[cult] !== player.seat))) target = 9;
  if (target === 10) {
    player.keys--;
    state.cult10[cult] = player.seat;
  }
  player.cults[cult] = target;
  for (const mark of [3, 5, 7, 10]) {
    if (before < mark && player.cults[cult] >= mark) gainPower(player, mark === 3 ? 1 : mark === 10 ? 3 : 2);
  }
}

function countBuildings(state: GameState, seat: number, building: Building): number {
  return Object.values(state.hexes).filter((hex) => hex.owner === seat && hex.building === building).length;
}

function beginRound(state: GameState, round: number) {
  state.pending = null;
  state.round = round;
  state.phase = "income";
  payIncome(state);
  state.phase = "actions";
  state.activeSeat = state.startSeat;
  state.actionDone = false;
  clearDig(state);
  for (const player of state.players) {
    player.passed = false;
    player.used = {};
    player.freeSpades = 0;
  }
  state.powerActions = { bridge: true, priest: true, workers: true, coins: true, spade1: true, spade2: true };
  // Cult order spaces are not reset: a priest sent to an order stays there for the rest of the game.
}

function payIncome(state: GameState) {
  for (const player of state.players) {
    const def = FACTIONS[player.faction!];
    player.workers += def.dwellingIncome[countBuildings(state, player.seat, "dwelling")] ?? 0;
    const trading = countBuildings(state, player.seat, "trading");
    const coins = (TRADE_COINS[player.faction!] ?? [0, 2, 4, 6, 8])[trading] ?? 0;
    const power = (TRADE_POWER[player.faction!] ?? [0, 1, 2, 4, 6])[trading] ?? 0;
    player.coins += coins;
    gainPower(player, power);
    const temples = countBuildings(state, player.seat, "temple");
    let priests = player.faction === "engineers" ? [0, 1, 1, 2][temples] : temples;
    if (player.sanctuary) priests += player.faction === "darklings" || player.faction === "swarmlings" ? 2 : 1;
    gainPriests(player, priests);
    if (player.stronghold) {
      const income = STRONGHOLD_INCOME[player.faction!] ?? {};
      if (income.power) gainPower(player, income.power);
      if (income.coins) player.coins += income.coins;
      if (income.workers) player.workers += income.workers;
      if (income.priests) gainPriests(player, income.priests);
    }
    if (player.faction === "engineers" && temples >= 2) gainPower(player, 5);
    if (player.bonus === "BON1" || player.bonus === "BON9") player.coins += 2;
    if (player.bonus === "BON2") player.coins += 4;
    if (player.bonus === "BON3") player.coins += 6;
    if (player.bonus === "BON4" || player.bonus === "BON10") gainPower(player, 3);
    if (player.bonus === "BON5") { player.workers++; gainPower(player, 3); }
    if (player.bonus === "BON6") player.workers += 2;
    if (player.bonus === "BON7") player.workers++;
    if (player.bonus === "BON8") gainPriests(player, 1);
    if (player.favors.includes("FAV7")) { player.workers++; gainPower(player, 1); }
    if (player.favors.includes("FAV8")) gainPower(player, 4);
    if (player.favors.includes("FAV9")) player.coins += 3;
  }
}

function scorePass(state: GameState, player: PlayerState) {
  if (player.bonus === "BON9") player.vp += countBuildings(state, player.seat, "dwelling");
  if (player.bonus === "BON7") player.vp += countBuildings(state, player.seat, "trading") * 2;
  if (player.bonus === "BON6") player.vp += (player.stronghold ? 4 : 0) + (player.sanctuary ? 4 : 0);
  if (player.bonus === "BON10") player.vp += player.shipping * 3;
  if (player.favors.includes("FAV12")) player.vp += [0, 2, 3, 3, 4][countBuildings(state, player.seat, "trading")] ?? 0;
  if (player.faction === "engineers" && player.stronghold) {
    player.vp += player.bridges.filter(([a, b]) => state.hexes[a].owner === player.seat && state.hexes[b].owner === player.seat).length * 3;
  }
  if (state.players.every((p) => !p.passed)) state.startSeat = player.seat;
}

function advanceActive(state: GameState) {
  if (state.players.every((p) => p.passed)) {
    endRound(state);
    return;
  }
  for (let step = 1; step <= state.players.length; step++) {
    const seat = (state.activeSeat + step) % state.players.length;
    if (!state.players[seat].passed) {
      state.activeSeat = seat;
      state.actionDone = false;
      return;
    }
  }
}

function endRound(state: GameState) {
  if (state.round >= 6) {
    if (state.config.finalConversion === "manual") {
      // Players convert leftovers themselves. Each ends the window with endTurn, and scoring follows the last one.
      state.phase = "conversion";
      for (const player of state.players) player.passed = false;
      return;
    }
    finalScore(state);
    state.phase = "over";
    return;
  }
  state.phase = "cleanup";
  payCultBonus(state, 0);
}

function payCultBonus(state: GameState, index: number) {
  const order = state.players.map((p) => p.seat);
  const start = state.startSeat;
  const seats = [...order.slice(start), ...order.slice(0, start)];
  if (index >= seats.length) {
    for (const card of state.bonusRow) state.bonusCoins[card] = (state.bonusCoins[card] ?? 0) + 1;
    beginRound(state, state.round + 1);
    return;
  }
  const player = state.players[seats[index]];
  const tile = state.scoreTiles[state.round - 1];
  const bonus = cultBonus(tile, player);
  if (bonus.coins) player.coins += bonus.coins;
  if (bonus.workers) player.workers += bonus.workers;
  if (bonus.priests) gainPriests(player, bonus.priests);
  if (bonus.power) gainPower(player, bonus.power);
  if (bonus.spades) {
    if (state.config.spadeReward === "gained" && !(player.faction === "giants" && bonus.spades === 1)) rewardSpades(state, player, bonus.spades);
    if (player.faction === "giants" && bonus.spades === 1) {
      payCultBonus(state, index + 1);
      return;
    }
    state.pending = { kind: "cultBonus", seat: player.seat, spades: bonus.spades };
    state.activeSeat = player.seat;
    return;
  }
  payCultBonus(state, index + 1);
}

function finishCultBonus(state: GameState) {
  const seat = state.pending?.kind === "cultBonus" ? state.pending.seat : 0;
  state.pending = null;
  const order = state.players.map((p) => p.seat);
  const seats = [...order.slice(state.startSeat), ...order.slice(0, state.startSeat)];
  payCultBonus(state, seats.indexOf(seat) + 1);
}

function cultBonus(tile: string, player: PlayerState) {
  if (tile === "SCORE1") return { coins: player.cults.earth };
  if (tile === "SCORE2") return { spades: Math.floor(player.cults.earth / 4) };
  if (tile === "SCORE3") return { priests: Math.floor(player.cults.water / 4) };
  if (tile === "SCORE4") return { workers: Math.floor(player.cults.fire / 2) };
  if (tile === "SCORE5") return { power: Math.floor(player.cults.fire / 4) * 4 };
  if (tile === "SCORE6") return { spades: Math.floor(player.cults.water / 4) };
  if (tile === "SCORE7") return { workers: Math.floor(player.cults.air / 2) };
  if (tile === "SCORE8") return { spades: Math.floor(player.cults.air / 4) };
  if (tile === "SCORE9") return { coins: player.priestsSent * 2 };
  return {};
}

function finalScore(state: GameState) {
  const areas = state.players.map((player) => largestArea(state, player));
  awardPlaces(state, areas, [18, 12, 6]);
  for (const cult of CULTS) awardPlaces(state, state.players.map((p) => p.cults[cult] === 0 ? -1 : p.cults[cult]), [8, 4, 2]);
  for (const player of state.players) {
    if (state.config.finalConversion === "auto") {
      player.coins += player.workers + player.priests + player.bowls[2] + Math.floor(player.bowls[1] / 2);
    }
    player.vp += Math.floor(player.coins / (player.faction === "alchemists" ? 2 : 3));
  }
}

/** Seats with the highest score once the game is over. Tied players share the win. */
export function winners(state: GameState): number[] {
  if (state.phase !== "over") return [];
  const best = Math.max(...state.players.map((player) => player.vp));
  return state.players.filter((player) => player.vp === best).map((player) => player.seat);
}

function largestArea(state: GameState, player: PlayerState): number {
  const owned = Object.keys(state.hexes).filter((id) => state.hexes[id].owner === player.seat);
  const seen = new Set<string>();
  let best = 0;
  for (const id of owned) {
    if (seen.has(id)) continue;
    let size = 0;
    const queue = [id];
    seen.add(id);
    while (queue.length) {
      const cur = queue.pop()!;
      size++;
      for (const other of owned) {
        if (!seen.has(other) && (connected(state, player, cur, other, false) || areaSkip(player, cur, other))) {
          seen.add(other);
          queue.push(other);
        }
      }
    }
    best = Math.max(best, size);
  }
  return best;
}

function areaSkip(player: PlayerState, a: string, b: string) {
  const dist = hexDistance(a, b);
  if (player.faction === "dwarves" && dist === 2) return true;
  if (player.faction === "fakirs" && dist <= (player.stronghold ? 3 : 2) && dist > 1) return true;
  return false;
}

function awardPlaces(state: GameState, values: number[], points: number[]) {
  const ranked = values.map((value, seat) => ({ value, seat })).filter((row) => row.value >= 0).sort((a, b) => b.value - a.value);
  let i = 0;
  while (i < ranked.length && i < points.length) {
    let j = i;
    while (j + 1 < ranked.length && ranked[j + 1].value === ranked[i].value) j++;
    const slice = points.slice(i, j + 1);
    const share = Math.floor(slice.reduce((a, b) => a + b, 0) / (j - i + 1));
    for (let k = i; k <= j; k++) state.players[ranked[k].seat].vp += share;
    i = j + 1;
  }
}

function convert(player: PlayerState, from: "power" | "priest" | "worker", to: "priest" | "worker" | "coin") {
  if (from === "power") spendPower(player, to === "priest" ? 5 : to === "worker" ? 3 : 1);
  if (from === "priest") player.priests--;
  if (from === "worker") player.workers--;
  if (to === "priest") gainPriests(player, 1);
  if (to === "worker") player.workers++;
  if (to === "coin") player.coins++;
}

function legalBridge(state: GameState, player: PlayerState, bridge: [string, string]): boolean {
  if (player.bridges.length >= 3) return false;
  const key = slotKey(bridge[0], bridge[1]);
  if (!BRIDGE_SLOTS.some(([a, b]) => slotKey(a, b) === key)) return false;
  if (state.players.some((p) => p.bridges.some(([a, b]) => slotKey(a, b) === key))) return false;
  return state.hexes[bridge[0]]?.owner === player.seat || state.hexes[bridge[1]]?.owner === player.seat;
}

const CONVERSIONS = [["power", "priest"], ["power", "worker"], ["power", "coin"], ["priest", "worker"], ["worker", "coin"]] as const;

/** Every legal command for every seat. Repeatable amounts (sacrifice) are listed once, for 1. */
export function legalCommands(state: GameState): Command[] {
  const commands: Command[] = [];
  const tryAdd = (cmd: Command) => { if (validate(state, cmd).ok) commands.push(cmd); };
  if (state.pending?.kind === "faction") {
    for (const faction of Object.keys(FACTIONS) as FactionId[]) tryAdd({ type: "chooseFaction", seat: state.pending.seat, faction });
  } else if (state.pending?.kind === "dwelling") {
    for (const [hex, cell] of Object.entries(state.hexes)) if (!cell.building) tryAdd({ type: "placeDwelling", seat: state.pending.seat, hex });
  } else if (state.pending?.kind === "bonus") {
    for (const card of state.bonusRow) tryAdd({ type: "chooseBonus", seat: state.pending.seat, card });
  } else if (state.pending?.kind === "leech") {
    tryAdd({ type: "leech", seat: state.pending.queue[0].seat, accept: false });
    tryAdd({ type: "leech", seat: state.pending.queue[0].seat, accept: true });
  } else if (state.pending?.kind === "favor") {
    for (const tile of FAVOR_TILES) tryAdd({ type: "chooseFavor", seat: state.pending.seat, tile });
  } else if (state.pending?.kind === "town") {
    for (const tile of Object.keys(state.townPool)) tryAdd({ type: "chooseTown", seat: state.pending.seat, tile });
  } else if (state.pending?.kind === "cultist") {
    tryAdd({ type: "cultist", seat: state.pending.seat });
    for (const cult of CULTS) tryAdd({ type: "cultist", seat: state.pending.seat, cult });
  } else if (state.pending?.kind === "cultBonus") {
    for (const hex of Object.keys(state.hexes)) tryAdd({ type: "cultSpade", seat: state.pending.seat, hex });
    tryAdd({ type: "cultSpade", seat: state.pending.seat, hex: "" });
  } else if (state.phase === "conversion") {
    // Every player who has not finished may convert, in any order.
    for (const { seat } of state.players) {
      tryAdd({ type: "endTurn", seat });
      for (const [from, to] of CONVERSIONS) tryAdd({ type: "convert", seat, from, to });
      tryAdd({ type: "sacrifice", seat, amount: 1 });
    }
  } else if (state.phase === "actions") {
    const seat = state.activeSeat;
    const player = state.players[seat];
    const hexes = Object.keys(state.hexes);
    const lands = CYCLE;
    if (state.actionDone) {
      tryAdd({ type: "endTurn", seat });
      for (const hex of state.dugHexes) tryAdd({ type: "build", seat, hex });
      if (player.freeSpades > 0) for (const hex of hexes) for (const to of lands) tryAdd({ type: "transform", seat, hex, to });
    }
    if (state.round < 6) for (const card of state.bonusRow) tryAdd({ type: "pass", seat, card });
    else tryAdd({ type: "pass", seat });
    // Not actions: conversions, sacrifice, and the two free-timing faction abilities.
    for (const [from, to] of CONVERSIONS) tryAdd({ type: "convert", seat, from, to });
    tryAdd({ type: "sacrifice", seat, amount: 1 });
    if (player.faction === "mermaids") for (const river of hexes) for (const tile of Object.keys(state.townPool)) tryAdd({ type: "special", seat, action: "mermaidTown", river, tile });
    if (!state.actionDone) {
      for (const hex of hexes) {
        tryAdd({ type: "build", seat, hex });
        for (const to of lands) tryAdd({ type: "transform", seat, hex, to });
        for (const to of ["trading", "temple", "stronghold", "sanctuary"] as Building[]) tryAdd({ type: "upgrade", seat, hex, to });
        if (player.faction === "darklings") for (const priests of [1, 2, 3]) tryAdd({ type: "upgrade", seat, hex, to: "stronghold", priests });
        if (player.faction === "dwarves") {
          tryAdd({ type: "build", seat, hex, tunnel: true });
          for (const to of lands) tryAdd({ type: "transform", seat, hex, to, tunnel: true });
        }
        if (player.faction === "fakirs") {
          tryAdd({ type: "build", seat, hex, flight: true });
          for (const to of lands) tryAdd({ type: "transform", seat, hex, to, flight: true });
        }
        for (const action of ["sandstorm", "ride", "swarmlingsTrade"]) tryAdd({ type: "special", seat, action, hex });
      }
      for (const bridge of BRIDGE_SLOTS) {
        tryAdd({ type: "powerAction", seat, action: "bridge", bridge });
        tryAdd({ type: "special", seat, action: "engineerBridge", bridge });
      }
      for (const action of ["chaosDouble", "giantsDig"]) tryAdd({ type: "special", seat, action });
      tryAdd({ type: "special", seat, action: "bonusSpade", hex: hexes[0] });
      for (const cult of CULTS) {
        for (const action of ["aurenCult", "bonusCult", "favorCult"]) tryAdd({ type: "special", seat, action, cult });
      }
      tryAdd({ type: "advanceShipping", seat });
      tryAdd({ type: "improveDig", seat });
      for (const cult of CULTS) {
        tryAdd({ type: "sendPriest", seat, cult, steps: 1 });
        tryAdd({ type: "sendPriest", seat, cult, steps: 2 });
        tryAdd({ type: "sendPriest", seat, cult, steps: 3 });
      }
      for (const action of Object.keys(POWER_COST)) tryAdd({ type: "powerAction", seat, action });
    }
  }
  // The Alchemists may trade at any time, including off turn.
  for (const { seat, faction } of state.players) {
    if (faction !== "alchemists") continue;
    tryAdd({ type: "alchemist", seat, direction: "vpToCoin" });
    tryAdd({ type: "alchemist", seat, direction: "coinToVp" });
  }
  return commands;
}

export function readyGame(factions: FactionId[], seed = 1): GameState {
  let state = createGame(defaultConfig(factions.length, seed));
  factions.forEach((faction, seat) => { state = apply(state, { type: "chooseFaction", seat, faction }).state; });
  while (state.pending?.kind === "dwelling") {
    const seat = state.pending.seat;
    const home = FACTIONS[state.players[seat].faction!].home;
    const hex = Object.keys(state.hexes).find((id) => state.hexes[id].terrain === home && !state.hexes[id].building)!;
    state = apply(state, { type: "placeDwelling", seat, hex }).state;
  }
  while (state.pending?.kind === "bonus") {
    state = apply(state, { type: "chooseBonus", seat: state.pending.seat, card: state.bonusRow[0] }).state;
  }
  return state;
}
