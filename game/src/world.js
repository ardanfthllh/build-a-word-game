// WORDBREW — the world: the rack, the word being brewed, the score, the combo and the
// clock. This file knows the rules and nothing about the screen: it takes typed letters
// and button presses in, and hands scored brews and fizzles out.
import {
  COMBO_STEP, ELIXIR_BONUS, LENGTH_BONUS, LETTER_BAG, LETTER_VALUES, MIN_WORD,
  RACK_SIZE, REFILL_COST, ROUND_SECONDS, VOWELS,
} from './config.js';
import { canForm, isWord, longestFormable } from './words.js';

/** What brew() can report, so the renderer can colour the feedback. */
export const BREW_OK = 1;
export const BREW_ELIXIR = 2;
export const BREW_FIZZLE = 4;
export const BREW_SHORT = 8;

/** The world has run out of time. */
export const EVENT_OVER = 1;

/** A tile on the rack: its letter and whether the current word already uses it. */
function makeTile(letter) {
  return { letter, used: false };
}

/** The points a word is worth before the combo multiplier: letters plus length bonus. */
export function wordBasePoints(word) {
  let sum = 0;
  for (const letter of word.toUpperCase()) sum += LETTER_VALUES[letter] ?? 1;
  return sum + (LENGTH_BONUS[word.length] ?? 20);
}

/** Deal a fresh rack: seven tiles, at least two vowels, and at least one brewable word. */
function dealRack(random) {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    const bag = LETTER_BAG.split('');
    const letters = [];
    for (let i = 0; i < RACK_SIZE; i += 1) {
      letters.push(bag.splice(random.int(bag.length), 1)[0]);
    }
    const vowels = letters.filter((letter) => VOWELS.includes(letter)).length;
    if (vowels < 2) continue;
    if (longestFormable(letters) === null) continue;
    return letters.map(makeTile);
  }
  // The bag almost always deals a playable rack; this fallback is only a safety net.
  return ['C', 'A', 'T', 'E', 'R', 'S', 'O'].map(makeTile);
}

