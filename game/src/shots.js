// The screenshot scenes behind ?shot=start|select|play|end. Each one plays
// the real rules forward from a fresh world for a fixed number of steps,
// steered by a scripted pair of hands, so the frame is what a short game
// really looks like and the same seed always gives the same frame.
import { STEP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_SELECT, SCREEN_TITLE } from './render.js';

function emptyInput() {
  const held = { left: false, right: false, jump: false, block: false, punch: false, kick: false, special: false };
  return { held, pressed: { ...held } };
}

// A scripted pair of hands: step number -> inputs for both fighters.
// Kara (P1) walks in, trades punches and kicks, throws two Ember Waves;
// Bram (P2) walks in, blocks once, answers with kicks.
function scriptedFight(step) {
  const p1 = emptyInput();
  const p2 = emptyInput();
  // The intro runs about 70 steps (ROUND 1, then FIGHT!); the fight starts after.
  if (step < 70) return [p1, p2];
  const s = step - 70;
  if (s < 45) {
    p1.held.right = true;
    p2.held.left = true;
  } else if (s === 48 || s === 62) {
    p1.pressed.punch = true;
    p2.pressed.punch = true;
  } else if (s === 76) {
    p1.pressed.kick = true;
  } else if (s >= 80 && s < 100) {
    p2.held.block = true;
  } else if (s === 104) {
    p1.pressed.special = true; // first Ember Wave
  } else if (s >= 108 && s < 140) {
    p2.held.left = true;
  } else if (s === 142) {
    p2.pressed.kick = true;
  } else if (s === 156) {
    p1.pressed.punch = true;
  } else if (s === 168) {
    p2.pressed.punch = true;
  } else if (s === 178) {
    p1.pressed.special = true; // second Ember Wave, in flight at capture
  } else if (s === 184) {
    p1.pressed.kick = true;
    p2.pressed.kick = true;
  }
  return [p1, p2];
}

// A short script that ends in a KO: Bram starts the round nearly beaten.
function scriptedKo(step) {
  const p1 = emptyInput();
  const p2 = emptyInput();
  if (step < 70) return [p1, p2];
  const s = step - 70;
  if (s < 40) {
    p1.held.right = true;
    p2.held.left = true;
  } else if (s === 44 || s === 58) {
    p1.pressed.punch = true;
  } else if (s === 72) {
    p1.pressed.kick = true;
  }
  return [p1, p2];
}

/**
 * Set `world` to the named scene (start, select, play or end; any other name
 * is start) and return the screen to draw over it.
 */
export function stageShot(name, world) {
  const w = world.state;
  if (name === 'select') {
    world.reset();
    w.screen = 'select';
    w.pick = [0, 1];
    w.stageIndex = 0;
    for (let i = 0; i < 40; i += 1) world.step(STEP, [emptyInput(), emptyInput()], false);
    return { screen: SCREEN_SELECT };
  }
  if (name === 'play') {
    world.reset();
    world.startMatch([0, 1], 0, [false, false]);
    w.fighters[0].meter = 60;
    w.fighters[1].meter = 60;
    for (let i = 0; i < 262; i += 1) world.step(STEP, scriptedFight(i), false);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'end') {
    world.reset();
    world.startMatch([0, 1], 0, [false, false]);
    w.fighters[1].hp = 8;
    for (let i = 0; i < 200; i += 1) world.step(STEP, scriptedKo(i), false);
    // The world is in roundEnd with the K.O. banner up: draw the fight
    // screen (banner + the downed loser + the standing winner), not the
    // match result, which only exists after the round is settled.
    return { screen: SCREEN_PLAY };
  }
  world.reset();
  for (let i = 0; i < 300; i += 1) world.step(STEP, [emptyInput(), emptyInput()], false);
  return { screen: SCREEN_TITLE };
}
