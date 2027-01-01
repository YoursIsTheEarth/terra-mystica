import { existsSync } from "node:fs";
import type { IncomingMessage } from "node:http";
import fastifyStatic from "@fastify/static";
import { API_PREFIX, WS_PATH, type ClientMessage, type CreateGameRequest, type CreateGameResponse, type ErrorResponse, type ServerMessage } from "@terra-mystica/protocol";
import Fastify, { type FastifyError } from "fastify";
import { WebSocketServer, type WebSocket } from "ws";
import { DamagedGame, Games } from "./games.js";

const GAMES_PER_MINUTE = 30;
const PING_INTERVAL_MS = 30_000;
export const DEV_ORIGINS = ["http://localhost:5173", "http://127.0.0.1:5173"];

const bool = { type: "boolean" };
const createGameSchema = {
  type: "object",
  required: ["playerCount"],
  additionalProperties: false,
  properties: {
    playerCount: { type: "integer", minimum: 2, maximum: 5 },
    names: { type: "array", maxItems: 5, items: { type: "string", maxLength: 40 } },
    config: {
      type: "object",
      additionalProperties: false,
      properties: {
        seed: { type: "integer", minimum: 0, maximum: 2 ** 32 - 1 },
        startingVp: { enum: ["current-rulebook", "original-2012"] },
        setupMode: { enum: ["variable", "intro"] },
        finalConversion: { enum: ["auto", "manual"] },
        spadeReward: { enum: ["used", "gained"] },
        modules: {
          type: "object",
          required: ["templeScoring", "shippingBonus", "promoTowns"],
          additionalProperties: false,
          properties: { templeScoring: bool, shippingBonus: bool, promoTowns: bool },
        },
      },
    },
  },
};

/** A socket that has joined a game. */
interface Member {
  gameId: string;
  seats: number[];
  lastSeq: number;
}

export interface ServerOptions {
  dataPath: string;
  /** Browser origins allowed to open a WebSocket besides the server's own. */
  allowedOrigins?: string[];
  /** Built client to serve. Skipped when the directory does not exist. */
  clientDist?: string;
}

