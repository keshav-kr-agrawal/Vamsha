// Music bed and sound effects, synthesised in the page (no files): a tanpura drone with a soft frame-drum pulse
// and temple-bell notes, ducked under the narration; whooshes, stamp thumps, ticks and risers on the film's own cuts.
// Both tracks are rendered once into AudioBuffers aligned to the voice clock and started at audio.currentTime.
import { TL, hash } from "./core.js";

const SR = 22050;
const rnd = (() => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647) * 2 - 1; })();
const env = (n, a, d) => { const e = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i / SR; e[i] = Math.min(t / a, 1) * Math.exp(-t / d); } return e; };
function lp(x, k) { const y = new Float32Array(x.length); let a = 0; for (let i = 0; i < x.length; i++) { a += k * (x[i] - a); y[i] = a; } return y; }
function add(buf, t, x, g = 1) { const i0 = Math.round(t * SR); for (let i = 0; i < x.length; i++) { const j = i0 + i; if (j < 0) continue; if (j >= buf.length) break; buf[j] += x[i] * g; } }
const noise = (n) => { const x = new Float32Array(n); for (let i = 0; i < n; i++) x[i] = rnd(); return x; };

// ---- sound recipes
const S = {};
S.whoosh = (dur = 0.42) => { const n = (dur * SR) | 0, x = noise(n), y = new Float32Array(n); let a = 0, b = 0; for (let i = 0; i < n; i++) { const u = i / n, c = 0.02 + 0.3 * Math.pow(Math.sin(Math.PI * u), 1.4); a += c * (x[i] - a); b += c * (a - b); y[i] = (a - b * 0.3) * Math.pow(Math.sin(Math.PI * u), 1.5) * 2.2; } return y; };
S.swipe = () => S.whoosh(0.26);
S.cut = () => S.whoosh(0.18).map((v) => v * 0.7);
S.thump = () => { const n = (0.6 * SR) | 0, y = new Float32Array(n), nz = lp(noise(n), 0.2); let ph = 0; for (let i = 0; i < n; i++) { const t = i / SR, f = 95 * Math.exp(-t * 9) + 40; ph += 2 * Math.PI * f / SR; y[i] = Math.sin(ph) * Math.exp(-t * 7) + 0.4 * nz[i] * Math.exp(-t * 40); } return y; };
S.boom = () => { const n = (1.4 * SR) | 0, y = new Float32Array(n), nz = lp(noise(n), 0.08); let ph = 0; for (let i = 0; i < n; i++) { const t = i / SR, f = 70 * Math.exp(-t * 4) + 32; ph += 2 * Math.PI * f / SR; y[i] = Math.sin(ph) * Math.exp(-t * 3.2) * 1.1 + 0.5 * nz[i] * Math.exp(-t * 6); } return y; };
S.stamp = () => { const a = S.thump(), n = (0.12 * SR) | 0, k = noise(n); for (let i = 0; i < n; i++) { const t = i / SR; a[i] += (k[i] * 0.6 + Math.sin(2 * Math.PI * 190 * t) * 0.8) * Math.exp(-t * 45); } return a; };
S.slap = () => { const n = (0.25 * SR) | 0, x = noise(n), y = new Float32Array(n); let a = 0; for (let i = 0; i < n; i++) { const t = i / SR; a += 0.5 * (x[i] - a); y[i] = (x[i] - a) * Math.exp(-t * 35) * 1.2 + Math.sin(2 * Math.PI * 80 * t) * Math.exp(-t * 18) * 0.6; } return y; };
S.paper = () => { const n = (0.35 * SR) | 0, x = noise(n), y = new Float32Array(n); let a = 0; for (let i = 0; i < n; i++) { const t = i / SR, u = i / n; a += 0.35 * (x[i] - a); y[i] = (x[i] - a) * (0.5 + 0.5 * Math.abs(Math.sin(t * 90))) * Math.sin(Math.PI * u) * 0.7; } return y; };
S.tick = (f = 660) => { const n = (0.3 * SR) | 0, y = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i / SR; y[i] = (Math.sin(2 * Math.PI * f * t) + 0.35 * Math.sin(2 * Math.PI * f * 2.01 * t)) * Math.exp(-t * 16) * 0.5; } return y; };
S.pop = () => { const n = (0.18 * SR) | 0, y = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i / SR; y[i] = Math.sin(2 * Math.PI * (420 + 2500 * t) * t) * Math.exp(-t * 28) * 0.4; } return y; };
S.blip = (f = 900) => { const n = (0.12 * SR) | 0, y = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i / SR; y[i] = Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 25) * 0.25; } return y; };
S.coin = () => { const n = (0.7 * SR) | 0, y = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i / SR; y[i] = (Math.sin(2 * Math.PI * 2093 * t) + 0.6 * Math.sin(2 * Math.PI * 3520 * t) + 0.3 * Math.sin(2 * Math.PI * 5274 * t)) * Math.exp(-t * 7) * 0.22; } return y; };
S.crash = () => { const n = (0.45 * SR) | 0, x = noise(n), y = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i / SR, sq = Math.sign(Math.sin(2 * Math.PI * 70 * t)); y[i] = (x[Math.floor(i / 6) * 6] * 0.6 + sq * 0.35) * Math.exp(-t * 9); } return y; };
S.chime = (f = 880) => { const n = (1.3 * SR) | 0, y = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i / SR; y[i] = (Math.sin(2 * Math.PI * f * t) + 0.4 * Math.sin(2 * Math.PI * f * 2.76 * t) * Math.exp(-t * 4) + 0.2 * Math.sin(2 * Math.PI * f * 5.4 * t) * Math.exp(-t * 8)) * Math.exp(-t * 3) * Math.min(1, t * 400) * 0.3; } return y; };
S.bell = () => { const n = (3.2 * SR) | 0, y = new Float32Array(n), f = 523; for (let i = 0; i < n; i++) { const t = i / SR; y[i] = (Math.sin(2 * Math.PI * f * t) + 0.5 * Math.sin(2 * Math.PI * f * 2.4 * t) * Math.exp(-t * 2) + 0.3 * Math.sin(2 * Math.PI * f * 3.9 * t) * Math.exp(-t * 3) + 0.25 * Math.sin(2 * Math.PI * (f + 2) * t)) * Math.exp(-t * 1.2) * Math.min(1, t * 300) * 0.35; } return y; };
S.key = () => { const n = (0.04 * SR) | 0, x = noise(n), y = new Float32Array(n); for (let i = 0; i < n; i++) y[i] = x[i] * Math.exp(-i / SR * 120) * 0.5; return y; };
S.click = () => { const n = (0.08 * SR) | 0, y = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i / SR; y[i] = (Math.sin(2 * Math.PI * 1800 * t) * 0.5 + rnd() * 0.5) * Math.exp(-t * 70); } return y; };
S.flashhit = () => { const n = (0.3 * SR) | 0, x = noise(n), y = new Float32Array(n); let a = 0; for (let i = 0; i < n; i++) { const t = i / SR; a += 0.6 * (x[i] - a); y[i] = (x[i] - a) * Math.exp(-t * 14) * 0.5; } return y; };
S.riser = (dur = 1) => { const n = (dur * SR) | 0, x = noise(n), y = new Float32Array(n); let a = 0, ph = 0; for (let i = 0; i < n; i++) { const u = i / n, c = 0.02 + 0.4 * u * u; a += c * (x[i] - a); ph += 2 * Math.PI * (180 + 700 * u * u) / SR; y[i] = (a * 1.4 + Math.sin(ph) * 0.18) * Math.pow(u, 2.2); } return y; };

