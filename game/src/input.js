// Keyboard + mouse input. Arrow keys / A D move the skiff, mouse steers it too.
// Enter or Space starts, R restarts instantly, P pauses, 1-6 buys in the shop.
export function createInput(canvas) {
  const keys = new Set();
  let mouseX = null;
  let clicked = false;
  let pressed = new Set();

  function onKeyDown(e) {
    if (['ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (!e.repeat) pressed.add(e.code);
    keys.add(e.code);
  }
  function onKeyUp(e) { keys.delete(e.code); }
  function onMouseMove(e) {
    const r = canvas.getBoundingClientRect();
    mouseX = ((e.clientX - r.left) / r.width) * 960;
  }
  function onMouseDown(e) { onMouseMove(e); clicked = true; }
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);

  return {
    // -1, 0 or 1 this frame; mouse steers toward its position when no key held.
    moveDirection(skiffX, skiffWidth) {
      let dir = 0;
      if (keys.has('ArrowLeft') || keys.has('KeyA')) dir -= 1;
      if (keys.has('ArrowRight') || keys.has('KeyD')) dir += 1;
      if (dir === 0 && mouseX !== null) {
        const centre = skiffX + skiffWidth / 2;
        if (mouseX < centre - 6) dir = -1;
        else if (mouseX > centre + 6) dir = 1;
      }
      return dir;
    },
    wasPressed(code) { return pressed.has(code); },
    wasClicked() { return clicked; },
    endFrame() { pressed.clear(); clicked = false; },
  };
}