export function buildServer({ dataPath, allowedOrigins = DEV_ORIGINS, clientDist }: ServerOptions) {
  const games = new Games(dataPath);
  const app = Fastify({ ajv: { customOptions: { coerceTypes: false, removeAdditional: false } } });

  app.setErrorHandler<FastifyError>((error, _request, reply) => {
    const status = error.statusCode ?? 500;
    if (status >= 500) console.error(error);
    const body: ErrorResponse = { error: status >= 500 ? "internal error" : error.message };
    return reply.code(status).send(body);
  });

  app.get(`${API_PREFIX}/health`, () => ({ ok: true }));

  const created = new Map<string, number>();
  let windowStart = 0;
  app.post<{ Body: CreateGameRequest; Reply: CreateGameResponse | ErrorResponse }>(`${API_PREFIX}/games`, { schema: { body: createGameSchema } }, async (request, reply) => {
    if (Date.now() - windowStart > 60_000) {
      created.clear();
      windowStart = Date.now();
    }
    const count = (created.get(request.ip) ?? 0) + 1;
    if (count > GAMES_PER_MINUTE) return reply.code(429).send({ error: "too many games created, try again in a minute" });
    created.set(request.ip, count);
    return games.create(request.body);
  });

  const serveClient = clientDist !== undefined && existsSync(clientDist);
  if (serveClient) app.register(fastifyStatic, { root: clientDist });
  app.setNotFoundHandler((request, reply) => {
    if (serveClient && request.method === "GET" && !/^\/(api|ws)([/?]|$)/.test(request.url)) return reply.sendFile("index.html");
    return reply.code(404).send({ error: "not found" });
  });

  // ---- WebSocket ----

  const originAllowed = (request: IncomingMessage) => {
    const { origin, host } = request.headers;
    if (origin === undefined || allowedOrigins.includes(origin)) return true;
    return URL.canParse(origin) && new URL(origin).host === host;
  };
  const sockets = new WebSocketServer({
    server: app.server, path: WS_PATH, maxPayload: 64 * 1024,
    verifyClient: ({ req }, done) => done(originAllowed(req), 403),
  });
  const members = new Map<WebSocket, Member>();
  const alive = new WeakSet<WebSocket>();

  const send = (socket: WebSocket, message: ServerMessage) => {
    if (socket.readyState === socket.OPEN) socket.send(JSON.stringify(message));
  };

  /** Nothing a client sends, and no damaged save, may take the process down: every other game depends on it. */
  function receive(socket: WebSocket, data: string) {
    try {
      handle(socket, data);
    } catch (error) {
      if (!(error instanceof DamagedGame)) console.error(error);
      send(socket, { type: "reject", reason: error instanceof DamagedGame ? error.message : "internal error" });
      if (!members.has(socket)) socket.close();
    }
  }

  function handle(socket: WebSocket, data: string) {
    const message = parseMessage(data);
    if (message?.type === "ping") return send(socket, { type: "pong" });

    const member = members.get(socket);
    if (!member) {
      const seats = message?.type === "join" ? games.join(message.gameId, message.tokens) : null;
      if (message?.type !== "join" || !seats) {
        send(socket, { type: "reject", reason: message?.type === "join" ? "unknown game or token" : "join first" });
        return socket.close();
      }
      members.set(socket, { gameId: message.gameId, seats, lastSeq: -Infinity });
      return send(socket, { type: "welcome", seats, view: games.view(message.gameId, seats) });
    }

    if (message?.type === "reset") {
      if (!member.seats.length) return send(socket, { type: "reject", reason: "spectators cannot vote" });
      games.voteReset(member.gameId, member.seats, message.vote);
      for (const [other, { gameId, seats }] of members) {
        if (gameId === member.gameId) send(other, { type: "reset", view: games.view(gameId, seats) });
      }
      return;
    }
    if (message?.type !== "command") return send(socket, { type: "reject", reason: message ? "already joined" : "malformed message" });
    const { clientSeq } = message;
    if (clientSeq <= member.lastSeq) return;
    member.lastSeq = clientSeq;
    const result = games.submit(member.gameId, member.seats, message.command);
    if (!result.ok) return send(socket, { type: "reject", clientSeq, reason: result.reason });
    for (const [other, { gameId, seats }] of members) {
      if (gameId === member.gameId) send(other, { type: "state", view: games.view(gameId, seats), command: result.command, events: result.events });
    }
  }

  sockets.on("connection", (socket) => {
    alive.add(socket);
    socket.on("pong", () => alive.add(socket));
    socket.on("message", (data) => receive(socket, data.toString()));
    socket.on("close", () => members.delete(socket));
    // A protocol error, such as an oversized message, also closes the socket.
    socket.on("error", (error) => console.error("socket error:", error.message));
  });

  const heartbeat = setInterval(() => {
    for (const socket of sockets.clients) {
      if (!alive.delete(socket)) socket.terminate();
      else socket.ping();
    }
  }, PING_INTERVAL_MS);

  app.addHook("preClose", async () => {
    clearInterval(heartbeat);
    for (const socket of sockets.clients) socket.terminate();
    sockets.close();
  });
  app.addHook("onClose", async () => games.close());

  return app;
}

/** Null unless the message has the shape of a `ClientMessage`. The command itself is checked by `Games.submit`. */
function parseMessage(data: string): ClientMessage | null {
  let message;
  try {
    message = JSON.parse(data);
  } catch {
    return null;
  }
  switch (message?.type) {
    case "ping":
      return message;
    case "join":
      return typeof message.gameId === "string" && Array.isArray(message.tokens) && message.tokens.every((token: unknown) => typeof token === "string") ? message : null;
    case "reset":
      return typeof message.vote === "boolean" ? message : null;
    case "command":
      return Number.isInteger(message.clientSeq) ? message : null;
    default:
      return null;
  }
}
