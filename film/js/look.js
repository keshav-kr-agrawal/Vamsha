// The film look, laid over every frame (3D and 2D alike, so they match): a light paper vignette, a moving film grain,
// a scene grade (warm golden hour in the field and village, cool daylight in the bank) and, in the open-air scenes,
// faint light shafts and drifting dust. Everything is drawn source-over at low alpha, so it reads the same over the
// WebGL canvas and over painted plates, and it never darkens the light theme. Pure function of t.
import { hash, clamp } from "./core.js";

let vig = null, grain = null, grainPat = null, plates = new Map();
function vignette() {
  if (vig) return vig;
  vig = document.createElement("canvas"); vig.width = 480; vig.height = 270; const c = vig.getContext("2d");
  const gr = c.createRadialGradient(240, 125, 70, 240, 135, 300);
  gr.addColorStop(0, "rgba(140,100,60,0)"); gr.addColorStop(0.5, "rgba(140,100,60,0.02)"); gr.addColorStop(1, "rgba(120,84,48,0.2)");
  c.fillStyle = gr; c.fillRect(0, 0, 480, 270); return vig;
}
function grainTile() {
  if (grain) return grain;
  grain = document.createElement("canvas"); grain.width = grain.height = 256; const c = grain.getContext("2d");
  for (let i = 0; i < 2200; i++) { const x = hash(i, 21) * 256, y = hash(i, 22) * 256, d = hash(i, 23); c.fillStyle = d > 0.55 ? "rgba(255,255,255,.5)" : "rgba(70,45,30,.42)"; c.fillRect(x, y, 1 + (d > 0.9 ? 1 : 0), 1 + (d > 0.95 ? 1 : 0)); }
  return grain;
}
/** grade: "warm" | "cool" | "soft" | null; air: light shafts + dust (open-air scenes) */
export function filmLook(g, t, { grade = null, air = 0, vigK = 1, reduced = false } = {}) {
  g.save();
  if (grade === "warm") {
    const gr = g.createLinearGradient(0, 0, 1920, 1080); gr.addColorStop(0, "rgba(255,196,120,0.16)"); gr.addColorStop(0.55, "rgba(255,190,120,0.06)"); gr.addColorStop(1, "rgba(255,170,100,0.10)");
    g.fillStyle = gr; g.fillRect(0, 0, 1920, 1080);
  } else if (grade === "soft") { g.fillStyle = "rgba(255,214,160,0.06)"; g.fillRect(0, 0, 1920, 1080); }
  else if (grade === "cool") {
    const gr = g.createLinearGradient(0, 0, 0, 1080); gr.addColorStop(0, "rgba(190,220,240,0.14)"); gr.addColorStop(1, "rgba(200,225,235,0.05)");
    g.fillStyle = gr; g.fillRect(0, 0, 1920, 1080);
  }
  if (air > 0) {
    // light shafts from the upper left, swaying very slowly
    for (let i = 0; i < 5; i++) {
      const sway = Math.sin(t * 0.21 + i * 1.7) * 40, x0 = -260 + i * 300 + sway, w0 = 70 + hash(i, 31) * 90, w1 = w0 * 3.2, a = (0.035 + 0.035 * hash(i, 32)) * air * (0.75 + 0.25 * Math.sin(t * 0.37 + i));
      const gr = g.createLinearGradient(x0, 0, x0 + 700, 1080); gr.addColorStop(0, `rgba(255,244,214,${a * 1.6})`); gr.addColorStop(1, "rgba(255,244,214,0)");
      g.fillStyle = gr; g.beginPath(); g.moveTo(x0, -20); g.lineTo(x0 + w0, -20); g.lineTo(x0 + w0 + 760 + w1, 1100); g.lineTo(x0 + 760, 1100); g.closePath(); g.fill();
    }
    // dust motes: soft warm specks drifting up and across, three depth planes
    const n = reduced ? 14 : 34;
    for (let i = 0; i < n; i++) {
      const d = 0.3 + hash(i, 41) * 0.7, x = ((hash(i, 42) * 2100 + t * (8 + 26 * d)) % 2100 + 2100) % 2100 - 90, y = ((hash(i, 43) * 1180 - t * (6 + 14 * d) + Math.sin(t * 0.6 + i) * 10) % 1180 + 1180) % 1180 - 50;
      const r = 1.6 + d * 3.6, a = air * (0.18 + 0.32 * d) * (0.6 + 0.4 * Math.sin(t * 1.3 + i * 2.1));
      g.fillStyle = `rgba(255,246,222,${a.toFixed(3)})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
      if (d > 0.75) { g.fillStyle = `rgba(255,246,222,${(a * 0.25).toFixed(3)})`; g.beginPath(); g.arc(x, y, r * 2.6, 0, 7); g.fill(); }
    }
  }
  // paper vignette
  if (vigK > 0) { g.globalAlpha = vigK; g.drawImage(vignette(), 0, 0, 1920, 1080); g.globalAlpha = 1; }
  // film grain: a fixed tile that jumps 12 times a second (static under reduced motion)
  const gt = grainTile(); if (!grainPat) grainPat = g.createPattern(gt, "repeat");
  const f = reduced ? 0 : Math.floor(t * 12), ox = Math.floor(hash(f, 51) * 256), oy = Math.floor(hash(f, 52) * 256);
  g.globalAlpha = 0.22; g.translate(-ox, -oy); g.scale(2, 2); g.fillStyle = grainPat; g.fillRect(0, 0, (1920 + 512) / 2, (1080 + 512) / 2);
  g.restore();
}

// ---- out-of-focus background plates for the 2D shots: soft blurred paper shapes behind the cards, drifting slowly
// so the flat cards sit in a lit, layered space (a shallow depth of field), plus a soft pool of light behind the subject.
function shade(hex, k, to) { const n = parseInt(hex.slice(1), 16), r = n >> 16, gg = (n >> 8) & 255, b = n & 255, [R, G, B] = to; return `rgb(${Math.round(r + (R - r) * k)},${Math.round(gg + (G - gg) * k)},${Math.round(b + (B - b) * k)})`; }
function plate(color, seed) {
  const key = color + seed; if (plates.has(key)) return plates.get(key);
  const cv = document.createElement("canvas"); cv.width = 640; cv.height = 360; const c = cv.getContext("2d");
  c.filter = "blur(9px)";
  for (let i = 0; i < 9; i++) {
    const x = hash(i, seed) * 700 - 30, y = hash(i, seed + 1) * 400 - 20, w = 70 + hash(i, seed + 2) * 150, h = w * (0.6 + hash(i, seed + 3) * 0.7), dark = hash(i, seed + 4) > 0.45;
    c.fillStyle = dark ? shade(color, 0.07, [36, 23, 38]) : shade(color, 0.45, [255, 252, 244]);
    c.save(); c.translate(x, y); c.rotate((hash(i, seed + 5) - 0.5) * 0.4);
    if (i % 3 === 0) { c.beginPath(); c.arc(0, 0, w * 0.5, 0, 7); c.fill(); } else { c.beginPath(); c.roundRect ? c.roundRect(-w / 2, -h / 2, w, h, 14) : c.rect(-w / 2, -h / 2, w, h); c.fill(); }
    c.restore();
  }
  c.filter = "none";
  plates.set(key, cv); return cv;
}
/** draw the soft plate (call after the paper fill, before the cards). k: strength 0..1 */
export function depthPlate(g, color, t, { seed = 3, k = 1, light = [960, 470] } = {}) {
  const p = plate(color, seed), dx = Math.sin(t * 0.13 + seed) * 36 - 60, dy = Math.cos(t * 0.11 + seed) * 18 - 40;
  g.save(); g.globalAlpha = 0.85 * k; g.drawImage(p, dx, dy, 2040, 1148); g.globalAlpha = 1;
  const gr = g.createRadialGradient(light[0], light[1], 40, light[0], light[1], 900); gr.addColorStop(0, "rgba(255,253,246,0.55)"); gr.addColorStop(0.6, "rgba(255,253,246,0.12)"); gr.addColorStop(1, "rgba(255,253,246,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 1920, 1080); g.restore();
}
void clamp;
