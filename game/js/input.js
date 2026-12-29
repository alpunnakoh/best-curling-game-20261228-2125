// Keyboard and mouse input: aim the broom with the mouse (or arrow keys),
// call the turn with Q/E, hold to set weight, release to deliver, hold
// again to sweep while the stone runs.

import { THROW } from './config.js';
import { clamp } from './physics.js';
import { VIEW_W, VIEW_H } from './render-ice.js';

export function attachInput(canvas, state, actions) {
  const toCanvas = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * VIEW_W,
      y: ((event.clientY - rect.top) / rect.height) * VIEW_H,
    };
  };

  canvas.addEventListener('mousemove', (event) => {
    const p = toCanvas(event);
    state.mouse = p;
    if (state.phase === 'aim') {
      // Mouse height on screen maps to the broom target across the sheet.
      const t = clamp((p.y - 130) / (VIEW_H - 260), 0, 1);
      const targetY = (t - 0.5) * 4.4;
      state.aim.angle = clamp(
        Math.atan2(targetY, 22),
        -THROW.maxAimAngle, THROW.maxAimAngle,
      );
    }
  });

  canvas.addEventListener('mousedown', (event) => {
    actions.userGesture();
    if (state.phase === 'aim' && state.turn === 'ember') actions.beginCharge();
    else if (state.phase === 'slide') state.sweepHeld = true;
    void event;
  });
  window.addEventListener('mouseup', () => {
    if (state.phase === 'charge') actions.releaseThrow();
    state.sweepHeld = false;
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    actions.userGesture();
    if (key === 'q') state.aim.spin = 1;
    else if (key === 'e') state.aim.spin = -1;
    else if (key === 'w') state.aim.spin = 0;
    else if (key === 'arrowleft') state.aim.angle = clamp(state.aim.angle - 0.0016, -THROW.maxAimAngle, THROW.maxAimAngle);
    else if (key === 'arrowright') state.aim.angle = clamp(state.aim.angle + 0.0016, -THROW.maxAimAngle, THROW.maxAimAngle);
    else if (key === ' ') {
      event.preventDefault();
      if (state.phase === 'aim' && state.turn === 'ember') actions.beginCharge();
      else if (state.phase === 'slide') state.sweepHeld = true;
    } else if (key === 'f') state.fastForward = true;
    else if (key === 'm') actions.toggleMute();
    else if (key === 'r') actions.restartMatch();
    else if (key === 'enter' && state.phase === 'matchOver') actions.restartMatch();
  });
  window.addEventListener('keyup', (event) => {
    const key = event.key.toLowerCase();
    if (key === ' ') {
      if (state.phase === 'charge') actions.releaseThrow();
      state.sweepHeld = false;
    } else if (key === 'f') state.fastForward = false;
  });
}
