// Heads-up display: the scoreboard in the sport's own spirit (end, hammer,
// score, stones left), the weight meter with labelled zones, spin call,
// banners and hints.

import { TEAMS, THROW } from './config.js';
import { VIEW_W, VIEW_H, roundRect } from './render-ice.js';

const FONT = '"Segoe UI", system-ui, -apple-system, sans-serif';
const SERIF = 'Georgia, "Times New Roman", serif';

export function drawScoreboard(ctx, state) {
  // Top bar.
  ctx.fillStyle = 'rgba(10,24,41,0.92)';
  ctx.fillRect(0, 0, VIEW_W, 68);
  ctx.fillStyle = '#c9a227';
  ctx.fillRect(0, 68, VIEW_W, 3);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#e8dcc0';
  ctx.font = `700 21px ${SERIF}`;
  ctx.fillText('HAMMER & HOUSE', 22, 32);
  ctx.fillStyle = 'rgba(220,232,245,0.75)';
  ctx.font = `600 12.5px ${FONT}`;
  ctx.fillText('CURLING CLUB · EST. 2026', 23, 52);

  // End indicator, centre.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 25px ${FONT}`;
  ctx.fillText(`END ${state.end} OF ${state.endsTotal}`, VIEW_W / 2, 34);
  ctx.fillStyle = 'rgba(220,232,245,0.8)';
  ctx.font = `600 12.5px ${FONT}`;
  const turnTeam = TEAMS[state.turn];
  ctx.fillText(state.phase === 'endBanner' || state.phase === 'matchOver'
    ? 'END COMPLETE'
    : `${turnTeam.name.toUpperCase()} TO THROW`, VIEW_W / 2, 54);

  drawTeamScore(ctx, state, 'ember');
  drawTeamScore(ctx, state, 'aurora');

  // End-by-end mini scorecard, top right.
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(220,232,245,0.75)';
  ctx.font = `600 12px ${FONT}`;
  const card = state.endScores.map((e, i) =>
    `E${i + 1} ${e.ember}–${e.aurora}`).join('   ');
  if (card) ctx.fillText(card, VIEW_W - 22, 30);
  ctx.fillStyle = 'rgba(220,232,245,0.55)';
  ctx.fillText(state.difficultyLabel, VIEW_W - 22, 50);
}

