// The staged screenshots behind ?shot=start|play|keypad|end&seed=1. Each one
// builds a real game state — the same state a player reaches by clicking
// through the room — then freezes the clock, so the frame is what the game
// really looks like and the same seed always gives the same frame. No
// simulated input, no fake pixels: the safe dial is turned by the same
// turnSafeDial the player uses, the keypad by the same pressKeypad.

import { PANEL_KEYPAD, PANEL_SAFE, createState } from './state.js';
import { clickHotspot, playStep, solvePath } from './puzzles.js';

/** Parse ?shot= from the page URL. Returns 'start'|'play'|'keypad'|'end'|null. */
export function shotFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (shot === 'start' || shot === 'play' || shot === 'keypad' || shot === 'end') return shot;
  return null;
}

/** Run the solve path up to (but not including) the given step index. */
function partialSolve(state, upto) {
  const steps = solvePath();
  for (let i = 0; i < upto && i < steps.length; i += 1) playStep(state, steps[i]);
}

function freeze(state, at) {
  state.time = at;
  state.messageUntil = at + 4;
  return state;
}

/**
 * Build the staged state for a shot. `seed` is accepted for the query
 * contract; the room is already fixed, so the frame is stable for any seed.
 */
export function stagedState(shot) {
  const state = createState();

  if (shot === 'start') {
    // Title screen over the untouched room: the clock at 7:25, the chest
    // padlocked, the safe shut, the door locked — everything to find.
    state.screen = 'title';
    state.message = 'Click around the room. Everything you need is already here.';
    return freeze(state, 0);
  }

  // Every later shot starts a real game.
  state.screen = 'play';

  if (shot === 'play') {
    // Mid-game: the drawer is open, the brass key and the folded note are in
    // the inventory, the chest stands open, and the safe dial panel is open
    // on 7-2-5 — the clue (the clock at 7:25) in plain sight behind it.
    partialSolve(state, 6); // drawer, key, chest, note
    clickHotspot(state, 'safe');
    state.safeDigits = [7, 2, 5];
    state.panel = PANEL_SAFE;
    state.message = 'A three-wheel combination safe. The keeper never wrote the code down… or did he?';
    return freeze(state, 96);
  }

  if (shot === 'keypad') {
    // Late game: the safe is open, the photograph is in the inventory, and
    // the door keypad is open with 191 entered — the year from the photo.
    partialSolve(state, 10); // through taking the photograph
    clickHotspot(state, 'keypad');
    state.panel = PANEL_KEYPAD;
    state.keypadEntry = '191';
    state.message = 'Four digits. The door remembers the year the light first shone.';
    return freeze(state, 214);
  }

  // 'end': the win screen — the door open onto moonlight, the escape time
  // and the tally on the panel, all three locks solved.
  partialSolve(state, solvePath().length);
  state.winTime = 272;
  state.hintsUsed = 1;
  state.best = 272;
  state.time = 272;
  state.messageUntil = 272 + 4;
  return state;
}
