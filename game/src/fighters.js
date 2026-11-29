// The fighters as they look: each one is drawn from simple shapes, in poses
// for every state (idle, walk, jump, crouch, block, punch, kick, special,
// hit, down). A fighter faces left or right; draw() mirrors by facing.
import { FIGHTER_HEIGHT, FIGHTER_WIDTH } from './config.js';

function limb(ctx, x1, y1, x2, y2, width, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function poseAngles(state, t) {
  // Walk cycles the legs; idle breathes; attacks reach out.
  const walk = Math.sin(t * 0.35) * 0.5;
  switch (state) {
    case 'walk': return { legF: walk, legB: -walk, armF: -walk * 0.6, armB: walk * 0.6, lean: 0.08, reach: 0 };
    case 'jump': return { legF: 0.7, legB: -0.4, armF: -1.2, armB: -0.9, lean: 0.1, reach: 0 };
    case 'crouch': return { legF: 0.9, legB: -0.7, armF: -0.3, armB: 0.3, lean: 0.25, reach: 0 };
    case 'block': return { legF: 0.25, legB: -0.25, armF: -1.4, armB: -1.1, lean: -0.08, reach: 0 };
    case 'punch': return { legF: 0.35, legB: -0.35, armF: 1.5, armB: -0.4, lean: 0.16, reach: 1 };
    case 'kick': return { legF: 1.5, legB: -0.5, armF: -0.6, armB: 0.7, lean: -0.12, reach: 1 };
    case 'special': return { legF: 0.4, legB: -0.4, armF: 1.5, armB: 1.3, lean: 0.2, reach: 1 };
    case 'hit': return { legF: 0.2, legB: -0.3, armF: -1.6, armB: -1.4, lean: -0.3, reach: 0 };
    case 'ko': return { legF: 0.1, legB: 0.1, armF: -0.4, armB: 0.4, lean: 0, reach: 0 };
    default: {
      const breathe = Math.sin(t * 0.06) * 0.06;
      return { legF: 0.12, legB: -0.12, armF: breathe, armB: -breathe, lean: 0.04, reach: 0 };
    }
  }
}

// Draw one fighter at (x, groundY), facing 1 (right) or -1 (left).
// state is one of idle/walk/jump/crouch/block/punch/kick/special/hit/ko;
// t is the fighter's animation clock in frames.
export function drawFighter(ctx, def, x, groundY, facing, state, t, flash) {
  const pose = poseAngles(state, t);
  const h = FIGHTER_HEIGHT;
  const crouchDrop = state === 'crouch' ? 34 : state === 'ko' ? 0 : 0;
  const hipY = groundY - h * 0.52 - crouchDrop * 0.6;
  const shoulderY = hipY - h * 0.26;
  const headY = shoulderY - h * 0.13;
  const dir = facing;
  const lean = pose.lean * dir;

  ctx.save();
  ctx.translate(x, 0);
  ctx.scale(dir, 1);

  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, groundY + 4, 46, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  if (state === 'ko') {
    // Lying flat: body along the ground, head to the left.
    ctx.fillStyle = def.dark;
    ctx.fillRect(-h * 0.42, groundY - 16, h * 0.84, 26);
    ctx.fillStyle = def.color;
    ctx.fillRect(-h * 0.42, groundY - 22, h * 0.5, 26);
    ctx.fillStyle = def.skin;
    ctx.beginPath();
    ctx.arc(-h * 0.48, groundY - 8, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = def.hair;
    ctx.beginPath();
    ctx.arc(-h * 0.52, groundY - 14, 15, Math.PI * 0.6, Math.PI * 1.7);
    ctx.fill();
    limb(ctx, h * 0.3, groundY - 4, h * 0.55, groundY - 18, 9, def.skin);
    ctx.restore();
    return;
  }

  const legLen = h * 0.34;
  const hipX = 0;
  // Back leg, front leg.
  limb(ctx, hipX, hipY, hipX + Math.sin(pose.legB) * legLen * 0.7, hipY + Math.cos(pose.legB) * legLen, 13, def.dark);
  limb(ctx, hipX, hipY, hipX + Math.sin(pose.legF) * legLen * 0.7, hipY + Math.cos(pose.legF) * legLen, 13, def.color);
  // Torso, leaning with the pose.
  ctx.strokeStyle = def.color;
  ctx.lineWidth = 26;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(hipX, hipY);
  ctx.lineTo(hipX + lean * 60, shoulderY);
  ctx.stroke();
  // Belt sash.
  ctx.strokeStyle = def.dark;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(hipX - 12, hipY - 6);
  ctx.lineTo(hipX + lean * 60 + 12, hipY - 6 + (shoulderY - hipY) * 0.12);
  ctx.stroke();
  // Head.
  const headX = hipX + lean * 90;
  ctx.fillStyle = def.skin;
  ctx.beginPath();
  ctx.arc(headX, headY, 17, 0, Math.PI * 2);
  ctx.fill();
  // Hair / headband.
  ctx.fillStyle = def.hair;
  ctx.beginPath();
  ctx.arc(headX - 2, headY - 5, 17, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = def.color;
  ctx.fillRect(headX - 17, headY - 9, 34, 5);
  // Eye.
  ctx.fillStyle = '#14100c';
  ctx.fillRect(headX + 6, headY - 2, 4, 4);

  // Back arm, then the reaching front arm (with the weapon).
  const armLen = h * 0.26;
  const reach = pose.reach;
  const armFX = hipX + lean * 60 + Math.sin(pose.armF) * armLen * (reach ? 1.5 : 1);
  const armFY = shoulderY + Math.cos(pose.armF) * armLen * (reach ? 0.4 : 1) - (reach ? 26 : 0);
  limb(ctx, hipX + lean * 60, shoulderY, hipX + lean * 60 + Math.sin(pose.armB) * armLen, shoulderY + Math.cos(pose.armB) * armLen, 11, def.dark);
  limb(ctx, hipX + lean * 60, shoulderY, armFX, armFY, 11, def.skin);
  // Fist.
  ctx.fillStyle = def.skin;
  ctx.beginPath();
  ctx.arc(armFX, armFY, 8, 0, Math.PI * 2);
  ctx.fill();

  // Weapon in the front hand.
  if (def.weapon === 'blade' && reach) {
    ctx.strokeStyle = '#e8ecf4';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(armFX, armFY);
    ctx.lineTo(armFX + 52, armFY - 34);
    ctx.stroke();
    ctx.strokeStyle = '#c9a227';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(armFX - 4, armFY + 4);
    ctx.lineTo(armFX + 8, armFY - 4);
    ctx.stroke();
  } else if (def.weapon === 'hammer' && reach) {
    ctx.strokeStyle = '#6b4a2a';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(armFX, armFY);
    ctx.lineTo(armFX + 40, armFY - 30);
    ctx.stroke();
    ctx.fillStyle = '#3d3d46';
    ctx.fillRect(armFX + 34, armFY - 48, 26, 22);
  } else if (def.weapon === 'staff' && reach) {
    ctx.strokeStyle = '#7a4a8a';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(armFX - 20, armFY + 26);
    ctx.lineTo(armFX + 44, armFY - 40);
    ctx.stroke();
    ctx.fillStyle = '#ff7ad9';
    ctx.beginPath();
    ctx.arc(armFX + 48, armFY - 44, 8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Hit flash: a white overlay right after a hit lands.
  if (flash > 0) {
    ctx.globalAlpha = Math.min(0.7, flash / 6);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(0, groundY - h / 2, FIGHTER_WIDTH * 0.8, h * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

// A small portrait (head + shoulders) for the select screen.
export function drawPortrait(ctx, def, cx, cy, r) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = def.dark;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  ctx.fillStyle = def.color;
  ctx.beginPath();
  ctx.arc(cx, cy + r * 0.9, r * 0.85, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = def.skin;
  ctx.beginPath();
  ctx.arc(cx, cy - r * 0.1, r * 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = def.hair;
  ctx.beginPath();
  ctx.arc(cx, cy - r * 0.28, r * 0.5, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = def.color;
  ctx.fillRect(cx - r * 0.5, cy - r * 0.32, r, r * 0.14);
  ctx.fillStyle = '#14100c';
  ctx.fillRect(cx + r * 0.08, cy - r * 0.12, r * 0.07, r * 0.07);
  ctx.fillRect(cx + r * 0.28, cy - r * 0.12, r * 0.07, r * 0.07);
  ctx.restore();
  ctx.strokeStyle = def.color;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
}
