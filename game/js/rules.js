// Curling rules: who is shot rock, how an end scores, hammer rotation and
// the free guard zone.

import { SHEET } from './config.js';
import { distToTee, inHouse } from './physics.js';

// Stones counting in the house, closest first.
export function countingStones(stones) {
  return stones
    .filter((s) => s.inPlay && inHouse(s))
    .map((s) => ({ stone: s, dist: distToTee(s) }))
    .sort((a, b) => a.dist - b.dist);
}

// The team holding shot rock (closest stone), or null on an empty house.
export function shotRockTeam(stones) {
  const counting = countingStones(stones);
  return counting.length ? counting[0].stone.team : null;
}

// Score an end: the shot-rock team gets one per stone closer than the
// opponent's best. Returns { team, points } with team null for a blank end.
export function scoreEnd(stones) {
  const counting = countingStones(stones);
  if (!counting.length) return { team: null, points: 0, counting };
  const team = counting[0].stone.team;
  let points = 0;
  for (const entry of counting) {
    if (entry.stone.team !== team) break;
    points++;
  }
  return { team, points, counting };
}

// A guard: in play, between hog line and tee line, not touching the house.
export function isGuard(s) {
  return s.inPlay && s.x > SHEET.hogLineX && s.x < SHEET.teeX && !inHouse(s)
    && Math.abs(s.y) <= SHEET.sideY;
}

// Free guard zone: until five stones have been played in the end, an
// opponent guard may not be removed from play.
export function freeGuardViolation(before, after, throwingTeam, stonesPlayedBefore) {
  if (stonesPlayedBefore >= 5) return null;
  for (const prev of before) {
    if (prev.team === throwingTeam || !isGuard(prev)) continue;
    const now = after.find((s) => s.id === prev.id);
    if (!now || !now.inPlay) return prev;
  }
  return null;
}

// Hammer for the next end: the team that did not score takes it; a blank
// end keeps the hammer where it is.
export function nextHammer(currentHammer, scoringTeam) {
  if (!scoringTeam) return currentHammer;
  return scoringTeam === 'ember' ? 'aurora' : 'ember';
}

// A rough positional value of the house for the AI skip, from `team`'s
// point of view: points on the board now, shot rock, buried stones and
// guards all count; opponent stones in the house count against.
export function positionValue(stones, team) {
  const { team: scoringTeam, points } = scoreEnd(stones);
  let value = 0;
  if (scoringTeam === team) value += points * 1.0;
  if (scoringTeam && scoringTeam !== team) value -= points * 1.0;

  for (const s of stones) {
    if (!s.inPlay) continue;
    const mine = s.team === team;
    const sign = mine ? 1 : -1;
    if (inHouse(s)) {
      // Closer to the button is worth more; a stone behind the tee is
      // harder to remove and worth a little extra.
      value += sign * (0.55 - distToTee(s) * 0.18);
      if (s.x > 0.25) value += sign * 0.12;
    } else if (isGuard(s)) {
      // A centre guard in front of the house is a real asset.
      const centrality = Math.max(0, 1 - Math.abs(s.y) / 1.6);
      value += sign * 0.16 * centrality;
    }
  }
  return value;
}
