// Keyboard, touch and mouse, all read through one object:
//   input.x, input.y   direction from -1 to 1 (right and up are positive)
//   input.jump         true for one frame when Space is pressed or the screen is tapped

const keys = new Set<string>();
const drag = { id: -1, startX: 0, startY: 0, x: 0, y: 0 };
let jump = false;

const DRAG_RANGE = 46; // pixels of dragging that count as full speed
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
  get jump() {
    return jump;
  },
};

const letGo = () => {
  keys.clear();
  Object.assign(drag, { id: -1, x: 0, y: 0 });
  stick.hidden = true;
};
/** Forgets everything held down, for example when the game stops. */
export const clearInput = () => {
  jump = false;
  letGo();
};

const stick = document.querySelector<HTMLElement>('#stick')!;
const knob = stick.querySelector<HTMLElement>('i')!;

export function startInput(canvas: HTMLCanvasElement, jumpButton: HTMLElement) {
  addEventListener('keydown', (event) => {
    if (event.target instanceof HTMLElement && event.target.closest('button')) return; // menus work as usual
    if (event.code === 'Space' || event.code.startsWith('Arrow')) event.preventDefault();
    if (event.code === 'Space' && !event.repeat) jump = true;
    keys.add(event.code);
  });
  addEventListener('keyup', (event) => keys.delete(event.code));
  addEventListener('blur', letGo); // keyup never arrives after switching windows

  canvas.addEventListener('pointerdown', (event) => {
    // The first finger always steers, even if the last one was never seen to lift.
    if (drag.id !== -1 && !event.isPrimary) {
      jump = true; // a second finger taps while the first one steers
      return;
    }
    canvas.setPointerCapture(event.pointerId);
    Object.assign(drag, { id: event.pointerId, startX: event.clientX, startY: event.clientY });
    drag.x = drag.y = 0;
    stick.style.transform = `translate(${event.clientX}px, ${event.clientY}px)`;
    knob.style.transform = '';
  });
  canvas.addEventListener('pointermove', (event) => {
    if (event.pointerId !== drag.id) return;
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    const long = Math.hypot(dx, dy);
    if (long < TAP_RANGE && stick.hidden) return;
    stick.hidden = false;
    const pull = Math.min(1, long / DRAG_RANGE) / (long || 1);
    drag.x = dx * pull;
    drag.y = -dy * pull;
    knob.style.transform = `translate(${dx * pull * 34}px, ${dy * pull * 34}px)`;
  });
  const release = (event: PointerEvent) => {
    if (event.pointerId !== drag.id) return;
    if (event.type === 'pointerup' && stick.hidden) jump = true;
    Object.assign(drag, { id: -1, x: 0, y: 0 });
    stick.hidden = true;
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  jumpButton.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    jump = true;
  });
}

// The loop calls this after every frame.
export function endInputFrame() {
  jump = false;
}
