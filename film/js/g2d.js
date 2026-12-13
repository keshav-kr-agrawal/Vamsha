// 2D motion-graphics kit, drawn on a 1920x1080 logical canvas: paper cards with 4px ink borders and offset ink
// shadows, stamps that land hard, odometers, the pahani record, POV hands, the phone. Pure drawing, no state.
import { clamp, lerp, hash, E, logz, spring } from "./core.js";

export const C = { paper: "#F7F1E1", card: "#FFFBF0", ink: "#241726", green: "#2F6B3A", lgreen: "#CFE4BF", violet: "#5A3E8E", red: "#C8321E", gold: "#E9A71B", sky: "#CFE8F3", soil: "#9a7458", lgold: "#F6DFA0", lviolet: "#DCD2EE", lred: "#F2C9BE" };
export const FD = '"Archivo Black", "Anek Kannada", sans-serif';
export const FB = '"Anek Kannada", "Archivo Black", sans-serif';
export const W0 = 1920, H0 = 1080;

export function rr(g, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
export function withT(g, cx, cy, rot, sc, fn, alpha = 1) { if (sc <= 0.0001 || alpha <= 0.001) return; g.save(); g.globalAlpha *= alpha; g.translate(cx, cy); if (rot) g.rotate(rot); if (sc !== 1) g.scale(sc, sc); fn(); g.restore(); }

/** paper card, top-left at x,y */
export function card(g, x, y, w, h, { fill = C.card, sh = 10, bw = 4, r = 12, shc = C.ink, stroke = C.ink } = {}) {
  if (sh) { g.fillStyle = shc; rr(g, x + sh, y + sh, w, h, r); g.fill(); }
  g.fillStyle = fill; rr(g, x, y, w, h, r); g.fill();
  if (bw) { g.lineWidth = bw; g.strokeStyle = stroke; rr(g, x, y, w, h, r); g.stroke(); }
}
/** centred card with transform and content callback (content drawn in card-local coords, origin = card centre) */
export function cardC(g, cx, cy, w, h, { rot = 0, sc = 1, alpha = 1, ...o } = {}, fn) { withT(g, cx, cy, rot, sc, () => { card(g, -w / 2, -h / 2, w, h, o); if (fn) fn(); }, alpha); }

export function font(size, f = FD, weight = "") { return `${weight ? weight + " " : ""}${Math.round(size)}px ${f}`; }
/** text with optional ink outline and drop; shrinks to maxW */
export function text(g, s, x, y, size, { f = FD, color = C.ink, align = "center", base = "middle", stroke = null, sw = 0, maxW = 0, weight = "", drop = 0, dropc = C.ink, ls = 0 } = {}) {
  g.font = font(size, f, weight); if (ls) g.letterSpacing = ls + "px";
  if (maxW) { const m = g.measureText(s).width; if (m > maxW) { size *= maxW / m; g.font = font(size, f, weight); } }
  g.textAlign = align; g.textBaseline = base;
  if (drop) { g.fillStyle = dropc; if (stroke) { g.lineJoin = "round"; g.lineWidth = sw; g.strokeStyle = dropc; g.strokeText(s, x + drop, y + drop); } g.fillText(s, x + drop, y + drop); }
  if (stroke && sw) { g.lineJoin = "round"; g.miterLimit = 2; g.lineWidth = sw; g.strokeStyle = stroke; g.strokeText(s, x, y); }
  g.fillStyle = color; g.fillText(s, x, y);
  if (ls) g.letterSpacing = "0px";
  return size;
}
export function measure(g, s, size, f = FD, weight = "") { g.font = font(size, f, weight); return g.measureText(s).width; }

// ---- paper backgrounds (grain pre-rendered once)
let grain = null;
function grainCanvas() {
  if (grain) return grain; grain = document.createElement("canvas"); grain.width = 960; grain.height = 540; const c = grain.getContext("2d");
  for (let i = 0; i < 2600; i++) { const x = hash(i, 1) * 960, y = hash(i, 2) * 540, r = 0.6 + hash(i, 3) * 1.8; c.fillStyle = hash(i, 4) > 0.5 ? "rgba(120,90,60,.10)" : "rgba(255,255,255,.35)"; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
  for (let i = 0; i < 90; i++) { const x = hash(i, 5) * 960, y = hash(i, 6) * 540; c.strokeStyle = "rgba(120,90,60,.07)"; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 20 + hash(i, 7) * 50, y + (hash(i, 8) - 0.5) * 8); c.stroke(); }
  return grain;
}
export function paperBG(g, color = C.paper, { ox = 0, oy = 0 } = {}) {
  g.fillStyle = color; g.fillRect(0, 0, W0, H0);
  const gc = grainCanvas(); const px = ((ox % 960) + 960) % 960, py = ((oy % 540) + 540) % 540;
  g.save(); g.globalAlpha = 0.9; for (let x = -px; x < W0; x += 960) for (let y = -py; y < H0; y += 540) g.drawImage(gc, x, y); g.restore();
}
/** halftone dot field / ink pattern for kinetic backgrounds */
export function dotsBG(g, color, step = 48, r = 3, ox = 0, oy = 0) { g.fillStyle = color; for (let y = -step + (oy % step); y < H0 + step; y += step) for (let x = -step + (ox % step); x < W0 + step; x += step) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } }
export function stripesBG(g, color, w = 60, ang = -0.5, off = 0) { g.save(); g.translate(W0 / 2, H0 / 2); g.rotate(ang); g.fillStyle = color; for (let x = -1600 + (off % (w * 2)); x < 1600; x += w * 2) g.fillRect(x, -1200, w, 2400); g.restore(); }
/** radiating burst behind a hero object */
export function burst(g, cx, cy, n, r0, r1, color, rot = 0, width = 0.5) { g.fillStyle = color; for (let i = 0; i < n; i++) { const a = rot + i / n * Math.PI * 2, b = a + width * Math.PI * 2 / n; g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); g.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); g.lineTo(cx + Math.cos(b) * r1, cy + Math.sin(b) * r1); g.lineTo(cx + Math.cos(b) * r0, cy + Math.sin(b) * r0); g.fill(); } }

