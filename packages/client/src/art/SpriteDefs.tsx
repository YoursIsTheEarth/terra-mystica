import { useEffect, useState } from "react";

/** Loads both approved sprites into the document so `<use href="#id">` and currentColor work. */
export function SpriteDefs() {
  const [markup, setMarkup] = useState("");
  useEffect(() => {
    let live = true;
    Promise.all([
      fetch("/art/sprite/terra-mystica-sprite.svg").then((res) => res.text()),
      fetch("/art/sprite/terra-mystica-pieces-sprite.svg").then((res) => res.text()),
    ]).then(([terrain, pieces]) => {
      if (live) setMarkup(terrain + pieces);
    }).catch(() => undefined);
    return () => { live = false; };
  }, []);
  if (!markup) return null;
  return <div className="sprite-defs" aria-hidden="true" dangerouslySetInnerHTML={{ __html: markup }} />;
}

export function SymbolUse({ id, x, y, width, height, color }: {
  id: string; x: number; y: number; width: number; height: number; color?: string;
}) {
  return <use href={`#${id}`} x={x} y={y} width={width} height={height} style={color ? { color } : undefined} />;
}

export type Box = [x: number, y: number, width: number, height: number];
export const TILE_BOX: Box = [-60, -60, 120, 120];
export const CARD_BOX: Box = [-55, -75, 110, 150];

/**
 * One sprite symbol filling its own view box, sized by CSS. The box must be the symbol's view box and must be
 * repeated on the `<use>`: without it the symbol is laid out from the origin and only its top-left quarter shows.
 */
export function Art({ id, box, label }: { id: string; box: Box; label: string }) {
  const [x, y, width, height] = box;
  return (
    <svg viewBox={box.join(" ")} role="img" aria-label={label}>
      <use href={`#${id}`} x={x} y={y} width={width} height={height} />
    </svg>
  );
}
