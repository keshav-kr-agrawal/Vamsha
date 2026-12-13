// Score and sound effects, synthesised in the page (no audio files besides the narration).
// Music: a tanpura drone (Pa, Sa, Sa, low Sa, with jawari bloom), a warm sub pad, a plucked veena-like motif in
// Mohanam (S R2 G3 P D2), a breathy bansuri on the warm moments, mridangam/ghatam strokes only at structural
// points (the hook pulse, the reveal, the verifier, a tihai into the end card) and a temple bell at the reveal and
// the close. SFX: short, soft, rounded, seeded so repeats differ, thinned to at most 3 a second.
// Both stems are synthesised once into buffers (the duck under the narration baked in from the word timings, ahead of
// each phrase), then played locked to the voice clock through one shared generated-IR room and one master.
// The voice is routed through the same master (gentle compressor, limiter, soft ceiling) when served over http.
import { TL } from "./core.js";

export const SR = 32000;
const TAU = Math.PI * 2;
const SA = 138.59; // C#3, a comfortable male Sa below the narrator
const SCALE = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3]; // Mohanam
const deg = (d, base = SA * 2) => base * SCALE[((d % 5) + 5) % 5] * Math.pow(2, Math.floor(d / 5));
const BPM = 72, B = 60 / BPM;
const VOICE_GAIN = 1.3; // narration lift (about +2.3 dB) into the master, to about -16 LUFS
const MUSIC_LEVEL = 0.134 * 0.77; // stem trims, set by measurement (see harness)
const SFX_LEVEL = 0.05 * 0.77;