// ---- transitions and impact fx
/** horizontal (or radial) speed lines, k 0..1 strength */
export function speedLines(g, k, { dir = 1, seed = 1, color = C.ink, radial = false, cx = 960, cy = 540, n = 46 } = {}) {
  if (k <= 0.01) return; g.save(); g.strokeStyle = color; g.lineCap = "round";
  for (let i = 0; i < n; i++) {
    const h1 = hash(i, seed), h2 = hash(i, seed + 7), h3 = hash(i, seed + 13);
    g.globalAlpha = clamp(k * (0.25 + 0.6 * h3)); g.lineWidth = 2 + h2 * 7;
    if (radial) { const a = h1 * Math.PI * 2, r0 = 380 + h2 * 300, r1 = r0 + 160 + 500 * k * h3; g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); g.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); g.stroke(); }
    else { const y = h1 * H0, len = 200 + 900 * k * h2, x = ((h3 * 2400 - 240) + dir * k * 600); g.beginPath(); g.moveTo(x, y); g.lineTo(x + len * dir, y); g.stroke(); }
  }
  g.restore();
}
export function flash(g, k, color = C.card) { if (k <= 0.01) return; g.save(); g.globalAlpha = clamp(k); g.fillStyle = color; g.fillRect(0, 0, W0, H0); g.restore(); }
/** ink splatter ring around a landing stamp */
export function splat(g, cx, cy, k, color, seed = 3, rad = 260, n = 22) {
  if (k <= 0 || k >= 1) return; g.save(); g.fillStyle = color; const a = 1 - k;
  for (let i = 0; i < n; i++) { const ang = hash(i, seed) * Math.PI * 2, d = rad * (0.6 + 0.9 * hash(i, seed + 1)) * E.o3(k) + 40, s = (4 + 14 * hash(i, seed + 2)) * a; g.beginPath(); g.arc(cx + Math.cos(ang) * d, cy + Math.sin(ang) * d * 0.7, s, 0, 7); g.fill(); }
  g.restore();
}
/** shock ring */
export function ring(g, cx, cy, k, color = C.ink, r0 = 60, r1 = 520, w = 14) { if (k <= 0 || k >= 1) return; g.save(); g.globalAlpha = 1 - k; g.strokeStyle = color; g.lineWidth = w * (1 - k) + 1; g.beginPath(); g.arc(cx, cy, lerp(r0, r1, E.o3(k)), 0, 7); g.stroke(); g.restore(); }

