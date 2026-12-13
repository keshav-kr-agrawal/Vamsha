// The film, shot by shot, re-directed in the Ricks Clips grammar: 58 shots over 170 s (about 2.9 s each), cut on the
// story beats of the voice, one idea and one eased camera move per shot, graphics that arrive softly and then hold.
// Every shot is { a, b, gl?(t,lt,u) -> 3D spec, bg?(g,t,lt,u), fg?(g,t,lt,u), cap, tin, sim }.
// tin: undefined = hard cut, "dis" = 0.22 s cross-dissolve (change of place or time), "whip" = carries a scene change
// (three in the film). All drawing is a pure function of t. Rules: DIRECTION.md.
import { TL, W, clamp, lerp, prog, mix3, E, hash, noise1 } from "./core.js";
import { depthPlate } from "./look.js";
import { kaShape, mapPaper, route, curve, pin, mapTag, PLACE } from "./map.js";
import { C, FD, FB, W0, H0, rr, withT, card, text, measure, paperBG, dotsBG, stampMark, stampAnim, stampTool, reels, pahani, povArm, phone, appHeader, bubble, icon, chip, pie, photo, tag } from "./g2d.js";

export const SHOTS = [], LAYERS = [], CUES = [], HITS = [];
// the shot being drawn: an arrival timed on the cut itself starts already half-way in (we cut onto motion, so no
// shot opens on an empty plate)
let curA = -1;
const shot = (a, b, o) => { if (o.fg) { const fg = o.fg; o.fg = (g, t, lt, u) => { curA = a; fg(g, t, lt, u); curA = -1; }; } SHOTS.push({ a, b, ...o }); };
const layer = (a, b, draw) => LAYERS.push({ a, b, draw });
export const cue = (t, type, gain = 1, p = {}) => CUES.push({ t, type, gain, ...p });
export const IMGS = { heir: "img/app-heir.jpg", ready: "img/app-ready.jpg", refused: "img/app-refused.jpg" };
export const img = {};
export function loadImages() { return Promise.all(Object.entries(IMGS).map(([k, src]) => new Promise((res) => { const im = new Image(); im.onload = im.onerror = () => res(); im.src = src; img[k] = im; }))); }

// ---------- camera and motion helpers
const T = (w, after) => W(w, after);
const EC = E.cam;
// 3D camera from two keys, travelled on the soft camera curve, with a slow handheld breath
const cam = (u, p0, p1, l0, l1, f0 = 38, f1 = f0, r0 = 0, r1 = r0, t = 0) => {
  const e = EC(u), b = 0.012;
  return { p: [lerp(p0[0], p1[0], e) + noise1(t * 0.5, 1) * b, lerp(p0[1], p1[1], e) + noise1(t * 0.45, 2) * b, lerp(p0[2], p1[2], e)], l: mix3(l0, l1, e), fov: lerp(f0, f1, e), roll: lerp(r0, r1, e) };
};
// 2D camera around the frame centre
const cam2 = (g, { z = 1, x = 0, y = 0, r = 0 }, fn) => { g.save(); g.translate(960 + x, 540 + y); if (r) g.rotate(r); g.scale(z, z); g.translate(-960, -540); fn(); g.restore(); };
// one eased move over the whole shot: push (zoom), plus an optional slow pan
const mv = (u, z0 = 1, z1 = 1.05, x0 = 0, x1 = 0, y0 = 0, y1 = 0) => { const e = EC(u); return { z: lerp(z0, z1, e), x: lerp(x0, x1, e), y: lerp(y0, y1, e), r: 0 }; };
// soft arrival: fade + rise + a small eased scale, 0.5 s by default; returns k
function enter(g, t, t0, cx, cy, fn, { d = 0.5, dy = 26, dx = 0, rot = 0, s0 = 0.96 } = {}) {
  let k = prog(t, t0, t0 + d); if (curA >= 0 && Math.abs(t0 - curA) < 0.15 && t >= curA - 1e-6) k = 0.45 + 0.55 * k; if (k <= 0) return 0;
  const e = E.out(k); withT(g, cx + (1 - e) * dx, cy + (1 - e) * dy, rot, lerp(s0, 1, E.pop(k)), fn, clamp(k * 2.2)); return k;
}
const ar = (t, t0, d = 0.5) => E.out(prog(t, t0, t0 + d));
// paper plate with an out-of-focus layered background and a soft pool of light (a shallow depth of field)
let plateSeed = 3;
const bgPaper = (color = C.paper, o = {}) => { const seed = (plateSeed += 7); return (g, t) => { paperBG(g, color); depthPlate(g, color, t, { seed, ...o }); }; };
const bgDots = (color, dc, drift = 6) => (g, t) => { paperBG(g, color); dotsBG(g, dc, 54, 3.5, -t * drift, 0); };
// a stamp that lands at time a (soft, see stampAnim) and stays
function stampAt(g, t, a, label, cx, cy, o = {}) { const st = stampAnim(t, a); if (st.on) stampMark(g, label, cx, cy, { ...o, sc: (o.sc || 1) * st.sc, alpha: st.alpha }); }

const HOME = [22.5, 0, 6.9], CAFE = [5.1, 0, 7.2], FIN = [-3.3, 0, 6.6];
const BANKM = [97.6, 4.0], BANKO = [97.6, 0.8];
const FX = -300; // the ragi field origin x
void HOME;

// ---------- persistent honesty label (the hook)
layer(0.0, 9.45, (g, t) => { const k = (1 - ar(t, 9.1, 0.35)); withT(g, 40, 36, 0, 1, () => tag(g, "SYNTHETIC FAMILY AND RECORDS", 0, 0, { size: 20, fill: C.ink }), k); });

// ---------- shared drawings
function mark(g, cx, cy, s, { word = true, wordColor = C.ink } = {}) {
  withT(g, cx, cy, 0, s, () => { card(g, -80, -80, 160, 160, { fill: C.green, sh: 8, r: 26, stroke: C.ink }); text(g, "ವ", 0, 8, 120, { f: FB, weight: "800", color: C.card }); if (word) text(g, "VAMSHA", 130, 6, 150, { align: "left", color: wordColor }); });
}
function counterCard(g, t, cx, cy, sc, locks, { k = 1 } = {}) {
  const L = locks[locks.length - 1], d = t - L; if (d > 0) sc *= 1 + 0.022 * Math.exp(-d * 7) * Math.sin(d * 15 + 0.3);
  withT(g, cx, cy, 0, sc, () => { card(g, -560, -150, 1120, 300, { fill: C.card, sh: 12, r: 18 }); reels(g, "48,00,000", 0, 6, 200, t, locks, { color: C.ink, spin: 18 }); }, k);
}
function nameCard(g, t, t0, x, y, name, role, roleColor = C.violet) {
  enter(g, t, t0, x, y, () => { const w = Math.max(measure(g, name, 64), measure(g, role, 28)) + 80; card(g, -40, -78, w, 156, { fill: C.card, sh: 8 }); text(g, name, 0, -20, 64, { align: "left" }); text(g, role, 0, 42, 28, { align: "left", color: roleColor }); }, { dx: -30, dy: 0 });
}

// =====================================================================================================
// SCENE 1 · THE HOOK (0 - 11.5): six readable events. The count, the dead owner's name, the bank, his face, the mark.
// =====================================================================================================
const s1 = { forty: T("Forty-eight", 0), lakh: T("lakh", 0), dead: T("dead", 0), karn: T("Karnataka's", 0), on: T("on", 4), paper: T("paper", 4), and: T("and", 5.5), cannot: T("cannot", 6), borrow: T("borrow", 6), rupee: T("rupee", 6), vamsha: T("Vamsha", 9), fixes: T("fixes", 9), that: T("that", 10) };
const LOCKS = [0.95, 1.05, 1.15, 1.25, 1.35, 1.48, s1.lakh];
// 1 · crane over 48 lakh houses (one house = 1,000 owners) while the count locks on "lakh", then a beat of air
shot(0, s1.karn, {
  cap: false,
  gl(t, lt, u) { return { set: "dots", fogNear: 260, fogFar: 700, dots: lerp(0.35, 1, E.o3(prog(t, 0, s1.lakh + 0.25))), cam: cam(u, [-712, 36, 42], [-772, 205, 56], [-710, 0, 6], [-772, 0, -10], 42, 42, 0.02, 0, t) }; },
  fg(g, t, lt, u) {
    cam2(g, mv(u, 1.0, 1.03), () => {
      counterCard(g, t, 690, 330, 0.78, LOCKS);
      enter(g, t, s1.dead, 690, 520, () => { card(g, -520, -40, 1040, 80, { fill: C.ink, sh: 0, r: 12 }); text(g, "DEAD OWNERS STILL ON KARNATAKA'S LAND RECORDS", 0, 2, 32, { color: C.card, maxW: 960 }); }, { d: 0.55 });
    });
    enter(g, t, 0.3, 40, 990, () => tag(g, "1 HOUSE = 1,000 OWNERS · STYLISED MAP", 0, 0, { size: 22, fill: C.green }), { dy: 0 });
    enter(g, t, s1.lakh + 0.4, 1880, 990, () => tag(g, "SOURCE: IIHS, 2025 · VILLAGE OFFICERS' COUNT", 0, 0, { size: 20, align: "right" }), { dy: 0 });
  },
});
cue(0.0, "riser", 0.35, { dur: 1.6 }); LOCKS.forEach((x, i) => cue(x, "tick", 0.22, { f: 700 + i * 50 })); cue(s1.lakh, "thump", 0.55);
// 2 · the record: the dead man's name, pushed in slowly over a soft field
shot(s1.karn, s1.and, {
  gl(t, lt, u) { return { set: "field", blur: 3, cam: cam(u, [FX + 1.6, 1.15, 15], [FX + 1.2, 1.1, 13.4], [FX, 0.7, 4], [FX, 0.75, 4], 44, 42, 0, 0, t) }; },
  fg(g, t, lt, u) {
    cam2(g, mv(u, 1.0, 1.07, 0, 0, 0, -16), () => {
      enter(g, t, s1.karn + 0.02, 960, 490, () => {
        pahani(g, -540, -310, 1080, 620, { hl: 2, hlk: E.io(prog(t, s1.on, s1.on + 0.5)) });
        enter(g, t, s1.paper, 590, 124, () => icon(g, "headstone", 0, 0, 92), { d: 0.45, dy: 14 });
      }, { d: 0.6, dy: 70, rot: -0.02, s0: 0.98 });
    });
  },
});
cue(s1.karn + 0.02, "paper", 0.5);
// 3 · the bank: over Mahesh's shoulder, the officer slowly shakes his head
shot(s1.and, s1.rupee, {
  sim: "SIMULATED BANK",
  gl(t, lt, u) { const no = t > s1.cannot; return { set: "bank", cam: cam(u, [98.95, 1.95, 6.9], [98.75, 1.9, 6.3], [97.15, 1.3, 0.9], [97.2, 1.32, 0.9], 38, 35, 0, 0, t), cast: [["mahesh", BANKM[0], BANKM[1], Math.PI, t < s1.borrow ? "slide" : "idle", "worried", 0, "paper"], ["officer", BANKO[0], BANKO[1], 0, no && t < s1.rupee - 0.2 ? "headshake" : "idle", no ? "sad" : "neutral"]] }; },
});
// 4 · his face falls
shot(s1.rupee, s1.vamsha, {
  sim: "SIMULATED BANK",
  gl(t, lt, u) { const f = t > s1.rupee + 0.35; return { set: "bank", cam: cam(u, [98.3, 1.6, 2.35], [98.2, 1.57, 2.62], [97.6, 1.5, 4.0], [97.6, 1.5, 4.0], 42, 33, 0, 0, t), cast: [["mahesh", BANKM[0], BANKM[1], Math.PI, "idle", f ? "sad" : "worried", 0, "paper"]] }; },
});
// 5 · the mark: Vamsha fixes that (the record's owner becomes the heirs)
shot(s1.vamsha, T("Meet", 10), {
  cap: false, bg: bgPaper(C.paper),
  fg(g, t, lt, u) {
    cam2(g, mv(u, 1.0, 1.04), () => {
      g.fillStyle = C.lgreen; g.beginPath(); g.arc(960, 470, 470 * lerp(0.55, 1, E.out(prog(lt, 0, 0.7))), 0, 7); g.fill();
      enter(g, t, s1.vamsha, 505, 400, () => mark(g, 0, 0, 1.2), { d: 0.6, s0: 0.9, dy: 10 });
      enter(g, t, s1.fixes - 0.15, 960, 690, () => {
        card(g, -460, -58, 920, 116, { fill: C.card, sh: 8 }); text(g, "ಖಾತೆದಾರರು · OWNER", -420, 0, 30, { f: FB, weight: "800", align: "left", color: C.violet });
        const nn = t > s1.that, st = E.io(prog(t, s1.fixes + 0.1, s1.fixes + 0.45)), sw = measure(g, "RAMAIAH", 48);
        if (!nn) { text(g, "RAMAIAH", 60, 2, 48, { align: "left" }); if (st > 0) { g.strokeStyle = C.red; g.lineWidth = 7; g.lineCap = "round"; g.beginPath(); g.moveTo(52, 2); g.lineTo(52 + (sw + 16) * st, 0); g.stroke(); } }
        else withT(g, 60, 2, 0, 1, () => text(g, "THE HEIRS", 0, 0, 48, { align: "left", color: C.green }), ar(t, s1.that, 0.35));
      }, { d: 0.5 });
    });
  },
});
cue(s1.vamsha + 0.05, "chime", 0.55); cue(s1.that, "swipe", 0.25);

