import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { DatabaseSync } from "node:sqlite";
import { join } from "node:path";
import type { ClientMessage, CreateGameRequest, CreateGameResponse, ServerMessage } from "@terra-mystica/protocol";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { WebSocket } from "ws";
import { buildServer } from "../src/server.js";

let dir: string;
let app: ReturnType<typeof buildServer>;
let host: string;

async function start() {
  app = buildServer({ dataPath: join(dir, "games.sqlite"), clientDist: join(dir, "dist") });
  await app.listen({ host: "127.0.0.1", port: 0 });
  host = `127.0.0.1:${(app.server.address() as AddressInfo).port}`;
}

beforeEach(async () => {
  dir = mkdtempSync(join(tmpdir(), "tm-server-"));
  await start();
});
afterEach(async () => {
  await app.close();
  rmSync(dir, { recursive: true });
});

const post = (body: unknown) => fetch(`http://${host}/api/games`, {
  method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
});
const create = async (request: CreateGameRequest) => (await (await post(request)).json()) as CreateGameResponse;

/** A socket whose messages are read one at a time, in order. */
class Client {
  readonly #socket = new WebSocket(`ws://${host}/ws`);
  readonly #inbox: ServerMessage[] = [];
  #wake = () => {};
  readonly closed = new Promise<void>((resolve) => this.#socket.on("close", () => resolve()));

  constructor(...first: ClientMessage[]) {
    this.#socket.on("message", (data) => { this.#inbox.push(JSON.parse(data.toString())); this.#wake(); });
    this.#socket.on("open", () => first.forEach((message) => this.send(message)));
  }

  send(message: ClientMessage) {
    this.#socket.send(JSON.stringify(message));
  }

  async any(): Promise<ServerMessage> {
    while (!this.#inbox.length) await new Promise<void>((resolve) => { this.#wake = resolve; });
    return this.#inbox.shift()!;
  }

  async next<T extends ServerMessage["type"]>(type: T): Promise<Extract<ServerMessage, { type: T }>> {
    while (!this.#inbox.length) await new Promise<void>((resolve) => { this.#wake = resolve; });
    const message = this.#inbox.shift()!;
    expect(message.type).toBe(type);
    return message as Extract<ServerMessage, { type: T }>;
  }
}

describe("http", () => {
  it("answers the health check", async () => {
    expect(await (await fetch(`http://${host}/api/health`)).json()).toEqual({ ok: true });
  });

  it("creates a game and refuses bad requests", async () => {
    const good = await create({ playerCount: 2 });
    expect(new Set([...good.seatTokens, good.spectatorToken]).size).toBe(3);
    for (const body of [
      {}, { playerCount: 1 }, { playerCount: 6 }, { playerCount: 2.5 }, { playerCount: "2" },
      { playerCount: 2, config: { seed: -1 } }, { playerCount: 2, config: { setupMode: "odd" } },
      { playerCount: 2, config: { playerCount: 9 } }, { playerCount: 2, config: { modules: {} } },
    ]) {
      const response = await post(body);
      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({ error: expect.any(String) });
    }
  });

  it("limits how fast games are created", async () => {
    const statuses = [];
    for (let i = 0; i < 31; i++) statuses.push((await post({ playerCount: 2 })).status);
    expect(statuses.filter((status) => status === 200)).toHaveLength(30);
    expect(statuses[30]).toBe(429);
  });

  it("serves the built client only when it exists", async () => {
    expect((await fetch(`http://${host}/`)).status).toBe(404);
    await app.close();
    mkdirSync(join(dir, "dist"));
    writeFileSync(join(dir, "dist", "index.html"), "<p>table</p>");
    await start();
    expect(await (await fetch(`http://${host}/`)).text()).toBe("<p>table</p>");
    expect(await (await fetch(`http://${host}/game/abc`)).text()).toBe("<p>table</p>");
    expect((await fetch(`http://${host}/api/nope`)).status).toBe(404);
    expect((await fetch(`http://${host}/api/health`)).status).toBe(200);
  });
});

describe("websocket", () => {
  it("joins with seat tokens or the spectator token, and refuses a bad token", async () => {
    const { gameId, seatTokens, spectatorToken } = await create({ playerCount: 2 });

    const hotSeat = await new Client({ type: "join", gameId, tokens: seatTokens }).next("welcome");
    expect(hotSeat.seats).toEqual([0, 1]);
    expect(hotSeat.view.version).toBe(0);
    expect(hotSeat.view.legal.length).toBeGreaterThan(0);

    const spectator = new Client({ type: "join", gameId, tokens: [spectatorToken] });
    const welcome = await spectator.next("welcome");
    expect(welcome.seats).toEqual([]);
    expect(welcome.view.legal).toEqual([]);
    spectator.send({ type: "command", clientSeq: 1, command: hotSeat.view.legal[0] });
    expect(await spectator.next("reject")).toMatchObject({ clientSeq: 1, reason: "you do not control that seat" });

    const bad = new Client({ type: "join", gameId, tokens: ["bad"] });
    expect(await bad.next("reject")).toEqual({ type: "reject", reason: "unknown game or token" });
    await bad.closed;

    const early = new Client({ type: "command", clientSeq: 1, command: hotSeat.view.legal[0] });
    await early.next("reject");
    await early.closed;
  });

  it("broadcasts accepted commands, rejects bad ones, and ignores repeats", async () => {
    const { gameId, seatTokens } = await create({ playerCount: 2 });
    const a = new Client({ type: "join", gameId, tokens: [seatTokens[0]] });
    const b = new Client({ type: "join", gameId, tokens: [seatTokens[1]] });
    const [first] = (await a.next("welcome")).view.legal;
    expect((await b.next("welcome")).view.legal).toEqual([]);

    // Another seat's command, then an illegal one.
    b.send({ type: "command", clientSeq: 1, command: first });
    expect(await b.next("reject")).toEqual({ type: "reject", clientSeq: 1, reason: "you do not control that seat" });
    b.send({ type: "command", clientSeq: 2, command: { ...first, seat: 1 } });
    expect(await b.next("reject")).toEqual({ type: "reject", clientSeq: 2, reason: "not faction turn" });

    a.send({ type: "command", clientSeq: 1, command: first });
    const [toA, toB] = [await a.next("state"), await b.next("state")];
    expect(toA.view.version).toBe(1);
    expect(toA.command).toEqual(first);
    expect(toA.events.length).toBeGreaterThan(0);
    expect(toB.view.state).toEqual(toA.view.state);
    expect(toA.view.legal).toEqual([]);
    expect(toB.view.legal.length).toBeGreaterThan(0);
    expect(toB.view.legal.every((cmd) => cmd.seat === 1)).toBe(true);

    // The repeat gets no answer: the next message is the pong.
    a.send({ type: "command", clientSeq: 1, command: first });
    a.send({ type: "ping" });
    await a.next("pong");

    await app.close();
    await start();
    const { view } = await new Client({ type: "join", gameId, tokens: [seatTokens[1]] }).next("welcome");
    expect(view).toEqual(toB.view);
  });

  it("resets the table when both seats vote, and refuses a spectator's vote", async () => {
    const { gameId, seatTokens, spectatorToken } = await create({ playerCount: 2 });
    const a = new Client({ type: "join", gameId, tokens: [seatTokens[0]] });
    const b = new Client({ type: "join", gameId, tokens: [seatTokens[1]] });
    const watcher = new Client({ type: "join", gameId, tokens: [spectatorToken] });
    const [first] = (await a.next("welcome")).view.legal;
    await b.next("welcome");
    await watcher.next("welcome");
    a.send({ type: "command", clientSeq: 1, command: first });
    for (const client of [a, b, watcher]) expect((await client.next("state")).view.version).toBe(1);

    watcher.send({ type: "reset", vote: true });
    expect(await watcher.next("reject")).toEqual({ type: "reject", reason: "spectators cannot vote" });
    a.send({ type: "reset", vote: true });
    for (const client of [a, b, watcher]) expect((await client.next("reset")).view).toMatchObject({ version: 1, resetVotes: [0] });
    b.send({ type: "reset", vote: true });
    for (const client of [a, b, watcher]) expect((await client.next("reset")).view).toMatchObject({ version: 0, resetVotes: [] });
    // The new game takes commands.
    a.send({ type: "command", clientSeq: 2, command: first });
    expect((await b.next("state")).view.version).toBe(1);
  });

  it("stays up through hostile messages and a damaged save", async () => {
    const good = await create({ playerCount: 2 });
    const broken = await create({ playerCount: 2 });
    const db = new DatabaseSync(join(dir, "games.sqlite"));
    db.prepare("UPDATE games SET snapshot = ? WHERE id = ?").run("{not json", broken.gameId);
    db.close();

    const damaged = new Client({ type: "join", gameId: broken.gameId, tokens: broken.seatTokens });
    expect(await damaged.next("reject")).toEqual({ type: "reject", reason: "saved game is damaged" });
    await damaged.closed;

    const raw = ["", "null", "[]", "{", "\u0000", '{"type":"join"}', '{"type":"join","gameId":"\u0000","tokens":[""]}',
      '{"type":"command","clientSeq":1}', '{"type":"command","clientSeq":1,"command":{"type":"pass","seat":{}}}',
      '{"type":"join","gameId":"__proto__","tokens":["x"]}'];
    for (const text of raw) {
      const socket = new WebSocket(`ws://${host}/ws`);
      await new Promise((resolve) => socket.on("open", resolve));
      socket.send(text);
      await new Promise((resolve) => socket.on("close", resolve));
    }

    // A joined socket may send anything too, and the other game still plays.
    const player = new Client({ type: "join", gameId: good.gameId, tokens: good.seatTokens });
    const { view } = await player.next("welcome");
    for (const command of [null, 7, "pass", [], { type: "pass" }, { type: "upgrade", seat: 0, hex: "constructor", to: "__proto__" }]) {
      player.send({ type: "command", clientSeq: 1 + raw.length, command } as unknown as ClientMessage);
    }
    player.send({ type: "command", clientSeq: 99, command: view.legal[0] });
    let message: ServerMessage;
    do message = await player.any(); while (message.type === "reject");
    expect(message).toMatchObject({ type: "state", view: { version: 1 } });
    expect((await fetch(`http://${host}/api/health`)).status).toBe(200);
  });

  it("refuses a foreign origin", async () => {
    const outcome = (origin: string) => new Promise<string>((resolve) => {
      const socket = new WebSocket(`ws://${host}/ws`, { origin });
      socket.on("open", () => { socket.close(); resolve("open"); });
      socket.on("error", (error) => resolve(error.message));
    });
    expect(await outcome("http://evil.example")).toContain("403");
    expect(await outcome("null")).toContain("403");
    expect(await outcome(`http://${host}`)).toBe("open");
    expect(await outcome("http://localhost:5173")).toBe("open");
  });

  it("plays a full game to the end", async () => {
    const { gameId, seatTokens } = await create({ playerCount: 2, config: { seed: 1 } });
    const clients = seatTokens.map((token) => new Client({ type: "join", gameId, tokens: [token] }));
    let views = await Promise.all(clients.map(async (client) => (await client.next("welcome")).view));
    let steps = 0;
    while (views[0].state.phase !== "over" && steps < 1000) {
      const seat = views.findIndex((view) => view.legal.length > 0);
      clients[seat].send({ type: "command", clientSeq: ++steps, command: views[seat].legal[0] });
      views = await Promise.all(clients.map(async (client) => (await client.next("state")).view));
    }
    expect(views[0].state.phase).toBe("over");
    expect(views[0].version).toBe(steps);
    expect(views[0].winners.length).toBeGreaterThan(0);
    expect(views[1].winners).toEqual(views[0].winners);
  }, 30_000);
});
