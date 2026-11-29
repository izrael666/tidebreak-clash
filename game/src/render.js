// Everything on screen: the stage, the fighters, the HUD (health, timer,
// round pips, meter), the menus and the banners. Canvas 2D only.
import { GROUND_Y, ROSTER, STAGES, VIEW } from './config.js';
import { drawFighter, drawPortrait } from './fighters.js';
import { drawStage } from './stages.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_SELECT = 'select';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

export const TITLE_BUTTONS = [
  { id: 'versus', label: '2 PLAYERS — same keyboard', x: 440, y: 420, w: 400, h: 56 },
  { id: 'cpu', label: '1 PLAYER — fight the CPU', x: 440, y: 488, w: 400, h: 56 },
  { id: 'how', label: 'HOW TO PLAY', x: 440, y: 556, w: 400, h: 56 },
];

// Character-select layout: two rows of fighter cards (P1 top, P2 bottom),
// three stage cards, and the start button.
export function selectLayout() {
  const cards = [];
  for (let i = 0; i < ROSTER.length; i += 1) {
    cards.push({ player: 0, index: i, x: 190 + i * 240, y: 140, w: 210, h: 165 });
    cards.push({ player: 1, index: i, x: 190 + i * 240, y: 352, w: 210, h: 165 });
  }
  const stages = STAGES.map((s, i) => ({ index: i, x: 330 + i * 220, y: 556, w: 190, h: 60 }));
  return { cards, stages, start: { x: 520, y: 636, w: 240, h: 48 } };
}

export function matchEndButtons() {
  return [
    { id: 'rematch', label: 'REMATCH', x: 400, y: 520, w: 200, h: 56 },
    { id: 'menu', label: 'MAIN MENU', x: 680, y: 520, w: 200, h: 56 },
  ];
}

function bar(ctx, x, y, w, h, frac, color, ghost) {
  ctx.fillStyle = '#1c1410';
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  if (ghost !== undefined) {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillRect(x, y, w * Math.max(0, ghost), h);
  }
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, color);
  g.addColorStop(1, '#7a1a12');
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
}

function barRight(ctx, x, y, w, h, frac, color) {
  // Same bar, but it drains toward the centre (for player 2).
  const fw = w * Math.max(0, Math.min(1, frac));
  ctx.fillStyle = '#1c1410';
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, '#7a1a12');
  g.addColorStop(1, color);
  ctx.fillStyle = g;
  ctx.fillRect(x + w - fw, y, fw, h);
}