// =====================================================================================================
// SCENE 2 · MAHESH (11.5 - 23.6)
// =====================================================================================================
const s2 = { meet: T("Meet", 11), mahesh: T("Mahesh", 11), same: T("the", 13.9), forty: T("forty", 14), years: T("years", 15), yet: T("yet", 15.5), bank: T("bank", 16), officer: T("officer", 17), finds: T("finds", 17), a: T("a", 18.4), mans: T("man's", 18.5), should: T("should", 20), and: T("and", 20.8), money: T("moneylender", 21) };
// 6 · meet Mahesh: he turns from the ragi to us and waves
shot(s2.meet, s2.same, {
  tin: "dis",
  gl(t, lt, u) { const turn = E.io(prog(t, s2.mahesh - 0.1, s2.mahesh + 0.6)), wave = t > s2.mahesh + 0.35 && t < s2.mahesh + 1.6; return { set: "field", cam: cam(u, [FX + 2.4, 1.45, 22.4], [FX + 1.7, 1.5, 21.4], [FX + 0.1, 1.35, 18], [FX, 1.4, 18], 36, 33, 0, 0, t), cast: [["maheshfield", FX, 18, lerp(1.35, 0.3, turn), wave ? "wave" : "idle", turn > 0.5 ? "happy" : "neutral"]] }; },
  fg(g, t) { nameCard(g, t, s2.mahesh, 120, 170, "MAHESH", "FARMER · 3 ACRES OF RAGI", C.green); enter(g, t, s2.mahesh + 0.4, 320, 310, () => chip(g, "ಹೊಸಹಳ್ಳಿ · HOSAHALLI", 0, 0, { size: 26, fill: C.gold, f: FB }), { dy: 12 }); },
});
cue(s2.mahesh, "pop", 0.3);
// 7 · forty years: crane up over the field in golden light, Mahesh walking the bund
shot(s2.same, s2.yet, {
  gl(t, lt, u) { return { set: "field", golden: true, cam: cam(u, [FX + 4, 1.5, 25], [FX + 6, 8, 31], [FX, 1.2, 12], [FX, 0.4, 4], 40, 44, 0, -0.03, t), cast: [["maheshfield", FX, lerp(15.5, 13.6, u), Math.PI, "walk", "neutral"]] }; },
  fg(g, t) { enter(g, t, s2.forty - 0.1, 1540, 230, () => { card(g, -200, -150, 400, 300, { fill: C.card, sh: 10 }); reels(g, "40", 0, -20, 150, t, [s2.forty + 0.2, s2.years], { color: C.ink, spin: 14 }); text(g, "YEARS", 0, 96, 44, { color: C.green }); }); },
});
cue(s2.years, "tick", 0.35, { f: 900 });
// 8 · the bank: Mahesh walks to the counter (whip carries field -> bank)
shot(s2.yet, s2.a, {
  tin: "whip", sim: "SIMULATED BANK",
  gl(t, lt, u) { const z = lerp(9.4, 4.2, E.cam(prog(t, s2.yet, s2.a - 0.25))); return { set: "bank", cam: cam(u, [104.2, 2.5, 12.2], [102.8, 2.0, 10.4], [99, 1.6, 4], [97.8, 1.35, 3], 44, 40, 0.02, 0, t), cast: [["mahesh", 97.4, z, Math.PI, z > 4.3 ? "walkpaper" : "slide", "neutral", 0, "paper"], ["officer", BANKO[0], BANKO[1], 0, t > s2.finds ? "think" : "idle", "neutral"]] }; },
  fg(g, t) { enter(g, t, s2.bank - 0.1, 960, 140, () => chip(g, "THE VILLAGE CO-OP BANK", 0, 0, { size: 32, fill: C.sky }), { dy: -14 }); },
});
// the officer's screen
function bankScreen(g, t, x, y, s, { t0 = 0, hl = 0, mism = 0 } = {}) {
  withT(g, x, y, 0, s, () => {
    card(g, -520, -320, 1040, 640, { fill: C.card, sh: 12 });
    g.fillStyle = "#2a5f4a"; rr(g, -520, -320, 1040, 96, 12); g.fill(); text(g, "LOAN DESK · LAND RECORD CHECK", -480, -270, 36, { align: "left", color: C.card });
    if (hl > 0) { g.strokeStyle = C.gold; g.lineWidth = 10; g.globalAlpha = hl; rr(g, -490, 92, 760 * hl, 150, 16); g.stroke(); g.globalAlpha = 1; }
    const rows = [["APPLICANT", "MAHESH"], ["SURVEY NO", "123/2"], ["OWNER ON RECORD", "RAMAIAH"]];
    rows.forEach(([a, b], i) => { const k = ar(t, t0 + i * 0.18, 0.4); withT(g, -470, -150 + i * 130, 0, 1, () => { text(g, a, 0, 0, 30, { align: "left", color: "#6a5a62" }); text(g, b, 0, 52, 58, { align: "left", color: i === 2 && mism > 0 ? C.red : C.ink }); }, k); });
    if (mism > 0) enter(g, mism, 0, 330, 160, () => { card(g, -150, -60, 300, 120, { fill: C.lred, sh: 6 }); text(g, "≠ APPLICANT", 0, 4, 36, { color: C.red }); }, { d: 0.45, dy: 14 });
  });
}
// 9 · over the officer's shoulder: the dead man's name where Mahesh's should be
shot(s2.a, s2.and, {
  sim: "SIMULATED BANK",
  gl(t, lt, u) { return { set: "bank", blur: 2.5, cam: cam(u, [99.6, 2.0, -0.8], [99.25, 1.95, -0.45], [96.8, 1.4, 4], [97.1, 1.4, 4], 42, 38, 0, 0, t), cast: [["officer", BANKO[0], BANKO[1], 0.35, "think", "neutral"], ["mahesh", BANKM[0], BANKM[1], Math.PI, "idle", "worried", 0, "paper"]] }; },
  fg(g, t, lt, u) { enter(g, t, s2.a, 1320, 450, () => bankScreen(g, t, 0, 0, 0.74, { t0: s2.a + 0.15, hl: E.io(prog(t, s2.mans, s2.mans + 0.45)), mism: t - s2.should }), { d: 0.6, dx: 120, dy: 0, s0: 1 }); },
});
cue(s2.a, "swipe", 0.25); cue(s2.should, "blip", 0.35, { f: 520 });
// 10 · sent to the moneylender: Mahesh walks down the street, the lender waves him over
shot(s2.and, T("Nobody", 22), {
  gl(t, lt, u) { const x = lerp(6.2, 0.6, u); return { set: "village", cam: cam(u, [x + 4.2, 1.75, 15.4], [x + 2.2, 1.65, 13.6], [x - 0.6, 1.2, 7], [x - 2.2, 1.3, 6.6], 40, 37, 0, 0, t), cast: [["mahesh", x, 8.6, -1.3, "walk", "sad", 0, "paper"], ["lender", FIN[0], FIN[2], 0.6, t > s2.money - 0.2 ? "wave" : "present", "happy"]] }; },
  fg(g, t) { enter(g, t, s2.money, 1520, 150, () => { chip(g, "THE MONEYLENDER", 0, 0, { size: 30, fill: C.card }); chip(g, "ಶ್ರೀ ಲಕ್ಷ್ಮಿ ಫೈನಾನ್ಸ್", 0, 72, { size: 28, fill: C.gold, f: FB }); }, { dy: -12 }); },
});

// =====================================================================================================
// SCENE 3 · WHY NOBODY FIXES IT (23.6 - 34.8)
// =====================================================================================================
const s3 = { nobody: T("Nobody", 23), because: T("because", 25), few: T("few", 27), rupees: T("rupees", 27), papers: T("papers", 28), two: T("two", 29.9), and: T("and", 31), far: T("far", 32), in: T("in", 32.9), beng: T("Bengaluru", 33) };
// 11 · nobody starts the fix: Mahesh alone on the café bench, the camera circles slowly
shot(s3.nobody, s3.because, {
  tin: "dis",
  gl(t, lt, u) { const a = lerp(0.45, 0.12, EC(u)); return { set: "village", cam: { p: [CAFE[0] + Math.sin(a) * 4.6, lerp(3.4, 2.9, EC(u)), CAFE[2] + Math.cos(a) * 4.6], l: [CAFE[0], 0.7, CAFE[2]], fov: 36, roll: 0 }, cast: [["mahesh", CAFE[0], CAFE[2], 0.2, "sitslump", "sad", 0, null, 0.52]] }; },
});
// 12 · because the late fee is a few rupees
shot(s3.because, s3.papers, {
  bg: bgPaper(C.lgold),
  fg(g, t, lt, u) {
    cam2(g, mv(u, 1.0, 1.05, 10, -10), () => {
      enter(g, t, s3.because, 800, 470, () => { card(g, -450, -230, 900, 460, { fill: C.card, sh: 12 }); g.fillStyle = C.red; g.beginPath(); g.arc(0, -230, 16, 0, 7); g.fill(); text(g, "NOTICE", 0, -150, 38, { color: C.violet }); text(g, "LATE FEE", 0, -40, 130); text(g, "to update the record", 0, 80, 42, { f: FB, weight: "700", color: "#6a5a62" }); }, { d: 0.6, dy: 50, rot: -0.03 });
      for (let i = 0; i < 3; i++) enter(g, t, s3.few + i * 0.15, 1500, 660 - i * 52, () => withT(g, 0, 0, 0, 1, () => { g.save(); g.scale(1, 0.42); icon(g, "coin", 0, 0, 170); g.restore(); }), { d: 0.4, dy: -50 });
      enter(g, t, s3.rupees + 0.2, 1500, 770, () => chip(g, "A FEW RUPEES", 0, 0, { size: 30, fill: C.card }), { dy: 12 });
    });
  },
});
cue(s3.because, "paper", 0.45); for (let i = 0; i < 3; i++) cue(s3.few + i * 0.15 + 0.3, "coin", 0.3);
// 13 · the papers spell Ramaiah two ways
function nameDoc(g, label, name, diff, k) {
  card(g, -360, -240, 720, 480, { fill: C.card, sh: 10 });
  text(g, label, -320, -180, 30, { align: "left", color: C.violet });
  g.fillStyle = C.ink; g.fillRect(-320, -150, 640, 4);
  text(g, "ಖಾತೆದಾರರು / NAME", -320, -90, 30, { align: "left", f: FB, weight: "700", color: "#6a5a62" });
  g.font = `110px ${FD}`; const full = g.measureText(name).width; let x = -full / 2;
  [...name].forEach((ch, i) => { const w = g.measureText(ch).width; if (diff.includes(i) && k > 0) { g.fillStyle = C.gold; g.globalAlpha = k * 0.8; g.fillRect(x - 2, 4, w + 4, 116); g.globalAlpha = 1; } text(g, ch, x + w / 2, 62, 110, { color: C.ink }); x += w; });
}
shot(s3.papers, s3.and, {
  bg: bgPaper(C.sky),
  fg(g, t, lt, u) {
    const d = ar(t, s3.two, 0.5);
    cam2(g, mv(u, 1.0, 1.06, 0, 0, 0, -10), () => {
      enter(g, t, s3.papers, 560, 420, () => nameDoc(g, "PAPER A", "RAMAIAH", [4, 5, 6], d), { d: 0.6, dx: -70, rot: -0.05 });
      enter(g, t, s3.papers + 0.3, 1360, 540, () => nameDoc(g, "PAPER B", "RAMAYYA", [4, 5, 6], d), { d: 0.6, dx: 70, rot: 0.05 });
      enter(g, t, s3.two + 0.1, 960, 480, () => { g.fillStyle = C.ink; g.beginPath(); g.arc(0, 0, 70, 0, 7); g.fill(); text(g, "≠", 0, 6, 96, { color: C.card }); }, { d: 0.45, dy: 0, s0: 0.8 });
    });
  },
});
cue(s3.papers, "paper", 0.4); cue(s3.two + 0.1, "pop", 0.3);
// 14 · his sister is far away: on a stylised paper map of Karnataka the camera starts on Hosahalli and cranes out
// while the route traces to Bengaluru (tip just ahead of centre, constant width), the pin drops on "away"
const KMAP = { x: 650, y: 150, w: 620, h: 760 }, KP = (p) => [KMAP.x + p[0] * KMAP.w, KMAP.y + p[1] * KMAP.h];
function routeMap(g, t, a, b) {
  const H = KP(PLACE.hosahalli), B = KP(PLACE.bengaluru), e = E.cam(prog(t, a, b + 0.3)), z = lerp(2.1, 1.0, e);
  const cx = lerp(H[0], 960, e), cy = lerp(H[1], 540, e);
  cam2(g, { z, x: -(cx - 960) * z, y: -(cy - 540) * z, r: 0 }, () => {
    kaShape(g, KMAP.x, KMAP.y, KMAP.w, KMAP.h, { fill: "#E4EBCB", lw: 6 / z });
    withT(g, KMAP.x + 0.52 * KMAP.w, KMAP.y + 0.36 * KMAP.h, 0, 1, () => text(g, "KARNATAKA", 0, 0, 30, { color: C.violet, ls: 6 }), ar(t, a + 0.9, 0.5) * 0.85);
    const pts = curve([H, [H[0] + 110, H[1] - 40], [B[0] - 60, B[1] - 90], B], 40);
    route(g, pts, E.io(prog(t, a + 0.25, b - 0.3)), { lw: 9 / z, color: C.red });
    pin(g, t, a + 0.05, H[0], H[1], "ಹೊಸಹಳ್ಳಿ", { color: C.green, side: -1, kn: true, sc: 1.1 / z });
    pin(g, t, b - 0.35, B[0], B[1], "BENGALURU", { color: C.violet, side: 1, sc: 1.1 / z });
  });
}
shot(s3.and, s3.in, {
  bg(g, t) { mapPaper(g, t); },
  fg(g, t, lt, u) { routeMap(g, t, s3.and, s3.in - 0.1); enter(g, t, s3.and + 0.3, 40, 36, () => mapTag(g, 0, 0), { dy: 0 }); },
});
cue(s3.and + 0.05, "pop", 0.2); cue(s3.in - 0.45, "pop", 0.25);
// 15 · Lakshmi in her Bengaluru flat, on the phone
shot(s3.in, T("Vamsha", 34), {
  gl(t, lt, u) { return { set: "flat", cam: cam(u, [200.7, 1.62, 5.9], [200.1, 1.64, 5.0], [198.6, 1.55, 1.8], [198.6, 1.6, 1.8], 38, 35, 0, 0, t), cast: [["lakshmi", 198.6, 1.8, 0.4, "call", "neutral", 0, "phone"]] }; },
  fg(g, t) { nameCard(g, t, s3.in + 0.1, 120, 170, "LAKSHMI", "HIS SISTER · IN BENGALURU"); },
});