// Fixed layout either side of the centre end indicator:
// [HAMMER] NAME [chip] SCORE | END x OF y | SCORE [chip] NAME [HAMMER]
function drawTeamScore(ctx, state, teamId) {
  const team = TEAMS[teamId];
  const left = teamId === 'ember';
  const chipX = left ? 492 : 774;
  const nameX = left ? 484 : 796;
  const scoreX = left ? 548 : 732;
  const hammerIconX = left ? 352 : 928;
  const hammerTextX = left ? 338 : 942;

  ctx.fillStyle = team.handle;
  roundRect(ctx, chipX, 14, 14, 40, 4);
  ctx.fill();

  ctx.textAlign = left ? 'right' : 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 21px ${FONT}`;
  ctx.fillText(team.name.toUpperCase(), nameX, 32);

  ctx.textAlign = left ? 'right' : 'left';
  ctx.font = `800 32px ${FONT}`;
  ctx.fillStyle = team.accent;
  ctx.fillText(String(state.score[teamId]), scoreX, 42);

  // Hammer badge: last stone of the end.
  if (state.hammer === teamId) {
    drawHammerIcon(ctx, hammerIconX, 25, 1);
    ctx.textAlign = left ? 'right' : 'left';
    ctx.fillStyle = '#ffd23f';
    ctx.font = `800 12.5px ${FONT}`;
    ctx.fillText('HAMMER', hammerTextX, 30);
  }

  // Stones remaining this end, as pips under the name.
  const leftCount = 8 - state.stonesThrown[teamId];
  const pipStartX = left ? 484 - 7 * 15 : 796;
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i < leftCount ? team.handle : 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.arc(pipStartX + i * 15 + (left ? -5 : 5), 50, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

export function drawHammerIcon(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.rotate(-0.6);
  ctx.fillStyle = '#c9a227';
  ctx.fillRect(-2.5, -2, 5, 17);            // handle
  ctx.fillStyle = '#e8eef2';
  roundRect(ctx, -9, -11, 18, 9, 2.5);      // head
  ctx.fill();
  ctx.fillStyle = '#9fb2c1';
  ctx.fillRect(5, -11, 4, 9);
  ctx.restore();
}

// Bottom control strip: weight meter while charging, spin call and hints
// while aiming, sweep prompt while the stone runs.
export function drawControls(ctx, state) {
  const barY = VIEW_H - 78;
  ctx.fillStyle = 'rgba(10,24,41,0.88)';
  ctx.fillRect(0, barY, VIEW_W, 78);
  ctx.fillStyle = '#c9a227';
  ctx.fillRect(0, barY, VIEW_W, 3);

  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(220,232,245,0.9)';
  ctx.font = `600 15px ${FONT}`;

  if (state.phase === 'aim' || state.phase === 'charge') {
    const spinLabel = state.aim.spin > 0 ? 'IN-TURN · curls right-to-left'
      : state.aim.spin < 0 ? 'OUT-TURN · curls left-to-right' : 'NO TURN · straight';
    ctx.fillText(`Turn: ${spinLabel}   (Q / E to change)`, 24, barY + 30);
    ctx.fillStyle = 'rgba(220,232,245,0.65)';
    ctx.font = `500 13.5px ${FONT}`;
    ctx.fillText('Mouse aims the broom · hold mouse or SPACE to set weight · release to deliver', 24, barY + 54);
    drawWeightMeter(ctx, state, 700, barY + 26, 540, 30);
  } else if (state.phase === 'slide' || state.phase === 'deliver') {
    const sweeping = state.sweeping;
    ctx.font = `800 19px ${FONT}`;
    ctx.fillStyle = sweeping ? '#ffd23f' : '#ffffff';
    ctx.fillText(sweeping ? 'SWEEPING! Line held, stone running…' : 'Hold SPACE or mouse to SWEEP — straightens the line, adds distance', 24, barY + 34);
    ctx.fillStyle = 'rgba(220,232,245,0.65)';
    ctx.font = `500 13.5px ${FONT}`;
    ctx.fillText('F fast-forwards · M mute · R restart match', 24, barY + 58);
    if (state.shotCall) {
      ctx.textAlign = 'right';
      ctx.fillStyle = '#e8dcc0';
      ctx.font = `700 16px ${SERIF}`;
      ctx.fillText(state.shotCall, VIEW_W - 24, barY + 36);
    }
  } else if (state.phase === 'endBanner') {
    ctx.font = `700 17px ${FONT}`;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`End ${state.end} complete · Ember ${state.score.ember} – ${state.score.aurora} Aurora · hammer to ${TEAMS[state.hammer].name}`, 24, barY + 34);
    ctx.fillStyle = 'rgba(220,232,245,0.65)';
    ctx.font = `500 13.5px ${FONT}`;
    ctx.fillText('Closest stone scores one for each stone nearer than the opponent\u2019s best', 24, barY + 58);
  } else if (state.phase === 'matchOver') {
    ctx.font = `700 17px ${FONT}`;
    ctx.fillStyle = '#ffffff';
    ctx.fillText('Match complete · press ENTER or R to play again', 24, barY + 40);
  } else {
    ctx.fillText(state.hint || '', 24, barY + 34);
  }
}

function drawWeightMeter(ctx, state, x, y, w, h) {
  const { minSpeed, maxSpeed, zones } = THROW;
  const toX = (speed) => x + ((speed - minSpeed) / (maxSpeed - minSpeed)) * w;

  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  const zoneColors = ['#7fb3d5', '#58b368', '#e8a13a', '#d7263d'];
  zones.forEach((zone, i) => {
    ctx.fillStyle = zoneColors[i];
    ctx.globalAlpha = 0.75;
    const zx = toX(zone.from);
    ctx.fillRect(zx, y + 3, toX(zone.to) - zx, h - 6);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#0a1829';
    ctx.font = `800 12px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(zone.name.toUpperCase(), (zx + toX(zone.to)) / 2, y + h / 2 + 4);
  });

  if (state.phase === 'charge') {
    const nx = toX(state.aim.power);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(nx, y - 7);
    ctx.lineTo(nx - 7, y - 18);
    ctx.lineTo(nx + 7, y - 18);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(nx - 1.6, y - 6, 3.2, h + 12);
  }
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(220,232,245,0.85)';
  ctx.font = `700 12.5px ${FONT}`;
  ctx.fillText('WEIGHT', x, y - 6);
}

// Big centre banner for end results and big shots.
export function drawBanner(ctx, banner, time) {
  if (!banner) return;
  const age = time - banner.since;
  const alpha = Math.min(1, age / 220) * (banner.until - time < 350 ? Math.max(0, (banner.until - time) / 350) : 1);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  const cy = VIEW_H / 2 - 120;
  ctx.font = `800 54px ${SERIF}`;
  const w = Math.max(ctx.measureText(banner.text).width, 340) + 90;
  ctx.fillStyle = 'rgba(10,24,41,0.88)';
  roundRect(ctx, VIEW_W / 2 - w / 2, cy - 58, w, banner.sub ? 118 : 92, 16);
  ctx.fill();
  ctx.strokeStyle = '#c9a227';
  ctx.lineWidth = 2.5;
  roundRect(ctx, VIEW_W / 2 - w / 2, cy - 58, w, banner.sub ? 118 : 92, 16);
  ctx.stroke();
  ctx.fillStyle = banner.color || '#ffffff';
  ctx.fillText(banner.text, VIEW_W / 2, cy + 2);
  if (banner.sub) {
    ctx.fillStyle = 'rgba(220,232,245,0.92)';
    ctx.font = `600 19px ${FONT}`;
    ctx.fillText(banner.sub, VIEW_W / 2, cy + 38);
  }
  ctx.restore();
}

export function drawToast(ctx, toast, time) {
  if (!toast || time > toast.until) return;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = `700 20px ${FONT}`;
  const w = ctx.measureText(toast.text).width + 44;
  ctx.fillStyle = 'rgba(10,24,41,0.85)';
  roundRect(ctx, VIEW_W / 2 - w / 2, VIEW_H - 138, w, 40, 20);
  ctx.fill();
  ctx.fillStyle = '#ffd23f';
  ctx.fillText(toast.text, VIEW_W / 2, VIEW_H - 112);
  ctx.restore();
}