// ---- stamps
/** a rubber-stamp impression; ink texture via seeded paper specks */
export function stampMark(g, label, cx, cy, { color = C.red, rot = -0.14, sc = 1, w = 0, h = 150, size = 96, sub = "", seed = 5, alpha = 1 } = {}) {
  withT(g, cx, cy, rot, sc, () => {
    g.font = font(size); const tw = g.measureText(label).width; w = w || tw + 110; const H = h + (sub ? 44 : 0);
    g.strokeStyle = color; g.lineWidth = 12; rr(g, -w / 2, -H / 2, w, H, 22); g.stroke(); g.lineWidth = 4; rr(g, -w / 2 + 16, -H / 2 + 16, w - 32, H - 32, 12); g.stroke();
    text(g, label, 0, sub ? -18 : 4, size, { color });
    if (sub) text(g, sub, 0, H / 2 - 46, 30, { color, f: FD });
    g.fillStyle = "rgba(255,251,240,.55)"; for (let i = 0; i < 70; i++) { g.beginPath(); g.arc((hash(i, seed) - 0.5) * w, (hash(i, seed + 1) - 0.5) * H, 1 + hash(i, seed + 2) * 4, 0, 7); g.fill(); }
  }, alpha);
}
/** soft landing for a stamp that touches paper at time a: it comes down from 1.3x over 0.24 s (accelerating, fading
 *  in), then settles with one small damped give. Returns {sc, alpha, on, landed, k}. */
export function stampAnim(t, a, dur = 0.24) {
  const t0 = a - dur; if (t < t0) return { sc: 0, alpha: 0, on: false, landed: false, k: 0 };
  const u = clamp((t - t0) / dur), d = t - a;
  const sc = u < 1 ? lerp(1.3, 1, E.in(u)) : 1 + 0.03 * Math.exp(-d * 8) * Math.sin(d * 18 + 0.4);
  return { sc, alpha: u < 1 ? 0.2 + 0.8 * E.out(u) : 1, on: true, landed: u >= 1, k: clamp(d / 0.5) };
}
/** the stamp tool itself coming down at the camera (POV): wooden handle + rubber base */
export function stampTool(g, cx, cy, sc, color = C.red, label = "") {
  withT(g, cx, cy, 0, sc, () => {
    card(g, -60, -330, 120, 200, { fill: "#8a5a3a", sh: 0, r: 50 }); // handle
    g.fillStyle = "#6e4229"; rr(g, -40, -320, 30, 180, 15); g.fill();
    card(g, -170, -150, 340, 90, { fill: "#a46a44", sh: 0, r: 14 }); // block
    card(g, -180, -64, 360, 60, { fill: color, sh: 0, r: 10 }); // rubber
    if (label) text(g, label, 0, -34, 34, { color: C.card });
  });
}

/** odometer: each digit is a reel that locks at its own time */
export function reels(g, str, cx, cy, size, t, locks, { color = C.ink, stroke = null, sw = 0, spin = 22, f = FD } = {}) {
  g.font = font(size, f); const dw = g.measureText("0").width; const widths = [...str].map((ch) => (/[0-9]/.test(ch) ? dw : g.measureText(ch).width)); const tot = widths.reduce((a, b) => a + b, 0);
  let x = cx - tot / 2, di = 0; const lh = size * 1.3;
  [...str].forEach((ch, i) => {
    const w = widths[i];
    if (/[0-9]/.test(ch)) {
      const lock = locks[Math.min(di, locks.length - 1)]; di++;
      let pos; if (t >= lock) { const d = t - lock; pos = +ch + Math.exp(-d * 16) * 0.22 * Math.sin(d * 30 + 1.6); } else pos = +ch - (lock - t) * spin;
      const base = Math.floor(pos), fr = pos - base, mv = t < lock ? Math.min(1, (lock - t) * 6) : 0;
      g.save(); g.beginPath(); g.rect(x - 8, cy - size * 0.56, w + 16, size * 1.06); g.clip(); if (mv > 0.05) g.filter = `blur(${(size * 0.035 * mv).toFixed(1)}px)`;
      for (let k = -1; k <= 1; k++) { const dg = (((base + k) % 10) + 10) % 10; text(g, String(dg), x + w / 2, cy + (k - fr) * lh, size, { color, stroke, sw, f }); }
      g.restore();
    } else text(g, ch, x + w / 2, cy, size, { color, stroke, sw, f });
    x += w;
  });
  return tot;
}

