// Match state machine: ends, turns, delivery, sliding with sweeping,
// shot resolution (hog line, free guard zone), scoring, hammer rotation
// and the camera that follows the action down the sheet.

import { SHEET, TEAMS, THROW, DIFFICULTY, otherTeam } from './config.js';
import {
  makeStone, stepStones, anyMoving, cloneStones, simulateShot,
  stoneSpeed, distToTee, clamp,
} from './physics.js';
import { scoreEnd, nextHammer, freeGuardViolation, countingStones } from './rules.js';
import { chooseShot, aiShouldSweep } from './ai-skip.js';
import * as audio from './audio.js';

export function newMatchState(options = {}) {
  const state = {
    screen: 'menu',
    endsTotal: options.ends || 4,
    difficulty: options.difficulty || 'pro',
    difficultyLabel: '',
    end: 1,
    hammer: 'ember',
    turn: 'aurora',
    score: { ember: 0, aurora: 0 },
    endScores: [],
    stones: [],
    stonesThrown: { ember: 0, aurora: 0 },
    phase: 'aim',
    phaseTime: 0,
    aim: { angle: 0, spin: 1, power: THROW.minSpeed },
    chargeTime: 0,
    deliveredStone: null,
    aiShot: null,
    shotCall: '',
    sweeping: false,
    sweepHeld: false,
    fastForward: false,
    banner: null,
    toast: null,
    hint: '',
    brushMarks: [],
    stoneTrail: [],
    camera: { cx: -3, cy: 0, scale: 74 },
    mouse: { x: 640, y: 360 },
    beforeShot: null,
    stonesPlayedBefore: 0,
    frozen: false,
  };
  state.difficultyLabel = `${DIFFICULTY[state.difficulty].label} · ${state.endsTotal} ends`;
  return state;
}

export function startMatch(state) {
  state.screen = 'playing';
  state.end = 1;
  state.score = { ember: 0, aurora: 0 };
  state.endScores = [];
  state.hammer = Math.random() < 0.5 ? 'ember' : 'aurora';
  startEnd(state);
  showBanner(state, `End 1`, `${TEAMS[state.hammer].name} has the hammer`, 2400);
}

export function startEnd(state) {
  state.stones = [];
  state.stonesThrown = { ember: 0, aurora: 0 };
  state.turn = otherTeam(state.hammer);
  state.phase = 'aim';
  state.phaseTime = 0;
  state.deliveredStone = null;
  state.aiShot = null;
  state.brushMarks = [];
  state.stoneTrail = [];
  state.aim = { angle: 0, spin: 1, power: THROW.minSpeed };
}

function showBanner(state, text, sub, ms, color) {
  const now = performance.now();
  state.banner = { text, sub, since: now, until: now + ms, color };
}

function showToast(state, text, ms = 2600) {
  state.toast = { text, until: performance.now() + ms };
}

// --- Player actions -------------------------------------------------------

export function beginCharge(state) {
  if (state.phase !== 'aim' || state.turn !== 'ember') return;
  state.phase = 'charge';
  state.chargeTime = 0;
}

export function releaseThrow(state) {
  if (state.phase !== 'charge') return;
  deliver(state, 'ember', state.aim.angle, state.aim.power, state.aim.spin);
}

function deliver(state, team, angle, speed, spin) {
  state.beforeShot = cloneStones(state.stones);
  state.stonesPlayedBefore = state.stonesThrown.ember + state.stonesThrown.aurora;
  for (const s of state.stones) s.delivered = false;
  const stone = makeStone(team, SHEET.hackX + 0.55, 0);
  stone.delivered = true;
  stone.spin = spin;
  stone.pendingVelocity = {
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
  };
  state.stones.push(stone);
  state.deliveredStone = stone;
  state.stonesThrown[team]++;
  state.phase = 'deliver';
  state.phaseTime = 0;
  state.stoneTrail = [];
  state.shotCall = shotCallText(team, speed);
}

function shotCallText(team, speed) {
  const zone = THROW.zones.find((z) => speed >= z.from && speed <= z.to);
  const name = TEAMS[team].name;
  if (!zone) return `${name} throws…`;
  const calls = {
    Guard: `${name} calls a guard`,
    Draw: `${name} draws to the house`,
    Hit: `${name} plays the hit`,
    Takeout: `${name} goes for the takeout!`,
  };
  return calls[zone.name] || '';
}

// --- Per-frame update -----------------------------------------------------