// =====================================================================================================
// SCENE 4 · VAMSHA (34.8 - 49.9)
// =====================================================================================================
const s4 = { vamsha: T("Vamsha", 34), case: T("case", 35), speaks: T("speaks", 36), janai: T("JanAI", 37), helper: T("helper", 38), opens: T("opens", 39), plain: T("plain", 40), phone: T("phone", 40.5), gow: T("Gowramma", 41), who: T("who", 42), and: T("and", 44), reads: T("reads", 44), remembers: T("remembers", 45.9), exact: T("exact", 46.5) };
// 16 · a case worker that speaks Kannada
shot(s4.vamsha, s4.janai, {
  tin: "dis", bg: bgPaper(C.paper),
  fg(g, t, lt, u) {
    cam2(g, mv(u, 1.0, 1.04), () => {
      const up = E.io(prog(t, s4.case - 0.1, s4.case + 0.5));
      enter(g, t, s4.vamsha, 0, 0, () => mark(g, 960 - 385 * lerp(1, 0.62, up), lerp(400, 190, up), lerp(1, 0.62, up)), { d: 0.55, dy: 0, s0: 1 });
      enter(g, t, s4.case + 0.25, 960, 360, () => chip(g, "A CASE WORKER", 0, 0, { size: 44, fill: C.lgreen, color: C.green }), { dy: 16 });
      enter(g, t, s4.speaks, 960, 600, () => { bubble(g, -600, -120, 1200, 240, { fill: C.card, tail: "left", sh: 10 }); text(g, "ಪಹಣಿಯಲ್ಲಿ ಯಾರ ಹೆಸರಿದೆ?", 0, -18, 92, { f: FB, weight: "800", maxW: 1100 }); text(g, "“Whose name is on the pahani?”", 0, 70, 36, { f: FB, weight: "700", color: C.green }); }, { d: 0.55, dy: 30 });
    });
  },
});
cue(s4.vamsha + 0.05, "chime", 0.4); cue(s4.speaks, "pop", 0.3);
// 17 · the JanAI Café helper opens it on a plain phone (POV)
function appScreen(g, w, h, t, t0, { answer = null } = {}) {
  appHeader(g, w);
  if (t < t0 + 0.1) { const a = clamp((t0 + 0.1 - t) / 0.15); g.save(); g.globalAlpha = a; bubble(g, 30, 150, 160, 90, { fill: C.lgreen, sh: 4 }); for (let i = 0; i < 3; i++) { g.fillStyle = C.green; g.globalAlpha = a * (0.35 + 0.65 * Math.max(0, Math.sin(t * 5 - i * 0.9))); g.beginPath(); g.arc(78 + i * 32, 195, 10, 0, 7); g.fill(); } g.restore(); }
  enter(g, t, t0, 0, 0, () => { bubble(g, 30, 150, w - 90, 150, { fill: C.lgreen, sh: 5 }); text(g, "ಪಹಣಿಯಲ್ಲಿ ಯಾರ ಹೆಸರಿದೆ?", 50, 225, 40, { f: FB, weight: "800", align: "left", maxW: w - 140 }); }, { dy: 14, s0: 1 });
  if (answer) enter(g, t, answer[1], 0, 0, () => { bubble(g, 70, 340, w - 100, 110, { fill: C.card, sh: 5, tail: "right" }); text(g, answer[0], w - 60, 396, 38, { align: "right", maxW: w - 160 }); }, { dy: 14, s0: 1 });
}
shot(s4.janai, s4.gow, {
  gl(t, lt, u) { return { set: "village", blur: 6, cam: cam(u, [5.8, 1.5, 10.5], [5.3, 1.45, 10.0], [5.2, 1.0, 7], [5.0, 1.0, 7], 44, 42, 0, 0, t) }; },
  fg(g, t, lt, u) {
    const k = E.out(prog(t, s4.janai - 0.3, s4.janai + 0.7)), y = lerp(1250, 560, k) + Math.sin(t * 1.3) * 4;
    povArm(g, 700, y + 360, { side: -1, rot: 0.4, sleeve: "#2f6b3a", cuff: "#2a3552" });
    phone(g, 960, y + 30, 520, 940, -0.03 + Math.sin(t * 0.9) * 0.008, (w, h) => appScreen(g, w, h, t, s4.opens + 0.2, { answer: ["RAMAIAH", s4.phone + 0.1] }), 1.0);
    povArm(g, 1230, y + 390, { side: 1, rot: -0.5, sleeve: "#2f6b3a", cuff: "#2a3552" });
    nameCard(g, t, s4.helper - 0.2, 120, 150, "THE HELPER", "JanAI CAFÉ · HOSAHALLI");
    enter(g, t, s4.plain, 1540, 330, () => chip(g, "A PLAIN PHONE", 0, 0, { size: 32, fill: C.gold }), { dy: 12 });
  },
});
cue(s4.janai + 0.1, "swipe", 0.25); cue(s4.phone + 0.1, "blip", 0.3);
// family tree card (heirs grow from the dead owner)
function familyTree(g, t, t0, cx, cy, s, { names = null, shares = null, top = "RAMAIAH", step = 0.16 } = {}) {
  withT(g, cx, cy, 0, s, () => {
    enter(g, t, t0, 0, -230, () => { card(g, -150, -60, 300, 120, { fill: "#e8e0cc", sh: 6 }); icon(g, "headstone", -90, 0, 80); text(g, top, 30, 4, 36); }, { dy: 10 });
    for (let i = 0; i < 5; i++) {
      const tt = t0 + 0.25 + i * step, k = ar(t, tt, 0.45), x = -560 + i * 280;
      g.strokeStyle = C.ink; g.lineWidth = 5; g.globalAlpha = k; g.beginPath(); g.moveTo(0, -170); g.bezierCurveTo(0, -60, x, -60, x, 40); g.stroke(); g.globalAlpha = 1;
      enter(g, t, tt, x, 110, () => { card(g, -120, -70, 240, 140 + (shares ? 40 : 0), { fill: [C.lgreen, C.lgold, C.sky, C.lred, C.lviolet][i], sh: 6 }); icon(g, "people", 0, names ? -26 : 0, names ? 50 : 80); if (names) text(g, names[i], 0, 34, 30, { maxW: 220 }); if (shares) text(g, shares[i], 0, 84, 40, { color: C.green }); }, { dy: 18 });
    }
  });
}
// 18 · Gowramma tells it who is in the family (over the helper's shoulder), the tree grows beside her
shot(s4.gow, s4.and, {
  gl(t, lt, u) { return { set: "village", cam: cam(u, [7.9, 1.75, 10.3], [7.3, 1.7, 9.7], [4.0, 1.45, 7.2], [4.2, 1.45, 7.2], 38, 34, 0, 0, t), cast: [["gowramma", 4.4, 7.2, 0.6, "sittalk", "happy", 0, null, 0.52], ["helper", 6.0, 7.3, -0.9, "sitphone", "neutral", 0, "phone", 0.52]] }; },
  fg(g, t) { enter(g, t, s4.who - 0.2, 1380, 330, () => { card(g, -400, -230, 800, 460, { fill: C.card, sh: 10 }); text(g, "WHO IS IN THE FAMILY", 0, -190, 30, { color: C.violet }); familyTree(g, t, s4.who, 0, 40, 0.6); }, { dx: 60, dy: 0 }); },
});
cue(s4.who - 0.2, "swipe", 0.25);
// 19 · it reads every paper
const DOCS = ["PAHANI (RTC)", "DEATH CERTIFICATE", "MUTATION EXTRACT", "FAMILY TREE CERT."];
shot(s4.and, s4.remembers, {
  bg: bgPaper(C.sky),
  fg(g, t, lt, u) {
    cam2(g, mv(u, 1.0, 1.04, 20, -20), () => {
      DOCS.forEach((d, i) => {
        const t0 = s4.and + 0.05 + i * 0.14, rot = (i - 1.5) * 0.04;
        enter(g, t, t0, 330 + i * 420, 450, () => {
          card(g, -180, -250, 360, 500, { fill: C.card, sh: 8 }); text(g, d, 0, -200, 28, { maxW: 320 });
          for (let r = 0; r < 7; r++) { g.fillStyle = "rgba(36,23,38,.16)"; g.fillRect(-140, -140 + r * 50, 280 - (r % 3) * 40, 14); }
          const sc = E.io(prog(t, s4.reads + i * 0.14, s4.reads + 0.7 + i * 0.14)); if (sc > 0 && sc < 1) { g.fillStyle = C.green; g.globalAlpha = 0.8; g.fillRect(-176, -240 + sc * 480, 352, 8); g.globalAlpha = 0.14; g.fillRect(-176, -240, 352, sc * 480); g.globalAlpha = 1; }
          enter(g, t, s4.reads + 0.75 + i * 0.14, 120, 200, () => { g.fillStyle = C.green; g.beginPath(); g.arc(0, 0, 42, 0, 7); g.fill(); icon(g, "check", 0, 0, 56, { color: C.card }); }, { d: 0.35, dy: 8 });
        }, { d: 0.55, dy: 70, rot });
      });
    });
  },
});
cue(s4.and + 0.05, "paper", 0.4); cue(s4.reads + 1.0, "tick", 0.3, { f: 1000 });
// 20 · and remembers the exact line each fact came from
const FACTS = [["VILLAGE: HOSAHALLI", 0], ["SURVEY NO: 123/2", 1], ["KHATEDAR: RAMAIAH", 2], ["CROP: RAGI", 3]];
shot(s4.remembers, T("Here", 49), {
  bg: bgPaper(C.paper),
  fg(g, t, lt, u) {
    cam2(g, mv(u, 1.0, 1.08, 0, -60, 0, -10), () => {
      const on = t > s4.exact;
      pahani(g, 140, 170, 900, 640, { lineMark: on ? 2 : -1, lineColor: C.green });
      const ry = (i) => 170 + 640 * 0.05 + 640 * 0.2 + i * (640 * 0.72 / 4) + 640 * 0.72 / 8;
      FACTS.forEach(([f, row], i) => {
        const t0 = s4.remembers + 0.1 + i * 0.3, k = ar(t, t0, 0.45), y = 250 + i * 150, hot = row === 2 && on;
        if (k <= 0) return;
        g.strokeStyle = hot ? C.green : C.ink; g.lineWidth = hot ? 7 : 4; g.setLineDash([14, 10]); g.globalAlpha = k; g.beginPath(); g.moveTo(1040, ry(row)); g.bezierCurveTo(1150, ry(row), 1150, y, 1240, y); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
        enter(g, t, t0, 1540, y, () => { card(g, -300, -56, 600, 112, { fill: hot ? C.lgreen : C.card, sh: 6 }); text(g, f, -270, 2, 32, { align: "left", maxW: 400 }); chip(g, "LINE " + (row + 1), 210, 0, { size: 24, fill: C.gold, sh: 4 }); }, { dx: 40, dy: 0 });
      });
    });
  },
});
cue(s4.exact, "tick", 0.45, { f: 1200 });

