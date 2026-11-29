// The fight itself: two fighters, a round timer, best of three, projectiles,
// particles and the round banners. Fixed 1/60 s steps; every input is read
// as {held, pressed} so a tap is one attack, not a held one.
import {
  ARENA, FIGHTER_HEIGHT, FIGHTER_WIDTH, GRAVITY, GROUND_Y, JUMP_SPEED,
  ROUNDS_TO_WIN, ROUND_TIME, ROSTER, STAGES, STEP,
} from './config.js';
import { createRandom } from './random.js';

export const EVENT_HIT = 1;
export const EVENT_KO = 2;
export const EVENT_ROUND = 4;
export const EVENT_MATCH = 8;
export const EVENT_BLOCK = 16;
export const EVENT_SPECIAL = 32;

const HITSTUN = { punch: 12, kick: 16, special: 20 };
const BLOCKSTUN = 6;

function makeFighter(def, x, facing) {
  return {
    def, x, y: GROUND_Y, vx: 0, vy: 0, onGround: true, facing,
    state: 'idle', stateT: 0, hp: 100, meter: 0, rounds: 0,
    attack: null, flash: 0, blockHeld: false, wins: 0,
  };
}

function stateOf(f) {
  return f.state;
}

export function createWorld(seed) {
  const rng = createRandom(seed);
  const world = {
    seed,
    stageIndex: 0,
    screen: 'title',
    round: 1,
    timer: ROUND_TIME,
    time: 0,
    banner: '',
    bannerT: 0,
    shake: 0,
    fighters: [makeFighter(ROSTER[0], 420, 1), makeFighter(ROSTER[1], 860, -1)],
    pick: [0, 1],
    projectiles: [],
    particles: [],
    events: 0,
    winner: -1,
    cpu: [false, false],
    demo: false,
  };

  function resetFight() {
    world.fighters = [
      makeFighter(ROSTER[world.pick[0]], 420, 1),
      makeFighter(ROSTER[world.pick[1]], 860, -1),
    ];
    world.projectiles = [];
    world.particles = [];
    world.timer = ROUND_TIME;
    world.banner = `ROUND ${world.round}`;
    world.bannerT = 70;
    world.screen = 'intro';
    world.winner = -1;
  }

  function startMatch(pick, stageIndex, cpu) {
    world.pick = pick;
    world.stageIndex = stageIndex;
    world.cpu = cpu;
    world.round = 1;
    world.fighters[0].rounds = 0;
    world.fighters[1].rounds = 0;
    resetFight();
  }

  function spawnParticles(x, y, color, n, speed) {
    for (let i = 0; i < n; i += 1) {
      const a = rng.range(0, Math.PI * 2);
      const s = rng.range(speed * 0.3, speed);
      world.particles.push({
        x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60,
        life: rng.range(12, 26), max: 26, color, size: rng.range(2, 5),
      });
    }
  }

  function spawnProjectile(f, move) {
    const y = move.kind === 'slam' ? GROUND_Y - 24 : GROUND_Y - 110;
    world.projectiles.push({
      x: f.x + f.facing * 50, y, vx: f.facing * move.speed, dmg: move.dmg,
      owner: f, color: f.def.color, radius: move.kind === 'slam' ? 30 : 16,
      kind: move.kind, life: 180,
    });
    world.events |= EVENT_SPECIAL;
  }

  function tryAttack(f, kind) {
    if (!f.onGround && kind === 'special') return;
    if (f.state === 'hit' || f.state === 'ko') return;
    const base = kind === 'punch' ? f.def.punch : kind === 'kick' ? f.def.kick : f.def.special;
    // Close moves carry their own frame data; specials share one timing.
    const move = kind === 'special'
      ? { ...base, startup: 8, active: 6, recover: 14, range: 0 }
      : base;
    if (kind === 'special') {
      if (f.meter < move.cost) return;
      f.meter -= move.cost;
    }
    f.state = kind;
    f.stateT = 0;
    f.attack = { kind, move, hitDone: false, frame: 0 };
    if (kind === 'special' && move.kind === 'rush') f.vx = f.facing * move.speed;
  }

  function applyHit(attacker, defender, dmg, kind, knock) {
    const blocking = defender.blockHeld && defender.facing === -attacker.facing && defender.onGround && defender.state !== 'hit';
    if (blocking) {
      defender.hp = Math.max(1, defender.hp - 1);
      defender.meter = Math.min(100, defender.meter + 4);
      defender.vx = attacker.facing * 140;
      defender.state = 'block';
      defender.stateT = 0;
      world.events |= EVENT_BLOCK;
      spawnParticles(defender.x + attacker.facing * -30, GROUND_Y - 110, '#9fd8ff', 5, 180);
      return;
    }
    defender.hp = Math.max(0, defender.hp - dmg);
    defender.meter = Math.min(100, defender.meter + 4);
    attacker.meter = Math.min(100, attacker.meter + 6);
    defender.attack = null; // being hit interrupts your own attack
    defender.state = 'hit';
    defender.stateT = 0;
    defender.flash = 8;
    defender.vx = attacker.facing * knock;
    if (kind === 'kick') {
      defender.vy = -260;
      defender.onGround = false;
    }
    world.shake = kind === 'kick' || kind === 'special' ? 9 : 5;
    world.events |= EVENT_HIT;
    spawnParticles(defender.x, GROUND_Y - 110, attacker.def.color, kind === 'special' ? 16 : 10, 320);
    if (defender.hp <= 0) endRound(attacker);
  }

  function attackHitCheck(f, foe) {
    const a = f.attack;
    if (!a || a.hitDone) return;
    // Wave and slam specials hurt through their projectile, not the swing.
    if (a.kind === 'special' && a.move.kind !== 'rush') return;
    const frame = a.frame;
    const activeStart = a.move.startup;
    const activeEnd = a.move.startup + a.move.active;
    if (frame < activeStart || frame >= activeEnd) return;
    const reach = a.move.range + FIGHTER_WIDTH * 0.5;
    const dx = (foe.x - f.x) * f.facing;
    const dy = Math.abs(foe.y - f.y);
    const rush = a.kind === 'special' && a.move.kind === 'rush';
    if (dx > -20 && dx < reach && dy < 130) {
      a.hitDone = true;
      applyHit(f, foe, a.move.dmg, a.kind, a.kind === 'kick' ? 320 : 200);
    } else if (rush && dx > -20 && dx < reach + 40 && dy < 130) {
      a.hitDone = true;
      applyHit(f, foe, a.move.dmg, a.kind, 380);
    }
  }

  function endRound(winnerFighter) {
    const winnerIndex = world.fighters.indexOf(winnerFighter);
    const loser = world.fighters[1 - winnerIndex];
    loser.state = 'ko';
    loser.stateT = 0;
    loser.hp = 0;
    winnerFighter.state = 'idle';
    winnerFighter.stateT = 0;
    world.winner = winnerIndex;
    world.banner = 'K.O.!';
    world.bannerT = 110;
    world.screen = 'roundEnd';
    world.events |= EVENT_KO;
    spawnParticles(loser.x, GROUND_Y - 90, '#ffd76a', 24, 420);
  }

  function endRoundTimeout() {
    const [a, b] = world.fighters;
    if (a.hp === b.hp) {
      world.banner = 'DRAW';
      world.bannerT = 110;
      world.screen = 'roundEnd';
      world.winner = -1;
      world.events |= EVENT_ROUND;
      return;
    }
    endRound(a.hp > b.hp ? a : b);
  }

  function finishRound() {
    if (world.winner >= 0) world.fighters[world.winner].rounds += 1;
    if (world.winner >= 0 && world.fighters[world.winner].rounds >= ROUNDS_TO_WIN) {
      world.screen = 'matchEnd';
      world.banner = `${world.fighters[world.winner].def.name.toUpperCase()} WINS!`;
      world.bannerT = 9999;
      world.events |= EVENT_MATCH;
      return;
    }
    world.round += 1;
    resetFight();
  }

  function stepFighter(f, foe, input, dt) {
    f.stateT += 1;
    if (f.flash > 0) f.flash -= 1;
    const total = f.attack ? f.attack.move.startup + f.attack.move.active + f.attack.move.recover : 0;
    if (f.attack) {
      f.attack.frame += 1;
      attackHitCheck(f, foe);
      if (f.attack.frame >= total) {
        f.state = 'idle';
        f.stateT = 0;
        f.attack = null;
        if (f.vx !== 0 && f.def.special.kind === 'rush') f.vx = 0;
      }
    }
    if (f.state === 'hit') {
      if (f.stateT >= HITSTUN[f.attack ? f.attack.kind : 'punch'] || f.stateT >= 16) {
        f.state = 'idle';
        f.stateT = 0;
      }
    }
    if (f.state === 'ko') return;
    const busy = f.attack !== null || f.state === 'hit';
    const blocking = input.held.block && f.onGround && !busy;
    f.blockHeld = blocking;
    if (!busy) {
      if (input.pressed.punch) tryAttack(f, 'punch');
      else if (input.pressed.kick) tryAttack(f, 'kick');
      else if (input.pressed.special) tryAttack(f, 'special');
    }
    if (!busy && f.attack === null) {
      if (input.pressed.jump && f.onGround) {
        f.vy = -JUMP_SPEED;
        f.onGround = false;
      }
      let move = 0;
      if (input.held.left) move -= 1;
      if (input.held.right) move += 1;
      // Walking backwards while the foe attacks is the block stance; moving
      // into the foe is a walk, away from them is a walk too (block is S/Down).
      f.vx = move * f.def.speed;
      if (f.onGround) {
        if (blocking) f.state = 'block';
        else if (move !== 0) f.state = 'walk';
        else f.state = 'idle';
      } else {
        f.state = 'jump';
      }
    }
    // Gravity and floor.
    if (!f.onGround) {
      f.vy += GRAVITY * dt;
      f.y += f.vy * dt;
      if (f.y >= GROUND_Y) {
        f.y = GROUND_Y;
        f.vy = 0;
        f.onGround = true;
        spawnParticles(f.x, GROUND_Y, '#c9b18a', 4, 120);
      }
    }
    f.x += f.vx * dt;
    if (f.x < ARENA.left) f.x = ARENA.left;
    if (f.x > ARENA.right) f.x = ARENA.right;
    // Face each other, and never pass through.
    f.facing = foe.x >= f.x ? 1 : -1;
    const minGap = 54;
    if (Math.abs(foe.x - f.x) < minGap && f.onGround && foe.onGround) {
      const push = (minGap - Math.abs(foe.x - f.x)) / 2;
      const dir = f.x < foe.x ? -1 : 1;
      f.x += dir * push;
      foe.x -= dir * push;
    }
    // Friction when no input.
    if (f.attack === null && f.state !== 'hit' && !input.held.left && !input.held.right) f.vx *= 0.6;
  }

  function stepProjectiles(dt) {
    for (const p of world.projectiles) {
      p.x += p.vx * dt;
      p.life -= 1;
      const foe = world.fighters[world.fighters.indexOf(p.owner) === 0 ? 1 : 0];
      const dx = Math.abs(foe.x - p.x);
      if (dx < p.radius + 30 && Math.abs(foe.y - (p.kind === 'slam' ? GROUND_Y : GROUND_Y - 110)) < 90) {
        applyHit(p.owner, foe, p.dmg, 'special', 260);
        p.life = 0;
      }
      if (p.x < ARENA.left - 40 || p.x > ARENA.right + 40) p.life = 0;
    }
    world.projectiles = world.projectiles.filter((p) => p.life > 0);
  }

  function stepParticles(dt) {
    for (const p of world.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 500 * dt;
      p.life -= 1;
    }
    world.particles = world.particles.filter((p) => p.life > 0);
  }

  // A simple autopilot: walk in when far, strike when close, block sometimes
  // when the foe starts an attack, jump now and then. Deterministic per seed.
  function autopilot(index) {
    const f = world.fighters[index];
    const foe = world.fighters[1 - index];
    const dist = Math.abs(foe.x - f.x);
    const held = { left: false, right: false, jump: false, block: false, punch: false, kick: false, special: false };
    const pressed = { ...held };
    const toward = foe.x > f.x ? 'right' : 'left';
    if (dist > 110) {
      held[toward] = true;
      if (rng.next() < 0.01) pressed.jump = true;
    } else {
      const r = rng.next();
      if (foe.attack && rng.next() < 0.4) held.block = true;
      else if (r < 0.35) pressed.punch = true;
      else if (r < 0.6) pressed.kick = true;
      else if (r < 0.68 && f.meter >= f.def.special.cost) pressed.special = true;
      else if (r < 0.75) held[toward] = true;
      else if (r < 0.8) pressed.jump = true;
    }
    return { held, pressed };
  }

  function step(dt, inputs, attract) {
    world.events = 0;
    world.time += 1;
    if (world.shake > 0) world.shake *= 0.92;
    if (world.bannerT > 0) world.bannerT -= 1;
    stepParticles(dt);
    if (world.screen === 'title' || world.screen === 'select') {
      // Idle drift behind the menus: the two picked fighters breathe.
      for (const f of world.fighters) f.stateT += 1;
      return world.events;
    }
    if (world.screen === 'intro') {
      if (world.bannerT <= 0) {
        world.banner = 'FIGHT!';
        world.bannerT = 34;
        world.screen = 'fight';
      }
      return world.events;
    }
    if (world.screen === 'roundEnd') {
      if (world.bannerT <= 0) finishRound();
      return world.events;
    }
    if (world.screen === 'matchEnd') return world.events;
    // Fight.
    world.timer -= dt;
    if (world.timer <= 0) {
      world.timer = 0;
      endRoundTimeout();
      return world.events;
    }
    const [f0, f1] = world.fighters;
    const in0 = world.cpu[0] ? autopilot(0) : inputs[0];
    const in1 = world.cpu[1] ? autopilot(1) : inputs[1];
    stepFighter(f0, f1, in0, dt);
    stepFighter(f1, f0, in1, dt);
    // Special projectiles spawn at the attack's active start.
    for (const f of [f0, f1]) {
      if (f.attack && f.attack.kind === 'special' && f.attack.frame === f.attack.move.startup && !f.attack.spawned) {
        f.attack.spawned = true;
        const move = f.attack.move;
        if (move.kind === 'wave' || move.kind === 'slam') spawnProjectile(f, move);
      }
    }
    stepProjectiles(dt);
    return world.events;
  }

  function reset() {
    world.screen = 'title';
    world.stageIndex = 0;
    world.round = 1;
    world.timer = ROUND_TIME;
    world.banner = '';
    world.bannerT = 0;
    world.projectiles = [];
    world.particles = [];
    world.fighters = [makeFighter(ROSTER[0], 420, 1), makeFighter(ROSTER[1], 860, -1)];
    world.pick = [0, 1];
    world.winner = -1;
    world.cpu = [false, false];
  }

  return {
    state: world,
    stage: () => STAGES[world.stageIndex],
    fighters: () => world.fighters,
    step,
    reset,
    startMatch,
    autopilot,
    stateOf,
  };
}
