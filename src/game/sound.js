// Small sound effects made with the Web Audio API — no audio files needed.
// Every function is safe to call when audio isn't available (e.g. in tests).

let ctx;
const audio = () => {
  if (typeof window === "undefined") return null;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  if (!ctx) ctx = new AC();
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
};

const tone = (freq, start, duration, { type = "sine", gain = 0.12 } = {}) => {
  const a = audio();
  if (!a) return;
  const osc = a.createOscillator();
  const g = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, a.currentTime + start);
  g.gain.setValueAtTime(0.0001, a.currentTime + start);
  g.gain.exponentialRampToValueAtTime(gain, a.currentTime + start + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + start + duration);
  osc.connect(g).connect(a.destination);
  osc.start(a.currentTime + start);
  osc.stop(a.currentTime + start + duration + 0.02);
};

// Dice rattling: a run of short, slightly random clicks
const rattle = () => {
  const a = audio();
  if (!a) return;
  for (let i = 0; i < 9; i++) {
    const len = 0.03;
    const buffer = a.createBuffer(1, Math.floor(a.sampleRate * len), a.sampleRate);
    const data = buffer.getChannelData(0);
    for (let j = 0; j < data.length; j++) data[j] = (Math.random() * 2 - 1) * (1 - j / data.length);
    const src = a.createBufferSource();
    const filter = a.createBiquadFilter();
    const g = a.createGain();
    filter.type = "bandpass";
    filter.frequency.value = 1800 + Math.random() * 1600;
    g.gain.value = 0.18;
    src.buffer = buffer;
    src.connect(filter).connect(g).connect(a.destination);
    src.start(a.currentTime + i * 0.09 + Math.random() * 0.03);
  }
};

const win = () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.28, { type: "triangle", gain: 0.11 }));
const lose = () => [330, 247].forEach((f, i) => tone(f, i * 0.16, 0.3, { type: "sine", gain: 0.09 }));
const unlock = () => [880, 1320].forEach((f, i) => tone(f, i * 0.08, 0.22, { type: "sine", gain: 0.08 }));
const fanfare = () =>
  [523, 659, 784, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.12, 0.3, { type: "triangle", gain: 0.11 }));

// Ludo: a soft tick per square, and a "bonk" when a token is captured
const step = () => tone(660, 0, 0.07, { type: "sine", gain: 0.05 });
const capture = () =>
  [523, 392, 262].forEach((f, i) => tone(f, i * 0.07, 0.18, { type: "square", gain: 0.05 }));

// Dice hitting the table: a low thump plus a short knock
const land = () => {
  tone(140, 0, 0.12, { type: "sine", gain: 0.16 });
  tone(95, 0.12, 0.1, { type: "sine", gain: 0.08 });
};

export const sounds = { rattle, win, lose, unlock, fanfare, step, capture, land };

export const vibrate = pattern => {
  if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(pattern);
};
