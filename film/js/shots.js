// The film, shot by shot, in the Ricks Clips grammar, re-keyed to the v3 narration (submission/pitch-script-v3.md):
// about 60 shots over 178 s, cut on the story beats of the voice, one idea and one eased camera move per shot,
// graphics that arrive softly and then hold. Every time below is a word of the narration (T("word", after)), so a new
// voice take only needs a new data/timeline.json.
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
// a stamp that lands at time a (soft, see stampAnim) and stays
function stampAt(g, t, a, label, cx, cy, o = {}) { const st = stampAnim(t, a); if (st.on) stampMark(g, label, cx, cy, { ...o, sc: (o.sc || 1) * st.sc, alpha: st.alpha }); }

const CAFE = [5.1, 0, 7.2], FIN = [-3.3, 0, 6.6];
const BANKM = [97.6, 4.0], BANKO = [97.6, 0.8];
const FX = -300; // the ragi field origin x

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
// the gate (the eight checks) as a small badge: a lock in a green card
function gateBadge(g, cx, cy, s, { label = "THE GATE", sub = "8 CHECKS · PLAIN CODE" } = {}) {
  withT(g, cx, cy, 0, s, () => { card(g, -250, -90, 500, 180, { fill: C.lgreen, sh: 8, r: 18 }); icon(g, "lock", -178, 4, 84); text(g, label, 50, -24, 42, { color: C.green, maxW: 320 }); text(g, sub, 50, 32, 26, { color: C.ink, maxW: 320 }); });
}

// =====================================================================================================
// SCENE 1 · THE HOOK (0 - 12.2): the count, the dead owner's name, the bank, his face.
// =====================================================================================================
const s1 = { lakh: T("lakh", 0), dead: T("dead", 2), named: T("named", 4), karn: T("Karnataka's", 5), land: T("land", 5.8), records: T("records", 6), families: T("families", 7.5), cant: T("can't", 9), borrow: T("borrow", 9.5), rupee: T("rupee", 10), mahesh: T("Mahesh", 12) };
const LOCKS = [0.55, 0.66, 0.77, 0.88, 0.99, 1.1, s1.lakh];
// persistent honesty label (the hook)
layer(0.0, s1.families, (g, t) => { const k = 1 - ar(t, s1.families - 0.35, 0.3); withT(g, 40, 36, 0, 1, () => tag(g, "SYNTHETIC FAMILY AND RECORDS", 0, 0, { size: 20, fill: C.ink }), k); });
// 1 · crane over 48 lakh houses (one house = 1,000 owners) while the count locks on "lakh" and holds through the pause
shot(0, s1.karn, {
  gl(t, lt, u) { return { set: "dots", fogNear: 260, fogFar: 700, dots: lerp(0.35, 1, E.o3(prog(t, 0, s1.lakh + 0.25))), cam: cam(u, [-724, 82, 46], [-772, 205, 56], [-718, 0, 4], [-772, 0, -10], 42, 42, 0.02, 0, t) }; },
  fg(g, t, lt, u) {
    cam2(g, mv(u, 1.0, 1.03), () => {
      counterCard(g, t, 690, 330, 0.78, LOCKS);
      enter(g, t, s1.dead, 690, 520, () => { card(g, -520, -40, 1040, 80, { fill: C.ink, sh: 0, r: 12 }); text(g, "DEAD OWNERS STILL ON KARNATAKA'S LAND RECORDS", 0, 2, 32, { color: C.card, maxW: 960 }); }, { d: 0.55 });
    });
    enter(g, t, 0.3, 40, 86, () => tag(g, "1 HOUSE = 1,000 OWNERS · STYLISED MAP", 0, 0, { size: 20, fill: C.green }), { dy: 0 });
    enter(g, t, s1.lakh + 0.3, 1880, 36, () => tag(g, "ABOUT 48 LAKH · SOURCE: IIHS, 2025", 0, 0, { size: 20, align: "right" }), { dy: 0 });
  },
});
cue(0.0, "riser", 0.35, { dur: 1.4 }); LOCKS.forEach((x, i) => cue(x, "tick", 0.22, { f: 700 + i * 50 })); cue(s1.lakh, "thump", 0.55);
// 2 · the record: the dead man's name, pushed in slowly over a soft field
shot(s1.karn, s1.families, {
  gl(t, lt, u) { return { set: "field", blur: 3, cam: cam(u, [FX + 1.6, 1.15, 15], [FX + 1.2, 1.1, 13.4], [FX, 0.7, 4], [FX, 0.75, 4], 44, 42, 0, 0, t) }; },
  fg(g, t, lt, u) {
    cam2(g, mv(u, 1.0, 1.07, 0, 0, 0, -16), () => {
      enter(g, t, s1.karn + 0.02, 960, 470, () => {
        pahani(g, -540, -310, 1080, 620, { hl: 2, hlk: E.io(prog(t, s1.land, s1.land + 0.5)) });
        enter(g, t, s1.records, 590, 124, () => icon(g, "headstone", 0, 0, 92), { d: 0.45, dy: 14 });
      }, { d: 0.6, dy: 70, rot: -0.02, s0: 0.98 });
    });
  },
});
cue(s1.karn + 0.02, "paper", 0.5);
// 3 · the bank: over Mahesh's shoulder, the officer slowly shakes his head
shot(s1.families, s1.rupee, {
  sim: "SIMULATED BANK",
  gl(t, lt, u) { const no = t > s1.cant - 0.1; return { set: "bank", cam: cam(u, [98.95, 1.95, 6.9], [98.75, 1.9, 6.3], [97.15, 1.3, 0.9], [97.2, 1.32, 0.9], 38, 35, 0, 0, t), cast: [["mahesh", BANKM[0], BANKM[1], Math.PI, t < s1.cant - 0.3 ? "slide" : "idle", "worried", 0, "paper"], ["officer", BANKO[0], BANKO[1], 0, no && t < s1.rupee - 0.15 ? "headshake" : "idle", no ? "sad" : "neutral"]] }; },
});
// 4 · his face falls
shot(s1.rupee, s1.mahesh, {
  sim: "SIMULATED BANK",
  gl(t, lt, u) { const f = t > s1.rupee + 0.35; return { set: "bank", cam: cam(u, [98.3, 1.6, 2.35], [98.2, 1.57, 2.62], [97.6, 1.5, 4.0], [97.6, 1.5, 4.0], 42, 33, 0, 0, t), cast: [["mahesh", BANKM[0], BANKM[1], Math.PI, "idle", f ? "sad" : "worried", 0, "paper"]] }; },
});

// =====================================================================================================
// SCENE 2 · MAHESH (12.2 - 24.1)
// =====================================================================================================
const s2 = { mahesh: T("Mahesh", 12), bank: T("bank", 13.5), where: T("where", 14.5), ragi: T("ragi", 15), field: T("field", 15.3), paper: T("paper", 16.6), to: T("to", 17.2), ramaiah: T("Ramaiah", 18.3), so: T("so", 19.2), very: T("very", 20.4), politely: T("politely", 20.8), sent: T("sent", 21.8), money: T("moneylender", 22.5), and: T("And", 24) };
// 6 · Mahesh in his ragi field: he turns from the crop to us
shot(s2.mahesh, s2.where, {
  tin: "dis",
  gl(t, lt, u) { const turn = E.io(prog(t, s2.mahesh - 0.1, s2.mahesh + 0.7)); return { set: "field", cam: cam(u, [FX + 2.4, 1.45, 22.4], [FX + 1.7, 1.5, 21.4], [FX + 0.1, 1.35, 18], [FX, 1.4, 18], 36, 33, 0, 0, t), cast: [["maheshfield", FX, 18, lerp(1.35, 0.3, turn), "idle", turn > 0.5 ? "worried" : "neutral"]] }; },
  fg(g, t) { nameCard(g, t, s2.mahesh + 0.1, 120, 170, "MAHESH", "FARMER · 3 ACRES OF RAGI", C.green); enter(g, t, s2.mahesh + 0.5, 320, 310, () => chip(g, "ಹೊಸಹಳ್ಳಿ · HOSAHALLI", 0, 0, { size: 26, fill: C.gold, f: FB }), { dy: 12 }); },
});
cue(s2.mahesh + 0.1, "pop", 0.3);
// 7 · his ragi field: crane up over the field in golden light, Mahesh walking the bund
shot(s2.where, s2.to, {
  gl(t, lt, u) { return { set: "field", golden: true, cam: cam(u, [FX + 4, 1.5, 25], [FX + 6, 8, 31], [FX, 1.2, 12], [FX, 0.4, 4], 40, 44, 0, -0.03, t), cast: [["maheshfield", FX, lerp(15.5, 13.6, u), Math.PI, "walk", "neutral"]] }; },
  fg(g, t) {
    enter(g, t, s2.ragi, 1500, 200, () => chip(g, "HIS RAGI FIELD", 0, 0, { size: 36, fill: C.card }), { dy: -12 });
    enter(g, t, s2.paper, 1500, 290, () => chip(g, "ON PAPER: NOT HIS", 0, 0, { size: 30, fill: C.lred, color: C.red }), { dy: -10 });
  },
});
cue(s2.paper, "paper", 0.3);
// the officer's screen
function bankScreen(g, t, x, y, s, { t0 = 0, hl = 0, mism = 0 } = {}) {
  withT(g, x, y, 0, s, () => {
    card(g, -520, -320, 1040, 640, { fill: C.card, sh: 12 });
    g.fillStyle = "#2a5f4a"; rr(g, -520, -320, 1040, 96, 12); g.fill(); text(g, "LOAN DESK · LAND RECORD CHECK", -480, -270, 36, { align: "left", color: C.card });
    if (hl > 0) { g.strokeStyle = C.gold; g.lineWidth = 10; g.globalAlpha = hl; rr(g, -490, 92, 920 * hl, 150, 16); g.stroke(); g.globalAlpha = 1; }
    const rows = [["APPLICANT", "MAHESH"], ["SURVEY NO", "123/2"], ["OWNER ON RECORD", "RAMAIAH (DIED)"]];
    rows.forEach(([a, b], i) => { const k = ar(t, t0 + i * 0.18, 0.4); withT(g, -470, -150 + i * 130, 0, 1, () => { text(g, a, 0, 0, 30, { align: "left", color: "#6a5a62" }); text(g, b, 0, 52, 58, { align: "left", color: i === 2 && mism > 0 ? C.red : C.ink }); }, k); });
    if (mism > 0) enter(g, mism, 0, 330, 160, () => { card(g, -150, -60, 300, 120, { fill: C.lred, sh: 6 }); text(g, "≠ APPLICANT", 0, 4, 36, { color: C.red }); }, { d: 0.45, dy: 14 });
  });
}
// 9 · the bank (a whip carries field -> bank): over the officer's shoulder, the dead father's name where Mahesh's should be
shot(s2.to, s2.very, {
  tin: "whip", sim: "SIMULATED BANK",
  gl(t, lt, u) { return { set: "bank", blur: 2.5, cam: cam(u, [99.6, 2.0, -0.8], [99.25, 1.95, -0.45], [96.8, 1.4, 4], [97.1, 1.4, 4], 42, 38, 0, 0, t), cast: [["officer", BANKO[0], BANKO[1], 0.35, "think", "neutral"], ["mahesh", BANKM[0], BANKM[1], Math.PI, "idle", "worried", 0, "paper"]] }; },
  fg(g, t, lt, u) { enter(g, t, s2.to + 0.05, 1320, 450, () => bankScreen(g, t, 0, 0, 0.74, { t0: s2.to + 0.15, hl: E.io(prog(t, s2.ramaiah, s2.ramaiah + 0.45)), mism: t - (s2.so + 0.1) }), { d: 0.6, dx: 120, dy: 0, s0: 1 }); },
});
cue(s2.ramaiah, "blip", 0.35, { f: 520 });
// 10 · very politely: the officer smiles and points him out of the door
shot(s2.very, s2.sent, {
  sim: "SIMULATED BANK",
  gl(t, lt, u) { return { set: "bank", cam: cam(u, [98.75, 1.6, 4.1], [98.45, 1.61, 3.6], [97.85, 1.5, 0.8], [97.8, 1.52, 0.8], 36, 33, 0, 0, t), cast: [["officer", 97.6, 0.8, 0.2, t > s2.politely - 0.1 ? "point" : "idle", "happy"]] }; },
});
// 11 · sent to the moneylender: Mahesh walks down the street, the lender waves him over
shot(s2.sent, s2.and, {
  gl(t, lt, u) { const x = lerp(6.2, 0.6, u); return { set: "village", cam: cam(u, [x + 4.2, 1.75, 15.4], [x + 2.2, 1.65, 13.6], [x - 0.6, 1.2, 7], [x - 2.2, 1.3, 6.6], 40, 37, 0, 0, t), cast: [["mahesh", x, 8.6, -1.3, "walk", "sad", 0, "paper"], ["lender", FIN[0], FIN[2], 0.6, t > s2.money - 0.2 ? "wave" : "present", "happy"]] }; },
  fg(g, t) { enter(g, t, s2.money, 1520, 150, () => { chip(g, "THE MONEYLENDER", 0, 0, { size: 30, fill: C.card }); chip(g, "ಶ್ರೀ ಲಕ್ಷ್ಮಿ ಫೈನಾನ್ಸ್", 0, 72, { size: 28, fill: C.gold, f: FB }); }, { dy: -12 }); },
});

