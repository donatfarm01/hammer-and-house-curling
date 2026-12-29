// All sound is synthesised: granite clacks, the hiss of a sliding stone,
// brush swishes and a small score chime. No audio files, no network.
let ctx = null, slideGain = null, muted = false;
export function toggleMute() { muted = !muted; return muted; }
function ensure() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
  // Looping filtered noise for the stone's slide, gain follows its speed.
  const len = ctx.sampleRate, buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
  const filter = ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = 900; filter.Q.value = 0.7;
  slideGain = ctx.createGain(); slideGain.gain.value = 0;
  src.connect(filter).connect(slideGain).connect(ctx.destination); src.start();
  return ctx;
}
export function slideSound(speed, sweeping) {
  if (!ctx || muted) { if (slideGain) slideGain.gain.value = 0; return; }
  const target = Math.min(0.14, speed / 2600) * (sweeping ? 1.5 : 1);
  slideGain.gain.setTargetAtTime(target, ctx.currentTime, 0.08);
}
function tone(freq, dur, gain, type = 'sine', when = 0) {
  if (!ensure() || muted) return;
  const t = ctx.currentTime + when, osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ctx.destination); osc.start(t); osc.stop(t + dur + 0.02);
}
export function clack(power) {
  const v = Math.min(0.5, 0.08 + power / 500);
  tone(1900 + Math.random() * 500, 0.09, v, 'triangle');
  tone(620, 0.14, v * 0.7, 'sine');
}
export function releaseSound() { ensure(); tone(340, 0.12, 0.06, 'sine'); }
export function sweepSound() { tone(1500 + Math.random() * 600, 0.07, 0.025, 'sawtooth'); }
export function scoreChime(points) {
  for (let i = 0; i < Math.max(1, points); i++) tone(523 * Math.pow(1.335, i), 0.35, 0.09, 'sine', i * 0.13);
}
export function thud() { tone(120, 0.2, 0.12, 'sine'); }
