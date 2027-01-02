// @vitest-environment jsdom
import { apply, createGame, defaultConfig, legalCommands, readyGame, winners, type GameState } from "@terra-mystica/engine";
import type { TableView } from "@terra-mystica/protocol";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { Table } from "../src/Table";

afterEach(cleanup);

function show(state: GameState, seats = [0, 1], change: Partial<TableView> = {}) {
  const onCommand = vi.fn();
  const onReset = vi.fn();
  const legal = legalCommands(state).filter((cmd) => seats.includes(cmd.seat));
  const view: TableView = { gameId: "g1", names: ["Ann", "Bob"], version: 1, state, legal, winners: winners(state), resetVotes: [], ...change };
  render(<Table view={view} seats={seats} connected onCommand={onCommand} onReset={onReset} />);
  return { onCommand, onReset, legal, tray: within(screen.getByRole("region", { name: "Commands" })) };
}

const highlighted = () => [...document.querySelectorAll(".hex.target")].map((hex) => hex.getAttribute("data-hex")).sort();

test("a tray control highlights exactly its legal hexes, and clicking one sends that command", () => {
  const state = readyGame(["witches", "nomads"]);
  const { onCommand, legal, tray } = show(state);
  expect(highlighted()).toEqual([]);

  fireEvent.click(tray.getByRole("button", { name: "To trading house" }));
  const upgrades = legal.filter((cmd) => cmd.type === "upgrade");
  expect(upgrades.length).toBeGreaterThan(0);
  expect(highlighted()).toEqual(upgrades.map((cmd) => cmd.hex).sort());
  expect(onCommand).not.toHaveBeenCalled();

  fireEvent.click(screen.getByRole("button", { name: `Hex ${upgrades[0].hex}` }));
  expect(onCommand.mock.calls).toEqual([[upgrades[0]]]);
  expect(highlighted()).toEqual([]);
});

test("a hex shared by several commands offers the choice", () => {
  const { onCommand, tray } = show(readyGame(["witches", "nomads"]), [0], {
    legal: [
      { type: "transform", seat: 0, hex: "E9", to: "forest" },
      { type: "transform", seat: 0, hex: "E9", to: "lakes" },
    ],
  });
  fireEvent.click(tray.getByRole("button", { name: "Transform a hex" }));
  fireEvent.click(screen.getByRole("button", { name: "Hex E9" }));
  expect(onCommand).not.toHaveBeenCalled();
  fireEvent.click(tray.getByRole("button", { name: "Transform E9 to lakes" }));
  expect(onCommand).toHaveBeenCalledWith({ type: "transform", seat: 0, hex: "E9", to: "lakes" });
});

test("a highlighted hex can be picked with the keyboard", () => {
  const { onCommand, tray } = show(readyGame(["witches", "nomads"]), [0], {
    legal: [{ type: "build", seat: 0, hex: "E9" }],
  });
  fireEvent.click(tray.getByRole("button", { name: "Dwelling" }));
  const hex = screen.getByRole("button", { name: "Hex E9" });
  expect(hex.getAttribute("tabindex")).toBe("0");
  fireEvent.keyDown(hex, { key: "a" });
  expect(onCommand).not.toHaveBeenCalled();
  fireEvent.keyDown(hex, { key: "Enter" });
  expect(onCommand).toHaveBeenCalledWith({ type: "build", seat: 0, hex: "E9" });
});

test("Escape cancels a selection, and passing asks for confirmation with the button focused", () => {
  const { onCommand, legal, tray } = show(readyGame(["witches", "nomads"]));
  fireEvent.click(tray.getByRole("button", { name: "To trading house" }));
  fireEvent.keyDown(window, { key: "Escape" });
  expect(highlighted()).toEqual([]);

  fireEvent.click(tray.getAllByRole("button", { name: /^Pass, take/ })[0]);
  expect(onCommand).not.toHaveBeenCalled();
  const confirm = tray.getByRole("button", { name: /^Confirm/ });
  expect(document.activeElement).toBe(confirm);
  fireEvent.click(confirm);
  expect(onCommand).toHaveBeenCalledWith(legal.find((cmd) => cmd.type === "pass"));
});

test("the hot-seat tray follows a leech decision to the other seat", () => {
  const state = readyGame(["witches", "nomads"]);
  state.activeSeat = 0;
  state.pending = { kind: "leech", queue: [{ seat: 1, power: 2 }], builder: 0, accepted: false, favors: 0 };
  const { onCommand, tray } = show(state);
  expect(tray.getByRole("heading").textContent).toMatch(/^Bob \(Nomads\): accept or decline up to 2 power/);
  fireEvent.click(tray.getByRole("button", { name: "Accept power" }));
  expect(onCommand).toHaveBeenCalledWith({ type: "leech", seat: 1, accept: true });
});

