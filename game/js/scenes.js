// Staged demo positions: the menu backdrop and the ?scene= setups used to
// show the game at its best (also handy for screenshots). Each scene is a
// real match state rendered by the normal renderer, frozen mid-action.

import { makeStone } from './physics.js';
import { newMatchState } from './match.js';

function place(state, team, x, y, handleAngle) {
  const stone = makeStone(team, x, y);
  stone.handleAngle = handleAngle ?? (x * 1.7 + y * 2.3);
  state.stones.push(stone);
  return stone;
}

function seedBrushTrail(state, fromX, toX, y) {
  for (let x = fromX; x < toX; x += 0.16) {
    for (const side of [-1, 1]) {
      state.brushMarks.push({
        x: x + (Math.sin(x * 9 + side) * 0.05),
        y: y + side * 0.52 + Math.sin(x * 5 + side * 2) * 0.07,
        lean: side * 0.7,
        alpha: 0.25 + 0.6 * ((x - fromX) / (toX - fromX)),
      });
    }
  }
}

function seedStoneTrail(state, fromX, toX, y) {
  for (let x = fromX; x < toX; x += 0.22) {
    state.stoneTrail.push({ x, y: y + Math.sin(x * 1.4) * 0.05 });
  }
}

function baseScene() {
  const state = newMatchState({ ends: 4, difficulty: 'pro' });
  state.screen = 'playing';
  state.frozen = true;
  return state;
}

// Cover: end 3, Ember drawing against Aurora shot rock, sweepers working
// the brush with a visible trail, house full of both colours.
export function coverScene() {
  const state = baseScene();
  state.end = 3;
  state.score = { ember: 4, aurora: 3 };
  state.endScores = [{ ember: 2, aurora: 0 }, { ember: 0, aurora: 3 }];
  state.hammer = 'ember';
  state.turn = 'ember';
  state.stonesThrown = { ember: 5, aurora: 6 };
  place(state, 'aurora', 0.20, 0.14);     // shot rock on the button edge
  place(state, 'ember', -0.62, -0.72);
  place(state, 'aurora', -1.08, 0.78);
  place(state, 'ember', 0.82, 0.88);
  place(state, 'aurora', 1.18, -0.58);
  place(state, 'ember', -2.95, 0.28);     // centre guard
  place(state, 'aurora', -3.65, -0.55);
  place(state, 'ember', -1.55, -1.25);
  const running = place(state, 'ember', -4.55, 0.42);
  running.delivered = true;
  running.vx = 3.4; running.vy = -0.12;
  running.spin = 1;
  state.deliveredStone = running;
  state.phase = 'slide';
  state.sweeping = true;
  state.shotCall = 'Ember draws to the house';
  seedBrushTrail(state, -7.6, -3.9, 0.42);
  seedStoneTrail(state, -8.4, -4.6, 0.42);
  state.camera = { cx: -2.35, cy: 0, scale: 97 };
  return state;
}

// Aiming: full sheet, curved trajectory preview, weight meter in the
// draw zone, skip holding the broom at the far end.
export function aimScene() {
  const state = baseScene();
  state.end = 2;
  state.score = { ember: 2, aurora: 2 };
  state.endScores = [{ ember: 2, aurora: 0 }];
  state.hammer = 'aurora';
  state.turn = 'ember';
  state.stonesThrown = { ember: 3, aurora: 3 };
  place(state, 'aurora', 0.32, -0.42);
  place(state, 'ember', -0.95, 0.92);
  place(state, 'ember', -3.25, 0.12);
  place(state, 'aurora', -4.1, -0.7);
  state.phase = 'charge';
  state.aim = { angle: 0.024, spin: 1, power: 6.46 };
  state.camera = { cx: -10.4, cy: 0, scale: 51 };
  return state;
}

// End scored: house close-up, counting stones ringed, banner up.
export function houseScene() {
  const state = baseScene();
  state.end = 4;
  state.score = { ember: 6, aurora: 4 };
  state.endScores = [
    { ember: 2, aurora: 0 }, { ember: 0, aurora: 3 }, { ember: 2, aurora: 1 },
  ];
  state.hammer = 'aurora';
  state.turn = 'ember';
  state.stonesThrown = { ember: 8, aurora: 8 };
  const a = place(state, 'ember', 0.16, -0.10);
  const b = place(state, 'ember', -0.48, 0.44);
  place(state, 'aurora', 0.72, 0.55);
  place(state, 'aurora', -1.05, -0.85);
  place(state, 'ember', 1.05, -0.95);
  place(state, 'aurora', -2.8, 0.35);
  state.highlightIds = new Set([a.id, b.id]);
  state.phase = 'endBanner';
  const now = performance.now();
  state.banner = {
    text: 'Ember scores 2!',
    sub: 'Score 6 – 4 · hammer to Aurora',
    since: now - 600,
    until: now + 60000,
    color: '#ff5a5f',
  };
  state.camera = { cx: -0.7, cy: 0, scale: 102 };
  return state;
}

// Takeout moment: granite on granite in the house, stones scattering.
export function takeoutScene() {
  const state = baseScene();
  state.end = 3;
  state.score = { ember: 3, aurora: 5 };
  state.endScores = [{ ember: 1, aurora: 0 }, { ember: 0, aurora: 2 }];
  state.hammer = 'ember';
  state.turn = 'ember';
  state.stonesThrown = { ember: 7, aurora: 7 };
  const hit = place(state, 'aurora', -0.30, 0.12);
  hit.vx = 2.6; hit.vy = 0.7;
  place(state, 'aurora', 0.85, 0.95);
  place(state, 'ember', 0.95, -0.85);
  place(state, 'ember', -1.35, -1.05);
  place(state, 'aurora', -2.9, -0.3);
  const running = place(state, 'ember', -0.72, 0.02);
  running.delivered = true;
  running.vx = 4.6; running.vy = 0.05;
  running.spin = 1;
  state.deliveredStone = running;
  state.phase = 'slide';
  state.sweeping = false;
  state.shotCall = 'Ember goes for the takeout!';
  state.impactFx = { x: -0.51, y: 0.07 };
  seedStoneTrail(state, -5.5, -0.8, 0.02);
  state.camera = { cx: -1.15, cy: 0, scale: 100 };
  return state;
}

// Menu backdrop: a quiet house with a few stones, seen from mid-sheet.
export function menuScene() {
  const state = newMatchState({ ends: 4, difficulty: 'pro' });
  state.screen = 'menu';
  state.frozen = true;
  state.end = 1;
  state.hammer = 'ember';
  state.turn = 'ember';
  state.stonesThrown = { ember: 2, aurora: 2 };
  place(state, 'ember', 0.25, 0.2);
  place(state, 'aurora', -0.7, -0.6);
  place(state, 'aurora', 0.9, 0.8);
  place(state, 'ember', -3.1, 0.15);
  state.camera = { cx: -2.2, cy: 0, scale: 80 };
  return state;
}

export const SCENES = {
  cover: coverScene,
  aim: aimScene,
  house: houseScene,
  takeout: takeoutScene,
};
