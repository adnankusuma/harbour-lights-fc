// Harbour Lights FC — input: WASD/arrows to move, hold to charge a pass or shot,
// Shift to sprint, and mouse aim for players who prefer pointing at a lane.

export function createInput(canvas) {
  const input = {
    keys: new Set(),
    pressed: new Set(),
    released: new Set(),
    mouseX: 640,
    mouseY: 400,
    mouseDown: false,
    clicked: false,
    aimWithMouse: false,
  };

  const GAME_KEYS = new Set([
    'arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ',
    'w', 'a', 's', 'd', 'j', 'k', 'l', 'shift', 'enter', 'p',
  ]);

  window.addEventListener('keydown', (e) => {
    const key = e.key.toLowerCase();
    if (GAME_KEYS.has(key)) e.preventDefault();
    if (!input.keys.has(key)) input.pressed.add(key);
    input.keys.add(key);
  });
  window.addEventListener('keyup', (e) => {
    const key = e.key.toLowerCase();
    input.keys.delete(key);
    input.released.add(key);
  });
  window.addEventListener('blur', () => input.keys.clear());

  function toGameCoords(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * 1280,
      y: ((e.clientY - rect.top) / rect.height) * 800,
    };
  }
  canvas.addEventListener('mousemove', (e) => {
    const p = toGameCoords(e);
    input.mouseX = p.x;
    input.mouseY = p.y;
    input.aimWithMouse = true;
  });
  canvas.addEventListener('mousedown', (e) => {
    const p = toGameCoords(e);
    input.mouseX = p.x;
    input.mouseY = p.y;
    input.mouseDown = true;
    input.clicked = true;
    input.aimWithMouse = true;
  });
  window.addEventListener('mouseup', () => { input.mouseDown = false; });

  // Movement vector from the keys, normalised so diagonals are not faster.
  input.moveVector = () => {
    let x = 0;
    let y = 0;
    if (input.keys.has('a') || input.keys.has('arrowleft')) x -= 1;
    if (input.keys.has('d') || input.keys.has('arrowright')) x += 1;
    if (input.keys.has('w') || input.keys.has('arrowup')) y -= 1;
    if (input.keys.has('s') || input.keys.has('arrowdown')) y += 1;
    const len = Math.hypot(x, y);
    return len > 0 ? { x: x / len, y: y / len } : { x: 0, y: 0 };
  };
  input.sprinting = () => input.keys.has('shift');
  input.passHeld = () => input.keys.has(' ') || input.keys.has('j');
  input.throughPressed = () => input.pressed.has('k');
  input.shootHeld = () => input.keys.has('l');
  input.tacklePressed = () => input.pressed.has(' ') || input.pressed.has('j');
  input.confirmPressed = () => input.pressed.has('enter') || input.pressed.has(' ') || input.clicked;

  // Called once per frame after the game has read the edge-triggered sets.
  input.endFrame = () => {
    input.pressed.clear();
    input.released.clear();
    input.clicked = false;
  };
  return input;
}