test("a spectator sees who is being waited for and gets no controls", () => {
  const { tray } = show(createGame(defaultConfig(2)), []);
  expect(tray.queryAllByRole("button")).toEqual([]);
  expect(tray.getByText("Waiting for Ann to choose a faction.")).toBeTruthy();
});

test("the finished game shows final points and the winner", () => {
  let state = readyGame(["witches", "nomads"]);
  while (state.phase !== "over") {
    const legal = legalCommands(state);
    state = apply(state, legal.find((cmd) => cmd.type === "pass") ?? legal[legal.length - 1]).state;
  }
  show(state);
  const panel = within(screen.getByRole("region", { name: "Game over" }));
  const best = Math.max(...state.players.map((player) => player.vp));
  expect(panel.getByRole("heading").textContent).toMatch(/Winners?: /);
  expect(panel.getAllByRole("listitem")[0].textContent).toContain(`${best} VP`);
});

test("one seat of two votes to reset without a prompt, and can withdraw the vote", () => {
  const confirm = vi.spyOn(window, "confirm");
  const { onReset } = show(readyGame(["witches", "nomads"]), [0]);
  fireEvent.click(screen.getByRole("button", { name: "Vote to reset the game" }));
  expect(onReset.mock.calls).toEqual([[true]]);
  expect(confirm).not.toHaveBeenCalled();
  cleanup();

  const voted = show(readyGame(["witches", "nomads"]), [0], { resetVotes: [0] });
  expect(screen.getByText(/Reset votes 1 of 2: Ann/)).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Withdraw reset vote" }));
  expect(voted.onReset.mock.calls).toEqual([[false]]);
});

test("a vote that would reset the table asks first", () => {
  const confirm = vi.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValue(true);
  // Bob has voted, so Ann's vote is the last one. A hot-seat browser holding every seat is in the same position.
  const { onReset } = show(readyGame(["witches", "nomads"]), [0], { resetVotes: [1] });
  fireEvent.click(screen.getByRole("button", { name: "Vote to reset the game" }));
  expect(onReset).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Vote to reset the game" }));
  expect(onReset.mock.calls).toEqual([[true]]);
  expect(confirm).toHaveBeenCalledTimes(2);
});

test("a finished game offers a new game to players, and spectators get no reset control", () => {
  vi.spyOn(window, "confirm").mockReturnValue(true);
  const state = { ...readyGame(["witches", "nomads"]), phase: "over" as const };
  const { onReset } = show(state, [1]);
  fireEvent.click(screen.getByRole("button", { name: "Start a new game at this table" }));
  expect(onReset.mock.calls).toEqual([[true]]);
  cleanup();

  show(state, []);
  expect(screen.queryByRole("button", { name: /new game|reset/i })).toBeNull();
  cleanup();
  show(readyGame(["witches", "nomads"]), []);
  expect(screen.queryByRole("button", { name: /new game|reset/i })).toBeNull();
});

test("the map draws a piece on built hexes and terrain art on empty ones, and a board shows its faction board", () => {
  const state = readyGame(["witches", "nomads"]);
  show(state);
  const built = Object.entries(state.hexes).filter(([, hex]) => hex.building).map(([id]) => id);
  for (const id of Object.keys(state.hexes)) {
    const hex = document.querySelector(`[data-hex="${id}"]`)!;
    expect(Boolean(hex.querySelector(".piece")), id).toBe(built.includes(id));
    const river = state.hexes[id].terrain === "river";
    expect(Boolean(hex.querySelector(river ? "polygon.river" : "use")), id).toBe(true);
  }
  const board = within(screen.getByRole("article", { name: "Ann" }));
  expect(board.getByLabelText(`Power bowls I / II / III: ${state.players[0].bowls.join(" / ")}`)).toBeTruthy();
});

test("tile art fills its own box, and cult markers sit on the cult board", () => {
  const state = readyGame(["witches", "nomads"]);
  show(state);
  const shared = screen.getByRole("complementary", { name: "Shared boards" });
  // A <use> without its own box shows only a quarter of the symbol.
  const tiles = [...shared.querySelectorAll(".tile-row svg")];
  expect(tiles.length).toBe(state.scoreTiles.length + state.bonusRow.length + Object.keys(state.townPool).length + Object.keys(state.favorPool).length);
  for (const svg of tiles) {
    const use = svg.querySelector("use")!;
    expect(["x", "y", "width", "height"].map((name) => use.getAttribute(name)).join(" ")).toBe(svg.getAttribute("viewBox"));
  }
  const board = within(screen.getByRole("group", { name: "Cult tracks" }));
  for (const player of state.players) expect(board.getByRole("img", { name: `${player.seat ? "Bob" : "Ann"} (${player.seat ? "Nomads" : "Witches"}): Fire ${player.cults.fire}` })).toBeTruthy();
});
