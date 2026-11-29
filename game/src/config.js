// Tidebreak Clash: a two-player fighting game on one screen.
// Shared constants: the arena, the clock, the roster and the controls.
export const VIEW = { width: 1280, height: 720 };
export const GROUND_Y = 600;
export const STEP = 1 / 60;
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;
export const WALK_SPEED = 340;
export const JUMP_SPEED = 820;
export const GRAVITY = 2400;
export const ARENA = { left: 90, right: 1190 };

export const FIGHTER_WIDTH = 74;
export const FIGHTER_HEIGHT = 168;

// Roster: four original fighters. punch/kick are the close moves (damage,
// reach in px, startup/active/recover frames); special is the meter move.
export const ROSTER = [
  {
    id: 'kara', name: 'Kara', title: 'Ember Blade', weapon: 'blade',
    color: '#e8492f', dark: '#8f2413', skin: '#f2c79b', hair: '#2b1a12',
    speed: 350, punch: { dmg: 6, range: 64, startup: 4, active: 4, recover: 8 },
    kick: { dmg: 9, range: 86, startup: 7, active: 5, recover: 12 },
    special: { name: 'Ember Wave', dmg: 12, cost: 25, kind: 'wave', speed: 540 },
    blurb: 'Fast swordswoman, lit fuse.',
  },
  {
    id: 'bram', name: 'Bram', title: 'Tide Hammer', weapon: 'hammer',
    color: '#2f7fd0', dark: '#174a80', skin: '#d9a06f', hair: '#101820',
    speed: 265, punch: { dmg: 9, range: 72, startup: 6, active: 5, recover: 11 },
    kick: { dmg: 13, range: 94, startup: 10, active: 6, recover: 16 },
    special: { name: 'Tide Slam', dmg: 16, cost: 30, kind: 'slam', speed: 0 },
    blurb: 'Slow hammer. Final.',
  },
  {
    id: 'sef', name: 'Sef', title: 'Storm Dancer', weapon: 'none',
    color: '#e8b62a', dark: '#8a6408', skin: '#8a5a34', hair: '#f4ead2',
    speed: 410, punch: { dmg: 5, range: 58, startup: 3, active: 3, recover: 6 },
    kick: { dmg: 8, range: 92, startup: 6, active: 5, recover: 10 },
    special: { name: 'Gale Rush', dmg: 11, cost: 20, kind: 'rush', speed: 900 },
    blurb: 'The wind brings her kicking.',
  },
  {
    id: 'mira', name: 'Mira', title: 'Coral Mystic', weapon: 'staff',
    color: '#c65fd0', dark: '#6d2a78', skin: '#f0c8a0', hair: '#3d1c4d',
    speed: 305, punch: { dmg: 5, range: 66, startup: 5, active: 4, recover: 9 },
    kick: { dmg: 7, range: 82, startup: 8, active: 5, recover: 12 },
    special: { name: 'Coral Bolt', dmg: 10, cost: 20, kind: 'wave', speed: 700 },
    blurb: 'Her staff throws the sea.',
  },
];

export const STAGES = [
  { id: 'pier', name: 'Sunset Pier', sub: 'The tide comes in at dusk' },
  { id: 'dojo', name: 'Coral Dojo', sub: 'Lanterns over a quiet floor' },
  { id: 'cliff', name: 'Storm Cliff', sub: 'Rain, lightning, no shelter' },
];

// Player 1: WASD + F/G/H. Player 2: arrows + K/L/; . Enter/Space confirm, P pause, M mute.
export const KEYS_P1 = {
  left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
  punch: 'KeyF', kick: 'KeyG', special: 'KeyH',
};
export const KEYS_P2 = {
  left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
  punch: 'KeyK', kick: 'KeyL', special: 'Semicolon',
};
export const KEY_CONFIRM = ['Enter', 'Space'];
export const KEY_PAUSE = ['KeyP', 'Escape'];
export const KEY_MUTE = ['KeyM'];
