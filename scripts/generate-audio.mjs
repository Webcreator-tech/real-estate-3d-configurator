// Generates a warm, encouraging, cinematic 48kHz stereo soundtrack + frame-synced SFX
// for the 32-second Grand Flat intro tour video.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { AUDIO_EVENTS, TOUR_DURATION } from "../src/desktop/tourTimeline.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.join(__dirname, "out");
const OUT_WAV = path.join(OUT_DIR, "intro-audio.wav");

const SAMPLE_RATE = 48000;
const TOTAL_SAMPLES = Math.ceil(TOUR_DURATION * SAMPLE_RATE);

const L = new Float32Array(TOTAL_SAMPLES);
const R = new Float32Array(TOTAL_SAMPLES);

// Deterministic pseudo-random for silky soft shaker / air noise
let rngState = 24012026;
function rand() {
  rngState = (rngState * 1664525 + 1013904223) >>> 0;
  return (rngState / 4294967296) * 2 - 1;
}

function midiToFreq(m) {
  return 440 * Math.pow(2, (m - 69) / 12);
}

function addSample(idx, left, right) {
  if (idx >= 0 && idx < TOTAL_SAMPLES) {
    L[idx] += left;
    R[idx] += right;
  }
}

// Warm felt-piano / electric-piano voice with gentle harmonic shimmer & stereo panning
function playPianoNote(startTime, midi, duration, velocity = 0.2, pan = 0) {
  const freq = midiToFreq(midi);
  const startIdx = Math.floor(startTime * SAMPLE_RATE);
  const len = Math.floor((duration + 1.6) * SAMPLE_RATE);
  const gainL = velocity * Math.cos((pan + 1) * Math.PI * 0.25);
  const gainR = velocity * Math.sin((pan + 1) * Math.PI * 0.25);
  const twoPiF = (2 * Math.PI * freq) / SAMPLE_RATE;

  for (let i = 0; i < len; i += 1) {
    const t = i / SAMPLE_RATE;
    const attack = t < 0.012 ? t / 0.012 : 1;
    const release = t > duration ? Math.exp(-(t - duration) * 2.2) : 1;
    const decay = Math.exp(-t * (0.65 + (midi - 48) * 0.018));
    const env = attack * decay * release;
    if (env < 0.0005 && t > 0.05) break;

    const p = twoPiF * i;
    const fundamental = Math.sin(p);
    const h2 = 0.32 * Math.sin(2 * p) * Math.exp(-t * 1.4);
    const h3 = 0.12 * Math.sin(3 * p) * Math.exp(-t * 2.8);
    const tine = 0.06 * Math.sin(4 * p + 0.3) * Math.exp(-t * 6.5);
    // Soft hammer click transient
    const hammer = t < 0.008 ? rand() * 0.03 * (1 - t / 0.008) : 0;

    const sample = (fundamental + h2 + h3 + tine + hammer) * env;
    addSample(startIdx + i, sample * gainL, sample * gainR);
  }
}

// Lush breathing string / synth pad with subtle stereo detune & gentle filter envelope
function playPadChord(startTime, midis, duration, velocity = 0.05) {
  const startIdx = Math.floor(startTime * SAMPLE_RATE);
  const len = Math.floor((duration + 1.8) * SAMPLE_RATE);
  const fadeIn = 0.9;
  const fadeOut = 1.4;

  for (let i = 0; i < len; i += 1) {
    const t = i / SAMPLE_RATE;
    let env = 1;
    if (t < fadeIn) env = (t / fadeIn) * (t / fadeIn);
    else if (t > duration) env = Math.max(0, Math.exp(-(t - duration) * 1.7));
    if (t > duration + fadeOut) break;

    let sl = 0;
    let sr = 0;
    for (let n = 0; n < midis.length; n += 1) {
      const f = midiToFreq(midis[n]);
      const lfo = 1 + 0.0018 * Math.sin(2 * Math.PI * (0.28 + n * 0.07) * t + n);
      const phaseL = (2 * Math.PI * f * 0.9985 * lfo * i) / SAMPLE_RATE;
      const phaseR = (2 * Math.PI * f * 1.0015 * lfo * i) / SAMPLE_RATE;
      // Soft triangle-sine hybrid for warm lush character
      const wL = Math.sin(phaseL) + 0.22 * Math.sin(2 * phaseL) + 0.05 * Math.sin(3 * phaseL);
      const wR = Math.sin(phaseR) + 0.22 * Math.sin(2 * phaseR) + 0.05 * Math.sin(3 * phaseR);
      sl += wL;
      sr += wR;
    }
    const norm = (velocity / Math.max(1, midis.length)) * env;
    addSample(startIdx + i, sl * norm, sr * norm);
  }
}

