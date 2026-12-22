// Mouse and keyboard input, with no game rules in it: it reports clicks in
// field coordinates and edge-triggered actions (confirm, pause, restart,
// mute, hint, close). The main loop decides what each one does.

export const ACTION_CONFIRM = 1;
export const ACTION_RESTART = 2;
export const ACTION_MUTE = 4;
export const ACTION_HINT = 8;
export const ACTION_CLOSE = 16;

export function createInput(canvas) {
  let actions = 0;
  const clicks = [];
  const keys = new Set();

  function fieldPoint(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = 1280 / rect.width;
    const scaleY = 480 / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  canvas.addEventListener('mousedown', (event) => {
    event.preventDefault();
    clicks.push(fieldPoint(event));
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    keys.add(event.code);
    if (event.code === 'Enter' || event.code === 'Space') actions |= ACTION_CONFIRM;
    else if (event.code === 'KeyR') actions |= ACTION_RESTART;
    else if (event.code === 'KeyM') actions |= ACTION_MUTE;
    else if (event.code === 'KeyH') actions |= ACTION_HINT;
    else if (event.code === 'Escape') actions |= ACTION_CLOSE;
    if (event.code === 'Space' || event.code.startsWith('Arrow')) event.preventDefault();
  });
  window.addEventListener('keyup', (event) => keys.delete(event.code));
  window.addEventListener('blur', () => keys.clear());

  /** The clicks since the last call, in field coordinates. */
  function takeClicks() {
    if (clicks.length === 0) return clicks;
    const taken = clicks.slice();
    clicks.length = 0;
    return taken;
  }

  /** The action bits pressed since the last call. */
  function takeActions() {
    const taken = actions;
    actions = 0;
    return taken;
  }

  return { takeClicks, takeActions };
}

/** True when the point is inside the rectangle. */
export function inside(point, rect) {
  return point.x >= rect.x && point.x <= rect.x + rect.w && point.y >= rect.y && point.y <= rect.y + rect.h;
}