export function createWorld(random) {
  const state = {
    score: 0,
    best: 0,
    combo: 0,
    bestCombo: 0,
    timeLeft: ROUND_SECONDS,
    rack: [],
    /** Rack indexes, in order, of the word being spelled right now. */
    current: [],
    brewed: [],
    elixirs: 0,
    fizzles: 0,
    longestWord: '',
    message: { text: 'Spell a word, then press ENTER to brew it.', kind: 'info', until: 0 },
    over: false,
    /** Seconds the world has run (drives the message expiry). */
    clock: 0,
  };

  /** The letters of the word being spelled, as one string. */
  function currentWord() {
    return state.current.map((index) => state.rack[index].letter).join('');
  }

  function setMessage(text, kind) {
    state.message = { text, kind, until: state.clock + 2.2 };
  }

  function reset() {
    state.score = 0;
    state.combo = 0;
    state.bestCombo = 0;
    state.timeLeft = ROUND_SECONDS;
    state.current = [];
    state.brewed = [];
    state.elixirs = 0;
    state.fizzles = 0;
    state.longestWord = '';
    state.over = false;
    state.clock = 0;
    state.rack = dealRack(random);
    setMessage('Spell a word, then press ENTER to brew it.', 'info');
  }

  /** Add the tile at `index` to the word being spelled (no-op when already used). */
  function addLetter(index) {
    if (state.over || index < 0 || index >= state.rack.length) return false;
    const tile = state.rack[index];
    if (tile.used || state.current.length >= RACK_SIZE) return false;
    tile.used = true;
    state.current.push(index);
    return true;
  }

  /** Take the last letter back off the word. */
  function removeLast() {
    const index = state.current.pop();
    if (index !== undefined) state.rack[index].used = false;
    return index !== undefined;
  }

  /** Take one tile back out of the word (clicking a used tile unspells that letter). */
  function removeTile(index) {
    const at = state.current.indexOf(index);
    if (at === -1) return false;
    state.current.splice(at, 1);
    state.rack[index].used = false;
    return true;
  }

  /** Clear the whole word being spelled and free its tiles. */
  function clearWord() {
    while (removeLast()) { /* free every tile */ }
  }

  /**
   * Brew the word being spelled. A real word scores (letters + length bonus, times the
   * combo) and frees its tiles; using every tile at once is an ELIXIR: +50 and a fresh
   * rack. A word too short or not in the dictionary fizzles and breaks the combo.
   */
  function brew() {
    if (state.over) return 0;
    const word = currentWord();
    if (word.length < MIN_WORD) {
      state.fizzles += 1;
      state.combo = 0;
      setMessage(`"${word || '…'}" is too short — the cauldron needs ${MIN_WORD} letters or more.`, 'short');
      clearWord();
      return BREW_SHORT;
    }
    if (!isWord(word)) {
      state.fizzles += 1;
      state.combo = 0;
      setMessage(`"${word}" is not a word — FIZZLE! The combo is lost.`, 'fizzle');
      clearWord();
      return BREW_FIZZLE;
    }
    const usedAll = state.current.length === RACK_SIZE;
    const base = wordBasePoints(word);
    const multiplier = 1 + COMBO_STEP * state.combo;
    let points = Math.round(base * multiplier);
    state.combo += 1;
    state.bestCombo = Math.max(state.bestCombo, state.combo);
    state.score += points;
    if (word.length > state.longestWord.length) state.longestWord = word;
    state.brewed.push({ word, points });
    if (usedAll) {
      state.elixirs += 1;
      state.score += ELIXIR_BONUS;
      points += ELIXIR_BONUS;
      setMessage(`ELIXIR! "${word}" used every tile — +${points} points!`, 'elixir');
      state.rack = dealRack(random);
      state.current = [];
      return BREW_ELIXIR;
    }
    setMessage(`Brewed "${word}"! +${points} points${state.combo > 1 ? ` — combo x${state.combo}!` : ''}`, 'brewed');
    // Free the spent tiles and draw fresh ones in their place.
    const spent = new Set(state.current);
    state.current = [];
    state.rack = state.rack.map((tile, index) => {
      if (!spent.has(index)) return tile;
      const bag = LETTER_BAG.split('');
      return makeTile(bag[random.int(bag.length)]);
    });
    // A fresh tile must never leave the rack unplayable: re-deal if it did.
    if (longestFormable(state.rack.map((tile) => tile.letter)) === null) {
      state.rack = dealRack(random);
    }
    return BREW_OK;
  }

  /** Swap the whole rack for a fresh one: costs points and breaks the combo. */
  function refill() {
    if (state.over) return false;
    state.score = Math.max(0, state.score - REFILL_COST);
    state.combo = 0;
    state.rack = dealRack(random);
    state.current = [];
    setMessage(`Fresh letters! (-${REFILL_COST} points, combo reset)`, 'refill');
    return true;
  }

  /** Advance the clock; returns EVENT_OVER the moment time runs out. */
  function step(dt) {
    if (state.over) return 0;
    state.clock += dt;
    state.timeLeft = Math.max(0, state.timeLeft - dt);
    if (state.timeLeft <= 0) {
      state.over = true;
      clearWord();
      return EVENT_OVER;
    }
    return 0;
  }

  /** The autopilot's move: the longest word this rack can spell, as rack indexes. */
  function autopilotWord() {
    const letters = state.rack.map((tile) => tile.letter);
    const word = longestFormable(letters);
    if (word === null) return null;
    const pool = letters.map((letter, index) => ({ letter, index }));
    const indexes = [];
    for (const letter of word.toUpperCase()) {
      const at = pool.findIndex((tile) => tile.letter === letter);
      if (at === -1) return null;
      indexes.push(pool.splice(at, 1)[0].index);
    }
    return indexes;
  }

  reset();
  return {
    state,
    reset,
    addLetter,
    removeLast,
    removeTile,
    clearWord,
    brew,
    refill,
    step,
    currentWord,
    autopilotWord,
  };
}