// Delicate crystal chime / marimba bell for UI placements & switches
function playChime(startTime, midi, velocity = 0.09, pan = 0) {
  const f = midiToFreq(midi);
  const startIdx = Math.floor(startTime * SAMPLE_RATE);
  const len = Math.floor(0.9 * SAMPLE_RATE);
  const gainL = velocity * Math.cos((pan + 1) * Math.PI * 0.25);
  const gainR = velocity * Math.sin((pan + 1) * Math.PI * 0.25);
  for (let i = 0; i < len; i += 1) {
    const t = i / SAMPLE_RATE;
    const attack = t < 0.004 ? t / 0.004 : 1;
    const env = attack * Math.exp(-t * 5.2);
    const p = (2 * Math.PI * f * i) / SAMPLE_RATE;
    const s = (Math.sin(p) + 0.35 * Math.sin(2.0 * p) * Math.exp(-t * 9) + 0.1 * Math.sin(3.0 * p) * Math.exp(-t * 14)) * env;
    addSample(startIdx + i, s * gainL, s * gainR);
  }
}

// Soft tactile UI pop-click
function playUiClick(startTime, pitch = 920, velocity = 0.065) {
  const startIdx = Math.floor(startTime * SAMPLE_RATE);
  const len = Math.floor(0.08 * SAMPLE_RATE);
  for (let i = 0; i < len; i += 1) {
    const t = i / SAMPLE_RATE;
    const freq = pitch * Math.exp(-t * 18) + 280;
    const env = (t < 0.002 ? t / 0.002 : 1) * Math.exp(-t * 55);
    const s = Math.sin(2 * Math.PI * freq * t) * env * velocity;
    addSample(startIdx + i, s, s);
  }
}

// Cinematic airy whoosh for sweeping camera transitions
function playWhoosh(startTime, duration = 1.0, velocity = 0.075, up = true) {
  const startIdx = Math.floor(startTime * SAMPLE_RATE);
  const len = Math.floor(duration * SAMPLE_RATE);
  let lpL = 0;
  let lpR = 0;
  for (let i = 0; i < len; i += 1) {
    const u = i / len;
    const env = Math.sin(u * Math.PI);
    const smoothEnv = env * env;
    const cutoff = up ? 0.015 + u * 0.12 : 0.13 - u * 0.11;
    const nL = rand();
    const nR = rand();
    lpL += cutoff * (nL - lpL);
    lpR += cutoff * (nR - lpR);
    const pan = (u - 0.5) * 0.8;
    const gL = velocity * smoothEnv * (0.7 - pan * 0.3);
    const gR = velocity * smoothEnv * (0.7 + pan * 0.3);
    addSample(startIdx + i, lpL * gL, lpR * gR);
  }
}

// Warm organic pulse kick
function playSoftKick(startTime, velocity = 0.16) {
  const startIdx = Math.floor(startTime * SAMPLE_RATE);
  const len = Math.floor(0.28 * SAMPLE_RATE);
  let phase = 0;
  for (let i = 0; i < len; i += 1) {
    const t = i / SAMPLE_RATE;
    const freq = 48 + 78 * Math.exp(-t * 28);
    phase += (2 * Math.PI * freq) / SAMPLE_RATE;
    const env = (t < 0.004 ? t / 0.004 : 1) * Math.exp(-t * 14);
    const s = Math.sin(phase) * env * velocity;
    addSample(startIdx + i, s, s);
  }
}

// Airy soft shaker tick
function playShaker(startTime, velocity = 0.025, pan = 0.2) {
  const startIdx = Math.floor(startTime * SAMPLE_RATE);
  const len = Math.floor(0.055 * SAMPLE_RATE);
  let prev = 0;
  const gL = velocity * Math.cos((pan + 1) * Math.PI * 0.25);
  const gR = velocity * Math.sin((pan + 1) * Math.PI * 0.25);
  for (let i = 0; i < len; i += 1) {
    const t = i / SAMPLE_RATE;
    const env = (t < 0.005 ? t / 0.005 : 1) * Math.exp(-t * 68);
    const n = rand();
    const hp = n - prev * 0.85;
    prev = n;
    addSample(startIdx + i, hp * env * gL, hp * env * gR);
  }
}