// =====================================================================================================
// SCENE 3 · WHY IT STAYS STUCK (24.1 - 32.9)
// =====================================================================================================
const s3 = { and: T("And", 24), since: T("since", 26), two: T("two", 28), rupees: T("rupees", 28.2), and2: T("and", 29.1), papers: T("papers", 29.5), two2: T("two", 30.8), so: T("So", 32.5) };
// 12 · nobody rushes to fix it: Mahesh alone on the café bench, the camera circles slowly
shot(s3.and, s3.since, {
  tin: "dis",
  gl(t, lt, u) { const a = lerp(0.45, 0.12, EC(u)); return { set: "village", cam: { p: [CAFE[0] + Math.sin(a) * 4.6, lerp(3.4, 2.9, EC(u)), CAFE[2] + Math.cos(a) * 4.6], l: [CAFE[0], 0.7, CAFE[2]], fov: 36, roll: 0 }, cast: [["mahesh", CAFE[0], CAFE[2], 0.2, "sitslump", "sad", 0, null, 0.52]] }; },
});
// 13 · the late fee is all of two rupees
shot(s3.since, s3.and2, {
  bg: bgPaper(C.lgold),
  fg(g, t, lt, u) {
    cam2(g, mv(u, 1.0, 1.05, 10, -10), () => {
      enter(g, t, s3.since, 800, 450, () => { card(g, -450, -230, 900, 460, { fill: C.card, sh: 12 }); g.fillStyle = C.red; g.beginPath(); g.arc(0, -230, 16, 0, 7); g.fill(); text(g, "NOTICE", 0, -150, 38, { color: C.violet }); text(g, "LATE FEE", 0, -40, 130); text(g, "to update the record", 0, 80, 42, { f: FB, weight: "700", color: "#6a5a62" }); text(g, "KLR ACT s.128-129", 0, 160, 26, { color: C.violet }); }, { d: 0.6, dy: 50, rot: -0.03 });
      for (let i = 0; i < 2; i++) enter(g, t, s3.two + i * 0.15, 1500, 640 - i * 56, () => { g.save(); g.scale(1, 0.42); icon(g, "coin", 0, 0, 170); g.restore(); }, { d: 0.4, dy: -50 });
      enter(g, t, s3.rupees + 0.1, 1500, 760, () => chip(g, "Rs 2", 0, 0, { size: 44, fill: C.card }), { dy: 12 });
    });
  },
});
cue(s3.since, "paper", 0.45); for (let i = 0; i < 2; i++) cue(s3.two + i * 0.15 + 0.3, "coin", 0.3);
// 14 · the papers spell Ramaiah two ways
function nameDoc(g, label, name, diff, k) {
  card(g, -360, -240, 720, 480, { fill: C.card, sh: 10 });
  text(g, label, -320, -180, 30, { align: "left", color: C.violet });
  g.fillStyle = C.ink; g.fillRect(-320, -150, 640, 4);
  text(g, "ಖಾತೆದಾರರು / NAME", -320, -90, 30, { align: "left", f: FB, weight: "700", color: "#6a5a62" });
  g.font = `110px ${FD}`; const full = g.measureText(name).width; let x = -full / 2;
  [...name].forEach((ch, i) => { const w = g.measureText(ch).width; if (diff.includes(i) && k > 0) { g.fillStyle = C.gold; g.globalAlpha = k * 0.8; g.fillRect(x - 2, 4, w + 4, 116); g.globalAlpha = 1; } text(g, ch, x + w / 2, 62, 110, { color: C.ink }); x += w; });
}
shot(s3.and2, s3.so, {
  bg: bgPaper(C.sky),
  fg(g, t, lt, u) {
    const d = ar(t, s3.two2, 0.5);
    cam2(g, mv(u, 1.0, 1.06, 0, 0, 0, -10), () => {
      enter(g, t, s3.and2, 560, 420, () => nameDoc(g, "PAPER A", "RAMAIAH", [4, 5, 6], d), { d: 0.6, dx: -70, rot: -0.05 });
      enter(g, t, s3.papers, 1360, 540, () => nameDoc(g, "PAPER B", "RAMAYYA", [4, 5, 6], d), { d: 0.6, dx: 70, rot: 0.05 });
      enter(g, t, s3.two2 + 0.1, 960, 480, () => { g.fillStyle = C.ink; g.beginPath(); g.arc(0, 0, 70, 0, 7); g.fill(); text(g, "≠", 0, 6, 96, { color: C.card }); }, { d: 0.45, dy: 0, s0: 0.8 });
    });
  },
});
cue(s3.papers, "paper", 0.4); cue(s3.two2 + 0.1, "pop", 0.3);

// =====================================================================================================
// SCENE 4 · VAMSHA, THE REVEAL (32.9 - 51.2)
// =====================================================================================================
const s4 = { so: T("So", 32.5), vamsha: T("Vamsha", 33.5), case: T("case", 34.8), speaks: T("speaks", 35.8), and: T("and", 37), dead: T("dead", 39.4), mans: T("man's", 39.7), own: T("own", 40.8), at: T("At", 41.7), janai: T("JanAI", 42), helper: T("helper", 43.2), opens: T("opens", 43.6), plain: T("plain", 44.8), phone: T("phone", 45.2), and2: T("and", 46), gow: T("Gowramma", 47.3), answers: T("answers", 47.9), family: T("family", 48.6), that: T("That", 51) };
// 15 · so we built Vamsha: the mark lands on its name, then "a case worker that speaks Kannada"
shot(s4.vamsha - 0.4, s4.and, {
  tin: "dis", bg: bgPaper(C.paper),
  fg(g, t, lt, u) {
    cam2(g, mv(u, 1.0, 1.04), () => {
      g.fillStyle = C.lgreen; g.beginPath(); g.arc(960, 450, 470 * lerp(0.62, 1, E.out(prog(t, s4.vamsha - 0.45, s4.vamsha + 0.4))), 0, 7); g.fill();
      const up = E.io(prog(t, s4.case - 0.1, s4.case + 0.5));
      const st = stampAnim(t, s4.vamsha + 0.05); if (st.on) withT(g, 960 - 385 * lerp(1, 0.62, up), lerp(430, 190, up), 0, lerp(1, 0.62, up) * st.sc, () => mark(g, 0, 0, 1), st.alpha);
      enter(g, t, s4.case + 0.25, 960, 360, () => chip(g, "A CASE WORKER", 0, 0, { size: 44, fill: C.lgreen, color: C.green }), { dy: 16 });
      enter(g, t, s4.speaks, 960, 600, () => { bubble(g, -600, -120, 1200, 240, { fill: C.card, tail: "left", sh: 10 }); text(g, "ಪಹಣಿಯಲ್ಲಿ ಯಾರ ಹೆಸರಿದೆ?", 0, -18, 92, { f: FB, weight: "800", maxW: 1100 }); text(g, "“Whose name is on the pahani?”", 0, 70, 36, { f: FB, weight: "700", color: C.green }); }, { d: 0.55, dy: 30 });
    });
  },
});
cue(s4.vamsha + 0.05, "chime", 0.55); cue(s4.speaks, "pop", 0.3);
// 16 · it helps a family move their land out of a dead man's name into their own
shot(s4.and, s4.at, {
  bg: bgPaper(C.lgreen),
  fg(g, t, lt, u) {
    cam2(g, mv(u, 1.0, 1.05), () => {
      enter(g, t, s4.and, 960, 470, () => {
        card(g, -640, -230, 1280, 460, { fill: C.card, sh: 12 });
        text(g, "LAND RECORD · SURVEY NO 123/2", -580, -160, 34, { align: "left", color: C.violet }); g.fillStyle = C.ink; g.fillRect(-580, -122, 1160, 5);
        text(g, "ಖಾತೆದಾರರು · OWNER", -580, -60, 32, { f: FB, weight: "800", align: "left", color: "#6a5a62" });
        const nn = t > s4.own, st = E.io(prog(t, s4.dead, s4.mans + 0.4)), sw = measure(g, "RAMAIAH", 110);
        if (!nn) { icon(g, "headstone", -500, 80, 110); text(g, "RAMAIAH", -400, 80, 110, { align: "left" }); if (st > 0) { g.strokeStyle = C.red; g.lineWidth = 12; g.lineCap = "round"; g.beginPath(); g.moveTo(-410, 80); g.lineTo(-410 + (sw + 20) * st, 76); g.stroke(); } }
        else withT(g, 0, 0, 0, 1, () => { icon(g, "people", -500, 80, 110); text(g, "THE HEIRS", -400, 80, 110, { align: "left", color: C.green }); }, ar(t, s4.own, 0.35));
      }, { d: 0.55, dy: 40 });
    });
  },
});
cue(s4.own, "swipe", 0.3);
// 17 · the JanAI Café helper opens it on a plain phone (POV)
function appScreen(g, w, h, t, t0, { answer = null } = {}) {
  appHeader(g, w);
  if (t < t0 + 0.1) { const a = clamp((t0 + 0.1 - t) / 0.15); g.save(); g.globalAlpha = a; bubble(g, 30, 150, 160, 90, { fill: C.lgreen, sh: 4 }); for (let i = 0; i < 3; i++) { g.fillStyle = C.green; g.globalAlpha = a * (0.35 + 0.65 * Math.max(0, Math.sin(t * 5 - i * 0.9))); g.beginPath(); g.arc(78 + i * 32, 195, 10, 0, 7); g.fill(); } g.restore(); }
  enter(g, t, t0, 0, 0, () => { bubble(g, 30, 150, w - 90, 150, { fill: C.lgreen, sh: 5 }); text(g, "ಪಹಣಿಯಲ್ಲಿ ಯಾರ ಹೆಸರಿದೆ?", 50, 225, 40, { f: FB, weight: "800", align: "left", maxW: w - 140 }); }, { dy: 14, s0: 1 });
  if (answer) enter(g, t, answer[1], 0, 0, () => { bubble(g, 70, 340, w - 100, 110, { fill: C.card, sh: 5, tail: "right" }); text(g, answer[0], w - 60, 396, 38, { align: "right", maxW: w - 160 }); }, { dy: 14, s0: 1 });
}
shot(s4.at, s4.and2, {
  gl(t, lt, u) { return { set: "village", blur: 6, cam: cam(u, [5.8, 1.5, 10.5], [5.3, 1.45, 10.0], [5.2, 1.0, 7], [5.0, 1.0, 7], 44, 42, 0, 0, t) }; },
  fg(g, t, lt, u) {
    const k = E.out(prog(t, s4.at - 0.3, s4.at + 0.8)), y = lerp(1250, 560, k) + Math.sin(t * 1.3) * 4;
    povArm(g, 700, y + 360, { side: -1, rot: 0.4, sleeve: "#2f6b3a", cuff: "#2a3552" });
    phone(g, 960, y + 30, 520, 940, -0.03 + Math.sin(t * 0.9) * 0.008, (w, h) => appScreen(g, w, h, t, s4.opens + 0.2, { answer: ["RAMAIAH", s4.phone + 0.15] }), 1.0);
    povArm(g, 1230, y + 390, { side: 1, rot: -0.5, sleeve: "#2f6b3a", cuff: "#2a3552" });
    nameCard(g, t, s4.janai, 120, 150, "THE HELPER", "JanAI CAFÉ · HOSAHALLI");
    enter(g, t, s4.plain, 1540, 330, () => chip(g, "A PLAIN PHONE", 0, 0, { size: 32, fill: C.gold }), { dy: 12 });
  },
});
cue(s4.at + 0.1, "swipe", 0.25); cue(s4.phone + 0.15, "blip", 0.3);
// family tree card (heirs grow from the dead owner)
const HEIRS = ["Anitha", "Girish", "Gowramma", "Ningappa", "Lakshmamma"], HCOL = [C.lgreen, C.lgold, C.sky, C.lred, C.lviolet];
function familyTree(g, t, t0, cx, cy, s, { names = null, shares = null, top = "RAMAIAH", step = 0.16 } = {}) {
  withT(g, cx, cy, 0, s, () => {
    enter(g, t, t0, 0, -230, () => { card(g, -150, -60, 300, 120, { fill: "#e8e0cc", sh: 6 }); icon(g, "headstone", -90, 0, 80); text(g, top, 30, 4, 36); }, { dy: 10 });
    for (let i = 0; i < 5; i++) {
      const tt = t0 + 0.25 + i * step, k = ar(t, tt, 0.45), x = -560 + i * 280;
      g.strokeStyle = C.ink; g.lineWidth = 5; g.globalAlpha = k; g.beginPath(); g.moveTo(0, -170); g.bezierCurveTo(0, -60, x, -60, x, 40); g.stroke(); g.globalAlpha = 1;
      enter(g, t, tt, x, 110, () => { card(g, -120, -70, 240, 140 + (shares ? 40 : 0), { fill: HCOL[i], sh: 6 }); icon(g, "people", 0, names ? -26 : 0, names ? 50 : 80); if (names) text(g, names[i], 0, 34, 30, { maxW: 220 }); if (shares) text(g, shares[i], 0, 84, 40, { color: C.green }); }, { dy: 18 });
    }
  });
}
// 18 · as Mahesh's mother Gowramma answers, her family tree draws itself (over the helper's shoulder)
shot(s4.and2, s4.that, {
  gl(t, lt, u) { return { set: "village", cam: cam(u, [7.9, 1.75, 10.3], [7.3, 1.7, 9.7], [4.0, 1.45, 7.2], [4.2, 1.45, 7.2], 38, 34, 0, 0, t), cast: [["gowramma", 4.4, 7.2, 0.6, "sittalk", "happy", 0, null, 0.52], ["helper", 6.0, 7.3, -0.9, "sitphone", "neutral", 0, "phone", 0.52]] }; },
  fg(g, t) {
    nameCard(g, t, s4.gow, 120, 170, "GOWRAMMA", "MAHESH'S MOTHER");
    enter(g, t, s4.answers - 0.15, 1380, 360, () => { card(g, -400, -230, 800, 460, { fill: C.card, sh: 10 }); text(g, "THE FAMILY TREE", 0, -190, 30, { color: C.violet }); familyTree(g, t, s4.family - 0.25, 0, 40, 0.6); }, { dx: 60, dy: 0 });
  },
});
cue(s4.gow, "pop", 0.25); cue(s4.answers - 0.15, "swipe", 0.25);