function renderSfx(cues, dur) {
  const buf = new Float32Array(Math.ceil((dur + 2) * SR)); const cache = {};
  for (const c of cues) {
    let x; if (c.type === "riser") x = S.riser(c.dur || 1); else if (c.type === "tick") x = S.tick(c.f || 660); else if (c.type === "blip") x = S.blip(c.f || 900); else { if (!cache[c.type]) cache[c.type] = S[c.type] ? S[c.type]() : S.pop(); x = cache[c.type]; }
    add(buf, c.type === "riser" ? c.t : c.t, x, c.gain);
  }
  return buf;
}

function renderMusic(dur) {
  const N = Math.ceil((dur + 2) * SR), m = new Float32Array(N), Sa = 138.59, BEAT = 60 / 96;
  // tanpura plucks: Pa Sa' Sa' Sa every two beats
  const pluck = (f) => { const n = (4.0 * SR) | 0, y = new Float32Array(n); for (let h = 1; h <= 10; h++) { const fh = f * h * (1 + 0.0008 * h * h), dk = 0.7 + 0.5 * h, amp = 1 / Math.pow(h, 0.8); for (let i = 0; i < n; i++) { const t = i / SR; y[i] += Math.sin(2 * Math.PI * fh * t) * Math.exp(-t * dk) * amp; } } for (let i = 0; i < n; i++) y[i] *= Math.min(1, i / (0.01 * SR)); return y; };
  const P = [pluck(Sa * 1.5), pluck(Sa * 2), pluck(Sa)]; const pat = [0, 1, 1, 2];
  let i = 0; for (let t = 0; t < dur; t += BEAT * 2, i++) add(m, t, P[pat[i % 4]], 0.16);
  // drone pad
  for (let j = 0; j < N; j++) { const t = j / SR; m[j] += (0.5 * Math.sin(2 * Math.PI * Sa * t) + 0.3 * Math.sin(2 * Math.PI * Sa * 1.5 * t + 1.3) + 0.3 * Math.sin(2 * Math.PI * Sa * 2 * t + 2.1)) * (0.55 + 0.45 * Math.pow(Math.sin(2 * Math.PI * t / 23), 2)) * 0.035; }
  // frame drum: dhum on beats, ta on the off-beats, intensity follows the film's acts
  const dhum = (() => { const n = (0.5 * SR) | 0, y = new Float32Array(n); let ph = 0; for (let k = 0; k < n; k++) { const t = k / SR, f = 62 + 50 * Math.exp(-t * 20); ph += 2 * Math.PI * f / SR; y[k] = Math.sin(ph) * Math.exp(-t * 8); } return y; })();
  const ta = (() => { const n = (0.12 * SR) | 0, y = new Float32Array(n); for (let k = 0; k < n; k++) { const t = k / SR; y[k] = (rnd() * 0.5 + Math.sin(2 * Math.PI * 340 * t)) * Math.exp(-t * 40); } return y; })();
  const inten = (t) => (t < 11 ? 1 : t < 34.8 ? 0.55 : t < 66 ? 0.85 : t < 108 ? 0.75 : t < 123 ? 0.9 : t < 152.9 ? 0.7 : 1);
  let b = 0; for (let t = 0; t < dur - 1; t += BEAT / 2, b++) { const I = inten(t); if (b % 2 === 0) add(m, t, dhum, (b % 8 === 0 ? 0.42 : 0.26) * I); else if (b % 4 === 3) add(m, t, ta, 0.08 * I); if (b % 8 === 5) add(m, t, dhum, 0.18 * I); }
  // bell melody, pentatonic, sparse
  const sc = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2], seq = [0, 2, 3, 5, 3, 2, 4, 3, 1, 2, 3, 0];
  let q = 0; for (let t = 2.5; t < dur - 3; t += BEAT * 4, q++) { const f = Sa * 4 * sc[seq[q % seq.length]], n = (2.2 * SR) | 0, y = new Float32Array(n); for (let k = 0; k < n; k++) { const tt = k / SR; y[k] = (Math.sin(2 * Math.PI * f * tt) + 0.3 * Math.sin(2 * Math.PI * f * 3 * tt)) * Math.exp(-tt * 2.4) * Math.min(1, tt * 200); } add(m, t, y, 0.03); }
  // duck under the voice (word stamps) and fade in/out
  const v = new Float32Array(N); for (const w of TL.words) { const a = Math.max(0, ((w[1] - 0.08) * SR) | 0), e = Math.min(N, ((w[2] + 0.12) * SR) | 0); for (let k = a; k < e; k++) v[k] = 1; }
  const vs = lp(v, 0.0009); for (let k = 0; k < N; k++) { const t = k / SR, fade = Math.min(1, t / 0.6, Math.max(0, (dur + 1 - t) / 3)); m[k] *= (1 - 0.6 * vs[k]) * fade; }
  return m;
}

