// The AI skip. It reads the house, builds a menu of real curling shots
// (draws, guards, takeouts, freezes, peels), simulates each one with the
// same physics the player gets, and plays the shot that leaves the best
// position. Execution noise by difficulty keeps it human.

import { SHEET, DIFFICULTY, otherTeam } from './config.js';
import { simulateShot, distToTee, inHouse } from './physics.js';
import { countingStones, isGuard, positionValue, shotRockTeam } from './rules.js';

// Angle from the release point to a target point on the sheet.
function angleTo(x, y) {
  return Math.atan2(y - 0, x - SHEET.releaseX);
}

// Speed that stops a straight stone near distance d from release.
function drawSpeedTo(x) {
  const d = x - SHEET.releaseX;
  return Math.sqrt(2 * 0.95 * Math.max(d, 1));
}

function candidates(stones, team, stonesLeft, hasHammer) {
  const foe = otherTeam(team);
  const counting = countingStones(stones);
  const foeBest = counting.find((c) => c.stone.team === foe);
  const myBest = counting.find((c) => c.stone.team === team);
  const shots = [];
  const add = (kind, angle, speed, spin) => shots.push({ kind, angle, speed, spin });

  // Draws: to the button, top of the house, and behind cover.
  for (const spin of [1, -1]) {
    add('draw', angleTo(0, spin * -0.55), drawSpeedTo(0), spin);
    add('draw', angleTo(-0.7, spin * -0.4), drawSpeedTo(-0.7), spin);
    add('draw', angleTo(0.55, spin * -0.55), drawSpeedTo(0.55), spin);
  }
  // Guards: centre and corner, protecting whatever is behind them.
  for (const gy of [0, 0.85, -0.85]) {
    for (const spin of [1, -1]) {
      add('guard', angleTo(-3.4, gy + spin * -0.35), drawSpeedTo(-3.4), spin);
    }
  }
  // Takeouts on the opponent's counting stones, hit and heavy weights,
  // centre and slight offsets for roll control.
  const targets = counting.filter((c) => c.stone.team === foe).slice(0, 3);
  for (const t of targets) {
    for (const speed of [8.2, 9.6, 11.0]) {
      for (const off of [0, 0.09, -0.09]) {
        add('takeout', angleTo(t.stone.x, t.stone.y + off), speed, off === 0 ? 1 : Math.sign(off));
      }
    }
    // Freeze onto it when it sits deep.
    if (t.stone.x > 0.1) {
      add('freeze', angleTo(t.stone.x - 0.3, t.stone.y), drawSpeedTo(t.stone.x - 0.3), 1);
    }
  }
  // Peel an opponent guard that is shielding their shot rock.
  const foeGuards = stones.filter((s) => s.team === foe && isGuard(s));
  if (foeBest && foeGuards.length) {
    for (const g of foeGuards.slice(0, 2)) {
      add('peel', angleTo(g.x, g.y), 10.4, 1);
    }
  }
  // Blank-the-end peel when we hold hammer and the house is crowded late.
  if (hasHammer && stonesLeft <= 2 && counting.length >= 3 && myBest && foeBest) {
    add('blank', angleTo(foeBest.stone.x, foeBest.stone.y), 11.8, 1);
  }
  return shots;
}

// Choose a shot. Returns { kind, angle, speed, spin } with execution noise
// already applied, plus whether the AI will sweep its own stone.
export function chooseShot(stones, team, options) {
  const { stonesLeft, hasHammer, difficulty } = options;
  const level = DIFFICULTY[difficulty] || DIFFICULTY.pro;
  const baseValue = positionValue(stones, team);
  let best = null;

  for (const shot of candidates(stones, team, stonesLeft, hasHammer)) {
    const result = simulateShot(stones, team, shot.angle, shot.speed, shot.spin, null);
    let value = positionValue(result.stones, team);
    // A thrown stone that leaves play on a draw or guard is a wasted rock.
    if (!result.thrown.inPlay && shot.kind !== 'takeout' && shot.kind !== 'peel' && shot.kind !== 'blank') {
      value -= 0.8;
    }
    // Prefer keeping the end alive with hammer rather than scoring one
    // early when plenty of stones remain.
    if (hasHammer && stonesLeft > 3 && shot.kind === 'draw' && value > baseValue + 1.4) {
      value -= 0.15;
    }
    if (!best || value > best.value) best = { ...shot, value };
  }

  const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
  best.angle += gauss() * level.angleSigma;
  best.speed += gauss() * level.speedSigma;
  best.willSweep = Math.random() < level.sweepSkill;
  return best;
}

// Called while the AI stone slides: sweep when it looks light or is
// curling away from the called line.
export function aiShouldSweep(shot, thrown) {
  if (!shot.willSweep || !thrown.inPlay) return false;
  const speed = Math.hypot(thrown.vx, thrown.vy);
  if (shot.kind === 'draw' || shot.kind === 'guard' || shot.kind === 'freeze') {
    // Projected stopping point if unswept.
    const stopX = thrown.x + (thrown.vx * speed) / 0.95;
    const targetX = shot.kind === 'guard' ? -3.4 : 0;
    return stopX < targetX - 0.25 && thrown.x > SHEET.hogLineX - 2;
  }
  return false;
}

export { shotRockTeam, distToTee, inHouse };