// ---------- small DSP helpers (plain arrays)
function rng(seed) { let a = (seed * 2654435761) >>> 0 || 1; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const seedOf = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const N = (sec) => Math.max(1, Math.round(sec * SR));
function norm(y, peak = 1) { let m = 0; for (let i = 0; i < y.length; i++) m = Math.max(m, Math.abs(y[i])); if (m > 0) { const k = peak / m; for (let i = 0; i < y.length; i++) y[i] *= k; } return y; }
function onepole(y, fc) { const k = 1 - Math.exp(-TAU * fc / SR); let a = 0; for (let i = 0; i < y.length; i++) { a += k * (y[i] - a); y[i] = a; } return y; }
function hipole(y, fc) { const k = 1 - Math.exp(-TAU * fc / SR); let a = 0; for (let i = 0; i < y.length; i++) { a += k * (y[i] - a); y[i] = y[i] - a; } return y; }
function noiseArr(n, r) { const y = new Float32Array(n); for (let i = 0; i < n; i++) y[i] = r() * 2 - 1; return y; }
function fadeEdges(y, a = 0.002, d = 0.01) { const na = N(a), nd = N(d); for (let i = 0; i < na && i < y.length; i++) y[i] *= i / na; for (let i = 0; i < nd && i < y.length; i++) y[y.length - 1 - i] *= i / nd; return y; }
// state-variable band-pass with a moving centre (fc(u) in Hz, u 0..1)
function svfBand(x, fcAt, q) { const y = new Float32Array(x.length); let lo = 0, bp = 0; const n = x.length; for (let i = 0; i < n; i++) { const f = 2 * Math.sin(Math.PI * Math.min(fcAt(i / n), SR / 6) / SR); const hi = x[i] - lo - bp / q; bp += f * hi; lo += f * bp; y[i] = bp; } return y; }
// harmonic tone: amps[h] * env_h(t) * sin(h*phi), phi from a per-sample frequency; Chebyshev recurrence for speed
function harmonicTone(n, fAt, H, ampAt) {
  const y = new Float32Array(n); let ph = 0; const BL = 32; const a0 = new Float64Array(H + 1), a1 = new Float64Array(H + 1);
  for (let b = 0; b < n; b += BL) {
    const t0 = b / SR, t1 = Math.min(n, b + BL) / SR; for (let h = 1; h <= H; h++) { a0[h] = ampAt(h, t0); a1[h] = ampAt(h, t1); }
    const m = Math.min(BL, n - b);
    for (let i = 0; i < m; i++) {
      const u = i / BL, f = fAt((b + i) / SR); ph += TAU * f / SR; if (ph > TAU) ph -= TAU;
      const s1 = Math.sin(ph), c2 = 2 * Math.cos(ph); let sPrev = 0, sCur = s1, acc = 0;
      for (let h = 1; h <= H; h++) { acc += (a0[h] + (a1[h] - a0[h]) * u) * sCur; const sN = c2 * sCur - sPrev; sPrev = sCur; sCur = sN; }
      y[b + i] = acc;
    }
  }
  return y;
}

// ---------- instruments (sample arrays)
function tanpuraPluck(f, r) {
  const n = N(6.5), H = Math.min(28, Math.floor(4200 / f)), det = 1 + (r() - 0.5) * 0.0015;
  const bf = Array.from({ length: H + 1 }, () => 0.25 + r() * 0.6), bp = Array.from({ length: H + 1 }, () => r() * TAU), slow = 1.2 + r() * 0.5;
  const y = harmonicTone(n, () => f * det, H, (h, t) => {
    const cen = 2 + 12 * (1 - Math.exp(-t / slow)), bump = Math.exp(-((h - cen) * (h - cen)) / 9);
    return (1 / Math.pow(h, 0.9)) * Math.exp(-t * (0.42 + 0.075 * h)) * (0.3 + 0.9 * bump) * (1 + 0.15 * Math.sin(TAU * bf[h] * t + bp[h]));
  });
  return norm(fadeEdges(y, 0.012, 0.5), 1);
}
function veenaNote(f, slide, dur, r) {
  const n = N(dur), H = Math.min(16, Math.floor(3800 / f)), p = 0.11 + r() * 0.05;
  const amp = Array.from({ length: H + 1 }, (_, h) => (h ? Math.abs(Math.sin(Math.PI * h * p)) / Math.pow(h, 0.95) : 0));
  const y = harmonicTone(n, (t) => f * (1 + (slide - 1) * Math.exp(-t / 0.045)) * (1 + 0.0012 * Math.sin(TAU * 4.5 * t) * Math.min(1, t / 0.6)), H, (h, t) =>
    amp[h] * Math.exp(-t * (h === 1 ? 0.9 : 1.2 + 0.55 * h)) * (1 + 0.6 * Math.exp(-((h - 3 - 6 * Math.min(1, t / 0.8)) ** 2) / 4) * Math.exp(-t * 1.5)));
  const nz = onepole(noiseArr(N(0.012), r), 2500); for (let i = 0; i < nz.length; i++) y[i] += nz[i] * 0.15 * (1 - i / nz.length);
  return norm(fadeEdges(y, 0.003, 0.25), 1);
}
function bellArr(f, r, len = 4.2) {
  const P = [[0.5, 0.3, 4.2], [1, 1, 3.4], [1.19, 0.45, 2.4], [1.5, 0.35, 1.9], [2, 0.4, 1.6], [2.52, 0.25, 1.0], [2.66, 0.2, 0.9], [3.01, 0.16, 0.7], [4.1, 0.08, 0.45]];
  const n = N(len), y = new Float32Array(n);
  for (const [k, a, tau] of P) { const fk = f * k; if (fk > 5200) continue; for (const sgn of [-1, 1]) { const ff = fk + sgn * 0.45 * Math.sqrt(k), w = TAU * ff / SR, ph0 = r() * TAU, d = Math.exp(-1 / (tau * SR)); let e = a * 0.5; for (let i = 0; i < n; i++) { y[i] += Math.sin(w * i + ph0) * e; e *= d; } } }
  const nz = onepole(noiseArr(N(0.004), r), 3000); for (let i = 0; i < nz.length; i++) y[i] += nz[i] * 0.3;
  return norm(fadeEdges(y, 0.0015, 0.6), 1);
}
// hand drums
function sweepSine(n, fAt, ampAt) { const y = new Float32Array(n); let ph = 0; for (let i = 0; i < n; i++) { const t = i / SR; ph += TAU * fAt(t) / SR; y[i] = Math.sin(ph) * ampAt(t); } return y; }
const DRUM = {
  thom: (r) => { const f0 = 68 * (1 + (r() - 0.5) * 0.04), y = sweepSine(N(0.7), (t) => f0 + 40 * Math.exp(-t / 0.03), (t) => Math.exp(-t / 0.17)); const nz = onepole(noiseArr(N(0.03), r), 600); for (let i = 0; i < nz.length; i++) y[i] += nz[i] * 0.5 * Math.exp(-i / SR / 0.008); return norm(fadeEdges(y, 0.002, 0.1)); },
  nam: (r) => { const f0 = SA * 2 * (1 + (r() - 0.5) * 0.004), A = [1, 0.6, 0.42, 0.28, 0.16], T = [0.55, 0.36, 0.25, 0.17, 0.11]; const y = harmonicTone(N(1.2), (t) => f0 * (1 + 0.015 * Math.exp(-t / 0.02)), 5, (h, t) => A[h - 1] * Math.exp(-t / T[h - 1])); const nz = onepole(noiseArr(N(0.004), r), 3000); for (let i = 0; i < nz.length; i++) y[i] += nz[i] * 0.35; return norm(fadeEdges(y, 0.001, 0.2)); },
  ki: (r) => { const n = N(0.09), x = noiseArr(n, r), y = onepole(hipole(x, 600), 2400); for (let i = 0; i < n; i++) { const t = i / SR; y[i] = y[i] * Math.exp(-t / 0.012) + Math.sin(TAU * 410 * t) * Math.exp(-t / 0.02) * 0.4; } return norm(fadeEdges(y, 0.0005, 0.02)); },
  tha: (r) => { const n = N(0.25), y = new Float32Array(n), m1 = 320 * (1 + (r() - 0.5) * 0.05), m2 = 540 * (1 + (r() - 0.5) * 0.05); for (let i = 0; i < n; i++) { const t = i / SR; y[i] = Math.sin(TAU * m1 * t) * Math.exp(-t / 0.045) + 0.5 * Math.sin(TAU * m2 * t) * Math.exp(-t / 0.028); } const nz = onepole(noiseArr(N(0.006), r), 2000); for (let i = 0; i < nz.length; i++) y[i] += nz[i] * 0.5; return norm(fadeEdges(y, 0.0005, 0.03)); },
  gum: (r) => { const y = sweepSine(N(0.4), (t) => 82 + 40 * Math.min(1, t / 0.12), (t) => Math.min(1, t / 0.004) * Math.exp(-t / 0.11)); return norm(fadeEdges(y, 0.001, 0.05)); },
};

// ---------- SFX recipes: (rng, cue) -> Float32Array at unit-ish peak; level in dB below the stamp
const SNAP = (f) => { const lo = deg(5, SA * 2), hi = deg(10, SA * 2); let best = lo, bd = 1e9; for (let d = 5; d <= 12; d++) { const v = deg(d, SA * 2); if (v < lo * 0.99 || v > hi * 1.6) continue; const dd = Math.abs(Math.log(v / f)); if (dd < bd) { bd = dd; best = v; } } return best; };
function woodHit(r, f0, f1, tau, click, len) {
  const n = N(len), fa = f0 * (1 + (r() - 0.5) * 0.06), y = sweepSine(n, (t) => f1 + (fa - f1) * Math.exp(-t / 0.02), (t) => Math.exp(-t / tau));
  const y2 = sweepSine(n, (t) => 2.4 * (f1 + (fa - f1) * Math.exp(-t / 0.02)), (t) => 0.3 * Math.exp(-t / (tau * 0.4)));
  for (let i = 0; i < n; i++) y[i] += y2[i];
  if (click) { const nz = onepole(noiseArr(N(0.006), r), 2600); for (let i = 0; i < nz.length; i++) y[i] += nz[i] * click * Math.exp(-i / SR / 0.0015); }
  return norm(fadeEdges(onepole(y, 1700), 0.0008, 0.05));
}
function whooshArr(r, dur, f0, f1) { const n = N(dur * (0.9 + r() * 0.2)), x = noiseArr(n, r); const y = svfBand(x, (u) => f0 + (f1 - f0) * Math.sin(Math.PI * Math.min(1, u * 1.1)) ** 1.4, 1.3); for (let i = 0; i < n; i++) { const u = i / n; y[i] *= Math.sin(Math.PI * u) ** 2; } return norm(onepole(y, 3500)); }
function marimba(r, f, tau, bright) { const n = N(tau * 6), ff = f * (1 + (r() - 0.5) * 0.03), tt = tau * (0.9 + r() * 0.2), y = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i / SR; y[i] = Math.sin(TAU * ff * t) * Math.exp(-t / tt) + (4 * ff < 5000 ? bright * Math.sin(TAU * 3.93 * ff * t) * Math.exp(-t / (tt * 0.25)) : 0); } const nz = onepole(noiseArr(N(0.002), r), 1800); for (let i = 0; i < nz.length; i++) y[i] += nz[i] * 0.2; return norm(fadeEdges(y, 0.0007, 0.01)); }
const FX = {
  pop: { db: -7, pri: 3, f: (r) => { const n = N(0.14), f0 = 250 * (1 + (r() - 0.5) * 0.16), y = sweepSine(n, (t) => f0 * (1 + 1.1 * (1 - Math.exp(-t / 0.018))), (t) => Math.min(1, t / 0.002) * Math.exp(-t / 0.032)); return norm(fadeEdges(onepole(y, 2500), 0.001, 0.02)); } },
  whoosh: { db: -9, pri: 5, f: (r) => whooshArr(r, 0.36, 380, 1050) },
  swipe: { db: -10, pri: 4, f: (r) => whooshArr(r, 0.24, 520, 1350) },
  cut: { db: -14, pri: 1, f: (r) => whooshArr(r, 0.15, 600, 1100) },
  paper: { db: -9, pri: 6, f: (r) => { const n = N(0.3 * (0.85 + r() * 0.3)), x = noiseArr(n, r), y = onepole(hipole(x.slice(), 900), 4200), lo = onepole(hipole(x, 250), 900), fl = onepole(noiseArr(n, r), 45); norm(fl); for (let i = 0; i < n; i++) { const u = i / n; y[i] = (y[i] * (0.7 + 0.3 * fl[i]) + lo[i] * 0.5) * Math.sin(Math.PI * Math.pow(u, 0.7)) ** 1.3; } return norm(y); } },
  tick: { db: -7, pri: 3, f: (r, c) => marimba(r, SNAP(c.f || 700), 0.045, 0.22) },
  blip: { db: -9, pri: 2, f: (r, c) => marimba(r, SNAP((c.f || 800) * 1.2), 0.04, 0.08) },
  chime: { db: -9, pri: 8, f: (r) => { const f = deg(10 + Math.floor(r() * 4), SA * 2), n = N(1.6), y = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i / SR; y[i] = Math.sin(TAU * f * t) * Math.exp(-t / 0.55) + 0.18 * Math.sin(TAU * f * 2.76 * t) * Math.exp(-t / 0.18); } return norm(fadeEdges(y, 0.0015, 0.3)); } },
  coin: { db: -11, pri: 7, f: (r) => { const f = 1850 * (1 + (r() - 0.5) * 0.06), n = N(0.45), y = new Float32Array(n), P = [[1, 1, 0.22], [1.47, 0.5, 0.15], [2.09, 0.3, 0.1], [2.56, 0.2, 0.08]]; for (const off of [0, 0.028]) { const g = off ? 0.45 : 1, o = N(off); for (const [k, a, tau] of P) { if (f * k > 5200) continue; for (let i = o; i < n; i++) { const t = (i - o) / SR; y[i] += g * a * Math.sin(TAU * f * k * t) * Math.exp(-t / tau); } } } return norm(fadeEdges(y, 0.0005, 0.05)); } },
  stamp: { db: 0, pri: 10, f: (r) => woodHit(r, 165, 82, 0.075, 0.35, 0.4) },
  slap: { db: -2, pri: 9, f: (r) => woodHit(r, 210, 115, 0.05, 0.3, 0.3) },
  thump: { db: -4, pri: 7, f: (r) => woodHit(r, 120, 64, 0.09, 0, 0.45) },
  boom: { db: -3, pri: 9, f: (r) => { const n = N(0.9), y = sweepSine(n, (t) => 50 + 34 * Math.exp(-t / 0.05), (t) => Math.min(1, t / 0.003) * Math.exp(-t / 0.2)); const nz = onepole(noiseArr(N(0.05), r), 400); for (let i = 0; i < nz.length; i++) y[i] += nz[i] * 0.6 * Math.exp(-i / SR / 0.012); return norm(fadeEdges(onepole(y, 500), 0.001, 0.1)); } },
  key: { db: -9, pri: 2, f: (r) => { const n = N(0.035), y = onepole(noiseArr(n, r), 1800); for (let i = 0; i < n; i++) { const t = i / SR; y[i] = y[i] * Math.exp(-t / 0.0025) + 0.35 * Math.sin(TAU * (650 + r() * 120) * t) * Math.exp(-t / 0.007); } return norm(fadeEdges(y, 0.0003, 0.005)); } },
  click: { db: -6, pri: 5, f: (r) => { const n = N(0.09), y = new Float32Array(n); for (const [off, g] of [[0, 1], [0.045, 0.5]]) { const o = N(off), nz = onepole(noiseArr(N(0.01), r), 2000); for (let i = 0; i < nz.length && o + i < n; i++) { const t = i / SR; y[o + i] += g * (nz[i] * Math.exp(-t / 0.002) + 0.3 * Math.sin(TAU * 1050 * t) * Math.exp(-t / 0.008)); } } return norm(fadeEdges(y, 0.0003, 0.01)); } },
  flashhit: { db: -13, pri: 2, f: (r) => { const n = N(0.2), y = onepole(hipole(noiseArr(n, r), 900), 3000); for (let i = 0; i < n; i++) { const t = i / SR; y[i] *= Math.min(1, t / 0.012) * Math.exp(-t / 0.05); } return norm(y); } },
  riser: { db: -8, pri: 4, f: (r, c) => { const d = Math.min(1.4, Math.max(0.3, c.dur || 1)), n = N(d), y = new Float32Array(n), F = [deg(5, SA * 2) / 2, deg(3), deg(5)], br = onepole(hipole(noiseArr(n, r), 700), 1600); for (let i = 0; i < n; i++) { const t = i / SR, u = i / n, e = Math.pow(u, 2.4) * Math.min(1, (n - i) / N(0.05)), g = 1 + 0.008 * u; y[i] = e * (0.5 * Math.sin(TAU * F[0] * g * t) + 0.35 * Math.sin(TAU * F[1] * g * t) + 0.25 * Math.sin(TAU * F[2] * g * t) + 0.25 * br[i]); } return norm(y); }, len: (c) => Math.min(1.4, Math.max(0.3, c.dur || 1)) },
  crash: { db: -4, pri: 8, f: (r) => woodHit(r, 190, 100, 0.06, 0.3, 0.3) },
  bell: { db: -6, pri: 10, f: (r) => bellArr(SA * 4, r, 3.5) },
};
const GAP = 0.12, PER_SEC = 3;
// families that must not repeat quickly (seconds between two of the same family)
const FAMILY = { whoosh: ["air", 1.2], swipe: ["air", 1.2], cut: ["air", 1.2], flashhit: ["air", 1.2], riser: ["swell", 3], pop: ["pop", 0.3], tick: ["tick", 0.16], blip: ["tick", 0.16], key: ["tick", 0.16], click: ["tick", 0.16], paper: ["paper", 0.35], coin: ["coin", 0.3], chime: ["chime", 0.8] };