// =====================================================================================================
// SCENE 5 · THE CHECKER (49.9 - 66.2): one rule, one refusal
// =====================================================================================================
const s5 = { here: T("Here", 49), checking: T("checking", 51), plain: T("plain", 52), no: T("no", 53.4), so: T("so", 54.5), draft: T("draft", 55), heirs: T("heirs", 56), quarter: T("quarter", 56.6), which: T("which", 57.8), five2: T("five", 58.9), quarters: T("quarters", 59), vamsha: T("Vamsha", 60), refuses: T("refuses", 60.5), points: T("points", 61.9), line: T("line", 62.8), and: T("and", 63.4), nothing: T("nothing", 64.5) };
const CHECKS = ["Every fact points to its line", "All papers present", "One survey number everywhere", "Land sizes add up", "Same man under every spelling", "Dates fall in order", "Every heir is on the family tree", "Shares total exactly one"];
function checklist(g, t, t0, step, x, y, s, { fail = -1, failT = 1e9, hot = 0, enterT = -1e9 } = {}) {
  const ek = E.out(prog(t, enterT, enterT + 0.55));
  withT(g, x, y + (1 - ek) * 30, 0, s * lerp(0.97, 1, ek), () => {
    card(g, -520, -470, 1040, 940, { fill: C.card, sh: 12 });
    text(g, "8 CHECKS", -470, -400, 54, { align: "left" });
    withT(g, 470, -412, 0, 1 + 0.05 * hot, () => tag(g, "PLAIN CODE · NO AI", 0, -16, { size: 26, fill: C.green, align: "right" }));
    if (hot > 0) { g.fillStyle = C.gold; rr(g, 470 - 300 * hot, -360, 300 * hot, 8, 4); g.fill(); }
    g.fillStyle = C.ink; g.fillRect(-470, -340, 940, 5);
    CHECKS.forEach((c, i) => {
      const k = ar(t, t0 + i * step, 0.4), yy = -280 + i * 98;
      if (k < 1) { g.fillStyle = `rgba(36,23,38,${0.07 * (1 - k)})`; rr(g, -455, yy - 16, 560 - (i % 3) * 70, 32, 16); g.fill(); rr(g, 330, yy - 22, 100, 44, 22); g.fill(); }
      if (k <= 0) return;
      withT(g, (1 - k) * 30, yy, 0, 1, () => {
        text(g, String(i + 1), -440, 0, 34, { color: C.violet }); text(g, c, -390, 2, 36, { align: "left", f: FB, weight: "700", maxW: 640 });
        const isFail = i === fail && t > failT; chip(g, isFail ? "REFUSED" : "PASS", 380, 0, { size: 24, fill: isFail ? C.red : C.lgreen, color: isFail ? C.card : C.green, sh: 4 });
      }, k);
    });
  });
}
// 21 · here is what nobody else does: the checking is plain code
shot(s5.here, s5.so, {
  bg: bgPaper(C.lgreen),
  fg(g, t, lt, u) { cam2(g, mv(u, 1.0, 1.05, 0, 0, 10, -10), () => checklist(g, t, s5.here + 0.3, 0.42, 960, 470, 0.78, { enterT: s5.here - 0.05, hot: E.out(prog(t, s5.plain, s5.plain + 0.5)) })); },
});
for (let i = 0; i < 8; i++) cue(s5.here + 0.3 + i * 0.42, "tick", 0.16, { f: 620 + i * 40 });
// 22 · a draft gives five heirs a quarter each; the land is one whole
const HEIRS = ["Anitha", "Girish", "Gowramma", "Ningappa", "Lakshmamma"], HCOL = [C.lgreen, C.lgold, C.sky, C.lred, C.lviolet];
shot(s5.so, s5.which, {
  bg: bgPaper(C.paper),
  fg(g, t, lt, u) {
    cam2(g, mv(u, 1.0, 1.04, 20, -20), () => {
      enter(g, t, s5.so, 560, 480, () => {
        withT(g, 0, 0, -0.03, 0.82, () => {
          card(g, -330, -400, 660, 800, { fill: C.card, sh: 10 }); text(g, "DRAFT", -280, -330, 54, { align: "left" }); tag(g, "WRITTEN BY A MODEL", 290, -356, { size: 20, fill: C.violet, align: "right" });
          HEIRS.forEach((h, i) => { const pk = ar(t, s5.draft + i * 0.16, 0.4); if (pk < 1) { g.fillStyle = `rgba(36,23,38,${0.07 * (1 - pk)})`; rr(g, -280, -250 + i * 130, 560, 100, 12); g.fill(); } });
          HEIRS.forEach((h, i) => enter(g, t, s5.draft + i * 0.16, 0, -200 + i * 130, () => { card(g, -280, -50, 560, 100, { fill: HCOL[i], sh: 4 }); text(g, h, -250, 2, 40, { align: "left" }); text(g, "¼", 220, 4, 64); }, { dy: 14 }));
        });
      }, { d: 0.55, dx: -50, dy: 0 });
      enter(g, t, s5.heirs, 1360, 450, () => {
        g.fillStyle = C.ink; g.beginPath(); g.arc(12, 12, 300, 0, 7); g.fill(); g.fillStyle = C.card; g.beginPath(); g.arc(0, 0, 300, 0, 7); g.fill(); g.lineWidth = 6; g.strokeStyle = C.ink; g.stroke();
        pie(g, 0, 0, 262, [0.25, 0.25, 0.25, 0.25], HCOL, { k: E.io(prog(t, s5.quarter, s5.which - 0.1)) * 1.0, labels: HEIRS.slice(0, 4), lsize: 28 });
        text(g, "THE LAND = 1", 0, 350, 38, { color: C.green });
      }, { d: 0.55, dy: 20 });
    });
  },
});
cue(s5.draft, "paper", 0.3);
// 23 · which adds up to five quarters
shot(s5.which, s5.vamsha, {
  bg: bgPaper(C.lred, { light: [960, 600] }),
  fg(g, t, lt, u) {
    const foc = E.cam(prog(t, s5.five2 - 0.1, s5.five2 + 1.1));
    cam2(g, { z: 1 + 0.015 * EC(u) + 0.07 * foc, x: 0, y: -60 * foc, r: 0 }, () => {
      g.save(); g.globalAlpha = 1 - 0.3 * ar(t, s5.five2 + 0.15, 0.5);
      for (let i = 0; i < 5; i++) enter(g, t, s5.which + i * 0.12, 960 + (i - 2) * 250, 290, () => { card(g, -88, -88, 176, 176, { fill: HCOL[i], sh: 6 }); text(g, "¼", 0, 6, 112); if (i < 4) text(g, "+", 125, 0, 72); }, { d: 0.45, dy: 24 });
      g.restore();
      enter(g, t, s5.five2, 870, 640, () => { text(g, "=", -330, 0, 170, { color: C.ink }); text(g, "5/4", 70, 8, 330, { color: C.red, drop: 8, dropc: "rgba(36,23,38,.18)" }); }, { d: 0.6, s0: 0.86, dy: 18 });
      enter(g, t, s5.quarters + 0.3, 1560, 650, () => { card(g, -170, -84, 340, 168, { fill: C.card, sh: 8 }); text(g, "NOT 1", 0, 6, 84, { color: C.red }); }, { d: 0.5, rot: -0.05 });
    });
  },
});
cue(s5.five2, "thump", 0.4);
// 24 · Vamsha refuses: the stamp comes down onto the checklist (the film's one settle)
shot(s5.vamsha, s5.points, {
  bg: bgPaper(C.paper),
  fg(g, t, lt, u) {
    const land = s5.refuses, pz = 1 + 0.015 * EC(u) + 0.1 * E.cam(prog(t, land - 0.05, land + 1.0));
    cam2(g, { z: pz, x: 0, y: (pz - 1) * 70, r: 0 }, () => {
      checklist(g, t, -100, 0.01, 960, 470, 0.78, { fail: 7, failT: land });
      if (t < land) { const d = E.in(prog(t, s5.vamsha + 0.1, land)); stampTool(g, 960, lerp(-260, 420, d), lerp(1.25, 1, d), C.red); }
      else {
        g.fillStyle = `rgba(247,241,225,${0.8 * ar(t, land, 0.4)})`; rr(g, 960 - 420, 470 - 380, 840, 760, 12); g.fill();
        stampMark(g, "REFUSED", 960, 470, { sc: 1 + 0.025 * Math.exp(-(t - land) * 8) * Math.sin((t - land) * 18 + 0.4), rot: -0.1, size: 170, h: 240, sub: "SHARES MUST TOTAL EXACTLY ONE" });
        const up = E.out(prog(t, land + 0.08, land + 0.6)); if (up < 1) stampTool(g, 960, lerp(420, -300, up), 1, C.red);
      }
    });
  },
});
HITS.push({ t: s5.refuses, amp: 0.4 }); cue(s5.refuses, "slap", 0.75); cue(s5.refuses + 0.02, "boom", 0.4);
// 25 · points to the line: the real app, a slow zoom onto the refused check
shot(s5.points, s5.and + 0.38, {
  bg: bgPaper(C.paper),
  fg(g, t, lt, u) {
    const z = E.io(prog(t, s5.points, s5.line + 0.2));
    const src = [lerp(0, 1000, z), lerp(0, 330, z), lerp(1600, 620, z), lerp(900, 349, z)];
    photo(g, img.refused, 160, 100, 1600, 900, src);
    tag(g, "THE REAL VAMSHA APP · A SYNTHETIC CASE", 160, 40, { size: 20, fill: C.green });
    if (z > 0.95) { const k = ar(t, s5.line, 0.4); const by = 100 + (475 - 330) / 349 * 900 - 10, bh = 70 / 349 * 900; g.strokeStyle = C.red; g.lineWidth = 10; g.globalAlpha = k; rr(g, 150, by, 1620 * k, bh, 16); g.stroke(); g.globalAlpha = 1; enter(g, t, s5.line + 0.1, 1460, by - 50, () => chip(g, "CHECK 8 · THE LINE IT CITES", 0, 0, { size: 28, fill: C.red, color: C.card }), { dy: 10 }); }
  },
});
cue(s5.line, "blip", 0.3, { f: 700 });
// 26 · and sends the lender nothing
shot(s5.and + 0.38, T("Across", 65), {
  sim: "SIMULATED LENDER", bg: bgPaper(C.sky),
  fg(g, t, lt, u) {
    cam2(g, mv(u, 1.0, 1.05, 0, -20), () => {
      const red = t > s5.nothing;
      withT(g, 1240, 470, 0, 1, () => { card(g, -440, -300, 880, 600, { fill: C.card, sh: 12 }); icon(g, "bank", -340, -210, 90); text(g, "LENDER INBOX", -260, -210, 50, { align: "left" }); g.fillStyle = C.ink; g.fillRect(-390, -150, 780, 5);
        text(g, "0", -190, 60, 280, { color: red ? C.red : C.ink }); text(g, "NEW FILES", 40, 60, 60, { align: "left" }); });
      const f = E.out(prog(t, s5.and + 0.38, s5.nothing - 0.1)); withT(g, lerp(-120, 560, f), 470, lerp(0.15, 0, f), 1, () => icon(g, "file", 0, 0, 200));
      g.fillStyle = C.red; g.globalAlpha = ar(t, s5.and + 0.5, 0.4); rr(g, 680, 220, 14, 500, 7); g.fill(); g.globalAlpha = 1;
    });
  },
});
cue(s5.nothing, "thump", 0.4);

// =====================================================================================================
// SCENE 6 · THE NUMBERS (66.2 - 76.7)
// =====================================================================================================
const s6 = { across: T("Across", 65), cases: T("cases", 68.4), not: T("not", 69), flawed: T("flawed", 71), even: T("even", 73), killed: T("killed", 74), worker: T("worker", 74.7), six: T("six", 75), times: T("times", 75.4), mid: T("mid-run", 75.8) };
const TILE = (i) => { const c = i % 20, r = (i / 20) | 0; return [240 + c * 76, 230 + r * 50]; };
const FLAWED = (() => { const idx = [...Array(240).keys()].sort((a, b) => hash(a, 5) - hash(b, 5)); const s = new Set(idx.slice(0, 140)); return (i) => s.has(i); })();
const tileCard = (g, fill, stroke = C.ink) => { card(g, -30, -20, 60, 40, { fill, sh: 3, r: 6, bw: 3, stroke }); g.fillStyle = "rgba(36,23,38,.25)"; g.fillRect(-18, -8, 36, 5); g.fillRect(-18, 4, 24, 5); };
// 27 · across 240 test cases (whip carries the scene change into the numbers)
shot(s6.across, s6.not, {
  tin: "whip", bg: bgPaper(C.paper),
  fg(g, t, lt, u) {
    cam2(g, mv(u, 1.04, 1.0), () => {
      g.save(); g.strokeStyle = "rgba(36,23,38,.13)"; g.lineWidth = 3; g.setLineDash([8, 6]); for (let i = 0; i < 240; i++) { const [x, y] = TILE(i); rr(g, x - 30, y - 20, 60, 40, 6); g.stroke(); } g.restore();
      for (let i = 0; i < 240; i++) { const [x, y] = TILE(i), c = i % 20, r = (i / 20) | 0, t0 = s6.across + 0.15 + (c + r) / 31 * 1.9; const k = ar(t, t0, 0.35); if (k <= 0) continue; withT(g, x, y + (1 - k) * 12, 0, 1, () => tileCard(g, C.card), k); }
      const n = Math.round(240 * E.io(prog(t, s6.across + 0.15, s6.cases))); withT(g, 960, 120, 0, 1, () => { card(g, -330, -56, 660, 112, { fill: C.gold, sh: 8 }); text(g, `${n} TEST CASES`, 0, 4, 60); });
    });
  },
});
cue(s6.cases, "tick", 0.35, { f: 900 });
// 28 · not one of the 140 flawed files reached a lender (and all 100 clean ones went through)
shot(s6.not, s6.even, {
  bg: bgPaper(C.paper),
  fg(g, t, lt, u) {
    const sep = E.io(prog(t, s6.not, s6.not + 1.2)), dim = 1 - 0.6 * ar(t, s6.flawed - 0.1, 0.5);
    cam2(g, mv(u, 1.0, 1.04), () => {
      g.save(); g.globalAlpha = dim;
      let fi = 0, ci = 0;
      for (let i = 0; i < 240; i++) { const [x0, y0] = TILE(i), fl = FLAWED(i), j = fl ? fi++ : ci++; const tx = (fl ? 150 : 1250) + (j % 14) * 40, ty = 330 + ((j / 14) | 0) * 34; const k = E.io(clamp(sep * 1.3 - hash(i, 9) * 0.3)); withT(g, lerp(x0, tx, k), lerp(y0, ty, k), 0, lerp(1, 0.6, k), () => tileCard(g, fl && k > 0.5 ? C.lred : !fl && k > 0.5 ? C.lgreen : C.card, fl && k > 0.5 ? C.red : C.ink)); }
      enter(g, t, s6.not + 0.9, 410, 250, () => chip(g, "140 FLAWED · REFUSED", 0, 0, { size: 28, fill: C.red, color: C.card }), { dy: 10 });
      enter(g, t, s6.not + 1.05, 1510, 250, () => chip(g, "100 CLEAN · ALL WENT THROUGH", 0, 0, { size: 28, fill: C.lgreen, color: C.green }), { dy: 10 });
      g.restore();
      enter(g, t, s6.flawed - 0.1, 960, 560, () => { card(g, -580, -140, 1160, 280, { fill: C.card, sh: 12 }); text(g, "0", -420, 6, 220, { color: C.red }); text(g, "OF 140 FLAWED FILES", 70, -44, 56); text(g, "REACHED A LENDER", 70, 44, 56, { color: C.red }); }, { d: 0.55, dy: 30 });
    });
  },
});
cue(s6.flawed - 0.05, "thump", 0.45);
// 29 · even when we killed the worker six times mid-run: 6 crashes, 0 lost
const KILLS = [s6.killed, s6.killed + 0.45, s6.worker + 0.2, s6.six, s6.times, s6.mid];
shot(s6.even, T("When", 76.5), {
  bg: bgPaper(C.lviolet),
  fg(g, t, lt, u) {
    let n = 0; KILLS.forEach((k) => { if (t >= k) n++; });
    cam2(g, mv(u, 1.0, 1.05), () => {
      enter(g, t, s6.even, 960, 450, () => {
        card(g, -620, -300, 1240, 600, { fill: C.card, sh: 12 }); g.fillStyle = C.violet; rr(g, -620, -300, 1240, 80, 12); g.fill(); text(g, "THE WORKER · 40 CASES", -580, -258, 32, { align: "left", color: C.card });
        text(g, `CRASHES: ${n}`, 580, -258, 32, { align: "right", color: C.card });
        const p40 = Math.min(40, Math.floor(prog(t, s6.even, s6.mid + 0.5) * 40) + 1);
        text(g, `case ${String(p40).padStart(2, "0")} / 40`, -580, -160, 44, { align: "left", f: FB, weight: "700" });
        g.fillStyle = C.lgreen; rr(g, -580, -110, 1160, 40, 20); g.fill(); g.fillStyle = C.green; rr(g, -580, -110, 1160 * p40 / 40, 40, 20); g.fill();
        for (let i = 0; i < 6; i++) { const on = t >= KILLS[i], k = ar(t, KILLS[i], 0.3); withT(g, -470 + i * 188, 70, 0, 1, () => { card(g, -80, -70, 160, 140, { fill: on ? C.lred : C.paper, sh: on ? 4 : 0, bw: on ? 4 : 2 }); if (on) withT(g, 0, 0, 0, 1, () => { text(g, "kill -9", 0, -14, 30, { color: C.red }); text(g, "×" + (i + 1), 0, 32, 28); }, k); else text(g, "·", 0, 0, 40, { color: "#b8aeb8" }); }); }
        enter(g, t, s6.mid + 0.45, 0, 220, () => { card(g, -470, -50, 940, 100, { fill: C.green, sh: 6 }); text(g, "6 CRASHES · 0 LOST · 0 SENT TWICE", 0, 4, 46, { color: C.card }); }, { dy: 14 });
      }, { d: 0.5 });
    });
  },
});
KILLS.forEach((k) => cue(k, "thump", 0.22)); cue(s6.mid + 0.5, "chime", 0.4);