export class Sound {
  constructor(audio, cues, dur) { this.audio = audio; this.cues = cues; this.dur = dur; this.ctx = null; this.ready = false; this.music = true; this.muted = false; this.src = []; }
  async init() {
    if (this.ctx) return; const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    this.ctx = new AC(); this.gm = this.ctx.createGain(); this.gs = this.ctx.createGain(); this.gm.gain.value = 0.5; this.gs.gain.value = 0.42;
    const comp = this.ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; this.gm.connect(comp); this.gs.connect(comp); comp.connect(this.ctx.destination);
    await new Promise((r) => setTimeout(r, 0));
    const mk = (arr) => { const b = this.ctx.createBuffer(1, arr.length, SR); b.copyToChannel(arr, 0); return b; };
    this.bm = mk(renderMusic(this.dur)); await new Promise((r) => setTimeout(r, 0)); this.bs = mk(renderSfx(this.cues, this.dur)); this.ready = true;
    this.apply();
  }
  apply() { if (!this.ctx) return; const on = !this.muted && this.music; this.gm.gain.value = on ? 0.5 : 0; this.gs.gain.value = on ? 0.42 : 0; }
  stop() { this.src.forEach((s) => { try { s.stop(); } catch { } }); this.src = []; }
  start(at) {
    if (!this.ready) return; this.stop(); if (this.ctx.state === "suspended") this.ctx.resume();
    const when = this.ctx.currentTime + 0.02; [[this.bm, this.gm], [this.bs, this.gs]].forEach(([b, g]) => { const s = this.ctx.createBufferSource(); s.buffer = b; s.connect(g); s.start(when, Math.max(0, at + 0.02)); this.src.push(s); });
    this.t0 = at - this.ctx.currentTime;
  }
  /** keep the bed locked to the voice clock */
  sync(t, playing) { if (!this.ready) return; if (!playing) { if (this.src.length) this.stop(); return; } if (!this.src.length) { this.start(t); return; } const est = this.t0 + this.ctx.currentTime; if (Math.abs(est - t) > 0.08) this.start(t); }
}
