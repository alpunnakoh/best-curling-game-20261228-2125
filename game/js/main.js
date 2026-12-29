// Hammer & House — boot, render loop and menu wiring.
// A complete curling match against the AI skip: aim the broom, call the
// turn, set the weight, sweep the stone home.

import { SHEET, TEAMS } from './config.js';
import { stoneSpeed } from './physics.js';
import {
  newMatchState, startMatch, updateMatch, beginCharge, releaseThrow,
  aimPreviewPath,
} from './match.js';
import { drawArena, drawSheet, drawBrushMarks, drawTrajectory, worldToScreen } from './render-ice.js';
import { drawStone, drawCurler, drawStoneTrail } from './render-stones.js';
import { drawScoreboard, drawControls, drawBanner, drawToast } from './render-hud.js';
import { attachInput } from './input.js';
import { SCENES, menuScene } from './scenes.js';
import * as audio from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const menuEl = document.getElementById('menu');

const params = new URLSearchParams(window.location.search);
const sceneName = params.get('scene');
// One state object for the whole session; starting a match swaps its
// contents so input listeners never go stale.
const state = sceneName && SCENES[sceneName] ? SCENES[sceneName]() : menuScene();
if (sceneName) menuEl.style.display = 'none';

function setState(fresh) {
  for (const key of Object.keys(state)) delete state[key];
  Object.assign(state, fresh);
}

const actions = {
  userGesture: () => audio.initAudio(),
  beginCharge: () => beginCharge(state),
  releaseThrow: () => releaseThrow(state),
  toggleMute: () => audio.setMuted(!audio.isMuted()),
  restartMatch: () => {
    setState(newMatchState({ ends: state.endsTotal, difficulty: state.difficulty }));
    startMatch(state);
    menuEl.style.display = 'none';
  },
};
attachInput(canvas, state, actions);

// Menu controls.
let chosenEnds = 4;
let chosenDifficulty = 'pro';
document.querySelectorAll('[data-ends]').forEach((btn) => {
  btn.addEventListener('click', () => {
    chosenEnds = Number(btn.dataset.ends);
    document.querySelectorAll('[data-ends]').forEach((b) => b.classList.toggle('selected', b === btn));
  });
});
document.querySelectorAll('[data-difficulty]').forEach((btn) => {
  btn.addEventListener('click', () => {
    chosenDifficulty = btn.dataset.difficulty;
    document.querySelectorAll('[data-difficulty]').forEach((b) => b.classList.toggle('selected', b === btn));
  });
});
document.getElementById('start').addEventListener('click', () => {
  audio.initAudio();
  setState(newMatchState({ ends: chosenEnds, difficulty: chosenDifficulty }));
  startMatch(state);
  menuEl.style.display = 'none';
});

function render(time) {
  const view = state.camera;
  drawArena(ctx, view, time);
  drawSheet(ctx, view);
  drawBrushMarks(ctx, view, state.brushMarks);

  if ((state.phase === 'aim' || state.phase === 'charge' || state.phase === 'aiAim')
      && state.screen === 'playing') {
    drawTrajectory(ctx, view, aimPreviewPath(state), TEAMS[state.turn].accent);
  }

  if (state.deliveredStone) {
    drawStoneTrail(ctx, view, state.stoneTrail, state.deliveredStone.team);
  }

  // Stones, far side first so overlaps read naturally.
  const stones = state.stones.filter((s) => s.inPlay).slice().sort((a, b) => a.y - b.y);
  for (const stone of stones) {
    drawStone(ctx, view, stone, {
      highlight: state.highlightIds && state.highlightIds.has(stone.id),
    });
  }

  drawPeople(time);

  if (state.impactFx) drawImpact(state.impactFx);

  if (state.screen === 'playing') {
    drawScoreboard(ctx, state);
    drawControls(ctx, state);
    drawToast(ctx, state.toast, performance.now());
    drawBanner(ctx, state.banner, performance.now());
  }
}

function drawPeople(time) {
  const view = state.camera;
  if (state.screen !== 'playing') return;
  const stone = state.deliveredStone;

  // Thrower in the hack while aiming, sliding out on delivery.
  if (state.phase === 'aim' || state.phase === 'charge' || state.phase === 'aiAim') {
    drawStone(ctx, view, {
      id: 424242, team: state.turn,
      x: SHEET.hackX + 0.55, y: 0,
      handleAngle: state.aim.spin * 0.7,
    });
    drawCurler(ctx, view, SHEET.hackX - 0.15, 0.05, state.aim.angle, state.turn, 'deliver', 0);
    // Skip holding the broom at the far end.
    const targetY = Math.tan(state.aim.angle) * 22;
    drawCurler(ctx, view, 2.55, Math.max(-1.9, Math.min(1.9, targetY * 0.85)),
      Math.PI, state.turn, 'stand', 0);
  } else if (state.phase === 'deliver' && stone) {
    drawCurler(ctx, view, stone.x - 0.78, stone.y + 0.06,
      Math.atan2(stone.pendingVelocity?.vy || 0, stone.pendingVelocity?.vx || 1),
      stone.team, 'deliver', 0);
  }

  // Sweepers flanking a running stone, brushes working when sweeping.
  if (state.phase === 'slide' && stone && stone.inPlay && stoneSpeed(stone) > 0.25) {
    const heading = Math.atan2(stone.vy, stone.vx);
    const scrub = state.sweeping ? time * 0.045 : time * 0.004;
    for (const side of [-1, 1]) {
      const px = stone.x + Math.cos(heading) * 0.1 - Math.sin(heading) * side * 0.62;
      const py = stone.y + Math.sin(heading) * 0.1 + Math.cos(heading) * side * 0.62;
      drawCurler(ctx, view, px, py, heading, stone.team, 'sweep',
        scrub + (side > 0 ? Math.PI : 0));
    }
  }
}

function drawImpact(fx) {
  const [x, y] = worldToScreen(state.camera, fx.x, fx.y);
  ctx.save();
  ctx.strokeStyle = 'rgba(255,210,63,0.95)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.4;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * 14, y + Math.sin(a) * 14);
    ctx.lineTo(x + Math.cos(a) * 34, y + Math.sin(a) * 34);
    ctx.stroke();
  }
  ctx.restore();
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  updateMatch(state, dt, now);
  render(now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