// =====================================================================================================
// SCENE 7 · RECOVERY AND OFFLINE (77.3 - 85.6)
// =====================================================================================================
const s7 = { when: T("When", 76.5), office: T("office", 77.5), back: T("back", 78.8), vamsha: T("Vamsha", 79), rewrites: T("rewrites", 79.8), plan: T("plan", 80.8), and: T("and", 81.5), offline: T("offline", 83), one: T("one", 84), command: T("command", 84.2) };
// 30 · the office sends a file back: a close paper map of the taluk, the file travels the drawn route from the village
// to the office and is sent back along it
const TAL = curve([[400, 640], [700, 760], [1060, 520], [1470, 560]], 50);
shot(s7.when, s7.vamsha, {
  sim: "SIMULATED OFFICE",
  bg(g, t) { mapPaper(g, t, { ox: -t * 6 % 400 }); },
  fg(g, t, lt, u) {
    cam2(g, mv(u, 1.0, 1.05, 20, -20), () => {
      // a local road and a stream for scale (stylised)
      g.save(); g.strokeStyle = "rgba(169,201,203,.9)"; g.lineWidth = 26; g.lineCap = "round"; g.beginPath(); g.moveTo(-50, 300); g.bezierCurveTo(500, 380, 900, 200, 1980, 330); g.stroke(); g.restore();
      route(g, TAL, 1, { color: "rgba(196,190,176,1)", lw: 22, under: false });
      const go = E.io(prog(t, s7.office - 0.1, s7.office + 0.55)), back = E.io(prog(t, s7.back - 0.2, s7.back + 0.45)), f = lerp(0.15 + go * 0.7, 0.32, back);
      route(g, TAL, Math.max(0.02, go * 0.97), { color: C.red, lw: 9, dash: [26, 18], under: false });
      pin(g, t, s7.when - 0.05, 400, 640, "ಹೊಸಹಳ್ಳಿ", { color: C.green, side: 0, kn: true });
      pin(g, t, s7.when + 0.15, 1470, 560, "TALUK OFFICE", { color: C.violet, side: 0 });
      enter(g, t, s7.when + 0.15, 1470, 330, () => { card(g, -80, -70, 160, 140, { fill: C.card, sh: 6 }); icon(g, "bank", 0, 0, 100); }, { dy: 14 });
      const p = TAL[Math.min(TAL.length - 1, Math.round(f * (TAL.length - 1)))];
      withT(g, p[0], p[1] - 75, lerp(0.04, -0.06, back), 1, () => icon(g, "file", 0, 0, 130));
      stampAt(g, t, s7.back + 0.35, "SENT BACK", p[0], p[1] - 190, { rot: -0.14, size: 54, h: 96 });
    });
    enter(g, t, s7.when + 0.3, 40, 990, () => mapTag(g, 0, 0), { dy: 0 });
  },
});
cue(s7.back + 0.35, "slap", 0.4);
// 31 · Vamsha rewrites the plan
const PLAN0 = ["Collect the papers", "Interview the family", "File with the office", "Wait"], PLAN1 = ["Collect the papers", "Interview the family", "Answer the office notice", "File again", "Track the reply"];
shot(s7.vamsha, s7.and, {
  bg: bgPaper(C.lgreen),
  fg(g, t, lt, u) {
    const strike = E.io(prog(t, s7.rewrites, s7.rewrites + 0.45)), swap = t > s7.plan - 0.1;
    cam2(g, mv(u, 1.0, 1.05), () => {
      withT(g, 960, 470, -0.015, 0.92, () => {
        card(g, -520, -420, 1040, 840, { fill: C.card, sh: 12 }); text(g, "THE CASE PLAN", -470, -350, 56, { align: "left" }); tag(g, "PLAIN CODE", 470, -376, { size: 24, fill: C.green, align: "right" });
        g.fillStyle = C.ink; g.fillRect(-470, -300, 940, 5);
        (swap ? PLAN1 : PLAN0).forEach((s, i) => { const nw = swap && i >= 2; const draw = () => { card(g, -470, -46, 940, 92, { fill: nw ? C.lgold : C.paper, sh: 4 }); text(g, String(i + 1), -420, 2, 44, { color: C.violet }); text(g, s, -360, 4, 42, { align: "left", f: FB, weight: "700" }); }; if (nw) enter(g, t, s7.plan - 0.1 + (i - 2) * 0.16, 0, -220 + i * 120, draw, { dy: 16 }); else withT(g, 0, -220 + i * 120, 0, 1, draw); if (!swap && i >= 2 && strike > 0) { g.strokeStyle = C.red; g.lineWidth = 8; g.beginPath(); g.moveTo(-440, -220 + i * 120); g.lineTo(-440 + 880 * strike, -220 + i * 120); g.stroke(); } });
      });
    });
  },
});
cue(s7.rewrites, "swipe", 0.3);
// 32 · the whole thing runs offline, with one command
function terminal(g, t, t0, cx, cy, s, cmd = "npm run local", { done = 1e9, label = "ONE COMMAND" } = {}) {
  withT(g, cx, cy, 0, s, () => {
    card(g, -620, -230, 1240, 460, { fill: C.card, sh: 12 }); g.fillStyle = C.violet; rr(g, -620, -230, 1240, 70, 12); g.fill(); [0, 1, 2].forEach((i) => { g.fillStyle = [C.red, C.gold, C.lgreen][i]; g.beginPath(); g.arc(-570 + i * 40, -195, 12, 0, 7); g.fill(); }); text(g, label, 0, -194, 28, { color: C.card });
    const n = Math.floor(clamp((t - t0) / 0.6) * cmd.length), typed = cmd.slice(0, n), caret = n < cmd.length || Math.floor(t * 2) % 2 === 0;
    text(g, "$ " + typed + (caret ? "▌" : ""), -560, -40, 84, { align: "left", color: C.ink });
    if (t > done) enter(g, t, done, -560, 100, () => text(g, "✓ ready · no network needed", 0, 0, 46, { align: "left", color: C.green, f: FB, weight: "800" }), { dy: 10, s0: 1 });
  });
}
shot(s7.and, T("Six", 85), {
  bg: bgPaper(C.sky),
  fg(g, t, lt, u) {
    cam2(g, mv(u, 1.0, 1.06), () => {
      terminal(g, t, s7.one, 960, 430, 1.0, "npm run local", { done: s7.command + 0.6, label: "ONE COMMAND" });
      enter(g, t, s7.and + 0.15, 1585, 205, () => { card(g, -86, -86, 172, 172, { fill: C.card, sh: 8, r: 86 }); icon(g, "wifi", 0, 4, 110, { color: C.violet }); g.strokeStyle = C.red; g.lineWidth = 14; g.lineCap = "round"; const k = ar(t, s7.offline - 0.2, 0.35); g.beginPath(); g.moveTo(-52, -52); g.lineTo(-52 + 104 * k, -52 + 104 * k); g.stroke(); }, { d: 0.5, s0: 0.9, dy: 16 });
      enter(g, t, s7.offline, 960, 770, () => { chip(g, "OFFLINE · RUNS ON THIS LAPTOP", 0, 0, { size: 32, fill: C.lgreen, color: C.green }); }, { dy: 14 });
    });
  },
});
cue(s7.offline, "pop", 0.3); [0, 0.2, 0.4].forEach((d) => cue(s7.one + d, "key", 0.25)); cue(s7.command + 0.6, "chime", 0.35);