// =====================================================================================================
// SCENE 5 · HOW WE DIFFER (51.2 - 58.0): the AI listens, reads and explains; plain code decides
// =====================================================================================================
const s5 = { that: T("That", 51), ai: T("AI", 52), doing: T("doing", 52.4), good: T("good", 53.2), but: T("but", 54), never: T("never", 54.6), decide: T("decide", 55.7), owns: T("owns", 56.4), every: T("Every", 57.8) };
shot(s5.that, s5.every, {
  bg(g, t) {
    paperBG(g, C.lviolet); depthPlate(g, C.lviolet, t, { seed: 91 });
    const k = E.out(prog(t, s5.but - 0.05, s5.but + 0.6)), x = lerp(1960, 960, k);
    g.fillStyle = C.lgreen; g.fillRect(x, 0, 1100, 1080); g.fillStyle = C.ink; g.fillRect(x - 5, 0, 10, 1080);
  },
  fg(g, t, lt, u) {
    cam2(g, mv(u, 1.0, 1.04), () => {
      enter(g, t, s5.that, 480, 190, () => { text(g, "THE AI", 0, 0, 72, { color: C.violet }); }, { dy: 14 });
      [["LISTENS", "mic", s5.that + 0.15], ["READS", "eye", s5.ai], ["EXPLAINS", "chat", s5.doing + 0.35]].forEach(([l, ic, t0], i) =>
        enter(g, t, t0, 480, 360 + i * 150, () => { card(g, -280, -58, 560, 116, { fill: C.card, sh: 6 }); icon(g, ic, -200, 0, 74); text(g, l, 40, 4, 48); }, { dy: 18 }));
      enter(g, t, s5.but + 0.25, 1440, 190, () => text(g, "PLAIN CODE", 0, 0, 72, { color: C.green }), { dy: 14 });
      enter(g, t, s5.never, 1440, 450, () => { card(g, -340, -150, 680, 300, { fill: C.card, sh: 10 }); icon(g, "lock", 0, -60, 110); text(g, "DECIDES", 0, 70, 72, { color: C.green }); }, { dy: 20 });
      enter(g, t, s5.owns - 0.1, 1440, 700, () => chip(g, "WHO OWNS WHAT", 0, 0, { size: 40, fill: C.gold }), { dy: 12 });
    });
  },
});
cue(s5.ai, "pop", 0.22); cue(s5.but, "swipe", 0.3); cue(s5.never + 0.05, "thump", 0.35);

