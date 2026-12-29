// Synthesized rink audio: stone rumble on pebbled ice, granite clicks,
// sweeping swish and a small crowd. No audio files, everything is made
// with WebAudio oscillators and filtered noise.

let ctx = null;
let master = null;
let rumbleGain = null;
let sweepGain = null;
let muted = false;

function noiseBuffer(seconds) {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

export function initAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.85;
  master.connect(ctx.destination);

  // Stone rumble: looped low-passed noise, gain follows stone speed.
  const rumbleSrc = ctx.createBufferSource();
  rumbleSrc.buffer = noiseBuffer(2);
  rumbleSrc.loop = true;
  const rumbleFilter = ctx.createBiquadFilter();
  rumbleFilter.type = 'lowpass';
  rumbleFilter.frequency.value = 320;
  rumbleGain = ctx.createGain();
  rumbleGain.gain.value = 0;
  rumbleSrc.connect(rumbleFilter).connect(rumbleGain).connect(master);
  rumbleSrc.start();

  // Sweeping: brighter band-passed noise.
  const sweepSrc = ctx.createBufferSource();
  sweepSrc.buffer = noiseBuffer(2);
  sweepSrc.loop = true;
  const sweepFilter = ctx.createBiquadFilter();
  sweepFilter.type = 'bandpass';
  sweepFilter.frequency.value = 2400;
  sweepFilter.Q.value = 0.7;
  sweepGain = ctx.createGain();
  sweepGain.gain.value = 0;
  sweepSrc.connect(sweepFilter).connect(sweepGain).connect(master);
  sweepSrc.start();
}

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.85;
}
export const isMuted = () => muted;

// Called every frame while a stone slides.
export function slideAudio(speed, sweeping) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const rumble = Math.min(0.22, speed * 0.028);
  rumbleGain.gain.setTargetAtTime(speed > 0.15 ? rumble : 0, t, 0.08);
  sweepGain.gain.setTargetAtTime(sweeping && speed > 0.4 ? 0.10 : 0, t, 0.05);
}

export function stopSlideAudio() {
  if (!ctx) return;
  const t = ctx.currentTime;
  rumbleGain.gain.setTargetAtTime(0, t, 0.1);
  sweepGain.gain.setTargetAtTime(0, t, 0.05);
}

// Granite click, volume and brightness from impact strength.
export function stoneClick(strength) {
  if (!ctx || strength < 0.15) return;
  const t = ctx.currentTime;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(0.08);
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 1800 + Math.min(strength, 6) * 350;
  filter.Q.value = 2.2;
  const gain = ctx.createGain();
  const vol = Math.min(0.5, 0.08 + strength * 0.09);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
  src.connect(filter).connect(gain).connect(master);
  src.start(t);
}

export function releaseWhoosh() {
  if (!ctx) return;
  const t = ctx.currentTime;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(0.35);
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.value = 1.4;
  filter.frequency.setValueAtTime(500, t);
  filter.frequency.exponentialRampToValueAtTime(1600, t + 0.3);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.12, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
  src.connect(filter).connect(gain).connect(master);
  src.start(t);
}

// A short warm chime when an end is scored.
export function scoreChime(big) {
  if (!ctx) return;
  const notes = big ? [523.25, 659.25, 783.99, 1046.5] : [523.25, 783.99];
  notes.forEach((freq, i) => {
    const t = ctx.currentTime + i * 0.13;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.16, t + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
    osc.connect(gain).connect(master);
    osc.start(t);
    osc.stop(t + 0.75);
  });
  if (big) crowdCheer();
}

function crowdCheer() {
  const t = ctx.currentTime;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(1.6);
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 900;
  filter.Q.value = 0.5;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(0.14, t + 0.25);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
  src.connect(filter).connect(gain).connect(master);
  src.start(t);
}
