// WORDBREW — the layout: where everything sits on the canvas, from the canvas size alone.
// render.js draws from this and input.js hit-tests against it, so a click and a drawing
// can never disagree about where a tile is.

/** The tile size follows the canvas so the game fills any desktop window. */
export function computeLayout(width, height) {
  const cx = width / 2;
  const tile = Math.max(44, Math.min(76, Math.floor(width / 17)));
  const gap = Math.max(8, Math.floor(tile / 7));
  const rackWidth = 7 * tile + 6 * gap;
  const rackX = cx - rackWidth / 2;
  // Leave room below the rack for the buttons (16 gap + 52 button + 16 margin), so the
  // whole game fits even when the browser window is short.
  const rackY = height - tile - 84;
  const buttonWidth = Math.max(120, tile * 2);
  const buttonHeight = 52;
  return {
    width,
    height,
    cx,
    tile,
    gap,
    rackX,
    rackY,
    rackWidth,
    /** The seven rack tiles, left to right. */
    tiles: Array.from({ length: 7 }, (_, i) => ({
      x: rackX + i * (tile + gap),
      y: rackY,
      size: tile,
    })),
    /** The word being spelled, shown as big letter slots above the rack. */
    wordY: rackY - tile - 52,
    wordTile: tile + 6,
    brewButton: {
      x: cx - buttonWidth - 14,
      y: rackY + tile + 16,
      width: buttonWidth,
      height: buttonHeight,
    },
    refillButton: {
      x: cx + 14,
      y: rackY + tile + 16,
      width: buttonWidth,
      height: buttonHeight,
    },
    /** The brewed-words shelf on the right. */
    shelfX: width - 268,
    shelfY: 108,
    shelfWidth: 244,
    /** The cauldron drawing, left of centre. */
    cauldronX: cx - 210,
    cauldronY: rackY - 250,
    cauldronR: 92,
  };
}

/** True when the point (x, y) falls inside the rectangle. */
export function inside(rect, x, y) {
  return x >= rect.x && x <= rect.x + rect.width && y >= rect.y && y <= rect.y + rect.height;
}

/** True when the point (x, y) falls inside a square tile {x, y, size}. */
export function insideTile(tile, x, y) {
  return x >= tile.x && x <= tile.x + tile.size && y >= tile.y && y <= tile.y + tile.size;
}