function text(ctx, str, x, y, size, color, align = 'center', font = 'bold') {
  ctx.fillStyle = color;
  ctx.font = `${font} ${size}px 'Trebuchet MS', Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function panel(ctx, x, y, w, h, fill, stroke) {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 3;
    ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
  }
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;

  function drawHud(state) {
    const [a, b] = state.fighters;
    // Health bars (P1 left, P2 right, both draining toward the centre).
    bar(ctx, 60, 34, 480, 26, a.hp / 100, '#e8492f');
    barRight(ctx, 740, 34, 480, 26, b.hp / 100, '#2f7fd0');
    text(ctx, a.def.name.toUpperCase(), 60, 78, 22, '#ffffff', 'left');
    text(ctx, b.def.name.toUpperCase(), 1220, 78, 22, '#ffffff', 'right');
    text(ctx, a.def.title, 60, 100, 14, '#ffd9a0', 'left');
    text(ctx, b.def.title, 1220, 100, 14, '#ffd9a0', 'right');
    // Round pips.
    for (let i = 0; i < 2; i += 1) {
      ctx.fillStyle = i < a.rounds ? '#ffd76a' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(60 + i * 26, 118, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = i < b.rounds ? '#ffd76a' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(1220 - i * 26, 118, 9, 0, Math.PI * 2);
      ctx.fill();
    }
    // Timer in the middle.
    ctx.fillStyle = '#1c1410';
    ctx.beginPath();
    ctx.arc(640, 56, 40, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffd76a';
    ctx.lineWidth = 3;
    ctx.stroke();
    text(ctx, String(Math.ceil(state.timer)), 640, 58, 36, '#ffffff');
    text(ctx, `ROUND ${state.round}`, 640, 108, 16, '#ffd9a0');
    // Meter bars (bottom corners) + special names.
    bar(ctx, 60, 668, 300, 12, a.meter / 100, '#ffd76a');
    barRight(ctx, 920, 668, 300, 12, b.meter / 100, '#ffd76a');
    text(ctx, `${a.def.special.name} — ${a.def.special.cost} meter`, 60, 692, 13, '#ffe9b0', 'left');
    text(ctx, `${b.def.special.name} — ${b.def.special.cost} meter`, 1220, 692, 13, '#ffe9b0', 'right');
  }

  function drawProjectiles(state) {
    for (const p of state.projectiles) {
      ctx.save();
      ctx.translate(p.x, p.y);
      if (p.kind === 'slam') {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, 34, 18, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        ctx.beginPath();
        ctx.ellipse(0, -6, 20, 10, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const g = ctx.createRadialGradient(0, 0, 2, 0, 0, p.radius + 10);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.4, p.color);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, p.radius + 10, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawParticles(state) {
    for (const p of state.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawFighters(state) {
    for (const f of state.fighters) {
      drawFighter(ctx, f.def, f.x, f.y, f.facing, f.state, f.stateT, f.flash);
    }
  }

  function drawBanner(state) {
    if (!state.banner || state.bannerT <= 0) return;
    const big = state.banner === 'K.O.!' || state.banner.endsWith('WINS!');
    ctx.save();
    ctx.globalAlpha = Math.min(1, state.bannerT / 20 + 0.4);
    text(ctx, state.banner, 640, 300, big ? 92 : 64, '#ffffff');
    ctx.globalAlpha = 1;
    ctx.restore();
    if (state.banner === 'K.O.!') {
      ctx.strokeStyle = '#e8492f';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(340, 300);
      ctx.lineTo(940, 300);
      ctx.stroke();
    }
  }

  function drawTitle(state, t, showHow) {
    drawStage(ctx, STAGES[state.stageIndex].id, t);
    // The two picked fighters pose on the pier behind the logo.
    drawFighter(ctx, state.fighters[0].def, 300, GROUND_Y, 1, 'idle', t, 0);
    drawFighter(ctx, state.fighters[1].def, 980, GROUND_Y, -1, 'idle', t + 30, 0);
    ctx.fillStyle = 'rgba(10,8,20,0.45)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    text(ctx, 'TIDEBREAK', 640, 150, 96, '#ffd76a');
    text(ctx, 'CLASH', 640, 232, 96, '#ffffff');
    text(ctx, 'A two-player fighting game — one keyboard, one screen, no mercy.', 640, 300, 20, '#ffe9b0');
    text(ctx, '4 fighters · 3 stages · best of 3 rounds · meter specials', 640, 332, 16, 'rgba(255,255,255,0.8)');
    for (const b of TITLE_BUTTONS) {
      panel(ctx, b.x, b.y, b.w, b.h, 'rgba(28,20,16,0.9)', '#ffd76a');
      text(ctx, b.label, 640, b.y + b.h / 2, 18, '#ffffff');
    }
    if (showHow) {
      panel(ctx, 240, 120, 800, 470, 'rgba(16,12,20,0.97)', '#ffd76a');
      text(ctx, 'HOW TO PLAY', 640, 160, 32, '#ffd76a');
      const lines = [
        'P1 — A/D move · W jump · S block · F punch · G kick · H special',
        'P2 — ←/→ move · ↑ jump · ↓ block · K punch · L kick · ; special',
        '',
        'Punch is fast and short. Kick is slower, longer, and launches.',
        'Block (hold S / ↓) eats all but 1 chip damage.',
        'Hitting and being hit build meter. Spend it on your special:',
        'Kara throws an Ember Wave · Bram slams a Tide Wave along the ground',
        'Sef dashes in with Gale Rush · Mira fires a Coral Bolt.',
        '',
        'First to win 2 rounds takes the match. 60 seconds a round.',
        'P pauses · M mutes · Enter starts · click the buttons too.',
      ];
      lines.forEach((line, i) => text(ctx, line, 640, 205 + i * 30, 17, '#ffffff'));
      text(ctx, 'Press Enter or click anywhere to close', 640, 555, 15, '#ffd9a0');
    } else {
      text(ctx, 'Press Enter or click a button — P1 picks first, then P2', 640, 640, 15, 'rgba(255,255,255,0.75)');
    }
  }

  function drawSelect(state, t) {
    drawStage(ctx, STAGES[state.stageIndex].id, t);
    ctx.fillStyle = 'rgba(10,8,20,0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    const layout = selectLayout();
    text(ctx, 'PLAYER 1 — pick your fighter', 640, 115, 26, '#ffd76a');
    text(ctx, 'PLAYER 2 — pick your fighter', 640, 328, 26, '#7db8ff');
    for (const card of layout.cards) {
      const def = ROSTER[card.index];
      const picked = state.pick[card.player] === card.index;
      panel(ctx, card.x, card.y, card.w, card.h, picked ? 'rgba(255,215,106,0.25)' : 'rgba(20,16,24,0.85)', picked ? '#ffd76a' : 'rgba(255,255,255,0.35)');
      drawPortrait(ctx, def, card.x + 52, card.y + 62, 42);
      text(ctx, def.name.toUpperCase(), card.x + 112, card.y + 40, 24, '#ffffff', 'left');
      text(ctx, def.title, card.x + 112, card.y + 68, 14, '#ffd9a0', 'left');
      text(ctx, def.special.name, card.x + 112, card.y + 94, 14, '#ffffff', 'left');
      text(ctx, def.blurb, card.x + 14, card.y + 136, 11, 'rgba(255,255,255,0.85)', 'left');
    }
    text(ctx, 'STAGE', 640, 540, 20, '#ffd76a');
    for (const s of layout.stages) {
      const picked = state.stageIndex === s.index;
      panel(ctx, s.x, s.y, s.w, s.h, picked ? 'rgba(255,215,106,0.25)' : 'rgba(20,16,24,0.85)', picked ? '#ffd76a' : 'rgba(255,255,255,0.35)');
      text(ctx, STAGES[s.index].name, s.x + s.w / 2, s.y + 22, 17, '#ffffff');
      text(ctx, STAGES[s.index].sub, s.x + s.w / 2, s.y + 46, 12, '#ffd9a0');
    }
    panel(ctx, layout.start.x, layout.start.y, layout.start.w, layout.start.h, '#e8492f', '#ffd76a');
    text(ctx, 'START THE FIGHT', 640, layout.start.y + 24, 20, '#ffffff');
    text(ctx, 'Click a card, or press 1–4 for P1, then 1–4 for P2, then Enter', 640, 706, 13, 'rgba(255,255,255,0.7)');
  }

  function drawMatchEnd(state, t) {
    drawStage(ctx, STAGES[state.stageIndex].id, t);
    drawFighters(state);
    ctx.fillStyle = 'rgba(10,8,20,0.5)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    const winner = state.fighters[state.winner];
    text(ctx, `${winner.def.name.toUpperCase()} WINS!`, 640, 220, 72, '#ffd76a');
    text(ctx, `${winner.def.title} takes the match ${winner.rounds}–${state.fighters[1 - state.winner].rounds} on ${STAGES[state.stageIndex].name}.`, 640, 300, 20, '#ffffff');
    text(ctx, `Final health ${winner.hp} · meter ${Math.round(winner.meter)} · ${state.round} round${state.round > 1 ? 's' : ''} played`, 640, 340, 16, 'rgba(255,255,255,0.85)');
    for (const b of matchEndButtons()) {
      panel(ctx, b.x, b.y, b.w, b.h, 'rgba(28,20,16,0.9)', '#ffd76a');
      text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2, 20, '#ffffff');
    }
    text(ctx, 'Press Enter for a rematch, or click a button', 640, 620, 15, 'rgba(255,255,255,0.75)');
  }

  function drawPaused(state) {
    ctx.fillStyle = 'rgba(10,8,20,0.7)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    text(ctx, 'PAUSED', 640, 320, 64, '#ffffff');
    text(ctx, 'Press P or Enter to keep fighting', 640, 380, 18, '#ffd9a0');
  }

  return {
    draw(state, screen, t, showHow) {
      ctx.save();
      if (state.shake > 0.5) {
        ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
      }
      if (screen === SCREEN_TITLE) drawTitle(state, t, showHow);
      else if (screen === SCREEN_SELECT) drawSelect(state, t);
      else if (screen === SCREEN_OVER) drawMatchEnd(state, t);
      else {
        drawStage(ctx, STAGES[state.stageIndex].id, t);
        drawProjectiles(state);
        drawFighters(state);
        drawParticles(state);
        drawHud(state);
        drawBanner(state);
        if (screen === SCREEN_PAUSED) drawPaused(state);
      }
      ctx.restore();
    },
  };
}
