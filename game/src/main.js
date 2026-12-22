// Boot and the one loop: clicks are routed to panels, hotspots and the
// inventory in that order, the clock advances while playing, and the renderer
// paints what is there. The game moves between three screens: title, play
// and win.
//
// ?shot=start|play|keypad|end (with &seed=N) stages that scene instead of
// running the loop, paints it twice and sets window.__shotReady.

import { BEST_KEY, HINT_BUTTON, HOTSPOTS, INVENTORY, KEYPAD_CLOSE, KEYPAD_KEYS, MUTE_BUTTON, SAFE_CLOSE, SAFE_DIGITS, SAFE_DOWN, SAFE_OPEN, SAFE_UP, VIEW_CLOSE } from './config.js';
import { createAudio } from './audio.js';
import { ACTION_CLOSE, ACTION_CONFIRM, ACTION_HINT, ACTION_MUTE, ACTION_RESTART, createInput, inside } from './input.js';
import { createRenderer } from './render.js';
import { shotFromUrl, stagedState } from './shots.js';
import { PANEL_KEYPAD, PANEL_NONE, PANEL_SAFE, PANEL_VIEW, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN, createState, resetState } from './state.js';
import { EVENT_ERROR, EVENT_PICKUP, EVENT_UNLOCK, EVENT_WIN, askHint, clickHotspot, clickInventory, closePanel, pressKeypad, trySafe, turnSafeDial } from './puzzles.js';

const params = new URLSearchParams(window.location.search);
const shot = shotFromUrl();
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);
void seed; // The room is fixed; the seed is accepted for the query contract.

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const state = createState();
const renderer = createRenderer(canvas);
const audio = createAudio();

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
    // Storage can be off (private windows): the best time then lasts this visit only.
  }
}

function runShot(name) {
  const staged = stagedState(name);
  Object.assign(state, staged);
  const best = staged.screen === SCREEN_WIN ? staged.best : readBest();
  state.best = best;
  let painted = 0;
  function paint() {
    renderer.draw(state, best);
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
  state.best = best;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function playEvents(events) {
    for (const event of events) {
      if (event === EVENT_PICKUP) audio.pickup();
      else if (event === EVENT_UNLOCK) audio.unlockSound();
      else if (event === EVENT_ERROR) audio.error();
      else if (event === EVENT_WIN) audio.win();
      else audio.click();
    }
  }

  function startGame() {
    resetState(state);
    state.best = best;
    screen = SCREEN_PLAY;
    state.screen = SCREEN_PLAY;
    state.message = 'Click around the room. Everything you need is already here.';
    state.messageUntil = 4;
    announce('Playing. Find three locks and escape the keeper’s study.');
  }

  function endGame() {
    screen = SCREEN_WIN;
    state.screen = SCREEN_WIN;
    if (best === 0 || state.winTime < best) {
      best = state.winTime;
      state.best = best;
      saveBest(best);
    }
    announce(`You escaped in ${state.winTime} seconds.`);
  }

  /** Route one click: panels first, then inventory and buttons, then the room. */
  function handleClick(point) {
    if (screen !== SCREEN_PLAY) return;
    audio.unlock();

    if (state.panel === PANEL_SAFE) {
      for (let i = 0; i < 3; i += 1) {
        if (inside(point, SAFE_UP[i])) { turnSafeDial(state, i, 1); audio.tick(); return; }
        if (inside(point, SAFE_DOWN[i])) { turnSafeDial(state, i, -1); audio.tick(); return; }
      }
      if (inside(point, SAFE_OPEN)) { playEvents(trySafe(state)); return; }
      if (inside(point, SAFE_CLOSE)) { closePanel(state); audio.click(); return; }
      return;
    }
    if (state.panel === PANEL_KEYPAD) {
      for (const key of KEYPAD_KEYS) {
        if (inside(point, key)) { playEvents(pressKeypad(state, key.label)); if (state.screen === SCREEN_WIN) endGame(); return; }
      }
      if (inside(point, KEYPAD_CLOSE)) { closePanel(state); audio.click(); return; }
      return;
    }
    if (state.panel === PANEL_VIEW) {
      if (inside(point, VIEW_CLOSE)) { closePanel(state); audio.click(); }
      return;
    }

    // Inventory slots.
    for (let i = 0; i < INVENTORY.slots; i += 1) {
      const slot = { x: INVENTORY.x + 96 + i * (INVENTORY.slot + INVENTORY.gap), y: INVENTORY.y, w: INVENTORY.slot, h: 32 };
      if (inside(point, slot)) { playEvents(clickInventory(state, i)); return; }
    }
    if (inside(point, HINT_BUTTON)) {
      const hint = askHint(state);
      if (hint) audio.panel();
      return;
    }
    if (inside(point, MUTE_BUTTON)) {
      state.muted = !state.muted;
      audio.setMuted(state.muted);
      audio.click();
      return;
    }

    // The room's hotspots, checked in the order that keeps small ones first.
    const order = ['lamp', 'drawer', 'keypad', 'safe', 'chest', 'door', 'clock', 'painting', 'bookshelf', 'window', 'rug'];
    for (const id of order) {
      if (inside(point, HOTSPOTS[id])) {
        const before = state.doorOpen;
        playEvents(clickHotspot(state, id));
        void before;
        return;
      }
    }
    // Clicked bare wall or floor: deselect.
    if (state.selected !== null) {
      state.selected = null;
      audio.click();
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      state.muted = !state.muted;
      audio.setMuted(state.muted);
    }
    if (actions & ACTION_RESTART && (screen === SCREEN_PLAY || screen === SCREEN_WIN)) {
      startGame();
      return;
    }
    if (actions & ACTION_CLOSE && state.panel !== PANEL_NONE) {
      closePanel(state);
      audio.click();
      return;
    }
    if (actions & ACTION_HINT) {
      const hint = askHint(state);
      if (hint) audio.panel();
      return;
    }
    if (actions & ACTION_CONFIRM) {
      audio.unlock();
      if (screen === SCREEN_TITLE) startGame();
      else if (screen === SCREEN_WIN) screen = SCREEN_TITLE, state.screen = SCREEN_TITLE;
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.25);
    last = now;
    handleActions();
    for (const point of input.takeClicks()) {
      if (screen === SCREEN_TITLE) startGame();
      else handleClick(point);
    }
    if (screen === SCREEN_PLAY) state.time += dt;
    else if (screen === SCREEN_TITLE) state.time += dt;
    renderer.draw(state, best);
  }

  document.addEventListener('visibilitychange', () => {
    // The clock keeps running; the room is a single frame, so nothing is lost.
  });

  announce('The Keeper’s Study. Press Enter or click to begin.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
