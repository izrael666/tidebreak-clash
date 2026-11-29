// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps, and the renderer paints what is there. The game moves
// between title, character select, the fight itself and the match result.
//
// ?seed=N fixes the fight's randomness. ?shot=start|select|play|end (with
// &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot.
import { STEP } from './config.js';
import { createRandom } from './random.js';
import { createAudio } from './audio.js';
import {
  EVENT_BLOCK, EVENT_HIT, EVENT_KO, EVENT_MATCH, EVENT_ROUND, EVENT_SPECIAL, createWorld,
} from './world.js';
import { createInput } from './input.js';
import {
  SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_SELECT, SCREEN_TITLE,
  TITLE_BUTTONS, createRenderer, matchEndButtons, selectLayout,
} from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;
const LAST_WINNER_KEY = 'tidebreak-last-winner';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, world.state.time, false);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let showHow = false;
  let selectPhase = 0; // 0: P1 picks, 1: P2 picks, 2: stage + start
  let lastWinner = '';
  try {
    lastWinner = window.localStorage.getItem(LAST_WINNER_KEY) ?? '';
  } catch {
    lastWinner = '';
  }

  function announce(message) {
    status.textContent = message;
  }

  function inside(point, rect) {
    return point && point.x >= rect.x && point.x <= rect.x + rect.w && point.y >= rect.y && point.y <= rect.y + rect.h;
  }

  function toSelect(vsCpu) {
    world.state.cpu = [false, vsCpu];
    world.state.screen = 'select';
    world.reset();
    world.state.cpu = [false, vsCpu];
    screen = SCREEN_SELECT;
    selectPhase = 0;
    announce('Choose your fighter. Player 1 first.');
  }

  function startFight() {
    const w = world.state;
    world.startMatch([w.pick[0], w.pick[1]], w.stageIndex, w.cpu);
    screen = SCREEN_PLAY;
    audio.bell();
    announce(`Round 1. ${w.fighters[0].def.name} versus ${w.fighters[1].def.name}.`);
  }

  function playEvents(events) {
    if (events & EVENT_HIT) audio.hit();
    if (events & EVENT_BLOCK) audio.block();
    if (events & EVENT_SPECIAL) audio.special();
    if (events & EVENT_KO) audio.ko();
    if (events & EVENT_MATCH) {
      const w = world.state;
      lastWinner = w.fighters[w.winner].def.name;
      try {
        window.localStorage.setItem(LAST_WINNER_KEY, lastWinner);
      } catch {
        // Storage can be off: the winner then lasts this visit only.
      }
    }
    if (events & EVENT_ROUND) audio.bell();
  }

  function handleTitle(actions) {
    if (actions.mute) audio.toggleMute();
    if (actions.click) {
      for (const b of TITLE_BUTTONS) {
        if (inside(actions.click, b)) {
          audio.unlock();
          audio.select();
          if (b.id === 'how') { showHow = !showHow; return; }
          if (showHow) { showHow = false; return; }
          toSelect(b.id === 'cpu');
          return;
        }
      }
      if (showHow) { showHow = false; return; }
    }
    if (actions.confirm) {
      audio.unlock();
      audio.select();
      if (showHow) { showHow = false; return; }
      toSelect(false);
    }
  }

  function handleSelect(actions) {
    const w = world.state;
    const layout = selectLayout();
    if (actions.mute) audio.toggleMute();
    // Number keys 1-4 pick for the current player (edges, one pick per tap).
    for (const n of actions.digits) {
      w.pick[selectPhase === 0 ? 0 : 1] = n - 1;
      audio.select();
      if (selectPhase === 0) selectPhase = 1;
    }
    if (actions.click) {
      for (const card of layout.cards) {
        if (inside(actions.click, card)) {
          w.pick[card.player] = card.index;
          audio.select();
          selectPhase = card.player === 0 ? 1 : 2;
          return;
        }
      }
      for (const s of layout.stages) {
        if (inside(actions.click, s)) {
          w.stageIndex = s.index;
          audio.select();
          return;
        }
      }
      if (inside(actions.click, layout.start)) {
        audio.select();
        startFight();
        return;
      }
    }
    if (actions.confirm) {
      audio.select();
      if (selectPhase < 2) selectPhase += 1;
      else startFight();
    }
  }

  function handleOver(actions) {
    if (actions.mute) audio.toggleMute();
    if (actions.click) {
      for (const b of matchEndButtons()) {
        if (inside(actions.click, b)) {
          audio.select();
          if (b.id === 'rematch') {
            const w = world.state;
            world.startMatch([w.pick[0], w.pick[1]], w.stageIndex, w.cpu);
            screen = SCREEN_PLAY;
          } else {
            world.reset();
            screen = SCREEN_TITLE;
          }
          return;
        }
      }
    }
    if (actions.confirm) {
      audio.select();
      const w = world.state;
      world.startMatch([w.pick[0], w.pick[1]], w.stageIndex, w.cpu);
      screen = SCREEN_PLAY;
    }
  }

  // One menu step per frame: the title and select screens animate through
  // world.step (which only advances their clocks), the menus read input.
  function stepMenu() {
    const actions = input.take();
    if (actions.mute) {
      const muted = audio.toggleMute();
      announce(muted ? 'Muted.' : 'Sound on.');
    }
    if (screen === SCREEN_TITLE) {
      world.step(STEP, [input.emptyInput(), input.emptyInput()], false);
      handleTitle(actions);
    } else if (screen === SCREEN_SELECT) {
      world.step(STEP, [input.emptyInput(), input.emptyInput()], false);
      handleSelect(actions);
    } else if (screen === SCREEN_OVER) {
      handleOver(actions);
    } else if (screen === SCREEN_PAUSED) {
      if (actions.pause || actions.confirm) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
    }
  }

  // One fight step: read input, advance the world one fixed step, play sounds.
  function stepFight() {
    const actions = input.take();
    if (actions.mute) {
      const muted = audio.toggleMute();
      announce(muted ? 'Muted.' : 'Sound on.');
    }
    if (actions.pause) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
      return;
    }
    const events = world.step(STEP, [actions.p1, actions.p2], false);
    playEvents(events);
    if (world.state.screen === 'matchEnd') {
      screen = SCREEN_OVER;
      announce(`${world.state.fighters[world.state.winner].def.name} wins the match.`);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    let last = frame.last ?? now;
    frame.last = now;
    const dt = Math.min((now - last) / 1000, MAX_FRAME);
    if (screen === SCREEN_PLAY) {
      let acc = (frame.acc ?? 0) + dt;
      let guard = 0;
      while (acc >= STEP && guard < 8 && screen === SCREEN_PLAY) {
        stepFight();
        acc -= STEP;
        guard += 1;
      }
      frame.acc = acc;
    } else {
      frame.acc = 0;
      stepMenu();
    }
    renderer.draw(world.state, screen, world.state.time, showHow);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Tidebreak Clash. Press Enter or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
