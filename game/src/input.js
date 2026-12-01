// Keyboard and mouse state for the survivor. Held keys drive movement every
// step; tapped keys are queued once so a build or an eat is never repeated by
// a key the player is simply holding down.

export function createInput(windowTarget) {
  const held = new Set();
  const tapped = new Set();
  const mouse = { x: 0, y: 0, down: false, clicked: false };

  windowTarget.addEventListener('keydown', (event) => {
    if (!event.repeat) tapped.add(event.code);
    held.add(event.code);
    if (event.code.startsWith('Arrow') || event.code === 'Space') event.preventDefault();
  });
  windowTarget.addEventListener('keyup', (event) => {
    held.delete(event.code);
  });
  windowTarget.addEventListener('blur', () => {
    held.clear();
    mouse.down = false;
  });
  windowTarget.addEventListener('mousemove', (event) => {
    mouse.x = event.clientX;
    mouse.y = event.clientY;
  });
  windowTarget.addEventListener('mousedown', () => {
    mouse.down = true;
    mouse.clicked = true;
  });
  windowTarget.addEventListener('mouseup', () => {
    mouse.down = false;
  });

  return {
    mouse,
    /** Movement axes from WASD or the arrow keys, each in -1..1. */
    axes() {
      const x = (held.has('KeyD') || held.has('ArrowRight') ? 1 : 0) - (held.has('KeyA') || held.has('ArrowLeft') ? 1 : 0);
      const y = (held.has('KeyS') || held.has('ArrowDown') ? 1 : 0) - (held.has('KeyW') || held.has('ArrowUp') ? 1 : 0);
      return { x, y };
    },
    isHeld(code) {
      return held.has(code);
    },
    /** True on the frame the mouse button went down; spent by asking. */
    wasClicked() {
      if (!mouse.clicked) return false;
      mouse.clicked = false;
      return true;
    },
    /** True once per physical press of `code`; the press is spent by asking. */
    wasTapped(code) {
      if (!tapped.has(code)) return false;
      tapped.delete(code);
      return true;
    },
    /** Call at the end of a frame: drops taps nobody used and the click edge. */
    endFrame() {
      tapped.clear();
      mouse.clicked = false;
    },
  };
}
