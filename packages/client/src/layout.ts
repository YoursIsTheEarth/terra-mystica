import { buildMap, type Hex } from "@terra-mystica/engine";

export const HEX_SIZE = 30;
const WIDTH = Math.sqrt(3) * HEX_SIZE;
const MARGIN = 4;

export const MAP = buildMap();
export const MAP_WIDTH = 13 * WIDTH + 2 * MARGIN;
export const MAP_HEIGHT = (8 * 1.5 + 2) * HEX_SIZE + 2 * MARGIN;

/** Pixel center of a pointy-top hex. Odd rows sit half a hex to the right. */
export function hexCenter({ row, col }: Pick<Hex, "row" | "col">): { x: number; y: number } {
  return {
    x: MARGIN + (col + 0.5 + (row % 2) / 2) * WIDTH,
    y: MARGIN + HEX_SIZE + row * 1.5 * HEX_SIZE,
  };
}

/** SVG polygon points of a hex centered on the origin. */
export const HEX_POINTS = Array.from({ length: 6 }, (_, i) => {
  const angle = (Math.PI / 3) * i - Math.PI / 2;
  return `${(HEX_SIZE * Math.cos(angle)).toFixed(2)},${(HEX_SIZE * Math.sin(angle)).toFixed(2)}`;
}).join(" ");
