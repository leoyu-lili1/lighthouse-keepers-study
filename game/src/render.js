// Drawing only: the room's state and the current screen in, pixels out.
// The 1280x480 stage is scaled to fit the window and centred. Everything
// is drawn in code — wood, brass, moonlight, paper — no image files.
// Text that holds a number is rebuilt only when the number changes.

import {
  DESK, FIELD, FLOOR_Y, HINT_BUTTON, HOTSPOTS, INVENTORY, KEYPAD_CLOSE, KEYPAD_KEYS,
  KEYPAD_PANEL, MUTE_BUTTON, PALETTE, SAFE_CLOSE, SAFE_DIGITS, SAFE_DOWN, SAFE_OPEN,
  SAFE_PANEL, SAFE_UP, VIEW_CLOSE, VIEW_PANEL,
} from './config.js';
import { ITEM_NAMES, ITEM_KEY, ITEM_NOTE, ITEM_PHOTO, PANEL_KEYPAD, PANEL_SAFE, PANEL_VIEW, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN, locksSolved } from './state.js';

const SERIF = "Georgia, 'Times New Roman', serif";
const SANS = "'Trebuchet MS', Verdana, sans-serif";

/** Format seconds as MM:SS. */
export function formatTime(seconds) {
  const total = Math.max(0, Math.floor(seconds));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function cachedLabel(prefix) {
  let value = -1;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const locksLabel = cachedLabel('Locks ');
  const fonts = new Map();

  function font(size, family) {
    const key = `${size}|${family}`;
    if (!fonts.has(key)) fonts.set(key, `${size}px ${family}`);
    return fonts.get(key);
  }

  function text(value, x, y, size, color, align = 'left', family = SANS, baseline = 'alphabetic') {
    context.font = font(size, family);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = baseline;
    context.fillText(value, x, y);
  }

  function rect(x, y, w, h, color) {
    context.fillStyle = color;
    context.fillRect(x, y, w, h);
  }

  function roundRectPath(x, y, w, h, r) {
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + w, y, x + w, y + h, r);
    context.arcTo(x + w, y + h, x, y + h, r);
    context.arcTo(x, y + h, x, y, r);
    context.arcTo(x, y, x + w, y, r);
    context.closePath();
  }

  function panel(x, y, w, h, fill = PALETTE.panel) {
    context.fillStyle = PALETTE.panelEdge;
    roundRectPath(x - 2, y - 2, w + 4, h + 4, 10);
    context.fill();
    context.fillStyle = fill;
    roundRectPath(x, y, w, h, 8);
    context.fill();
  }

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  // ---- the room ----

  function drawWallAndFloor() {
    rect(0, 0, FIELD.width, FLOOR_Y, PALETTE.wall);
    rect(0, 0, FIELD.width, 36, PALETTE.wallDark);
    // Wainscot line and skirting.
    rect(0, 284, FIELD.width, 16, PALETTE.wainscot);
    rect(0, 296, FIELD.width, 4, PALETTE.woodDark);
    // Floor planks.
    rect(0, FLOOR_Y, FIELD.width, 100, PALETTE.floor);
    for (let i = 0; i < 16; i += 1) {
      rect(i * 80, FLOOR_Y, 2, 100, PALETTE.floorDark);
    }
    rect(0, FLOOR_Y + 46, FIELD.width, 2, PALETTE.floorDark);
    // Wall shading: a soft moonlit gradient from the window side.
    const grad = context.createLinearGradient(0, 0, FIELD.width, 0);
    grad.addColorStop(0, 'rgba(120,150,220,0.10)');
    grad.addColorStop(0.5, 'rgba(0,0,0,0)');
    grad.addColorStop(1, 'rgba(0,0,0,0.16)');
    context.fillStyle = grad;
    context.fillRect(0, 36, FIELD.width, FLOOR_Y - 36);
  }

  function drawWindow(state) {
    const r = HOTSPOTS.window;
    // Frame and curtains.
    rect(r.x - 8, r.y - 8, r.w + 16, r.h + 16, PALETTE.woodDark);
    rect(r.x - 8, r.y - 8, 18, r.h + 16, '#5a1f24');
    rect(r.x + r.w - 10, r.y - 8, 18, r.h + 16, '#5a1f24');
    // Night sky, moon and sea.
    const sky = context.createLinearGradient(0, r.y, 0, r.y + r.h);
    sky.addColorStop(0, '#0b1530');
    sky.addColorStop(0.62, '#12233d');
    sky.addColorStop(0.62, PALETTE.sea);
    sky.addColorStop(1, PALETTE.seaLight);
    context.fillStyle = sky;
    context.fillRect(r.x, r.y, r.w, r.h);
    // Stars.
    context.fillStyle = '#dfe8ff';
    const stars = [[18, 16], [52, 30], [96, 12], [130, 38], [150, 20], [36, 52], [118, 58]];
    for (const [sx, sy] of stars) context.fillRect(r.x + sx, r.y + sy, 2, 2);
    // Moon and its reflection.
    context.fillStyle = PALETTE.moon;
    context.beginPath();
    context.arc(r.x + 118, r.y + 34, 20, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = 'rgba(244,241,222,0.25)';
    context.fillRect(r.x + 104, r.y + 96, 28, 4);
    context.fillRect(r.x + 110, r.y + 108, 16, 4);
    context.fillRect(r.x + 106, r.y + 120, 24, 4);
    // The lighthouse beam sweeping past.
    const sweep = 0.5 + 0.5 * Math.sin(state.time * 0.5);
    context.fillStyle = `rgba(255,240,180,${0.10 + 0.12 * sweep})`;
    context.beginPath();
    context.moveTo(r.x + 20, r.y + 92);
    context.lineTo(r.x + 150, r.y + 60 + 30 * sweep);
    context.lineTo(r.x + 150, r.y + 92);
    context.closePath();
    context.fill();
    // Mullions.
    rect(r.x + r.w / 2 - 2, r.y, 4, r.h, PALETTE.woodDark);
    rect(r.x, r.y + 88, r.w, 4, PALETTE.woodDark);
    text('WINDOW', r.x + r.w / 2, r.y + r.h + 16, 11, PALETTE.muted, 'center');
  }

  function drawPainting() {
    const r = HOTSPOTS.painting;
    rect(r.x - 6, r.y - 6, r.w + 12, r.h + 12, PALETTE.brassDark);
    rect(r.x - 3, r.y - 3, r.w + 6, r.h + 6, PALETTE.brass);
    // A lighthouse in a storm, in oils.
    const sky = context.createLinearGradient(0, r.y, 0, r.y + r.h * 0.6);
    sky.addColorStop(0, '#3a2f4d');
    sky.addColorStop(1, '#7a5a3a');
    context.fillStyle = sky;
    context.fillRect(r.x, r.y, r.w, r.h * 0.6);
    context.fillStyle = '#1c2f4a';
    context.fillRect(r.x, r.y + r.h * 0.6, r.w, r.h * 0.4);
    // Tower.
    context.fillStyle = '#e8dcc0';
    context.beginPath();
    context.moveTo(r.x + 58, r.y + 88);
    context.lineTo(r.x + 66, r.y + 18);
    context.lineTo(r.x + 74, r.y + 18);
    context.lineTo(r.x + 82, r.y + 88);
    context.closePath();
    context.fill();
    context.fillStyle = '#c0392b';
    context.fillRect(r.x + 64, r.y + 14, 14, 8);
    // Beam.
    context.fillStyle = 'rgba(255,240,180,0.55)';
    context.beginPath();
    context.moveTo(r.x + 71, r.y + 18);
    context.lineTo(r.x + 128, r.y + 6);
    context.lineTo(r.x + 128, r.y + 30);
    context.closePath();
    context.fill();
    // Waves.
    context.strokeStyle = 'rgba(232,220,192,0.7)';
    context.lineWidth = 2;
    for (const wy of [96, 108]) {
      context.beginPath();
      context.moveTo(r.x + 8, r.y + wy);
      context.quadraticCurveTo(r.x + 40, r.y + wy - 8, r.x + 70, r.y + wy);
      context.quadraticCurveTo(r.x + 100, r.y + wy + 8, r.x + 124, r.y + wy);
      context.stroke();
    }
    text('THE LIGHT, IN A STORM', r.x + r.w / 2, r.y + r.h + 16, 11, PALETTE.muted, 'center');
  }

  function drawClock() {
    const r = HOTSPOTS.clock;
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2;
    context.fillStyle = PALETTE.brassDark;
    context.beginPath();
    context.arc(cx, cy, 46, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.paper;
    context.beginPath();
    context.arc(cx, cy, 40, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.ink;
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
      const x1 = cx + Math.cos(a) * 34;
      const y1 = cy + Math.sin(a) * 34;
      const x2 = cx + Math.cos(a) * 38;
      const y2 = cy + Math.sin(a) * 38;
      context.strokeStyle = PALETTE.ink;
      context.lineWidth = i % 3 === 0 ? 3 : 1;
      context.beginPath();
      context.moveTo(x1, y1);
      context.lineTo(x2, y2);
      context.stroke();
    }
    // Hands: 7:25, the hour the room keeps.
    const hourAngle = ((7 + 25 / 60) / 12) * Math.PI * 2 - Math.PI / 2;
    const minAngle = (25 / 60) * Math.PI * 2 - Math.PI / 2;
    context.strokeStyle = PALETTE.ink;
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(cx, cy);
    context.lineTo(cx + Math.cos(hourAngle) * 20, cy + Math.sin(hourAngle) * 20);
    context.stroke();
    context.lineWidth = 2.5;
    context.beginPath();
    context.moveTo(cx, cy);
    context.lineTo(cx + Math.cos(minAngle) * 32, cy + Math.sin(minAngle) * 32);
    context.stroke();
    context.fillStyle = PALETTE.brass;
    context.beginPath();
    context.arc(cx, cy, 3, 0, Math.PI * 2);
    context.fill();
    text('7:25 — THE KEEPER’S HOUR', cx, r.y + r.h + 16, 11, PALETTE.brassLight, 'center');
  }

  function drawBookshelf(state) {
    const r = HOTSPOTS.bookshelf;
    rect(r.x - 6, r.y - 6, r.w + 12, r.h + 12, PALETTE.woodDark);
    rect(r.x, r.y, r.w, r.h, PALETTE.wood);
    const spineColors = ['#7a2e2e', '#2e5a7a', '#4a6b2e', '#8a6d1a', '#5a3a6b', '#2e6b5a', '#8a4a2e', '#3a3a6b'];
    for (let shelf = 0; shelf < 3; shelf += 1) {
      const sy = r.y + 12 + shelf * 74;
      rect(r.x + 6, sy + 58, r.w - 12, 6, PALETTE.woodDark);
      let bx = r.x + 10;
      let i = 0;
      while (bx < r.x + r.w - 18) {
        const bw = 12 + ((shelf * 7 + i * 13) % 9);
        const bh = 46 + ((shelf * 3 + i * 7) % 12);
        context.fillStyle = spineColors[(shelf * 3 + i) % spineColors.length];
        context.fillRect(bx, sy + 58 - bh, bw, bh);
        context.fillStyle = 'rgba(232,220,192,0.55)';
        context.fillRect(bx + 2, sy + 58 - bh + 8, bw - 4, 3);
        bx += bw + 2;
        i += 1;
      }
    }
    // One logbook sticks out — the circled entry.
    context.fillStyle = '#c0392b';
    context.fillRect(r.x + 30, r.y + 12 + 74 - 6, 16, 56);
    text('LOGBOOKS & TIDE TABLES', r.x + r.w / 2, r.y + r.h + 16, 11, PALETTE.muted, 'center');
    if (state.bookChecked) {
      text('“Wind the clock at 7:25.”', r.x + r.w / 2, r.y + r.h + 32, 11, PALETTE.brassLight, 'center');
    }
  }

  function drawSafe(state) {
    const r = HOTSPOTS.safe;
    rect(r.x - 4, r.y - 4, r.w + 8, r.h + 8, PALETTE.woodDark);
    if (state.safeOpen) {
      // Door swung open, dark inside, photograph gone or waiting.
      rect(r.x, r.y, r.w, r.h, '#0d0f16');
      context.fillStyle = '#2a2f3d';
      context.beginPath();
      context.moveTo(r.x, r.y);
      context.lineTo(r.x - 26, r.y + 14);
      context.lineTo(r.x - 26, r.y + r.h - 6);
      context.lineTo(r.x, r.y + r.h);
      context.closePath();
      context.fill();
      if (!state.photoTaken) {
        context.fillStyle = PALETTE.paper;
        context.fillRect(r.x + 22, r.y + 38, 52, 36);
        context.fillStyle = PALETTE.ink;
        context.fillRect(r.x + 30, r.y + 46, 36, 20);
      }
    } else {
      const steel = context.createLinearGradient(r.x, r.y, r.x + r.w, r.y + r.h);
      steel.addColorStop(0, '#4a5568');
      steel.addColorStop(0.5, '#2f3847');
      steel.addColorStop(1, '#1e2530');
      context.fillStyle = steel;
      context.fillRect(r.x, r.y, r.w, r.h);
      context.fillStyle = PALETTE.brassDark;
      context.beginPath();
      context.arc(r.x + r.w / 2, r.y + 46, 22, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = PALETTE.brass;
      context.beginPath();
      context.arc(r.x + r.w / 2, r.y + 46, 17, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = PALETTE.brassDark;
      context.lineWidth = 2;
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2;
        context.beginPath();
        context.moveTo(r.x + r.w / 2 + Math.cos(a) * 10, r.y + 46 + Math.sin(a) * 10);
        context.lineTo(r.x + r.w / 2 + Math.cos(a) * 16, r.y + 46 + Math.sin(a) * 16);
        context.stroke();
      }
      context.fillStyle = PALETTE.brassDark;
      context.fillRect(r.x + 12, r.y + 82, 14, 8);
      context.fillRect(r.x + r.w - 26, r.y + 82, 14, 8);
    }
    text(state.safeOpen ? 'SAFE — OPEN' : 'SAFE · 3-DIGIT DIAL', r.x + r.w / 2, r.y + r.h + 16, 11, PALETTE.muted, 'center');
  }

  function drawDoor(state) {
    const r = HOTSPOTS.door;
    rect(r.x - 8, r.y - 8, r.w + 16, r.h + 8, PALETTE.woodDark);
    if (state.doorOpen) {
      // Open onto the night: moon, sea, stars, and light spilling in.
      const night = context.createLinearGradient(0, r.y, 0, r.y + r.h);
      night.addColorStop(0, '#0b1530');
      night.addColorStop(0.7, '#12233d');
      night.addColorStop(1, PALETTE.sea);
      context.fillStyle = night;
      context.fillRect(r.x, r.y, r.w, r.h);
      context.fillStyle = '#dfe8ff';
      const stars = [[20, 30], [60, 18], [100, 44], [34, 70], [118, 22], [84, 84]];
      for (const [sx, sy] of stars) context.fillRect(r.x + sx, r.y + sy, 2, 2);
      context.fillStyle = PALETTE.moon;
      context.beginPath();
      context.arc(r.x + 96, r.y + 46, 16, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = 'rgba(255,240,180,0.18)';
      context.beginPath();
      context.moveTo(r.x, r.y + r.h);
      context.lineTo(r.x + r.w, r.y + r.h);
      context.lineTo(r.x + r.w + 40, r.y + r.h + 60);
      context.lineTo(r.x - 40, r.y + r.h + 60);
      context.closePath();
      context.fill();
    } else {
      const wood = context.createLinearGradient(r.x, r.y, r.x + r.w, r.y);
      wood.addColorStop(0, PALETTE.wood);
      wood.addColorStop(0.5, PALETTE.woodLight);
      wood.addColorStop(1, PALETTE.wood);
      context.fillStyle = wood;
      context.fillRect(r.x, r.y, r.w, r.h);
      context.strokeStyle = PALETTE.woodDark;
      context.lineWidth = 3;
      for (const py of [26, 96]) {
        context.strokeRect(r.x + 16, r.y + py, r.w - 32, 58);
      }
      context.fillStyle = PALETTE.brass;
      context.beginPath();
      context.arc(r.x + 22, r.y + 158, 8, 0, Math.PI * 2);
      context.fill();
    }
    // Keypad beside the door.
    const k = HOTSPOTS.keypad;
    rect(k.x - 3, k.y - 3, k.w + 6, k.h + 6, PALETTE.woodDark);
    rect(k.x, k.y, k.w, k.h, '#1a2438');
    context.fillStyle = state.doorOpen ? PALETTE.green : PALETTE.red;
    for (let i = 0; i < 4; i += 1) {
      context.beginPath();
      context.arc(k.x + 10 + i * 10, k.y + 12, 3, 0, Math.PI * 2);
      context.fill();
    }
    context.fillStyle = PALETTE.brassLight;
    context.fillRect(k.x + 8, k.y + 24, k.w - 16, 2);
    context.fillStyle = PALETTE.muted;
    context.font = font(9, SANS);
    context.textAlign = 'center';
    context.fillText('KEYPAD', k.x + k.w / 2, k.y + 52);
    text('THE EXIT', r.x + r.w / 2, r.y + r.h + 16, 11, PALETTE.muted, 'center');
  }

  function drawDesk(state) {
    // Desk body and drawer.
    rect(DESK.x, DESK.y, DESK.w, DESK.h, PALETTE.wood);
    rect(DESK.x, DESK.y, DESK.w, 8, PALETTE.woodLight);
    const d = HOTSPOTS.drawer;
    rect(d.x, d.y, d.w, d.h, state.drawerOpen ? '#3a2412' : PALETTE.woodDark);
    context.strokeStyle = PALETTE.woodDark;
    context.lineWidth = 2;
    context.strokeRect(d.x, d.y, d.w, d.h);
    if (state.drawerOpen) {
      rect(d.x + 6, d.y + 4, d.w - 12, 12, '#241608');
      if (!state.keyTaken) {
        // The brass key glints in the drawer.
        const glint = 0.6 + 0.4 * Math.sin(state.time * 3);
        context.fillStyle = `rgba(232,200,90,${glint})`;
        context.beginPath();
        context.arc(d.x + 60, d.y + 24, 7, 0, Math.PI * 2);
        context.fill();
        context.fillRect(d.x + 66, d.y + 21, 22, 5);
        context.fillRect(d.x + 80, d.y + 21, 4, 12);
        context.fillRect(d.x + 88, d.y + 21, 4, 9);
      }
    } else {
      context.fillStyle = PALETTE.brass;
      context.fillRect(d.x + d.w / 2 - 14, d.y + d.h / 2 - 3, 28, 6);
    }
    // Papers, inkwell and the lamp on the desktop.
    context.fillStyle = PALETTE.paper;
    context.save();
    context.translate(DESK.x + 210, DESK.y - 6);
    context.rotate(-0.06);
    context.fillRect(0, 0, 64, 40);
    context.restore();
    context.strokeStyle = PALETTE.ink;
    context.lineWidth = 1;
    for (let i = 0; i < 3; i += 1) {
      context.beginPath();
      context.moveTo(DESK.x + 218, DESK.y + 6 + i * 9);
      context.lineTo(DESK.x + 262, DESK.y + 6 + i * 9);
      context.stroke();
    }
    context.fillStyle = '#1c2733';
    context.fillRect(DESK.x + 286, DESK.y - 2, 14, 12);
    // Lamp.
    const l = HOTSPOTS.lamp;
    context.fillStyle = PALETTE.brassDark;
    context.fillRect(l.x + 22, l.y + 34, 12, 14);
    context.fillStyle = state.lampOn ? PALETTE.brassLight : '#6b6b5a';
    context.beginPath();
    context.moveTo(l.x + 8, l.y + 34);
    context.lineTo(l.x + 48, l.y + 34);
    context.lineTo(l.x + 40, l.y + 8);
    context.lineTo(l.x + 16, l.y + 8);
    context.closePath();
    context.fill();
    if (state.lampOn) {
      const glow = context.createRadialGradient(l.x + 28, l.y + 40, 4, l.x + 28, l.y + 40, 90);
      glow.addColorStop(0, 'rgba(255,210,122,0.28)');
      glow.addColorStop(1, 'rgba(255,210,122,0)');
      context.fillStyle = glow;
      context.fillRect(l.x - 70, l.y - 60, 200, 160);
    }
    text('DESK — THE DRAWER HIDES SOMETHING', DESK.x + DESK.w / 2, DESK.y + DESK.h + 14, 11, PALETTE.muted, 'center');
  }

  function drawRug(state) {
    const r = HOTSPOTS.rug;
    context.fillStyle = '#5a2e2e';
    context.beginPath();
    context.ellipse(r.x + r.w / 2, r.y + r.h / 2, r.w / 2, r.h / 2, 0, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = PALETTE.brass;
    context.lineWidth = 2;
    context.beginPath();
    context.ellipse(r.x + r.w / 2, r.y + r.h / 2, r.w / 2 - 10, r.h / 2 - 8, 0, 0, Math.PI * 2);
    context.stroke();
    // Compass rose at the centre.
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2;
    context.fillStyle = PALETTE.brassLight;
    context.beginPath();
    context.moveTo(cx, cy - 16);
    context.lineTo(cx + 5, cy);
    context.lineTo(cx, cy + 16);
    context.lineTo(cx - 5, cy);
    context.closePath();
    context.fill();
    context.beginPath();
    context.moveTo(cx - 16, cy);
    context.lineTo(cx, cy - 5);
    context.lineTo(cx + 16, cy);
    context.lineTo(cx, cy + 5);
    context.closePath();
    context.fill();
    if (state.rugChecked) {
      context.fillStyle = 'rgba(232,220,192,0.8)';
      context.font = font(10, SANS);
      context.textAlign = 'center';
      context.fillText('lifted once — only dust', cx, r.y + r.h - 6);
    }
  }

  function drawChest(state) {
    const r = HOTSPOTS.chest;
    if (state.chestOpen) {
      // Lid swung back, leaning against the wall behind the chest.
      context.fillStyle = PALETTE.woodDark;
      context.save();
      context.translate(r.x + 8, r.y + 2);
      context.rotate(-0.28);
      context.fillRect(0, -36, r.w - 16, 34);
      context.fillStyle = PALETTE.woodLight;
      context.fillRect(0, -36, r.w - 16, 6);
      context.restore();
      rect(r.x, r.y + 26, r.w, 48, '#241608');
      context.strokeStyle = PALETTE.woodLight;
      context.lineWidth = 3;
      context.strokeRect(r.x, r.y + 26, r.w, 48);
      if (!state.noteTaken) {
        context.fillStyle = PALETTE.paper;
        context.fillRect(r.x + 52, r.y + 36, 46, 28);
        context.strokeStyle = PALETTE.ink;
        context.lineWidth = 1;
        for (let i = 0; i < 3; i += 1) {
          context.beginPath();
          context.moveTo(r.x + 58, r.y + 44 + i * 7);
          context.lineTo(r.x + 92, r.y + 44 + i * 7);
          context.stroke();
        }
      }
    } else {
      const body = context.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
      body.addColorStop(0, PALETTE.woodLight);
      body.addColorStop(1, PALETTE.wood);
      context.fillStyle = body;
      context.fillRect(r.x, r.y, r.w, r.h);
      context.fillStyle = PALETTE.woodDark;
      context.fillRect(r.x, r.y, r.w, 12);
      // Iron bands.
      context.fillStyle = '#2f3847';
      context.fillRect(r.x + 18, r.y, 10, r.h);
      context.fillRect(r.x + r.w - 28, r.y, 10, r.h);
      // The padlock.
      context.fillStyle = PALETTE.brass;
      context.beginPath();
      context.arc(r.x + r.w / 2, r.y + 34, 12, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = PALETTE.brassDark;
      context.lineWidth = 4;
      context.beginPath();
      context.arc(r.x + r.w / 2, r.y + 26, 9, Math.PI, 0);
      context.stroke();
      context.fillStyle = PALETTE.ink;
      context.beginPath();
      context.arc(r.x + r.w / 2, r.y + 34, 3, 0, Math.PI * 2);
      context.fill();
    }
    text(state.chestOpen ? 'CHEST — OPEN' : 'CHEST · PADLOCKED', r.x + r.w / 2, r.y + r.h + 14, 11, PALETTE.muted, 'center');
  }

  // ---- HUD, message, inventory ----

  function drawHud(state) {
    rect(0, 0, FIELD.width, 36, PALETTE.wallDark);
    text('THE KEEPER’S STUDY · 守夜人的书房', 16, 24, 17, PALETTE.text, 'left', SERIF);
    text('TIME ' + formatTime(state.time), FIELD.width / 2 - 40, 24, 16, PALETTE.text, 'left', SANS);
    text(locksLabel(locksSolved(state)) + '/3', FIELD.width - 180, 24, 16, PALETTE.brassLight, 'left', SANS);
    text('H — hint', FIELD.width - 96, 24, 13, PALETTE.muted, 'left', SANS);
  }

  function drawMessage(state) {
    rect(0, 400, FIELD.width, 28, '#141c2e');
    if (state.time < state.messageUntil && state.message) {
      text(state.message, 16, 419, 15, PALETTE.message, 'left', SANS);
    } else {
      text('Click around the room. Everything you need is already here.', 16, 419, 15, PALETTE.muted, 'left', SANS);
    }
  }

  function drawInventory(state) {
    rect(0, 428, FIELD.width, 52, '#0e1524');
    text('INVENTORY', 16, 448, 12, PALETTE.muted, 'left', SANS);
    for (let i = 0; i < INVENTORY.slots; i += 1) {
      const x = INVENTORY.x + 96 + i * (INVENTORY.slot + INVENTORY.gap);
      const y = INVENTORY.y;
      const item = state.inventory[i];
      const selected = item && state.selected === item;
      context.fillStyle = selected ? '#3a2f14' : PALETTE.slot;
      roundRectPath(x, y, INVENTORY.slot, 32, 6);
      context.fill();
      context.strokeStyle = selected ? PALETTE.brassLight : PALETTE.slotEdge;
      context.lineWidth = selected ? 2.5 : 1;
      context.stroke();
      if (item) {
        drawItemIcon(item, x + 14, y + 2, 32);
        text(ITEM_NAMES[item], x + INVENTORY.slot / 2, y + 46, 10, selected ? PALETTE.brassLight : PALETTE.muted, 'center');
      }
    }
    // Hint and mute buttons.
    panel(HINT_BUTTON.x, HINT_BUTTON.y, HINT_BUTTON.w, HINT_BUTTON.h, '#1a2438');
    text('💡 HINT', HINT_BUTTON.x + HINT_BUTTON.w / 2, HINT_BUTTON.y + 21, 14, PALETTE.brassLight, 'center');
    panel(MUTE_BUTTON.x, MUTE_BUTTON.y, MUTE_BUTTON.w, MUTE_BUTTON.h, '#1a2438');
    text(state.muted ? 'MUTED' : 'SOUND', MUTE_BUTTON.x + MUTE_BUTTON.w / 2, MUTE_BUTTON.y + 21, 12, PALETTE.muted, 'center');
  }

  function drawItemIcon(item, x, y, size) {
    const s = size / 40;
    if (item === ITEM_KEY) {
      context.fillStyle = PALETTE.brassLight;
      context.beginPath();
      context.arc(x + 10 * s, y + 14 * s, 7 * s, 0, Math.PI * 2);
      context.fill();
      context.fillRect(x + 16 * s, y + 11 * s, 20 * s, 5 * s);
      context.fillRect(x + 28 * s, y + 11 * s, 4 * s, 11 * s);
      context.fillRect(x + 34 * s, y + 11 * s, 4 * s, 8 * s);
    } else if (item === ITEM_NOTE) {
      context.fillStyle = PALETTE.paper;
      context.fillRect(x + 8 * s, y + 4 * s, 24 * s, 30 * s);
      context.strokeStyle = PALETTE.ink;
      context.lineWidth = 1;
      for (let i = 0; i < 3; i += 1) {
        context.beginPath();
        context.moveTo(x + 12 * s, y + 12 * s + i * 7 * s);
        context.lineTo(x + 28 * s, y + 12 * s + i * 7 * s);
        context.stroke();
      }
    } else if (item === ITEM_PHOTO) {
      context.fillStyle = '#20242e';
      context.fillRect(x + 6 * s, y + 4 * s, 28 * s, 30 * s);
      context.fillStyle = PALETTE.paper;
      context.fillRect(x + 9 * s, y + 7 * s, 22 * s, 24 * s);
      context.fillStyle = '#5a6b8a';
      context.fillRect(x + 11 * s, y + 9 * s, 18 * s, 10 * s);
      context.fillStyle = '#e8dcc0';
      context.fillRect(x + 18 * s, y + 9 * s, 4 * s, 12 * s);
      context.fillStyle = PALETTE.ink;
      context.fillRect(x + 11 * s, y + 22 * s, 18 * s, 6 * s);
    }
  }

  // ---- panels ----

  function drawCloseButton(r) {
    panel(r.x, r.y, r.w, r.h, '#2a3448');
    text('✕', r.x + r.w / 2, r.y + 19, 14, PALETTE.text, 'center');
  }

  function shakeOffset(state) {
    if (state.time >= state.shakeUntil) return 0;
    return Math.sin(state.time * 70) * 4;
  }

  function drawSafePanel(state) {
    const dx = shakeOffset(state);
    context.save();
    context.translate(dx, 0);
    panel(SAFE_PANEL.x, SAFE_PANEL.y, SAFE_PANEL.w, SAFE_PANEL.h);
    text('THE KEEPER’S SAFE', SAFE_PANEL.x + SAFE_PANEL.w / 2, SAFE_PANEL.y + 40, 24, PALETTE.text, 'center', SERIF);
    text('Three wheels. The keeper never wrote the code down —', SAFE_PANEL.x + SAFE_PANEL.w / 2, SAFE_PANEL.y + 66, 14, PALETTE.muted, 'center');
    text('but this room keeps his hour.', SAFE_PANEL.x + SAFE_PANEL.w / 2, SAFE_PANEL.y + 86, 14, PALETTE.muted, 'center');
    for (let i = 0; i < 3; i += 1) {
      const up = SAFE_UP[i];
      const dn = SAFE_DOWN[i];
      const dg = SAFE_DIGITS[i];
      panel(up.x, up.y, up.w, up.h, '#2a3448');
      text('▲', up.x + up.w / 2, up.y + 22, 15, PALETTE.brassLight, 'center');
      panel(dn.x, dn.y, dn.w, dn.h, '#2a3448');
      text('▼', dn.x + dn.w / 2, dn.y + 22, 15, PALETTE.brassLight, 'center');
      context.fillStyle = '#0d1420';
      roundRectPath(dg.x, dg.y, dg.w, dg.h, 6);
      context.fill();
      context.strokeStyle = PALETTE.brass;
      context.lineWidth = 2;
      context.stroke();
      text(String(state.safeDigits[i]), dg.x + dg.w / 2, dg.y + 62, 52, PALETTE.brassLight, 'center', SERIF);
    }
    panel(SAFE_OPEN.x, SAFE_OPEN.y, SAFE_OPEN.w, SAFE_OPEN.h, '#2e5a3a');
    text('OPEN THE SAFE', SAFE_OPEN.x + SAFE_OPEN.w / 2, SAFE_OPEN.y + 23, 15, '#eaf6ee', 'center');
    if (state.safeTries > 0) {
      text(`Wrong ${state.safeTries} time${state.safeTries > 1 ? 's' : ''} — the room keeps an hour. Look at the wall.`, SAFE_PANEL.x + SAFE_PANEL.w / 2, SAFE_PANEL.y + 300 - 8, 12, '#e08a7a', 'center');
    }
    drawCloseButton(SAFE_CLOSE);
    context.restore();
  }

  function drawKeypadPanel(state) {
    const dx = shakeOffset(state);
    context.save();
    context.translate(dx, 0);
    panel(KEYPAD_PANEL.x, KEYPAD_PANEL.y, KEYPAD_PANEL.w, KEYPAD_PANEL.h);
    text('EXIT DOOR — KEYPAD', KEYPAD_PANEL.x + KEYPAD_PANEL.w / 2, KEYPAD_PANEL.y + 40, 22, PALETTE.text, 'center', SERIF);
    text('Four digits. The door remembers the year the light first shone.', KEYPAD_PANEL.x + KEYPAD_PANEL.w / 2, KEYPAD_PANEL.y + 64, 13, PALETTE.muted, 'center');
    // Entry display.
    context.fillStyle = '#0d1420';
    roundRectPath(KEYPAD_PANEL.x + 78, KEYPAD_PANEL.y + 76, 220, 32, 6);
    context.fill();
    const shown = state.keypadEntry.padEnd(4, '·');
    text(shown.split('').join('  '), KEYPAD_PANEL.x + KEYPAD_PANEL.w / 2, KEYPAD_PANEL.y + 100, 22, PALETTE.brassLight, 'center', SERIF);
    for (const key of KEYPAD_KEYS) {
      panel(key.x, key.y, key.w, key.h, key.label === '✓' ? '#2e5a3a' : '#2a3448');
      text(key.label, key.x + key.w / 2, key.y + 29, 18, key.label === '✓' ? '#eaf6ee' : PALETTE.text, 'center');
    }
    if (state.keypadTries > 0) {
      text(`Wrong ${state.keypadTries} time${state.keypadTries > 1 ? 's' : ''} — check the photograph.`, KEYPAD_PANEL.x + KEYPAD_PANEL.w / 2, KEYPAD_PANEL.y + 330, 12, '#e08a7a', 'center');
    }
    drawCloseButton(KEYPAD_CLOSE);
    context.restore();
  }

  function drawViewPanel(state) {
    panel(VIEW_PANEL.x, VIEW_PANEL.y, VIEW_PANEL.w, VIEW_PANEL.h);
    if (state.viewItem === ITEM_NOTE) {
      text('FOLDED NOTE', VIEW_PANEL.x + VIEW_PANEL.w / 2, VIEW_PANEL.y + 44, 24, PALETTE.text, 'center', SERIF);
      context.fillStyle = PALETTE.paper;
      roundRectPath(VIEW_PANEL.x + 90, VIEW_PANEL.y + 66, 420, 170, 4);
      context.fill();
      context.fillStyle = PALETTE.ink;
      context.font = font(19, SERIF);
      context.textAlign = 'center';
      const lines = [
        '“My safe keeps the hour I wind the clock.',
        'I never wrote the number down —',
        'the room itself remembers it.”',
        '',
        '— E. Marlowe, keeper',
      ];
      lines.forEach((line, i) => {
        context.fillText(line, VIEW_PANEL.x + VIEW_PANEL.w / 2, VIEW_PANEL.y + 116 + i * 28);
      });
    } else if (state.viewItem === ITEM_PHOTO) {
      text('PHOTOGRAPH — FACE DOWN, THEN TURNED', VIEW_PANEL.x + VIEW_PANEL.w / 2, VIEW_PANEL.y + 44, 22, PALETTE.text, 'center', SERIF);
      context.fillStyle = '#20242e';
      context.fillRect(VIEW_PANEL.x + 210, VIEW_PANEL.y + 66, 180, 120);
      context.fillStyle = PALETTE.paper;
      context.fillRect(VIEW_PANEL.x + 218, VIEW_PANEL.y + 74, 164, 104);
      context.fillStyle = '#5a6b8a';
      context.fillRect(VIEW_PANEL.x + 222, VIEW_PANEL.y + 78, 156, 62);
      context.fillStyle = '#e8dcc0';
      context.fillRect(VIEW_PANEL.x + 288, VIEW_PANEL.y + 78, 16, 46);
      context.fillStyle = PALETTE.ink;
      context.font = font(16, SERIF);
      context.textAlign = 'center';
      context.fillText('“First light — 1911”', VIEW_PANEL.x + VIEW_PANEL.w / 2, VIEW_PANEL.y + 162);
      text('On the back, in pencil: “1911 — the year the light first shone.”', VIEW_PANEL.x + VIEW_PANEL.w / 2, VIEW_PANEL.y + 224, 15, PALETTE.muted, 'center');
      text('The door keypad wants four digits.', VIEW_PANEL.x + VIEW_PANEL.w / 2, VIEW_PANEL.y + 250, 15, PALETTE.brassLight, 'center');
    }
    drawCloseButton(VIEW_CLOSE);
  }

  // ---- screens ----

  function drawTitle(state) {
    context.fillStyle = 'rgba(6,9,18,0.6)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(290, 76, 700, 300, 'rgba(16,24,39,0.96)');
    text('THE KEEPER’S STUDY', 640, 140, 44, PALETTE.text, 'center', SERIF);
    text('守夜人的书房', 640, 176, 22, PALETTE.brassLight, 'center', SERIF);
    text('You wake on the floor of a lighthouse keeper’s study.', 640, 216, 17, PALETTE.text, 'center');
    text('The door is locked. Three locks stand between you and the night.', 640, 242, 17, PALETTE.text, 'center');
    text('Everything you need is already in this room.', 640, 268, 17, PALETTE.brassLight, 'center');
    text('Click to search · click an item to select it · H for a hint', 640, 312, 14, PALETTE.muted, 'center');
    const pulse = 0.65 + 0.35 * Math.sin(state.time * 3);
    context.fillStyle = `rgba(232,200,90,${pulse})`;
    context.font = font(19, SANS);
    context.textAlign = 'center';
    context.fillText('— Click anywhere or press Enter to begin —', 640, 352);
    if (state.best > 0) {
      text(`Best escape: ${formatTime(state.best)}`, 640, 380, 14, PALETTE.muted, 'center');
    }
  }

  function drawWin(state) {
    context.fillStyle = 'rgba(6,9,18,0.66)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(310, 84, 660, 300, 'rgba(16,24,39,0.96)');
    text('YOU ESCAPED', 640, 148, 42, PALETTE.brassLight, 'center', SERIF);
    text('The door opens onto moonlight and black water.', 640, 190, 17, PALETTE.text, 'center');
    text('The keeper’s study keeps its secrets — but not you.', 640, 216, 17, PALETTE.text, 'center');
    text(`Escaped in ${formatTime(state.winTime)}`, 640, 262, 26, PALETTE.text, 'center', SERIF);
    text(`Locks opened 3/3 · Hints used ${state.hintsUsed} · Safe tries ${state.safeTries} · Keypad tries ${state.keypadTries}`, 640, 296, 14, PALETTE.muted, 'center');
    if (state.best > 0 && state.winTime <= state.best) {
      text('A new best escape!', 640, 324, 15, PALETTE.green, 'center');
    }
    const pulse = 0.65 + 0.35 * Math.sin(state.time * 3);
    context.fillStyle = `rgba(232,200,90,${pulse})`;
    context.font = font(18, SANS);
    context.textAlign = 'center';
    context.fillText('— Press R to play again —', 640, 356);
  }

  function drawDust(state) {
    // Slow dust motes in the lamplight, frozen when the clock is frozen.
    context.fillStyle = 'rgba(255,220,150,0.35)';
    for (let i = 0; i < 14; i += 1) {
      const x = 300 + ((i * 97) % 700) + Math.sin(state.time * 0.4 + i) * 6;
      const y = 120 + ((i * 53) % 240) + Math.cos(state.time * 0.3 + i * 2) * 5;
      context.fillRect(x, y, 2, 2);
    }
  }

  function drawVignette() {
    const grad = context.createRadialGradient(640, 240, 220, 640, 240, 760);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, 'rgba(0,0,0,0.35)');
    context.fillStyle = grad;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
  }

  /** Paint one frame: the room, then the HUD, message and inventory, then any panel or screen. */
  function draw(state, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawWallAndFloor();
    drawWindow(state);
    drawPainting();
    drawClock();
    drawBookshelf(state);
    drawSafe(state);
    drawDoor(state);
    drawDesk(state);
    drawRug(state);
    drawChest(state);
    drawDust(state);
    drawVignette();
    drawHud(state);
    drawMessage(state);
    drawInventory(state);
    if (state.panel === PANEL_SAFE) drawSafePanel(state);
    else if (state.panel === PANEL_KEYPAD) drawKeypadPanel(state);
    else if (state.panel === PANEL_VIEW) drawViewPanel(state);
    if (state.screen === SCREEN_TITLE) drawTitle(state);
    else if (state.screen === SCREEN_WIN) drawWin(state);
    void best;
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