// =====================================================================================================
// SCENE 6 · SIX AGENTS AND ONE GATE: the spine "first... second... third... only then" (58.0 - 87.0)
// =====================================================================================================
const s6 = { every: T("Every", 57.8), six: T("six", 59), gate: T("gate", 60.4), first: T("first", 61.4), goes: T("goes", 62.7), paper: T("paper", 63.5), keeps: T("keeps", 64.1), line: T("line", 64.6), second: T("Second", 66.5), answers: T("answers", 68.8), family: T("family", 69.7), tree: T("tree", 70.1), and3: T("and", 70.8), third: T("third", 71), hits: T("hits", 72), eight: T("eight", 73.1), plain: T("plain", 73.9), survey: T("survey", 75.1), shares: T("shares", 76.2), only: T("Only", 77), four: T("four", 78.4), step: T("step", 78.8), explaining: T("explaining", 79.6), asking: T("asking", 80.9), reading: T("reading", 82.6), keeping: T("keeping", 84.1), say: T("Say", 86.8) };
const AGENTS = [["READER", "eye", "Reads every paper, keeps the line"], ["INTERVIEWER", "chat", "Turns answers into a family tree"], ["CASEWORKER", "steps", "Explains the plan"], ["CO-HEIR", "people", "Asks each co-heir for a yes"], ["FOLLOW-UP", "notice", "Reads office notices"], ["VALUER", "scale", "Keeps the value range cautious"]];
const ACOL = [C.lviolet, C.lgreen, C.lgold, C.sky, C.lred, C.lviolet];
function agentBadge(g, i, cx, cy, s) { withT(g, cx, cy, 0, s, () => { card(g, -150, -150, 300, 300, { fill: ACOL[i], sh: 8, r: 150 }); icon(g, AGENTS[i][1], 0, -30, 110); text(g, AGENTS[i][0], 0, 80, 34, { maxW: 250 }); }); }
// 19 · six agents and one gate: the agents ring the gate, a case file travels the loop
shot(s6.every, s6.first, {
  tin: "dis", bg: bgPaper(C.lviolet),
  fg(g, t, lt, u) {
    cam2(g, mv(u, 1.0, 1.05), () => {
      const AP = [...Array(7).keys()].map((i) => { const a = -Math.PI / 2 + (i % 6) * Math.PI / 3; return [960 + Math.cos(a) * 470, 470 + Math.sin(a) * 300]; });
      const loop = curve([[(AP[0][0] + AP[5][0]) / 2, (AP[0][1] + AP[5][1]) / 2], ...AP, [(AP[0][0] + AP[1][0]) / 2, (AP[0][1] + AP[1][1]) / 2]], 24);
      route(g, loop, E.io(prog(t, s6.every + 0.05, s6.six + 0.8)), { color: C.violet, lw: 8, dash: [20, 16] });
      const hk = prog(t, s6.six + 0.6, s6.first + 0.4); if (hk > 0) { const p = loop[Math.floor((hk * 0.9 * (loop.length - 1)) % loop.length)]; withT(g, p[0], p[1], 0, 1, () => icon(g, "file", 0, 0, 70), clamp(hk * 5)); }
      for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + i * Math.PI / 3; enter(g, t, s6.every + 0.05 + i * 0.12, 960 + Math.cos(a) * 470, 470 + Math.sin(a) * 300, () => agentBadge(g, i, 0, 0, 0.72), { dy: 18 }); }
      enter(g, t, s6.gate - 0.1, 960, 470, () => gateBadge(g, 0, 0, 1.0, { label: "1 GATE" }), { dy: 12, s0: 0.9 });
    });
    enter(g, t, s6.six, 40, 36, () => tag(g, "6 AI AGENTS · LANGUAGE ONLY", 0, 0, { size: 20, fill: C.violet }), { dy: 0 });
  },
});
cue(s6.six, "pop", 0.25); cue(s6.gate - 0.1, "click", 0.35);
// the spine: three numbered steps across the top, each lights on its spoken word ("first", "Second", "third")
const SPINE = [["1", "READER", s6.first], ["2", "INTERVIEWER", s6.second], ["3", "THE GATE", s6.third]];
layer(s6.first - 0.05, s6.only + 0.01, (g, t) => {
  const kin = ar(t, s6.first - 0.05, 0.45);
  withT(g, 960, 92 - (1 - kin) * 16, 0, 1, () => {
    const xs = [-470, 0, 470];
    g.strokeStyle = C.ink; g.lineWidth = 4; g.setLineDash([12, 10]); g.beginPath(); g.moveTo(xs[0] + 150, 0); g.lineTo(xs[2] - 150, 0); g.stroke(); g.setLineDash([]);
    SPINE.forEach(([n, l, tw], i) => {
      const on = ar(t, tw - 0.05, 0.35), cur = t >= tw - 0.05 && (i === 2 || t < SPINE[i + 1][2] - 0.05);
      withT(g, xs[i], 0, 0, 1 + 0.05 * on * (cur ? 1 : 0), () => {
        card(g, -170, -34, 340, 68, { fill: on > 0.5 ? (cur ? C.gold : C.lgold) : C.card, sh: on > 0.5 ? 5 : 2, r: 34, bw: 4 });
        g.fillStyle = on > 0.5 ? C.ink : "#9b8f98"; g.beginPath(); g.arc(-136, 0, 24, 0, 7); g.fill(); text(g, n, -136, 2, 28, { color: C.card });
        text(g, l, 14, 2, 30, { color: on > 0.5 ? C.ink : "#9b8f98" });
      });
    });
  }, kin);
});
SPINE.forEach(([, , tw]) => cue(tw, "tick", 0.3, { f: 880 }));
// 20 · first, the reader agent goes through every paper
const DOCS = ["PAHANI (RTC)", "DEATH CERTIFICATE", "MUTATION EXTRACT", "FAMILY TREE CERT."];
shot(s6.first, s6.keeps, {
  bg: bgPaper(C.sky),
  fg(g, t, lt, u) {
    cam2(g, mv(u, 1.0, 1.04, 20, -20), () => {
      DOCS.forEach((d, i) => {
        const t0 = s6.first + 0.05 + i * 0.14, rot = (i - 1.5) * 0.04;
        enter(g, t, t0, 330 + i * 420, 500, () => {
          card(g, -180, -250, 360, 500, { fill: C.card, sh: 8 }); text(g, d, 0, -200, 28, { maxW: 320 });
          for (let r = 0; r < 7; r++) { g.fillStyle = "rgba(36,23,38,.16)"; g.fillRect(-140, -140 + r * 50, 280 - (r % 3) * 40, 14); }
          const sc = E.io(prog(t, s6.goes + i * 0.14, s6.goes + 0.7 + i * 0.14)); if (sc > 0 && sc < 1) { g.fillStyle = C.green; g.globalAlpha = 0.8; g.fillRect(-176, -240 + sc * 480, 352, 8); g.globalAlpha = 0.14; g.fillRect(-176, -240, 352, sc * 480); g.globalAlpha = 1; }
          enter(g, t, s6.goes + 0.75 + i * 0.14, 120, 200, () => { g.fillStyle = C.green; g.beginPath(); g.arc(0, 0, 42, 0, 7); g.fill(); icon(g, "check", 0, 0, 56, { color: C.card }); }, { d: 0.35, dy: 8 });
        }, { d: 0.55, dy: 70, rot });
      });
    });
  },
});
cue(s6.first + 0.05, "paper", 0.4); cue(s6.goes + 1.0, "tick", 0.25, { f: 1000 });
// 21 · and keeps the line each fact came from
const FACTS = [["VILLAGE: HOSAHALLI", 0], ["SURVEY NO: 123/2", 1], ["KHATEDAR: RAMAIAH", 2], ["CROP: RAGI", 3]];
shot(s6.keeps, s6.second, {
  bg: bgPaper(C.paper),
  fg(g, t, lt, u) {
    cam2(g, mv(u, 1.0, 1.06, 0, -50, 20, 10), () => {
      const on = t > s6.line;
      pahani(g, 140, 190, 900, 640, { lineMark: on ? 2 : -1, lineColor: C.green });
      const ry = (i) => 190 + 640 * 0.05 + 640 * 0.2 + i * (640 * 0.72 / 4) + 640 * 0.72 / 8;
      FACTS.forEach(([f, row], i) => {
        const t0 = s6.keeps + 0.05 + i * 0.22, k = ar(t, t0, 0.45), y = 280 + i * 150, hot = row === 2 && on;
        if (k <= 0) return;
        g.strokeStyle = hot ? C.green : C.ink; g.lineWidth = hot ? 7 : 4; g.setLineDash([14, 10]); g.globalAlpha = k; g.beginPath(); g.moveTo(1040, ry(row)); g.bezierCurveTo(1150, ry(row), 1150, y, 1240, y); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
        enter(g, t, t0, 1540, y, () => { card(g, -300, -56, 600, 112, { fill: hot ? C.lgreen : C.card, sh: 6 }); text(g, f, -270, 2, 32, { align: "left", maxW: 400 }); chip(g, "LINE " + (row + 1), 210, 0, { size: 24, fill: C.gold, sh: 4 }); }, { dx: 40, dy: 0 });
      });
    });
  },
});
cue(s6.line, "tick", 0.4, { f: 1200 });
// 22 · second, the interviewer turns Gowramma's answers into a family tree
function agentCard(g, i, t) {
  card(g, -320, -280, 640, 560, { fill: C.card, sh: 12 });
  g.fillStyle = ACOL[i]; rr(g, -320, -280, 640, 150, 12); g.fill(); g.strokeStyle = C.ink; g.lineWidth = 4; rr(g, -320, -280, 640, 560, 12); g.stroke();
  icon(g, AGENTS[i][1], -220, -205, 90); text(g, AGENTS[i][0], -150, -226, 46, { align: "left", maxW: 440 }); text(g, `AGENT ${i + 1} OF 6 · LANGUAGE`, -150, -176, 22, { align: "left", color: C.violet });
  text(g, AGENTS[i][2], 0, -80, 36, { f: FB, weight: "800", maxW: 580 });
  withT(g, 0, 110, 0, 1, () => {
    if (i === 0) withT(g, 0, 0, 0, 0.42, () => pahani(g, -540, -300, 1080, 600, { hl: 2, hlk: 1, hlColor: C.lviolet }));
    if (i === 1) { bubble(g, -270, -100, 540, 120, { fill: C.lgreen, sh: 4 }); text(g, "ಪಹಣಿಯಲ್ಲಿ ಯಾರ ಹೆಸರಿದೆ?", 0, -40, 38, { f: FB, weight: "800", maxW: 500 }); bubble(g, -230, 40, 500, 100, { fill: C.sky, sh: 4, tail: "right" }); text(g, "GOWRAMMA'S ANSWERS", 20, 90, 28); }
    if (i === 2) ["1  Collect the papers", "2  Interview the family", "3  File with the office"].forEach((s, j) => { card(g, -260, -100 + j * 72, 520, 58, { fill: j === 0 ? C.lgreen : C.paper, sh: 3 }); text(g, s, -235, -70 + j * 72, 28, { align: "left", f: FB, weight: "700" }); });
    if (i === 3) { bubble(g, -270, -80, 540, 160, { fill: C.sky, sh: 4 }); text(g, "Do you agree to", 0, -24, 36, { f: FB, weight: "800" }); text(g, "the family's plan?", 0, 26, 36, { f: FB, weight: "800" }); }
    if (i === 4) { card(g, -200, -110, 400, 220, { fill: C.paper, sh: 4 }); text(g, "OFFICE NOTICE", 0, -70, 28); for (let r = 0; r < 3; r++) { g.fillStyle = "rgba(36,23,38,.2)"; g.fillRect(-160, -30 + r * 40, 320 - r * 60, 14); } chip(g, "→ NEXT STEP ADDED", 0, 120, { size: 22, fill: C.lgreen, sh: 3 }); }
    if (i === 5) { text(g, "VALUE RANGE", 0, -60, 28, { color: C.violet }); g.fillStyle = C.lgreen; rr(g, -250, -20, 500, 40, 20); g.fill(); g.fillStyle = C.green; rr(g, -110, -20, 220, 40, 20); g.fill(); text(g, "LOW", -110, 50, 24); text(g, "HIGH", 110, 50, 24); }
  });
}
shot(s6.second, s6.and3, {
  bg: bgPaper(C.lgreen),
  fg(g, t, lt, u) {
    cam2(g, mv(u, 1.0, 1.04, 10, -10), () => {
      enter(g, t, s6.second, 520, 520, () => withT(g, 0, 0, -0.015, 0.82, () => agentCard(g, 1, t)), { d: 0.55, dx: -40, dy: 0 });
      const ak = ar(t, s6.answers - 0.1, 0.5); if (ak > 0) { g.save(); g.globalAlpha = ak; g.strokeStyle = C.ink; g.lineWidth = 8; g.lineCap = "round"; g.beginPath(); g.moveTo(820, 520); g.lineTo(820 + 120 * ak, 520); g.stroke(); g.beginPath(); g.moveTo(920 + 20 * ak, 490); g.lineTo(950 + 20 * ak - 10, 520); g.lineTo(920 + 20 * ak, 550); g.stroke(); g.restore(); }
      enter(g, t, s6.answers - 0.2, 1420, 520, () => { card(g, -420, -250, 840, 500, { fill: C.card, sh: 10 }); text(g, "THE FAMILY TREE", 0, -205, 30, { color: C.violet }); familyTree(g, t, s6.family - 0.3, 0, 40, 0.62, { step: 0.13 }); }, { dx: 50, dy: 0 });
    });
  },
});
cue(s6.answers - 0.2, "swipe", 0.25);
// 23 · third, that tree hits the gate: eight checks in plain code, from the survey number to the shares
const CHECKS = ["Every fact points to its line", "All papers present", "One survey number everywhere", "Land sizes add up", "Same man under every spelling", "Dates fall in order", "Every heir is on the family tree", "Shares total exactly one"];
function checklist(g, t, t0, step, x, y, s, { fail = -1, failT = 1e9, hot = 0, enterT = -1e9, ring = -1, ringK = 0 } = {}) {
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
      if (i === ring && ringK > 0) { g.strokeStyle = C.gold; g.lineWidth = 7; g.globalAlpha = ringK; rr(g, -480, yy - 40, 960, 80, 18); g.stroke(); g.globalAlpha = 1; }
      if (k <= 0) return;
      withT(g, (1 - k) * 30, yy, 0, 1, () => {
        text(g, String(i + 1), -440, 0, 34, { color: C.violet }); text(g, c, -390, 2, 36, { align: "left", f: FB, weight: "700", maxW: 640 });
        const isFail = i === fail && t > failT; chip(g, isFail ? "REFUSED" : "PASS", 380, 0, { size: 24, fill: isFail ? C.red : C.lgreen, color: isFail ? C.card : C.green, sh: 4 });
      }, k);
    });
  });
}
shot(s6.and3, s6.only, {
  bg: bgPaper(C.lgreen),
  fg(g, t, lt, u) {
    cam2(g, mv(u, 1.0, 1.04, 0, -20, 0, 0), () => {
      const STEP = (s6.shares - s6.eight - 0.1) / 7;
      const ring = t < s6.shares - 0.05 ? 2 : 7, ringK = t > s6.survey - 0.05 ? ar(t, ring === 2 ? s6.survey - 0.05 : s6.shares - 0.05, 0.3) : 0;
      checklist(g, t, s6.eight, STEP, 1200, 520, 0.76, { enterT: s6.and3 - 0.05, hot: E.out(prog(t, s6.plain, s6.plain + 0.5)), ring, ringK });
      // the tree arrives at the gate
      const hk = E.io(prog(t, s6.hits - 0.1, s6.hits + 0.55));
      enter(g, t, s6.and3, 0, 0, () => withT(g, lerp(380, 820, hk), 520, 0, lerp(1, 0.3, hk), () => { card(g, -250, -170, 500, 340, { fill: C.card, sh: 8 }); text(g, "THE TREE", 0, -130, 28, { color: C.violet }); familyTree(g, 99, 0, 0, 40, 0.34); }, 1 - clamp((hk - 0.75) / 0.25)), { dy: 20, s0: 1 });
    });
  },
});
cue(s6.hits + 0.4, "paper", 0.3); for (let i = 0; i < 8; i++) cue(s6.eight + i * (s6.shares - s6.eight - 0.1) / 7, "tick", 0.15, { f: 620 + i * 40 });
// 24 · only then do the other four step in (after the gate)
shot(s6.only, s6.explaining, {
  bg: bgPaper(C.sky),
  fg(g, t, lt, u) {
    cam2(g, mv(u, 1.0, 1.05), () => {
      enter(g, t, s6.only, 300, 470, () => { gateBadge(g, 0, 0, 1, { label: "GATE PASSED", sub: "8 OF 8 CHECKS" }); }, { dy: 16 });
      const rk = ar(t, s6.only + 0.3, 0.6); if (rk > 0) { g.save(); g.globalAlpha = rk; g.strokeStyle = C.ink; g.lineWidth = 8; g.lineCap = "round"; g.setLineDash([18, 14]); g.beginPath(); g.moveTo(565, 470); g.lineTo(565 + 120 * rk, 470); g.stroke(); g.restore(); }
      for (let i = 2; i < 6; i++) enter(g, t, s6.only + 0.35 + (i - 2) * 0.16, 830 + (i - 2) * 270, 470, () => agentBadge(g, i, 0, 0, 0.8), { dy: 20 });
      enter(g, t, s6.four - 0.1, 1235, 720, () => chip(g, "THE OTHER FOUR AGENTS", 0, 0, { size: 32, fill: C.card }), { dy: 12 });
    });
  },
});
cue(s6.only + 0.35, "pop", 0.25);
// 25 · the four at work: the camera travels card to card and lands on each one's word
function strip(g, t, focus) {
  for (let i = 0; i < 6; i++) { const x = 960 + (i - focus) * 760, d = Math.abs(i - focus); if (x < -400 || x > 2320) continue; withT(g, x, 470, 0, lerp(1, 0.84, clamp(d)), () => { agentCard(g, i, t); g.fillStyle = `rgba(247,241,225,${0.5 * clamp(d)})`; rr(g, -324, -284, 662, 582, 14); g.fill(); }); }
}
const stripFocus = (t, keys) => { let f = keys[0][1]; for (let i = 1; i < keys.length; i++) { const [w, v] = keys[i], p = E.io(prog(t, w - 0.75, w + 0.05)); f = lerp(f, v, p); } return f + 0.04 * prog(t, keys[0][0], keys[keys.length - 1][0] + 2); };
const SK = [[s6.explaining, 1.8], [s6.explaining + 0.15, 2], [s6.asking, 3], [s6.reading, 4], [s6.keeping, 5]];
shot(s6.explaining, s6.say, {
  bg: (g, t) => { paperBG(g, C.paper); dotsBG(g, "rgba(90,62,142,.10)", 54, 3.5, -stripFocus(t, SK) * 220, 0); },
  fg(g, t) { strip(g, t, stripFocus(t, SK)); },
});
cue(s6.asking - 0.3, "swipe", 0.2); cue(s6.reading - 0.3, "swipe", 0.2); cue(s6.keeping - 0.3, "swipe", 0.2);