// --- 1. UPLIFTING CHORD PROGRESSION (F major, 92 BPM feels warm & architectural) ---
// Each bar = 2.5s (easy exact alignment across 32s!)
const progression = [
  { at: 0.0,  dur: 3.8, pad: [41, 53, 57, 60, 64], bass: 41, arp: [65, 69, 72, 76, 72, 69], energy: 0.55 }, // Fmaj7
  { at: 3.8,  dur: 3.7, pad: [40, 52, 55, 60, 62], bass: 40, arp: [64, 67, 72, 74, 72, 67], energy: 0.72 }, // Cadd9/E
  { at: 7.5,  dur: 2.5, pad: [38, 50, 53, 57, 60], bass: 38, arp: [62, 65, 69, 72, 74, 69], energy: 0.82 }, // Dm7
  { at: 10.0, dur: 2.5, pad: [46, 50, 53, 58, 62], bass: 46, arp: [65, 70, 74, 77, 74, 70], energy: 0.90 }, // Bbmaj7
  { at: 12.5, dur: 2.5, pad: [41, 53, 57, 60, 64], bass: 41, arp: [69, 72, 76, 79, 76, 72], energy: 1.00 }, // Fmaj9 (dive inside!)
  { at: 15.0, dur: 2.5, pad: [45, 52, 55, 60, 64], bass: 45, arp: [64, 67, 72, 76, 72, 67], energy: 1.00 }, // Am7
  { at: 17.5, dur: 2.5, pad: [43, 50, 55, 58, 62], bass: 43, arp: [62, 67, 70, 74, 77, 74], energy: 1.02 }, // Gm9
  { at: 20.0, dur: 2.5, pad: [46, 53, 58, 62, 65], bass: 46, arp: [65, 70, 74, 77, 81, 77], energy: 1.05 }, // Bbmaj9
  { at: 22.5, dur: 2.5, pad: [48, 55, 58, 62, 65], bass: 48, arp: [67, 70, 74, 77, 79, 74], energy: 1.08 }, // C11
  { at: 25.0, dur: 2.5, pad: [38, 50, 57, 60, 64], bass: 38, arp: [69, 72, 76, 79, 81, 76], energy: 1.00 }, // Dm11 (Golden Dusk!)
  { at: 27.5, dur: 2.6, pad: [46, 53, 57, 60, 62], bass: 46, arp: [69, 72, 74, 77, 74, 72], energy: 0.85 }, // Bbmaj9/D
  { at: 30.0, dur: 1.9, pad: [41, 53, 57, 60, 64, 69], bass: 41, arp: [65, 69, 72, 76, 79], energy: 0.72 }, // Final warm Fmaj9 resolve!
];

for (const bar of progression) {
  playPadChord(bar.at, bar.pad, bar.dur, 0.088 * bar.energy);
  // Warm low bass anchor
  playPianoNote(bar.at, bar.bass, bar.dur + 0.3, 0.14 * bar.energy, -0.08);
  // Rolled chord voicing on beat 1
  bar.pad.slice(1).forEach((note, idx) => {
    playPianoNote(bar.at + idx * 0.048, note, bar.dur * 0.9, 0.095 * bar.energy, (idx - 1.5) * 0.25);
  });
  // Expressive flowing arpeggio melody
  const step = bar.dur / bar.arp.length;
  bar.arp.forEach((note, idx) => {
    const vel = (bar.energy >= 0.8 ? 0.095 : 0.068) * bar.energy * (idx === 0 ? 1.15 : 0.92);
    const pan = Math.sin(idx * 1.1) * 0.45;
    playPianoNote(bar.at + idx * step + 0.18, note, 1.35, vel, pan);
  });
}

// --- 2. INSPIRING TOP MELODY PHRASE (so it feels emotional & memorable!) ---
const melody = [
  [1.0, 77, 1.2, 0.11], [2.2, 76, 0.9, 0.10], [3.0, 72, 1.1, 0.09],
  [4.5, 74, 1.0, 0.10], [5.5, 76, 1.0, 0.11], [6.5, 79, 1.1, 0.11],
  [12.6, 81, 1.3, 0.13], [13.9, 79, 0.8, 0.11], [14.7, 77, 1.0, 0.12],
  [16.2, 76, 1.1, 0.11], [17.6, 74, 1.0, 0.11], [18.8, 77, 1.0, 0.12],
  [20.2, 81, 1.1, 0.13], [21.3, 79, 0.8, 0.11], [22.1, 77, 1.0, 0.11],
  [24.3, 81, 1.2, 0.12], [25.6, 84, 1.5, 0.13], [27.6, 81, 1.2, 0.11],
  [28.9, 79, 1.0, 0.10], [30.1, 77, 1.8, 0.12],
];
for (const [t, midi, dur, vel] of melody) {
  playPianoNote(t, midi, dur, vel, 0.12);
  playChime(t, midi, vel * 0.28, -0.18);
}

