// The puzzle chain: what every click does, with no drawing and no browser
// in it. The chain is drawer → brass key → chest padlock → folded note →
// wall clock (7:25, hidden in plain sight) → safe dial → photograph (1911)
// → door keypad → escape. Every function returns the events it caused, so
// the caller can play the matching sound and the tests can follow the chain.

import { DOOR_CODE } from './config.js';
import {
  ITEM_KEY, ITEM_NOTE, ITEM_PHOTO, PANEL_KEYPAD, PANEL_NONE, PANEL_SAFE, PANEL_VIEW,
  SCREEN_PLAY, SCREEN_WIN, locksSolved, nextHint, safeCodeCorrect,
} from './state.js';

export const EVENT_PICKUP = 'pickup';
export const EVENT_UNLOCK = 'unlock';
export const EVENT_ERROR = 'error';
export const EVENT_WIN = 'win';
export const EVENT_CLICK = 'click';
export const EVENT_PANEL = 'panel';

function say(state, text) {
  state.message = text;
  state.messageUntil = state.time + 4;
}

function takeItem(state, item) {
  if (!state.inventory.includes(item)) state.inventory.push(item);
  state.selected = item;
}

/** Click a hotspot in the room. Returns the events it caused. */
export function clickHotspot(state, id) {
  const events = [];
  if (state.screen !== SCREEN_PLAY || state.panel !== PANEL_NONE) return events;

  if (id === 'drawer') {
    if (!state.drawerOpen) {
      state.drawerOpen = true;
      events.push(EVENT_CLICK);
      say(state, 'The drawer slides open. Something brass glints inside.');
    } else if (!state.keyTaken) {
      state.keyTaken = true;
      takeItem(state, ITEM_KEY);
      events.push(EVENT_PICKUP);
      say(state, 'Brass Key taken. It looks old — and well used.');
    } else {
      events.push(EVENT_CLICK);
      say(state, 'The drawer is empty now, except for dust.');
    }
    return events;
  }

  if (id === 'chest') {
    if (!state.chestOpen) {
      if (state.selected === ITEM_KEY) {
        state.chestOpen = true;
        state.selected = null;
        events.push(EVENT_UNLOCK);
        say(state, 'The padlock clicks open. Inside: a folded note.');
      } else if (state.inventory.includes(ITEM_KEY)) {
        events.push(EVENT_ERROR);
        say(state, 'Padlocked. Select the Brass Key in your inventory first, then click the chest.');
      } else {
        events.push(EVENT_ERROR);
        say(state, 'Padlocked tight. It needs a key — a brass one, by the look of it.');
      }
    } else if (!state.noteTaken) {
      state.noteTaken = true;
      takeItem(state, ITEM_NOTE);
      events.push(EVENT_PICKUP);
      say(state, 'Folded Note taken. Click it in your inventory to read it.');
    } else {
      events.push(EVENT_CLICK);
      say(state, 'The chest is empty. Its lid creaks in the draught.');
    }
    return events;
  }

  if (id === 'safe') {
    if (state.safeOpen) {
      if (!state.photoTaken) {
        state.photoTaken = true;
        takeItem(state, ITEM_PHOTO);
        events.push(EVENT_PICKUP);
        say(state, 'Photograph taken. Click it in your inventory to look closely.');
      } else {
        events.push(EVENT_CLICK);
        say(state, 'The safe stands open and empty.');
      }
    } else {
      state.panel = PANEL_SAFE;
      events.push(EVENT_PANEL);
      say(state, 'A three-wheel combination safe. The keeper never wrote the code down… or did he?');
    }
    return events;
  }

  if (id === 'door') {
    if (state.doorOpen) {
      events.push(EVENT_CLICK);
      say(state, 'The door stands open. The night air is waiting.');
    } else {
      events.push(EVENT_ERROR);
      say(state, 'Locked. The keypad beside the door wants four digits.');
    }
    return events;
  }

  if (id === 'keypad') {
    if (state.doorOpen) {
      events.push(EVENT_CLICK);
      say(state, 'The door is already open.');
    } else {
      state.panel = PANEL_KEYPAD;
      state.keypadEntry = '';
      events.push(EVENT_PANEL);
      say(state, 'Four digits. The door remembers the year the light first shone.');
    }
    return events;
  }

  if (id === 'clock') {
    events.push(EVENT_CLICK);
    say(state, 'The clock reads 7:25. It has read 7:25 for as long as anyone can remember.');
    return events;
  }

  if (id === 'painting') {
    events.push(EVENT_CLICK);
    say(state, 'A lighthouse in a storm, painted in oils. The keeper’s eyes follow you across the room.');
    return events;
  }

  if (id === 'bookshelf') {
    if (!state.bookChecked) {
      state.bookChecked = true;
      events.push(EVENT_CLICK);
      say(state, 'Logbooks, tide tables, a novel with a broken spine. One entry is circled: “Wind the clock at 7:25.”');
    } else {
      events.push(EVENT_CLICK);
      say(state, 'The logbooks all say the same thing: the light must never go out.');
    }
    return events;
  }

  if (id === 'window') {
    events.push(EVENT_CLICK);
    say(state, 'Moonlight on black water. The lighthouse beam sweeps past, slow as a heartbeat.');
    return events;
  }

  if (id === 'rug') {
    if (!state.rugChecked) {
      state.rugChecked = true;
      events.push(EVENT_CLICK);
      say(state, 'You lift the corner of the rug. Nothing but dust — and a draught from under the door.');
    } else {
      events.push(EVENT_CLICK);
      say(state, 'Just a rug. The pattern is a compass rose, worn thin at the centre.');
    }
    return events;
  }

  if (id === 'lamp') {
    state.lampOn = !state.lampOn;
    events.push(EVENT_CLICK);
    say(state, state.lampOn ? 'The lamp glows warm again.' : 'You turn the lamp off. The moon does the lighting now.');
    return events;
  }

  return events;
}