// =====================================================================================================
// SCENE 7 · THE INCIDENT: 5/4 REFUSED (87.0 - 106.1)
// =====================================================================================================
const s7 = { say: T("Say", 86.8), draft: T("draft", 87.2), heirs: T("heirs", 88.2), quarter: T("quarter", 88.6), which: T("which", 89.7), five2: T("five", 92), quarters: T("quarters", 92.3), field: T("field", 93.2), the: T("The", 94), gate: T("gate", 94.3), refused: T("refused", 95.3), it: T("It", 97), nothing: T("nothing", 98.2), shows: T("shows", 98.8), law: T("law", 100.2), one: T("one", 101.7), fifth: T("fifth", 102), each: T("each", 102.5), nobody: T("nobody", 103.4), fraction: T("fraction", 105.3), across: T("Across", 106.5) };
// 26 · a draft gives five heirs a quarter each; the land is one whole
shot(s7.say, s7.which, {
  bg: bgPaper(C.paper),
  fg(g, t, lt, u) {
    cam2(g, mv(u, 1.0, 1.04, 20, -20), () => {
      enter(g, t, s7.say, 560, 480, () => {
        withT(g, 0, 0, -0.03, 0.82, () => {
          card(g, -330, -400, 660, 800, { fill: C.card, sh: 10 }); text(g, "DRAFT", -280, -330, 54, { align: "left" }); tag(g, "WRITTEN BY A MODEL", 290, -356, { size: 20, fill: C.violet, align: "right" });
          HEIRS.forEach((h, i) => { const pk = ar(t, s7.draft + i * 0.16, 0.4); if (pk < 1) { g.fillStyle = `rgba(36,23,38,${0.07 * (1 - pk)})`; rr(g, -280, -250 + i * 130, 560, 100, 12); g.fill(); } });
          HEIRS.forEach((h, i) => enter(g, t, s7.draft + i * 0.16, 0, -200 + i * 130, () => { card(g, -280, -50, 560, 100, { fill: HCOL[i], sh: 4 }); text(g, h, -250, 2, 40, { align: "left" }); text(g, "¼", 220, 4, 64); }, { dy: 14 }));
        });
      }, { d: 0.55, dx: -50, dy: 0 });
      enter(g, t, s7.heirs, 1360, 450, () => {
        g.fillStyle = C.ink; g.beginPath(); g.arc(12, 12, 300, 0, 7); g.fill(); g.fillStyle = C.card; g.beginPath(); g.arc(0, 0, 300, 0, 7); g.fill(); g.lineWidth = 6; g.strokeStyle = C.ink; g.stroke();
        pie(g, 0, 0, 262, [0.25, 0.25, 0.25, 0.25], HCOL, { k: E.io(prog(t, s7.quarter, s7.which - 0.1)), labels: HEIRS.slice(0, 4), lsize: 28 });
        text(g, "THE FIELD = 1", 0, 350, 38, { color: C.green });
      }, { d: 0.55, dy: 20 });
    });
  },
});
cue(s7.draft, "paper", 0.3);
// 27 · which sounds fair until you notice that's five quarters of one field (the cards stay at full ink)
shot(s7.which, s7.the, {
  bg: bgPaper(C.lred, { light: [960, 600] }),
  fg(g, t, lt, u) {
    const foc = E.cam(prog(t, s7.five2 - 0.1, s7.five2 + 1.1));
    cam2(g, { z: 1 + 0.015 * EC(u) + 0.06 * foc, x: 0, y: -50 * foc, r: 0 }, () => {
      for (let i = 0; i < 5; i++) enter(g, t, s7.which + i * 0.12, 960 + (i - 2) * 250, 290 - 14 * ar(t, s7.five2, 0.5), () => { card(g, -88, -88, 176, 176, { fill: HCOL[i], sh: 6 }); text(g, "¼", 0, 6, 112); if (i < 4) text(g, "+", 125, 0, 72); }, { d: 0.45, dy: 24 });
      enter(g, t, s7.five2, 870, 650, () => { card(g, -460, -170, 920, 340, { fill: C.card, sh: 10, r: 24 }); text(g, "=", -330, 0, 170, { color: C.ink }); text(g, "5/4", 70, 8, 300, { color: C.red }); }, { d: 0.6, s0: 0.9, dy: 18 });
      enter(g, t, s7.field - 0.1, 1560, 650, () => { card(g, -170, -84, 340, 168, { fill: C.card, sh: 8 }); text(g, "NOT 1", 0, 6, 84, { color: C.red }); }, { d: 0.5, rot: -0.05 });
    });
  },
});
cue(s7.five2, "thump", 0.4);
// 28 · the gate stamps it refused (the film's one settle), then holds through the pause
shot(s7.the, s7.it, {
  bg: bgPaper(C.paper),
  fg(g, t, lt, u) {
    const land = s7.refused + 0.08, pz = 1 + 0.015 * EC(u) + 0.1 * E.cam(prog(t, land - 0.05, land + 1.0));
    cam2(g, { z: pz, x: 0, y: (pz - 1) * 70, r: 0 }, () => {
      checklist(g, t, -100, 0.01, 960, 470, 0.78, { fail: 7, failT: land });
      if (t < land) { const d = E.in(prog(t, s7.gate, land)); stampTool(g, 960, lerp(-260, 420, d), lerp(1.25, 1, d), C.red); }
      else {
        g.fillStyle = `rgba(247,241,225,${0.8 * ar(t, land, 0.4)})`; rr(g, 960 - 420, 470 - 380, 840, 760, 12); g.fill();
        stampMark(g, "REFUSED", 960, 470, { sc: 1 + 0.025 * Math.exp(-(t - land) * 8) * Math.sin((t - land) * 18 + 0.4), rot: -0.1, size: 170, h: 240, sub: "SHARES MUST TOTAL EXACTLY ONE" });
        const up = E.out(prog(t, land + 0.08, land + 0.6)); if (up < 1) stampTool(g, 960, lerp(420, -300, up), 1, C.red);
      }
    });
  },
});
HITS.push({ t: s7.refused + 0.08, amp: 0.4 }); cue(s7.refused + 0.08, "slap", 0.75); cue(s7.refused + 0.1, "boom", 0.4);
// 29 · it sends the lender nothing
shot(s7.it, s7.shows, {
  sim: "SIMULATED LENDER", bg: bgPaper(C.sky),
  fg(g, t, lt, u) {
    cam2(g, mv(u, 1.0, 1.05, 0, -20), () => {
      const red = t > s7.nothing;
      withT(g, 1240, 470, 0, 1, () => { card(g, -440, -300, 880, 600, { fill: C.card, sh: 12 }); icon(g, "bank", -340, -210, 90); text(g, "LENDER INBOX", -260, -210, 50, { align: "left" }); g.fillStyle = C.ink; g.fillRect(-390, -150, 780, 5);
        text(g, "0", -190, 60, 280, { color: red ? C.red : C.ink }); text(g, "NEW FILES", 40, 60, 60, { align: "left" }); });
      const f = E.out(prog(t, s7.it - 0.2, s7.nothing - 0.1)); withT(g, lerp(-40, 560, f), 470, lerp(0.15, 0, f), 1, () => icon(g, "file", 0, 0, 200));
      g.fillStyle = C.red; g.globalAlpha = ar(t, s7.it, 0.4); rr(g, 680, 220, 14, 500, 7); g.fill(); g.globalAlpha = 1;
    });
  },
});
cue(s7.nothing, "thump", 0.4);
// 30 · and shows the family: the real app, a slow zoom onto the refused check and the line it cites
shot(s7.shows, s7.one, {
  bg: bgPaper(C.paper),
  fg(g, t, lt, u) {
    const z = E.io(prog(t, s7.shows, s7.law));
    const src = [lerp(0, 1000, z), lerp(0, 330, z), lerp(1600, 620, z), lerp(900, 349, z)];
    photo(g, img.refused, 160, 100, 1600, 900, src);
    tag(g, "THE REAL VAMSHA APP · A SYNTHETIC CASE", 160, 40, { size: 20, fill: C.green });
    if (z > 0.95) { const k = ar(t, s7.law + 0.1, 0.4); const by = 100 + (475 - 330) / 349 * 900 - 10, bh = 70 / 349 * 900; g.strokeStyle = C.red; g.lineWidth = 10; g.globalAlpha = k; rr(g, 150, by, 1620 * k, bh, 16); g.stroke(); g.globalAlpha = 1; enter(g, t, s7.law + 0.2, 1460, by - 50, () => chip(g, "CHECK 8 · THE LINE IT CITES", 0, 0, { size: 28, fill: C.red, color: C.card }), { dy: 10 }); }
  },
});
cue(s7.law + 0.1, "blip", 0.3, { f: 700 });
// 31 · what the law actually gives: one fifth each, and five fifths make one field
shot(s7.one, s7.across, {
  bg: bgPaper(C.lgreen),
  fg(g, t, lt, u) {
    cam2(g, mv(u, 1.0, 1.04), () => {
      enter(g, t, s7.one, 960, 130, () => chip(g, "WHAT THE LAW GIVES", 0, 0, { size: 34, fill: C.card }), { dy: -12 });
      for (let i = 0; i < 5; i++) enter(g, t, s7.one + 0.05 + i * 0.1, 960 + (i - 2) * 290, 380, () => { card(g, -125, -130, 250, 260, { fill: HCOL[i], sh: 6 }); text(g, "⅕", 0, -20, 120); text(g, HEIRS[i], 0, 86, 28, { maxW: 220 }); if (i < 4) text(g, "+", 145, -20, 60); }, { d: 0.45, dy: 24 });
      enter(g, t, s7.each, 960, 680, () => { card(g, -420, -90, 840, 180, { fill: C.card, sh: 10, r: 24 }); text(g, "= 1 FIELD", -60, 6, 96, { color: C.green }); g.fillStyle = C.green; g.beginPath(); g.arc(310, 0, 52, 0, 7); g.fill(); icon(g, "check", 310, 0, 64, { color: C.card }); }, { d: 0.55, dy: 20, s0: 0.92 });
    });
  },
});
cue(s7.one + 0.05, "pop", 0.25); cue(s7.each, "chime", 0.4);

