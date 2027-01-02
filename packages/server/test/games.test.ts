import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { DamagedGame, Games } from "../src/games.js";

let dir: string;
let path: string;
let games: Games;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "tm-games-"));
  path = join(dir, "games.sqlite");
  games = new Games(path);
});
afterEach(() => {
  games.close();
  rmSync(dir, { recursive: true });
});

const BOTH = [0, 1];

/** Plays the first legal command `steps` times. */
function play(gameId: string, steps: number) {
  for (let i = 0; i < steps; i++) expect(games.submit(gameId, BOTH, games.view(gameId, BOTH).legal[0]).ok).toBe(true);
}

describe("games", () => {
  it("creates distinct tokens and stores only their hashes", () => {
    const { gameId, seatTokens, spectatorToken } = games.create({ playerCount: 3, names: ["Ada", " "] });
    const tokens = [...seatTokens, spectatorToken];
    expect(seatTokens).toHaveLength(3);
    expect(new Set(tokens).size).toBe(4);
    for (const token of tokens) expect(Buffer.from(token, "base64url")).toHaveLength(32);
    expect(games.view(gameId, []).names).toEqual(["Ada", "Player 2", "Player 3"]);

    const db = new DatabaseSync(path);
    const row = JSON.stringify(db.prepare("SELECT * FROM games").get());
    db.close();
    for (const token of tokens) expect(row).not.toContain(token);
  });

  it("resolves tokens to seats", () => {
    const { gameId, seatTokens, spectatorToken } = games.create({ playerCount: 3 });
    expect(games.join(gameId, [seatTokens[1]])).toEqual([1]);
    expect(games.join(gameId, [seatTokens[2], seatTokens[0]])).toEqual([0, 2]);
    expect(games.join(gameId, [spectatorToken])).toEqual([]);
    expect(games.join(gameId, ["bad"])).toBeNull();
    expect(games.join(gameId, [])).toBeNull();
    expect(games.join("nope", [seatTokens[0]])).toBeNull();
    const other = games.create({ playerCount: 2 });
    expect(games.join(other.gameId, [seatTokens[0]])).toBeNull();
  });

  it("refuses commands that are malformed, illegal, or for another seat", () => {
    const { gameId } = games.create({ playerCount: 2, config: { setupMode: "intro" } });
    play(gameId, 2);
    const before = structuredClone(games.view(gameId, BOTH));
    const seat = before.state.activeSeat;
    const reason = (command: unknown, seats = BOTH) => {
      const result = games.submit(gameId, seats, command);
      return result.ok ? "accepted" : result.reason;
    };
    expect(reason({ type: "pass", seat, card: before.state.bonusRow[0] }, [1 - seat])).toBe("you do not control that seat");
    expect(reason({ type: "endTurn", seat })).toBe("action required");
    for (const command of [
      null, "pass", { type: "toString", seat }, { type: "endTurn" }, { type: "endTurn", seat, extra: 1 },
      { type: "sendPriest", seat, cult: "fire", steps: 9 },
      { type: "convert", seat, from: "nothing", to: "coin" },
      { type: "powerAction", seat, action: "constructor" },
      { type: "transform", seat, hex: "constructor", to: "forest" },
    ]) expect(reason(command)).toBe("malformed command");
    expect(games.view(gameId, BOTH)).toEqual(before);
    expect(games.rebuild(gameId)).toEqual(before.state);
  });

  it("changes nothing in memory when saving fails", () => {
    const { gameId } = games.create({ playerCount: 2 });
    const before = structuredClone(games.view(gameId, BOTH));
    const db = new DatabaseSync(path);
    db.exec("CREATE TRIGGER fail BEFORE UPDATE ON games BEGIN SELECT RAISE(ABORT, 'disk trouble'); END");
    expect(() => games.submit(gameId, BOTH, before.legal[0])).toThrow("disk trouble");
    expect(games.view(gameId, BOTH)).toEqual(before);
    db.exec("DROP TRIGGER fail");
    db.close();
    play(gameId, 1);
    expect(games.view(gameId, BOTH).version).toBe(1);
  });

  it.each([
    ["a snapshot that differs from the log", "UPDATE games SET snapshot = replace(snapshot, '\"round\":0', '\"round\":3')"],
    ["a snapshot that is not JSON", "UPDATE games SET snapshot = 'x'"],
    ["a missing logged command", "DELETE FROM commands WHERE idx = 2"],
    ["a truncated log", "DELETE FROM commands WHERE idx = 5"],
    ["an altered logged command", "UPDATE commands SET command = (SELECT command FROM commands WHERE idx = 0) WHERE idx = 3"],
    ["a version that disagrees with the log", "UPDATE games SET version = 9"],
  ])("refuses to load %s, and leaves other games alone", (_name, damage) => {
    const { gameId, seatTokens } = games.create({ playerCount: 2, config: { seed: 7 } });
    const other = games.create({ playerCount: 2, config: { seed: 8 } });
    play(gameId, 6);
    games.close();
    const db = new DatabaseSync(path);
    expect(db.prepare(`${damage} ${damage.includes("WHERE") ? "AND" : "WHERE"} ${damage.startsWith("UPDATE games") ? "id" : "game_id"} = ?`).run(gameId).changes).toBe(1);
    db.close();
    games = new Games(path);
    expect(() => games.join(gameId, seatTokens)).toThrow(DamagedGame);
    expect(() => games.view(gameId, BOTH)).toThrow("saved game is damaged");
    expect(games.join(other.gameId, other.seatTokens)).toEqual(BOTH);
    play(other.gameId, 3);
  });

  it("survives a restart, and the log rebuilds the snapshot", () => {
    const { gameId, seatTokens } = games.create({ playerCount: 2, config: { seed: 7 } });
    play(gameId, 15);
    const before = games.view(gameId, BOTH);
    games.close();
    games = new Games(path);
    const after = games.view(gameId, BOTH);
    expect(after.version).toBe(15);
    expect(after).toEqual(before);
    expect(games.rebuild(gameId)).toEqual(after.state);
    expect(games.join(gameId, [seatTokens[1]])).toEqual([1]);
    play(gameId, 1);
    expect(games.view(gameId, BOTH).version).toBe(16);
  });

  it("resets a running game only when every seat has voted, and keeps the tokens", () => {
    const { gameId, seatTokens } = games.create({ playerCount: 2, config: { seed: 7, setupMode: "intro" } });
    play(gameId, 6);
    games.voteReset(gameId, [0], true);
    expect(games.view(gameId, BOTH)).toMatchObject({ version: 6, resetVotes: [0] });
    games.voteReset(gameId, [0], false);
    games.voteReset(gameId, [1], true);
    expect(games.view(gameId, BOTH)).toMatchObject({ version: 6, resetVotes: [1] });

    games.voteReset(gameId, [0], true);
    const fresh = games.view(gameId, BOTH);
    expect(fresh).toMatchObject({ version: 0, resetVotes: [] });
    expect(games.join(gameId, [seatTokens[1]])).toEqual([1]);

    // The reset is saved: the old log is gone, and play continues after a restart.
    play(gameId, 3);
    games.close();
    games = new Games(path);
    expect(games.view(gameId, BOTH).version).toBe(3);
    expect(games.rebuild(gameId)).toEqual(games.view(gameId, BOTH).state);
  });

  it("resets a finished game on one vote, with a new random setup", () => {
    const { gameId } = games.create({ playerCount: 2, config: { seed: 7 } });
    const before = games.view(gameId, BOTH).state;
    while (games.view(gameId, BOTH).state.phase !== "over") play(gameId, 1);
    games.voteReset(gameId, [1], true);
    const after = games.view(gameId, BOTH);
    expect(after).toMatchObject({ version: 0, resetVotes: [], winners: [] });
    expect(after.state.phase).toBe(before.phase);
    expect(after.state).not.toEqual(before);
  });
});
