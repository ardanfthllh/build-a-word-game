// WORDBREW — boot and the one loop: input is read every frame, the world advances with
// real time, and the renderer paints what is there. The game moves between four screens:
// title, play, paused and game over.
//
// ?seed=N fixes the rack. ?shot=start|play|end (with &seed=N) stages that scene instead
// of running the loop, paints it twice and sets window.__shotReady for a screenshot.
import { BEST_KEY } from './config.js';
import { createRandom } from './random.js';
import { EVENT_OVER, createWorld } from './world.js';
import {
  ACTION_BACKSPACE, ACTION_BREW, ACTION_CONFIRM, ACTION_PAUSE, ACTION_REFILL,
  createInput,
} from './input.js';
import {
  SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, createRenderer,
} from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

/** Size the canvas to its window, keeping the drawing sharp on dense screens. */
function fitCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { width, height };
}

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  const size = fitCanvas();
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, size.width, size.height);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    screen = SCREEN_PLAY;
    announce('Playing. 90 seconds. Spell a word and press Enter to brew it.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    announce(`Time is up. Score ${world.state.score}. Best ${best}.`);
  }

  /** Type the letter if the rack still holds it, spelling the word in rack order. */
  function typeLetter(letter) {
    for (let i = 0; i < world.state.rack.length; i += 1) {
      if (world.state.rack[i].letter === letter && !world.state.rack[i].used) {
        world.addLetter(i);
        return;
      }
    }
  }

  function handleClicks() {
    for (const click of input.takeClicks()) {
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
        startGame();
        return;
      }
      if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Playing.');
        return;
      }
      if (click.kind === 'tile') {
        const tile = world.state.rack[click.index];
        if (tile.used) world.removeTile(click.index);
        else world.addLetter(click.index);
      } else if (click.kind === 'brew') {
        world.brew();
      } else if (click.kind === 'refill') {
        world.refill();
      }
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) {
      startGame();
      return;
    }
    if (screen === SCREEN_PLAY) {
      if (actions & ACTION_PAUSE) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      }
      if (actions & ACTION_BACKSPACE) world.removeLast();
      if (actions & ACTION_REFILL) world.refill();
      if (actions & ACTION_BREW) world.brew();
    } else if (screen === SCREEN_PAUSED && (actions & (ACTION_PAUSE | ACTION_CONFIRM))) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
  }

  function handleLetters() {
    if (screen !== SCREEN_PLAY) return;
    for (const letter of input.takeLetters()) typeLetter(letter);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.25);
    last = now;
    handleClicks();
    handleActions();
    handleLetters();
    if (screen === SCREEN_PLAY) {
      if (world.step(dt) & EVENT_OVER) endGame();
    }
    const size = fitCanvas();
    renderer.draw(world.state, screen, best, size.width, size.height);
  }

  // Leaving the tab pauses a running game rather than letting the clock run unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  window.addEventListener('resize', fitCanvas);
  announce('Wordbrew. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