// =====================================================================================================
// SCENE 8 · THE NUMBER (106.8 - 116.4)
// =====================================================================================================
const s8 = { across: T("Across", 106.5), cases: T("cases", 109), none: T("none", 110), flawed: T("flawed", 111.7), all: T("all", 113.9), clean: T("clean", 114.5), did: T("did", 115.2), mahesh: T("Mahesh's", 116.3) };
const TILE = (i) => { const c = i % 20, r = (i / 20) | 0; return [240 + c * 76, 250 + r * 50]; };
const FLAWED = (() => { const idx = [...Array(240).keys()].sort((a, b) => hash(a, 5) - hash(b, 5)); const s = new Set(idx.slice(0, 140)); return (i) => s.has(i); })();
const tileCard = (g, fill, stroke = C.ink) => { card(g, -30, -20, 60, 40, { fill, sh: 3, r: 6, bw: 3, stroke }); g.fillStyle = "rgba(36,23,38,.25)"; g.fillRect(-18, -8, 36, 5); g.fillRect(-18, 4, 24, 5); };
// tiles fill in a diagonal wave that is already under way on the cut (no empty grid, no "0 cases" frame)
const tileT0 = (i) => { const c = i % 20, r = (i / 20) | 0; return s8.across - 0.45 + (c + r) / 31 * 1.9; };
// 32 · across 240 synthetic cases (a whip carries the scene change into the numbers)
shot(s8.across, s8.none, {
  tin: "whip", bg: bgPaper(C.paper),
  fg(g, t, lt, u) {
    cam2(g, mv(u, 1.04, 1.0), () => {
      g.save(); g.strokeStyle = "rgba(36,23,38,.13)"; g.lineWidth = 3; g.setLineDash([8, 6]); for (let i = 0; i < 240; i++) { const [x, y] = TILE(i); rr(g, x - 30, y - 20, 60, 40, 6); g.stroke(); } g.restore();
      let n = 0; for (let i = 0; i < 240; i++) { const [x, y] = TILE(i), k = ar(t, tileT0(i), 0.35); if (k > 0.5) n++; if (k <= 0) continue; withT(g, x, y + (1 - k) * 12, 0, 1, () => tileCard(g, C.card), k); }
      n = Math.max(n, 24); withT(g, 960, 130, 0, 1, () => { card(g, -380, -56, 760, 112, { fill: C.gold, sh: 8 }); text(g, `${n} SYNTHETIC CASES`, 0, 4, 56); });
    });
    tag(g, "240 SYNTHETIC CASES · npm run bench", 1880, 36, { size: 20, fill: C.green, align: "right" });
  },
});
cue(s8.cases, "tick", 0.35, { f: 900 });
// 33 · none of the 140 flawed files reached a lender, and all 100 clean ones did; 100 of 100 planted misreads caught
shot(s8.none, s8.mahesh, {
  bg: bgPaper(C.paper),
  fg(g, t, lt, u) {
    const sep = E.io(prog(t, s8.none, s8.none + 1.2)), dim = 1 - 0.6 * ar(t, s8.flawed - 0.1, 0.5);
    cam2(g, mv(u, 1.0, 1.04), () => {
      g.save(); g.globalAlpha = dim;
      let fi = 0, ci = 0;
      for (let i = 0; i < 240; i++) { const [x0, y0] = TILE(i), fl = FLAWED(i), j = fl ? fi++ : ci++; const tx = (fl ? 150 : 1250) + (j % 14) * 40, ty = 330 + ((j / 14) | 0) * 34; const k = E.io(clamp(sep * 1.3 - hash(i, 9) * 0.3)); withT(g, lerp(x0, tx, k), lerp(y0, ty, k), 0, lerp(1, 0.6, k), () => tileCard(g, fl && k > 0.5 ? C.lred : !fl && k > 0.5 ? C.lgreen : C.card, fl && k > 0.5 ? C.red : C.ink)); }
      enter(g, t, s8.none + 0.9, 410, 250, () => chip(g, "140 FLAWED · REFUSED", 0, 0, { size: 28, fill: C.red, color: C.card }), { dy: 10 });
      enter(g, t, s8.none + 1.05, 1510, 250, () => chip(g, "100 CLEAN", 0, 0, { size: 28, fill: C.lgreen, color: C.green }), { dy: 10 });
      g.restore();
      enter(g, t, s8.flawed - 0.1, 960, 540, () => { card(g, -580, -140, 1160, 280, { fill: C.card, sh: 12 }); text(g, "0", -420, 6, 220, { color: C.red }); text(g, "OF 140 FLAWED FILES", 70, -44, 56); text(g, "REACHED A LENDER", 70, 44, 56, { color: C.red }); }, { d: 0.55, dy: 30 });
      enter(g, t, s8.all, 960, 750, () => chip(g, "100 OF 100 CLEAN FILES WENT THROUGH", 0, 0, { size: 34, fill: C.lgreen, color: C.green }), { dy: 12 });
      enter(g, t, s8.did - 0.1, 960, 840, () => chip(g, "100 OF 100 PLANTED MISREADS CAUGHT", 0, 0, { size: 30, fill: C.card }), { dy: 12 });
    });
  },
});
cue(s8.flawed - 0.05, "thump", 0.45); cue(s8.all, "pop", 0.25);

// =====================================================================================================
// SCENE 9 · THE OUTPUT FOR MAHESH (116.4 - 128.8)
// =====================================================================================================
const s9 = { mahesh: T("Mahesh's", 116.3), clean: T("clean", 117.9), so: T("so", 118.6), lakshmi: T("Lakshmi", 119.5), yes: T("yes", 120.2), and: T("And", 122), same: T("same", 124), with: T("with", 125), file: T("file", 125.4), officer: T("officer", 125.9), check: T("check", 126.6), line: T("line", 126.9), by: T("by", 127.2), line2: T("line", 127.5), under: T("Underneath", 128.5), every: T("every", 129.2) };
// 34 · Mahesh's case comes out clean, so his sister...: a calm paper map, Hosahalli to Bengaluru (not over-zoomed)
const KMAP = { x: 650, y: 150, w: 620, h: 760 }, KP = (p) => [KMAP.x + p[0] * KMAP.w, KMAP.y + p[1] * KMAP.h];
function routeMap(g, t, a, b, r0, r1) {
  const H = KP(PLACE.hosahalli), B = KP(PLACE.bengaluru), e = E.cam(prog(t, a, b + 0.3)), z = lerp(1.32, 1.0, e);
  const cx = lerp(lerp(H[0], 960, 0.35), 960, e), cy = lerp(lerp(H[1], 540, 0.35), 540, e);
  cam2(g, { z, x: -(cx - 960) * z, y: -(cy - 540) * z, r: 0 }, () => {
    kaShape(g, KMAP.x, KMAP.y, KMAP.w, KMAP.h, { fill: "#E4EBCB", lw: 6 / z });
    withT(g, KMAP.x + 0.52 * KMAP.w, KMAP.y + 0.36 * KMAP.h, 0, 1, () => text(g, "KARNATAKA", 0, 0, 30, { color: C.violet, ls: 6 }), 0.85);
    const pts = curve([H, [H[0] + 110, H[1] - 40], [B[0] - 60, B[1] - 90], B], 40);
    route(g, pts, E.io(prog(t, r0, r1)), { lw: 9 / z, color: C.red });
    pin(g, t, a - 0.3, H[0], H[1], "ಹೊಸಹಳ್ಳಿ", { color: C.green, side: -1, kn: true, sc: 1.1 / z });
    pin(g, t, r1 - 0.3, B[0], B[1], "BENGALURU", { color: C.violet, side: 1, sc: 1.1 / z });
  });
}
shot(s9.mahesh, s9.lakshmi, {
  tin: "dis",
  bg(g, t) { mapPaper(g, t); },
  fg(g, t, lt, u) {
    routeMap(g, t, s9.mahesh, s9.lakshmi, s9.so - 0.1, s9.lakshmi - 0.1);
    enter(g, t, s9.clean - 0.05, 400, 300, () => chip(g, "CASE: CLEAN · 8 OF 8 CHECKS", 0, 0, { size: 30, fill: C.lgreen, color: C.green }), { dy: 12 });
    enter(g, t, s9.mahesh + 0.1, 40, 36, () => mapTag(g, 0, 0), { dy: 0 });
  },
});
cue(s9.clean, "pop", 0.25); cue(s9.lakshmi - 0.4, "pop", 0.22);
// 35 · his sister Lakshmi says yes by voice note (in her Bengaluru flat)
shot(s9.lakshmi, s9.and, {
  sim: "SIMULATED REPLY",
  gl(t, lt, u) { return { set: "flat", cam: cam(u, [200.4, 1.7, 5.0], [199.9, 1.72, 4.3], [199.15, 1.6, 1.8], [199.1, 1.62, 1.8], 36, 32, 0, 0, t), cast: [["lakshmi", 198.6, 1.8, 0.35, "voice", "happy", 0, "phone"]] }; },
  fg(g, t) {
    nameCard(g, t, s9.lakshmi + 0.05, 120, 170, "LAKSHMI", "HIS SISTER · IN BENGALURU");
    enter(g, t, s9.lakshmi + 0.3, 1420, 330, () => { bubble(g, -380, -90, 760, 180, { fill: C.lgreen, tail: "left", sh: 8 }); g.fillStyle = C.green; g.beginPath(); g.arc(-290, 0, 46, 0, 7); g.fill(); g.fillStyle = C.card; g.beginPath(); g.moveTo(-306, -24); g.lineTo(-306, 24); g.lineTo(-268, 0); g.fill(); for (let i = 0; i < 22; i++) { const h = 16 + Math.abs(Math.sin(i * 1.7 + t * 3.2)) * 56; g.fillStyle = C.ink; rr(g, -210 + i * 24, -h / 2, 12, h, 6); g.fill(); } }, { dy: 16 });
    { const st = stampAnim(t, s9.yes + 0.2); if (st.on) { g.save(); g.globalAlpha = st.alpha * 0.92; card(g, 1440 - 330, 620 - 115, 660, 230, { fill: C.card, sh: 8, r: 18, bw: 0 }); g.restore(); } }
    stampAt(g, t, s9.yes + 0.2, "CONSENT ✓", 1440, 620, { color: C.green, rot: -0.08, size: 62, h: 104, sub: "VOICE NOTE, SAVED TO THE CASE" });
  },
});
cue(s9.yes + 0.2, "slap", 0.35);
// 36 · and this time he walks back to the same counter (a whip carries the return to the bank)
shot(s9.and, s9.with, {
  tin: "whip", sim: "SIMULATED BANK",
  gl(t, lt, u) { const z = lerp(9.4, 4.2, E.cam(prog(t, s9.and, s9.with - 0.2))); return { set: "bank", cam: cam(u, [104.2, 2.5, 12.2], [102.6, 2.0, 10.0], [99, 1.6, 4], [97.8, 1.35, 3], 44, 40, 0.02, 0, t), cast: [["mahesh", 97.4, z, Math.PI, z > 4.3 ? "walkpaper" : "present", "happy", 0, "file"], ["officer", BANKO[0], BANKO[1], 0, "idle", "neutral"]] }; },
  fg(g, t) { enter(g, t, s9.same, 960, 140, () => chip(g, "THE SAME COUNTER", 0, 0, { size: 32, fill: C.sky }), { dy: -14 }); },
});
// 37 · with a file the officer can check line by line: each line ticks, then the stamp
const FILE_LINES = [["THE HEIR TREE · 5 HEIRS, 1/5 EACH", "file"], ["EVIDENCE · EACH FACT WITH ITS LINE", "officer"], ["A CAUTIOUS VALUE RANGE", "check"]];
shot(s9.with, s9.line2 + 0.35, {
  sim: "SIMULATED BANK",
  gl(t, lt, u) { const land = s9.line + 0.05, sk = prog(t, land - 0.9, land); return { set: "bank", blur: 2, cam: cam(u, [97.6, 1.58, 4.5], [97.6, 1.55, 4.15], [97.6, 1.2, 0.6], [97.6, 1.25, 0.6], 44, 42, 0, 0, t), cast: [["officer", 97.6, 0.9, 0, sk > 0 && sk < 1 ? "stamp" : t >= land ? "nod" : "idle", "happy", sk]] }; },
  fg(g, t) {
    enter(g, t, s9.with, 960, 600, () => {
      withT(g, 0, 0, -0.02, 0.7, () => {
        card(g, -520, -300, 1040, 600, { fill: C.gold, sh: 10 }); text(g, "THE CASE FILE", 0, -220, 54);
        const tt = [s9.file + 0.1, s9.officer + 0.1, s9.check - 0.05];
        FILE_LINES.forEach(([l], i) => { card(g, -460, -140 + i * 130, 920, 104, { fill: C.card, sh: 4 }); text(g, l, -420, -88 + i * 130, 34, { align: "left", maxW: 720 }); const k = ar(t, tt[i], 0.3); if (k > 0) withT(g, 400, -88 + i * 130, 0, lerp(0.6, 1, E.pop(k)), () => { g.fillStyle = C.green; g.beginPath(); g.arc(0, 0, 36, 0, 7); g.fill(); icon(g, "check", 0, 0, 48, { color: C.card }); }, k); });
      });
    }, { d: 0.55, dy: 80, s0: 1 });
    stampAt(g, t, s9.line + 0.05, "VERIFIED", 960, 640, { color: C.green, rot: -0.08, size: 96, h: 150 });
  },
});
[s9.file + 0.1, s9.officer + 0.1, s9.check].forEach((x) => cue(x, "tick", 0.25, { f: 1000 })); cue(s9.line + 0.05, "slap", 0.5);
// 38 · the payoff: Mahesh's reaction, the reverse of the shot where his face fell (same framing, now he smiles and nods)
shot(s9.line2 + 0.35, s9.every, {
  sim: "SIMULATED BANK",
  gl(t, lt, u) { return { set: "bank", cam: cam(u, [98.25, 1.6, 2.5], [98.2, 1.58, 2.6], [97.6, 1.5, 4.0], [97.6, 1.52, 4.0], 38, 34, 0, 0, t), cast: [["mahesh", BANKM[0], BANKM[1], Math.PI, "nod", "happy", 0, "file"]] }; },
});
cue(s9.line2 + 0.4, "chime", 0.4);

