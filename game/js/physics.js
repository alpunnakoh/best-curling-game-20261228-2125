// Stone physics: sliding friction, rotation curl, sweeping and collisions.
// Pure functions over plain stone objects so the AI skip can simulate shots
// headlessly with exactly the same model the player sees.

import { SHEET, PHYSICS } from './config.js';

let nextStoneId = 1;

export function makeStone(team, x, y) {
  return {
    id: nextStoneId++,
    team,
    x, y,
    vx: 0, vy: 0,
    spin: 0,            // -1 curls one way, +1 the other, 0 straight
    handleAngle: Math.random() * Math.PI * 2,
    inPlay: true,
    touched: false,     // has made contact with another stone this shot
    delivered: false,   // is the stone thrown on the current shot
  };
}

export const stoneSpeed = (s) => Math.hypot(s.vx, s.vy);
export const distToTee = (s) => Math.hypot(s.x - SHEET.teeX, s.y);
export const inHouse = (s) => distToTee(s) <= SHEET.houseOuterR + SHEET.stoneR;

// One physics step for every stone. `sweeping` applies to the delivered
// stone while it slides: less friction (runs farther) and far less curl
// (holds its line), which is what sweeping does on real ice.
export function stepStones(stones, dt, sweeping) {
  const sub = 4;
  const h = dt / sub;
  const impacts = [];
  for (let i = 0; i < sub; i++) {
    for (const s of stones) {
      if (!s.inPlay) continue;
      const speed = stoneSpeed(s);
      if (speed <= 0) continue;

      const swept = sweeping && s.delivered;
      const friction = PHYSICS.friction * (swept ? PHYSICS.sweepFriction : 1);
      // Curl grows as the stone slows: the classic late break.
      const curlFactor = Math.min(1.15, Math.max(0.22, 1.18 - speed / 8.5));
      const curlAccel = s.spin * PHYSICS.curlK * curlFactor * (swept ? PHYSICS.sweepCurl : 1);

      const ux = s.vx / speed;
      const uy = s.vy / speed;
      // Perpendicular to travel; sign chosen so spin +1 curls towards -y
      // late in the shot, matching an in-turn for a right-handed thrower
      // delivering towards +x when viewed from above with +y down-screen.
      const px = uy;
      const py = -ux;

      s.vx += (px * curlAccel - ux * friction) * h;
      s.vy += (py * curlAccel - uy * friction) * h;

      if (stoneSpeed(s) < PHYSICS.stopSpeed || (speed - friction * h <= 0 && curlAccel === 0)) {
        if (speed - friction * h <= PHYSICS.stopSpeed) {
          s.vx = 0; s.vy = 0;
        }
      }
      s.x += s.vx * h;
      s.y += s.vy * h;
      s.handleAngle += s.spin * speed * h * 0.55;

      // Completely over a side line or the back line: out of play.
      if (Math.abs(s.y) > SHEET.sideY + SHEET.stoneR || s.x > SHEET.backLineX + SHEET.stoneR) {
        s.inPlay = false;
        s.vx = 0; s.vy = 0;
      }
    }
    collide(stones, impacts);
  }
  return impacts;
}

function collide(stones, impacts) {
  const minDist = SHEET.stoneR * 2;
  for (let i = 0; i < stones.length; i++) {
    const a = stones[i];
    if (!a.inPlay) continue;
    for (let j = i + 1; j < stones.length; j++) {
      const b = stones[j];
      if (!b.inPlay) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d2 = dx * dx + dy * dy;
      if (d2 >= minDist * minDist || d2 === 0) continue;
      const d = Math.sqrt(d2);
      const nx = dx / d;
      const ny = dy / d;
      // Separate the overlap evenly.
      const push = (minDist - d) / 2;
      a.x -= nx * push; a.y -= ny * push;
      b.x += nx * push; b.y += ny * push;
      // Equal masses: exchange the normal velocity components, damped.
      const avn = a.vx * nx + a.vy * ny;
      const bvn = b.vx * nx + b.vy * ny;
      const rel = avn - bvn;
      if (rel <= 0) continue;
      const impulse = (rel * (1 + PHYSICS.restitution)) / 2;
      a.vx -= impulse * nx; a.vy -= impulse * ny;
      b.vx += impulse * nx; b.vy += impulse * ny;
      // A glancing hit picks up a little rotation.
      const tangent = (a.vx * -ny + a.vy * nx) - (b.vx * -ny + b.vy * nx);
      b.spin = clamp(b.spin + tangent * 0.06, -1, 1);
      a.touched = true;
      b.touched = true;
      impacts.push({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, strength: rel });
    }
  }
}

export const anyMoving = (stones) =>
  stones.some((s) => s.inPlay && stoneSpeed(s) > PHYSICS.stopSpeed);

export function cloneStones(stones) {
  return stones.map((s) => ({ ...s }));
}

// Simulate a full delivery on a clone and return the resting position set.
// Used for the aim trajectory preview and by the AI skip.
export function simulateShot(stones, team, angle, speed, spin, sweepPlan) {
  const sim = cloneStones(stones);
  for (const s of sim) s.delivered = false;
  const thrown = makeStone(team, SHEET.releaseX, 0);
  thrown.delivered = true;
  thrown.spin = spin;
  thrown.vx = Math.cos(angle) * speed;
  thrown.vy = Math.sin(angle) * speed;
  sim.push(thrown);

  const path = [{ x: thrown.x, y: thrown.y }];
  let t = 0;
  const dt = 1 / 60;
  while (anyMoving(sim) && t < 30) {
    const sweeping = sweepPlan ? sweepPlan(thrown, t) : false;
    stepStones(sim, dt, sweeping);
    t += dt;
    if (path.length === 0 || Math.hypot(thrown.x - path[path.length - 1].x, thrown.y - path[path.length - 1].y) > 0.35) {
      path.push({ x: thrown.x, y: thrown.y });
    }
  }
  return { stones: sim, thrown, path, seconds: t };
}

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
