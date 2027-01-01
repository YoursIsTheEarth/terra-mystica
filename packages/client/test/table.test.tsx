// @vitest-environment jsdom
import { apply, createGame, defaultConfig, legalCommands, readyGame, winners, type GameState } from "@terra-mystica/engine";
import type { TableView } from "@terra-mystica/protocol";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { Table } from "../src/Table";

afterEach(cleanup);

function show(state: GameState, seats = [0, 1], change: Partial<TableView> = {}) {
  const onCommand = vi.fn();
  const legal = legalCommands(state).filter((cmd) => seats.includes(cmd.seat));
  const view: TableView = { gameId: "g1", names: ["Ann", "Bob"], version: 1, state, legal, winners: winners(state), ...change };
  render(<Table view={view} seats={seats} connected onCommand={onCommand} />);
  return { onCommand, legal, tray: within(screen.getByRole("region", { name: "Commands" })) };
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