// =====================================================================================================
// SCENE 10 · HOW WE BUILT IT (128.8 - 148.1)
// =====================================================================================================
const s10 = { every: T("every", 129.2), saved: T("saved", 130), so: T("So", 132.5), crashed: T("crashed", 133.3), worker: T("worker", 134), six: T("six", 134.3), times: T("times", 134.7), kill: T("kill", 135.3), nine: T("nine", 135.9), across: T("across", 136.5), forty: T("forty", 137), nothing: T("nothing", 138), lost: T("lost", 138.6), twice: T("twice", 139.5), it: T("It", 140.4), offline: T("offline", 141), one: T("one", 141.7), command: T("command", 142), and: T("and", 142.8), agents: T("agents", 143.5), locally: T("locally", 144.4), with: T("with", 145.4), plug: T("plug-in", 146.4), a: T("A", 148) };
// 39 · underneath: three layers, and what each one stops; the bottom one lights on "every step is saved"
const LAYERS3 = [["6 AGENTS", "LANGUAGE ONLY", "STOPS: AI DECIDING WHO OWNS WHAT", C.lviolet, "chat"], ["THE GATE", "8 PLAIN-CODE CHECKS", "STOPS: A FLAWED FILE GOING OUT", C.lgreen, "lock"], ["THE QUEUE", "EVERY STEP SAVED FIRST", "STOPS: LOST OR DOUBLED WORK", C.lgold, "file"]];
shot(s10.every, s10.so, {
  tin: "dis", bg: bgPaper(C.paper),
  fg(g, t, lt, u) {
    const hot = ar(t, s10.saved - 0.05, 0.4);
    cam2(g, mv(u, 1.0, 1.05, 0, 0, 0, -30), () => {
      enter(g, t, s10.every, 960, 140, () => text(g, "UNDERNEATH · WHAT EACH LAYER STOPS", 0, 0, 44, { color: C.violet }), { dy: 10 });
      LAYERS3.forEach(([n, d, stop, col, ic], i) => enter(g, t, s10.every + 0.05 + i * 0.16, 960, 330 + i * 200, () => {
        const isQ = i === 2; card(g, -760, -84, 1520, 168, { fill: isQ && hot > 0 ? C.gold : col, sh: 8, r: 16 });
        if (isQ && hot > 0) { g.strokeStyle = C.ink; g.lineWidth = 8 * hot; rr(g, -770, -94, 1540, 188, 20); g.stroke(); }
        icon(g, ic, -680, 0, 80); text(g, n, -600, -22, 50, { align: "left" }); text(g, d, -600, 36, 34, { align: "left", f: FB, weight: "800", color: C.green });
        text(g, stop, 720, 4, 32, { align: "right", color: C.ink, maxW: 760 });
      }, { dy: 24 }));
    });
  },
});
cue(s10.every + 0.05, "paper", 0.3); cue(s10.saved, "click", 0.35);
// 40 · so when we crashed the worker six times with kill -9, across forty cases, nothing was lost or sent twice
const KILLS = [s10.crashed, s10.worker, s10.six, s10.times, s10.kill, s10.nine];
shot(s10.so, s10.it, {
  bg: bgPaper(C.lviolet),
  fg(g, t, lt, u) {
    let n = 0; KILLS.forEach((k) => { if (t >= k) n++; });
    cam2(g, mv(u, 1.0, 1.05), () => {
      enter(g, t, s10.so, 960, 450, () => {
        card(g, -620, -300, 1240, 600, { fill: C.card, sh: 12 }); g.fillStyle = C.violet; rr(g, -620, -300, 1240, 80, 12); g.fill(); text(g, "THE WORKER · 40 CASES", -580, -258, 32, { align: "left", color: C.card });
        text(g, `CRASHES: ${n}`, 580, -258, 32, { align: "right", color: C.card });
        const p40 = Math.min(40, Math.floor(prog(t, s10.so, s10.nothing) * 40) + 1);
        text(g, `case ${String(p40).padStart(2, "0")} / 40`, -580, -160, 44, { align: "left", f: FB, weight: "700" });
        g.fillStyle = C.lgreen; rr(g, -580, -110, 1160, 40, 20); g.fill(); g.fillStyle = C.green; rr(g, -580, -110, 1160 * p40 / 40, 40, 20); g.fill();
        for (let i = 0; i < 6; i++) { const on = t >= KILLS[i], k = ar(t, KILLS[i], 0.3); withT(g, -470 + i * 188, 70, 0, 1, () => { card(g, -80, -70, 160, 140, { fill: on ? C.lred : C.paper, sh: on ? 4 : 0, bw: on ? 4 : 2 }); if (on) withT(g, 0, 0, 0, 1, () => { text(g, "kill -9", 0, -14, 30, { color: C.red }); text(g, "×" + (i + 1), 0, 32, 28); }, k); else text(g, "·", 0, 0, 40, { color: "#b8aeb8" }); }); }
        enter(g, t, s10.nothing, 0, 220, () => { card(g, -470, -50, 940, 100, { fill: C.green, sh: 6 }); text(g, "6 CRASHES · 0 LOST · 0 SENT TWICE", 0, 4, 46, { color: C.card }); }, { dy: 14 });
      }, { d: 0.5 });
    });
  },
});
KILLS.forEach((k) => cue(k, "thump", 0.22)); cue(s10.nothing + 0.05, "chime", 0.4);
// 41 · it runs offline with one command, and the six agents run locally today (machine time per case on screen)
function terminal(g, t, t0, cx, cy, s, cmd = "npm run local", { lines = [], label = "ONE COMMAND" } = {}) {
  withT(g, cx, cy, 0, s, () => {
    card(g, -620, -230, 1240, 460, { fill: C.card, sh: 12 }); g.fillStyle = C.violet; rr(g, -620, -230, 1240, 70, 12); g.fill(); [0, 1, 2].forEach((i) => { g.fillStyle = [C.red, C.gold, C.lgreen][i]; g.beginPath(); g.arc(-570 + i * 40, -195, 12, 0, 7); g.fill(); }); text(g, label, 0, -194, 28, { color: C.card });
    const n = Math.floor(clamp((t - t0) / 0.6) * cmd.length), typed = cmd.slice(0, n), caret = n < cmd.length || Math.floor(t * 2) % 2 === 0;
    text(g, "$ " + typed + (caret ? "▌" : ""), -560, -70, 76, { align: "left", color: C.ink });
    lines.forEach(([l, tl], i) => { if (t > tl) enter(g, t, tl, -560, 40 + i * 70, () => text(g, l, 0, 0, 42, { align: "left", color: C.green, f: FB, weight: "800" }), { dy: 10, s0: 1 }); });
  });
}
shot(s10.it, s10.with, {
  bg: bgPaper(C.sky),
  fg(g, t, lt, u) {
    cam2(g, mv(u, 1.0, 1.05), () => {
      terminal(g, t, s10.one - 0.2, 960, 400, 1.0, "npm run local", { label: "ONE COMMAND", lines: [["✓ ready · no network needed", s10.command + 0.35], ["✓ 6 agents running locally", s10.locally]] });
      enter(g, t, s10.it, 1585, 160, () => { card(g, -86, -86, 172, 172, { fill: C.card, sh: 8, r: 86 }); icon(g, "wifi", 0, 4, 110, { color: C.violet }); g.strokeStyle = C.red; g.lineWidth = 14; g.lineCap = "round"; const k = ar(t, s10.offline - 0.1, 0.35); g.beginPath(); g.moveTo(-52, -52); g.lineTo(-52 + 104 * k, -52 + 104 * k); g.stroke(); }, { d: 0.5, s0: 0.9, dy: 16 });
      enter(g, t, s10.agents, 960, 760, () => { card(g, -540, -50, 1080, 100, { fill: C.card, sh: 6 }); text(g, "PER CASE: MEDIAN 0.7 ms · p95 2.5 ms", -500, 0, 36, { align: "left" }); tag(g, "MACHINE TIME", 510, -16, { size: 20, fill: C.violet, align: "right" }); }, { dy: 14 });
    });
  },
});
cue(s10.offline, "pop", 0.25); [0, 0.2, 0.4].forEach((d) => cue(s10.one - 0.2 + d, "key", 0.25)); cue(s10.command + 0.35, "chime", 0.3); cue(s10.agents, "tick", 0.25, { f: 1000 });
// 42 · with Lyzr as the plug-in path (the path, not run live)
shot(s10.with, s10.a, {
  bg: bgPaper(C.lviolet),
  fg(g, t, lt, u) {
    const k = E.io(prog(t, s10.with + 0.1, s10.plug + 0.1));
    cam2(g, mv(u, 1.0, 1.05), () => {
      withT(g, 1260, 420, 0, 1, () => { card(g, -260, -200, 520, 400, { fill: C.card, sh: 10 }); text(g, "LYZR", 0, -120, 64, { color: C.violet }); g.fillStyle = C.ink; rr(g, -70, -40, 140, 140, 20); g.fill(); g.fillStyle = C.card; g.fillRect(-36, 0, 18, 50); g.fillRect(18, 0, 18, 50); });
      withT(g, lerp(330, 880, k), 470, Math.PI / 2, 2.4, () => icon(g, "plug", 0, 0, 140));
      enter(g, t, s10.plug, 960, 760, () => { card(g, -540, -56, 1080, 112, { fill: C.card, sh: 6 }); text(g, "THE PLUG-IN PATH · NOT RUN LIVE YET", 0, 4, 42, { color: C.violet }); }, { dy: 14 });
    });
  },
});
cue(s10.plug + 0.1, "click", 0.45);

