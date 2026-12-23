// All sounds are made in code. They start only after the first click, because
// browsers block sound before that.
let ctx;
let muted = false;

export const setMuted = (value) => { muted = value; };

function audio() {
  if (muted) return null;
  const AudioContext = window.AudioContext ?? window.webkitAudioContext;
  if (!AudioContext) return null;
  ctx ??= new AudioContext();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, { at = 0, length = 0.1, volume = 0.2, type = 'sine', slide = 1 } = {}) {
  const a = audio();
  if (!a) return;
  const t = a.currentTime + at;
  const osc = a.createOscillator();
  const gain = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  osc.frequency.exponentialRampToValueAtTime(freq * slide, t + length);
  gain.gain.setValueAtTime(volume, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(gain).connect(a.destination);
  osc.start(t);
  osc.stop(t + length);
}

function tick(freq, volume, at = 0) {
  const a = audio();
  if (!a) return;
  const length = 0.035;
  const buffer = a.createBuffer(1, a.sampleRate * length, a.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 5;
  const source = a.createBufferSource();
  source.buffer = buffer;
  const filter = a.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  filter.Q.value = 1.1;
  const gain = a.createGain();
  gain.gain.value = volume;
  source.connect(filter).connect(gain).connect(a.destination);
  source.start(a.currentTime + at);
}

// `size` is the number of studs: bigger bricks sound lower.
export function snap(size = 4) {
  const pitch = 1.25 - Math.min(size, 16) * 0.03 + Math.random() * 0.08;
  tick(3400 * pitch, 0.9, 0.09);
  tick(1500 * pitch, 0.8, 0.108);
  tone(210 * pitch, { at: 0.1, length: 0.07, volume: 0.22, slide: 0.6 });
}
export function lift() { tick(2300, 0.6); tone(300, { length: 0.05, volume: 0.08, slide: 1.5 }); }
export function toss() { tone(420, { length: 0.16, volume: 0.12, slide: 0.45 }); }
export function nope() { tone(170, { length: 0.12, volume: 0.13, type: 'triangle', slide: 0.8 }); }
export function brush() { tone(620, { length: 0.09, volume: 0.09, slide: 1.4 }); }
export function cheer() {
  [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, { at: i * 0.1, length: 0.34, volume: 0.13, type: 'triangle' }));
}