// ---- the pahani (RTC) record
export const PAHANI_ROWS = [
  ["1", "ಗ್ರಾಮ", "VILLAGE", "ಹೊಸಹಳ್ಳಿ  HOSAHALLI"],
  ["2", "ಸರ್ವೆ ನಂಬರ್", "SURVEY NO", "123/2"],
  ["3", "ಖಾತೆದಾರರು", "KHATEDAR", "RAMAIAH"],
  ["4", "ಬೆಳೆ", "CROP", "ರಾಗಿ  RAGI"],
];
/** draws the record card at (x,y) size w x h. o.hl: row index highlighted (0..1 swipe), o.strike, o.name override, o.newName */
export function pahani(g, x, y, w, h, o = {}) {
  card(g, x, y, w, h, { fill: o.fill || C.card, sh: o.sh ?? 12, r: 10 });
  const pad = w * 0.05, top = y + h * 0.05;
  text(g, "ಪಹಣಿ", x + pad, top + h * 0.07, h * 0.1, { f: FB, weight: "800", align: "left" });
  text(g, "RTC · LAND RECORD", x + w - pad, top + h * 0.07, h * 0.05, { align: "right", color: C.violet });
  g.fillStyle = C.ink; g.fillRect(x + pad, top + h * 0.15, w - pad * 2, 4);
  const rh = (h * 0.72) / 4;
  PAHANI_ROWS.forEach((r, i) => {
    const ry = top + h * 0.2 + i * rh;
    if (o.hl === i && (o.hlk ?? 1) > 0) { g.fillStyle = o.hlColor || C.gold; g.globalAlpha = 0.55; g.fillRect(x + pad - 6, ry + 4, (w - pad * 2 + 12) * clamp(o.hlk ?? 1), rh - 8); g.globalAlpha = 1; }
    if (o.lineMark === i) { g.strokeStyle = o.lineColor || C.green; g.lineWidth = 6; rr(g, x + pad - 10, ry, w - pad * 2 + 20, rh, 8); g.stroke(); }
    text(g, r[0], x + pad + rh * 0.18, ry + rh / 2, rh * 0.3, { color: C.violet });
    text(g, r[1], x + pad + rh * 0.55, ry + rh * 0.4, rh * 0.3, { f: FB, weight: "700", align: "left" });
    text(g, r[2], x + pad + rh * 0.55, ry + rh * 0.76, rh * 0.17, { align: "left", color: "#6a5a62" });
    const val = i === 2 && o.name ? o.name : r[3];
    const vx = x + w * 0.5; text(g, val, vx, ry + rh / 2, rh * (i === 2 ? 0.4 : 0.32), { f: i === 2 ? FD : FB, weight: "800", align: "left", maxW: w * 0.46, color: i === 2 && o.nameColor ? o.nameColor : C.ink });
    if (i === 2 && o.strike > 0) { const sw = measure(g, val, rh * 0.4) * clamp(o.strike); g.strokeStyle = C.red; g.lineWidth = rh * 0.07; g.lineCap = "round"; g.beginPath(); g.moveTo(vx - 8, ry + rh / 2); g.lineTo(vx - 8 + sw + 16, ry + rh / 2 - 4); g.stroke(); }
    g.strokeStyle = "rgba(36,23,38,.25)"; g.lineWidth = 2; g.beginPath(); g.moveTo(x + pad, ry + rh); g.lineTo(x + w - pad, ry + rh); g.stroke();
  });
}

