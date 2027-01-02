import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { tileTooltip } from "../src/art/tooltips";

test("tile tooltips come from the approved tooltip file", () => {
  expect(tileTooltip("SCORE1")).toContain("2 VP per spade");
  expect(tileTooltip("BON3")).toContain("6 coins");
  expect(tileTooltip("FAV5")).toContain("towns need power 6");
  expect(tileTooltip("coins")).toContain("6 coins");
});

test("the approved sprites are in the client assets", () => {
  const terrain = readFileSync(new URL("../public/art/sprite/terra-mystica-sprite.svg", import.meta.url), "utf8");
  const pieces = readFileSync(new URL("../public/art/sprite/terra-mystica-pieces-sprite.svg", import.meta.url), "utf8");
  expect(terrain).toContain('id="terrain-forest"');
  expect(pieces).toContain('id="board-power-bowls"');
  expect(readFileSync(new URL("../public/art/sprite/symbols/faction-board-witches.svg", import.meta.url), "utf8")).toContain("Witches");
});
