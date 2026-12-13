// Timing and motion helpers. Everything here is pure: same input, same output.
import TL from "./timeline.js";
export { TL };

export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const lerp = (a, b, t) => a + (b - a) * t;
export const prog = (t, a, b) => clamp((t - a) / (b - a));
export const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

// cubic-bezier easing (After Effects style speed ramps)
function bez(x1, y1, x2, y2) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx, cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const sx = (t) => ((ax * t + bx) * t + cx) * t, sy = (t) => ((ay * t + by) * t + cy) * t, dx = (t) => (3 * ax * t + 2 * bx) * t + cx;
  return (x) => { if (x <= 0) return 0; if (x >= 1) return 1; let t = x; for (let i = 0; i < 8; i++) { const d = dx(t); if (Math.abs(d) < 1e-6) break; t -= (sx(t) - x) / d; } t = clamp(t); return sy(t); };
}
export const E = {
  ramp: bez(0.86, 0, 0.07, 1), hard: bez(0.95, 0, 0.05, 1), out: bez(0.16, 1, 0.3, 1), outBack: bez(0.34, 1.56, 0.64, 1),
  in: bez(0.7, 0, 0.84, 0), io: bez(0.45, 0, 0.55, 1), soft: bez(0.33, 0, 0.2, 1), lin: (x) => clamp(x),
  o3: (x) => 1 - Math.pow(1 - clamp(x), 3), o5: (x) => 1 - Math.pow(1 - clamp(x), 5),
  pop: bez(0.34, 1.22, 0.64, 1), // arrivals: a small, soft overshoot
  // camera travel: soft in-out with a linear share so a shot cuts in already moving and never stops dead
  cam: (x) => { x = clamp(x); const s = x * x * (3 - 2 * x); return 0.72 * s + 0.28 * x; },
};
// eased progress inside a window
export const ew = (t, a, b, ease = E.out) => ease(prog(t, a, b));
// log-space scale from S0 to 1 (u 0..1)
export const logz = (S0, u) => Math.pow(S0, Math.pow(1 - clamp(u), 4));
// damped spring 0 -> 1 (closed form), w: angular freq, z: damping ratio
export const spring = (t, w = 18, z = 0.42) => { if (t <= 0) return 0; const wd = w * Math.sqrt(1 - z * z); return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + (z * w / wd) * Math.sin(wd * t)); };
// deterministic hash noise
export const hash = (i, s = 0) => { const x = Math.sin(i * 127.1 + s * 311.7 + 0.123) * 43758.5453; return x - Math.floor(x); };
export const noise1 = (x, s = 0) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(hash(i, s), hash(i + 1, s), u) * 2 - 1; };
// decaying punch: an impulse at time a, returns 0..1..0 ringing value
export const punch = (t, a, dur = 0.35, freq = 30) => { const d = t - a; if (d < 0 || d > dur) return 0; return Math.exp(-d * 9) * Math.cos(d * freq); };
export const pulse = (t, a, dur = 0.3) => { const d = t - a; if (d < 0 || d > dur) return 0; return Math.sin(Math.PI * d / dur); };

// word stamps: W("ragi") -> start time of that word (first match at or after `after`)
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9\-']/g, "");
export function W(word, after = 0) { const n = norm(word); for (const w of TL.words) if (w[1] >= after - 1e-6 && norm(w[0]) === n) return w[1]; console.warn("word not found", word, after); return after; }
export const WE = (word, after = 0) => { const n = norm(word); for (const w of TL.words) if (w[1] >= after - 1e-6 && norm(w[0]) === n) return w[2]; return after; };