// ---- POV hands (Mahesh's sleeves + plum hands in the cast's style)
export function povArm(g, hx, hy, { side = 1, sleeve = "#6f8fb3", rot = 0, grip = "hold", sc = 1, cuff = "#c8321e" } = {}) {
  // arm comes from below the frame
  const bx = hx + side * 240 * sc, by = 1180;
  g.save(); g.lineCap = "round";
  g.strokeStyle = C.ink; g.lineWidth = 150 * sc + 8; g.beginPath(); g.moveTo(bx, by); g.quadraticCurveTo(hx + side * 150 * sc, hy + 220 * sc, hx + side * 30 * sc, hy + 70 * sc); g.stroke();
  g.strokeStyle = sleeve; g.lineWidth = 150 * sc; g.stroke();
  g.strokeStyle = "rgba(0,0,0,.12)"; g.lineWidth = 40 * sc; g.beginPath(); g.moveTo(bx + side * 40 * sc, by); g.quadraticCurveTo(hx + side * 190 * sc, hy + 230 * sc, hx + side * 70 * sc, hy + 90 * sc); g.stroke();
  g.restore();
  withT(g, hx, hy, rot, sc, () => {
    // cuff
    g.fillStyle = C.ink; g.beginPath(); g.ellipse(side * 34, 70, 86, 40, side * -0.5, 0, 7); g.fill(); g.fillStyle = cuff; g.beginPath(); g.ellipse(side * 34, 70, 80, 34, side * -0.5, 0, 7); g.fill();
    // palm + fingers (mitten) in plum
    g.fillStyle = "#3a2438"; g.strokeStyle = C.ink; g.lineWidth = 6;
    g.beginPath(); g.ellipse(0, 0, 70, 82, side * -0.35, 0, 7); g.fill(); g.stroke();
    if (grip === "hold") { g.beginPath(); g.ellipse(side * -58, -46, 26, 44, side * 0.9, 0, 7); g.fill(); g.stroke(); }
    if (grip === "point") { g.beginPath(); g.ellipse(side * -20, -110, 20, 62, side * 0.2, 0, 7); g.fill(); g.stroke(); }
    g.fillStyle = "rgba(255,255,255,.16)"; g.beginPath(); g.ellipse(side * 18, -24, 22, 30, 0, 0, 7); g.fill();
  });
}

// ---- phone
export function phone(g, cx, cy, w, h, rot, screen, sc = 1) {
  withT(g, cx, cy, rot, sc, () => {
    card(g, -w / 2, -h / 2, w, h, { fill: C.ink, sh: 12, r: 44, bw: 0 });
    g.save(); rr(g, -w / 2 + 16, -h / 2 + 18, w - 32, h - 36, 30); g.clip(); g.fillStyle = C.card; g.fillRect(-w / 2, -h / 2, w, h); g.translate(-w / 2 + 16, -h / 2 + 18); screen && screen(w - 32, h - 36); g.restore();
    g.fillStyle = C.ink; rr(g, -40, -h / 2 + 26, 80, 18, 9); g.fill();
  });
}
/** the app header inside a phone screen */
export function appHeader(g, w, label = "Vamsha") {
  g.fillStyle = C.green; g.fillRect(0, 0, w, 110); g.strokeStyle = C.card; g.lineWidth = 4; rr(g, 26, 40, 52, 52, 8); g.stroke();
  text(g, "ವ", 52, 70, 34, { f: FB, weight: "800", color: C.card }); text(g, label, 98, 68, 34, { align: "left", color: C.card });
}
export function bubble(g, x, y, w, h, { fill = C.card, tail = "left", bw = 4, sh = 6 } = {}) {
  card(g, x, y, w, h, { fill, sh, r: 22, bw });
  g.fillStyle = fill; g.strokeStyle = C.ink; g.lineWidth = bw; const tx = tail === "left" ? x + 30 : x + w - 30, d = tail === "left" ? -1 : 1;
  g.beginPath(); g.moveTo(tx - 16, y + h - 2); g.lineTo(tx + d * 26, y + h + 26); g.lineTo(tx + 16, y + h - 2); g.fill(); g.beginPath(); g.moveTo(tx - 16, y + h); g.lineTo(tx + d * 26, y + h + 26); g.lineTo(tx + 16, y + h); g.stroke();
}