// =====================================================================================================
// SCENE 8 · SIX AGENTS, AND WHERE AI IS NOT (85.6 - 108.2)
// =====================================================================================================
const s8 = { six: T("Six", 85), language: T("language", 87), reading: T("reading", 87.9), interviewing: T("interviewing", 89.3), explaining: T("explaining", 91.3), asking: T("asking", 93), reading2: T("reading", 94.8), and: T("and", 96.8), value: T("value", 97.9), they: T("They", 98.6), locally: T("locally", 99.2), with: T("with", 100.4), plug: T("plug-in", 101.7), while: T("while", 102.6), share: T("share", 103.4), check: T("check", 104.6), file: T("file", 105.5), itself: T("itself", 105.9), plain: T("plain", 106.6) };
const AGENTS = [["READER", "eye", "Reads the record"], ["INTERVIEWER", "chat", "Asks the family in Kannada"], ["CASEWORKER", "steps", "Explains each step"], ["CO-HEIR", "people", "Asks the co-heirs"], ["FOLLOW-UP", "notice", "Reads office notices"], ["VALUER", "scale", "Explains the value"]];
const ACOL = [C.lviolet, C.lgreen, C.lgold, C.sky, C.lred, C.lviolet];
function agentBadge(g, i, cx, cy, s) { withT(g, cx, cy, 0, s, () => { card(g, -150, -150, 300, 300, { fill: ACOL[i], sh: 8, r: 150 }); icon(g, AGENTS[i][1], 0, -30, 110); text(g, AGENTS[i][0], 0, 80, 34, { maxW: 250 }); }); }
// 33 · six agents handle the language
shot(s8.six, s8.reading, {
  tin: "dis", bg: bgPaper(C.lviolet),
  fg(g, t, lt, u) {
    cam2(g, mv(u, 1.0, 1.05), () => {
      const AP = [...Array(7).keys()].map((i) => { const a = -Math.PI / 2 + (i % 6) * Math.PI / 3; return [960 + Math.cos(a) * 470, 460 + Math.sin(a) * 300]; });
      const loop = curve([[(AP[0][0] + AP[5][0]) / 2, (AP[0][1] + AP[5][1]) / 2], ...AP, [(AP[0][0] + AP[1][0]) / 2, (AP[0][1] + AP[1][1]) / 2]], 24);
      route(g, loop, E.io(prog(t, s8.six + 0.05, s8.six + 1.1)), { color: C.violet, lw: 8, dash: [20, 16] });
      const hk = prog(t, s8.six + 1.1, s8.reading + 0.4); if (hk > 0) { const p = loop[Math.floor((hk * 0.9 * (loop.length - 1)) % loop.length)]; withT(g, p[0], p[1], 0, 1, () => icon(g, "file", 0, 0, 70), clamp(hk * 5)); }
      for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + i * Math.PI / 3; enter(g, t, s8.six + 0.1 + i * 0.12, 960 + Math.cos(a) * 470, 460 + Math.sin(a) * 300, () => agentBadge(g, i, 0, 0, 0.72), { dy: 18 }); }
      enter(g, t, s8.language, 960, 460, () => { card(g, -170, -64, 340, 128, { fill: C.card, sh: 8 }); text(g, "LANGUAGE", 0, 4, 44, { color: C.violet }); }, { dy: 12 });
    });
  },
});
cue(s8.language, "pop", 0.3);
// the agent strip: one card per agent, the camera travels card to card and lands on each one's word
function agentCard(g, i, t) {
  card(g, -320, -280, 640, 560, { fill: C.card, sh: 12 });
  g.fillStyle = ACOL[i]; rr(g, -320, -280, 640, 150, 12); g.fill(); g.strokeStyle = C.ink; g.lineWidth = 4; rr(g, -320, -280, 640, 560, 12); g.stroke();
  icon(g, AGENTS[i][1], -220, -205, 90); text(g, AGENTS[i][0], -150, -226, 46, { align: "left", maxW: 440 }); text(g, `AGENT ${i + 1} OF 6 · LANGUAGE`, -150, -176, 22, { align: "left", color: C.violet });
  text(g, AGENTS[i][2], 0, -80, 40, { f: FB, weight: "800", maxW: 560 });
  withT(g, 0, 110, 0, 1, () => {
    if (i === 0) withT(g, 0, 0, 0, 0.42, () => pahani(g, -540, -300, 1080, 600, { hl: 2, hlk: 1, hlColor: C.lviolet }));
    if (i === 1) { bubble(g, -270, -70, 540, 140, { fill: C.lgreen, sh: 4 }); text(g, "ಪಹಣಿಯಲ್ಲಿ ಯಾರ ಹೆಸರಿದೆ?", 0, 0, 40, { f: FB, weight: "800", maxW: 500 }); }
    if (i === 2) ["1  Collect the papers", "2  Interview the family", "3  File with the office"].forEach((s, j) => { card(g, -260, -100 + j * 72, 520, 58, { fill: j === 0 ? C.lgreen : C.paper, sh: 3 }); text(g, s, -235, -70 + j * 72, 28, { align: "left", f: FB, weight: "700" }); });
    if (i === 3) { bubble(g, -270, -80, 540, 160, { fill: C.sky, sh: 4 }); text(g, "Do you agree to", 0, -24, 36, { f: FB, weight: "800" }); text(g, "the family's plan?", 0, 26, 36, { f: FB, weight: "800" }); }
    if (i === 4) { card(g, -200, -110, 400, 220, { fill: C.paper, sh: 4 }); text(g, "OFFICE NOTICE", 0, -70, 28); for (let r = 0; r < 3; r++) { g.fillStyle = "rgba(36,23,38,.2)"; g.fillRect(-160, -30 + r * 40, 320 - r * 60, 14); } chip(g, "→ NEXT STEP ADDED", 0, 120, { size: 22, fill: C.lgreen, sh: 3 }); }
    if (i === 5) { text(g, "VALUE RANGE", 0, -60, 28, { color: C.violet }); g.fillStyle = C.lgreen; rr(g, -250, -20, 500, 40, 20); g.fill(); g.fillStyle = C.green; rr(g, -110, -20, 220, 40, 20); g.fill(); text(g, "LOW", -110, 50, 24); text(g, "HIGH", 110, 50, 24); }
  });
}
function strip(g, t, focus) {
  for (let i = 0; i < 6; i++) { const x = 960 + (i - focus) * 760, d = Math.abs(i - focus); if (x < -400 || x > 2320) continue; withT(g, x, 470, 0, lerp(1, 0.84, clamp(d)), () => { agentCard(g, i, t); g.fillStyle = `rgba(247,241,225,${0.5 * clamp(d)})`; rr(g, -324, -284, 662, 582, 14); g.fill(); }); }
}
const stripFocus = (t, keys) => { let f = keys[0][1]; for (let i = 1; i < keys.length; i++) { const [w, v] = keys[i], p = E.io(prog(t, w - 0.75, w + 0.05)); f = lerp(f, v, p); } return f + 0.04 * prog(t, keys[0][0], keys[keys.length - 1][0] + 2); };
// 34 · reading the record, interviewing in Kannada, explaining each step
shot(s8.reading, s8.asking, {
  bg: (g, t) => { paperBG(g, C.paper); dotsBG(g, "rgba(90,62,142,.10)", 54, 3.5, -stripFocus(t, [[s8.reading, -0.25], [s8.reading + 0.2, 0], [s8.interviewing, 1], [s8.explaining, 2]]) * 220, 0); },
  fg(g, t) { strip(g, t, stripFocus(t, [[s8.reading, -0.25], [s8.reading + 0.2, 0], [s8.interviewing, 1], [s8.explaining, 2]])); },
});
// 35 · asking the co-heirs, reading office notices, explaining the value
shot(s8.asking, s8.they, {
  bg: (g, t) => { paperBG(g, C.sky); dotsBG(g, "rgba(36,23,38,.07)", 54, 3.5, -stripFocus(t, [[s8.asking, 2.7], [s8.asking + 0.2, 3], [s8.reading2, 4], [s8.and + 0.3, 5]]) * 220, 0); },
  fg(g, t) { strip(g, t, stripFocus(t, [[s8.asking, 2.7], [s8.asking + 0.2, 3], [s8.reading2, 4], [s8.and + 0.3, 5]])); },
});
cue(s8.reading, "swipe", 0.2); cue(s8.asking, "swipe", 0.2);
// 36 · they run locally today
shot(s8.they, s8.with, {
  bg: bgPaper(C.lgreen),
  fg(g, t, lt, u) {
    cam2(g, mv(u, 1.0, 1.05), () => {
      withT(g, 960, 440, 0, 0.86, () => { card(g, -660, -340, 1320, 680, { fill: C.card, sh: 12 }); g.fillStyle = C.ink; rr(g, -760, 360, 1520, 50, 20); g.fill(); text(g, "THIS LAPTOP", 0, -280, 36, { color: C.violet }); for (let i = 0; i < 6; i++) agentBadge(g, i, -500 + i * 200, -50, 0.6); });
      stampAt(g, t, s8.locally + 0.15, "RUNS LOCALLY TODAY", 960, 640, { color: C.green, rot: -0.04, size: 64, h: 110 });
    });
  },
});
cue(s8.locally + 0.15, "slap", 0.35);
// 37 · with Lyzr as the plug-in (the path, not run live)
shot(s8.with, s8.while, {
  bg: bgPaper(C.lviolet),
  fg(g, t, lt, u) {
    const k = E.io(prog(t, s8.with + 0.1, s8.plug + 0.1));
    cam2(g, mv(u, 1.0, 1.05), () => {
      withT(g, 1260, 420, 0, 1, () => { card(g, -260, -200, 520, 400, { fill: C.card, sh: 10 }); text(g, "LYZR", 0, -120, 64, { color: C.violet }); g.fillStyle = C.ink; rr(g, -70, -40, 140, 140, 20); g.fill(); g.fillStyle = C.card; g.fillRect(-36, 0, 18, 50); g.fillRect(18, 0, 18, 50); });
      withT(g, lerp(330, 880, k), 470, Math.PI / 2, 2.4, () => icon(g, "plug", 0, 0, 140));
      enter(g, t, s8.plug, 960, 760, () => { card(g, -540, -56, 1080, 112, { fill: C.card, sh: 6 }); text(g, "THE PLUG-IN PATH · NOT RUN LIVE YET", 0, 4, 42, { color: C.violet }); }, { dy: 14 });
    });
  },
});
cue(s8.plug, "click", 0.45);
// 38 · while every share, every check and the file itself stay plain code
shot(s8.while, T("Lakshmi", 108), {
  bg(g, t) { paperBG(g, C.lviolet); const k = E.out(prog(t, s8.while, s8.while + 0.7)); g.fillStyle = C.lgreen; g.fillRect(lerp(1920, 860, k), 0, 1200, 1080); g.fillStyle = C.ink; g.fillRect(lerp(1920, 860, k) - 5, 0, 10, 1080); },
  fg(g, t, lt, u) {
    cam2(g, mv(u, 1.0, 1.04, 0, -30), () => {
      for (let i = 0; i < 6; i++) agentBadge(g, i, 300 + (i % 2) * 280, 205 + Math.floor(i / 2) * 225, 0.54);
      enter(g, t, s8.while + 0.2, 440, 800, () => chip(g, "AI: LANGUAGE ONLY", 0, 0, { size: 32, fill: C.lviolet, color: C.violet }), { dy: 10 });
      enter(g, t, s8.while + 0.3, 1390, 110, () => text(g, "NO AI ON THIS SIDE", 0, 0, 42, { color: C.green }), { dy: 10 });
      [["EVERY SHARE", s8.share], ["EVERY CHECK", s8.check], ["THE FILE ITSELF", s8.file], ["THE CASE PLAN", s8.itself + 0.15], ["THE VALUE RANGE", s8.itself + 0.35]].forEach(([l, t0], i) => enter(g, t, t0 - 0.1, 1390, 220 + i * 112, () => { card(g, -400, -44, 800, 88, { fill: C.card, sh: 6 }); text(g, l, -360, 4, 42, { align: "left" }); icon(g, "lock", 330, 0, 56); }, { dx: 40, dy: 0 }));
      stampAt(g, t, s8.plain + 0.15, "PLAIN CODE · NO AI", 1390, 820, { color: C.green, rot: -0.04, size: 58, h: 104 });
    });
  },
});
cue(s8.plain + 0.15, "slap", 0.4);

// =====================================================================================================
// SCENE 9 · THE OUTPUT (108.2 - 123.4)
// =====================================================================================================
const s9 = { lakshmi: T("Lakshmi", 108), yes: T("yes", 109), so: T("so", 110.5), bank: T("bank", 111), one: T("one", 111.9), clean: T("clean", 112.3), with: T("with", 113.3), heir: T("heir", 113.9), evidence: T("evidence", 114.9), cautious: T("cautious", 116.4), value: T("value", 117), and: T("and", 118), same: T("same", 119.8), a: T("a", 120.9), trust: T("trust", 122.2) };
// 39 · Lakshmi says yes by voice note
shot(s9.lakshmi, s9.so, {
  tin: "dis",
  gl(t, lt, u) { return { set: "flat", cam: cam(u, [200.4, 1.7, 5.0], [199.9, 1.72, 4.3], [199.15, 1.6, 1.8], [199.1, 1.62, 1.8], 36, 32, 0, 0, t), cast: [["lakshmi", 198.6, 1.8, 0.35, "voice", "happy", 0, "phone"]] }; },
  fg(g, t) {
    enter(g, t, s9.lakshmi + 0.15, 1420, 250, () => { bubble(g, -380, -90, 760, 180, { fill: C.lgreen, tail: "left", sh: 8 }); g.fillStyle = C.green; g.beginPath(); g.arc(-290, 0, 46, 0, 7); g.fill(); g.fillStyle = C.card; g.beginPath(); g.moveTo(-306, -24); g.lineTo(-306, 24); g.lineTo(-268, 0); g.fill(); for (let i = 0; i < 22; i++) { const h = 16 + Math.abs(Math.sin(i * 1.7 + t * 3.2)) * 56; g.fillStyle = C.ink; rr(g, -210 + i * 24, -h / 2, 12, h, 6); g.fill(); } }, { dy: 16 });
    { const st = stampAnim(t, s9.yes + 0.2); if (st.on) { g.save(); g.globalAlpha = st.alpha * 0.92; card(g, 1440 - 330, 560 - 115, 660, 230, { fill: C.card, sh: 8, r: 18, bw: 0 }); g.restore(); } }
    stampAt(g, t, s9.yes + 0.2, "CONSENT ✓", 1440, 560, { color: C.green, rot: -0.08, size: 62, h: 104, sub: "VOICE NOTE, SAVED TO THE CASE" });
  },
});
cue(s9.yes + 0.2, "slap", 0.35);
// 40 · so the bank receives one clean file
shot(s9.so, s9.with, {
  sim: "SIMULATED BANK", bg: bgPaper(C.lgold),
  fg(g, t, lt, u) {
    cam2(g, mv(u, 1.0, 1.04, 10, -10), () => {
      enter(g, t, s9.so, 620, 450, () => { photo(g, img.ready, -500, -281, 1000, 562, null); }, { d: 0.6, dx: -60, rot: -0.03 });
      enter(g, t, s9.so + 0.5, 120, 770, () => tag(g, "THE REAL VAMSHA APP · A SYNTHETIC CASE", 0, 0, { size: 20, fill: C.green }), { dy: 0 });
      enter(g, t, s9.bank - 0.1, 1560, 450, () => { card(g, -220, -210, 440, 420, { fill: C.card, sh: 10 }); icon(g, "bank", 0, -60, 150); text(g, "THE BANK", 0, 90, 42); }, { dy: 20 });
      const kf = E.io(prog(t, s9.one - 0.1, s9.clean + 0.3)); if (kf > 0 && kf < 1) withT(g, lerp(1060, 1560, kf), 450 - Math.sin(kf * Math.PI) * 200, (1 - kf) * 0.2, 1, () => icon(g, "file", 0, 0, 150));
      enter(g, t, s9.clean + 0.3, 1560, 730, () => chip(g, "1 CLEAN FILE", 0, 0, { size: 40, fill: C.lgreen, color: C.green }), { dy: 12 });
    });
  },
});
cue(s9.clean + 0.3, "pop", 0.35);
// 41 · inside the file: the heir tree, the evidence, a cautious value range (one take, the camera travels)
function filePanel(g, i, t) {
  card(g, -440, -310, 880, 620, { fill: C.card, sh: 12 });
  text(g, ["THE HEIR TREE", "THE EVIDENCE", "A CAUTIOUS VALUE RANGE"][i], 0, -250, 46);
  if (i === 0) familyTree(g, t, s9.with - 0.15, 0, 60, 0.62, { names: HEIRS, shares: ["1/5", "1/5", "1/5", "1/5", "1/5"], step: 0.12 });
  if (i === 1) [["KHATEDAR: RAMAIAH", "PAHANI · LINE 3"], ["DEATH RECORDED", "DEATH CERTIFICATE"], ["5 HEIRS", "FAMILY TREE CERT."], ["SURVEY NO 123/2", "MUTATION EXTRACT"]].forEach(([a, b], j) => enter(g, t, s9.evidence - 0.45 + j * 0.16, 0, -150 + j * 115, () => { card(g, -380, -46, 760, 92, { fill: C.paper, sh: 4 }); text(g, a, -350, 2, 32, { align: "left", maxW: 380 }); chip(g, "↳ " + b, 210, 0, { size: 20, fill: C.gold, sh: 3 }); }, { dy: 12 }));
  if (i === 2) { const k = E.io(prog(t, s9.value - 0.1, s9.value + 0.8)); withT(g, 0, 20, 0, 1, () => { g.fillStyle = C.lgreen; rr(g, -360, -22, 720, 44, 22); g.fill(); g.fillStyle = C.green; rr(g, -360 + 230 * k, -22, 720 - 460 * k + 0.1, 44, 22); g.fill(); [["LOW", -360 + 230 * k], ["HIGH", 360 - 230 * k]].forEach(([l, x]) => { g.fillStyle = C.ink; g.beginPath(); g.moveTo(x, -36); g.lineTo(x - 16, -70); g.lineTo(x + 16, -70); g.fill(); text(g, l, x, 70, 30); }); }); tag(g, "WORKED OUT IN PLAIN CODE", 0, 170, { size: 24, fill: C.green, align: "center" }); }
}
shot(s9.with, s9.and, {
  bg: bgPaper(C.lgreen),
  fg(g, t) {
    const f = stripFocus(t, [[s9.with, -0.3], [s9.with + 0.1, -0.3], [s9.heir, 0], [s9.evidence, 1], [s9.cautious, 2]]);
    for (let i = 0; i < 3; i++) { const x = 960 + (i - f) * 1000, d = Math.abs(i - f); if (x < -500 || x > 2420) continue; withT(g, x, 460, 0, lerp(1, 0.86, clamp(d)), () => { filePanel(g, i, t); g.fillStyle = `rgba(207,228,191,${0.6 * clamp(d)})`; rr(g, -450, -320, 910, 650, 14); g.fill(); }); }
  },
});
cue(s9.with, "paper", 0.35);
// 42 · Mahesh walks back to the same counter (whip carries the return to the bank)
shot(s9.and, s9.a, {
  tin: "whip", sim: "SIMULATED BANK",
  gl(t, lt, u) { const z = lerp(9.4, 4.2, E.cam(prog(t, s9.and, s9.a - 0.2))); return { set: "bank", cam: cam(u, [104.2, 2.5, 12.2], [102.6, 2.0, 10.0], [99, 1.6, 4], [97.8, 1.35, 3], 44, 40, 0.02, 0, t), cast: [["mahesh", 97.4, z, Math.PI, z > 4.3 ? "walkpaper" : "present", "happy", 0, "file"], ["officer", BANKO[0], BANKO[1], 0, "idle", "neutral"]] }; },
  fg(g, t) { enter(g, t, s9.same, 960, 140, () => chip(g, "THE SAME COUNTER", 0, 0, { size: 32, fill: C.sky }), { dy: -14 }); },
});
// 43 · a record the bank can trust: across the counter, the officer stamps it
shot(s9.a, T("Next", 123), {
  sim: "SIMULATED BANK",
  gl(t, lt, u) { const land = T("bank", 121.5) + 0.1, sk = prog(t, land - 0.9, land); return { set: "bank", blur: 2, cam: cam(u, [97.6, 1.58, 4.5], [97.6, 1.55, 4.15], [97.6, 1.2, 0.6], [97.6, 1.25, 0.6], 44, 42, 0, 0, t), cast: [["officer", 97.6, 0.9, 0, sk > 0 && sk < 1 ? "stamp" : t >= land ? "nod" : "idle", "happy", sk]] }; },
  fg(g, t) {
    enter(g, t, s9.a, 960, 640, () => { withT(g, 0, 0, -0.02, 0.62, () => { card(g, -420, -260, 840, 520, { fill: C.gold, sh: 10 }); text(g, "VERIFIED CASE FILE", 0, -170, 50); text(g, "heir tree · evidence · value range", 0, -100, 34, { f: FB, weight: "700" }); familyTree(g, 99, 0, 0, 130, 0.5, { names: HEIRS }); }); }, { d: 0.55, dy: 80, s0: 1 });
    stampAt(g, t, T("bank", 121.5) + 0.1, "VERIFIED", 960, 650, { color: C.green, rot: -0.08, size: 96, h: 150 });
  },
});
cue(T("bank", 121.5) + 0.1, "slap", 0.5);
// 43b · the payoff: Mahesh's reaction, the reverse of the shot where his face fell (same framing, now he smiles and nods)
shot(s9.trust + 0.32, T("Next", 123) + 0.2, {
  sim: "SIMULATED BANK",
  gl(t, lt, u) { return { set: "bank", cam: cam(u, [98.25, 1.6, 2.5], [98.2, 1.58, 2.6], [97.6, 1.5, 4.0], [97.6, 1.52, 4.0], 38, 34, 0, 0, t), cast: [["mahesh", BANKM[0], BANKM[1], Math.PI, "nod", "happy", 0, "file"]] }; },
});
cue(s9.trust + 0.32, "chime", 0.4);

