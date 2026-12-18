// Tiny synthesized sound effects: no audio files, everything is WebAudio.
let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensureContext() {
  if (!ctx) {
    if (typeof window === "undefined") return null;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, dur, type = "sine", gain = 0.08, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noiseBurst(dur, gain = 0.05, delay = 0) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 900;
  const amp = ac.createGain();
  amp.gain.value = gain;
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  step(sneaking) { noiseBurst(0.05, sneaking ? 0.012 : 0.03); },
  gem() { tone(1180, 0.14, "sine", 0.07); tone(1760, 0.22, "sine", 0.06, null, 0.07); },
  pebbleThrow() { tone(620, 0.16, "sine", 0.035, 240); },
  pebbleLand() { noiseBurst(0.07, 0.09); tone(340, 0.08, "triangle", 0.05); },
  suspicious() { tone(880, 0.12, "triangle", 0.06, 1170); },
  spotted() { tone(196, 0.35, "sawtooth", 0.09, 392); tone(196, 0.35, "sawtooth", 0.07, 392, 0.18); },
  caught() { tone(392, 0.4, "sawtooth", 0.09, 98); noiseBurst(0.25, 0.08); },
  unlock() { tone(523, 0.12, "triangle", 0.07); tone(784, 0.2, "triangle", 0.07, null, 0.1); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.28, "triangle", 0.08, null, i * 0.13)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.32, "triangle", 0.08, null, i * 0.16)); },
  click() { tone(740, 0.06, "triangle", 0.045); },
};