export function updateMatch(state, dt, time) {
  if (state.frozen) return;
  state.phaseTime += dt;
  updateCamera(state, dt);
  decayMarks(state, dt);

  switch (state.phase) {
    case 'aim': {
      if (state.screen === 'playing' && state.turn === 'aurora') {
        if (state.phaseTime > 0.65) {
          const stonesLeft = 8 - state.stonesThrown.aurora;
          state.aiShot = chooseShot(state.stones, 'aurora', {
            stonesLeft,
            hasHammer: state.hammer === 'aurora',
            difficulty: state.difficulty,
          });
          state.aim.angle = state.aiShot.angle;
          state.aim.spin = state.aiShot.spin;
          state.aim.power = state.aiShot.speed;
          state.phase = 'aiAim';
          state.phaseTime = 0;
        }
      }
      break;
    }
    case 'aiAim': {
      if (state.phaseTime > 0.75) {
        deliver(state, 'aurora', state.aiShot.angle, state.aiShot.speed, state.aiShot.spin);
      }
      break;
    }
    case 'charge': {
      state.chargeTime += dt;
      // Ping-pong weight meter: full sweep in about 1.7 seconds.
      const cycle = (state.chargeTime / 1.7) % 2;
      const t = cycle < 1 ? cycle : 2 - cycle;
      state.aim.power = THROW.minSpeed + (THROW.maxSpeed - THROW.minSpeed) * t;
      break;
    }
    case 'deliver': {
      const stone = state.deliveredStone;
      const t = Math.min(1, state.phaseTime / 0.85);
      const ease = 1 - Math.pow(1 - t, 2);
      stone.x = SHEET.hackX + 0.55 + (SHEET.releaseX - SHEET.hackX - 0.55) * ease;
      stone.y = Math.sin(state.aim.angle) * (stone.x - SHEET.releaseX) * 0.4;
      if (t >= 1) {
        stone.x = SHEET.releaseX;
        stone.y = 0;
        stone.vx = stone.pendingVelocity.vx;
        stone.vy = stone.pendingVelocity.vy;
        delete stone.pendingVelocity;
        state.phase = 'slide';
        state.phaseTime = 0;
        audio.releaseWhoosh();
      }
      break;
    }
    case 'slide': {
      const stone = state.deliveredStone;
      const speed = stoneSpeed(stone);
      state.sweeping = stone.team === 'ember'
        ? state.sweepHeld && speed > 0.4
        : aiShouldSweep(state.aiShot || {}, stone);
      const steps = state.fastForward ? 3 : 1;
      for (let i = 0; i < steps; i++) {
        const impacts = stepStones(state.stones, dt, state.sweeping);
        for (const impact of impacts) audio.stoneClick(impact.strength);
      }
      audio.slideAudio(speed, state.sweeping);
      if (state.sweeping && stone.inPlay) spawnBrushMarks(state, stone);
      if (stone.inPlay && speed > 0.6) {
        state.stoneTrail.push({ x: stone.x, y: stone.y });
        if (state.stoneTrail.length > 42) state.stoneTrail.shift();
      }
      if (!anyMoving(state.stones)) {
        state.sweeping = false;
        audio.stopSlideAudio();
        resolveShot(state);
      }
      break;
    }
    case 'endBanner': {
      if (state.phaseTime > 3.4) {
        if (state.end >= state.endsTotal && state.score.ember !== state.score.aurora) {
          state.phase = 'matchOver';
          state.phaseTime = 0;
          const winner = state.score.ember > state.score.aurora ? 'ember' : 'aurora';
          showBanner(
            state,
            `${TEAMS[winner].name} wins!`,
            `Final score ${state.score.ember} – ${state.score.aurora} · press ENTER to play again`,
            60000,
            TEAMS[winner].accent,
          );
          audio.scoreChime(true);
        } else {
          if (state.end >= state.endsTotal) {
            state.endsTotal++;
            showBanner(state, 'Extra end!', 'Tied match — one more end decides it', 2600);
          }
          state.end++;
          startEnd(state);
          if (!state.banner || performance.now() > state.banner.until) {
            showBanner(state, `End ${state.end}`, `${TEAMS[state.hammer].name} has the hammer`, 2200);
          }
        }
      }
      break;
    }
    default:
      break;
  }
  void time;
}

function resolveShot(state) {
  const stone = state.deliveredStone;
  const team = stone.team;

  // Hog line: a delivered stone that never crossed and touched nothing
  // is removed.
  let hogged = false;
  if (stone.inPlay && !stone.touched && stone.x - SHEET.stoneR < SHEET.hogLineX) {
    stone.inPlay = false;
    hogged = true;
  }

  // Free guard zone violation: guard restored, thrown stone removed.
  const violated = freeGuardViolation(
    state.beforeShot || [], state.stones, team, state.stonesPlayedBefore,
  );
  if (violated) {
    const guard = state.stones.find((s) => s.id === violated.id);
    if (guard) {
      guard.x = violated.x; guard.y = violated.y;
      guard.vx = 0; guard.vy = 0; guard.inPlay = true;
    }
    stone.inPlay = false;
    showToast(state, 'Free guard zone! Guard restored, stone removed.');
  } else {
    commentOnShot(state, hogged);
  }

  state.deliveredStone = null;
  state.aiShot = null;
  state.shotCall = '';

  const totalThrown = state.stonesThrown.ember + state.stonesThrown.aurora;
  if (totalThrown >= 16) {
    finishEnd(state);
  } else {
    state.turn = otherTeam(team);
    state.phase = 'aim';
    state.phaseTime = 0;
    state.aim.power = THROW.minSpeed;
  }
}

