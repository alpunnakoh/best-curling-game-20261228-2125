// Rendering the rink: arena surround, boards, pebbled ice, painted lines
// and the house, plus brush marks and the aim trajectory on the ice.

import { SHEET } from './config.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;

// Camera: centre of the view in world metres plus pixels-per-metre scale.
export function worldToScreen(view, x, y) {
  return [
    VIEW_W / 2 + (x - view.cx) * view.scale,
    VIEW_H / 2 - 4 + (y - view.cy) * view.scale,
  ];
}

// Deterministic speckle so the ice texture is stable between frames.
function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

let pebblePattern = null;
function makePebblePattern(ctx) {
  if (pebblePattern) return pebblePattern;
  const tile = document.createElement('canvas');
  tile.width = tile.height = 180;
  const g = tile.getContext('2d');
  const rand = seededRandom(20261228);
  for (let i = 0; i < 2600; i++) {
    const x = rand() * 180;
    const y = rand() * 180;
    const r = 0.6 + rand() * 1.3;
    g.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.5)' : 'rgba(140,180,205,0.35)';
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  pebblePattern = ctx.createPattern(tile, 'repeat');
  return pebblePattern;
}

export function drawArena(ctx, view, time) {
  // Arena surround: deep navy with a soft spotlight over the sheet.
  const bg = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, 120, VIEW_W / 2, VIEW_H / 2, 820);
  bg.addColorStop(0, '#1d3a5f');
  bg.addColorStop(0.55, '#142a47');
  bg.addColorStop(1, '#0a1829');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Distant crowd: rows of soft dots in the dark at the top.
  const rand = seededRandom(777);
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 90; i++) {
      const x = rand() * VIEW_W;
      const y = 74 + row * 13 + rand() * 6;
      const twinkle = 0.25 + 0.2 * Math.sin(time * 0.001 + i * 1.7 + row);
      ctx.fillStyle = `rgba(200,220,245,${twinkle.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(x, y, 2.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Hanging club banners in the rafters, visible when zoomed out.
  drawBannerFlag(ctx, 120, 118, '#8f1425', 'EMBER');
  drawBannerFlag(ctx, VIEW_W - 230, 118, '#a87c02', 'AURORA');
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(232,220,192,0.5)';
  ctx.font = '700 17px Georgia, serif';
  ctx.fillText('· HAMMER & HOUSE CURLING CLUB ·', VIEW_W / 2, 128);
}

function drawBannerFlag(ctx, x, y, color, label) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + 110, y);
  ctx.lineTo(x + 110, y + 58);
  ctx.lineTo(x + 55, y + 42);
  ctx.lineTo(x, y + 58);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(201,162,39,0.9)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 17px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + 55, y + 28);
  ctx.restore();
}

export function drawSheet(ctx, view) {
  const [x0, yTop] = worldToScreen(view, SHEET.viewMinX, -SHEET.sideY - 0.55);
  const [x1, yBot] = worldToScreen(view, SHEET.viewMaxX, SHEET.sideY + 0.55);
  const w = x1 - x0;
  const h = yBot - yTop;

  // Wooden boards around the sheet.
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 26;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = '#6d4a2a';
  roundRect(ctx, x0 - 16, yTop - 16, w + 32, h + 32, 22);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#7d5733';
  roundRect(ctx, x0 - 16, yTop - 16, w + 32, h + 32, 22);
  ctx.fill();
  // Board planks.
  ctx.strokeStyle = 'rgba(60,38,18,0.5)';
  ctx.lineWidth = 2;
  for (let x = x0; x < x1; x += view.scale * 1.6) {
    ctx.beginPath();
    ctx.moveTo(x, yTop - 16);
    ctx.lineTo(x, yTop - 2);
    ctx.moveTo(x, yBot + 2);
    ctx.lineTo(x, yBot + 16);
    ctx.stroke();
  }

  // Ice surface.
  const ice = ctx.createLinearGradient(x0, yTop, x0, yBot);
  ice.addColorStop(0, '#dceef6');
  ice.addColorStop(0.5, '#f2fafd');
  ice.addColorStop(1, '#d4e9f3');
  ctx.fillStyle = ice;
  roundRect(ctx, x0, yTop, w, h, 10);
  ctx.fill();

  ctx.save();
  roundRect(ctx, x0, yTop, w, h, 10);
  ctx.clip();
  ctx.fillStyle = makePebblePattern(ctx);
  ctx.fillRect(x0, yTop, w, h);

  const line = (wx, color, widthM) => {
    const [lx] = worldToScreen(view, wx, 0);
    ctx.fillStyle = color;
    ctx.fillRect(lx - (widthM * view.scale) / 2, yTop, widthM * view.scale, h);
  };
  const hLine = (wy, color, widthM) => {
    const [, ly] = worldToScreen(view, 0, wy);
    ctx.fillStyle = color;
    ctx.fillRect(x0, ly - (widthM * view.scale) / 2, w, widthM * view.scale);
  };

  // Painted lines under the ice.
  hLine(0, 'rgba(90,140,180,0.55)', 0.045);                    // centre line
  hLine(-SHEET.sideY, 'rgba(40,90,140,0.8)', 0.06);           // side lines
  hLine(SHEET.sideY, 'rgba(40,90,140,0.8)', 0.06);
  line(SHEET.hogLineX, 'rgba(200,40,50,0.85)', 0.11);         // hog line
  line(SHEET.teeX, 'rgba(90,140,180,0.6)', 0.045);            // tee line
  line(SHEET.backLineX, 'rgba(40,90,140,0.85)', 0.07);        // back line
  line(SHEET.hackX + 0.4, 'rgba(90,140,180,0.5)', 0.05);

  drawHouse(ctx, view);

  // Hacks: the rubber footholds the thrower pushes from.
  for (const hy of [-0.16, 0.16]) {
    const [hx, hyPx] = worldToScreen(view, SHEET.hackX, hy);
    ctx.fillStyle = '#33414f';
    roundRect(ctx, hx - view.scale * 0.16, hyPx - view.scale * 0.055, view.scale * 0.32, view.scale * 0.11, 4);
    ctx.fill();
  }

  // Club name painted beyond the back line and near the hack.
  ctx.fillStyle = 'rgba(30,70,110,0.5)';
  ctx.font = `700 ${Math.max(11, view.scale * 0.34)}px Georgia, serif`;
  ctx.textAlign = 'center';
  const [nameX, nameY] = worldToScreen(view, 3.05, 0);
  ctx.save();
  ctx.translate(nameX, nameY);
  ctx.rotate(Math.PI / 2);
  ctx.fillText('HAMMER & HOUSE', 0, 0);
  ctx.restore();

  ctx.restore();

  // Glassy sheen sweeping across the ice.
  const sheen = ctx.createLinearGradient(x0, yTop, x1, yBot);
  sheen.addColorStop(0, 'rgba(255,255,255,0)');
  sheen.addColorStop(0.45, 'rgba(255,255,255,0.10)');
  sheen.addColorStop(0.6, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  roundRect(ctx, x0, yTop, w, h, 10);
  ctx.fill();
}

function drawHouse(ctx, view) {
  const [cx, cy] = worldToScreen(view, SHEET.teeX, 0);
  const ring = (r, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(cx, cy, r * view.scale, 0, Math.PI * 2);
    ctx.fill();
  };
  ring(SHEET.houseOuterR, '#2b6cb0');
  ring(SHEET.houseMidR, '#f4f9fc');
  ring(SHEET.houseInnerR, '#c53030');
  ring(SHEET.buttonR, '#f4f9fc');
  // Ring edges and the button dot.
  ctx.strokeStyle = 'rgba(20,50,80,0.35)';
  ctx.lineWidth = 1.6;
  for (const r of [SHEET.houseOuterR, SHEET.houseMidR, SHEET.houseInnerR, SHEET.buttonR]) {
    ctx.beginPath();
    ctx.arc(cx, cy, r * view.scale, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#2b6cb0';
  ctx.beginPath();
  ctx.arc(cx, cy, Math.max(2.5, view.scale * 0.035), 0, Math.PI * 2);
  ctx.fill();
}

// Fading brush streaks left on the ice by the sweepers.
export function drawBrushMarks(ctx, view, marks) {
  ctx.save();
  ctx.lineCap = 'round';
  for (const m of marks) {
    const [x, y] = worldToScreen(view, m.x, m.y);
    ctx.strokeStyle = `rgba(255,255,255,${(m.alpha * 0.75).toFixed(3)})`;
    ctx.lineWidth = Math.max(2, view.scale * 0.16);
    ctx.beginPath();
    ctx.moveTo(x - view.scale * 0.22, y);
    ctx.lineTo(x + view.scale * 0.22, y + m.lean * view.scale * 0.1);
    ctx.stroke();
  }
  ctx.restore();
}

// Dotted predicted path while aiming, with a broom marker at the target.
export function drawTrajectory(ctx, view, path, teamColor) {
  if (!path || path.length < 2) return;
  ctx.save();
  for (let i = 0; i < path.length; i++) {
    const [x, y] = worldToScreen(view, path[i].x, path[i].y);
    const fade = 1 - i / path.length;
    ctx.fillStyle = teamColor;
    ctx.globalAlpha = 0.18 + fade * 0.55;
    ctx.beginPath();
    ctx.arc(x, y, Math.max(2, view.scale * 0.045) * (0.6 + fade * 0.6), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Resting ghost where the stone would stop.
  const last = path[path.length - 1];
  const [gx, gy] = worldToScreen(view, last.x, last.y);
  ctx.strokeStyle = teamColor;
  ctx.lineWidth = 2.4;
  ctx.setLineDash([6, 5]);
  ctx.beginPath();
  ctx.arc(gx, gy, SHEET.stoneR * view.scale, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

export function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}
