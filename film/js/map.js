// The paper map kit. Karnataka is drawn as a deliberately STYLISED, rounded paper cut-out (not a surveyed border:
// every map that shows it carries a "STYLISED MAP · NOT TO SCALE" tag). Routes are traced on with a constant width,
// the tip just ahead of the camera; pins drop with one small give; labels sit clear of the line. Pure functions of t.
import { clamp, lerp, hash, E, prog } from "./core.js";
import { C, FD, FB, rr, card, text, chip, tag, withT } from "./g2d.js";

// rough silhouette in a unit box (x right, y down = north at the top), softened by corner cutting
const RAW = [[0.63, 0.0], [0.71, 0.03], [0.74, 0.1], [0.68, 0.19], [0.79, 0.29], [0.93, 0.37], [0.88, 0.5], [1.0, 0.61], [0.94, 0.73], [0.81, 0.79], [0.71, 0.95], [0.56, 1.0], [0.45, 0.9], [0.34, 0.78], [0.26, 0.62], [0.16, 0.49], [0.05, 0.42], [0.0, 0.31], [0.12, 0.25], [0.18, 0.18], [0.31, 0.17], [0.42, 0.11], [0.52, 0.08], [0.57, 0.03]];
function chaikin(p, n) { for (let k = 0; k < n; k++) { const q = []; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; q.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } p = q; } return p; }
export const KA = chaikin(RAW, 2);
// places on the stylised map (unit box). Hosahalli is the film's synthetic village.
export const PLACE = { hosahalli: [0.42, 0.6], bengaluru: [0.79, 0.8], taluk: [0.5, 0.52] };
export function inKA(x, y) { let c = false; for (let i = 0, j = KA.length - 1; i < KA.length; j = i++) { const [xi, yi] = KA[i], [xj, yj] = KA[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; }

/** the state as a paper cut-out at (x,y) top-left, size w x h; o.fill, o.k (draw-on 0..1 of the outline) */
export function kaShape(g, x, y, w, h, { fill = "#ECE2CA", k = 1, lw = 6, shadow = true, hatch = true } = {}) {
  const P = (p) => [x + p[0] * w, y + p[1] * h];
  const path = () => { g.beginPath(); KA.forEach((p, i) => { const [a, b] = P(p); i ? g.lineTo(a, b) : g.moveTo(a, b); }); g.closePath(); };
  if (shadow) { g.save(); g.translate(10, 12); path(); g.fillStyle = "rgba(36,23,38,.16)"; g.fill(); g.restore(); }
  path(); g.fillStyle = fill; g.fill();
  if (hatch) { g.save(); path(); g.clip(); g.strokeStyle = "rgba(47,107,58,.10)"; g.lineWidth = 3; for (let i = -20; i < 40; i++) { g.beginPath(); g.moveTo(x + i * w / 20, y); g.lineTo(x + i * w / 20 - h * 0.4, y + h); g.stroke(); } g.restore(); }
  // outline drawn on (k) at a constant width
  const n = KA.length, m = Math.floor(n * clamp(k)); g.strokeStyle = C.ink; g.lineWidth = lw; g.lineJoin = "round"; g.lineCap = "round";
  g.beginPath(); for (let i = 0; i <= m && i <= n; i++) { const [a, b] = P(KA[i % n]); i ? g.lineTo(a, b) : g.moveTo(a, b); } g.stroke();
}

/** paper map plate: warm paper, a faint graticule, soft terrain blotches, raking light from the upper left */
export function mapPaper(g, t, { ox = 0, oy = 0, z = 1 } = {}) {
  g.fillStyle = "#EFE6CF"; g.fillRect(0, 0, 1920, 1080);
  g.save(); g.translate(960 + ox, 540 + oy); g.scale(z, z); g.translate(-960, -540);
  g.strokeStyle = "rgba(90,62,142,.10)"; g.lineWidth = 2; for (let x = -1200; x < 3200; x += 160) { g.beginPath(); g.moveTo(x, -800); g.lineTo(x, 1900); g.stroke(); } for (let y = -800; y < 1900; y += 160) { g.beginPath(); g.moveTo(-1200, y); g.lineTo(3200, y); g.stroke(); }
  for (let i = 0; i < 26; i++) { const x = hash(i, 61) * 3200 - 640, y = hash(i, 62) * 1900 - 400, r = 60 + hash(i, 63) * 160; g.fillStyle = i % 3 ? "rgba(134,182,147,.13)" : "rgba(169,201,203,.16)"; g.beginPath(); g.ellipse(x, y, r * 1.4, r, hash(i, 64) * 3, 0, 7); g.fill(); }
  g.restore();
  // fold creases catching the light
  g.strokeStyle = "rgba(255,255,255,.35)"; g.lineWidth = 3; g.beginPath(); g.moveTo(640 + ox * 0.3, 0); g.lineTo(640 + ox * 0.3, 1080); g.moveTo(1280 + ox * 0.3, 0); g.lineTo(1280 + ox * 0.3, 1080); g.moveTo(0, 540 + oy * 0.3); g.lineTo(1920, 540 + oy * 0.3); g.stroke();
  g.strokeStyle = "rgba(120,90,60,.10)"; g.lineWidth = 2; g.beginPath(); g.moveTo(643 + ox * 0.3, 0); g.lineTo(643 + ox * 0.3, 1080); g.moveTo(1283 + ox * 0.3, 0); g.lineTo(1283 + ox * 0.3, 1080); g.stroke();
  const gr = g.createRadialGradient(420, 160, 80, 700, 400, 1500); gr.addColorStop(0, "rgba(255,248,226,.45)"); gr.addColorStop(1, "rgba(255,248,226,0)"); g.fillStyle = gr; g.fillRect(0, 0, 1920, 1080);
}

/** a route traced along pts (array of [x,y]) up to k (0..1 by length), constant width; returns the tip point */
export function route(g, pts, k, { color = C.red, lw = 9, dash = null, under = true } = {}) {
  const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const tot = L[L.length - 1], lim = tot * clamp(k); let tip = pts[0];
  const trace = () => { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) { if (L[i] <= lim) { g.lineTo(pts[i][0], pts[i][1]); tip = pts[i]; } else { const f = (lim - L[i - 1]) / (L[i] - L[i - 1]); tip = [lerp(pts[i - 1][0], pts[i][0], f), lerp(pts[i - 1][1], pts[i][1], f)]; g.lineTo(tip[0], tip[1]); break; } } };
  g.save(); g.lineCap = "round"; g.lineJoin = "round";
  if (under) { trace(); g.strokeStyle = "rgba(255,251,240,.85)"; g.lineWidth = lw + 8; g.stroke(); }
  if (dash) g.setLineDash(dash); trace(); g.strokeStyle = color; g.lineWidth = lw; g.stroke(); g.setLineDash([]);
  g.restore(); return tip;
}
/** smooth curve points from control points (quadratic through midpoints) */
export function curve(ctrl, n = 60) {
  const out = []; if (ctrl.length < 3) { for (let i = 0; i <= n; i++) out.push([lerp(ctrl[0][0], ctrl[1][0], i / n), lerp(ctrl[0][1], ctrl[1][1], i / n)]); return out; }
  for (let s = 0; s < ctrl.length - 2; s++) { const a = s === 0 ? ctrl[0] : [(ctrl[s][0] + ctrl[s + 1][0]) / 2, (ctrl[s][1] + ctrl[s + 1][1]) / 2], b = ctrl[s + 1], c = s === ctrl.length - 3 ? ctrl[s + 2] : [(ctrl[s + 1][0] + ctrl[s + 2][0]) / 2, (ctrl[s + 1][1] + ctrl[s + 2][1]) / 2]; for (let i = s ? 1 : 0; i <= n; i++) { const u = i / n; out.push([(1 - u) * (1 - u) * a[0] + 2 * (1 - u) * u * b[0] + u * u * c[0], (1 - u) * (1 - u) * a[1] + 2 * (1 - u) * u * b[1] + u * u * c[1]]); } }
  return out;
}
/** a map pin that drops at t0 with one small give; label beside it (side: 1 right, -1 left, 0 below) */
export function pin(g, t, t0, x, y, label, { color = C.green, side = 1, kn = false, sc = 1, sub = "" } = {}) {
  const d = t - t0; if (d < 0) return;
  const drop = d < 0.28 ? -70 * (1 - E.in(d / 0.28)) : 0, give = d >= 0.28 ? Math.exp(-(d - 0.28) * 9) * Math.sin((d - 0.28) * 20) * 0.08 : 0, a = clamp(d / 0.18);
  withT(g, x, y, 0, sc, () => {
    g.fillStyle = "rgba(36,23,38,.22)"; g.beginPath(); g.ellipse(0, 4, 22 * (1 - drop / -140), 7, 0, 0, 7); g.fill();
    withT(g, 0, drop, 0, 1, () => { g.save(); g.scale(1 + give, 1 - give); g.fillStyle = color; g.strokeStyle = C.ink; g.lineWidth = 6; g.beginPath(); g.arc(0, -58, 34, Math.PI * 0.8, Math.PI * 2.2); g.lineTo(0, 0); g.closePath(); g.fill(); g.stroke(); g.fillStyle = C.card; g.beginPath(); g.arc(0, -58, 12, 0, 7); g.fill(); g.restore(); });
    if (label) { const la = clamp((d - 0.2) / 0.3); withT(g, side === 0 ? 0 : side * 50, side === 0 ? 46 : -58, 0, 1, () => { if (side === 0) chip(g, label, 0, 0, { size: 30, f: kn ? FB : FD, sh: 4, padX: 20 }); else sideChip(g, label, 0, 0, side, { size: 30, f: kn ? FB : FD, sh: 4 }); if (sub) text(g, sub, side * 20, 42, 20, { color: C.violet, align: side > 0 ? "left" : side < 0 ? "right" : "center" }); }, la); }
  }, a);
}
/** chip anchored on its left or right edge (side 1: starts at x, -1: ends at x) */
export function sideChip(g, label, x, y, side, o = {}) { const size = o.size || 30, f = o.f || FD; g.font = `${size}px ${f}`; const w = g.measureText(label).width + (o.padX ?? 20) * 2; chip(g, label, x + side * w / 2, y, { ...o, size, f }); return w; }
/** the honesty tag every stylised map carries */
export function mapTag(g, x = 40, y = 990, align = "left") { tag(g, "STYLISED MAP · NOT TO SCALE", x, y, { size: 20, fill: C.violet, align }); }
void rr; void card; void prog;
