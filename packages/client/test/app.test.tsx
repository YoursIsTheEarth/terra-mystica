// @vitest-environment jsdom
import { createGame, defaultConfig, legalCommands } from "@terra-mystica/engine";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { App } from "../src/App";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

test("creates a game, lists the links, plays hot-seat, and shows a dismissible reject", async () => {
  const sockets: Array<{ sent: string[]; onopen?: () => void; onmessage?: (event: { data: string }) => void }> = [];
  vi.stubGlobal("WebSocket", class {
    sent: string[] = [];
    constructor() { sockets.push(this); }
    send(data: string) { this.sent.push(data); }
    close() {}
  });
  const fetchMock = vi.fn(async (_url: string, _init: RequestInit) => Response.json({ gameId: "g1", seatTokens: ["t0", "t1"], spectatorToken: "watch" }));
  vi.stubGlobal("fetch", fetchMock);

  render(<App />);
  fireEvent.change(screen.getByLabelText("Seat 1"), { target: { value: "Ann" } });
  fireEvent.click(screen.getByRole("button", { name: "Create game" }));
  const hotSeat = await screen.findByRole("button", { name: "Play hot-seat in this browser" });
  expect(fetchMock.mock.calls[0][0]).toBe("/api/games");
  expect(JSON.parse(fetchMock.mock.calls[0][1].body as string)).toEqual({ playerCount: 2, config: { setupMode: "variable" }, names: ["Ann", "Player 2"] });
  expect(screen.getAllByRole("link").map((link) => new URL((link as HTMLAnchorElement).href).hash)).toEqual(["#/game/g1/t0", "#/game/g1/t1", "#/game/g1/watch"]);

  fireEvent.click(hotSeat);
  await screen.findByText("Connecting…");
  const socket = sockets.at(-1)!;
  const state = createGame(defaultConfig(2));
  act(() => {
    socket.onopen!();
    const view = { gameId: "g1", names: ["Ann", "Player 2"], version: 0, state, legal: legalCommands(state), winners: [], resetVotes: [] };
    socket.onmessage!({ data: JSON.stringify({ type: "welcome", seats: [0, 1], view }) });
  });
  expect(JSON.parse(socket.sent[0])).toEqual({ type: "join", gameId: "g1", tokens: ["t0", "t1"] });
  expect(screen.getByRole("button", { name: "Witches (forest)" })).toBeTruthy();

  act(() => socket.onmessage!({ data: JSON.stringify({ type: "reject", clientSeq: 1, reason: "faction taken" }) }));
  expect(screen.getByRole("alert").textContent).toContain("faction taken");
  fireEvent.click(screen.getByRole("button", { name: "Dismiss" }));
  expect(screen.queryByRole("alert")).toBeNull();
});