function commentOnShot(state, hogged) {
  const stone = state.deliveredStone;
  const foe = otherTeam(stone.team);
  const before = countingStones(state.beforeShot || []);
  const foeCountingBefore = before.filter((c) => c.stone.team === foe).length;
  const after = countingStones(state.stones);
  const foeCountingAfter = after.filter((c) => c.stone.team === foe).length;
  const name = TEAMS[stone.team].name;

  if (hogged) {
    showToast(state, `Hogged! ${name}'s stone never crossed the hog line.`);
  } else if (!stone.inPlay && foeCountingBefore > foeCountingAfter) {
    showToast(state, `Peel! ${name} clears the house and rolls out.`);
  } else if (foeCountingBefore > foeCountingAfter && stone.inPlay) {
    showToast(state, `Takeout! ${name} removes ${foeCountingBefore - foeCountingAfter > 1 ? 'two' : 'one'} and stays.`);
  } else if (stone.inPlay && distToTee(stone) < 0.32) {
    showToast(state, `Drawn to the button! Beautiful weight from ${name}.`);
  } else if (stone.inPlay && distToTee(stone) <= SHEET.houseOuterR + SHEET.stoneR) {
    showToast(state, `${name} sits in the house.`);
  } else if (!stone.inPlay) {
    showToast(state, `${name}'s stone runs through the house.`);
  } else if (stone.x > SHEET.hogLineX && stone.x < SHEET.teeX) {
    showToast(state, `${name} puts up a guard.`);
  }
}

function finishEnd(state) {
  const result = scoreEnd(state.stones);
  const endScore = { ember: 0, aurora: 0 };
  if (result.team) {
    endScore[result.team] = result.points;
    state.score[result.team] += result.points;
  }
  state.endScores.push(endScore);
  const stole = result.team && result.team !== state.hammer;
  state.hammer = nextHammer(state.hammer, result.team);
  state.phase = 'endBanner';
  state.phaseTime = 0;

  if (!result.team) {
    showBanner(state, 'Blank end', `${TEAMS[state.hammer].name} keeps the hammer`, 3300);
  } else {
    const name = TEAMS[result.team].name;
    const label = result.points === 1 ? `${name} scores 1` : `${name} scores ${result.points}!`;
    const sub = stole
      ? `A steal against the hammer · ${state.score.ember} – ${state.score.aurora}`
      : `Score ${state.score.ember} – ${state.score.aurora} · hammer to ${TEAMS[state.hammer].name}`;
    showBanner(state, label, sub, 3300, TEAMS[result.team].accent);
    audio.scoreChime(result.points >= 3 || stole);
  }
}

// --- Camera, marks, preview ----------------------------------------------

function updateCamera(state, dt) {
  const stone = state.deliveredStone;
  let target = { cx: -3, cy: 0, scale: 74 };
  if (state.screen === 'menu') {
    target = { cx: -2.2, cy: 0, scale: 80 };
  } else if (state.phase === 'aim' || state.phase === 'charge' || state.phase === 'aiAim') {
    target = { cx: -10.4, cy: 0, scale: 51 };
  } else if (state.phase === 'deliver') {
    target = { cx: -15.5, cy: 0, scale: 56 };
  } else if (state.phase === 'slide' && stone) {
    const t = clamp((stone.x + 18) / 15, 0, 1);
    target = {
      cx: clamp(stone.x + 3.2, -14.5, -0.4),
      cy: clamp(stone.y * 0.35, -0.7, 0.7),
      scale: 54 + t * 46,
    };
  } else if (state.phase === 'endBanner' || state.phase === 'matchOver') {
    target = { cx: -0.7, cy: 0, scale: 102 };
  }
  const k = Math.min(1, dt * 2.6);
  state.camera.cx += (target.cx - state.camera.cx) * k;
  state.camera.cy += (target.cy - state.camera.cy) * k;
  state.camera.scale += (target.scale - state.camera.scale) * k;
}

function spawnBrushMarks(state, stone) {
  for (const side of [-1, 1]) {
    state.brushMarks.push({
      x: stone.x + 0.55 + (Math.random() - 0.5) * 0.15,
      y: stone.y + side * 0.52 + (Math.random() - 0.5) * 0.2,
      lean: side * (0.4 + Math.random() * 0.5),
      alpha: 0.85,
    });
  }
  if (state.brushMarks.length > 260) {
    state.brushMarks.splice(0, state.brushMarks.length - 260);
  }
}

function decayMarks(state, dt) {
  for (const m of state.brushMarks) m.alpha -= dt * 0.16;
  state.brushMarks = state.brushMarks.filter((m) => m.alpha > 0.02);
}

// Predicted path for the current aim, drawn while aiming/charging.
export function aimPreviewPath(state) {
  const speed = state.phase === 'charge' || state.phase === 'aiAim'
    ? state.aim.power
    : 6.46;
  const result = simulateShot(
    state.stones.filter((s) => s.inPlay),
    state.turn, state.aim.angle, speed, state.aim.spin, null,
  );
  return result.path;
}
