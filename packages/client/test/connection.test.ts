// @vitest-environment jsdom
import type { ServerMessage } from "@terra-mystica/protocol";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { connect } from "../src/connection";

class FakeSocket {
  static OPEN = 1;
  static all: FakeSocket[] = [];
  readyState = 1;
  sent: unknown[] = [];
  onopen?: () => void;
  onmessage?: (event: { data: string }) => void;
  onclose?: () => void;
  constructor(readonly url: string) { FakeSocket.all.push(this); }
  send(data: string) { this.sent.push(JSON.parse(data)); }
  close() { this.readyState = 3; this.onclose?.(); }
  receive(message: ServerMessage) { this.onmessage?.({ data: JSON.stringify(message) }); }
}

const welcome = { type: "welcome", seats: [0], view: {} } as unknown as ServerMessage;
const handlers = { onStatus: vi.fn(), onSeats: vi.fn(), onView: vi.fn(), onReject: vi.fn() };
const command = { type: "endTurn", seat: 0 } as const;

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("WebSocket", FakeSocket);
  FakeSocket.all = [];
  vi.clearAllMocks();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test("joins with the tokens in the message, numbers commands, and pings every 25 s", () => {
  const connection = connect("g1", ["secret"], handlers);
  const [socket] = FakeSocket.all;
  expect(socket.url).not.toContain("secret");
  socket.onopen!();
  socket.receive(welcome);
  connection.send(command);
  connection.send(command);
  connection.reset(true);
  socket.receive({ type: "reset", view: { version: 0 } } as unknown as ServerMessage);
  expect(handlers.onView).toHaveBeenLastCalledWith({ version: 0 });
  vi.advanceTimersByTime(25_000);
  expect(socket.sent).toEqual([
    { type: "join", gameId: "g1", tokens: ["secret"] },
    { type: "command", clientSeq: 1, command },
    { type: "command", clientSeq: 2, command },
    { type: "reset", vote: true },
    { type: "ping" },
  ]);
  connection.stop();
});

test("reconnects with growing delays and joins again", () => {
  const connection = connect("g1", ["secret"], handlers);
  FakeSocket.all[0].close();
  vi.advanceTimersByTime(500);
  expect(FakeSocket.all).toHaveLength(2);
  FakeSocket.all[1].close();
  vi.advanceTimersByTime(500);
  expect(FakeSocket.all).toHaveLength(2);
  vi.advanceTimersByTime(500);
  expect(FakeSocket.all).toHaveLength(3);
  FakeSocket.all[2].onopen!();
  expect(FakeSocket.all[2].sent).toEqual([{ type: "join", gameId: "g1", tokens: ["secret"] }]);
  connection.stop();
  vi.advanceTimersByTime(60_000);
  expect(FakeSocket.all).toHaveLength(3);
});

test("a refused join is final, but a refused command keeps the connection", () => {
  const connection = connect("g1", ["ok"], handlers);
  FakeSocket.all[0].receive(welcome);
  FakeSocket.all[0].receive({ type: "reject", clientSeq: 1, reason: "not your turn" });
  expect(handlers.onReject).toHaveBeenLastCalledWith("not your turn");
  expect(handlers.onStatus).toHaveBeenLastCalledWith("open");
  connection.stop();

  connect("g1", ["bad"], handlers);
  FakeSocket.all[1].receive({ type: "reject", reason: "unknown token" });
  expect(handlers.onStatus).toHaveBeenLastCalledWith("refused");
  vi.advanceTimersByTime(60_000);
  expect(FakeSocket.all).toHaveLength(2);
});
