import { BONUS_CARDS, FACTIONS, FAVOR_TILES, INTRO_FACTIONS, SCORE_TILES, TOWN_TILES, type FactionId } from "./data.js";
import { BRIDGE_SLOTS, buildMap, cycleDistance, neighbors, slotKey, type Terrain } from "./map.js";
import { createRng, shuffle } from "./rng.js";
import type { Building, Command, Cult, GameConfig, GameEvent, GameState, PlayerState } from "./types.js";

const CULTS: Cult[] = ["fire", "water", "earth", "air"];
const POWER_COST: Record<string, number> = { bridge: 3, priest: 3, workers: 4, coins: 4, spade1: 4, spade2: 6 };
const BUILD_POWER: Record<Building, number> = { dwelling: 1, trading: 2, temple: 2, stronghold: 3, sanctuary: 3 };

export function defaultConfig(playerCount = 2, seed = 1): GameConfig {
  return {
    playerCount,
    seed,
    startingVp: "current-rulebook",
    setupMode: "variable",
    finalConversion: "auto",
    spadeReward: "used",
    modules: { templeScoring: false, shippingBonus: false, promoTowns: false },
  };
}

export function createGame(config: GameConfig): GameState {
  const rng = createRng(config.seed);
  const map = buildMap();
  const hexes: GameState["hexes"] = {};
  for (const hex of Object.values(map)) hexes[hex.id] = { terrain: hex.terrain, owner: null, building: null };
  const scoreTiles = placeScores(rng, config);
  const bonusCount = config.playerCount + 3;
  const bonusRow = shuffle([...BONUS_CARDS], rng).slice(0, bonusCount);
  const favorPool: Record<string, number> = {};
  for (const tile of FAVOR_TILES) favorPool[tile] = Number(tile.slice(3)) <= 4 ? 1 : 3;
  const townPool: Record<string, number> = {};
  for (const tile of TOWN_TILES) townPool[tile] = 2;
  const players = Array.from({ length: config.playerCount }, (_, seat) => emptyPlayer(seat));
  const state: GameState = {
    config,
    round: 0,
    phase: "setup",
    startSeat: 0,
    activeSeat: 0,
    players,
    hexes,
    scoreTiles,
    bonusRow,
    bonusCoins: Object.fromEntries(bonusRow.map((card) => [card, 0])),
    favorPool,
    townPool,
    powerActions: { bridge: true, priest: true, workers: true, coins: true, spade1: true, spade2: true },
    pending: { kind: "faction", seat: 0 },
    dwellingsPlaced: Array(config.playerCount).fill(0),
    setupPass: 0,
  };
  if (config.setupMode === "intro") {
    INTRO_FACTIONS[config.playerCount].forEach((faction, seat) => assignFaction(state, seat, faction, true));
    state.pending = { kind: "dwelling", seat: 0, remaining: neededDwellings(state.players[0].faction!) };
  }
  return state;
}

