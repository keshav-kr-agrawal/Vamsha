// Straightening a photographed page before it is read: find the page's four corners, undo the perspective, then
// undo any remaining tilt of the text lines. Plain JavaScript on pixel arrays (no OpenCV), so it runs in the
// browser and is testable in Node. A clean-up for reading only: the original photo stays the record, and when the
// page cannot be found with confidence nothing is changed and the desk says so.
// A curled page (a bent spine, a folded deed) is not flattened by a four-corner warp; that stays a limit.

// Grey levels from RGBA (Rec. 601 weights).
export function toGrey(rgba, w, h) {
  const g = new Uint8Array(w * h);
  for (let i = 0, j = 0; j < g.length; i += 4, j++) g[j] = (rgba[i] * 77 + rgba[i + 1] * 150 + rgba[i + 2] * 29) >> 8;
  return g;
}
// Otsu's threshold: the grey level that best splits paper from background (or ink from paper).
export function otsu(grey) {
  const hist = new Array(256).fill(0); for (const v of grey) hist[v]++;
  const n = grey.length; let sum = 0; for (let i = 0; i < 256; i++) sum += i * hist[i];
  let sB = 0, wB = 0, best = 0, t = 127;
  for (let i = 0; i < 256; i++) {
    wB += hist[i]; if (!wB) continue; const wF = n - wB; if (!wF) break;
    sB += i * hist[i]; const mB = sB / wB, mF = (sum - sB) / wF; const between = wB * wF * (mB - mF) ** 2;
    if (between > best) { best = between; t = i; }
  }
  return t;
}
// Nearest-neighbour shrink so the corner search stays fast on a 12-megapixel photo.
export function shrink(grey, w, h, maxSide = 400) {
  const f = Math.max(1, Math.max(w, h) / maxSide); const sw = Math.round(w / f), sh = Math.round(h / f); const out = new Uint8Array(sw * sh);
  for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) out[y * sw + x] = grey[Math.min(h - 1, Math.round(y * f)) * w + Math.min(w - 1, Math.round(x * f))];
  return { grey: out, w: sw, h: sh, f };
}

// The page: the largest bright region that does not cover the whole frame. Corners by the extreme-sum trick
// (top-left has the smallest x+y, bottom-right the largest, and so on). Returns null when unsure.
export function findPage(grey, w, h) {
  const s = shrink(grey, w, h); const t = otsu(s.grey); const N = s.w * s.h;
  const lab = new Int32Array(N).fill(-1); let best = null;
  for (let start = 0; start < N; start++) {
    if (lab[start] !== -1 || s.grey[start] <= t) continue;
    const stack = [start]; lab[start] = start; let area = 0, tl = null, tr = null, br = null, bl = null, edge = false;
    while (stack.length) {
      const p = stack.pop(); area++; const x = p % s.w, y = (p / s.w) | 0;
      if (x === 0 || y === 0 || x === s.w - 1 || y === s.h - 1) edge = true;
      if (!tl || x + y < tl[0] + tl[1]) tl = [x, y]; if (!br || x + y > br[0] + br[1]) br = [x, y];
      if (!tr || x - y > tr[0] - tr[1]) tr = [x, y]; if (!bl || x - y < bl[0] - bl[1]) bl = [x, y];
      for (const q of [p - 1, p + 1, p - s.w, p + s.w]) {
        if (q < 0 || q >= N || lab[q] !== -1 || s.grey[q] <= t) continue;
        if ((q === p - 1 && x === 0) || (q === p + 1 && x === s.w - 1)) continue;
        lab[q] = start; stack.push(q);
      }
    }
    if (!best || area > best.area) best = { area, quad: [tl, tr, br, bl], edge };
  }
  if (!best) return null;
  const frac = best.area / N; const qa = quadArea(best.quad);
  const why = frac < 0.2 ? "no page-sized bright region (the page may fill the frame or blend with the table)"
    : frac > 0.97 ? "the page fills the frame; no perspective to undo"
    : qa / best.area < 0.85 || qa / best.area > 1.15 ? "the bright region is not four-cornered (a curl, a hand or a fold over the page)"
    : null;
  return { ok: !why, why, quad: best.quad.map(([x, y]) => [x * s.f, y * s.f]), fraction: frac };
}
export function quadArea(q) { let a = 0; for (let i = 0; i < 4; i++) { const [x1, y1] = q[i], [x2, y2] = q[(i + 1) % 4]; a += x1 * y2 - x2 * y1; } return Math.abs(a) / 2; }

