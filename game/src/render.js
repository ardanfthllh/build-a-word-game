// WORDBREW — the renderer: every pixel the player sees, drawn on one canvas. Four
// screens (title, play, paused, over), one warm alchemist's kitchen: a bubbling cauldron,
// cream letter tiles, and a shelf of the potions already brewed.
import { LETTER_VALUES, ROUND_SECONDS } from './config.js';
import { wordBasePoints } from './world.js';
import { computeLayout } from './layout.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const INK = '#f3ead8';
const DIM = '#c9b8a3';
const GOLD = '#f5b942';
const GREEN = '#7ed957';
const RED = '#ff6b6b';
const PURPLE = '#b388ff';
const PANEL = 'rgba(255, 255, 255, 0.07)';
const PANEL_EDGE = 'rgba(255, 255, 255, 0.16)';
const TILE_FACE = '#f6e7c1';
const TILE_EDGE = '#c9a86a';
const TILE_INK = '#2b1a12';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PANEL;
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function text(ctx, str, x, y, size, color, weight, align) {
  ctx.fillStyle = color;
  ctx.font = `${weight || 400} ${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

/** One letter tile, cream with a dark letter and its point value in the corner. */
function drawTile(ctx, x, y, size, letter, used, highlight) {
  ctx.fillStyle = used ? 'rgba(246, 231, 193, 0.28)' : TILE_FACE;
  roundRect(ctx, x, y, size, size, size * 0.14);
  ctx.fill();
  ctx.strokeStyle = used ? 'rgba(201, 168, 106, 0.4)' : TILE_EDGE;
  ctx.lineWidth = 2;
  ctx.stroke();
  if (highlight) {
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 3;
    roundRect(ctx, x - 2, y - 2, size + 4, size + 4, size * 0.16);
    ctx.stroke();
  }
  text(ctx, letter, x + size / 2, y + size / 2 + 1, Math.floor(size * 0.52), used ? 'rgba(43, 26, 18, 0.35)' : TILE_INK, 700, 'center');
  text(ctx, String(LETTER_VALUES[letter] ?? 1), x + size - 9, y + size - 10, Math.floor(size * 0.2), used ? 'rgba(43, 26, 18, 0.3)' : '#8a6d3b', 700, 'right');
}

function drawButton(ctx, rect, label, enabled, accent) {
  ctx.fillStyle = enabled ? accent : 'rgba(255, 255, 255, 0.12)';
  roundRect(ctx, rect.x, rect.y, rect.width, rect.height, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  text(ctx, label, rect.x + rect.width / 2, rect.y + rect.height / 2 + 1, 22, enabled ? '#241708' : DIM, 700, 'center');
}

/** The cauldron: a black pot over a fire, its green brew bubbling with the clock. */
function drawCauldron(ctx, x, y, r, clock, mood) {
  // Fire.
  ctx.fillStyle = '#ff9a3c';
  ctx.beginPath();
  ctx.moveTo(x - 46, y + r + 34);
  ctx.quadraticCurveTo(x - 30, y + r - 6, x - 12, y + r + 30);
  ctx.quadraticCurveTo(x, y + r - 18, x + 12, y + r + 30);
  ctx.quadraticCurveTo(x + 30, y + r - 6, x + 46, y + r + 34);
  ctx.closePath();
  ctx.fill();
  // Pot.
  ctx.fillStyle = '#1a1a22';
  ctx.beginPath();
  ctx.ellipse(x, y + 26, r, r * 0.72, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3d3d4d';
  ctx.lineWidth = 3;
  ctx.stroke();
  // Brew surface, coloured by the last brew's mood.
  const brewColor = mood === 'fizzle' ? '#c96a5e' : mood === 'elixir' ? '#ffd94d' : '#7ed957';
  ctx.fillStyle = brewColor;
  ctx.beginPath();
  ctx.ellipse(x, y - 8, r * 0.86, r * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  // Bubbles rise and pop on a loop set by the clock, so the brew always moves.
  for (let i = 0; i < 7; i += 1) {
    const phase = (clock * 0.45 + i * 0.37) % 1;
    const bx = x - r * 0.6 + ((i * 53) % Math.floor(r * 1.2));
    const by = y - 8 - phase * 34;
    const br = 3 + (i % 3) * 2.5;
    ctx.fillStyle = `rgba(255, 255, 255, ${0.55 * (1 - phase)})`;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }
  // Steam curls.
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 3;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    const sx = x + i * 34;
    ctx.moveTo(sx, y - 26);
    ctx.quadraticCurveTo(sx + 10, y - 58, sx - 6, y - 86 - (i + 1) * 6);
    ctx.stroke();
  }
}

/** The feedback banner under the top bar: what the last brew did. */
function drawMessage(ctx, state, width) {
  if (state.clock >= state.message.until) return;
  const colors = { brewed: GREEN, elixir: GOLD, fizzle: RED, short: '#ffa94d', refill: PURPLE, info: DIM };
  text(ctx, state.message.text, width / 2, 100, 24, colors[state.message.kind] || DIM, 700, 'center');
}

function drawTopBar(ctx, state, best, width) {
  text(ctx, `SCORE  ${state.score}`, 32, 40, 30, INK, 800, 'left');
  text(ctx, `BEST  ${Math.max(best, state.score)}`, 300, 40, 20, DIM, 600, 'left');
  const combo = state.combo > 1 ? `COMBO x${state.combo}` : state.combo === 1 ? 'COMBO x1' : 'no combo — brew to start one';
  text(ctx, combo, width / 2, 40, 24, state.combo > 1 ? GOLD : DIM, 700, 'center');
  const seconds = Math.ceil(state.timeLeft);
  text(ctx, `${seconds}s`, width - 32, 40, 30, seconds <= 10 ? RED : INK, 800, 'right');
  // The timer bar drains with the round; it stops short of the potions shelf.
  const barX = 32;
  const barW = width - 316;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
  roundRect(ctx, barX, 58, barW, 10, 5);
  ctx.fill();
  ctx.fillStyle = seconds <= 10 ? RED : seconds <= 30 ? GOLD : GREEN;
  roundRect(ctx, barX, 58, Math.max(0, barW * (state.timeLeft / ROUND_SECONDS)), 10, 5);
  ctx.fill();
}

/** The shelf of potions already brewed, newest first. */
function drawShelf(ctx, state, lay) {
  panel(ctx, lay.shelfX, lay.shelfY, lay.shelfWidth, 300);
  text(ctx, 'POTIONS BREWED', lay.shelfX + 18, lay.shelfY + 24, 16, GOLD, 800, 'left');
  if (state.brewed.length === 0) {
    text(ctx, 'Nothing yet —', lay.shelfX + 18, lay.shelfY + 64, 17, DIM, 400, 'left');
    text(ctx, 'your first potion', lay.shelfX + 18, lay.shelfY + 88, 17, DIM, 400, 'left');
    text(ctx, 'goes here.', lay.shelfX + 18, lay.shelfY + 112, 17, DIM, 400, 'left');
    return;
  }
  const recent = state.brewed.slice(-8).reverse();
  recent.forEach((entry, i) => {
    const y = lay.shelfY + 58 + i * 30;
    const potionColor = entry.word.length >= 7 ? GOLD : entry.word.length >= 5 ? GREEN : PURPLE;
    ctx.fillStyle = potionColor;
    ctx.beginPath();
    ctx.arc(lay.shelfX + 26, y, 7, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, entry.word.toUpperCase(), lay.shelfX + 44, y, 19, INK, 700, 'left');
    text(ctx, `+${entry.points}`, lay.shelfX + lay.shelfWidth - 18, y, 19, GOLD, 700, 'right');
  });
  text(ctx, `${state.brewed.length} potion${state.brewed.length === 1 ? '' : 's'}  ·  ${state.elixirs} elixir${state.elixirs === 1 ? '' : 's'}`, lay.shelfX + 18, lay.shelfY + 300 - 18, 15, DIM, 600, 'left');
}

function drawWordSlots(ctx, state, lay) {
  const slotSize = lay.wordTile;
  const total = 7 * slotSize + 6 * 8;
  const startX = lay.cx - total / 2;
  const y = lay.wordY;
  for (let i = 0; i < 7; i += 1) {
    const x = startX + i * (slotSize + 8);
    if (i < state.current.length) {
      const tile = state.rack[state.current[i]];
      drawTile(ctx, x, y, slotSize, tile.letter, false, false);
    } else {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
      roundRect(ctx, x, y, slotSize, slotSize, 10);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }
  if (state.current.length >= 3) {
    const word = state.current.map((index) => state.rack[index].letter).join('');
    text(ctx, `worth about ${wordBasePoints(word)} pts — press ENTER to brew`, lay.cx, y + slotSize + 22, 17, DIM, 600, 'center');
  } else if (state.current.length > 0) {
    text(ctx, 'keep going — the cauldron needs 3 letters or more', lay.cx, y + slotSize + 22, 17, DIM, 600, 'center');
  }
}

function drawTitle(ctx, state, best, width, height) {
  const cx = width / 2;
  // The title, spelled out as letter tiles.
  const title = 'WORDBREW';
  const size = 74;
  const total = title.length * (size + 8) - 8;
  let x = cx - total / 2;
  for (const letter of title) {
    drawTile(ctx, x, 84, size, letter, false, false);
    x += size + 8;
  }
  text(ctx, 'Brew potions from letters — a 90-second word game', cx, 196, 24, DIM, 600, 'center');
  drawCauldron(ctx, cx - 330, 330, 74, state.clock, 'brewed');
  drawCauldron(ctx, cx + 330, 330, 74, state.clock + 2.4, 'elixir');

  // The how-to-play panel: the rules, the controls and the twist, on screen.
  const panelX = cx - 330;
  const panelY = 232;
  panel(ctx, panelX, panelY, 660, 330);
  text(ctx, 'HOW TO PLAY', cx, panelY + 30, 22, GOLD, 800, 'center');
  const lines = [
    'THE TWIST: every word you brew becomes a potion.',
    'Brew with ALL 7 tiles and you cook a GOLDEN ELIXIR (+50 pts)!',
    '',
    '1.  Click tiles or type letters to spell a word (3+ letters).',
    '2.  Press ENTER or BREW to brew it. Real words score;',
    '     made-up words FIZZLE and break your combo.',
    '3.  Brew word after word to grow your combo multiplier.',
    '4.  R swaps your rack for fresh letters (−5 pts).',
    '',
    'CONTROLS:  type A–Z  ·  ENTER brew  ·  BACKSPACE undo',
    'R refill  ·  P pause  ·  90 seconds a round',
  ];
  lines.forEach((line, i) => {
    text(ctx, line, cx, panelY + 62 + i * 24, 18, line.startsWith('THE TWIST') || line.startsWith('CONTROLS') ? GOLD : INK, line.startsWith('THE TWIST') || line.startsWith('CONTROLS') ? 700 : 400, 'center');
  });

  if (best > 0) text(ctx, `Best score: ${best}`, cx, 596, 20, GOLD, 700, 'center');
  text(ctx, 'Press SPACE or click to start brewing', cx, 640, 26, INK, 700, 'center');
}

function drawPlay(ctx, state, best, width, height) {
  const lay = computeLayout(width, height);
  drawTopBar(ctx, state, best, width);
  drawCauldron(ctx, lay.cauldronX, lay.cauldronY, lay.cauldronR, state.clock, state.message.kind);
  drawMessage(ctx, state, width);
  drawWordSlots(ctx, state, lay);
  // The rack.
  state.rack.forEach((tile, i) => {
    drawTile(ctx, lay.tiles[i].x, lay.tiles[i].y, lay.tile, tile.letter, tile.used, false);
  });
  const canBrew = state.current.length >= 3;
  drawButton(ctx, lay.brewButton, 'BREW', canBrew, GREEN);
  drawButton(ctx, lay.refillButton, 'REFILL', true, GOLD);
  drawShelf(ctx, state, lay);
}

function drawOver(ctx, state, best, width, height) {
  const cx = width / 2;
  text(ctx, "TIME'S UP!", cx, 100, 54, GOLD, 800, 'center');
  text(ctx, 'The cauldron cools. Here is what you brewed:', cx, 152, 22, DIM, 600, 'center');
  text(ctx, String(state.score), cx, 225, 84, INK, 800, 'center');
  text(ctx, state.score >= best && state.score > 0 ? '★ NEW BEST! ★' : `Best: ${best}`, cx, 285, 22, GOLD, 700, 'center');

  const stats = [
    [`${state.brewed.length}`, 'potions brewed'],
    [`x${Math.max(1, state.bestCombo)}`, 'best combo'],
    [`${state.elixirs}`, 'golden elixirs'],
    [state.longestWord ? state.longestWord.toUpperCase() : '—', 'longest word'],
  ];
  const cardW = 190;
  const total = stats.length * cardW + 3 * 16;
  let x = cx - total / 2;
  stats.forEach(([value, label]) => {
    panel(ctx, x, 320, cardW, 92);
    text(ctx, value, x + cardW / 2, 352, value.length > 7 ? 22 : 30, INK, 800, 'center');
    text(ctx, label, x + cardW / 2, 388, 16, DIM, 600, 'center');
    x += cardW + 16;
  });

  // The words this round produced, best first (at most six, so the screen fits short
  // windows too); the restart line follows the panel, never a fixed height.
  const ranked = [...state.brewed].sort((a, b) => b.points - a.points).slice(0, 6);
  const panelY = 440;
  const panelH = 52 + ranked.length * 26;
  if (ranked.length > 0) {
    panel(ctx, cx - 280, panelY, 560, panelH);
    text(ctx, 'YOUR BEST POTIONS', cx, panelY + 26, 16, GOLD, 800, 'center');
    ranked.forEach((entry, i) => {
      const y = panelY + 56 + i * 26;
      text(ctx, `${i + 1}. ${entry.word.toUpperCase()}`, cx - 250, y, 19, INK, 600, 'left');
      text(ctx, `+${entry.points} pts`, cx + 250, y, 19, GOLD, 700, 'right');
    });
  }
  text(ctx, 'Press SPACE or click to brew again', cx, panelY + panelH + 30, 24, INK, 700, 'center');
}

function drawPaused(ctx, width, height) {
  ctx.fillStyle = 'rgba(10, 6, 18, 0.72)';
  ctx.fillRect(0, 0, width, height);
  text(ctx, 'PAUSED', width / 2, height / 2 - 20, 54, INK, 800, 'center');
  text(ctx, 'Press P or click to keep brewing', width / 2, height / 2 + 40, 22, DIM, 600, 'center');
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function background(width, height) {
    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, '#2a1838');
    gradient.addColorStop(1, '#120a1e');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
    // Faint rising bubbles across the whole room.
    ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
    for (let i = 0; i < 14; i += 1) {
      const bx = ((i * 173) % Math.floor(width)) + 20;
      const by = ((i * 97) % Math.floor(height)) + 20;
      ctx.beginPath();
      ctx.arc(bx, by, 5 + (i % 4) * 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return {
    /** Paint the current screen from the world state. */
    draw(state, screen, best, width, height) {
      ctx.clearRect(0, 0, width, height);
      background(width, height);
      if (screen === SCREEN_TITLE) drawTitle(ctx, state, best, width, height);
      else if (screen === SCREEN_PLAY) drawPlay(ctx, state, best, width, height);
      else if (screen === SCREEN_PAUSED) {
        drawPlay(ctx, state, best, width, height);
        drawPaused(ctx, width, height);
      } else drawOver(ctx, state, best, width, height);
    },
  };
}
