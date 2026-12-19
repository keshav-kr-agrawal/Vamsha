// Straightening: the page's corners are found, the perspective is undone, and the text tilt is measured.
import test from "node:test"; import assert from "node:assert/strict";
import { findPage, warp, estimateSkew, homography, apply, toGrey, otsu } from "../core/dewarp.mjs";

const inside = (q, x, y) => { let s = 0; for (let i = 0; i < 4; i++) { const [x1, y1] = q[i], [x2, y2] = q[(i + 1) % 4]; s += Math.sign((x2 - x1) * (y - y1) - (y2 - y1) * (x - x1)); } return Math.abs(s) === 4; };
function photo(w, h, quad) { // a white page on a dark table
  const g = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) g[y * w + x] = inside(quad, x, y) ? 235 : 40; return g; }
const rgbaOf = (g) => { const o = new Uint8ClampedArray(g.length * 4); g.forEach((v, i) => { o[i * 4] = o[i * 4 + 1] = o[i * 4 + 2] = v; o[i * 4 + 3] = 255; }); return o; };

test("dewarp: the four corners of a page photographed at an angle are found", () => {
  const Q = [[100, 60], [520, 90], [500, 350], [80, 330]]; const p = findPage(photo(600, 400, Q), 600, 400);
  assert.equal(p.ok, true, p.why);
  p.quad.forEach((c, i) => assert.ok(Math.hypot(c[0] - Q[i][0], c[1] - Q[i][1]) < 6, `corner ${i}: ${c} vs ${Q[i]}`));
});
test("dewarp: no page, or a page filling the frame, changes nothing and says why", () => {
  const all = new Uint8Array(300 * 200).fill(235); const r = findPage(all, 300, 200); assert.equal(r.ok, false); assert.match(r.why, /fills the frame/);
  const dark = new Uint8Array(300 * 200).fill(30); dark[5] = 200; assert.equal(findPage(dark, 300, 200).ok, false);
});
test("dewarp: the homography maps the output rectangle onto the quad, and the warp makes an upright page", () => {
  const Q = [[100, 60], [520, 90], [500, 350], [80, 330]]; const H = homography([[0, 0], [399, 0], [399, 299], [0, 299]], Q);
  [[0, 0], [399, 0], [399, 299], [0, 299]].forEach((p, i) => { const [u, v] = apply(H, ...p); assert.ok(Math.hypot(u - Q[i][0], v - Q[i][1]) < 1e-6); });
  const out = warp(rgbaOf(photo(600, 400, Q)), 600, 400, Q);
  assert.ok(out.w > 400 && out.h > 250); const g = toGrey(out.rgba, out.w, out.h);
  const dark = g.filter((v) => v < 100).length / g.length; assert.ok(dark < 0.02, `table left in the output: ${dark}`);
});
test("dewarp: a 4° tilt of the text lines is measured within half a degree; straight text reads as 0", () => {
  const w = 800, h = 600; const lines = (deg) => { const g = new Uint8Array(w * h).fill(240); const t = Math.tan((deg * Math.PI) / 180);
    for (let c = 60; c < 560; c += 30) for (let x = 60; x < 740; x++) { if ((x / 7 | 0) % 3 === 2) continue; for (let d = 0; d < 4; d++) { const y = Math.round(c + x * t) + d; if (y >= 0 && y < h) g[y * w + x] = 20; } } return g; };
  const s = estimateSkew(lines(4), w, h); assert.ok(Math.abs(s.angle - 4) <= 0.5, `measured ${s.angle}`);
  assert.equal(estimateSkew(lines(0), w, h).angle, 0);
  assert.ok(otsu(lines(0)) >= 20 && otsu(lines(0)) < 240, "Otsu splits ink (≤ t) from paper");
});
