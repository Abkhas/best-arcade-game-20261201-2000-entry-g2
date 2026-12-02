// LAST OASIS — keyboard state. Held keys steer, pressed keys fire once.
export function createInput(target = window) {
  const held = new Set();
  const pressed = new Set();

  const norm = (e) => (e.key.length === 1 ? e.key.toLowerCase() : e.key);

  function onDown(e) {
    const k = norm(e);
    if (k === 'ArrowLeft' || k === 'ArrowRight' || k === ' ') e.preventDefault();
    if (!held.has(k)) pressed.add(k);
    held.add(k);
  }
  function onUp(e) {
    held.delete(norm(e));
  }
  function onBlur() {
    held.clear();
    pressed.clear();
  }

  target.addEventListener('keydown', onDown);
  target.addEventListener('keyup', onUp);
  target.addEventListener('blur', onBlur);

  return {
    held,
    pressed,
    isDown: (...keys) => keys.some((k) => held.has(k)),
    wasPressed: (...keys) => keys.some((k) => pressed.has(k)),
    /** -1 / 0 / 1 for this frame. */
    move() {
      const left = this.isDown('ArrowLeft', 'a', 'A');
      const right = this.isDown('ArrowRight', 'd', 'D');
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    endFrame() {
      pressed.clear();
    },
  };
}