/** choose which cues sound: priority first, no two within 120 ms, at most 3 in any 1 s window,
 * light sounds kept clear of heavier ones, and families such as whooshes spaced out */
export function pickCues(cues, dur, avoid = []) {
  const ev = (Array.isArray(cues) ? cues : []).filter((c) => c && FX[c.type] && Number.isFinite(c.t) && c.t >= 0 && c.t < dur - 0.05)
    .map((c, i) => ({ c, t: c.t, pri: FX[c.type].pri, g: Number.isFinite(c.gain) ? c.gain : 1, i, fam: FAMILY[c.type] }))
    .filter((e) => !(e.c.type === "bell" && avoid.some((a) => Math.abs(a - e.t) < 2.5)));
  ev.sort((a, b) => b.pri - a.pri || b.g - a.g || a.t - b.t);
  const acc = [];
  for (const e of ev) {
    if (acc.some((a) => Math.abs(a.t - e.t) < (e.pri <= 5 && a.pri > e.pri ? 0.25 : GAP))) continue;
    if (e.fam && acc.some((a) => a.fam && a.fam[0] === e.fam[0] && Math.abs(a.t - e.t) < e.fam[1])) continue;
    const near = acc.filter((a) => Math.abs(a.t - e.t) < 1).map((a) => a.t).concat(e.t).sort((x, y) => x - y);
    let ok = true; for (let k = 0; k + PER_SEC < near.length; k++) if (near[k + PER_SEC] - near[k] < 1) { ok = false; break; }
    if (ok) acc.push(e);
  }
  return acc.sort((a, b) => a.t - b.t);
}