/** Turn one safe dial wheel up (+1) or down (−1). */
export function turnSafeDial(state, wheel, direction) {
  if (state.panel !== PANEL_SAFE || state.safeOpen) return;
  state.safeDigits[wheel] = (state.safeDigits[wheel] + direction + 10) % 10;
}

/** Try the safe's combination. Returns the events it caused. */
export function trySafe(state) {
  const events = [];
  if (state.panel !== PANEL_SAFE || state.safeOpen) return events;
  if (safeCodeCorrect(state.safeDigits)) {
    state.safeOpen = true;
    state.panel = PANEL_NONE;
    events.push(EVENT_UNLOCK);
    say(state, 'The safe swings open. Inside: a single photograph, face down.');
  } else {
    state.safeTries += 1;
    state.shakeUntil = state.time + 0.4;
    events.push(EVENT_ERROR);
    say(state, 'Wrong combination. The dials spin back. Think — what hour does this room keep?');
  }
  return events;
}

/** Press a keypad key. Returns the events it caused. */
export function pressKeypad(state, label) {
  const events = [];
  if (state.panel !== PANEL_KEYPAD || state.doorOpen) return events;
  if (label === 'C') {
    state.keypadEntry = '';
    events.push(EVENT_CLICK);
    return events;
  }
  if (label === '✓') return tryKeypad(state);
  if (state.keypadEntry.length < 4) {
    state.keypadEntry += label;
    events.push(EVENT_CLICK);
  }
  return events;
}

function tryKeypad(state) {
  const events = [];
  if (state.keypadEntry === DOOR_CODE) {
    state.doorOpen = true;
    state.panel = PANEL_NONE;
    state.screen = SCREEN_WIN;
    state.winTime = state.time;
    events.push(EVENT_UNLOCK, EVENT_WIN);
    say(state, 'The bolt slides back. The door opens onto the night — you are free.');
  } else {
    state.keypadTries += 1;
    state.keypadEntry = '';
    state.shakeUntil = state.time + 0.4;
    events.push(EVENT_ERROR);
    say(state, 'Wrong code. The keypad blinks red. What year did the light first shine?');
  }
  return events;
}

/** Click an inventory slot: select the item, or open it to read it. */
export function clickInventory(state, index) {
  const events = [];
  if (state.screen !== SCREEN_PLAY || state.panel !== PANEL_NONE) return events;
  const item = state.inventory[index];
  if (!item) return events;
  if (state.selected === item && (item === ITEM_NOTE || item === ITEM_PHOTO)) {
    state.panel = PANEL_VIEW;
    state.viewItem = item;
    events.push(EVENT_PANEL);
  } else {
    state.selected = item;
    events.push(EVENT_CLICK);
    say(state, item === ITEM_KEY ? 'Brass Key selected. It should fit a padlock.' : item === ITEM_NOTE ? 'Folded Note selected. Click it again to read it.' : 'Photograph selected. Click it again to look closely.');
  }
  return events;
}

/** Ask for the next hint. Returns the hint text. */
export function askHint(state) {
  if (state.screen !== SCREEN_PLAY || state.panel !== PANEL_NONE) return null;
  state.hintsUsed += 1;
  const hint = nextHint(state);
  say(state, `Hint: ${hint}`);
  return hint;
}

/** Close whichever panel is open. */
export function closePanel(state) {
  if (state.panel === PANEL_NONE) return;
  state.panel = PANEL_NONE;
  state.viewItem = null;
}

/** The full solve path, as clicks, for the headless test: drawer, key, chest, note, safe 7-2-5, photo, keypad 1-9-1-1. */
export function solvePath() {
  return [
    { kind: 'hotspot', id: 'drawer' },
    { kind: 'hotspot', id: 'drawer' },
    { kind: 'hotspot', id: 'chest' },
    { kind: 'hotspot', id: 'chest' },
    { kind: 'hotspot', id: 'safe' },
    { kind: 'dial', wheel: 0, to: 7 },
    { kind: 'dial', wheel: 1, to: 2 },
    { kind: 'dial', wheel: 2, to: 5 },
    { kind: 'trySafe' },
    { kind: 'hotspot', id: 'safe' },
    { kind: 'hotspot', id: 'keypad' },
    { kind: 'key', label: '1' },
    { kind: 'key', label: '9' },
    { kind: 'key', label: '1' },
    { kind: 'key', label: '1' },
    { kind: 'key', label: '✓' },
  ];
}

/** Play one solve-path step against a state; returns its events. */
export function playStep(state, step) {
  if (step.kind === 'hotspot') return clickHotspot(state, step.id);
  if (step.kind === 'dial') {
    while (state.safeDigits[step.wheel] !== step.to) turnSafeDial(state, step.wheel, 1);
    return [];
  }
  if (step.kind === 'trySafe') return trySafe(state);
  if (step.kind === 'key') return pressKeypad(state, step.label);
  return [];
}

/** How many locks the player has opened, for the HUD. */
export function locksOpen(state) {
  return locksSolved(state);
}