// ---- small icons (centred, size s)
export function icon(g, name, cx, cy, s, { color = C.ink, fill = C.card, lw = 6 } = {}) {
  g.save(); g.translate(cx, cy); g.scale(s / 100, s / 100); g.lineWidth = lw; g.strokeStyle = C.ink; g.lineJoin = "round"; g.lineCap = "round";
  const P = () => { g.fill(); g.stroke(); };
  switch (name) {
    case "headstone": g.fillStyle = "#c9c2b4"; g.beginPath(); g.moveTo(-34, 44); g.lineTo(-34, -10); g.arc(0, -10, 34, Math.PI, 0); g.lineTo(34, 44); g.closePath(); P(); g.fillStyle = "#a89f90"; g.fillRect(-46, 40, 92, 12); g.strokeRect(-46, 40, 92, 12); g.fillStyle = C.gold; for (let i = 0; i < 7; i++) { const a = Math.PI * (0.1 + 0.8 * i / 6); g.beginPath(); g.arc(Math.cos(a) * 26, -8 - Math.sin(a) * 26, 6, 0, 7); g.fill(); } break;
    case "coin": g.fillStyle = C.gold; g.beginPath(); g.arc(0, 0, 44, 0, 7); P(); g.beginPath(); g.arc(0, 0, 32, 0, 7); g.stroke(); text(g, "₹", 0, 4, 46, { f: FB, weight: "800" }); break;
    case "file": g.fillStyle = C.gold; g.beginPath(); g.moveTo(-44, -30); g.lineTo(-10, -30); g.lineTo(0, -40); g.lineTo(44, -40); g.lineTo(44, 40); g.lineTo(-44, 40); g.closePath(); P(); g.fillStyle = C.card; g.fillRect(-34, -22, 68, 6); break;
    case "doc": g.fillStyle = fill; g.beginPath(); g.moveTo(-32, -44); g.lineTo(18, -44); g.lineTo(32, -30); g.lineTo(32, 44); g.lineTo(-32, 44); g.closePath(); P(); for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-18, -18 + i * 16); g.lineTo(18, -18 + i * 16); g.stroke(); } break;
    case "wifi": g.fillStyle = color; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(0, 30, 20 + i * 22, -Math.PI * 0.75, -Math.PI * 0.25); g.lineWidth = 12; g.strokeStyle = color; g.stroke(); } g.beginPath(); g.arc(0, 30, 8, 0, 7); g.fill(); break;
    case "plug": g.fillStyle = fill; rr(g, -30, -20, 60, 54, 10); P(); g.lineWidth = 10; g.beginPath(); g.moveTo(-14, -20); g.lineTo(-14, -46); g.moveTo(14, -20); g.lineTo(14, -46); g.stroke(); g.lineWidth = 8; g.beginPath(); g.moveTo(0, 34); g.quadraticCurveTo(0, 60, 30, 60); g.stroke(); break;
    case "eye": g.fillStyle = fill; g.beginPath(); g.moveTo(-48, 0); g.quadraticCurveTo(0, -46, 48, 0); g.quadraticCurveTo(0, 46, -48, 0); P(); g.fillStyle = color; g.beginPath(); g.arc(0, 0, 16, 0, 7); g.fill(); break;
    case "mic": g.fillStyle = fill; rr(g, -18, -44, 36, 60, 18); P(); g.beginPath(); g.arc(0, 0, 32, 0.1, Math.PI - 0.1); g.stroke(); g.beginPath(); g.moveTo(0, 32); g.lineTo(0, 46); g.stroke(); break;
    case "chat": g.fillStyle = fill; rr(g, -46, -36, 92, 62, 16); P(); g.beginPath(); g.moveTo(-20, 26); g.lineTo(-30, 46); g.lineTo(0, 26); g.fill(); g.stroke(); break;
    case "steps": g.fillStyle = fill; for (let i = 0; i < 3; i++) { rr(g, -40, -40 + i * 28, 80, 20, 6); P(); } break;
    case "people": g.fillStyle = fill; [-24, 24].forEach((x) => { g.beginPath(); g.arc(x, -18, 14, 0, 7); P(); g.beginPath(); g.arc(x, 30, 24, Math.PI, 0); P(); }); break;
    case "notice": g.fillStyle = fill; rr(g, -36, -44, 72, 88, 6); P(); g.fillStyle = C.red; g.beginPath(); g.arc(0, -44, 8, 0, 7); g.fill(); for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-20, -14 + i * 18); g.lineTo(20, -14 + i * 18); g.stroke(); } break;
    case "scale": g.beginPath(); g.moveTo(0, -40); g.lineTo(0, 40); g.moveTo(-40, -24); g.lineTo(40, -24); g.moveTo(-30, 44); g.lineTo(30, 44); g.stroke(); g.fillStyle = fill; [-40, 40].forEach((x) => { g.beginPath(); g.moveTo(x - 18, 6); g.quadraticCurveTo(x, 24, x + 18, 6); g.closePath(); P(); }); break;
    case "check": g.lineWidth = 16; g.strokeStyle = color; g.beginPath(); g.moveTo(-34, 0); g.lineTo(-8, 26); g.lineTo(38, -28); g.stroke(); break;
    case "cross": g.lineWidth = 16; g.strokeStyle = color; g.beginPath(); g.moveTo(-30, -30); g.lineTo(30, 30); g.moveTo(30, -30); g.lineTo(-30, 30); g.stroke(); break;
    case "clock": g.fillStyle = fill; g.beginPath(); g.arc(0, 0, 44, 0, 7); P(); g.lineWidth = 8; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -30); g.moveTo(0, 0); g.lineTo(22, 10); g.stroke(); break;
    case "bank": g.fillStyle = fill; g.beginPath(); g.moveTo(-50, -14); g.lineTo(0, -46); g.lineTo(50, -14); g.closePath(); P(); for (let i = 0; i < 4; i++) { g.fillRect(-36 + i * 22, -8, 10, 40); g.strokeRect(-36 + i * 22, -8, 10, 40); } g.fillRect(-50, 34, 100, 10); g.strokeRect(-50, 34, 100, 10); break;
    case "lock": g.fillStyle = fill; rr(g, -30, -6, 60, 48, 8); P(); g.beginPath(); g.arc(0, -6, 20, Math.PI, 0); g.stroke(); break;
    case "laptop": g.fillStyle = fill; rr(g, -46, -40, 92, 60, 6); P(); g.fillStyle = C.ink; g.fillRect(-58, 22, 116, 12); break;
  }
  g.restore();
}

