// The Keeper's Study · 守夜人的书房 — one room, one frame.
// The field is a fixed 1280x480 stage; the renderer scales it to the window.
// Every hotspot, panel and inventory slot lives here so the renderer, the
// click handling and the screenshot staging all agree on where things are.

export const FIELD = { width: 1280, height: 480 };
export const BEST_KEY = 'keepers-study-best-seconds';
export const STEP = 1 / 60;

// The three locks and the clues that open them. The clock on the wall reads
// 7:25 — the safe's combination, hidden in plain sight. The photograph in
// the safe is dated 1911, the year the light first shone — the door's code.
export const SAFE_CODE = [7, 2, 5];
export const DOOR_CODE = '1911';
export const TOTAL_LOCKS = 3;

// Hotspots: clickable rectangles in field coordinates.
export const HOTSPOTS = {
  clock: { x: 76, y: 56, w: 92, h: 92, label: 'Clock' },
  window: { x: 200, y: 62, w: 168, h: 150, label: 'Window' },
  painting: { x: 420, y: 66, w: 132, h: 122, label: 'Painting' },
  bookshelf: { x: 688, y: 56, w: 186, h: 236, label: 'Bookshelf' },
  safe: { x: 902, y: 92, w: 96, h: 108, label: 'Safe' },
  door: { x: 1058, y: 58, w: 142, h: 244, label: 'Door' },
  keypad: { x: 1212, y: 148, w: 48, h: 66, label: 'Keypad' },
  drawer: { x: 148, y: 330, w: 120, h: 44, label: 'Drawer' },
  chest: { x: 852, y: 312, w: 150, h: 74, label: 'Chest' },
  rug: { x: 452, y: 336, w: 348, h: 58, label: 'Rug' },
  lamp: { x: 330, y: 262, w: 56, h: 52, label: 'Lamp' },
};

// Desk (drawn, not clickable as a whole) and the rug's floor bounds.
export const DESK = { x: 104, y: 296, w: 300, h: 88 };
export const FLOOR_Y = 300;

// The safe's combination dial panel, centred on the field.
export const SAFE_PANEL = { x: 400, y: 62, w: 480, h: 300 };
export const SAFE_DIGITS = [0, 1, 2].map((i) => ({
  x: SAFE_PANEL.x + 92 + i * 112,
  y: SAFE_PANEL.y + 118,
  w: 72,
  h: 84,
}));
export const SAFE_UP = [0, 1, 2].map((i) => ({
  x: SAFE_PANEL.x + 92 + i * 112,
  y: SAFE_PANEL.y + 82,
  w: 72,
  h: 30,
}));
export const SAFE_DOWN = [0, 1, 2].map((i) => ({
  x: SAFE_PANEL.x + 92 + i * 112,
  y: SAFE_PANEL.y + 208,
  w: 72,
  h: 30,
}));
export const SAFE_OPEN = { x: SAFE_PANEL.x + 150, y: SAFE_PANEL.y + 252, w: 180, h: 34 };
export const SAFE_CLOSE = { x: SAFE_PANEL.x + 420, y: SAFE_PANEL.y + 8, w: 44, h: 26 };

// The exit door's keypad panel, centred on the field.
export const KEYPAD_PANEL = { x: 452, y: 52, w: 376, h: 340 };
export const KEYPAD_KEYS = [];
for (let row = 0; row < 4; row += 1) {
  for (let col = 0; col < 3; col += 1) {
    const labels = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '✓'];
    KEYPAD_KEYS.push({
      label: labels[row * 3 + col],
      x: KEYPAD_PANEL.x + 58 + col * 92,
      y: KEYPAD_PANEL.y + 118 + row * 52,
      w: 72,
      h: 42,
    });
  }
}
export const KEYPAD_CLOSE = { x: KEYPAD_PANEL.x + 316, y: KEYPAD_PANEL.y + 8, w: 44, h: 26 };

// The reading panel for the note and the photograph.
export const VIEW_PANEL = { x: 340, y: 70, w: 600, h: 280 };
export const VIEW_CLOSE = { x: VIEW_PANEL.x + 540, y: VIEW_PANEL.y + 8, w: 44, h: 26 };

// Inventory: five slots along the bottom bar, plus the hint button.
export const INVENTORY = { x: 24, y: 430, slot: 64, gap: 10, slots: 5 };
export const HINT_BUTTON = { x: 1120, y: 440, w: 136, h: 30 };
export const MUTE_BUTTON = { x: 1040, y: 440, w: 64, h: 30 };

// The room's palette: midnight blues outside, warm brass and wood inside.
export const PALETTE = {
  backdrop: '#0a0e1a',
  wall: '#2e3a55',
  wallDark: '#243049',
  wainscot: '#1d2740',
  floor: '#4a3220',
  floorDark: '#3c2818',
  floorLight: '#5a3d26',
  wood: '#6b4423',
  woodDark: '#4e3018',
  woodLight: '#8a5a30',
  brass: '#c9a227',
  brassLight: '#e8c85a',
  brassDark: '#8a6d1a',
  paper: '#e8dcc0',
  paperDark: '#cbbd97',
  ink: '#2a2118',
  moon: '#f4f1de',
  sea: '#16324a',
  seaLight: '#1e4a66',
  text: '#f2ead8',
  muted: '#a89f88',
  accent: '#ffb347',
  red: '#c0392b',
  green: '#4caf6d',
  panel: '#101827',
  panelEdge: '#3d4a63',
  slot: '#1a2438',
  slotEdge: '#46536e',
  message: '#d8cfae',
  glow: '#ffd27a',
};
