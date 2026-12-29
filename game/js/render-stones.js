// Rendering stones and people: granite stones with team handles, the
// thrower sliding out of the hack, and the two sweepers working the brush
// in front of a running stone.

import { SHEET, TEAMS } from './config.js';
import { worldToScreen } from './render-ice.js';

function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function drawStone(ctx, view, stone, options = {}) {
  const [x, y] = worldToScreen(view, stone.x, stone.y);
  const r = SHEET.stoneR * view.scale;
  const team = TEAMS[stone.team];

  // Soft shadow on the ice.
  ctx.fillStyle = 'rgba(25,55,85,0.30)';
  ctx.beginPath();
  ctx.ellipse(x + r * 0.16, y + r * 0.30, r * 1.02, r * 0.82, 0, 0, Math.PI * 2);
  ctx.fill();

  if (options.highlight) {
    ctx.strokeStyle = 'rgba(255,210,63,0.95)';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(x, y, r * 1.28, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Granite body.
  const body = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.15, x, y, r);
  body.addColorStop(0, '#c9d2d9');
  body.addColorStop(0.55, '#8d9aa5');
  body.addColorStop(1, '#5d6b76');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();

  // Speckle, seeded per stone so it rotates with the handle.
  const rand = seededRandom(stone.id * 7919);
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r * 0.97, 0, Math.PI * 2);
  ctx.clip();
  ctx.translate(x, y);
  ctx.rotate(stone.handleAngle);
  for (let i = 0; i < 46; i++) {
    const a = rand() * Math.PI * 2;
    const d = Math.sqrt(rand()) * r * 0.92;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(40,52,62,0.5)' : 'rgba(235,242,246,0.55)';
    ctx.beginPath();
    ctx.arc(Math.cos(a) * d, Math.sin(a) * d, r * (0.03 + rand() * 0.05), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Running band and top plate.
  ctx.strokeStyle = 'rgba(45,60,72,0.65)';
  ctx.lineWidth = Math.max(1.4, r * 0.10);
  ctx.beginPath();
  ctx.arc(x, y, r * 0.86, 0, Math.PI * 2);
  ctx.stroke();
  const plate = ctx.createRadialGradient(x - r * 0.2, y - r * 0.25, r * 0.1, x, y, r * 0.62);
  plate.addColorStop(0, '#e8eef2');
  plate.addColorStop(1, '#a7b4be');
  ctx.fillStyle = plate;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.60, 0, Math.PI * 2);
  ctx.fill();

  // Handle: team-coloured bar with a grip, turned by the stone's rotation.
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(stone.handleAngle);
  ctx.fillStyle = team.handleDark;
  roundBar(ctx, -r * 0.52, -r * 0.16, r * 1.04, r * 0.32, r * 0.16);
  ctx.fill();
  const grip = ctx.createLinearGradient(0, -r * 0.16, 0, r * 0.16);
  grip.addColorStop(0, team.accent);
  grip.addColorStop(0.5, team.handle);
  grip.addColorStop(1, team.handleDark);
  ctx.fillStyle = grip;
  roundBar(ctx, -r * 0.46, -r * 0.13, r * 0.92, r * 0.26, r * 0.13);
  ctx.fill();
  // Handle posts.
  ctx.fillStyle = '#3c4a55';
  for (const px of [-r * 0.34, r * 0.34]) {
    ctx.beginPath();
    ctx.arc(px, 0, r * 0.09, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function roundBar(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// A stylised curler seen from above: jacket, head, sliding leg and arm.
// `pose` is 'deliver' (low slide, arm to the stone) or 'sweep' (upright,
// leaning on the brush) or 'stand'.
export function drawCurler(ctx, view, x, y, angle, teamId, pose, scrubPhase) {
  const [sx, sy] = worldToScreen(view, x, y);
  const s = view.scale;
  const team = TEAMS[teamId];
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(angle);
  ctx.scale(s, s);

  // Shadow.
  ctx.fillStyle = 'rgba(25,55,85,0.28)';
  ctx.beginPath();
  ctx.ellipse(0.06, 0.10, 0.42, 0.24, 0, 0, Math.PI * 2);
  ctx.fill();

  const jacket = team.handle;
  const jacketDark = team.handleDark;
  const pants = '#22303e';
  const skin = '#e8b98d';

  const torso = (cx, cy, rx, ry) => {
    ctx.fillStyle = jacket;
    ellipse(ctx, cx, cy, rx, ry);
    // White chest stripe and shaded lower half give the jacket form.
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillRect(cx - rx, cy - ry * 0.18, rx * 2, ry * 0.34);
    ctx.fillStyle = jacketDark;
    ctx.globalAlpha = 0.45;
    ctx.fillRect(cx - rx, cy + ry * 0.35, rx * 2, ry);
    ctx.restore();
  };
  const head = (cx, cy) => {
    ctx.fillStyle = skin;
    circle(ctx, cx, cy, 0.135);
    ctx.fillStyle = jacketDark;
    ctx.beginPath();
    ctx.arc(cx, cy, 0.14, Math.PI * 0.85, Math.PI * 2.1);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    circle(ctx, cx + 0.02, cy - 0.10, 0.035);
  };

  if (pose === 'deliver') {
    // Trailing leg stretched behind, sliding foot under the chest.
    ctx.strokeStyle = pants;
    ctx.lineCap = 'round';
    ctx.lineWidth = 0.13;
    ctx.beginPath(); ctx.moveTo(-0.1, 0.05); ctx.lineTo(-0.78, 0.22); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0.05, -0.02); ctx.lineTo(0.28, 0.16); ctx.stroke();
    // Torso low over the ice.
    torso(0.02, 0, 0.34, 0.21);
    // Arm reaching to the stone ahead.
    ctx.strokeStyle = jacket;
    ctx.lineWidth = 0.11;
    ctx.beginPath(); ctx.moveTo(0.24, 0.08); ctx.lineTo(0.62, 0.10); ctx.stroke();
    ctx.fillStyle = skin;
    circle(ctx, 0.66, 0.10, 0.07);
    head(0.30, -0.05);
  } else if (pose === 'sweep') {
    const scrub = Math.sin(scrubPhase) * 0.10;
    // Legs in a skating stride.
    ctx.strokeStyle = pants;
    ctx.lineCap = 'round';
    ctx.lineWidth = 0.12;
    ctx.beginPath(); ctx.moveTo(-0.05, 0.06); ctx.lineTo(-0.42, 0.20); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-0.02, -0.06); ctx.lineTo(0.18, -0.24); ctx.stroke();
    // Torso leaning into the brush.
    torso(0.02, 0, 0.30, 0.20);
    head(0.26, -0.04);
    // Arms down the brush shaft; brush head scrubs across the ice.
    ctx.strokeStyle = jacket;
    ctx.lineWidth = 0.10;
    ctx.beginPath(); ctx.moveTo(0.18, 0.10); ctx.lineTo(0.52, 0.16 + scrub * 0.4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0.16, -0.10); ctx.lineTo(0.44, 0.02 + scrub * 0.4); ctx.stroke();
    // Brush shaft and head.
    ctx.strokeStyle = '#8a6a42';
    ctx.lineWidth = 0.045;
    ctx.beginPath(); ctx.moveTo(0.30, 0.02 + scrub * 0.4); ctx.lineTo(0.86, 0.20 + scrub); ctx.stroke();
    ctx.save();
    ctx.translate(0.90, 0.21 + scrub);
    ctx.rotate(0.5);
    ctx.fillStyle = team.handle;
    roundBar(ctx, -0.05, -0.20, 0.10, 0.40, 0.04);
    ctx.fill();
    ctx.fillStyle = 'rgba(240,248,252,0.9)';
    roundBar(ctx, 0.03, -0.19, 0.045, 0.38, 0.02);
    ctx.fill();
    ctx.restore();
  } else {
    // Standing skip at the far end, broom planted as the target.
    ctx.strokeStyle = pants;
    ctx.lineCap = 'round';
    ctx.lineWidth = 0.12;
    ctx.beginPath(); ctx.moveTo(0, 0.08); ctx.lineTo(-0.10, 0.30); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -0.08); ctx.lineTo(-0.08, -0.30); ctx.stroke();
    torso(0, 0, 0.27, 0.20);
    head(0.10, 0);
    ctx.strokeStyle = '#8a6a42';
    ctx.lineWidth = 0.045;
    ctx.beginPath(); ctx.moveTo(0.12, 0.14); ctx.lineTo(0.55, 0.30); ctx.stroke();
    ctx.fillStyle = team.handle;
    roundBar(ctx, 0.50, 0.16, 0.09, 0.30, 0.04);
    ctx.fill();
  }
  ctx.restore();
}

function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

// Faint motion trail behind a fast stone.
export function drawStoneTrail(ctx, view, trail, teamId) {
  if (!trail || trail.length < 2) return;
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 1; i < trail.length; i++) {
    const [x0, y0] = worldToScreen(view, trail[i - 1].x, trail[i - 1].y);
    const [x1, y1] = worldToScreen(view, trail[i].x, trail[i].y);
    ctx.strokeStyle = TEAMS[teamId].accent;
    ctx.globalAlpha = (i / trail.length) * 0.35;
    ctx.lineWidth = Math.max(2, view.scale * 0.10 * (i / trail.length));
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }
  ctx.restore();
}