// ---------- the room: one generated impulse response (made at the playing context's rate)
function makeIR(sr, secs = 2.2, rt = 1.6) {
  const n = Math.round(secs * sr), out = [], ER = [[0.009, 0.5], [0.014, 0.35], [0.021, 0.42], [0.029, 0.3], [0.037, 0.26], [0.046, 0.2]];
  for (let c = 0; c < 2; c++) {
    const r = rng(91 + c * 17), y = new Float32Array(n); let a = 0;
    for (let i = 0; i < n; i++) { const t = i / sr, fc = 1000 + 4800 * Math.exp(-t / 0.3), k = 1 - Math.exp(-TAU * fc / sr); a += k * ((r() * 2 - 1) - a); y[i] = a * Math.exp(-6.9 * t / rt) * Math.min(1, t / 0.008); }
    for (const [dt, g] of ER) { const j = Math.round(dt * (1 + c * 0.07) * sr); if (j < n) y[j] += g * (c ? -1 : 1) * 0.5; }
    out.push(y);
  }
  return out;
}

// ---------- the score (times from the narration)
function plan(dur) {
  const sc = TL.scenes || [], S = (i, d) => (sc[i] ? sc[i].start : d), words = TL.words || [];
  const vEnd = words.length ? words[words.length - 1][2] : dur - 3.5;
  const sam = Math.min(dur - 2.2, (words.length ? words[words.length - 1][1] : vEnd) + 0.7);
  return { sam, reveal: S(3, 34.8), verif: S(4, 49.9), tests: S(5, 66.2), office: S(6, 77.3), agents: S(7, 85.6), lakshmi: S(8, 108.2), road: S(9, 123.4), checks: S(10, 138.6), close: S(11, 153), s2: S(1, 11.5), s3: S(2, 23.6) };
}
// phrases: [scale degree (5 = upper Sa), beats]
const PH = {
  q: [[2, 1], [3, 1], [2, 1.5], [1, 2]], ans: [[4, 0.5], [3, 0.5], [2, 1], [0, 2.5]], rise: [[0, 0.5], [1, 0.5], [2, 0.5], [3, 0.5], [4, 1], [5, 2.5]],
  desc: [[5, 1], [4, 0.5], [3, 0.5], [2, 1], [1, 0.5], [0, 2.5]], calm: [[3, 1.5], [2, 0.5], [3, 1], [4, 2.5]], high: [[5, 0.5], [6, 0.5], [7, 1], [6, 0.5], [5, 0.5], [4, 2]],
  lift: [[2, 0.5], [3, 0.5], [4, 0.5], [5, 1], [4, 0.5], [5, 2.5]], end: [[7, 1], [6, 0.5], [5, 0.5], [4, 1], [3, 1], [2, 1], [1, 1], [0, 4]],
};

