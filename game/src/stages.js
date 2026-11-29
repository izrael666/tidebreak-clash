// The three stages: each one paints its own sky, horizon and floor on the
// canvas, plus a little motion (waves, lantern sway, rain) driven by the
// frame clock so the title screen already feels alive.
import { GROUND_Y, VIEW } from './config.js';

function sky(ctx, stops) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  for (const [at, color] of stops) g.addColorStop(at, color);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

function sun(ctx, x, y, r, color, glow) {
  const g = ctx.createRadialGradient(x, y, r * 0.2, x, y, r * 2.4);
  g.addColorStop(0, glow);
  g.addColorStop(1, 'rgba(255,180,80,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r * 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function sea(ctx, y, t, base, crest) {
  ctx.fillStyle = base;
  ctx.fillRect(0, y, VIEW.width, VIEW.height - y);
  ctx.strokeStyle = crest;
  ctx.lineWidth = 3;
  for (let row = 0; row < 4; row += 1) {
    ctx.beginPath();
    for (let x = 0; x <= VIEW.width; x += 16) {
      const wave = Math.sin(x * 0.02 + t * 0.03 + row * 1.7) * 4;
      const yy = y + 14 + row * 22 + wave;
      if (x === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
}

function pierFloor(ctx, t) {
  ctx.fillStyle = '#6b4a2a';
  ctx.fillRect(0, GROUND_Y, VIEW.width, VIEW.height - GROUND_Y);
  ctx.fillStyle = '#7d5a35';
  for (let x = 0; x < VIEW.width; x += 64) ctx.fillRect(x, GROUND_Y, 4, VIEW.height - GROUND_Y);
  ctx.fillStyle = 'rgba(255,200,120,0.25)';
  ctx.fillRect(0, GROUND_Y, VIEW.width, 6);
  // Rope railing.
  ctx.strokeStyle = '#3d2c17';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y - 52);
  for (let x = 0; x <= VIEW.width; x += 80) {
    ctx.quadraticCurveTo(x + 40, GROUND_Y - 40 + Math.sin(t * 0.02 + x) * 2, x + 80, GROUND_Y - 52);
  }
  ctx.stroke();
  ctx.fillStyle = '#3d2c17';
  for (let x = 40; x < VIEW.width; x += 160) ctx.fillRect(x, GROUND_Y - 56, 8, 56);
}

function dojoFloor(ctx) {
  ctx.fillStyle = '#4a2e1c';
  ctx.fillRect(0, GROUND_Y, VIEW.width, VIEW.height - GROUND_Y);
  ctx.fillStyle = '#5d3a24';
  for (let x = 0; x < VIEW.width; x += 96) ctx.fillRect(x, GROUND_Y, 3, VIEW.height - GROUND_Y);
  ctx.fillStyle = 'rgba(255,220,160,0.2)';
  ctx.fillRect(0, GROUND_Y, VIEW.width, 5);
}

function cliffFloor(ctx) {
  ctx.fillStyle = '#3a3f4a';
  ctx.fillRect(0, GROUND_Y, VIEW.width, VIEW.height - GROUND_Y);
  ctx.fillStyle = '#4a505e';
  for (let x = 0; x < VIEW.width; x += 130) {
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y);
    ctx.lineTo(x + 40, VIEW.height);
    ctx.lineTo(x + 90, VIEW.height);
    ctx.lineTo(x + 50, GROUND_Y);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(160,190,255,0.18)';
  ctx.fillRect(0, GROUND_Y, VIEW.width, 5);
}

export function drawStage(ctx, stageId, t, rng) {
  if (stageId === 'dojo') {
    sky(ctx, [[0, '#2c1a2e'], [0.55, '#5d2f3a'], [1, '#8a4a2c']]);
    // Paper walls and beams.
    ctx.fillStyle = '#e8dcc0';
    ctx.fillRect(60, 120, 340, 420);
    ctx.fillRect(880, 120, 340, 420);
    ctx.strokeStyle = '#7a5a38';
    ctx.lineWidth = 6;
    for (const x of [60, 230, 400, 880, 1050, 1220]) {
      ctx.beginPath();
      ctx.moveTo(x, 120);
      ctx.lineTo(x, 540);
      ctx.stroke();
    }
    ctx.strokeStyle = '#3d2c17';
    ctx.lineWidth = 10;
    ctx.strokeRect(60, 120, 340, 420);
    ctx.strokeRect(880, 120, 340, 420);
    // Hanging lanterns, swaying.
    for (const [x, color] of [[500, '#ff5a3c'], [640, '#ffb62a'], [780, '#ff5a3c']]) {
      const sway = Math.sin(t * 0.02 + x) * 4;
      ctx.strokeStyle = '#2c1a12';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + sway, 150);
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(x + sway, 190, 34, 44, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,240,180,0.85)';
      ctx.beginPath();
      ctx.ellipse(x + sway, 190, 20, 30, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // A coral branch in a pot at the side.
    ctx.fillStyle = '#8a4a2c';
    ctx.fillRect(1120, 480, 60, 60);
    ctx.strokeStyle = '#ff7ad9';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(1150, 480);
    ctx.quadraticCurveTo(1120, 420, 1140, 360);
    ctx.moveTo(1150, 480);
    ctx.quadraticCurveTo(1180, 430, 1160, 370);
    ctx.stroke();
    dojoFloor(ctx);
    return;
  }
  if (stageId === 'cliff') {
    sky(ctx, [[0, '#101828'], [0.5, '#2c3a55'], [1, '#5a6a8a']]);
    // Distant cliffs.
    ctx.fillStyle = '#232c3f';
    ctx.beginPath();
    ctx.moveTo(0, 520);
    ctx.lineTo(220, 300);
    ctx.lineTo(420, 480);
    ctx.lineTo(640, 260);
    ctx.lineTo(900, 500);
    ctx.lineTo(1080, 320);
    ctx.lineTo(1280, 480);
    ctx.lineTo(1280, 720);
    ctx.lineTo(0, 720);
    ctx.fill();
    // Lightning flash every few seconds.
    if (Math.floor(t / 180) % 3 === 0 && (t % 180) < 8) {
      ctx.fillStyle = 'rgba(220,230,255,0.25)';
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      ctx.strokeStyle = '#f4f6ff';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(880, 0);
      ctx.lineTo(840, 120);
      ctx.lineTo(870, 120);
      ctx.lineTo(820, 260);
      ctx.stroke();
    }
    // Rain streaks.
    ctx.strokeStyle = 'rgba(180,200,240,0.45)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 60; i += 1) {
      const rx = ((i * 173 + t * 9) % 1320) - 20;
      const ry = ((i * 97 + t * 14) % 640);
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 8, ry + 22);
      ctx.stroke();
    }
    cliffFloor(ctx);
    return;
  }
  // Default: Sunset Pier.
  sky(ctx, [[0, '#2a1a4a'], [0.45, '#c94a6a'], [0.75, '#ff8a4a'], [1, '#ffc46a']]);
  sun(ctx, 640, 420, 64, '#ffd98a', 'rgba(255,180,90,0.55)');
  // Gulls.
  ctx.strokeStyle = 'rgba(40,20,40,0.8)';
  ctx.lineWidth = 3;
  for (const [gx, gy, flap] of [[300, 160, 1], [520, 110, -1], [900, 180, 1]]) {
    const f = Math.sin(t * 0.08 + gx) * 6 * flap;
    ctx.beginPath();
    ctx.moveTo(gx - 14, gy + f);
    ctx.quadraticCurveTo(gx, gy - 8 - f, gx + 14, gy + f);
    ctx.stroke();
  }
  sea(ctx, 470, t, '#274a6a', 'rgba(255,200,140,0.5)');
  pierFloor(ctx, t);
}