/** pill chip */
export function chip(g, label, cx, cy, { size = 30, fill = C.card, color = C.ink, sh = 6, padX = 26, h = 0, f = FD } = {}) {
  const w = measure(g, label, size, f) + padX * 2, H = h || size * 1.9; card(g, cx - w / 2, cy - H / 2, w, H, { fill, sh, r: H / 2 }); text(g, label, cx, cy + 2, size, { color, f }); return w;
}
/** pie of fractions; o.over: draw wedges beyond 1 sliding off */
export function pie(g, cx, cy, r, fracs, cols, { k = 1, out = 0, labels = null, lsize = 26 } = {}) {
  let a0 = -Math.PI / 2; g.lineWidth = 6; g.strokeStyle = C.ink; g.lineJoin = "round";
  fracs.forEach((f, i) => {
    const kk = clamp(k * fracs.length - i); if (kk <= 0) return; const sweep = f * Math.PI * 2 * E.o3(kk), mid = a0 + sweep / 2, extra = a0 >= -Math.PI / 2 + Math.PI * 2 - 1e-3 ? out : 0;
    const ox = Math.cos(mid) * extra, oy = Math.sin(mid) * extra;
    g.fillStyle = cols[i % cols.length]; g.beginPath(); g.moveTo(cx + ox, cy + oy); g.arc(cx + ox, cy + oy, r, a0, a0 + sweep); g.closePath(); g.fill(); g.stroke();
    if (labels && kk >= 1) { const lr = r * 0.62; text(g, labels[i], cx + ox + Math.cos(mid) * lr, cy + oy + Math.sin(mid) * lr, lsize, { color: C.ink, maxW: r * 0.7 }); }
    a0 += f * Math.PI * 2;
  });
}
/** image inside a card, cropped (sx,sy,sw,sh in source px) */
export function photo(g, img, x, y, w, h, src, o = {}) {
  card(g, x - 8, y - 8, w + 16, h + 16, { sh: o.sh ?? 12, r: 12 });
  if (img && img.complete && img.naturalWidth) { g.save(); rr(g, x, y, w, h, 6); g.clip(); const [sx, sy, sw, sh] = src || [0, 0, img.naturalWidth, img.naturalHeight]; g.drawImage(img, sx, sy, sw, sh, x, y, w, h); g.restore(); }
  else { g.fillStyle = C.lgreen; g.fillRect(x, y, w, h); }
}
/** a label tag (honesty captions) */
export function tag(g, label, x, y, { size = 22, fill = C.ink, color = C.card, align = "left", alpha = 1 } = {}) {
  if (alpha <= 0) return; g.save(); g.globalAlpha *= alpha; const w = measure(g, label, size) + 28, h = size + 18, X = align === "left" ? x : align === "right" ? x - w : x - w / 2; rr(g, X, y, w, h, 6); g.fillStyle = fill; g.fill(); text(g, label, X + 14, y + h / 2 + 1, size, { color, align: "left" }); g.restore(); return w;
}

