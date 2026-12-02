// Keyboard and mouse, read once a frame into a plain input object the world
// steps with. The wisp follows the pointer; arrows or WASD push it too;
// Space or a click dashes; Enter starts, R restarts, P pauses, M mutes.
export const KEY_LEFT = 'left';
export const KEY_RIGHT = 'right';
export const KEY_UP = 'up';
export const KEY_DOWN = 'down';

const KEY_MAP = {
  ArrowLeft: KEY_LEFT,
  KeyA: KEY_LEFT,
  ArrowRight: KEY_RIGHT,
  KeyD: KEY_RIGHT,
  ArrowUp: KEY_UP,
  KeyW: KEY_UP,
  ArrowDown: KEY_DOWN,
  KeyS: KEY_DOWN,
};

/** Fresh input state, with the listeners attached to `element`. */
export function createInput(element) {
  const input = {
    keys: new Set(),
    // Pointer in canvas pixels; starts at the field's centre.
    mouseX: 640,
    mouseY: 360,
    mouseDown: false,
    dashPressed: false,
    startPressed: false,
    restartPressed: false,
    pausePressed: false,
    mutePressed: false,
    // Set by the pointer leaving the canvas; the wisp then holds still.
    mouseInside: false,
  };

  function toCanvas(event) {
    const rect = element.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    };
  }

  element.addEventListener('pointermove', (event) => {
    const point = toCanvas(event);
    input.mouseX = point.x;
    input.mouseY = point.y;
    input.mouseInside = true;
  });
  element.addEventListener('pointerdown', (event) => {
    const point = toCanvas(event);
    input.mouseX = point.x;
    input.mouseY = point.y;
    input.mouseInside = true;
    input.mouseDown = true;
    input.dashPressed = true;
  });
  element.addEventListener('pointerup', () => {
    input.mouseDown = false;
  });
  element.addEventListener('pointerleave', () => {
    input.mouseInside = false;
  });
  window.addEventListener('keydown', (event) => {
    const mapped = KEY_MAP[event.code];
    if (mapped) {
      input.keys.add(mapped);
      event.preventDefault();
    }
    if (event.code === 'Space') {
      input.dashPressed = true;
      event.preventDefault();
    }
    if (event.code === 'Enter') input.startPressed = true;
    if (event.code === 'KeyR') input.restartPressed = true;
    if (event.code === 'KeyP' || event.code === 'Escape') input.pausePressed = true;
    if (event.code === 'KeyM') input.mutePressed = true;
  });
  window.addEventListener('keyup', (event) => {
    const mapped = KEY_MAP[event.code];
    if (mapped) input.keys.delete(mapped);
  });
  return input;
}

/** The one-frame presses, cleared after the world reads them. */
export function clearPresses(input) {
  input.dashPressed = false;
  input.startPressed = false;
  input.restartPressed = false;
  input.pausePressed = false;
  input.mutePressed = false;
}

/** -1, 0 or 1 on each axis from the held movement keys. */
export function keyDirection(input) {
  const x = (input.keys.has(KEY_RIGHT) ? 1 : 0) - (input.keys.has(KEY_LEFT) ? 1 : 0);
  const y = (input.keys.has(KEY_DOWN) ? 1 : 0) - (input.keys.has(KEY_UP) ? 1 : 0);
  return { x, y };
}
