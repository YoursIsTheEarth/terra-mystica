const GLYPH: Record<string, string> = {
  dwelling: "M-8,9",
  trading: "M-14,9",
  temple: "M-13,-2.5",
  stronghold: "M-14,11",
  sanctuary: "M0,-15",
};

const CAPACITY: Record<string, number> = { dwelling: 8, trading: 4, temple: 3, stronghold: 1, sanctuary: 1 };

/** Hide buildings from the left, matching pieces already placed on the map. */
export function boardWithPiecesTaken(svg: string, placed: Record<string, number>): string {
  const doc = new DOMParser().parseFromString(svg, "image/svg+xml");
  for (const [kind, capacity] of Object.entries(CAPACITY)) {
    const taken = Math.min(capacity, placed[kind] ?? 0);
    const slots = [...doc.querySelectorAll("g")].filter((group) => group.innerHTML.includes(GLYPH[kind]));
    slots.slice(0, taken).forEach((group) => {
      group.querySelectorAll("path, rect").forEach((node) => {
        if ((node.getAttribute("d") ?? "").includes(GLYPH[kind]) || node.closest("g") === group) {
          // Remove only the building drawing, leaving the income printed under the slot.
          if (node.tagName.toLowerCase() === "path" || node.getAttribute("fill") === "currentColor") node.remove();
        }
      });
      const drawing = [...group.children].find((child) => child.getAttribute("style")?.includes("color"));
      drawing?.remove();
    });
  }
  return new XMLSerializer().serializeToString(doc.documentElement);
}
