// The room's state, with no drawing and no browser in it: flags for every
// lock and hiding place, the inventory, the open panel, the timer and the
// message line. Pure data, so the full solve path can be tested in Node.

import { SAFE_CODE } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_WIN = 'win';

export const PANEL_NONE = null;
export const PANEL_SAFE = 'safe';
export const PANEL_KEYPAD = 'keypad';
export const PANEL_VIEW = 'view';

// Inventory items, in the order they can be found.
export const ITEM_KEY = 'brass-key';
export const ITEM_NOTE = 'note';
export const ITEM_PHOTO = 'photograph';

export const ITEM_NAMES = {
  [ITEM_KEY]: 'Brass Key',
  [ITEM_NOTE]: 'Folded Note',
  [ITEM_PHOTO]: 'Photograph',
};

export function createState() {
  return {
    screen: SCREEN_TITLE,
    time: 0,
    winTime: 0,
    hintsUsed: 0,
    muted: false,
    // Hiding places and locks.
    drawerOpen: false,
    keyTaken: false,
    chestOpen: false,
    noteTaken: false,
    safeOpen: false,
    photoTaken: false,
    doorOpen: false,
    lampOn: true,
    rugChecked: false,
    bookChecked: false,
    // Inventory and selection.
    inventory: [],
    selected: null,
    // Panels and their inputs.
    panel: PANEL_NONE,
    viewItem: null,
    safeDigits: [0, 0, 0],
    safeTries: 0,
    keypadEntry: '',
    keypadTries: 0,
    // Feedback.
    message: '',
    messageUntil: 0,
    shakeUntil: 0,
    // Best escape time, seconds (0 = none yet).
    best: 0,
  };
}

export function resetState(state) {
  const fresh = createState();
  fresh.best = state.best;
  fresh.muted = state.muted;
  Object.assign(state, fresh);
}

/** Locks solved so far, for the HUD's lock tally. */
export function locksSolved(state) {
  let n = 0;
  if (state.chestOpen) n += 1;
  if (state.safeOpen) n += 1;
  if (state.doorOpen) n += 1;
  return n;
}

/** The next hint, chosen from what the player has not done yet. */
export function nextHint(state) {
  if (!state.keyTaken) return 'Something in this room is locked. Start by looking in the desk — drawers keep small things.';
  if (!state.chestOpen) return 'The brass key fits the padlock on the wooden chest. Select the key in your inventory, then click the chest.';
  if (!state.noteTaken) return 'Take the folded note out of the chest and read it. It tells you where the safe keeps its number.';
  if (!state.safeOpen) return 'The safe keeps the hour the keeper winds his clock. Look at the clock on the wall — then turn the safe dials to that time.';
  if (!state.photoTaken) return 'Take the photograph out of the safe and look at it closely. The back of it matters.';
  return 'The door remembers the year the light first shone. Type that year on the keypad beside the door.';
}

/** Is the entered safe combination the clock's time? */
export function safeCodeCorrect(digits) {
  return digits[0] === SAFE_CODE[0] && digits[1] === SAFE_CODE[1] && digits[2] === SAFE_CODE[2];
}