// ---------- mixing helpers
function biquadLP(y, fc, q = 0.6) { const w = TAU * fc / SR, al = Math.sin(w) / (2 * q), c = Math.cos(w), a0 = 1 + al, b0 = (1 - c) / 2 / a0, b1 = (1 - c) / a0, a1 = -2 * c / a0, a2 = (1 - al) / a0; let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < y.length; i++) { const x = y[i], o = b0 * x + b1 * x1 + b0 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = o; y[i] = o; } return y; }
function keyAt(pts) { return (t) => { if (t <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (t <= pts[i][0]) { const [ta, va] = pts[i - 1], [tb, vb] = pts[i]; return tb > ta ? va + (vb - va) * (t - ta) / (tb - ta) : vb; } return pts[pts.length - 1][1]; }; }
function addPan(L, R, x, t, g, pan = 0) { const a = (pan + 1) * Math.PI / 4, gl = Math.cos(a) * Math.SQRT2 * g, gr = Math.sin(a) * Math.SQRT2 * g, i0 = Math.round(t * SR); for (let i = Math.max(0, -i0); i < x.length; i++) { const j = i0 + i; if (j >= L.length) break; L[j] += x[i] * gl; R[j] += x[i] * gr; } }
// a breathy bansuri line: legato notes with meend, slow attack, blooming vibrato, band-passed breath
function bansuriLine(notes, g, base, r) {
  const total = notes.reduce((s, n) => s + n[1], 0) * B, n = N(total + 1.6), y = new Float32Array(n), br = noiseArr(n, r);
  const starts = []; let acc = 0; for (const [d, beats] of notes) { starts.push([acc, deg(d, base)]); acc += beats * B; }
  let f = starts[0][1], ph = 0, amp = 0, vib = 0, vph = r() * TAU, k = 0, lo = 0, bp = 0;
  const kf = 1 - Math.exp(-1 / (0.035 * SR)), ka = 1 - Math.exp(-1 / (0.32 * SR)), kr = 1 - Math.exp(-1 / (0.35 * SR)), kv = 1 - Math.exp(-1 / (0.4 * SR)), kd = 1 - Math.exp(-1 / (0.02 * SR));
  for (let i = 0; i < n; i++) {
    const t = i / SR; while (k + 1 < starts.length && t >= starts[k + 1][0] - 0.05) k++;
    const ft = starts[k][1], since = t - starts[k][0]; f += kf * (ft - f);
    const dip = k > 0 && since < 0.05 ? 0.8 : 1, target = t < total - 0.45 ? g * dip : 0;
    amp += (target < amp ? (dip < 1 ? kd : kr) : ka) * (target - amp);
    vib += kv * ((since > 0.35 ? ft * 0.006 : 0) - vib); vph += TAU * 5.1 / SR;
    ph += TAU * (f + vib * Math.sin(vph)) / SR; if (ph > TAU) ph -= TAU;
    const tone = Math.sin(ph) + 0.16 * Math.sin(2 * ph) + 0.05 * Math.sin(3 * ph) + 0.015 * Math.sin(4 * ph);
    const fq = 2 * Math.sin(Math.PI * Math.min(2 * f, 3000) / SR), hi = br[i] - lo - bp / 1.4; bp += fq * hi; lo += fq * bp;
    y[i] = amp * (tone + 0.22 * bp);
  }
  return biquadLP(fadeEdges(y, 0.01, 0.05), 3200);
}
// duck curve from the word stamps: deep under speech, a partial lift in the scene breaths, open before and after
function duckCurve(len) {
  const DUCK = Math.pow(10, -10 / 20), BREATH = Math.pow(10, -6 / 20), words = TL.words || [], segs = [];
  for (const w of words) { const last = segs[segs.length - 1]; if (last && w[1] - last[1] < 0.5) last[1] = Math.max(last[1], w[2]); else segs.push([w[1], w[2]]); }
  const ev = []; segs.forEach(([a, b], i) => { ev.push([Math.max(0, a - 0.45), DUCK, 0.12]); const nx = segs[i + 1]; if (nx) { if (nx[0] - b > 0.5) ev.push([b + 0.06, BREATH, 0.16]); } else ev.push([b + 0.15, 1, 0.4]); });
  const y = new Float32Array(len); let v = 1, target = 1, tau = 0.1, k = 0;
  for (let i = 0; i < len; i++) { const t = i / SR; while (k < ev.length && t >= ev[k][0]) { target = ev[k][1]; tau = ev[k][2]; k++; } v += (1 - Math.exp(-1 / (tau * SR))) * (target - v); y[i] = v; }
  return y;
}
function toBuffer(chans) {
  const len = chans[0].length; let b;
  try { b = new AudioBuffer({ numberOfChannels: chans.length, length: len, sampleRate: SR }); } catch { const O = window.OfflineAudioContext || window.webkitOfflineAudioContext; b = new O(chans.length, len, SR).createBuffer(chans.length, len, SR); }
  chans.forEach((c, i) => b.copyToChannel(c, i)); return b;
}

/** render both stems as AudioBuffers (dry; the shared room is live). opts.solo = one layer, for measurement */
export async function renderStems(cues, dur, opts = {}) {
  const T0 = performance.now(), lap = (k) => opts.log && opts.log(k, Math.round(performance.now() - T0));
  const P = plan(dur), len = N(dur + 0.3), yieldUI = () => new Promise((r) => setTimeout(r, 0));
  const solo = opts.solo, on = (k) => !solo || solo === k;
  const BL = new Float32Array(len), BR = new Float32Array(len);
  const layer = async (name, gain, fill) => { if (on(name)) fill((x, t, g = 1, pan = 0) => { if (t < dur) addPan(BL, BR, x, t, g * gain, pan); }); lap(name); await yieldUI(); };

  // -- tanpura: Pa, Sa', Sa', low Sa, ever-turning, slightly uneven like a hand
  await layer("tanpura", 0.5, (put) => {
    const R = rng(5), strings = [SA * 0.75, SA, SA, SA / 2], pans = [-0.28, 0.12, 0.2, -0.08], vars = strings.map((f, i) => [0, 1].map((v) => biquadLP(tanpuraPluck(f, rng(100 + i * 7 + v)), 2800)));
    let tt = 0.15, k = 0; while (tt < P.sam + 1.0) { const s = k % 4, gl = (s === 3 ? 1.0 : s === 0 ? 0.8 : 0.62) * (0.85 + R() * 0.25); put(vars[s][(k >> 2) % 2], tt, gl, pans[s]); tt += [1.15, 1.05, 1.05, 1.75][s] * (0.96 + R() * 0.08); k++; }
    put(vars[3][0], P.sam, 1.1, -0.05); put(vars[1][1], P.sam + 0.02, 0.7, 0.15);
  });
  // -- warm sub pad: sines with slow beating; the voicing opens at the reveal and the close
  if (on("pad")) {
    const voices = [[SA / 2, [[0, 0], [1.5, 0.8], [P.reveal, 0.8], [P.reveal + 2, 1], [P.close, 1], [P.sam, 1.1], [dur - 0.2, 0]]],
      [SA * 0.75, [[0, 0], [2, 0.45], [P.s3, 0.5], [P.reveal, 0.3], [P.agents, 0.45], [P.close, 0.4], [dur - 0.2, 0]]],
      [SA, [[0, 0], [P.reveal - 1, 0], [P.reveal + 2, 0.45], [P.agents, 0.35], [P.checks, 0.45], [P.sam, 0.6], [dur - 0.2, 0]]],
      [SA * 1.25, [[0, 0], [P.reveal, 0], [P.reveal + 3, 0.22], [P.verif + 8, 0.22], [P.tests, 0.1], [P.lakshmi, 0.2], [P.road, 0.1], [P.close, 0.28], [P.sam, 0.3], [dur - 0.2, 0]]]];
    for (const [f, pts] of voices) { const ev = keyAt(pts); for (const [d, side] of [[-0.12, BL], [0.12, BR]]) { const w = TAU * (f + d) / SR, cw = Math.cos(w), sw = Math.sin(w); let c = 1, s = 0, e = 0; for (let i = 0; i < len; i++) { if ((i & 255) === 0) e = ev(i / SR) * 0.2; const ns = s * cw + c * sw; c = c * cw - s * sw; s = ns; side[i] += s * e; } } }
  }
  lap("pad"); await yieldUI();
  // -- veena-like plucked motif in Mohanam, phrases set in the narration's breaths
  await layer("veena", 0.34, (put) => {
    const vR = rng(23), cache = new Map(), note = (f, slide, d) => { const kk = f.toFixed(2) + ":" + slide.toFixed(3) + ":" + d; if (!cache.has(kk)) cache.set(kk, biquadLP(veenaNote(f, slide, d, rng(seedOf(kk))), 3800)); return cache.get(kk); };
    const phrase = (t0, name, base, g) => { let t = t0, prev = null; for (const [d, beats] of PH[name]) { const f = deg(d, base), slide = prev !== null && beats >= 1 && vR() < 0.3 ? Math.pow(deg(prev, base) / f, 0.6) : 1; put(note(f, slide, beats >= 2 ? 3.2 : 2.0), t + (vR() - 0.5) * 0.02, g * (0.85 + vR() * 0.2), 0.16); t += beats * B; prev = d; } };
    const LOW = SA, MID = SA * 2;
    const motif = [[3.1, "q", LOW, 0.7], [7.1, "ans", LOW, 0.7], [P.s2 - 0.7, "calm", MID, 0.85], [16.2, "q", MID, 0.6], [P.s3 - 0.65, "ans", MID, 0.75], [27.2, "q", LOW, 0.65], [30.8, "q", LOW, 0.7],
      [P.reveal - 0.05, "rise", MID, 1.0], [41.3, "calm", MID, 0.75], [45.7, "ans", MID, 0.7], [P.verif - 0.75, "lift", MID, 0.95], [53.4, "high", MID, 0.75], [57.6, "rise", MID, 0.75], [61.8, "lift", MID, 0.75],
      [P.tests - 0.7, "desc", MID, 0.85], [70.2, "calm", MID, 0.65], [P.office - 0.75, "ans", MID, 0.75], [80.5, "q", MID, 0.55], [P.agents - 0.75, "calm", MID, 0.75], [92.2, "ans", MID, 0.55], [100.4, "calm", MID, 0.55],
      [P.lakshmi - 0.75, "desc", MID, 0.8], [117.9, "q", MID, 0.55], [P.road - 0.75, "ans", MID, 0.75], [127.2, "calm", MID, 0.6], [132.8, "rise", MID, 0.65], [P.checks - 0.75, "lift", MID, 0.85], [142.2, "high", MID, 0.75],
      [146.9, "lift", MID, 0.75], [P.close - 0.75, "rise", MID, 0.95], [156.4, "high", MID, 0.85], [P.sam - 6 * B, "end", MID, 0.95]];
    for (const [t, n, b, g] of motif) if (t < dur - 2) phrase(t, n, b, g);
  });
  // -- bansuri on the warm moments
  await layer("bansuri", 0.16, (put) => {
    const r = rng(77), fl = (t, notes, g) => put(bansuriLine(notes, g, SA * 2, r), t, 1, -0.12);
    fl(P.reveal + 0.8, [[3, 3], [4, 1], [5, 4], [4, 2]], 0.9);
    fl(88.0, [[0, 4], [1, 2], [2, 6]], 0.7); fl(97.2, [[3, 4], [2, 2], [1, 2], [2, 6]], 0.7);
    fl(110.4, [[4, 2], [5, 4], [4, 1], [3, 1], [2, 6]], 0.8); fl(128.4, [[2, 4], [3, 6]], 0.6); fl(144.0, [[3, 2], [4, 2], [5, 6]], 0.7);
    fl(P.close + 0.3, [[5, 3], [7, 3], [6, 1], [5, 1], [4, 4]], 0.9); fl(P.sam - 4 * B, [[3, 2], [4, 2], [5, 8]], 0.9);
  });
  // -- hand drums only at structural points; the hook's soft heartbeat is darker
  const DB = {}; for (const kk in DRUM) DB[kk] = [0, 1, 2].map((v) => DRUM[kk](rng(300 + v * 13 + kk.length)));
  await layer("pulse", 0.8, (put) => {
    const soft = DB.thom.map((x) => biquadLP(x.slice(), 480));
    const heart = (a, b, g0, g1, every = 1) => { for (let t = a, i = 0; t < b; t += B * every, i++) { const g = g0 + (g1 - g0) * (t - a) / Math.max(0.1, b - a); put(soft[i % 3], t, g); put(soft[(i + 1) % 3], t + 0.24, g * 0.45); } };
    heart(0.55, 10.4, 0.35, 0.8); heart(P.s3 + 0.2, P.reveal - 1.2, 0.3, 0.7, 2);
  });
  await layer("drums", 0.42, (put) => {
    const dR = rng(41), hitD = (t, kk, g) => put(DB[kk][Math.floor(dR() * 3)], t + (dR() - 0.5) * 0.012, g * (0.85 + dR() * 0.25)), E8 = B / 2;
    const bar = (t0, pat) => { for (const [i, kk, g] of pat) hitD(t0 + i * E8, kk, g); };
    hitD(P.reveal, "nam", 0.8); hitD(P.reveal, "thom", 0.6);
    const GH = [[0, "tha", 0.7], [3, "ki", 0.35], [4, "gum", 0.6], [6, "tha", 0.4], [7, "ki", 0.3]];
    for (let t = P.verif + 0.1, i = 0; t < P.tests - 1.5; t += 8 * E8, i++) bar(t, i % 2 ? GH.slice(0, 3) : GH);
    for (let t = P.checks + 2 * B, i = 0; t < P.close - 1; t += 8 * E8, i++) if (i % 2 === 0 || t > P.checks + 8) bar(t, GH.slice(0, i > 2 ? 5 : 3).map(([a, b, c]) => [a, b, c * 0.8]));
    // the close: a soft mridangam bar, then a tihai (ki tha nam ki thom, three times) landing on the end card
    const tihai = P.sam - 16 * E8;
    for (let t = P.close + 0.4; t < tihai - 8 * E8 + 0.01; t += 8 * E8) bar(t, [[0, "thom", 0.6], [2, "nam", 0.4], [4, "ki", 0.3], [5, "nam", 0.35], [6, "tha", 0.3]]);
    for (let rep = 0; rep < 3; rep++) { const t0 = tihai + rep * 6 * E8, gg = 0.55 + rep * 0.12; ["ki", "tha", "nam", "ki", "thom"].forEach((kk, i) => hitD(t0 + i * E8, kk, gg * (i === 4 ? 1.1 : 0.8))); }
    hitD(P.sam, "nam", 0.9); hitD(P.sam, "thom", 0.8);
  });
  // -- temple bell: the reveal and the close
  const bells = [P.reveal + 0.02, P.sam];
  await layer("bell", 0.3, (put) => { put(bellArr(SA * 4, rng(11)), bells[0], 0.7); put(bellArr(SA * 4, rng(12)), bells[1], 1.0); put(bellArr(SA * 6, rng(13), 3), bells[1] + 2 * B, 0.35); });
  // the arc of the whole bed, the duck under the narration, and a clean ending
  { const arc = keyAt([[0, 0], [0.4, 0.75], [10.5, 0.85], [P.s2, 0.8], [P.s3, 0.85], [P.reveal - 0.6, 0.75], [P.reveal + 0.3, 1.0], [P.verif, 1.15], [P.tests, 1.0], [P.agents, 0.85], [P.lakshmi, 0.92], [P.road, 0.88], [P.checks, 0.95], [P.close, 1.2], [P.sam, 1.25], [P.sam + 0.8, 1.0], [dur - 0.15, 0], [dur + 1, 0]]);
    const dk = duckCurve(len); let e = 0; for (let i = 0; i < len; i++) { if ((i & 127) === 0) e = arc(i / SR) * MUSIC_LEVEL; const g = e * dk[i]; BL[i] *= g; BR[i] *= g; } }
  const music = toBuffer([BL, BR]); lap("music"); await yieldUI();

  // ===== sfx (mono)
  const picked = pickCues(cues, dur, bells), dry = new Float32Array(len);
  if (on("sfx")) for (const e of picked) {
    const spec = FX[e.c.type], r = rng(seedOf(e.c.type + ":" + e.t.toFixed(3) + ":" + e.i)), x = spec.f(r, e.c);
    const g = SFX_LEVEL * Math.pow(10, spec.db / 20) * (0.45 + 0.55 * Math.min(1, Math.max(0, e.g) / 1.2)) * (0.92 + r() * 0.16), i0 = Math.round(e.t * SR);
    for (let i = 0; i < x.length && i0 + i < len; i++) if (i0 + i >= 0) dry[i0 + i] += x[i] * g;
  }
  const sfx = toBuffer([dry]); lap("sfx");
  return { music, sfx, picked: picked.map((e) => ({ t: e.t, type: e.c.type })), plan: P };
}

/** the live graph: music and SFX share one room (a generated convolution reverb) and one master with the voice */
export function buildGraph(ctx) {
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -22; comp.knee.value = 12; comp.ratio.value = 2; comp.attack.value = 0.015; comp.release.value = 0.25;
  const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -5; lim.knee.value = 2; lim.ratio.value = 20; lim.attack.value = 0.002; lim.release.value = 0.12;
  const trim = ctx.createGain(); trim.gain.value = 0.84;
  const sh = ctx.createWaveShaper(), n = 4097, cv = new Float32Array(n), knee = 0.7, top = 0.86;
  for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1, a = Math.abs(x); cv[i] = Math.sign(x) * (a < knee ? a : knee + (top - knee) * Math.tanh((a - knee) / (top - knee))); }
  sh.curve = cv; sh.oversample = "4x";
  comp.connect(lim); lim.connect(trim); trim.connect(sh); sh.connect(ctx.destination);
  const conv = ctx.createConvolver(), ir = makeIR(ctx.sampleRate), irb = ctx.createBuffer(2, ir[0].length, ctx.sampleRate); irb.copyToChannel(ir[0], 0); irb.copyToChannel(ir[1], 1); conv.buffer = irb; conv.connect(comp);
  const bus = (send, predelay) => { const g = ctx.createGain(); g.connect(comp); const d = ctx.createDelay(0.1); d.delayTime.value = predelay; const s = ctx.createGain(); s.gain.value = send; g.connect(d); d.connect(s); s.connect(conv); return g; };
  const voice = ctx.createGain(); voice.gain.value = VOICE_GAIN; voice.connect(comp);
  return { music: bus(0.5, 0.028), sfx: bus(0.18, 0.012), voice };
}
export const LEVELS = { VOICE_GAIN, MUSIC_LEVEL, SFX_LEVEL };