function placeScores(rng: ReturnType<typeof createRng>, config: GameConfig): string[] {
  const pool: string[] = [...SCORE_TILES];
  if (config.modules.templeScoring) pool.push("SCORE9");
  const placed: string[] = [];
  const bag = shuffle(pool, rng);
  for (let round = 6; round >= 1; round--) {
    let tile = bag.pop()!;
    if ((round === 5 || round === 6) && tile === "SCORE1") {
      const next = bag.pop();
      bag.unshift(tile);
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

function check(state: GameState, cmd: Command) {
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
    if (!player.faction || !hex || hex.terrain !== FACTIONS[player.faction].home || hex.building) throw new Error("bad dwelling hex");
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
  if (state.pending) throw new Error("resolve pending first");
  if (state.phase !== "actions" || state.activeSeat !== cmd.seat) throw new Error("not your action");
  const player = state.players[cmd.seat];
  if (player.passed) throw new Error("already passed");
  if (cmd.type === "pass") {
    if (state.round < 6 && cmd.card && (!state.bonusRow.includes(cmd.card) || cmd.card === player.bonus)) throw new Error("bad bonus");
    return;
  }
  if (cmd.type === "build") {
    const hex = state.hexes[cmd.hex];
    const def = FACTIONS[player.faction!];
    if (!hex || hex.building || hex.terrain !== def.home) throw new Error("cannot build");
    if (!reachable(state, player, cmd.hex)) throw new Error("unreachable");
    if (player.workers < def.dwellingCost[0] || player.coins < def.dwellingCost[1]) throw new Error("cannot afford");
    if (countBuildings(state, cmd.seat, "dwelling") >= 8) throw new Error("no dwellings");
    return;
  }
  if (cmd.type === "transform") {
    const hex = state.hexes[cmd.hex];
    if (!hex || hex.building || hex.terrain === "river") throw new Error("cannot transform");
    if (!reachable(state, player, cmd.hex)) throw new Error("unreachable");
    const cost = transformCost(player, hex.terrain, cmd.to);
    if (cost < 1) throw new Error("no transform");
    paySpades(player, cost, true);
    return;
  }
  if (cmd.type === "upgrade") {
    const hex = state.hexes[cmd.hex];
    if (!hex || hex.owner !== cmd.seat || !hex.building) throw new Error("no structure");
    const allowed = nextBuildings(hex.building);
    if (!allowed.includes(cmd.to)) throw new Error("bad upgrade");
    const [workers, coins] = upgradeCost(state, player, cmd.hex, cmd.to);
    if (player.workers < workers || player.coins < coins) throw new Error("cannot afford");
    return;
  }
  if (cmd.type === "advanceShipping") {
    const def = FACTIONS[player.faction!];
    if (player.shipping >= def.shippingMax || player.priests < 1 || player.coins < 4) throw new Error("cannot ship");
    return;
  }
  if (cmd.type === "improveDig") {
    if (player.faction === "darklings" || player.dig >= (player.faction === "fakirs" ? 1 : 2)) throw new Error("cannot dig");
    const coins = player.faction === "halflings" ? 1 : 5;
    if (player.workers < 2 || player.coins < coins || player.priests < 1) throw new Error("cannot afford");
    return;
  }
  if (cmd.type === "sendPriest") {
    if (player.priests < 1) throw new Error("no priest");
    return;
  }
  if (cmd.type === "powerAction") {
    if (!state.powerActions[cmd.action]) throw new Error("power action used");
    if (player.bowls[2] < POWER_COST[cmd.action]) throw new Error("not enough power");
    if (cmd.action === "bridge") {
      if (!cmd.bridge || !legalBridge(state, player, cmd.bridge)) throw new Error("bad bridge");
    }
    return;
  }
  if (cmd.type === "convert") {
    if (cmd.from === "power" && player.bowls[2] < (cmd.to === "priest" ? 5 : cmd.to === "worker" ? 3 : 1)) throw new Error("no power");
    if (cmd.from === "priest" && player.priests < 1) throw new Error("no priest");
    if (cmd.from === "worker" && player.workers < 1) throw new Error("no worker");
    return;
  }
  if (cmd.type === "alchemist") {
    if (player.faction !== "alchemists") throw new Error("not alchemists");
    if (cmd.direction === "vpToCoin" && player.vp < 1) throw new Error("no vp");
    if (cmd.direction === "coinToVp" && player.coins < 2) throw new Error("no coins");
    return;
  }
  throw new Error("unknown command");
}

function run(state: GameState, cmd: Command, events: GameEvent[]) {
  events.push({ type: "command", detail: { cmd } });
  if (cmd.type === "chooseFaction") {
    assignFaction(state, cmd.seat, cmd.faction, false);
    const next = cmd.seat + 1;
    state.pending = next < state.players.length ? { kind: "faction", seat: next } : { kind: "dwelling", seat: 0, remaining: neededDwellings(state.players[0].faction!) };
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
      for (const card of state.bonusRow) state.bonusCoins[card] = (state.bonusCoins[card] ?? 0) + 1;
      state.pending = null;
      state.round = 1;
      state.phase = "income";
      payIncome(state);
      state.phase = "actions";
      state.activeSeat = state.startSeat;
    }
    return;
  }
  if (cmd.type === "leech") {
    const pending = state.pending;
    if (pending?.kind !== "leech") return;
    const offer = pending.queue.shift()!;
    if (cmd.accept) acceptLeech(state.players[cmd.seat], offer.power);
    if (pending.queue.length) return;
    const builder = state.players[pending.builder];
    state.pending = null;
    if (builder.faction === "cultists") {
      // resolved by later cult choice omitted: auto earth if possible
    }
    finishTurn(state);
    return;
  }
  if (cmd.type === "chooseFavor") {
    const player = state.players[cmd.seat];
    player.favors.push(cmd.tile);
    state.favorPool[cmd.tile]--;
    applyFavor(player, cmd.tile);
    const left = state.pending?.kind === "favor" ? state.pending.left - 1 : 0;
    state.pending = left > 0 ? { kind: "favor", seat: cmd.seat, left } : null;
    if (!state.pending) maybeTown(state, cmd.seat);
    if (!state.pending) finishTurn(state);
    return;
  }
  if (cmd.type === "chooseTown") {
    awardTown(state, cmd.seat, cmd.tile);
    state.pending = null;
    finishTurn(state);
    return;
  }
  const player = state.players[cmd.seat];
  if (cmd.type === "convert") {
    convert(player, cmd.from, cmd.to);
    return;
  }
  if (cmd.type === "alchemist") {
    if (cmd.direction === "vpToCoin") { player.vp--; player.coins++; }
    else { player.coins -= 2; player.vp++; }
    return;
  }
  if (cmd.type === "pass") {
    scorePass(state, player);
    player.passed = true;
    if (state.players.every((p) => p.passed)) endRound(state);
    else advanceActive(state);
    return;
  }
  if (cmd.type === "build") {
    const def = FACTIONS[player.faction!];
    player.workers -= def.dwellingCost[0];
    player.coins -= def.dwellingCost[1];
    place(state, cmd.seat, cmd.hex, "dwelling");
    if (player.favors.includes("FAV11")) player.vp += 2;
    afterBuild(state, cmd.seat, cmd.hex);
    return;
  }
  if (cmd.type === "transform") {
    const hex = state.hexes[cmd.hex];
    const cost = transformCost(player, hex.terrain, cmd.to);
    const used = paySpades(player, cost, false);
    hex.terrain = cmd.to;
    rewardSpades(state, player, used);
    finishTurn(state);
    return;
  }
  if (cmd.type === "upgrade") {
    const [workers, coins] = upgradeCost(state, player, cmd.hex, cmd.to);
    player.workers -= workers;
    player.coins -= coins;
    const previous = state.hexes[cmd.hex].building;
    state.hexes[cmd.hex].building = cmd.to;
    if (cmd.to === "trading" && player.favors.includes("FAV10")) player.vp += 3;
    if (cmd.to === "stronghold") player.stronghold = true;
    if (cmd.to === "sanctuary") player.sanctuary = true;
    const favors = cmd.to === "temple" || cmd.to === "sanctuary" ? (player.faction === "chaos" ? 2 : 1) : 0;
    afterBuild(state, cmd.seat, cmd.hex, favors);
    void previous;
    return;
  }
  if (cmd.type === "advanceShipping") {
    player.priests--;
    player.coins -= 4;
    player.shipping++;
    player.vp += player.faction === "mermaids" ? player.shipping : player.shipping + 1;
    finishTurn(state);
    return;
  }
  if (cmd.type === "improveDig") {
    player.workers -= 2;
    player.coins -= player.faction === "halflings" ? 1 : 5;
    player.priests--;
    player.dig++;
    player.vp += 6;
    finishTurn(state);
    return;
  }
  if (cmd.type === "sendPriest") {
    if (cmd.steps > 1) player.priests--;
    advanceCult(player, cmd.cult, cmd.steps);
    finishTurn(state);
    return;
  }
  if (cmd.type === "powerAction") {
    player.bowls[2] -= POWER_COST[cmd.action];
    player.bowls[0] += POWER_COST[cmd.action];
    state.powerActions[cmd.action] = false;
    if (cmd.action === "priest" && player.priests < 7) player.priests++;
    if (cmd.action === "workers") player.workers += 2;
    if (cmd.action === "coins") player.coins += 7;
    if (cmd.action === "bridge" && cmd.bridge) player.bridges.push(cmd.bridge);
    finishTurn(state);
  }
}

function neededDwellings(faction: FactionId): number {
  if (faction === "nomads") return 3;
  if (faction === "chaos") return 1;
  return 2;
}

function advanceDwellingSetup(state: GameState) {
  const order = dwellingOrder(state);
  const nextIndex = state.dwellingsPlaced.reduce((a, b) => a + b, 0);
  if (nextIndex >= order.length) {
    state.pending = { kind: "bonus", seat: state.players.length - 1 };
    return;
  }
  const seat = order[nextIndex];
  state.pending = { kind: "dwelling", seat, remaining: 1 };
}

function dwellingOrder(state: GameState): number[] {
  const seats = state.players.map((p) => p.seat);
  const first = seats.filter((seat) => state.players[seat].faction !== "chaos");
  const second = [...first].reverse();
  const nomad = seats.find((seat) => state.players[seat].faction === "nomads");
  const chaos = seats.find((seat) => state.players[seat].faction === "chaos");
  return [...first, ...second, ...(nomad === undefined ? [] : [nomad]), ...(chaos === undefined ? [] : [chaos])];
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

function reachable(state: GameState, player: PlayerState, hex: string): boolean {
  const owned = Object.entries(state.hexes).filter(([, value]) => value.owner === player.seat).map(([id]) => id);
  if (!owned.length) return true;
  const map = buildMap();
  return owned.some((from) => connected(state, player, map, from, hex));
}

function connected(state: GameState, player: PlayerState, map: ReturnType<typeof buildMap>, from: string, to: string): boolean {
  if (from === to) return true;
  if (neighbors(map, from).includes(to)) return true;
  if (player.bridges.some(([a, b]) => (a === from && b === to) || (a === to && b === from))) return true;
  if (player.shipping <= 0) return false;
  const seen = new Set<string>([from]);
  const queue: Array<{ id: string; rivers: number }> = [{ id: from, rivers: 0 }];
  while (queue.length) {
    const cur = queue.shift()!;
    for (const next of neighbors(map, cur.id)) {
      if (seen.has(next)) continue;
      const river = state.hexes[next].terrain === "river";
      const rivers = cur.rivers + (river ? 1 : 0);
      if (river && rivers > player.shipping) continue;
      if (!river && next === to) return true;
      seen.add(next);
      queue.push({ id: next, rivers: river ? rivers : 0 });
    }
  }
  return false;
}

function transformCost(player: PlayerState, from: Terrain, to: Terrain): number {
  if (player.faction === "giants") return to === "wasteland" && from !== "wasteland" ? 2 : 0;
  return cycleDistance(from, to);
}

function paySpades(player: PlayerState, cost: number, dry: boolean): number {
  if (player.faction === "darklings") {
    if (player.priests < cost) throw new Error("not enough priests");
    if (!dry) { player.priests -= cost; player.vp += cost * 2; }
    return cost;
  }
  const rate = 3 - player.dig;
  if (player.workers < cost * rate) throw new Error("not enough workers");
  if (!dry) player.workers -= cost * rate;
  return cost;
}

function rewardSpades(state: GameState, player: PlayerState, used: number) {
  if (state.config.spadeReward === "used" || state.config.spadeReward === "gained") {
    if (player.faction === "halflings") player.vp += used;
    if (player.faction === "alchemists" && player.stronghold) gainPower(player, used * 2);
  }
  if (state.scoreTiles[state.round - 1] === "SCORE1") player.vp += used * 2;
}

function upgradeCost(state: GameState, player: PlayerState, hex: string, to: Building): [number, number] {
  const def = FACTIONS[player.faction!];
  if (to === "trading") {
    const neighbor = hasOpponentNeighbor(state, player.seat, hex);
    return [def.tradeCost[0], neighbor ? def.tradeCost[2] : def.tradeCost[1]];
  }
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
  const map = buildMap();
  return neighbors(map, hex).some((id) => state.hexes[id].owner !== null && state.hexes[id].owner !== seat)
    || state.players.some((other) => other.seat !== seat && other.bridges.some(([a, b]) => (a === hex && state.hexes[b].owner === other.seat) || (b === hex && state.hexes[a].owner === other.seat)));
}

function afterBuild(state: GameState, seat: number, hex: string, favors = 0) {
  const offers = leechOffers(state, seat, hex);
  if (offers.length) {
    state.pending = { kind: "leech", queue: offers, builder: seat };
    return;
  }
  if (favors) {
    state.pending = { kind: "favor", seat, left: favors };
    return;
  }
  maybeTown(state, seat);
  if (!state.pending) finishTurn(state);
}

function leechOffers(state: GameState, builder: number, hex: string) {
  const map = buildMap();
  const offers: Array<{ seat: number; power: number }> = [];
  for (let step = 1; step < state.players.length; step++) {
    const seat = (builder + step) % state.players.length;
    let power = 0;
    for (const id of neighbors(map, hex)) {
      const cell = state.hexes[id];
      if (cell.owner === seat && cell.building) power += BUILD_POWER[cell.building];
    }
    if (power > 0) offers.push({ seat, power });
  }
  return offers;
}

function acceptLeech(player: PlayerState, offered: number) {
  let power = offered;
  const room = player.bowls[0] + player.bowls[1];
  power = Math.min(power, room);
  const cost = Math.max(0, power - 1);
  if (cost > player.vp) power = player.vp + 1;
  gainPower(player, power);
  player.vp -= Math.max(0, power - 1);
}

function gainPower(player: PlayerState, amount: number) {
  for (let i = 0; i < amount; i++) {
    if (player.bowls[0] > 0) { player.bowls[0]--; player.bowls[1]++; }
    else if (player.bowls[1] > 0) { player.bowls[1]--; player.bowls[2]++; }
  }
}

function maybeTown(state: GameState, seat: number) {
  if (townReady(state, seat) && Object.values(state.townPool).some((n) => n > 0)) {
    state.pending = { kind: "town", seat };
  }
}

function townReady(state: GameState, seat: number): boolean {
  const owned = Object.entries(state.hexes).filter(([, hex]) => hex.owner === seat && hex.building);
  const seen = new Set<string>();
  for (const [id] of owned) {
    if (seen.has(id)) continue;
    const group = floodTown(state, seat, id, seen);
    const power = group.reduce((sum, hex) => sum + BUILD_POWER[state.hexes[hex].building!], 0);
    const need = state.players[seat].favors.includes("FAV5") ? 6 : 7;
    const sanctuary = group.some((hex) => state.hexes[hex].building === "sanctuary");
    if (power >= need && group.length >= (sanctuary ? 3 : 4) && !state.players[seat].towns.length) return true;
  }
  return false;
}

function floodTown(state: GameState, seat: number, start: string, seen: Set<string>): string[] {
  const map = buildMap();
  const group: string[] = [];
  const queue = [start];
  seen.add(start);
  while (queue.length) {
    const id = queue.pop()!;
    group.push(id);
    for (const next of neighbors(map, id)) {
      if (!seen.has(next) && state.hexes[next].owner === seat && state.hexes[next].building) {
        seen.add(next);
        queue.push(next);
      }
    }
    for (const player of state.players) {
      if (player.seat !== seat) continue;
      for (const [a, b] of player.bridges) {
        const other = a === id ? b : b === id ? a : null;
        if (other && !seen.has(other) && state.hexes[other].owner === seat) {
          seen.add(other);
          queue.push(other);
        }
      }
    }
  }
  return group;
}

function awardTown(state: GameState, seat: number, tile: string) {
  const player = state.players[seat];
  state.townPool[tile]--;
  player.towns.push(tile);
  player.keys++;
  if (tile === "coins") { player.vp += 5; player.coins += 6; }
  if (tile === "workers") { player.vp += 7; player.workers += 2; }
  if (tile === "priest" && player.priests < 7) { player.vp += 9; player.priests++; }
  if (tile === "power") { player.vp += 6; gainPower(player, 8); }
  if (tile === "cults") { player.vp += 8; for (const cult of CULTS) advanceCult(player, cult, 1); }
  if (player.faction === "witches") player.vp += 5;
  if (player.faction === "swarmlings") player.workers += 3;
}

function applyFavor(player: PlayerState, tile: string) {
  const cult: Record<string, Cult> = { FAV1: "fire", FAV2: "water", FAV3: "earth", FAV4: "air", FAV5: "fire", FAV6: "water", FAV7: "earth", FAV8: "air", FAV9: "fire", FAV10: "water", FAV11: "earth", FAV12: "air" };
  const n = Number(tile.slice(3));
  const steps = n <= 4 ? 3 : n <= 8 ? 2 : 1;
  advanceCult(player, cult[tile], steps);
}

function advanceCult(player: PlayerState, cult: Cult, steps: number) {
  const before = player.cults[cult];
  player.cults[cult] = Math.min(10, before + steps);
  for (const mark of [3, 5, 7, 10]) {
    if (before < mark && player.cults[cult] >= mark) gainPower(player, mark === 3 ? 1 : mark === 10 ? 3 : 2);
  }
}

function countBuildings(state: GameState, seat: number, building: Building): number {
  return Object.values(state.hexes).filter((hex) => hex.owner === seat && hex.building === building).length;
}

function payIncome(state: GameState) {
  for (const player of state.players) {
    const def = FACTIONS[player.faction!];
    const dwellings = countBuildings(state, player.seat, "dwelling");
    player.workers += def.dwellingIncome[dwellings] ?? def.dwellingIncome.at(-1)!;
    const trading = countBuildings(state, player.seat, "trading");
    player.coins += trading * 2;
    gainPower(player, trading);
    player.priests = Math.min(7, player.priests + countBuildings(state, player.seat, "temple") + (player.sanctuary ? 1 : 0));
  }
}

function scorePass(state: GameState, player: PlayerState) {
  if (player.bonus === "BON9") player.vp += countBuildings(state, player.seat, "dwelling");
  if (player.bonus === "BON7") player.vp += countBuildings(state, player.seat, "trading") * 2;
  if (player.bonus === "BON6") player.vp += (player.stronghold ? 4 : 0) + (player.sanctuary ? 4 : 0);
  if (state.players.filter((p) => p.passed).length === 0) state.startSeat = player.seat;
}

function finishTurn(state: GameState) {
  if (state.pending) return;
  advanceActive(state);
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
      return;
    }
  }
}

function endRound(state: GameState) {
  if (state.round >= 6) {
    finalScore(state);
    state.phase = "over";
    return;
  }
  state.round++;
  for (const player of state.players) player.passed = false;
  state.powerActions = { bridge: true, priest: true, workers: true, coins: true, spade1: true, spade2: true };
  payIncome(state);
  state.phase = "actions";
  state.activeSeat = state.startSeat;
}

function finalScore(state: GameState) {
  for (const player of state.players) {
    if (state.config.finalConversion === "auto") {
      player.coins += player.workers + player.priests + player.bowls[2] + Math.floor(player.bowls[1] / 2);
    }
    const divisor = player.faction === "alchemists" ? 2 : 3;
    player.vp += Math.floor(player.coins / divisor);
  }
}

function convert(player: PlayerState, from: "power" | "priest" | "worker", to: "priest" | "worker" | "coin") {
  if (from === "power") {
    const cost = to === "priest" ? 5 : to === "worker" ? 3 : 1;
    player.bowls[2] -= cost;
    player.bowls[0] += cost;
  }
  if (from === "priest") player.priests--;
  if (from === "worker") player.workers--;
  if (to === "priest") player.priests++;
  if (to === "worker") player.workers++;
  if (to === "coin") player.coins++;
}

function legalBridge(state: GameState, player: PlayerState, bridge: [string, string]): boolean {
  if (player.bridges.length >= 3) return false;
  const key = slotKey(bridge[0], bridge[1]);
  if (!BRIDGE_SLOTS.some(([a, b]) => slotKey(a, b) === key)) return false;
  return state.hexes[bridge[0]]?.owner === player.seat || state.hexes[bridge[1]]?.owner === player.seat;
}

export function legalCommands(state: GameState): Command[] {
  const commands: Command[] = [];
  const tryAdd = (cmd: Command) => { if (validate(state, cmd).ok) commands.push(cmd); };
  if (state.pending?.kind === "faction") {
    for (const faction of Object.keys(FACTIONS) as FactionId[]) tryAdd({ type: "chooseFaction", seat: state.pending.seat, faction });
  } else if (state.pending?.kind === "dwelling") {
    for (const hex of Object.keys(state.hexes)) tryAdd({ type: "placeDwelling", seat: state.pending.seat, hex });
  } else if (state.pending?.kind === "bonus") {
    for (const card of state.bonusRow) tryAdd({ type: "chooseBonus", seat: state.pending.seat, card });
  } else if (state.pending?.kind === "leech") {
    tryAdd({ type: "leech", seat: state.pending.queue[0].seat, accept: true });
    tryAdd({ type: "leech", seat: state.pending.queue[0].seat, accept: false });
  } else if (state.pending?.kind === "favor") {
    for (const tile of FAVOR_TILES) tryAdd({ type: "chooseFavor", seat: state.pending.seat, tile });
  } else if (state.pending?.kind === "town") {
    for (const tile of TOWN_TILES) tryAdd({ type: "chooseTown", seat: state.pending.seat, tile });
  } else if (state.phase === "actions") {
    const seat = state.activeSeat;
    tryAdd({ type: "pass", seat, card: state.round < 6 ? state.bonusRow[0] : undefined });
    for (const hex of Object.keys(state.hexes)) {
      tryAdd({ type: "build", seat, hex });
      for (const to of ["plains", "swamp", "lakes", "forest", "mountains", "wasteland", "desert"] as Terrain[]) {
        tryAdd({ type: "transform", seat, hex, to });
      }
      for (const to of ["trading", "temple", "stronghold", "sanctuary"] as Building[]) tryAdd({ type: "upgrade", seat, hex, to });
    }
    tryAdd({ type: "advanceShipping", seat });
    tryAdd({ type: "improveDig", seat });
    for (const cult of CULTS) tryAdd({ type: "sendPriest", seat, cult, steps: 1 });
  }
  return commands;
}
