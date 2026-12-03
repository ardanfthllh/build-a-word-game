// WORDBREW — the numbers that tune the game: the round, the rack, the letters and the points.
// One file, one job: every magic number the rest of the game shares lives here.

/** Seconds in one round of brewing. */
export const ROUND_SECONDS = 90;
/** Letters on the rack at once. */
export const RACK_SIZE = 7;
/** The shortest word the cauldron accepts. */
export const MIN_WORD = 3;
/** Points a refill costs (never below zero). */
export const REFILL_COST = 5;
/** Bonus points for brewing with every tile on the rack. */
export const ELIXIR_BONUS = 50;
/** How much one combo step adds to the multiplier (10% a brew, in a row). */
export const COMBO_STEP = 0.1;
/** Extra points by word length, on top of the letters' own values. */
export const LENGTH_BONUS = { 3: 0, 4: 3, 5: 6, 6: 12, 7: 20 };

/** A letter's brewing value, like a Scrabble tile's. Rare letters brew stronger potions. */
export const LETTER_VALUES = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8, K: 5, L: 1, M: 3,
  N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1, U: 1, V: 4, W: 4, X: 8, Y: 4, Z: 10,
};

/** The letter bag: each letter appears as often as in a Scrabble set, so racks feel familiar. */
export const LETTER_BAG =
  'AAAAAAAAA' + 'BB' + 'CC' + 'DDDD' + 'EEEEEEEEEEEE' + 'FF' + 'GGG' + 'HH' +
  'IIIIIIIII' + 'J' + 'K' + 'LLLL' + 'MM' + 'NNNNNN' + 'OOOOOOOO' + 'PP' + 'Q' +
  'RRRRRR' + 'SSSS' + 'TTTTTT' + 'UUUU' + 'VV' + 'WW' + 'X' + 'YY' + 'Z';

/** The vowels: a rack is only dealt when it holds at least two of these. */
export const VOWELS = 'AEIOU';

/** localStorage key for the best score. */
export const BEST_KEY = 'wordbrew.best';

/** The cauldron's moods: the colour and label of the feedback banner. */
export const MESSAGE_KINDS = ['brewed', 'elixir', 'fizzle', 'short', 'refill', 'info'];