// =====================================================================================================
// SCENE 11 · SCALE AND BUSINESS (148.1 - 163.3)
// =====================================================================================================
const s11 = { a: T("A", 148), state: T("state", 148.3), reader: T("reader", 150.3), rules: T("rules", 150.9), lenders: T("Lenders", 151.8), verified: T("verified", 153.1), which: T("which", 154.4), assumption: T("assumption", 155.2), three: T("three", 156), hundred2: T("hundred", 157.8), helper: T("helper", 159.4), while: T("while", 160.1), little: T("little", 161.2), forty: T("Forty-eight", 163) };
// 43 · a new state would only need its own record reader and rules (planned), with the roadmap as one quiet line
shot(s11.a, s11.lenders, {
  tin: "dis", bg: bgPaper(C.lviolet),
  fg(g, t, lt, u) {
    const sw = E.io(prog(t, s11.state, s11.state + 0.55)), sw2 = E.io(prog(t, s11.state + 0.3, s11.reader));
    cam2(g, mv(u, 1.0, 1.05), () => {
      withT(g, 960, 690, 0, 1, () => { card(g, -520, -100, 1040, 200, { fill: C.green, sh: 10 }); text(g, "THE SAME GATE", 0, -22, 58, { color: C.card }); text(g, "8 checks · plain code", 0, 46, 34, { color: C.lgreen, f: FB, weight: "700" }); });
      g.save(); g.beginPath(); g.rect(0, 160, 1920, 440); g.clip();
      withT(g, lerp(960, -560, sw), 380, -0.02, 1, () => { card(g, -400, -130, 800, 260, { fill: C.card, sh: 10 }); kaShape(g, -360, -105, 150, 200, { fill: C.lgreen, lw: 4, shadow: false, hatch: false }); text(g, "KARNATAKA", 60, -30, 64); text(g, "RULE SET", 60, 50, 44, { color: C.violet }); });
      withT(g, lerp(2400, 960, sw2), 380, 0.02, 1, () => { card(g, -440, -130, 880, 260, { fill: C.lgold, sh: 10 }); g.save(); g.setLineDash([12, 10]); g.strokeStyle = C.ink; g.lineWidth = 4; g.fillStyle = "rgba(255,251,240,.7)"; g.beginPath(); g.ellipse(-325, 0, 70, 92, 0.3, 0, 7); g.fill(); g.stroke(); g.restore(); text(g, "?", -325, 6, 70, { color: C.violet }); text(g, "A NEW STATE", 60, -40, 60); text(g, "ITS OWN RECORD READER + RULES", 60, 40, 32, { color: C.violet, maxW: 600 }); tag(g, "PLANNED", 420, -152, { size: 20, fill: C.violet, align: "right" }); });
      g.restore();
    });
    enter(g, t, s11.a + 0.3, 960, 90, () => { const L = "PLANNED: LIVE LYZR AGENTS → REAL CONSENTED RECORDS → A DISTRICT PILOT"; card(g, -760, -32, 1520, 64, { fill: C.card, sh: 4, r: 32 }); text(g, L, 0, 2, 26, { color: C.violet, maxW: 1460 }); }, { dy: -10 });
  },
});
cue(s11.state, "swipe", 0.3);
// 44 · lenders would pay per verified file (why: a half-done file wastes the lender's staff time)
shot(s11.lenders, s11.which, {
  sim: "SIMULATED LENDER", bg: bgPaper(C.lgold),
  fg(g, t, lt, u) {
    cam2(g, mv(u, 1.0, 1.04, 10, -10), () => {
      enter(g, t, s11.lenders, 520, 420, () => { card(g, -290, -240, 580, 480, { fill: C.card, sh: 10 }); icon(g, "bank", 0, -70, 190); text(g, "THE LENDER PAYS", 0, 120, 44); }, { dy: 20 });
      const kf = E.io(prog(t, s11.lenders + 0.4, s11.verified + 0.2)); if (kf > 0 && kf < 1) withT(g, lerp(820, 1300, kf), 420 - Math.sin(kf * Math.PI) * 140, 0, 1, () => icon(g, "coin", 0, 0, 140));
      enter(g, t, s11.verified - 0.2, 1440, 420, () => { card(g, -280, -200, 560, 400, { fill: C.lgreen, sh: 10 }); icon(g, "file", 0, -50, 160); text(g, "PER VERIFIED FILE", 0, 116, 40, { color: C.green }); }, { dy: 20 });
      enter(g, t, s11.verified + 0.4, 960, 790, () => { card(g, -640, -48, 1280, 96, { fill: C.card, sh: 6 }); text(g, "WHY: A HALF-DONE FILE WASTES THE LENDER'S STAFF TIME", 0, 2, 32, { color: C.violet, maxW: 1220 }); }, { dy: 12 });
    });
  },
});
cue(s11.lenders + 0.4, "coin", 0.3);
// 45 · on our assumption three hundred rupees, a hundred of it for the café helper
shot(s11.which, s11.while, {
  bg: bgPaper(C.lgold),
  fg(g, t, lt, u) {
    cam2(g, mv(u, 1.0, 1.04), () => {
      enter(g, t, s11.which, 760, 420, () => {
        card(g, -520, -260, 1040, 520, { fill: C.card, sh: 12 }); text(g, "PER VERIFIED FILE", -460, -190, 34, { align: "left", color: C.violet }); tag(g, "ASSUMPTION", 470, -214, { size: 24, fill: C.red, align: "right" });
        g.fillStyle = C.ink; g.fillRect(-460, -150, 920, 5);
        withT(g, -40, -10, 0, 1, () => reels(g, "Rs 300", 0, 0, 170, t, [s11.three - 0.1, s11.three + 0.05, s11.three + 0.2, s11.three + 0.3], { color: C.ink, spin: 12 }), ar(t, s11.three - 0.4, 0.3));
        text(g, "to be priced with branch managers", 0, 170, 32, { f: FB, weight: "700", color: "#6a5a62" });
      }, { dy: 24 });
      for (let i = 0; i < 3; i++) { const mvk = i === 2 ? E.io(prog(t, s11.hundred2 - 0.1, s11.hundred2 + 0.6)) : 0; enter(g, t, s11.three + i * 0.12, lerp(1460, 1560, mvk), lerp(330 - i * 44, 690, mvk), () => { g.save(); g.scale(1, 0.42); icon(g, "coin", 0, 0, 170); g.restore(); }, { d: 0.4, dy: -40 }); }
      enter(g, t, s11.hundred2 + 0.2, 1560, 780, () => { card(g, -250, -90, 500, 180, { fill: C.lgreen, sh: 8 }); text(g, "CAFÉ HELPER", 0, -30, 40, { color: C.green }); text(g, "Rs 100", 0, 30, 46); tag(g, "ASSUMPTION", 240, -122, { size: 20, fill: C.red, align: "right" }); }, { dy: 16 });
    });
  },
});
for (let i = 0; i < 3; i++) cue(s11.three + i * 0.12 + 0.3, "coin", 0.25); cue(s11.hundred2 + 0.2, "pop", 0.25);
// 46 · while families pay little or nothing: the family at home in golden light
shot(s11.while, s11.forty, {
  gl(t, lt, u) { return { set: "village", golden: true, cam: cam(u, [26.0, 1.3, 15.6], [24.6, 1.4, 13.6], [22.4, 1.4, 9.2], [22.5, 1.5, 9.2], 38, 33, 0, 0, t), cast: [["mahesh", 21.2, 9.3, 0.25, t > s11.little ? "cheer" : "idle", "happy"], ["gowramma", 22.6, 9.0, 0, "nod", "happy"], ["lakshmi", 24.0, 9.3, -0.25, "wave", "happy"]] }; },
  fg(g, t) { enter(g, t, s11.little, 960, 130, () => { card(g, -470, -60, 940, 120, { fill: C.card, sh: 8 }); text(g, "FAMILIES PAY LITTLE OR NOTHING", 0, 4, 48, { maxW: 880 }); }, { dy: -12 }); },
});
cue(s11.little, "chime", 0.3);

// =====================================================================================================
// SCENE 12 · CLOSE (163.3 - end)
// =====================================================================================================
const s12 = { forty: T("Forty-eight", 163), lakh: T("lakh", 163.8), waiting: T("waiting", 165.6), paper: T("paper", 166.7), and: T("and", 167.5), vamsha: T("Vamsha", 167.8), moving: T("moving", 168.8), without: T("without", 170.4), prove: T("prove", 172.9) };
const END = s12.prove + 0.75;
const LOCK2 = [s12.forty + 0.1, s12.forty + 0.2, s12.forty + 0.3, s12.forty + 0.4, s12.forty + 0.5, s12.forty + 0.62, s12.lakh];
// 47 · forty-eight lakh is a lot of families waiting on a piece of paper (the count returns)
shot(s12.forty, s12.and, {
  tin: "dis",
  gl(t, lt, u) { return { set: "dots", fogNear: 260, fogFar: 700, dots: 1, cam: cam(u, [-774, 216, 60], [-772, 204, 55], [-774, 0, -10], [-772, 0, -10], 42, 42, -0.01, 0.005, t) }; },
  fg(g, t, lt, u) {
    cam2(g, mv(u, 1.0, 1.03), () => {
      counterCard(g, t, 690, 330, 0.78, LOCK2, { k: ar(t, s12.forty - 0.1, 0.4) });
      enter(g, t, s12.waiting - 0.2, 690, 520, () => { card(g, -470, -40, 940, 80, { fill: C.ink, sh: 0, r: 12 }); text(g, "FAMILIES WAITING ON A PIECE OF PAPER", 0, 2, 32, { color: C.card }); }, { d: 0.55 });
    });
  },
});
LOCK2.forEach((x, i) => cue(x, "tick", 0.18, { f: 700 + i * 50 })); cue(s12.lakh, "thump", 0.45);
// 48 · and Vamsha gets them moving: the owner's line becomes the heirs
shot(s12.and, s12.without, {
  bg: bgPaper(C.paper),
  fg(g, t, lt, u) {
    cam2(g, mv(u, 1.0, 1.07, 0, 0, 0, -20), () => { const strike = E.io(prog(t, s12.vamsha, s12.moving - 0.1)), nn = t > s12.moving; pahani(g, 360, 160, 1200, 700, { hl: 2, hlk: 1, hlColor: nn ? C.lgreen : C.gold, name: nn ? "THE HEIRS, 1/5 EACH" : "RAMAIAH", strike: nn ? 0 : strike, nameColor: nn ? C.green : C.ink }); });
  },
});
cue(s12.moving, "swipe", 0.3);
// 49 · in Kannada, without ever handing a bank a file it can't prove
shot(s12.without, END, {
  bg: bgPaper(C.lgreen),
  fg(g, t, lt, u) {
    cam2(g, mv(u, 1.0, 1.04), () => {
      checklist(g, t, s12.without + 0.15, 0.2, 960, 450, 0.72, { enterT: s12.without - 0.05 });
      g.fillStyle = `rgba(207,228,191,${0.8 * ar(t, s12.prove, 0.4)})`; rr(g, 960 - 390, 450 - 350, 780, 700, 12); g.fill();
      stampAt(g, t, s12.prove + 0.1, "PROVEN OR NOT SENT", 960, 560, { color: C.green, rot: -0.05, size: 64, h: 116 });
    });
  },
});
for (let i = 0; i < 8; i++) cue(s12.without + 0.15 + i * 0.2, "tick", 0.12, { f: 700 + i * 40 }); cue(s12.prove + 0.1, "slap", 0.45);
// 50 · end card, light ragi green: the mark lands like the stamps before it, the call to action, then a clean hold
shot(END, TL.duration + 0.01, {
  tin: "dis", cap: false, bg: bgPaper(C.lgreen),
  fg(g, t, lt, u) {
    cam2(g, mv(u, 1.0, 1.03), () => {
      const st = stampAnim(t, END + 0.25); if (st.on) withT(g, 515, 250, -0.02 * (1 - clamp((t - END - 0.25) / 0.4)), st.sc, () => mark(g, 0, 0, 1.1), st.alpha);
      g.fillStyle = C.gold; const ul = E.out(prog(t, END + 0.55, END + 1.0)); if (ul > 0) { rr(g, 960 - 330 * ul, 390, 660 * ul, 8, 4); g.fill(); }
      enter(g, t, END + 0.4, 960, 480, () => { text(g, "Gets a dead man's land into his family's name,", 0, 0, 48, { f: FB, weight: "800" }); text(g, "in Kannada, and never sends a bank a file it can't prove.", 0, 66, 48, { f: FB, weight: "800" }); }, { dy: 16 });
      enter(g, t, END + 0.7, 960, 680, () => { const w1 = measure(g, "$ npm run local", 38) + 52, w2 = measure(g, "FOR THE JURY: PRESS “CHECK EVERY STAGE”", 32) + 52, gap = 40, x0 = -(w1 + w2 + gap) / 2; chip(g, "$ npm run local", x0 + w1 / 2, 0, { size: 38, fill: C.card }); chip(g, "FOR THE JURY: PRESS “CHECK EVERY STAGE”", x0 + w1 + gap + w2 / 2, 0, { size: 32, fill: C.gold }); }, { dy: 12 });
      enter(g, t, END + 0.9, 960, 790, () => text(g, "LIVE LINK: IN THE SUBMISSION README", 0, 0, 30, { color: C.violet }), { dy: 8 });
      enter(g, t, END + 1.1, 960, 930, () => text(g, "TECH4BHARAT 2026 · SYNTHETIC FAMILY AND RECORDS · BANK, OFFICE AND LENDER SIMULATED", 0, 0, 22, { color: C.green }), { dy: 0 });
    });
  },
});
cue(END + 0.25, "chime", 0.6);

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
void W0; void H0; void dotsBG; void FD;