// Homography mapping the output rectangle's corners onto the page quad (so each output pixel samples the photo).
export function homography(from, to) {
  const A = [], b = [];
  for (let i = 0; i < 4; i++) {
    const [x, y] = from[i], [u, v] = to[i];
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u);
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v);
  }
  for (let c = 0; c < 8; c++) { // Gaussian elimination with partial pivoting
    let piv = c; for (let r = c + 1; r < 8; r++) if (Math.abs(A[r][c]) > Math.abs(A[piv][c])) piv = r;
    [A[c], A[piv]] = [A[piv], A[c]]; [b[c], b[piv]] = [b[piv], b[c]];
    if (Math.abs(A[c][c]) < 1e-12) return null;
    for (let r = 0; r < 8; r++) { if (r === c) continue; const k = A[r][c] / A[c][c]; for (let j = c; j < 8; j++) A[r][j] -= k * A[c][j]; b[r] -= k * b[c]; }
  }
  return [...b.map((v, i) => v / A[i][i]), 1];
}
export const apply = (H, x, y) => { const d = H[6] * x + H[7] * y + 1; return [(H[0] * x + H[1] * y + H[2]) / d, (H[3] * x + H[4] * y + H[5]) / d]; };

// Warp RGBA pixels: the page quad becomes an upright rectangle of the page's own proportions (bilinear sampling).
export function warp(rgba, w, h, quad, { maxSide = 2400 } = {}) {
  const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  let W = Math.max(d(quad[0], quad[1]), d(quad[3], quad[2])), Hh = Math.max(d(quad[0], quad[3]), d(quad[1], quad[2]));
  const k = Math.min(1, maxSide / Math.max(W, Hh)); W = Math.round(W * k); Hh = Math.round(Hh * k);
  const H = homography([[0, 0], [W - 1, 0], [W - 1, Hh - 1], [0, Hh - 1]], quad); if (!H) return null;
  const out = new Uint8ClampedArray(W * Hh * 4);
  for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) {
    const [sx, sy] = apply(H, x, y); const x0 = Math.floor(sx), y0 = Math.floor(sy); const o = (y * W + x) * 4;
    if (x0 < 0 || y0 < 0 || x0 >= w - 1 || y0 >= h - 1) { out[o] = out[o + 1] = out[o + 2] = 255; out[o + 3] = 255; continue; }
    const fx = sx - x0, fy = sy - y0; const i00 = (y0 * w + x0) * 4, i10 = i00 + 4, i01 = i00 + w * 4, i11 = i01 + 4;
    for (let c = 0; c < 3; c++) out[o + c] = (rgba[i00 + c] * (1 - fx) + rgba[i10 + c] * fx) * (1 - fy) + (rgba[i01 + c] * (1 - fx) + rgba[i11 + c] * fx) * fy;
    out[o + 3] = 255;
  }
  return { rgba: out, w: W, h: Hh };
}

// The tilt of the text lines, in degrees: the angle whose row profile of ink is sharpest (projection profile).
export function estimateSkew(grey, w, h, { range = 8, step = 0.25 } = {}) {
  const s = shrink(grey, w, h, 800); const t = otsu(s.grey); const pts = [];
  for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) if (s.grey[y * s.w + x] <= t) pts.push(x, y); // Otsu splits at "≤ t"
  if (pts.length < 200) return { angle: 0, confident: false };
  const stride = Math.max(2, Math.floor(pts.length / 2 / 40000) * 2);
  let best = { angle: 0, score: -1 }, zero = 0;
  for (let a = -range; a <= range + 1e-9; a += step) {
    const r = (a * Math.PI) / 180, sn = Math.sin(r), cs = Math.cos(r); const rows = new Map();
    for (let i = 0; i < pts.length; i += stride) { const k = Math.round(pts[i + 1] * cs - pts[i] * sn); rows.set(k, (rows.get(k) || 0) + 1); }
    let sc = 0; for (const v of rows.values()) sc += v * v;
    if (Math.abs(a) < 1e-9) zero = sc; if (sc > best.score) best = { angle: a, score: sc };
  }
  return { angle: Math.round(best.angle * 100) / 100, confident: best.score > zero * 1.05 || Math.abs(best.angle) < 1e-9 };
}
