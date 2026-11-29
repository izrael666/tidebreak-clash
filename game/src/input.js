// Keyboard and mouse: two players share one keyboard, the mouse drives the
// menus. Each frame the game reads held keys and the fresh presses (edges),
// so a tap is one attack.
import { KEY_CONFIRM, KEY_MUTE, KEY_PAUSE, KEYS_P1, KEYS_P2 } from './config.js';

function emptySet() {
  return { left: false, right: false, jump: false, block: false, punch: false, kick: false, special: false };
}

export function createInput(canvas) {
  const down = new Set();
  const pressed = new Set();
  let click = null;
  let mouse = { x: -1, y: -1 };

  function codeOf(e) {
    return e.code;
  }

  window.addEventListener('keydown', (e) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
    if (!down.has(e.code)) pressed.add(e.code);
    down.add(e.code);
  });
  window.addEventListener('keyup', (e) => {
    down.delete(e.code);
  });
  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    mouse = { x: (e.clientX - rect.left) * (canvas.width / rect.width), y: (e.clientY - rect.top) * (canvas.height / rect.height) };
  });
  canvas.addEventListener('mousedown', (e) => {
    const rect = canvas.getBoundingClientRect();
    click = { x: (e.clientX - rect.left) * (canvas.width / rect.width), y: (e.clientY - rect.top) * (canvas.height / rect.height) };
  });

  function readKeys(keys) {
    const held = emptySet();
    held.left = down.has(keys.left);
    held.right = down.has(keys.right);
    held.jump = down.has(keys.jump);
    held.block = down.has(keys.block);
    held.punch = down.has(keys.punch);
    held.kick = down.has(keys.kick);
    held.special = down.has(keys.special);
    const edge = emptySet();
    edge.left = pressed.has(keys.left);
    edge.right = pressed.has(keys.right);
    edge.jump = pressed.has(keys.jump);
    edge.block = pressed.has(keys.block);
    edge.punch = pressed.has(keys.punch);
    edge.kick = pressed.has(keys.kick);
    edge.special = pressed.has(keys.special);
    return { held, pressed: edge };
  }

  function emptyInput() {
    const held = emptySet();
    return { held, pressed: { ...held } };
  }

  return {
    emptyInput,
    // Read both players plus the global actions, then clear the edges.
    take() {
      const p1 = readKeys(KEYS_P1);
      const p2 = readKeys(KEYS_P2);
      const confirm = KEY_CONFIRM.some((c) => pressed.has(c));
      const pause = KEY_PAUSE.some((c) => pressed.has(c));
      const mute = KEY_MUTE.some((c) => pressed.has(c));
      const digits = [...pressed].filter((c) => /^Digit[1-4]$/.test(c)).map((c) => Number(c.slice(5)));
      const takenClick = click;
      click = null;
      pressed.clear();
      return { p1, p2, confirm, pause, mute, digits, click: takenClick, mouse };
    },
    // Peek without clearing (used by the shot stager, which drives inputs itself).
    isDown(code) {
      return down.has(code);
    },
  };
}