const routed = new WeakMap();
export class Sound {
  constructor(audio, cues, dur) {
    this.audio = audio; this.cues = cues; this.dur = dur; this.ctx = null; this.ready = false; this.music = true; this.muted = false; this.src = []; this._p = null;
    if (typeof window !== "undefined" && !/[?&]t=/.test(location.search)) setTimeout(() => this.prepare(), 700);
  }
  prepare() { if (!this._p) this._p = renderStems(this.cues, this.dur).catch((e) => { console.warn("sound render failed", e); return null; }); return this._p; }
  init() {
    if (this.ctx) return this._ip || Promise.resolve(); const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return Promise.resolve();
    this.ctx = new AC(); const G = buildGraph(this.ctx);
    this.gm = this.ctx.createGain(); this.gs = this.ctx.createGain(); this.gm.connect(G.music); this.gs.connect(G.sfx);
    // the narration joins the same master (needs a same-origin http page; under file:// it would go silent)
    if (this.audio && false) { // narration stays on direct playback: routing it can go silent in sandboxed frames
      try { let node = routed.get(this.audio); if (!node) { node = this.ctx.createMediaElementSource(this.audio); routed.set(this.audio, node); } this.gv = this.ctx.createGain(); node.connect(this.gv); this.gv.connect(G.voice); } catch (e) { console.warn("voice stays direct", e); }
      this.audio.addEventListener("play", () => { if (this.ctx.state === "suspended") this.ctx.resume(); });
    }
    this.apply();
    this._ip = this.prepare().then((st) => { if (!st) return; this.bm = st.music; this.bs = st.sfx; this.ready = true; this.apply(); });
    return this._ip;
  }
  apply() {
    if (!this.ctx) return; const on = !this.muted && this.music, now = this.ctx.currentTime;
    for (const g of [this.gm, this.gs]) { g.gain.cancelScheduledValues(now); g.gain.setTargetAtTime(on ? 1 : 0, now, 0.03); }
    if (this.gv) { this.gv.gain.cancelScheduledValues(now); this.gv.gain.setTargetAtTime(this.muted ? 0 : 1, now, 0.02); }
  }
  stop() {
    const now = this.ctx ? this.ctx.currentTime : 0;
    this.src.forEach(({ s, g }) => { try { g.gain.cancelScheduledValues(now); g.gain.setTargetAtTime(0, now, 0.012); s.stop(now + 0.08); } catch { } }); this.src = [];
  }
  start(at) {
    if (!this.ready || !this.ctx) return; this.stop(); if (this.ctx.state === "suspended") this.ctx.resume();
    at = Math.max(0, at || 0); const now = this.ctx.currentTime, when = now + 0.02; this.t0 = at - now;
    if (at >= this.dur - 0.05) return;
    [[this.bm, this.gm], [this.bs, this.gs]].forEach(([b, out]) => {
      if (!b || at + 0.02 >= b.duration) return; const s = this.ctx.createBufferSource(); s.buffer = b; const g = this.ctx.createGain();
      g.gain.setValueAtTime(0, now); g.gain.setTargetAtTime(1, when, 0.015); s.connect(g); g.connect(out); s.start(when, at + 0.02); this.src.push({ s, g });
      s.onended = () => { try { g.disconnect(); } catch { } };
    });
  }
  /** keep the bed locked to the voice clock */
  sync(t, playing) {
    if (!this.ready) return; if (!playing) { if (this.src.length) this.stop(); return; }
    if (!this.src.length) { if (t < this.dur - 0.1) this.start(t); return; }
    const est = this.t0 + this.ctx.currentTime; if (Math.abs(est - t) > 0.1) this.start(t);
  }
}