/** word that slams in from big, with a smear: returns nothing; lt = time since slam start */
export function slamWord(g, word, cx, cy, size, lt, { color = C.ink, stroke = C.card, sw = 0, drop = 8, from = 3.2, dur = 0.2, rot = 0, f = FD, dropc = C.ink } = {}) {
  if (lt < 0) return; const u = clamp(lt / dur), sc = u < 1 ? logz(from, u) : 1 + 0.05 * Math.exp(-(lt - dur) * 12) * Math.cos((lt - dur) * 36);
  withT(g, cx, cy, rot * (1 - u), sc, () => { text(g, word, 0, 0, size, { color, stroke: sw ? stroke : null, sw, drop, dropc, f }); }, clamp(u * 3));
}
/** words that rise in one by one (centred line), times = start time per word */
export function riseLine(g, words, cx, cy, size, t, times, { color = C.ink, gap = 0.28, hi = {}, f = FD, stroke = null, sw = 0, drop = 0 } = {}) {
  g.font = font(size, f); const sp = g.measureText(" ").width; const ws = words.map((w) => g.measureText(w).width);
  const shown = words.map((w, i) => clamp((t - times[i]) / 0.18)); const tot = ws.reduce((a, w, i) => a + (shown[i] > 0 ? (w + sp) * E.o3(shown[i]) : 0), 0) - sp;
  let x = cx - tot / 2;
  words.forEach((w, i) => { const k = shown[i]; if (k <= 0) return; const e = E.out(k); g.save(); g.globalAlpha = clamp(k * 2); text(g, w, x + ws[i] / 2, cy + (1 - e) * size * 0.5, size, { color: hi[w] || color, f, stroke, sw, drop }); g.restore(); x += (ws[i] + sp) * E.o3(k); });
}

/** drifting paper flecks and ragi grains: depth layers, pure function of t (seed per shot) */
export function ambient(g, t, seed = 1, { n = 22, color = "rgba(36,23,38,.35)" } = {}) {
  for (let i = 0; i < n; i++) {
    const d = 0.35 + hash(i, seed) * 0.9, vx = (40 + 160 * d) * (hash(i, seed + 1) > 0.5 ? 1 : -1), vy = -20 - 50 * d;
    const x = ((hash(i, seed + 2) * 2200 + vx * t) % 2200 + 2200) % 2200 - 140, y = ((hash(i, seed + 3) * 1300 + vy * t) % 1300 + 1300) % 1300 - 110, s = 4 + 12 * d, r = t * (1 + hash(i, seed + 4) * 3) + i;
    g.save(); g.translate(x, y); g.rotate(r); g.globalAlpha = 0.25 + 0.45 * d; g.fillStyle = i % 3 === 0 ? C.gold : i % 3 === 1 ? C.card : "#8a6a48"; g.strokeStyle = C.ink; g.lineWidth = 2;
    if (i % 2) { g.beginPath(); g.ellipse(0, 0, s, s * 0.6, 0, 0, 7); g.fill(); g.stroke(); } else { g.fillRect(-s, -s * 0.7, s * 2, s * 1.4); g.strokeRect(-s, -s * 0.7, s * 2, s * 1.4); }
    g.restore();
  }
}