// =====================================================================================================
// SCENE 10 · WHAT COMES NEXT (123.4 - 138.6) · all planned
// =====================================================================================================
const s10 = { next: T("Next", 123), reader: T("reader", 127), a: T("a", 130.2), verdict: T("verdict", 131.3), and: T("and", 132.9), pilot: T("pilot", 133.6), district: T("district", 134.4), through: T("through", 135.1), centres: T("centres", 135.9) };
const ROAD = [["LIVE AGENTS + REAL KANNADA SPEECH", "mic"], ["READER MEASURED ON REAL, CONSENTED RECORDS", "eye"], ["A BRANCH MANAGER'S VERDICT ON THE FILE", "bank"], ["A PILOT IN ONE DISTRICT", "people"]];
// the road ahead: a paper-cut landscape in parallax planes; focus is the card the camera is on
function roadmap(g, t, focus) {
  const X = (i) => 400 + i * 900, Y = (i) => 560 + (i % 2 ? -60 : 60), cx = 400 + focus * 900;
  g.save(); g.translate(-cx * 0.25, 0); for (let k = -1; k < 6; k++) { g.fillStyle = "#A9C9CB"; g.beginPath(); g.ellipse(k * 700 + 200, 500, 420, 160, 0, Math.PI, 0); g.fill(); } g.restore();
  g.save(); g.translate(-cx * 0.55, 0); for (let k = -1; k < 12; k++) { const x = k * 420 + 100; g.fillStyle = "#86B693"; g.beginPath(); g.ellipse(x, 540, 260, 90, 0, Math.PI, 0); g.fill(); g.strokeStyle = "#6a5640"; g.lineWidth = 8; g.beginPath(); g.moveTo(x + 120, 540); g.quadraticCurveTo(x + 130, 420, x + 126, 340); g.stroke(); for (let q = 0; q < 6; q++) { const a = -Math.PI + q * Math.PI / 5; g.strokeStyle = q % 2 ? "#3f7a3a" : "#4d8a42"; g.lineWidth = 10; g.beginPath(); g.moveTo(x + 126, 340); g.quadraticCurveTo(x + 126 + Math.cos(a) * 50, 340 + Math.sin(a) * 40 - 10, x + 126 + Math.cos(a) * 80, 340 + Math.sin(a) * 20 + 40); g.stroke(); } } g.restore();
  g.fillStyle = "#CFE4BF"; g.fillRect(0, 580, 1920, 500);
  g.save(); g.translate(960 - cx, 0);
  g.strokeStyle = C.ink; g.lineWidth = 120; g.lineCap = "round"; g.lineJoin = "round"; g.beginPath(); g.moveTo(-900, 760); for (let i = 0; i <= 4; i++) g.lineTo(X(i), Y(i) + 200); g.stroke(); g.strokeStyle = "#c4beb0"; g.lineWidth = 104; g.stroke(); g.setLineDash([46, 40]); g.strokeStyle = C.card; g.lineWidth = 8; g.stroke(); g.setLineDash([]);
  { const rp = [[-900, 760], ...[0, 1, 2, 3].map((i) => [X(i), Y(i) + 200])]; route(g, rp, clamp((focus + 1.35) / 4.05), { color: C.red, lw: 10, dash: [30, 22], under: false }); }
  ROAD.forEach(([l, ic], i) => {
    const near = clamp(1.4 - Math.abs(i - focus)); if (near <= 0) return;
    g.strokeStyle = C.ink; g.lineWidth = 8; g.beginPath(); g.moveTo(X(i), Y(i) + 200); g.lineTo(X(i), Y(i) + 40); g.stroke();
    withT(g, X(i), Y(i) - 130, 0, 1.15 * lerp(0.94, 1, E.out(near)), () => {
      card(g, -300, -160, 600, 300, { fill: [C.lviolet, C.sky, C.lgold, C.lgreen][i], sh: 10 }); text(g, `NEXT · ${i + 1}`, -260, -116, 26, { align: "left", color: C.violet }); tag(g, "PLANNED", 270, -136, { size: 20, fill: C.violet, align: "right" }); icon(g, ic, -200, 20, 120);
      const words = l.split(" "), lines = []; let line = ""; words.forEach((w) => { if ((line + " " + w).length > 16) { lines.push(line); line = w; } else line = line ? line + " " + w : w; }); lines.push(line);
      lines.forEach((s2, j) => text(g, s2, -110, -16 + j * 46 - (lines.length - 1) * 18, 36, { align: "left", maxW: 370 }));
    }, E.out(near));
    pin(g, 1, 1 - clamp(near * 1.6) * 0.7, X(i), Y(i) + 200, "", { color: C.gold, sc: 0.8 });
  });
  g.restore();
  g.save(); g.translate(-cx * 1.5, 0); for (let k = 0; k < 40; k++) { const x = k * 260 + 60; g.fillStyle = k % 2 ? "#5f9a3c" : "#4d8a42"; g.beginPath(); g.moveTo(x - 30, 1090); g.lineTo(x - 6, 1000 - (k % 3) * 20); g.lineTo(x + 4, 1090); g.moveTo(x, 1090); g.lineTo(x + 20, 1010 - (k % 4) * 15); g.lineTo(x + 36, 1090); g.fill(); } g.restore();
}
// 44 · next: live agents and real Kannada speech, then the reader measured on consented records (one travelling take)
shot(s10.next + 0.2, s10.a, {
  tin: "dis", bg: bgPaper(C.sky),
  fg(g, t) { roadmap(g, t, stripFocus(t, [[s10.next, -0.3], [s10.next + 0.1, -0.3], [s10.next + 0.9, 0], [s10.reader, 1]])); },
});
cue(s10.reader - 0.4, "swipe", 0.2);
// 45 · a branch manager's verdict on the file
shot(s10.a, s10.and, {
  gl(t, lt, u) { return { set: "bank", cam: cam(u, [98.75, 1.6, 4.1], [98.3, 1.62, 3.35], [97.85, 1.5, 0.8], [97.8, 1.52, 0.8], 36, 32, 0, 0, t), cast: [["officer", 97.6, 0.8, 0.2, t > s10.verdict ? "think" : "idle", "neutral"]], file: [97.2, 0.8, 1.6] }; },
  fg(g, t) { enter(g, t, s10.a + 0.1, 1440, 200, () => { card(g, -340, -90, 680, 180, { fill: C.card, sh: 8 }); text(g, "BRANCH MANAGER", -300, -26, 44, { align: "left" }); text(g, "WOULD YOU LEND ON THIS FILE?", -300, 34, 26, { align: "left", color: C.violet }); tag(g, "PLANNED", 330, -132, { size: 20, fill: C.violet, align: "right" }); }, { dx: 40, dy: 0 }); },
});
// 46 · and then a pilot in one district
shot(s10.and, s10.through, {
  bg: bgPaper(C.sky),
  fg(g, t) { roadmap(g, t, stripFocus(t, [[s10.and, 2.55], [s10.and + 0.05, 2.55], [s10.pilot, 3]])); enter(g, t, s10.district, 960, 120, () => chip(g, "ONE DISTRICT FIRST", 0, 0, { size: 34, fill: C.gold }), { dy: -12 }); },
});
cue(s10.pilot - 0.4, "swipe", 0.2);
// 47 · through the centres families already use
shot(s10.through, T("Each", 138), {
  gl(t, lt, u) { const x = lerp(1.2, 3.4, EC(u)); return { set: "village", cam: cam(u, [9, 4.5, 18], [7.8, 2.4, 14], [5.2, 1.8, 6], [5.2, 1.5, 7], 40, 37, 0, 0, t), cast: [["gowramma", x, 8.2, 1.2, "walk", "happy"], ["mahesh", x - 1.1, 8.8, 1.2, "walk", "happy"], ["helper", 6.4, 7.3, -0.4, t > s10.centres ? "wave" : "idle", "happy"]] }; },
  fg(g, t) { enter(g, t, s10.centres, 960, 130, () => { const w = chip(g, "THROUGH CENTRES LIKE THE JanAI CAFÉ", -70, 0, { size: 32, fill: C.gold }); tag(g, "PLANNED", -70 + w / 2 + 18, -19, { size: 20, fill: C.violet }); }, { dy: -12 }); },
});

