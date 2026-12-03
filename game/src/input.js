// WORDBREW — the input: keyboard letters and mouse clicks, read every frame and handed
// to main.js as small queues. The game never reads the keyboard anywhere else.
import { computeLayout, inside, insideTile } from './layout.js';

/** Start / restart the game. */
export const ACTION_CONFIRM = 1;
/** Pause or resume. */
export const ACTION_PAUSE = 2;
/** Brew the word being spelled. */
export const ACTION_BREW = 4;
/** Swap the rack for fresh letters. */
export const ACTION_REFILL = 8;
/** Take the last letter back. */
export const ACTION_BACKSPACE = 16;

export function createInput(canvas) {
  let actions = 0;
  const letters = [];
  const clicks = [];

  function layout() {
    return computeLayout(canvas.width, canvas.height);
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key;
    if (/^[a-zA-Z]$/.test(key)) {
      letters.push(key.toUpperCase());
      event.preventDefault();
      return;
    }
    if (key === 'Enter') {
      actions |= ACTION_BREW | ACTION_CONFIRM;
      event.preventDefault();
    } else if (key === ' ') {
      actions |= ACTION_CONFIRM;
      event.preventDefault();
    } else if (key === 'Backspace') {
      actions |= ACTION_BACKSPACE;
      event.preventDefault();
    } else if (key === 'r' || key === 'R') {
      actions |= ACTION_REFILL;
    } else if (key === 'p' || key === 'P' || key === 'Escape') {
      actions |= ACTION_PAUSE;
    }
  });

  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * (canvas.width / rect.width);
    const y = (event.clientY - rect.top) * (canvas.height / rect.height);
    const lay = layout();
    for (let i = 0; i < lay.tiles.length; i += 1) {
      if (insideTile(lay.tiles[i], x, y)) {
        clicks.push({ kind: 'tile', index: i });
        return;
      }
    }
    if (inside(lay.brewButton, x, y)) {
      clicks.push({ kind: 'brew' });
      return;
    }
    if (inside(lay.refillButton, x, y)) {
      clicks.push({ kind: 'refill' });
      return;
    }
    clicks.push({ kind: 'any' });
  });

  return {
    /** The action bits pressed since the last read (cleared on read). */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The letters typed since the last read, in order (cleared on read). */
    takeLetters() {
      return letters.splice(0, letters.length);
    },
    /** The clicks since the last read, in order (cleared on read). */
    takeClicks() {
      return clicks.splice(0, clicks.length);
    },
  };
}
