// Sheet geometry, physics constants and team identities for Hammer & House.
// World units are metres. The tee (centre of the house) sits at x = 0 and
// stones are delivered from the left, travelling towards +x.

export const SHEET = {
  hackX: -24.0,          // where the thrower starts the slide
  releaseX: -22.0,       // where the stone leaves the hand
  hogLineX: -6.4,        // a stone must fully cross this to stay in play
  teeX: 0,
  backLineX: 1.83,       // completely over this and the stone is out
  sideY: 2.375,          // side lines; completely over and the stone is out
  houseOuterR: 1.83,     // 12-foot ring
  houseMidR: 1.22,       // 8-foot ring
  houseInnerR: 0.61,     // 4-foot ring
  buttonR: 0.15,
  stoneR: 0.145,
  viewMinX: -26.5,
  viewMaxX: 4.2,
};

export const PHYSICS = {
  friction: 0.95,        // ice deceleration, m/s^2 (pebbled, keen ice)
  curlK: 0.068,          // lateral curl acceleration scale
  restitution: 0.94,     // stone-on-stone bounciness
  sweepFriction: 0.87,   // sweeping multiplies friction by this
  sweepCurl: 0.42,       // sweeping multiplies curl by this (straightens)
  stopSpeed: 0.02,
};

export const THROW = {
  minSpeed: 4.6,         // softest delivery on the power meter
  maxSpeed: 12.6,        // heaviest takeout weight
  maxAimAngle: 0.105,    // radians either side of the centre line
  // Labelled weight zones on the power meter, in release speed m/s.
  zones: [
    { name: 'Guard', from: 5.35, to: 6.05 },
    { name: 'Draw', from: 6.15, to: 6.75 },
    { name: 'Hit', from: 7.3, to: 9.2 },
    { name: 'Takeout', from: 9.2, to: 12.6 },
  ],
};

export const TEAMS = {
  ember: {
    id: 'ember',
    name: 'Ember',
    handle: '#d7263d',
    handleDark: '#8f1425',
    accent: '#ff5a5f',
  },
  aurora: {
    id: 'aurora',
    name: 'Aurora',
    handle: '#f2b705',
    handleDark: '#a87c02',
    accent: '#ffd23f',
  },
};

export const otherTeam = (team) => (team === 'ember' ? 'aurora' : 'ember');

export const DIFFICULTY = {
  club: { label: 'Club', angleSigma: 0.0062, speedSigma: 0.16, sweepSkill: 0.35 },
  pro: { label: 'Pro', angleSigma: 0.0034, speedSigma: 0.09, sweepSkill: 0.65 },
  skip: { label: 'World Skip', angleSigma: 0.0016, speedSigma: 0.045, sweepSkill: 0.9 },
};
