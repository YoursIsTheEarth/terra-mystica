import { neighbors } from "@terra-mystica/engine";
import { expect, test } from "vitest";
import { HEX_SIZE, hexCenter, MAP, MAP_HEIGHT, MAP_WIDTH } from "../src/layout";

test("hexes are one hex width apart exactly when the engine calls them neighbors", () => {
  const width = Math.sqrt(3) * HEX_SIZE;
  for (const a of Object.values(MAP)) {
    const touching = Object.values(MAP).filter((b) => {
      const [p, q] = [hexCenter(a), hexCenter(b)];
      return b !== a && Math.hypot(p.x - q.x, p.y - q.y) < width * 1.01;
    });
    expect(touching.map((hex) => hex.id).sort()).toEqual([...neighbors(MAP, a.id)].sort());
  }
});

test("every hex fits inside the drawing", () => {
  for (const hex of Object.values(MAP)) {
    const { x, y } = hexCenter(hex);
    expect(x - (Math.sqrt(3) / 2) * HEX_SIZE).toBeGreaterThanOrEqual(0);
    expect(x + (Math.sqrt(3) / 2) * HEX_SIZE).toBeLessThanOrEqual(MAP_WIDTH);
    expect(y - HEX_SIZE).toBeGreaterThanOrEqual(0);
    expect(y + HEX_SIZE).toBeLessThanOrEqual(MAP_HEIGHT);
  }
});