// =====================================================================================================
// SCENE 11 · SCALE AND BUSINESS (138.6 - 152.9)
// =====================================================================================================
const s11 = { each: T("Each", 138), under: T("under", 139.5), ms: T("millisecond", 140), and: T("and", 141), state: T("state", 141.8), rule: T("rule", 143.5), the: T("The", 144), pays: T("pays", 144.9), verified: T("verified", 145.8), because: T("because", 147), bad: T("bad", 147.7), wastes: T("wastes", 148.3), while: T("while", 149.7), little: T("little", 150.9) };
// 48 · each check takes under a millisecond
shot(s11.each, s11.and, {
  tin: "dis", bg: bgPaper(C.lgreen),
  fg(g, t, lt, u) {
    cam2(g, mv(u, 1.0, 1.05), () => {
      enter(g, t, s11.each, 600, 460, () => { icon(g, "clock", 0, 0, 440); g.strokeStyle = C.red; g.lineWidth = 12; g.lineCap = "round"; const a = -Math.PI / 2 + (t - s11.each) * 1.6; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 160, Math.sin(a) * 160); g.stroke(); }, { dy: 20 });
      enter(g, t, s11.each + 0.3, 1340, 400, () => { reels(g, "0.7", -40, 0, 240, t, [s11.under - 0.1, s11.under, s11.under + 0.15], { color: C.ink, spin: 12 }); text(g, "ms", 250, 40, 96, { align: "left" }); text(g, "MEDIAN CHECK TIME", 0, 170, 42, { color: C.green }); }, { dy: 20 });
      enter(g, t, s11.ms + 0.1, 1340, 720, () => chip(g, "p95 · 2.5 ms", 0, 0, { size: 40, fill: C.card }), { dy: 12 });
    });
  },
});
cue(s11.under + 0.15, "tick", 0.35, { f: 1000 });
// 49 · a new state only needs its own rule set
shot(s11.and, s11.the, {
  bg: bgPaper(C.lviolet),
  fg(g, t, lt, u) {
    const sw = E.io(prog(t, s11.state, s11.state + 0.55)), sw2 = E.io(prog(t, s11.state + 0.3, s11.rule + 0.1));
    cam2(g, mv(u, 1.0, 1.05), () => {
      withT(g, 960, 690, 0, 1, () => { card(g, -520, -100, 1040, 200, { fill: C.green, sh: 10 }); text(g, "THE SAME VERIFIER", 0, -22, 58, { color: C.card }); text(g, "8 checks · plain code", 0, 46, 34, { color: C.lgreen, f: FB, weight: "700" }); });
      g.save(); g.beginPath(); g.rect(0, 0, 1920, 600); g.clip();
      withT(g, lerp(960, -560, sw), 340, -0.02, 1, () => { card(g, -400, -130, 800, 260, { fill: C.card, sh: 10 }); kaShape(g, -360, -105, 150, 200, { fill: C.lgreen, lw: 4, shadow: false, hatch: false }); text(g, "KARNATAKA", 60, -30, 64); text(g, "RULE SET", 60, 50, 44, { color: C.violet }); });
      withT(g, lerp(2400, 960, sw2), 340, 0.02, 1, () => { card(g, -400, -130, 800, 260, { fill: C.lgold, sh: 10 }); g.save(); g.setLineDash([12, 10]); g.strokeStyle = C.ink; g.lineWidth = 4; g.fillStyle = "rgba(255,251,240,.7)"; g.beginPath(); g.ellipse(-285, 0, 70, 92, 0.3, 0, 7); g.fill(); g.stroke(); g.restore(); text(g, "?", -285, 6, 70, { color: C.violet }); text(g, "A NEW STATE", 60, -30, 64); text(g, "ITS OWN RULE SET", 60, 50, 44, { color: C.violet }); });
      g.restore();
    });
  },
});
cue(s11.state, "swipe", 0.3);
// 50 · the lender pays for each verified file (the price is an assumption)
shot(s11.the, s11.because, {
  sim: "SIMULATED LENDER", bg: bgPaper(C.lgold),
  fg(g, t, lt, u) {
    cam2(g, mv(u, 1.0, 1.04, 10, -10), () => {
      enter(g, t, s11.the, 520, 400, () => { card(g, -290, -240, 580, 480, { fill: C.card, sh: 10 }); icon(g, "bank", 0, -70, 190); text(g, "THE LENDER PAYS", 0, 120, 44); }, { dy: 20 });
      const kf = E.io(prog(t, s11.pays, s11.verified + 0.2)); if (kf > 0 && kf < 1) withT(g, lerp(820, 1300, kf), 400 - Math.sin(kf * Math.PI) * 140, 0, 1, () => icon(g, "coin", 0, 0, 140));
      enter(g, t, s11.verified - 0.2, 1440, 400, () => { card(g, -280, -200, 560, 400, { fill: C.lgreen, sh: 10 }); icon(g, "file", 0, -50, 160); text(g, "PER VERIFIED FILE", 0, 116, 40, { color: C.green }); }, { dy: 20 });
      enter(g, t, s11.verified + 0.4, 960, 770, () => { card(g, -560, -76, 1120, 152, { fill: C.card, sh: 8 }); text(g, "e.g. Rs 300 per file", -510, -18, 50, { align: "left" }); tag(g, "ASSUMPTION", 510, -52, { size: 24, fill: C.red, align: "right" }); text(g, "to be priced with branch managers", -510, 42, 30, { align: "left", f: FB, weight: "700", color: C.violet }); }, { dy: 16 });
    });
  },
});
cue(s11.pays + 0.4, "coin", 0.35);
// 51 · because a bad one wastes staff time
shot(s11.because, s11.while, {
  bg: bgPaper(C.lred),
  fg(g, t, lt, u) {
    cam2(g, mv(u, 1.0, 1.05), () => {
      for (let i = 0; i < 5; i++) enter(g, t, s11.bad + i * 0.16, 620 + (i % 2) * 24, 720 - i * 96, () => { card(g, -210, -40, 420, 80, { fill: i % 2 ? C.card : C.lred, sh: 5 }); text(g, "BAD FILE", 0, 4, 36, { color: C.red }); }, { dy: -40, rot: (i % 2 ? 1 : -1) * 0.04 });
      withT(g, 1340, 420, 0, 1, () => { icon(g, "clock", 0, 0, 380); g.strokeStyle = C.ink; g.lineWidth = 11; g.lineCap = "round"; const a = -Math.PI / 2 + (t - s11.because) * 1.2; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 130, Math.sin(a) * 130); g.stroke(); });
      enter(g, t, s11.wastes, 1340, 760, () => chip(g, "STAFF TIME, WASTED", 0, 0, { size: 40, fill: C.card }), { dy: 12 });
    });
  },
});
cue(s11.bad + 0.2, "paper", 0.3);
// 52 · while families pay little or nothing: the family at home in golden light
shot(s11.while, T("Forty-eight", 152), {
  gl(t, lt, u) { return { set: "village", golden: true, cam: cam(u, [26.0, 1.3, 15.6], [24.6, 1.4, 13.6], [22.4, 1.4, 9.2], [22.5, 1.5, 9.2], 38, 33, 0, 0, t), cast: [["mahesh", 21.2, 9.3, 0.25, t > s11.little ? "cheer" : "idle", "happy"], ["gowramma", 22.6, 9.0, 0, "nod", "happy"], ["lakshmi", 24.0, 9.3, -0.25, "wave", "happy"]] }; },
  fg(g, t) { enter(g, t, s11.little, 960, 130, () => { card(g, -470, -60, 940, 120, { fill: C.card, sh: 8 }); text(g, "FAMILIES PAY LITTLE OR NOTHING", 0, 4, 48, { maxW: 880 }); }, { dy: -12 }); },
});
cue(s11.little, "chime", 0.3);

// =====================================================================================================
// SCENE 12 · CLOSE (152.9 - 170)
// =====================================================================================================
const s12 = { forty: T("Forty-eight", 152), lakh: T("lakh", 153), waiting: T("waiting", 154.5), the: T("the", 155.3), record: T("record", 155.5), catch: T("catch", 156), gets: T("gets", 157), in: T("in", 158.3), never: T("never", 159.7), prove: T("prove", 162), try: T("Try", 162.5), one: T("one", 163.3), command: T("command", 163.6), or: T("or", 164.3), press: T("press", 164.6), check: T("Check", 165), stage: T("stage", 166) };
const LOCK2 = [s12.forty + 0.1, s12.forty + 0.18, s12.forty + 0.26, s12.forty + 0.34, s12.forty + 0.42, s12.forty + 0.52, s12.lakh];
// 53 · forty-eight lakh families are waiting (the count returns)
shot(s12.forty, s12.the, {
  tin: "dis", cap: false,
  gl(t, lt, u) { return { set: "dots", fogNear: 260, fogFar: 700, dots: 1, cam: cam(u, [-774, 216, 60], [-772, 204, 55], [-774, 0, -10], [-772, 0, -10], 42, 42, -0.01, 0.005, t) }; },
  fg(g, t, lt, u) {
    cam2(g, mv(u, 1.0, 1.03), () => {
      counterCard(g, t, 690, 330, 0.78, LOCK2, { k: ar(t, s12.forty - 0.1, 0.4) });
      enter(g, t, s12.waiting - 0.2, 690, 520, () => { card(g, -330, -40, 660, 80, { fill: C.ink, sh: 0, r: 12 }); text(g, "FAMILIES ARE WAITING", 0, 2, 34, { color: C.card }); }, { d: 0.55 });
    });
  },
});
LOCK2.forEach((x, i) => cue(x, "tick", 0.18, { f: 700 + i * 50 })); cue(s12.lakh, "thump", 0.45);
// 54 · for the record to catch up: the owner's line becomes the heirs
shot(s12.the, s12.in, {
  bg: bgPaper(C.paper),
  fg(g, t, lt, u) {
    cam2(g, mv(u, 1.0, 1.07, 0, 0, 0, -20), () => { const strike = E.io(prog(t, s12.record, s12.catch)), nn = t > s12.catch + 0.25; pahani(g, 360, 160, 1200, 700, { hl: 2, hlk: 1, hlColor: nn ? C.lgreen : C.gold, name: nn ? "THE HEIRS, 1/5 EACH" : "RAMAIAH", strike: nn ? 0 : strike, nameColor: nn ? C.green : C.ink }); });
  },
});
cue(s12.catch + 0.25, "swipe", 0.3);
// 55 · in Kannada, and never sends a bank a file it cannot prove
shot(s12.in, s12.try, {
  bg: bgPaper(C.lgreen),
  fg(g, t, lt, u) {
    cam2(g, mv(u, 1.0, 1.04), () => {
      checklist(g, t, s12.in + 0.2, 0.22, 960, 450, 0.72, { enterT: s12.in - 0.05 });
      g.fillStyle = `rgba(207,228,191,${0.8 * ar(t, s12.prove, 0.4)})`; rr(g, 960 - 390, 450 - 350, 780, 700, 12); g.fill();
      stampAt(g, t, s12.prove, "PROVEN OR NOT SENT", 960, 560, { color: C.green, rot: -0.05, size: 64, h: 116 });
    });
  },
});
for (let i = 0; i < 8; i++) cue(s12.in + 0.2 + i * 0.22, "tick", 0.12, { f: 700 + i * 40 }); cue(s12.prove, "slap", 0.45);
// 56 · try it with one command
shot(s12.try, s12.or, {
  bg: bgPaper(C.sky),
  fg(g, t, lt, u) { cam2(g, mv(u, 1.0, 1.05), () => terminal(g, t, s12.one - 0.1, 960, 450, 1.0, "npm run local", { done: s12.command + 0.5, label: "TRY IT · ONE COMMAND" })); },
});
[0, 0.2, 0.4].forEach((d) => cue(s12.one - 0.1 + d, "key", 0.25));
// 57 · or press Check every stage: the real app, a cursor presses the button
shot(s12.or, s12.stage + 0.55, {
  bg: bgPaper(C.paper),
  fg(g, t, lt, u) {
    const zk = E.io(prog(t, s12.press - 0.3, s12.check + 0.2)), zz = lerp(1, 1.6, zk);
    const bx = 260 + 1400 * (1472 / 1600), by = 140 + 788 * (43 / 900);
    cam2(g, { z: zz, x: zk * (960 - bx) * zz * 0.9, y: zk * (540 - by) * zz * 0.55, r: 0 }, () => {
      photo(g, img.heir, 260, 140, 1400, 788, null);
      const k = E.io(prog(t, s12.press - 0.1, s12.check)), press = clamp(1 - Math.abs(t - s12.check - 0.08) / 0.12);
      g.strokeStyle = C.gold; g.lineWidth = 8; g.globalAlpha = ar(t, s12.check, 0.3); rr(g, bx - 190, by - 46, 380, 92, 46); g.stroke(); g.globalAlpha = 1;
      withT(g, lerp(1100, bx + 20, k), lerp(800, by + 20, k), -0.4, (1 - press * 0.15) / zz, () => { g.fillStyle = C.card; g.strokeStyle = C.ink; g.lineWidth = 6; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 90); g.lineTo(24, 66); g.lineTo(46, 108); g.lineTo(62, 100); g.lineTo(40, 58); g.lineTo(72, 58); g.closePath(); g.fill(); g.stroke(); });
    });
    tag(g, "THE REAL VAMSHA APP · A SYNTHETIC CASE", 40, 36, { size: 20, fill: C.green });
  },
});
cue(s12.check + 0.05, "click", 0.55);
// 58 · end card, light ragi green
shot(s12.stage + 0.55, TL.duration + 0.01, {
  tin: "dis", cap: false, bg: bgPaper(C.lgreen),
  fg(g, t, lt, u) {
    cam2(g, mv(u, 1.0, 1.04), () => {
      // the logo lands like the stamps before it (a graphic match), then everything holds
      const st = stampAnim(t, s12.stage + 0.85); if (st.on) withT(g, 515, 290, -0.02 * (1 - clamp((t - s12.stage - 0.85) / 0.4)), st.sc, () => mark(g, 0, 0, 1.1), st.alpha);
      g.fillStyle = C.gold; const ul = E.out(prog(t, s12.stage + 1.2, s12.stage + 1.7)); if (ul > 0) { rr(g, 960 - 330 * ul, 430, 660 * ul, 8, 4); g.fill(); }
      enter(g, t, s12.stage + 0.95, 960, 520, () => { text(g, "Gets a dead man's land into his family's name,", 0, 0, 50, { f: FB, weight: "800" }); text(g, "in Kannada, and never sends a bank a file it can't prove.", 0, 70, 50, { f: FB, weight: "800" }); }, { dy: 16 });
      enter(g, t, s12.stage + 1.35, 760, 760, () => chip(g, "$ npm run local", 0, 0, { size: 38, fill: C.card }), { dy: 12 });
      enter(g, t, s12.stage + 1.5, 1220, 760, () => chip(g, "CHECK EVERY STAGE", 0, 0, { size: 34, fill: C.gold }), { dy: 12 });
      enter(g, t, s12.stage + 1.8, 960, 930, () => text(g, "TECH4BHARAT 2026 · SYNTHETIC FAMILY AND RECORDS · BANK, OFFICE AND LENDER SIMULATED", 0, 0, 22, { color: C.green }), { dy: 0 });
    });
  },
});
cue(s12.stage + 0.85, "chime", 0.6);

SHOTS.sort((a, b) => a.a - b.a);
for (let i = 0; i < SHOTS.length - 1; i++) SHOTS[i].b = SHOTS[i + 1].a;
// a soft whoosh under each of the three whips (the dissolves are silent)
SHOTS.forEach((s) => { if (s.tin === "whip") cue(s.a - 0.12, "whoosh", 0.35); });
CUES.sort((a, b) => a.t - b.t);

export function shotAt(t) { let lo = 0, hi = SHOTS.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (SHOTS[m].a <= t) lo = m; else hi = m - 1; } return lo; }
// the one settle: a small, quickly damped give when the REFUSED stamp lands
export function shakeAt(t) {
  let x = 0, y = 0, r = 0;
  for (const h of HITS) { const d = t - h.t; if (d < 0 || d > 0.5) continue; const e = Math.exp(-d * 10) * h.amp; x += Math.sin(d * 34) * e * 6; y += Math.sin(d * 40 + 1) * e * 9; r += Math.sin(d * 30) * e * 0.12; }
  return { x, y, r };
}
void W0; void H0;