// --- 3. SOFT ORGANIC RHYTHMIC PULSE (Acts 3–7 only, keeps momentum uplifting) ---
const beat = 0.625; // 96 BPM gentle forward flow
for (let t = 7.5; t < 27.4; t += beat) {
  const idx = Math.round((t - 7.5) / beat);
  if (idx % 2 === 0) playSoftKick(t, 0.105);
  playShaker(t + beat * 0.5, 0.022, idx % 2 === 0 ? -0.35 : 0.35);
}

// --- 4. FRAME-ACCURATE TRANSITION & UI SOUND EFFECTS ---
AUDIO_EVENTS.whooshes.forEach((t, i) => playWhoosh(t - 0.35, 1.05, 0.082, i % 2 === 0));
AUDIO_EVENTS.uiClicks.forEach((t, i) => playUiClick(t, 860 + i * 60, 0.068));

// Ascending pentatonic sparkle as each piece of furniture pops into Top View!
const chimeScale = [72, 74, 77, 79, 81, 84, 86, 88, 84, 81, 84, 86, 89];
AUDIO_EVENTS.furnitureChimes.forEach((t, idx) => {
  playChime(t, chimeScale[idx % chimeScale.length], 0.062, ((idx % 5) - 2) * 0.28);
});

// Subtle wall color clicks + harmonic bloom
AUDIO_EVENTS.wallClicks.forEach((t, idx) => {
  playUiClick(t, 780 + idx * 80, 0.055);
  playChime(t + 0.02, [74, 77, 79, 81][idx % 4], 0.055, 0.15);
});

// Flooring switch clicks
AUDIO_EVENTS.floorClicks.forEach((t, idx) => {
  playUiClick(t, 640 + idx * 70, 0.058);
  playChime(t + 0.02, [72, 76, 79, 84][idx % 4], 0.055, -0.15);
});

// Lighting mood chimes
AUDIO_EVENTS.lightClicks.forEach((t, idx) => {
  playChime(t, [77, 81, 84][idx % 3], 0.072, 0.0);
});

// Lush resolving final shimmer
playChime(AUDIO_EVENTS.finaleResolve, 77, 0.085, -0.25);
playChime(AUDIO_EVENTS.finaleResolve + 0.08, 81, 0.078, 0.25);
playChime(AUDIO_EVENTS.finaleResolve + 0.16, 84, 0.072, 0.0);

// --- 5. MASTER FADE & SOFT LIMIT ---
let peak = 0;
for (let i = 0; i < TOTAL_SAMPLES; i += 1) {
  const t = i / SAMPLE_RATE;
  // Gentle fade-in (0.25s) and smooth tail fade-out (31.0s -> 32.0s)
  const fIn = t < 0.25 ? t / 0.25 : 1;
  const fOut = t > 31.0 ? Math.max(0, 1 - (t - 31.0) / 0.98) : 1;
  L[i] *= fIn * fOut;
  R[i] *= fIn * fOut;
  const p = Math.max(Math.abs(L[i]), Math.abs(R[i]));
  if (p > peak) peak = p;
}

const targetPeak = 0.88;
const norm = peak > 0 ? targetPeak / peak : 1;

// Encode 16-bit PCM WAV
const byteLength = TOTAL_SAMPLES * 4;
const buf = Buffer.alloc(44 + byteLength);
buf.write("RIFF", 0);
buf.writeUInt32LE(36 + byteLength, 4);
buf.write("WAVE", 8);
buf.write("fmt ", 12);
buf.writeUInt32LE(16, 16);
buf.writeUInt16LE(1, 20); // PCM
buf.writeUInt16LE(2, 22); // stereo
buf.writeUInt32LE(SAMPLE_RATE, 24);
buf.writeUInt32LE(SAMPLE_RATE * 4, 28);
buf.writeUInt16LE(4, 32);
buf.writeUInt16LE(16, 34);
buf.write("data", 36);
buf.writeUInt32LE(byteLength, 40);

for (let i = 0; i < TOTAL_SAMPLES; i += 1) {
  const sL = Math.max(-1, Math.min(1, Math.tanh(L[i] * norm * 1.15)));
  const sR = Math.max(-1, Math.min(1, Math.tanh(R[i] * norm * 1.15)));
  buf.writeInt16LE(Math.round(sL * 32767), 44 + i * 4);
  buf.writeInt16LE(Math.round(sR * 32767), 44 + i * 4 + 2);
}

fs.mkdirSync(OUT_DIR, { recursive: true });
fs.writeFileSync(OUT_WAV, buf);
console.log(`Generated ${OUT_WAV} (${(buf.length / 1024 / 1024).toFixed(2)} MB, ${TOUR_DURATION}s @ ${SAMPLE_RATE}Hz stereo, raw peak=${peak.toFixed(3)})`);
