// WORDBREW — the screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh world for a fixed amount of game time, steered by an
// autopilot that spells the longest word the rack can make and brews it, so the frame is
// what a real round looks like and the same seed always gives the same frame.
import { ROUND_SECONDS } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Seconds of title-screen idle before the start shot is taken. */
const START_SECONDS = 6;
/** Seconds into the round the play shot is taken (a few potions already brewed). */
const PLAY_SECONDS = 34;
/** How far the autopilot plays before the end shot: the whole round. */
const END_SECONDS = ROUND_SECONDS;
/** The autopilot brews this many words before the play shot is taken. */
const PLAY_BREWS = 3;
/** The autopilot brews this many words before the end shot is taken. */
const END_BREWS = 6;

const STEP = 1 / 60;

/** Let `seconds` of game time pass, one fixed step at a time. */
function advance(world, seconds) {
  for (let t = 0; t < seconds; t += STEP) world.step(STEP);
}

/** Brew one word with the autopilot: spell the longest word the rack allows, then brew. */
function autopilotBrew(world) {
  const indexes = world.autopilotWord();
  if (indexes === null) {
    world.refill();
    return;
  }
  for (const index of indexes) world.addLetter(index);
  world.brew();
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start) and return
 * the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    advance(world, START_SECONDS);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const brews = name === 'end' ? END_BREWS : PLAY_BREWS;
  if (name === 'end') {
    for (let i = 0; i < brews; i += 1) {
      autopilotBrew(world);
      advance(world, 2);
    }
    advance(world, END_SECONDS);
    return { screen: SCREEN_OVER, best: world.state.score };
  }
  // Play most of the time first, then brew at the end, so the feedback banner from the
  // last brew is still on screen when the shot is taken. Finally spell one more word
  // without brewing it, so the shot also shows a word half-spelled in its slots.
  advance(world, PLAY_SECONDS - 2 * brews);
  for (let i = 0; i < brews; i += 1) {
    autopilotBrew(world);
    advance(world, 1);
  }
  const spelling = world.autopilotWord();
  if (spelling !== null) {
    for (const index of spelling) world.addLetter(index);
  }
  return { screen: SCREEN_PLAY, best: world.state.score };
}
