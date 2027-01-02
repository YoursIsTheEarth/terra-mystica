import tooltips from "./tile-tooltips.json";

type TooltipBook = {
  scoringTiles: Record<string, { tooltip: string }>;
  bonusCards: Record<string, { tooltip: string }>;
  favorTiles: Record<string, { tooltip: string }>;
  townTiles: Record<string, { tooltip: string }>;
};

const book = tooltips as TooltipBook;

/** Full tile text for a hover tooltip. Optional-module tiles have no approved text. */
export function tileTooltip(id: string): string {
  return book.scoringTiles[id]?.tooltip
    ?? book.bonusCards[id]?.tooltip
    ?? book.favorTiles[id]?.tooltip
    ?? book.townTiles[id]?.tooltip
    ?? id;
}
