// Keyboard, touch and mouse, all read through one object:
//   input.x, input.y   direction from -1 to 1 (right and up are positive)
//   input.action       true for one frame when Space is pressed or the screen is tapped
//   input.isDown(code) any other key, for example input.isDown('KeyE')

const keys = new Set<string>();
const drag = { id: -1, startX: 0, startY: 0, x: 0, y: 0 };
let action = false;

const DRAG_RANGE = 60; // pixels of dragging that count as full speed
const TAP_RANGE = 10; // moving less than this is a tap

const clamp = (value: number) => Math.max(-1, Math.min(1, value));
const either = (a: string, b: string) => Number(keys.has(a) || keys.has(b));

export const input = {
  get x() {
    return clamp(either('ArrowRight', 'KeyD') - either('ArrowLeft', 'KeyA') + drag.x);
  },
  get y() {
    return clamp(either('ArrowUp', 'KeyW') - either('ArrowDown', 'KeyS') + drag.y);
  },
  get action() {
    return action;
  },
  isDown: (code: string) => keys.has(code),
};

export function startInput(canvas: HTMLCanvasElement) {
  addEventListener('keydown', (event) => {
    if (event.target instanceof HTMLInputElement) return;
    if (event.code === 'Space' || event.code.startsWith('Arrow')) event.preventDefault();
    if (event.code === 'Space' && !event.repeat) action = true;
    keys.add(event.code);
  });
  addEventListener('keyup', (event) => keys.delete(event.code));
  addEventListener('blur', () => keys.clear()); // keyup never arrives after switching windows

  canvas.addEventListener('pointerdown', (event) => {
    if (drag.id !== -1) {
      action = true; // a second finger taps while the first one steers
      return;
    }
    canvas.setPointerCapture(event.pointerId);
    Object.assign(drag, { id: event.pointerId, startX: event.clientX, startY: event.clientY });
  });
  canvas.addEventListener('pointermove', (event) => {
    if (event.pointerId !== drag.id) return;
    drag.x = clamp((event.clientX - drag.startX) / DRAG_RANGE);
    drag.y = clamp((drag.startY - event.clientY) / DRAG_RANGE);
  });
  const release = (event: PointerEvent) => {
    if (event.pointerId !== drag.id) return;
    const moved = Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY);
    if (event.type === 'pointerup' && moved < TAP_RANGE) action = true;
    Object.assign(drag, { id: -1, x: 0, y: 0 });
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
}

// The loop calls this after every frame.
export function endInputFrame() {
  action = false;
}
