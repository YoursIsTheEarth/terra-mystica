// @vitest-environment jsdom
import { beforeEach, expect, test } from "vitest";
import { joinLink, readRoute, storeTokens } from "../src/route";

beforeEach(() => {
  sessionStorage.clear();
  location.hash = "";
});

test("a join link keeps the token in the fragment only", () => {
  const url = new URL(joinLink("g1", "secret"));
  expect(url.hash).toBe("#/game/g1/secret");
  expect(url.search).toBe("");
});

test("reading a join link stores the token and removes it from the address bar", () => {
  location.hash = "#/game/g1/secret";
  expect(readRoute()).toEqual({ gameId: "g1", tokens: ["secret"] });
  expect(location.href).not.toContain("secret");
  expect(readRoute()).toEqual({ gameId: "g1", tokens: ["secret"] });
});

test("hot-seat tokens come from sessionStorage, and other fragments show the lobby", () => {
  expect(readRoute()).toBeNull();
  storeTokens("g2", ["a", "b"]);
  location.hash = "#/game/g2";
  expect(readRoute()).toEqual({ gameId: "g2", tokens: ["a", "b"] });
});
