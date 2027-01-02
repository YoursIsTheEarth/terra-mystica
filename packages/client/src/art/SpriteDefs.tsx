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
