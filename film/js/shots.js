// The film, shot by shot. Every shot is { a, b, gl?(t,lt,u) -> 3D spec, bg?(g,t,lt,u), fg?(g,t,lt,u), cap, tin, sim }.
// Times come from the narration's word stamps (W("word", after)). All drawing is a pure function of t.
import { TL, W, WE, clamp, lerp, prog, mix3, E, ew, logz, spring, hash, noise1, punch, pulse } from "./core.js";
import { C, FD, FB, W0, H0, rr, withT, card, cardC, text, measure, paperBG, dotsBG, stripesBG, burst, speedLines, flash, splat, ring, stampMark, stampAnim, stampTool, reels, pahani, povArm, phone, appHeader, bubble, icon, chip, pie, photo, tag, slamWord, riseLine } from "./g2d.js";

export const SHOTS = [], LAYERS = [], CUES = [], HITS = [];
const shot = (a, b, o) => { SHOTS.push({ a, b, ...o }); };
const layer = (a, b, draw) => LAYERS.push({ a, b, draw });
export const cue = (t, type, gain = 1, p = {}) => CUES.push({ t, type, gain, ...p });
const hit = (t, amp = 1, type = "thump", gain = 1) => { HITS.push({ t, amp }); if (type) cue(t, type, gain); };
export const IMGS = { heir: "img/app-heir.jpg", ready: "img/app-ready.jpg", refused: "img/app-refused.jpg" };
export const img = {};
export function loadImages() { return Promise.all(Object.entries(IMGS).map(([k, src]) => new Promise((res) => { const im = new Image(); im.onload = im.onerror = () => res(); im.src = src; img[k] = im; }))); }

// ---------- helpers
const cam = (u, p0, p1, l0, l1, f0 = 38, f1 = f0, r0 = 0, r1 = r0) => ({ p: mix3(p0, p1, u), l: mix3(l0, l1, u), fov: lerp(f0, f1, u), roll: lerp(r0, r1, u) });
const shakeCam = (c, t, amp = 0.03, sp = 2.2) => { c.p = [c.p[0] + noise1(t * sp, 1) * amp, c.p[1] + noise1(t * sp, 2) * amp, c.p[2] + noise1(t * sp, 3) * amp * 0.5]; c.l = [c.l[0] + noise1(t * sp, 4) * amp * 1.5, c.l[1] + noise1(t * sp, 5) * amp, c.l[2]]; return c; };
// 2D camera: zoom/offset/roll around the frame centre
const cam2 = (g, { z = 1, x = 0, y = 0, r = 0 }, fn) => { g.save(); g.translate(960 + x, 540 + y); if (r) g.rotate(r); g.scale(z, z); g.translate(-960, -540); fn(); g.restore(); };
const drift = (u, z0 = 1, z1 = 1.07, x0 = 0, x1 = 0, r0 = 0, r1 = 0) => ({ z: lerp(z0, z1, u), x: lerp(x0, x1, u), r: lerp(r0, r1, u) });
const T = (w, after) => W(w, after);
const HOME = [22.5, 0, 6.9], CAFE = [5.1, 0, 7.2], FIN = [-3.3, 0, 6.6];
const BANKM = [97.6, 4.0], BANKO = [97.6, 0.8];
const FX = -300; // field origin x
const bgPaper = (color = C.paper) => (g, t) => paperBG(g, color, { ox: t * 40 });
const bgDots = (color, dc, speed = 60) => (g, t) => { paperBG(g, color); dotsBG(g, dc, 54, 4, t * speed, t * speed * 0.4); };
const bgBurst = (color, rc, sp = 0.25) => (g, t) => { paperBG(g, color); burst(g, 960, 540, 24, 0, 1500, rc, t * sp, 0.5); };

// ---------- persistent honesty label
layer(0.08, 12.2, (g, t) => { const k = ew(t, 0.08, 0.3, E.outBack) * (1 - ew(t, 11.9, 12.2)); withT(g, 40, 40, 0, 1, () => tag(g, "SYNTHETIC FAMILY AND RECORDS", 0, 0, { size: 22, fill: C.ink }), k); });

// =====================================================================================================
// SCENE 1 · THE HOOK  (0 - 11.5)
// =====================================================================================================
const s1 = { forty: T("Forty-eight", 0), lakh: T("lakh", 0), dead: T("dead", 0), still: T("still", 0), karn: T("Karnataka's", 0), farm: T("farmland", 0), on: T("on", 4), paper: T("paper", 4), and: T("and", 5.5), fam: T("families", 5.5), cannot: T("cannot", 6), borrow: T("borrow", 6), rupee: T("rupee", 6), it: T("it", 8.5), vamsha: T("Vamsha", 9), fixes: T("fixes", 9), that: T("that", 10) };
const LOCKS = [0.98, 1.12, 1.3, 1.38, 1.46, 1.54, s1.lakh];
// the counter card is a bridge across the first three cuts
function counter(g, t, { cy = 540, sc = 1, sub = true } = {}) {
  const k = ew(t, 0.42, 0.62, E.outBack);
  const landed = t >= s1.lakh, bump = landed ? 1 + 0.12 * Math.exp(-(t - s1.lakh) * 10) * Math.cos((t - s1.lakh) * 30) : 1;
  withT(g, 960, cy, (1 - k) * -0.1, sc * k * bump, () => {
    card(g, -560, -150, 1120, 300, { fill: C.card, sh: 14, r: 18 });
    reels(g, "48,00,000", 0, 6, 200, t, LOCKS, { color: landed ? C.ink : C.ink, spin: 26 });
    if (landed) { g.fillStyle = C.gold; g.globalAlpha = clamp(1 - (t - s1.lakh) * 3); rr(g, -560, -150, 1120, 300, 18); g.fill(); g.globalAlpha = 1; }
  });
  if (sub) { const ks = ew(t, s1.lakh + 0.05, s1.lakh + 0.3, E.outBack); withT(g, 960, cy + 210 * sc, 0, ks * sc, () => { card(g, -500, -40, 1000, 80, { fill: C.ink, sh: 0, r: 10 }); text(g, "DEAD OWNERS STILL ON KARNATAKA'S LAND RECORDS", 0, 2, 34, { color: C.card, maxW: 940 }); }); }
}
cue(0.0, "riser", 0.9, { dur: 1.65 });
// 1a macro of the record, sweeping across the khatedar line
shot(0, s1.forty, {
  bg: bgPaper(C.paper), cap: false,
  fg(g, t, lt) {
    const u = lt / s1.forty, sp = E.out(u);
    const z = logz(1.35, sp) * 1.5;
    cam2(g, { z, x: lerp(160, -60 - 40 * z, sp), y: -210 - z * 152 + lerp(40, 0, sp), r: lerp(-0.08, -0.03, sp) }, () => { pahani(g, 360, 160, 1200, 760, { hl: 2, hlk: ew(t, 0.12, 0.4, E.io) }); withT(g, 1390, 688, 0, ew(t, 0.2, 0.42, E.outBack), () => icon(g, "headstone", 0, 0, 110)); });
    speedLines(g, 0.6 * (1 - ew(t, 0, 0.25)), { dir: -1, seed: 4 });
    counter(g, t, { cy: 560, sub: false });
  },
});
cue(0.2, "swipe", 0.5); cue(0.45, "pop", 0.7);
for (let i = 0; i < 7; i++) cue(LOCKS[i], "tick", 0.55, { f: 700 + i * 60 });
// 1b crane over 48 lakh houses (one house = 1,000 owners) while the count locks
shot(s1.forty, s1.dead, {
  tin: "flash", cap: false,
  gl(t, lt, u) { const e = E.out(u); return { set: "dots", dots: lerp(0.05, 1, E.o3(prog(t, s1.forty, s1.lakh + 0.1))), cam: cam(e, [-700 + 6, 10, 26], [-700 - 4, 95, 70], [-700, 0, 4], [-700, 0, 0], 40, 44, 0.12, -0.04) }; },
  fg(g, t) {
    counter(g, t, { cy: 470, sc: 0.92 });
    const kt = ew(t, 1.2, 1.45, E.outBack); withT(g, 60, 1010, 0, kt, () => tag(g, "1 HOUSE = 1,000 OWNERS", 0, -30, { size: 24, fill: C.green }));
    const ks = ew(t, s1.lakh + 0.1, s1.lakh + 0.35); withT(g, 1860, 1010, 0, ks, () => tag(g, "SOURCE: IIHS, 2025 · VILLAGE OFFICERS' COUNT", 0, -30, { size: 20, align: "right" }));
    ring(g, 960, 470, prog(t, s1.lakh, s1.lakh + 0.5), C.ink, 200, 900, 16);
  },
});
hit(s1.lakh, 1.2, "boom", 1);
// 1c "dead men": the small headstone in the ragi, push in hard
shot(s1.dead, s1.still, {
  tin: "whip", cap: false,
  gl(t, lt, u) { const e = E.out(u); return { set: "field", cam: cam(e, [FX - 3.2 + 2.2, 0.9, 27.5], [FX - 3.2 + 0.7, 0.85, 24.8], [FX - 3.2, 0.62, 22], [FX - 3.2 - 0.25, 0.6, 22], 40, 34, 0.16, 0.04) }; },
  fg(g, t, lt) { slamWord(g, "DEAD", 420, 260, 230, lt, { color: C.card, sw: 16, stroke: C.ink, drop: 12 }); slamWord(g, "MEN", 420, 480, 230, lt - 0.33, { color: C.card, sw: 16, stroke: C.ink, drop: 12 }); },
});
hit(s1.dead + 0.05, 0.5, "thump", 0.8); cue(s1.dead + 0.38, "thump", 0.5);
// 1d "still own": POV walking the field, the record in hand
function povRecord(g, t, lt, { name = "RAMAIAH", hlk = 1, strike = 0, y0 = 0, nameColor, sc = 1 } = {}) {
  const bob = Math.sin(t * 9) * 12, sway = Math.sin(t * 4.5) * 10;
  const px = 960 + sway, py = 690 + bob + y0;
  povArm(g, px - 430 * sc, py + 250 * sc, { side: -1, rot: 0.25, sc });
  withT(g, px, py, -0.04 + Math.sin(t * 4.5) * 0.015, sc, () => pahani(g, -470, -300, 940, 600, { hl: 2, hlk, name, strike, nameColor }));
  povArm(g, px + 430 * sc, py + 240 * sc, { side: 1, rot: -0.3, sc });
}
shot(s1.still, s1.karn, {
  cap: true,
  gl(t, lt, u) { const z = lerp(16, 13.5, u); return { set: "field", cam: shakeCam(cam(0, [FX + Math.sin(t * 4.5) * 0.04, 1.62 + Math.abs(Math.sin(t * 9)) * 0.04, z], [0, 0, 0], [FX, 1.0, z - 8], [0, 0, 0], 52), t, 0.02) }; },
  fg(g, t, lt) { povRecord(g, t, lt, { hlk: ew(t, s1.still + 0.1, s1.still + 0.4, E.io) }); slamWord(g, "STILL OWN", 960, 210, 120, lt - 0.3, { color: C.gold, sw: 14, stroke: C.ink, drop: 8 }); },
});
cue(s1.still, "paper", 0.7); cue(s1.still + 0.3, "pop", 0.6);
// 1e drone over Karnataka's farmland, giant type tracking across
shot(s1.karn, s1.farm, {
  tin: "whip", cap: false,
  gl(t, lt, u) { return { set: "field", cam: cam(u, [FX + 6, 14, 34], [FX + 1, 9, 6], [FX - 2, 0, 0], [FX - 4, 0, -30], 46, 50, -0.1, 0.02) }; },
  fg(g, t, lt) { const x = lerp(1000, -700, E.lin(lt / 0.9)); text(g, "KARNATAKA'S", x, 560, 250, { color: "rgba(255,251,240,0.92)", stroke: C.ink, sw: 14, align: "left", drop: 10 }); },
});
// 1f the farmland from a crane, orbiting the village and fields
shot(s1.farm, s1.on, {
  tin: "whip", cap: false,
  gl(t, lt, u) { const a = lerp(-0.7, 0.1, E.out(u)), r = 40; return { set: "field", golden: false, cam: cam(0, [FX + Math.sin(a) * r, lerp(34, 22, E.out(u)), -10 + Math.cos(a) * r], [0, 0, 0], [FX, 0, -12], [0, 0, 0], 46, 46, 0.08) }; },
  fg(g, t, lt) { slamWord(g, "FARMLAND", 960, 540, 250, lt, { color: C.card, sw: 18, stroke: C.ink, drop: 12 }); },
});
hit(s1.farm, 0.4, "thump", 0.6);
// 1g "on paper": the record slaps down over the land, then the camera pulls out
shot(s1.on, s1.and, {
  cap: false,
  gl(t, lt, u) { return { set: "field", cam: cam(u, [FX + 1, 9, 6], [FX + 0.5, 8, 2], [FX - 4, 0, -30], [FX - 4, 0, -34], 50) }; },
  fg(g, t, lt) {
    const k = ew(t, s1.on, s1.on + 0.16, E.in), pull = ew(t, s1.paper, s1.and, E.out);
    const sc = (k < 1 ? lerp(2.6, 1.5, k) : lerp(1.5, 0.78, pull)), rot = lerp(0.3, -0.04, k) + pull * 0.02;
    withT(g, 960, 520, rot, sc, () => pahani(g, -600, -380, 1200, 760, { hl: 2, hlk: 1 }));
    splat(g, 960, 540, prog(t, s1.on + 0.16, s1.on + 0.6), C.card, 9, 700, 30);
    slamWord(g, "ON PAPER", 960, 950, 110, t - s1.paper - 0.1, { color: C.gold, sw: 14, stroke: C.ink, drop: 8 });
  },
});
hit(s1.on + 0.16, 1.0, "slap", 1); cue(s1.paper + 0.1, "whoosh", 0.5);
// 1h "and their families": the family at home, worried; second angle on "families"
shot(s1.and, s1.fam, {
  tin: "whip",
  gl(t, lt, u) { return { set: "village", cam: cam(E.out(u), [27, 1.3, 17], [24.5, 1.5, 14.2], [22.4, 1.3, 9.2], [22.4, 1.3, 9.2], 34, 30), cast: [["mahesh", 21.6, 9.2, 0.1, "idle", "worried"], ["gowramma", 23.2, 9.0, -0.1, "slump", "worried"]] }; },
});
shot(s1.fam, s1.cannot, {
  gl(t, lt, u) { return { set: "village", cam: cam(E.out(u), [21.0, 0.7, 11.6], [21.4, 0.8, 11.0], [22.6, 1.8, 9.2], [22.4, 1.7, 9.2], 40, 36, -0.08, -0.03), cast: [["mahesh", 21.6, 9.2, 0.4, "slump", "sad"], ["gowramma", 23.2, 9.0, -0.5, "idle", "worried"]] }; },
  fg(g, t, lt) { const k = ew(t, s1.fam + 0.1, s1.fam + 0.35, E.outBack); withT(g, 1500, 200, 0.05, k, () => chip(g, "THE FAMILY", 0, 0, { size: 34, fill: C.gold })); },
});
cue(s1.fam, "cut", 0.5);
// 1i "cannot borrow": POV at the bank counter, papers slide across and come straight back
shot(s1.cannot, s1.rupee, {
  tin: "flash", sim: "SIMULATED BANK",
  gl(t, lt, u) { const pushBack = ew(t, s1.borrow + 0.1, s1.borrow + 0.35); return { set: "bank", cam: shakeCam(cam(E.out(u), [97.6, 1.55, 4.6], [97.6, 1.5, 4.2 + pushBack * 0.3], [97.6, 1.2, 0.6], [97.6, 1.25, 0.6], 50, 46), t, 0.01), cast: [["officer", 97.6, 0.9, 0, t > s1.borrow ? "headshake" : "idle", t > s1.borrow ? "angry" : "neutral"]] }; },
  fg(g, t) {
    const fwd = ew(t, s1.cannot, s1.cannot + 0.4, E.out), back = ew(t, s1.borrow + 0.1, s1.borrow + 0.3, E.out);
    const k = fwd - back * 1.1, y = lerp(980, 700, k), sc = lerp(1.15, 0.62, k);
    withT(g, 960, y, -0.03, sc, () => pahani(g, -480, -300, 960, 600, { hl: 2, hlk: 1 }));
    povArm(g, 640 - k * 60, y + 160 * sc + 60, { side: -1, rot: 0.6, sc: sc + 0.3 }); povArm(g, 1280 + k * 60, y + 160 * sc + 60, { side: 1, rot: -0.6, sc: sc + 0.3 });
  },
});
cue(s1.cannot, "paper", 0.8); hit(s1.borrow + 0.2, 0.9, "slap", 0.9);
// 1j "a rupee against it": one spinning coin, then NO LOAN lands
shot(s1.rupee, s1.vamsha, {
  tin: "whip", cap: false, bg: bgBurst(C.gold, "rgba(255,251,240,.35)", 0.6),
  fg(g, t, lt) {
    const land = s1.it + 0.1, sp = t < land ? Math.cos(lt * 26) : Math.cos((land - s1.rupee) * 26) * Math.exp(-(t - land) * 8);
    const y = t < land ? lerp(380, 470, E.io(prog(t, s1.rupee, land))) : 470;
    withT(g, 960, y, 0, 1, () => { g.save(); g.scale(Math.max(0.08, Math.abs(sp)), 1); icon(g, "coin", 0, 0, 380, {}); g.restore(); });
    text(g, "A SINGLE RUPEE", 960, 140, 64, { color: C.ink });
    const st = stampAnim(t, s1.it); if (st.on) { stampMark(g, "NO LOAN", 960, 560, { sc: st.sc, rot: -0.12, size: 150, h: 220 }); splat(g, 960, 560, st.k, C.red, 12, 520); }
  },
});
hit(s1.it, 1.3, "stamp", 1); cue(s1.rupee, "coin", 0.8);
// 1k "Vamsha fixes that": an iris opens from the stamp into ragi green; the mark lands, the record fixes itself
function mark(g, cx, cy, s, { color = C.card, bg = C.green, word = true } = {}) {
  withT(g, cx, cy, 0, s, () => { card(g, -80, -80, 160, 160, { fill: bg, sh: 10, r: 26, stroke: C.ink }); text(g, "ವ", 0, 8, 120, { f: FB, weight: "800", color }); if (word) text(g, "VAMSHA", 130, 6, 150, { align: "left", color: C.card, stroke: C.ink, sw: 16, drop: 10 }); });
}
shot(s1.vamsha, T("Meet", 10), {
  cap: false, cuts: [[s1.that, 1010, 720, 1.42, -0.02]],
  bg(g, t, lt) { paperBG(g, C.gold); burst(g, 960, 540, 24, 0, 1500, "rgba(255,251,240,.35)", t * 0.6, 0.5); const r = 2200 * E.o5(prog(lt, 0, 0.35)); g.fillStyle = C.green; g.beginPath(); g.arc(960, 560, r, 0, 7); g.fill(); burst(g, 960, 300, 20, 0, 1600, "rgba(207,228,191,.10)", -t * 0.35, 0.5); },
  fg(g, t, lt, u) {
    const up = ew(t, s1.fixes - 0.1, s1.fixes + 0.25, E.out), push = ew(t, s1.that + 0.55, T("Meet", 10), E.in);
    cam2(g, { z: lerp(1.0, 1.06, u) * (1 + push * 0.5), x: 0, y: push * 120, r: lerp(-0.02, 0.01, u) }, () => {
      const k = spring(lt - 0.05, 16, 0.45); mark(g, 960 - 330 * k, lerp(540, 250, up), k * lerp(1.25, 0.85, up));
      const kc = ew(t, s1.fixes - 0.12, s1.fixes + 0.2, E.out), strike = ew(t, s1.fixes, s1.fixes + 0.3), nn = t > s1.that;
      withT(g, 960, lerp(1400, 690, kc), lerp(0.25, 0.03, kc), 0.78, () => pahani(g, -600, -300, 1200, 600, { hl: 2, hlk: 1, hlColor: nn ? C.lgreen : C.gold, name: nn ? "THE HEIRS" : "RAMAIAH", strike: nn ? 0 : strike, nameColor: nn ? C.green : C.ink }));
      const st = stampAnim(t, s1.that + 0.02); if (st.on) { stampMark(g, "FIXED", 1270, 875, { sc: st.sc * 0.9, color: C.green, rot: -0.16, size: 90, h: 140 }); splat(g, 1270, 875, st.k, C.lgreen, 51, 360); }
    });
    speedLines(g, push, { radial: true, seed: 8, color: "rgba(255,251,240,.8)" });
  },
});
hit(s1.vamsha + 0.12, 0.8, "boom", 0.9); cue(s1.fixes, "swipe", 0.5); hit(s1.that + 0.18, 0.7, "stamp", 0.8);

// =====================================================================================================
// SCENE 2 · MAHESH  (11.5 - 23.6)
// =====================================================================================================
const s2 = { meet: T("Meet", 11), mahesh: T("Mahesh", 11), his: T("His", 12), plough: T("ploughed", 12), ragi: T("ragi", 13), forty: T("forty", 14), yet: T("yet", 15), bank: T("bank", 16), officer: T("officer", 17), finds: T("finds", 17), name: T("name", 18), his2: T("his", 19.5), be: T("be", 20), and: T("and", 20.8), sends: T("sends", 20.8), money: T("moneylender", 21) };
shot(s2.meet, s2.his, {
  tin: "whip",
  gl(t, lt, u) { return { set: "field", cam: cam(E.out(u), [FX + 3.5, 1.2, 23.5], [FX + 1.4, 1.5, 21.4], [FX, 1.4, 18], [FX, 1.5, 18], 40, 34, 0.12, 0), cast: [["maheshfield", FX, 18, 0.3, t < s2.mahesh + 0.2 ? "wave" : "idle", "happy"]] }; },
  fg(g, t) { const k = ew(t, s2.mahesh, s2.mahesh + 0.3, E.outBack); withT(g, 380, 820, -0.03, k, () => { card(g, -300, -100, 600, 200, { fill: C.card, sh: 12 }); text(g, "MAHESH", -260, -30, 76, { align: "left" }); text(g, "FARMER · 3 ACRES OF RAGI", -260, 44, 30, { align: "left", color: C.green }); }); const k2 = ew(t, s2.mahesh + 0.2, s2.mahesh + 0.45, E.outBack); withT(g, 520, 690, 0.06, k2, () => chip(g, "ಹೊಸಹಳ್ಳಿ · HOSAHALLI", 0, 0, { size: 28, fill: C.gold, f: FB })); },
});
cue(s2.mahesh, "pop", 0.6);
shot(s2.his, s2.plough, {
  gl(t, lt, u) { return { set: "village", cam: cam(E.out(u), [17.0, 1.2, 14.0], [20.6, 1.6, 11.6], [22.6, 1.4, 9.0], [23.0, 1.5, 9.0], 38, 28, -0.06, 0.02), cast: [["gowramma", 23.0, 9.0, -0.3, "talk", "happy"]] }; },
  fg(g, t) { const k = ew(t, s2.his + 0.15, s2.his + 0.4, E.outBack); withT(g, 1460, 830, 0.03, k, () => { card(g, -280, -80, 560, 160, { fill: C.card }); text(g, "GOWRAMMA", -240, -18, 62, { align: "left" }); text(g, "HIS MOTHER", -240, 44, 28, { align: "left", color: C.violet }); }); },
});
cue(s2.his, "cut", 0.5);
// POV walking the ragi rows, record in hand
shot(s2.plough, s2.ragi, {
  tin: "whip",
  gl(t, lt, u) { const z = lerp(13, 6, u); return { set: "field", cam: shakeCam(cam(0, [FX + Math.sin(t * 4.5) * 0.05, 1.6 + Math.abs(Math.sin(t * 9)) * 0.05, z], [0, 0, 0], [FX + 0.6, 0.9, z - 9], [0, 0, 0], 54, 54, Math.sin(t * 4.5) * 0.02), t, 0.02) }; },
  fg(g, t, lt) { povRecord(g, t, lt, { y0: 230, sc: 0.78 }); },
});
cue(s2.plough, "paper", 0.5);
// macro on the ragi heads
shot(s2.ragi, s2.forty, {
  gl(t, lt, u) { return { set: "field", cam: cam(u, [FX + 1.6, 0.62, 10], [FX + 0.4, 0.66, 10.2], [FX + 3, 0.5, 6], [FX + 2.0, 0.55, 6], 30, 28, 0.06, 0.02) }; },
  fg(g, t, lt) { slamWord(g, "ರಾಗಿ", 1500, 300, 200, lt, { f: FB, color: C.card, sw: 16, stroke: C.ink, drop: 10 }); slamWord(g, "RAGI", 1500, 450, 80, lt - 0.15, { color: C.gold, sw: 10, stroke: C.ink, drop: 6 }); },
});
cue(s2.ragi, "pop", 0.6);
// crane up in golden light, forty years rolls
shot(s2.forty, s2.yet, {
  tin: "flash",
  gl(t, lt, u) { return { set: "field", golden: true, cam: cam(E.io(u), [FX + 4, 1.4, 26], [FX + 6, 12, 34], [FX, 1.2, 10], [FX, 0, 0], 40, 46, 0, -0.06), cast: [["maheshfield", FX, 12, Math.PI, "walk", "neutral"]] }; },
  fg(g, t, lt) { withT(g, 960, 470, 0, ew(t, s2.forty - 0.02, s2.forty + 0.2, E.outBack), () => { reels(g, "40", 0, 0, 320, t, [s2.forty + 0.32, T("years", 15) + 0.05], { color: C.card, stroke: C.ink, sw: 18, spin: 30 }); text(g, "YEARS", 0, 210, 90, { color: C.card, stroke: C.ink, sw: 12, drop: 6 }); }); },
});
cue(s2.forty, "riser", 0.4, { dur: 0.5 }); hit(T("years", 15) + 0.05, 0.4, "thump", 0.6);
// whip into the bank hall; Mahesh walks to the counter
shot(s2.yet, s2.officer, {
  tin: "whip", sim: "SIMULATED BANK",
  gl(t, lt, u) { const e = E.out(u); const z = lerp(9, 5.2, E.io(u)); return { set: "bank", cam: cam(e, [104.5, 2.6, 12.5], [102.8, 2.0, 10.4], [99, 1.6, 4], [97.6, 1.3, 3], 46, 40, 0.1, 0), cast: [["mahesh", 97.4, z, Math.PI, "walkpaper", "neutral", 0, "paper"], ["officer", BANKO[0], BANKO[1], 0, "idle", "neutral"]] }; },
  fg(g, t) { const k = ew(t, s2.bank, s2.bank + 0.25, E.outBack); withT(g, 960, 150, 0, k, () => chip(g, "THE VILLAGE CO-OP BANK", 0, 0, { size: 36, fill: C.sky })); },
});
// the officer looks: over the shoulder onto the screen
function bankScreen(g, t, x, y, s, { t0 = 0, mism = 0 } = {}) {
  withT(g, x, y, 0, s, () => {
    card(g, -520, -320, 1040, 640, { fill: C.card, sh: 14 });
    g.fillStyle = "#2a5f4a"; rr(g, -520, -320, 1040, 96, 12); g.fill(); text(g, "LOAN DESK · LAND RECORD CHECK", -480, -270, 36, { align: "left", color: C.card });
    const rows = [["APPLICANT", "MAHESH"], ["SURVEY NO", "123/2"], ["OWNER ON RECORD", "RAMAIAH"]];
    rows.forEach(([a, b], i) => { const k = ew(t, t0 + i * 0.14, t0 + i * 0.14 + 0.2, E.out); withT(g, -470 + (1 - k) * 60, -150 + i * 130, 0, 1, () => { text(g, a, 0, 0, 30, { align: "left", color: "#6a5a62" }); text(g, b, 0, 52, 58, { align: "left", color: i === 2 && mism > 0 ? C.red : C.ink }); }, k); });
    if (mism > 0) { withT(g, 330, 150, -0.1, ew(mism, 0, 0.3, E.outBack), () => { card(g, -150, -60, 300, 120, { fill: C.lred, sh: 8 }); text(g, "≠ APPLICANT", 0, 4, 36, { color: C.red, f: FD }); }); }
  });
}
shot(s2.officer, s2.name, {
  sim: "SIMULATED BANK",
  gl(t, lt, u) { return { set: "bank", cam: cam(E.out(u), [99.6, 2.0, -0.8], [99.0, 1.9, -0.3], [96.8, 1.4, 4], [97.2, 1.4, 4], 44, 38, -0.06, 0), cast: [["officer", BANKO[0], BANKO[1], 0.3, "think", "neutral"], ["mahesh", BANKM[0], BANKM[1], Math.PI, "idle", "worried", 0, "paper"]] }; },
  fg(g, t) { const k = ew(t, s2.finds - 0.1, s2.finds + 0.2, E.out); withT(g, lerp(2400, 1340, k), 520, 0.03, 0.82, () => bankScreen(g, t, 0, 0, 1, { t0: s2.finds })); },
});
cue(s2.finds, "whoosh", 0.5); cue(s2.finds + 0.1, "blip", 0.4); cue(s2.finds + 0.24, "blip", 0.4); cue(s2.finds + 0.38, "blip", 0.4);
// slam into the dead man's name on the screen
shot(s2.name, s2.be, {
  cap: true, sim: "SIMULATED BANK", bg: bgDots(C.sky, "rgba(36,23,38,.08)"),
  fg(g, t, lt, u) {
    const z = logz(1.8, E.out(prog(lt, 0, 0.3))) * lerp(1, 1.08, u);
    cam2(g, { z, x: -60, y: -120 * z + 120, r: -0.02 }, () => bankScreen(g, t, 960, 560, 1.25, { t0: s2.name - 2, mism: t - s2.his2 }));
    if (t > s2.name) { const k = ew(t, s2.name, s2.name + 0.2, E.out); g.strokeStyle = C.gold; g.lineWidth = 12; g.globalAlpha = k; rr(g, 330 - 20 + 60, 700, 720 * k, 110, 14); g.stroke(); g.globalAlpha = 1; }
  },
});
hit(s2.name, 0.5, "thump", 0.7); hit(s2.his2 + 0.02, 0.6, "stamp", 0.6);
// the officer shakes his head; Mahesh's face falls
shot(s2.be, s2.and, {
  sim: "SIMULATED BANK",
  gl(t, lt, u) { const rev = t > s2.be + 0.25; return rev ? { set: "bank", cam: cam(E.out(prog(t, s2.be + 0.25, s2.and)), [97.0, 1.5, 1.4], [97.2, 1.55, 1.9], [97.6, 1.6, 4], [97.6, 1.6, 4], 34, 30), cast: [["mahesh", BANKM[0], BANKM[1], Math.PI, "slump", "sad", 0, "paper"], ["officer", BANKO[0], BANKO[1], 0, "idle", "neutral"]] } : { set: "bank", cam: cam(E.out(u * 2), [97.9, 1.6, 3.4], [97.7, 1.62, 2.8], [97.6, 1.55, 0.8], [97.6, 1.6, 0.8], 34, 30), cast: [["officer", BANKO[0], BANKO[1], 0, "headshake", "sad"], ["mahesh", BANKM[0], BANKM[1], Math.PI, "idle", "worried"]] }; },
});
cue(s2.be, "cut", 0.4); cue(s2.be + 0.25, "cut", 0.5);
// sent to the moneylender: whip down the street
shot(s2.and, s2.money, {
  tin: "whip",
  gl(t, lt, u) { const x = lerp(8, 0.5, u); return { set: "village", cam: cam(E.out(u), [x + 4, 1.7, 15.5], [x + 1.5, 1.6, 13.5], [x - 1, 1.2, 7], [x - 2.5, 1.3, 6.6], 40, 36, 0.05, 0), cast: [["mahesh", x, 8.6, -1.3, "walk", "sad", 0, "paper"], ["lender", FIN[0], FIN[2], 0.6, "wave", "happy"]] }; },
});
shot(s2.money, T("Nobody", 22), {
  gl(t, lt, u) { return { set: "village", cam: cam(E.out(u), [-2.6, 0.9, 9.8], [-2.9, 1.0, 8.9], [-3.3, 1.7, 6.6], [-3.3, 1.75, 6.6], 40, 32, 0.1, 0.03), cast: [["lender", FIN[0], FIN[2], 0.1, "present", "happy"]] }; },
  fg(g, t, lt) { slamWord(g, "MONEYLENDER", 960, 200, 130, lt - 0.1, { color: C.card, sw: 14, stroke: C.ink, drop: 10 }); const k = ew(lt, 0.5, 0.75, E.outBack); withT(g, 1500, 820, 0.08, k, () => chip(g, "ಶ್ರೀ ಲಕ್ಷ್ಮಿ ಫೈನಾನ್ಸ್", 0, 0, { size: 34, fill: C.gold, f: FB })); },
});
hit(s2.money + 0.1, 0.5, "thump", 0.6);

// =====================================================================================================
// SCENE 3 · WHY NOBODY FIXES IT  (23.6 - 34.8)
// =====================================================================================================
const s3 = { nobody: T("Nobody", 23), fix: T("fix", 24), because: T("because", 25), late: T("late", 26), fee: T("fee", 26), few: T("few", 27), rupees: T("rupees", 27), papers: T("papers", 28), spell: T("spell", 28), ramaiah: T("Ramaiah", 29), two: T("two", 29.9), ways: T("ways", 30), and: T("and", 31), sister: T("sister", 31), far: T("far", 32), beng: T("Bengaluru", 33) };
shot(s3.nobody, s3.because, {
  tin: "flash", cap: false,
  gl(t, lt, u) { const a = lerp(0.5, -0.2, u); return { set: "village", cam: cam(0, [CAFE[0] + Math.sin(a) * 4.5, lerp(5.2, 3.6, E.out(u)), CAFE[2] + Math.cos(a) * 4.5], [0, 0, 0], [CAFE[0], 0.6, CAFE[2]], [0, 0, 0], 36, 36, a * 0.15), cast: [["mahesh", CAFE[0], CAFE[2], 0.2, "sitslump", "sad", 0, null, 0.06]] }; },
  fg(g, t) { riseLine(g, ["NOBODY", "STARTS", "THE", "FIX"], 960, 860, 120, t, [s3.nobody, T("starts", 23.5), T("the", 24.5), s3.fix], { color: C.card, hi: { FIX: C.gold }, stroke: C.ink, sw: 14, drop: 8 }); },
});
cue(s3.nobody, "boom", 0.5); cue(s3.fix, "pop", 0.6);
// the late fee
shot(s3.because, s3.few, {
  tin: "whip", bg: bgDots(C.lgold, "rgba(36,23,38,.10)", 80), cuts: [[s3.fee, 900, 470, 1.4, -0.03]],
  fg(g, t, lt, u) {
    cam2(g, drift(u, 1.05, 1.15, 0, -30, -0.03, 0.01), () => {
      const k = ew(t, s3.because, s3.because + 0.25, E.outBack);
      withT(g, 960, 520, -0.05, k, () => { card(g, -470, -230, 940, 460, { fill: C.card, sh: 14 }); g.fillStyle = C.red; g.beginPath(); g.arc(0, -230, 18, 0, 7); g.fill(); text(g, "NOTICE", 0, -150, 40, { color: C.violet }); text(g, "LATE FEE", 0, -40, 140); text(g, "to update the record", 0, 80, 44, { f: FB, weight: "700", color: "#6a5a62" }); });
    });
  },
});
cue(s3.because + 0.05, "slap", 0.6); hit(s3.late, 0.3, "thump", 0.5);
shot(s3.few, s3.papers, {
  bg: bgBurst(C.lgold, "rgba(233,167,27,.35)", 0.5), cap: false,
  fg(g, t, lt) {
    [0, 1, 2].forEach((i) => { const t0 = s3.few + i * 0.16, y = t < t0 ? -300 : 560 - Math.abs(Math.cos((t - t0) * 9)) * 360 * Math.exp(-(t - t0) * 4.5); withT(g, 700 + i * 260, y, (t - t0) * 4 * (i - 1), 1, () => icon(g, "coin", 0, 0, 230)); });
    slamWord(g, "A FEW RUPEES", 960, 860, 120, t - s3.rupees, { color: C.card, sw: 14, stroke: C.ink, drop: 8 });
  },
});
[0, 1, 2].forEach((i) => cue(s3.few + i * 0.16 + 0.12, "coin", 0.6));
// two spellings of one man
function nameDoc(g, cx, cy, rot, sc, label, name, diff, k) {
  withT(g, cx, cy, rot, sc, () => {
    card(g, -360, -240, 720, 480, { fill: C.card, sh: 12 });
    text(g, label, -320, -180, 30, { align: "left", color: C.violet });
    g.fillStyle = C.ink; g.fillRect(-320, -150, 640, 4);
    text(g, "ಖಾತೆದಾರರು / NAME", -320, -90, 30, { align: "left", f: FB, weight: "700", color: "#6a5a62" });
    g.font = `${110}px ${FD}`; const full = g.measureText(name).width; let x = -full / 2;
    [...name].forEach((ch, i) => { const w = g.measureText(ch).width; const hl = diff.includes(i) && k > 0; if (hl) { g.fillStyle = C.gold; g.globalAlpha = k; g.fillRect(x - 2, 0, w + 4, 120); g.globalAlpha = 1; } text(g, ch, x + w / 2, 62, 110, { color: C.ink }); x += w; });
  });
}
shot(s3.papers, s3.and, {
  tin: "whip", bg: bgPaper(C.sky),
  fg(g, t, lt, u) {
    const kL = ew(t, s3.papers, s3.papers + 0.3, E.out), kR = ew(t, s3.papers + 0.18, s3.papers + 0.48, E.out), d = ew(t, s3.two, s3.two + 0.3, E.outBack);
    const push = ew(t, s3.ways, s3.ways + 0.4, E.out);
    cam2(g, { z: lerp(1, 1.35, push) * lerp(1, 1.04, u), x: 0, y: lerp(0, -40, push), r: lerp(0.0, -0.02, u) }, () => {
      nameDoc(g, lerp(-500, 520, kL), 470, -0.08, 0.9, "PAPER A", "RAMAIAH", [4, 5, 6], d);
      nameDoc(g, lerp(2400, 1400, kR), 610, 0.07, 0.9, "PAPER B", "RAMAYYA", [4, 5, 6], d);
      if (d > 0) withT(g, 960, 540, 0, d, () => { g.fillStyle = C.ink; g.beginPath(); g.arc(0, 0, 80, 0, 7); g.fill(); text(g, "≠", 0, 6, 110, { color: C.card }); });
    });
  },
});
cue(s3.papers, "paper", 0.7); cue(s3.papers + 0.18, "paper", 0.7); hit(s3.two + 0.05, 0.6, "stamp", 0.6);
// the sister far away in Bengaluru
shot(s3.and, s3.far, {
  tin: "whip",
  gl(t, lt, u) { return { set: "flat", cam: cam(E.out(u), [201.5, 1.6, 6.5], [200.0, 1.65, 4.8], [198.6, 1.5, 1.8], [198.6, 1.6, 1.8], 40, 34, 0.08, 0), cast: [["lakshmi", 198.6, 1.8, 0.4, "call", "neutral", 0, "phone"]] }; },
  fg(g, t) { const k = ew(t, s3.sister, s3.sister + 0.25, E.outBack); withT(g, 400, 830, -0.03, k, () => { card(g, -280, -80, 560, 160, { fill: C.card }); text(g, "LAKSHMI", -240, -18, 62, { align: "left" }); text(g, "HIS SISTER", -240, 44, 28, { align: "left", color: C.violet }); }); },
});
function routeMap(g, t, a, b) {
  paperBG(g, C.lgreen); dotsBG(g, "rgba(47,107,58,.12)", 40, 3, 0, 0);
  const k = ew(t, a + 0.1, b - 0.1, E.io);
  const P = (s) => [lerp(380, 1540, s), 640 - Math.sin(s * Math.PI) * 260 + Math.sin(s * 9) * 30];
  g.setLineDash([24, 20]); g.lineWidth = 12; g.strokeStyle = C.ink; g.lineCap = "round"; g.beginPath(); for (let s = 0; s <= k; s += 0.01) { const [x, y] = P(s); s === 0 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); g.setLineDash([]);
  const pin = (x, y, label, col, kk) => withT(g, x, y, 0, kk, () => { g.fillStyle = col; g.strokeStyle = C.ink; g.lineWidth = 6; g.beginPath(); g.arc(0, -60, 40, Math.PI * 0.8, Math.PI * 2.2); g.lineTo(0, 0); g.closePath(); g.fill(); g.stroke(); g.fillStyle = C.card; g.beginPath(); g.arc(0, -60, 14, 0, 7); g.fill(); chip(g, label, 0, 60, { size: 34, f: FB }); });
  pin(380, 640, "ಹೊಸಹಳ್ಳಿ", C.green, ew(t, a, a + 0.2, E.outBack)); pin(1540, 640, "BENGALURU", C.violet, ew(t, b - 0.25, b, E.outBack));
  const [bx, by] = P(k); withT(g, bx, by, 0, 1, () => { card(g, -40, -26, 80, 52, { fill: C.gold, sh: 4, r: 10 }); });
}
shot(s3.far, s3.beng, {
  bg(g, t) { routeMap(g, t, s3.far, s3.beng + 0.2); },
  fg(g, t, lt, u) { slamWord(g, "FAR AWAY", 960, 200, 120, lt - 0.05, { color: C.card, sw: 14, stroke: C.ink, drop: 8 }); },
});
cue(s3.far, "whoosh", 0.7);
shot(s3.beng, T("Vamsha", 34), {
  gl(t, lt, u) { return { set: "flat", cam: cam(E.io(u), [199.2, 1.7, 3.2], [201.5, 2.2, 9.5], [198.8, 2.0, -2.8], [198.8, 1.9, -2.8], 36, 44, 0, 0.04), cast: [["lakshmi", 198.6, 1.8, Math.PI, "call", "neutral", 0, "phone"]] }; },
  fg(g, t, lt) { const x = lerp(1900, -300, lt / 1.6); text(g, "BENGALURU", x, 900, 200, { color: C.card, stroke: C.ink, sw: 16, align: "left", drop: 10 }); },
});
cue(s3.beng, "cut", 0.5);

// =====================================================================================================
// SCENE 4 · VAMSHA  (34.8 - 49.9)
// =====================================================================================================
const s4 = { vamsha: T("Vamsha", 34), case: T("case", 35), speaks: T("speaks", 36), kannada: T("Kannada", 37), janai: T("JanAI", 37), helper: T("helper", 38), opens: T("opens", 39), plain: T("plain", 40), phone: T("phone", 40.5), gow: T("Gowramma", 41), who: T("who", 42), family: T("family", 43), reads: T("reads", 44), every: T("every", 44.5), paper: T("paper", 45), remembers: T("remembers", 45.9), exact: T("exact", 46.5), line: T("line", 47), fact: T("fact", 48), from: T("from", 48.5) };
shot(s4.vamsha, s4.case, {
  tin: "whip", cap: false,
  bg(g, t, lt) { paperBG(g, C.paper); const r = 2400 * E.o5(prog(lt, 0, 0.4)); g.fillStyle = C.green; g.beginPath(); g.arc(960, 540, r, 0, 7); g.fill(); stripesBG(g, "rgba(207,228,191,.12)", 50, -0.6, t * 120); },
  fg(g, t, lt, u) { cam2(g, drift(u, 1.0, 1.12), () => { const k = spring(lt, 15, 0.4); withT(g, 960, 540, (1 - k) * 0.6, 1, () => mark(g, -330, 0, k)); }); },
});
hit(s4.vamsha + 0.05, 0.7, "boom", 0.8);
shot(s4.case, s4.speaks, {
  bg(g, t) { paperBG(g, C.green); stripesBG(g, "rgba(207,228,191,.12)", 50, -0.6, t * 120); },
  fg(g, t, lt, u) {
    cam2(g, drift(u, 1.1, 1.18, 0, 0, 0.01, -0.01), () => {
      mark(g, 960 - 330, 330, 0.55);
      const k = ew(t, s4.case - 0.05, s4.case + 0.25, E.outBack); withT(g, 960, 620, -0.04, k, () => { card(g, -470, -110, 940, 220, { fill: C.card, sh: 12 }); text(g, "A CASE WORKER", 0, 6, 100, { maxW: 840 }); });
      [["doc", "READS"], ["chat", "ASKS"], ["steps", "PLANS"]].forEach(([ic, l], i) => { const kk = ew(t, s4.case + 0.35 + i * 0.12, s4.case + 0.6 + i * 0.12, E.outBack); withT(g, 640 + i * 320, 850, 0, kk, () => { card(g, -130, -60, 260, 120, { fill: C.lgreen, sh: 8 }); icon(g, ic, -70, 0, 70); text(g, l, 30, 4, 34, {}); }); });
    });
  },
});
[0, 1, 2].forEach((i) => cue(s4.case + 0.4 + i * 0.12, "pop", 0.5)); cue(s4.case, "slap", 0.5);
shot(s4.speaks, s4.janai, {
  bg: bgDots(C.lgreen, "rgba(47,107,58,.14)", 70),
  fg(g, t, lt, u) {
    cam2(g, drift(u, 1.0, 1.1, 0, 0, -0.02, 0.0), () => {
      const k = ew(t, s4.speaks, s4.speaks + 0.3, E.outBack);
      withT(g, 960, 470, -0.03, k, () => { bubble(g, -620, -150, 1240, 300, { fill: C.card, tail: "left", bw: 6, sh: 12 }); text(g, "ಪಹಣಿಯಲ್ಲಿ ಯಾರ ಹೆಸರಿದೆ?", 0, 10, 112, { f: FB, weight: "800", maxW: 1140 }); });
      const k2 = ew(t, s4.kannada, s4.kannada + 0.3, E.out); withT(g, 960, 760, 0, k2, () => text(g, "“Whose name is on the pahani?”", 0, 0, 48, { f: FB, weight: "700", color: C.green }));
    });
  },
});
cue(s4.speaks, "pop", 0.8); cue(s4.kannada, "chime", 0.5);
shot(s4.janai, s4.opens, {
  tin: "whip",
  gl(t, lt, u) { return { set: "village", cam: cam(E.out(u), [5.2, 4.6, 14], [5.6, 1.7, 11.5], [5.2, 3.8, 4], [5.6, 1.3, 7], 40, 36, -0.08, 0), cast: [["helper", 6.3, 7.4, -0.2, "wave", "happy"], ["gowramma", 4.2, 7.2, 0.2, "sit", "neutral", 0, null, 0.06]] }; },
  fg(g, t) { const k = ew(t, s4.helper, s4.helper + 0.25, E.outBack); withT(g, 1440, 860, 0.03, k, () => chip(g, "THE JanAI CAFÉ HELPER", 0, 0, { size: 36, fill: C.gold })); },
});
// POV phone in the helper's hands, app opens
function appScreen(g, w, h, t, t0, { q = true, mic = false, answer = null } = {}) {
  appHeader(g, w);
  const k = ew(t, t0, t0 + 0.3, E.outBack);
  if (q) withT(g, 0, 0, 0, 1, () => { bubble(g, 30, 150, w - 90, 150, { fill: C.lgreen, sh: 5 }); text(g, "ಪಹಣಿಯಲ್ಲಿ ಯಾರ ಹೆಸರಿದೆ?", 50, 225, 40, { f: FB, weight: "800", align: "left", maxW: w - 140 }); }, k);
  if (answer) { const ka = ew(t, answer[1], answer[1] + 0.25, E.outBack); withT(g, 0, 0, 0, 1, () => { bubble(g, 70, 340, w - 100, 110, { fill: C.card, sh: 5, tail: "right" }); text(g, answer[0], w - 60, 396, 38, { align: "right", maxW: w - 160 }); }, ka); }
  if (mic) { const p = 1 + 0.12 * Math.sin(t * 14); withT(g, w / 2, h - 120, 0, p, () => { g.fillStyle = C.green; g.beginPath(); g.arc(0, 0, 64, 0, 7); g.fill(); g.strokeStyle = C.ink; g.lineWidth = 5; g.stroke(); icon(g, "mic", 0, 0, 70, { fill: C.card }); }); }
}
shot(s4.opens, s4.gow, {
  gl(t, lt, u) { return { set: "village", blur: 6, cam: cam(u, [5.8, 1.5, 10.5], [5.2, 1.45, 10.0], [5.2, 1.0, 7], [5.0, 1.0, 7], 44, 42) }; },
  fg(g, t, lt, u) {
    const k = ew(t, s4.opens - 0.1, s4.opens + 0.35, E.out), bob = Math.sin(t * 3) * 6;
    const y = lerp(1300, 560, k) + bob;
    povArm(g, 700, y + 360, { side: -1, rot: 0.4, sleeve: "#2f6b3a", cuff: "#2a3552" });
    phone(g, 960, y + 40, 520, 940, -0.04 + Math.sin(t * 2) * 0.01, (w, h) => appScreen(g, w, h, t, s4.opens + 0.35, { mic: t > s4.plain - 0.3, answer: ["RAMAIAH", s4.phone + 0.1] }), 1.12);
    povArm(g, 1230, y + 390, { side: 1, rot: -0.5, sleeve: "#2f6b3a", cuff: "#2a3552" });
    const kp = ew(t, s4.plain, s4.plain + 0.25, E.outBack); withT(g, 1490, 330, 0.06, kp, () => chip(g, "A PLAIN PHONE", 0, 0, { size: 36, fill: C.gold }));
  },
});
cue(s4.opens, "whoosh", 0.5); cue(s4.opens + 0.35, "chime", 0.5); cue(s4.plain, "pop", 0.5);
// Gowramma tells it who is in the family: OTS at the bench, then the tree grows beside her
shot(s4.gow, s4.who, {
  gl(t, lt, u) { return { set: "village", cam: cam(E.out(u), [7.8, 1.3, 10.2], [7.0, 1.2, 9.4], [4.4, 1.1, 7.2], [4.6, 1.05, 7.2], 36, 30, 0.06, 0), cast: [["gowramma", 4.4, 7.2, 0.6, "sittalk", "happy", 0, null, 0.06], ["helper", 6.0, 7.3, -0.9, "sitphone", "neutral", 0, "phone", 0.06]] }; },
});
function familyTree(g, t, t0, cx, cy, s, { names = null, shares = null, top = "RAMAIAH" } = {}) {
  withT(g, cx, cy, 0, s, () => {
    const kt = ew(t, t0, t0 + 0.25, E.outBack); withT(g, 0, -230, 0, kt, () => { card(g, -150, -60, 300, 120, { fill: "#e8e0cc", sh: 8 }); icon(g, "headstone", -90, 0, 80); text(g, top, 30, 4, 36); });
    for (let i = 0; i < 5; i++) {
      const k = ew(t, t0 + 0.2 + i * 0.12, t0 + 0.45 + i * 0.12, E.outBack), x = -560 + i * 280;
      g.strokeStyle = C.ink; g.lineWidth = 5; g.globalAlpha = clamp(k * 2); g.beginPath(); g.moveTo(0, -170); g.bezierCurveTo(0, -60, x, -60, x, 40); g.stroke(); g.globalAlpha = 1;
      withT(g, x, 110, 0, k, () => { card(g, -120, -70, 240, 140 + (shares ? 40 : 0), { fill: [C.lgreen, C.lgold, C.sky, C.lred, C.lviolet][i], sh: 8 }); icon(g, "people", 0, names ? -26 : 0, names ? 50 : 80); if (names) text(g, names[i], 0, 34, 30, { maxW: 220 }); if (shares) text(g, shares[i], 0, 84, 40, { color: C.green }); });
    }
  });
}
shot(s4.who, s4.reads, {
  gl(t, lt, u) { return { set: "village", blur: 2, cam: cam(u, [3.0, 1.2, 10.2], [3.3, 1.25, 9.8], [4.4, 1.1, 7.2], [4.5, 1.1, 7.2], 32), cast: [["gowramma", 4.4, 7.2, 0.3, "sittalk", "happy", 0, null, 0.06], ["helper", 6.0, 7.3, -0.9, "sitphone", "neutral", 0, "phone", 0.06]] }; },
  fg(g, t, lt, u) { const k = ew(t, s4.who - 0.05, s4.who + 0.25, E.out); withT(g, lerp(2600, 1180, k), 480, 0, 0.78, () => { card(g, -720, -380, 1440, 760, { fill: C.card, sh: 14 }); text(g, "WHO IS IN THE FAMILY", 0, -320, 40, { color: C.violet }); familyTree(g, t, s4.who + 0.15, 0, 40, 1); }); },
});
cue(s4.who, "whoosh", 0.6); for (let i = 0; i < 6; i++) cue(s4.who + 0.15 + i * 0.12 + 0.1, "pop", 0.4);
// it reads every paper: four documents, a scan bar on each
const DOCS = ["PAHANI (RTC)", "DEATH CERTIFICATE", "MUTATION EXTRACT", "FAMILY TREE CERT."];
shot(s4.reads, s4.remembers, {
  tin: "whip", bg: bgDots(C.sky, "rgba(36,23,38,.08)", 70),
  fg(g, t, lt, u) {
    cam2(g, drift(u, 1.0, 1.08, 30, -30), () => {
      DOCS.forEach((d, i) => {
        const t0 = s4.reads + i * 0.22, k = ew(t, t0 - 0.1, t0 + 0.2, E.out), x = 330 + i * 420, rot = (i - 1.5) * 0.06;
        withT(g, x, lerp(1300, 520, k), rot, 1, () => {
          card(g, -180, -250, 360, 500, { fill: C.card, sh: 10 }); text(g, d, 0, -200, 28, { maxW: 320 });
          for (let r = 0; r < 7; r++) { g.fillStyle = "rgba(36,23,38,.18)"; g.fillRect(-140, -140 + r * 50, 280 - (r % 3) * 40, 14); }
          const sc = prog(t, t0 + 0.25, t0 + 0.75); if (sc > 0 && sc < 1) { g.fillStyle = C.green; g.globalAlpha = 0.85; g.fillRect(-176, -240 + sc * 480, 352, 10); g.globalAlpha = 0.18; g.fillRect(-176, -240, 352, sc * 480); g.globalAlpha = 1; }
          if (sc >= 1) withT(g, 120, 200, 0, ew(t, t0 + 0.75, t0 + 0.95, E.outBack), () => { g.fillStyle = C.green; g.beginPath(); g.arc(0, 0, 44, 0, 7); g.fill(); icon(g, "check", 0, 0, 60, { color: C.card }); });
        });
      });
    });
  },
});
DOCS.forEach((d, i) => { cue(s4.reads + i * 0.22, "paper", 0.5); cue(s4.reads + i * 0.22 + 0.8, "tick", 0.5, { f: 900 }); });
// remembers the exact line each fact came from
const FACTS = [["VILLAGE: HOSAHALLI", 0], ["SURVEY NO: 123/2", 1], ["KHATEDAR: RAMAIAH", 2], ["CROP: RAGI", 3]];
shot(s4.remembers, T("Here", 49), {
  bg: bgPaper(C.paper), cuts: [[s4.line - 0.05, 1150, 620, 1.45, 0.01]],
  fg(g, t, lt, u) {
    const dive = ew(t, s4.from + 0.35, T("Here", 49), E.in);
    cam2(g, { z: lerp(1, 1.06, u) * logz(1, 0) * (1 + dive * 1.8), x: -dive * 300, y: dive * 40, r: -0.01 }, () => {
      pahani(g, 140, 200, 900, 640, { lineMark: t > s4.line ? 2 : -1, lineColor: C.green });
      const ry = (i) => 200 + 640 * 0.05 + 640 * 0.2 + i * (640 * 0.72 / 4) + 640 * 0.72 / 8;
      FACTS.forEach(([f, row], i) => {
        const t0 = s4.remembers + 0.1 + i * 0.28, k = ew(t, t0, t0 + 0.25, E.outBack), y = 260 + i * 170;
        if (k <= 0) return;
        g.strokeStyle = row === 2 && t > s4.line ? C.green : C.ink; g.lineWidth = row === 2 && t > s4.line ? 8 : 4; g.setLineDash([14, 10]); g.globalAlpha = clamp(k); g.beginPath(); g.moveTo(1040, ry(row)); g.bezierCurveTo(1150, ry(row), 1150, y, 1240, y); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
        withT(g, 1240 + 300, y, 0, k, () => { card(g, -300, -60, 600, 120, { fill: row === 2 && t > s4.line ? C.lgreen : C.card, sh: 8 }); text(g, f, -270, 2, 32, { align: "left", maxW: 400 }); chip(g, "LINE " + (row + 1), 210, 0, { size: 24, fill: C.gold, sh: 4 }); });
      });
    });
  },
});
FACTS.forEach((f, i) => cue(s4.remembers + 0.1 + i * 0.28, "pop", 0.5)); cue(s4.line, "tick", 0.7, { f: 1200 }); cue(s4.from + 0.35, "whoosh", 0.6);

// =====================================================================================================
// SCENE 5 · THE CHECKER  (49.9 - 66.2)
// =====================================================================================================
const s5 = { here: T("Here", 49), nobody: T("nobody", 50), checking: T("checking", 51), plain: T("plain", 52), code: T("code", 52.8), no: T("no", 53.4), ai: T("AI", 53.6), so: T("so", 54.5), draft: T("draft", 55), five: T("five", 55.8), heirs: T("heirs", 56), quarter: T("quarter", 56.6), which: T("which", 57.8), adds: T("adds", 58), up: T("up", 58.5), five2: T("five", 58.9), quarters: T("quarters", 59), refuses: T("refuses", 60.5), vamsha: T("Vamsha", 60), points: T("points", 61.9), line: T("line", 62.8), sends: T("sends", 63.6), lender: T("lender", 64.2), nothing: T("nothing", 64.5) };
shot(s5.here, s5.checking, {
  tin: "flash", cap: false, bg: bgBurst(C.lviolet, "rgba(90,62,142,.14)", 0.4),
  fg(g, t, lt, u) { cam2(g, drift(u, 1.0, 1.15, 0, 0, -0.02, 0.02), () => { riseLine(g, ["HERE'S", "WHAT"], 960, 360, 120, t, [s5.here, T("what", 50)], { color: C.ink }); riseLine(g, ["NOBODY", "ELSE"], 960, 540, 190, t, [s5.nobody, T("else", 50.8)], { color: C.violet, stroke: C.ink, sw: 0 }); riseLine(g, ["DOES"], 960, 730, 160, t, [T("does", 51)], { color: C.card, stroke: C.ink, sw: 16, drop: 10 }); }); },
});
cue(s5.here, "riser", 0.5, { dur: 1.7 }); hit(T("does", 51) + 0.05, 0.6, "boom", 0.8);
const CHECKS = ["Every fact points to its line", "All papers present", "One survey number everywhere", "Land sizes add up", "Same man under every spelling", "Dates fall in order", "Every heir is on the family tree", "Shares total exactly one"];
function checklist(g, t, t0, step, x, y, s, { fail = -1, failT = 1e9 } = {}) {
  withT(g, x, y, 0, s, () => {
    card(g, -520, -470, 1040, 940, { fill: C.card, sh: 14 });
    text(g, "8 CHECKS", -470, -400, 54, { align: "left" }); tag(g, "PLAIN CODE · NO AI", 470, -428, { size: 26, fill: C.green, align: "right" });
    g.fillStyle = C.ink; g.fillRect(-470, -350, 940, 5);
    CHECKS.forEach((c, i) => {
      const k = ew(t, t0 + i * step, t0 + i * step + 0.18, E.out), yy = -290 + i * 98; if (k <= 0) return;
      withT(g, (1 - k) * 80, yy, 0, 1, () => {
        text(g, String(i + 1), -440, 0, 34, { color: C.violet }); text(g, c, -390, 2, 36, { align: "left", f: FB, weight: "700", maxW: 640 });
        const isFail = i === fail && t > failT; chip(g, isFail ? "REFUSED" : "PASS", 380, 0, { size: 24, fill: isFail ? C.red : C.lgreen, color: isFail ? C.card : C.green, sh: 4 });
      }, clamp(k * 2));
    });
  });
}
shot(s5.checking, s5.no, {
  tin: "whip", bg: bgDots(C.lgreen, "rgba(47,107,58,.14)", 60),
  fg(g, t, lt, u) { cam2(g, drift(u, 1.0, 1.06, 0, 0, 0.01, -0.01), () => checklist(g, t, s5.checking - 0.05, 0.19, 960, 545, 0.9)); },
});
CHECKS.forEach((c, i) => cue(s5.checking - 0.05 + i * 0.19, "tick", 0.5, { f: 600 + i * 70 }));
shot(s5.no, s5.so, {
  cap: false, bg: bgBurst(C.lgreen, "rgba(47,107,58,.16)", -0.6),
  fg(g, t, lt, u) {
    cam2(g, drift(u, 1.0, 1.1), () => {
      const k = ew(t, s5.no - 0.05, s5.no + 0.15, E.outBack); withT(g, 960, 470, -0.04, k, () => { card(g, -400, -200, 800, 400, { fill: C.card, sh: 14 }); text(g, "{ }", -230, 0, 200, { color: C.green }); text(g, "AI", 140, 10, 240, { color: C.ink }); });
      const st = stampAnim(t, s5.ai + 0.08); if (st.on) { g.strokeStyle = C.red; g.lineWidth = 30; g.lineCap = "round"; const kk = E.out(clamp((t - s5.ai - 0.08) / 0.12)); g.beginPath(); g.moveTo(960 + 20, 400); g.lineTo(960 + 20 + 240 * kk, 400 + 140 * kk); g.stroke(); stampMark(g, "NO AI", 960, 800, { sc: st.sc, color: C.green, rot: -0.06, size: 100, h: 150 }); }
    });
  },
});
hit(s5.ai + 0.24, 0.9, "stamp", 0.9);
// five heirs, a quarter each: the plate is the land, the fifth wedge falls off
const HEIRS = ["Anitha", "Girish", "Gowramma", "Ningappa", "Lakshmamma"], HCOL = [C.lgreen, C.lgold, C.sky, C.lred, C.lviolet];
shot(s5.so, s5.which, {
  tin: "whip", bg: bgPaper(C.paper), cuts: [[s5.quarter, 1340, 540, 1.4, 0.02]],
  fg(g, t, lt, u) {
    cam2(g, drift(u, 1.0, 1.08, 0, 0, 0.0, -0.02), () => {
      // draft list
      const kd = ew(t, s5.so, s5.so + 0.3, E.out);
      withT(g, lerp(-400, 470, kd), 540, -0.04, 1, () => {
        card(g, -330, -400, 660, 800, { fill: C.card, sh: 12 }); text(g, "DRAFT", -280, -330, 54, { align: "left" }); tag(g, "WRITTEN BY A MODEL", 290, -356, { size: 20, fill: C.violet, align: "right" });
        HEIRS.forEach((h, i) => { const k = ew(t, s5.draft + i * 0.15, s5.draft + i * 0.15 + 0.2, E.out); withT(g, 0, -200 + i * 130, 0, 1, () => { card(g, -280, -50, 560, 100, { fill: HCOL[i], sh: 5 }); text(g, h, -250, 2, 40, { align: "left" }); text(g, "¼", 220, 4, 64, { f: FD }); }, k); });
      });
      // the land plate
      const kp = ew(t, s5.heirs, s5.heirs + 0.25, E.outBack);
      withT(g, 1340, 520, 0, kp, () => {
        g.fillStyle = C.ink; g.beginPath(); g.arc(14, 14, 330, 0, 7); g.fill(); g.fillStyle = C.card; g.beginPath(); g.arc(0, 0, 330, 0, 7); g.fill(); g.lineWidth = 6; g.strokeStyle = C.ink; g.stroke();
        const kk = prog(t, s5.quarter, s5.which - 0.1);
        pie(g, 0, 0, 290, [0.25, 0.25, 0.25, 0.25], HCOL, { k: kk * 1.25, labels: HEIRS.slice(0, 4), lsize: 30 });
        text(g, "THE LAND = 1", 0, 380, 40, { color: C.green });
      });
      const k5 = ew(t, s5.which - 0.3, s5.which, E.out); if (k5 > 0) withT(g, 1340 + 330, 520 - 200 + k5 * 60, 0.3 + k5 * 0.5, 1, () => { g.fillStyle = HCOL[4]; g.strokeStyle = C.ink; g.lineWidth = 6; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 290, -Math.PI / 2, 0); g.closePath(); g.fill(); g.stroke(); text(g, "Lakshmamma", 140, -110, 28, {}); }, k5);
    });
  },
});
HEIRS.forEach((h, i) => cue(s5.draft + i * 0.15, "pop", 0.45)); for (let i = 0; i < 4; i++) cue(s5.quarter + i * 0.22, "tick", 0.5, { f: 800 });
// the sum: five quarters
shot(s5.which, s5.vamsha, {
  cap: false, bg: bgDots(C.lred, "rgba(200,50,30,.10)", 90),
  fg(g, t, lt, u) {
    cam2(g, { z: lerp(1.0, 1.18, E.io(u)), x: lerp(40, -40, u), y: lerp(30, -10, u), r: lerp(-0.03, 0.02, u) }, () => {
      for (let i = 0; i < 5; i++) { const k = ew(t, s5.which + i * 0.09, s5.which + i * 0.09 + 0.18, E.outBack), bump = 1 + 0.18 * (pulse(t, s5.adds + i * 0.06, 0.25) + pulse(t, s5.up + i * 0.06, 0.25)); withT(g, 330 + i * 240, 420 - 30 * pulse(t, s5.adds + i * 0.06, 0.25) - 30 * pulse(t, s5.up + i * 0.06, 0.25), 0, k * bump, () => { card(g, -95, -95, 190, 190, { fill: HCOL[i], sh: 8 }); text(g, "¼", 0, 6, 120); if (i < 4) text(g, "+", 120, 0, 80); }); }
      const ke = ew(t, s5.five2, s5.five2 + 0.2, E.outBack); withT(g, 960, 760, 0, ke, () => { text(g, "=", -420, 0, 160); text(g, "5/4", -120, 0, 220, { color: C.red, stroke: C.ink, sw: 0 }); });
      const kn = ew(t, s5.quarters + 0.3, s5.quarters + 0.5, E.outBack); withT(g, 1440, 760, -0.08, kn, () => { card(g, -200, -100, 400, 200, { fill: C.card, sh: 10 }); text(g, "NOT 1", 0, 6, 100, { color: C.red }); });
    });
  },
});
for (let i = 0; i < 5; i++) { cue(s5.which + i * 0.09, "tick", 0.5, { f: 700 + i * 90 }); cue(s5.adds + i * 0.06, "blip", 0.5, { f: 600 + i * 80 }); cue(s5.up + i * 0.06, "blip", 0.5, { f: 900 + i * 80 }); } hit(s5.five2 + 0.05, 0.6, "thump", 0.7); hit(s5.quarters + 0.35, 0.5, "thump", 0.5);
// REFUSED: the stamp comes down at the camera
shot(s5.vamsha, s5.points, {
  tin: "whip", cap: false, bg: bgPaper(C.card),
  fg(g, t, lt, u) {
    const land = s5.refuses + 0.02, desc = prog(t, s5.vamsha, land);
    cam2(g, { z: t < land ? lerp(1.0, 1.05, desc) : 1.05 + 0.04 * prog(t, land, s5.points), x: 0, y: 0, r: 0 }, () => {
      checklist(g, t, -100, 0.01, 960, 560, 0.95, { fail: 7, failT: land });
      if (t > land) { const k = prog(t, land, land + 0.5); g.fillStyle = C.red; g.globalAlpha = 0.2 * (1 - k); g.fillRect(0, 0, W0, H0); g.globalAlpha = 1; stampMark(g, "REFUSED", 960, 520, { sc: 1 + 0.08 * Math.exp(-(t - land) * 10) * Math.cos((t - land) * 40), rot: -0.13, size: 190, h: 260, sub: "SHARES MUST TOTAL EXACTLY ONE" }); splat(g, 960, 520, prog(t, land, land + 0.6), C.red, 21, 700, 36); }
      else { const sc = logz(3.2, E.in(desc)); stampTool(g, 960, 560 + (1 - E.in(desc)) * -200, sc * 1.1, C.red, ""); }
    });
  },
});
cue(s5.vamsha - 0.2, "riser", 0.8, { dur: 1.0 }); hit(s5.refuses + 0.02, 2.0, "stamp", 1.3); cue(s5.refuses + 0.02, "boom", 1.0);
// points to the line: the real app, zoom onto the refused check
shot(s5.points, s5.sends, {
  tin: "flash", bg: bgPaper(C.paper),
  fg(g, t, lt, u) {
    const z = ew(t, s5.points, s5.line + 0.1, E.ramp);
    const src = [lerp(0, 1000, z), lerp(0, 330, z), lerp(1600, 620, z), lerp(900, 349, z)];
    photo(g, img.refused, 160, 100, 1600, 900, src);
    tag(g, "THE REAL VAMSHA APP · A SYNTHETIC CASE", 160, 1012 - 20, { size: 22, fill: C.green });
    if (z > 0.95) { const k = ew(t, s5.line - 0.1, s5.line + 0.15, E.out); const by = 100 + (475 - 330) / 349 * 900 - 10, bh = 70 / 349 * 900; g.strokeStyle = C.red; g.lineWidth = 12; g.globalAlpha = k; rr(g, 150, by, 1620 * k, bh, 16); g.stroke(); g.globalAlpha = 1; withT(g, 1500, by - 40, 0.04, ew(t, s5.line, s5.line + 0.25, E.outBack), () => chip(g, "CHECK 8 · THE LINE IT CITES", 0, 0, { size: 30, fill: C.red, color: C.card })); }
  },
});
cue(s5.points, "whoosh", 0.6); hit(s5.line + 0.1, 0.4, "thump", 0.5);
// the lender gets nothing
shot(s5.sends, T("Across", 65), {
  tin: "whip", sim: "SIMULATED LENDER", bg: bgDots(C.sky, "rgba(36,23,38,.08)", 70),
  fg(g, t, lt, u) {
    const dive = ew(t, s5.nothing + 0.4, T("Across", 65), E.in);
    cam2(g, { z: lerp(1.0, 1.08, u) * (1 + dive * 2.2), x: -dive * 300, y: -dive * 50, r: lerp(0.02, 0, u) }, () => {
      withT(g, 1180, 520, 0.02, 1, () => { card(g, -460, -340, 920, 680, { fill: C.card, sh: 14 }); icon(g, "bank", -360, -250, 90); text(g, "LENDER INBOX", -280, -250, 50, { align: "left" }); g.fillStyle = C.ink; g.fillRect(-410, -190, 820, 5);
        withT(g, -120, 40, 0, 1 + 0.25 * Math.exp(-Math.max(0, t - s5.nothing) * 8) * (t > s5.nothing ? 1 : 0), () => text(g, "0", 0, 0, 300, { color: t > s5.nothing ? C.red : C.ink })); text(g, "NEW FILES", 150, 40, 70, { align: "left" }); });
      // a file tries to fly in and bounces back off a wall
      const f = prog(t, s5.sends, s5.nothing), x = f < 0.6 ? lerp(-200, 560, E.out(f / 0.6)) : lerp(560, 200, E.out((f - 0.6) / 0.4)), rot = f < 0.6 ? 0.1 : -0.5 * (f - 0.6);
      withT(g, x, 560, rot, 1, () => icon(g, "file", 0, 0, 220));
      g.fillStyle = C.red; g.fillRect(660, 260, 14, 560);
    });
  },
});
cue(s5.sends + 0.5, "slap", 0.6); hit(s5.nothing + 0.05, 0.8, "thump", 0.9);

// =====================================================================================================
// SCENE 6 · THE NUMBERS  (66.2 - 76.7)
// =====================================================================================================
const s6 = { across: T("Across", 65), forty: T("forty", 67.6), cases: T("cases", 68.4), not: T("not", 69), one: T("one", 69.4), flawed: T("flawed", 71), reached: T("reached", 71.8), lender: T("lender", 72.3), even: T("even", 73), killed: T("killed", 74), six: T("six", 75), times: T("times", 75.4), mid: T("mid-run", 75.8) };
const TILE = (i) => { const c = i % 20, r = (i / 20) | 0; return [240 + c * 76, 260 + r * 54]; };
const isFlawed = (i) => hash(i, 77) < 140 / 240;
const FLAWED = (() => { const idx = [...Array(240).keys()].sort((a, b) => hash(a, 5) - hash(b, 5)); const s = new Set(idx.slice(0, 140)); return (i) => s.has(i); })();
void isFlawed;
shot(s6.across, s6.not, {
  tin: "flash", bg: bgPaper(C.paper), cuts: [[s6.forty, 760, 420, 1.6, 0.03]],
  fg(g, t, lt, u) {
    cam2(g, drift(u, 1.08, 1.0, 0, 0, -0.02, 0.0), () => {
      for (let i = 0; i < 240; i++) { const [x, y] = TILE(i), t0 = s6.across + 0.1 + (i / 240) * 2.1 + hash(i, 3) * 0.1, k = ew(t, t0, t0 + 0.18, E.outBack); if (k <= 0) continue; withT(g, x, y, 0, k, () => { card(g, -30, -22, 60, 44, { fill: C.card, sh: 4, r: 6, bw: 3 }); g.fillStyle = "rgba(36,23,38,.25)"; g.fillRect(-18, -8, 36, 5); g.fillRect(-18, 4, 24, 5); }); }
      const n = Math.round(240 * clamp(prog(t, s6.across + 0.1, s6.across + 2.3)));
      withT(g, 960, 120, 0, 1, () => { card(g, -400, -64, 800, 128, { fill: C.gold, sh: 10 }); text(g, `${n} TEST CASES`, 0, 4, 70); });
    });
  },
});
for (let i = 0; i < 12; i++) cue(s6.across + 0.1 + i * 0.18, "tick", 0.3, { f: 500 + i * 40 }); hit(s6.cases, 0.4, "thump", 0.6);
shot(s6.not, s6.even, {
  bg: bgPaper(C.paper), cap: false, cuts: [[s6.flawed, 960, 860, 1.55, -0.02]],
  fg(g, t, lt, u) {
    const sep = ew(t, s6.not, s6.one + 0.5, E.io);
    cam2(g, drift(u, 1.0, 1.05), () => {
      // 140 flawed tiles fly into the BLOCKED tray (left); 100 clean tiles go to the lender tray (right)
      let fi = 0, ci = 0;
      for (let i = 0; i < 240; i++) { const [x0, y0] = TILE(i), fl = FLAWED(i); const j = fl ? fi++ : ci++; const tx = fl ? 150 + (j % 10) * 46 : 1330 + (j % 10) * 46, ty = fl ? 420 + ((j / 10) | 0) * 36 : 420 + ((j / 10) | 0) * 36; const k = E.io(clamp(sep * 1.4 - hash(i, 9) * 0.4)); const x = lerp(x0, tx, k), y = lerp(y0, ty, k), s = lerp(1, 0.62, k);
        withT(g, x, y, 0, s, () => card(g, -30, -22, 60, 44, { fill: fl && sep > 0.1 ? C.lred : fl ? C.card : C.lgreen, sh: 4, r: 6, bw: 3, stroke: fl && sep > 0.1 ? C.red : C.ink })); }
      const kt = ew(t, s6.one + 0.3, s6.one + 0.6, E.outBack);
      const nF = Math.round(140 * E.io(prog(t, s6.not + 0.1, s6.one + 0.9))), nC = Math.round(100 * E.io(prog(t, s6.not + 0.2, s6.one + 1.0)));
      withT(g, 380, 300, 0, kt, () => chip(g, `${nF} FLAWED · REFUSED`, 0, 0, { size: 30, fill: C.red, color: C.card }));
      withT(g, 1560, 300, 0, kt, () => chip(g, `${nC} CLEAN · WENT THROUGH`, 0, 0, { size: 30, fill: C.lgreen, color: C.green }));
      const sb = stampAnim(t, T("forty", 70.5)); if (sb.on) stampMark(g, "BLOCKED", 380, 560, { sc: sb.sc * 0.8, rot: -0.15, size: 80, h: 130 });
      const sg = stampAnim(t, T("forty", 70.5) + 0.25); if (sg.on) stampMark(g, "SENT", 1560, 560, { sc: sg.sc * 0.8, color: C.green, rot: 0.1, size: 80, h: 130 });
      const kb = ew(t, s6.flawed - 0.1, s6.flawed + 0.15, E.outBack);
      withT(g, 960, 860, 0, kb, () => { card(g, -560, -130, 1120, 260, { fill: C.card, sh: 14 }); reels(g, "0", -380, 0, 200, t, [s6.reached + 0.1], { color: C.red }); text(g, "OF 140 FLAWED FILES", 60, -40, 54); text(g, "REACHED A LENDER", 60, 40, 54, { color: C.red }); });
    });
  },
});
cue(s6.not, "whoosh", 0.7); hit(T("forty", 70.5) + 0.16, 0.5, "stamp", 0.6); hit(T("forty", 70.5) + 0.41, 0.4, "stamp", 0.5); for (let i = 0; i < 10; i++) cue(s6.not + 0.1 + i * 0.14, "tick", 0.25, { f: 500 + i * 50 }); hit(s6.flawed, 0.4, "slap", 0.6); hit(s6.reached + 0.1, 0.9, "thump", 0.9);
const KILLS = [s6.killed, s6.killed + 0.46, s6.killed + 0.74, s6.six, s6.times, s6.mid];
shot(s6.even, T("When", 76.5), {
  tin: "whip", bg: bgPaper(C.lviolet), cuts: [[s6.six, 960, 560, 1.45, 0.02], [s6.mid + 0.4, 960, 690, 1.55, -0.02]],
  fg(g, t, lt, u) {
    let n = 0; KILLS.forEach((k) => { if (t >= k) n++; });
    const lastK = KILLS.filter((k) => t >= k).pop() ?? -9, fk = clamp(1 - (t - lastK) / 0.12);
    cam2(g, drift(u, 1.0, 1.1, 0, 0, 0.01, -0.01), () => {
      withT(g, 960, 470, 0, 1, () => {
        card(g, -620, -300, 1240, 600, { fill: C.card, sh: 14 }); g.fillStyle = C.violet; rr(g, -620, -300, 1240, 80, 12); g.fill(); text(g, "THE WORKER · 40 CASES", -580, -258, 32, { align: "left", color: C.card });
        const prog40 = Math.min(40, Math.floor(prog(t, s6.even, s6.mid + 0.5) * 40) + 1);
        text(g, `case ${String(prog40).padStart(2, "0")} / 40`, -580, -160, 44, { align: "left", f: FB, weight: "700" });
        g.fillStyle = C.lgreen; rr(g, -580, -110, 1160, 40, 20); g.fill(); g.fillStyle = C.green; rr(g, -580, -110, 1160 * prog40 / 40, 40, 20); g.fill();
        for (let i = 0; i < 6; i++) { const on = t >= KILLS[i]; withT(g, -470 + i * 188, 80, 0, on ? ew(t, KILLS[i], KILLS[i] + 0.15, E.outBack) : 1, () => { card(g, -80, -70, 160, 140, { fill: on ? C.lred : C.paper, sh: on ? 6 : 0, bw: on ? 4 : 2 }); text(g, on ? "kill -9" : "·", 0, -10, 32, { color: on ? C.red : "#b8aeb8" }); if (on) text(g, "×" + (i + 1), 0, 36, 30); }); }
        const kf = ew(t, s6.mid + 0.45, s6.mid + 0.7, E.outBack);
        withT(g, 0, 230, -0.03, kf, () => { card(g, -470, -50, 940, 100, { fill: C.green, sh: 8 }); text(g, "0 LOST · 0 SENT TWICE", 0, 4, 54, { color: C.card }); });
      });
      if (n > 0) { const sz = 220 + fk * 80; slamWord(g, String(n), 1640, 210, sz, t - lastK, { color: C.red, sw: 14, stroke: C.card, drop: 10, from: 2.2, dur: 0.12 }); }
    });
    flash(g, fk * 0.55, C.card);
  },
});
KILLS.forEach((k) => hit(k, 0.9, "crash", 0.8)); hit(s6.mid + 0.5, 0.5, "chime", 0.7);

// =====================================================================================================
// SCENE 7 · RECOVERY AND OFFLINE  (77.3 - 85.6)
// =====================================================================================================
const s7 = { when: T("When", 76.5), office: T("office", 77.5), back: T("back", 78.8), vamsha: T("Vamsha", 79), rewrites: T("rewrites", 79.8), plan: T("plan", 80.8), and: T("and", 81.5), whole: T("whole", 82), runs: T("runs", 82.8), offline: T("offline", 83), with: T("with", 83.6), one: T("one", 84), command: T("command", 84.2) };
shot(s7.when, s7.vamsha, {
  tin: "whip", sim: "SIMULATED OFFICE", bg: bgDots(C.lgold, "rgba(36,23,38,.08)", 70),
  fg(g, t, lt, u) {
    cam2(g, drift(u, 1.0, 1.08, 40, -40), () => {
      withT(g, 1500, 520, 0, ew(t, s7.when, s7.when + 0.25, E.outBack), () => { card(g, -260, -260, 520, 520, { fill: C.card, sh: 12 }); icon(g, "bank", 0, -60, 220); text(g, "TALUK OFFICE", 0, 150, 44); });
      const f = prog(t, s7.office, s7.back + 0.15), x = f < 0.5 ? lerp(300, 1240, E.out(f / 0.5)) : lerp(1240, 520, E.out((f - 0.5) / 0.5)), rot = f < 0.5 ? 0.1 : -0.3;
      withT(g, x, 560, rot, 1, () => icon(g, "file", 0, 0, 260));
      const st = stampAnim(t, s7.back + 0.05); if (st.on) stampMark(g, "SENT BACK", 560, 560, { sc: st.sc, rot: -0.2, size: 70, h: 120 });
    });
  },
});
cue(s7.office, "whoosh", 0.6); hit(s7.back + 0.05, 0.7, "stamp", 0.7);
const PLAN0 = ["Collect the papers", "Interview the family", "File with the office", "Wait"], PLAN1 = ["Collect the papers", "Interview the family", "Answer the office notice", "File again", "Track the reply"];
shot(s7.vamsha, s7.and, {
  bg: bgPaper(C.lgreen),
  fg(g, t, lt, u) {
    const rw = ew(t, s7.rewrites, s7.plan + 0.2, E.io);
    cam2(g, drift(u, 1.0, 1.07, 0, 0, -0.01, 0.01), () => {
      withT(g, 960, 540, -0.02, 1, () => {
        card(g, -520, -420, 1040, 840, { fill: C.card, sh: 14 }); text(g, "THE CASE PLAN", -470, -350, 56, { align: "left" }); tag(g, "PLAIN CODE", 470, -376, { size: 24, fill: C.green, align: "right" });
        g.fillStyle = C.ink; g.fillRect(-470, -300, 940, 5);
        const list = rw < 0.5 ? PLAN0 : PLAN1;
        list.forEach((s, i) => { const enter = rw >= 0.5 && i >= 2 ? ew(t, s7.plan - 0.1 + (i - 2) * 0.12, s7.plan + 0.15 + (i - 2) * 0.12, E.outBack) : 1; withT(g, 0, -220 + i * 120, 0, 1, () => { card(g, -470, -48, 940, 96, { fill: i >= 2 && rw >= 0.5 ? C.lgold : C.paper, sh: 5 }); text(g, String(i + 1), -420, 2, 44, { color: C.violet }); text(g, s, -360, 4, 42, { align: "left", f: FB, weight: "700" }); }, enter); if (rw > 0 && rw < 0.5 && i >= 2) { g.strokeStyle = C.red; g.lineWidth = 10; g.beginPath(); g.moveTo(-440, -220 + i * 120); g.lineTo(-440 + 880 * clamp(rw * 2), -220 + i * 120); g.stroke(); } });
      });
    });
  },
});
cue(s7.rewrites, "swipe", 0.6); [0, 1, 2].forEach((i) => cue(s7.plan - 0.1 + i * 0.12, "pop", 0.5));
shot(s7.and, s7.with, {
  tin: "whip", bg: bgPaper(C.sky),
  fg(g, t, lt, u) {
    cam2(g, drift(u, 1.0, 1.1), () => {
      withT(g, 960, 520, 0, 1, () => { card(g, -560, -330, 1120, 620, { fill: C.card, sh: 14 }); g.fillStyle = C.ink; rr(g, -680, 290, 1360, 60, 20); g.fill(); text(g, "THE WHOLE THING", 0, -220, 60); });
      withT(g, 960, 560, 0, ew(t, s7.and, s7.and + 0.25, E.outBack), () => icon(g, "wifi", 0, 0, 300, { color: C.violet }));
      const st = stampAnim(t, s7.offline + 0.05); if (st.on) { g.strokeStyle = C.red; g.lineWidth = 28; g.lineCap = "round"; const kk = E.out(clamp((t - s7.offline) / 0.15)); g.beginPath(); g.moveTo(820, 420); g.lineTo(820 + 280 * kk, 420 + 260 * kk); g.stroke(); stampMark(g, "OFFLINE", 1360, 720, { sc: st.sc, color: C.green, rot: -0.1, size: 80, h: 130 }); }
    });
  },
});
hit(s7.offline + 0.2, 0.7, "stamp", 0.7);
function terminal(g, t, t0, cx, cy, s, cmd = "npm run local", { done = 1e9, label = "ONE COMMAND" } = {}) {
  withT(g, cx, cy, 0, s, () => {
    card(g, -620, -230, 1240, 460, { fill: C.card, sh: 14 }); g.fillStyle = C.violet; rr(g, -620, -230, 1240, 70, 12); g.fill(); [0, 1, 2].forEach((i) => { g.fillStyle = [C.red, C.gold, C.lgreen][i]; g.beginPath(); g.arc(-570 + i * 40, -195, 12, 0, 7); g.fill(); }); text(g, label, 0, -194, 28, { color: C.card });
    const n = Math.floor(clamp((t - t0) / 0.5) * cmd.length); const typed = cmd.slice(0, n);
    text(g, "$ " + typed + (Math.floor(t * 4) % 2 && n < cmd.length ? "" : (n < cmd.length ? "▌" : "")), -560, -40, 84, { align: "left", color: C.ink });
    if (t > done) withT(g, -560, 100, 0, ew(t, done, done + 0.2, E.outBack), () => { text(g, "✓ ready · no network needed", 0, 0, 46, { align: "left", color: C.green, f: FB, weight: "800" }); });
  });
}
shot(s7.with, T("Six", 85), {
  bg: bgDots(C.lgreen, "rgba(47,107,58,.14)", 70), cap: false,
  fg(g, t, lt, u) { cam2(g, { z: lerp(1.0, 1.14, E.io(u)), x: 0, y: 0, r: lerp(0.01, -0.01, u) }, () => terminal(g, t, s7.one - 0.1, 960, 520, 1.1, "npm run local", { done: s7.command + 0.45 })); riseLine(g, ["ONE", "COMMAND"], 960, 930, 90, t, [s7.one, s7.command], { color: C.card, stroke: C.ink, sw: 12, drop: 6 }); },
});
for (let i = 0; i < 13; i++) cue(s7.one - 0.1 + i * 0.04, "key", 0.35); cue(s7.command + 0.45, "chime", 0.7);

// =====================================================================================================
// SCENE 8 · SIX AGENTS, AND WHERE AI IS NOT  (85.6 - 108.2)
// =====================================================================================================
const s8 = { six: T("Six", 85), agents: T("agents", 85.8), language: T("language", 87), reading: T("reading", 87.9), record: T("record", 88.5), interviewing: T("interviewing", 89.3), kannada: T("Kannada", 90.4), explaining: T("explaining", 91.3), step: T("step", 92.4), asking: T("asking", 93), coheirs: T("co-heirs", 93.9), reading2: T("reading", 94.8), notices: T("notices", 96), and: T("and", 96.8), value: T("value", 98), they: T("They", 98.6), locally: T("locally", 99.2), today: T("today", 99.8), with: T("with", 100.4), lyzr: T("Lyzr", 100.8), plug: T("plug-in", 101.7), while: T("while", 102.6), share: T("share", 103.4), check: T("check", 104.6), file: T("file", 105.5), itself: T("itself", 105.9), plain: T("plain", 106.6), code: T("code", 107) };
const AGENTS = [["READER", "eye", "reads the record"], ["INTERVIEWER", "chat", "asks in Kannada"], ["CASEWORKER", "steps", "explains each step"], ["CO-HEIR", "people", "asks the co-heirs"], ["FOLLOW-UP", "notice", "reads office notices"], ["VALUER", "scale", "explains the value"]];
const ACOL = [C.lviolet, C.lgreen, C.lgold, C.sky, C.lred, C.lviolet];
function agentBadge(g, i, cx, cy, s, { lit = 1 } = {}) { withT(g, cx, cy, 0, s, () => { card(g, -150, -150, 300, 300, { fill: ACOL[i], sh: 10, r: 150 }); icon(g, AGENTS[i][1], 0, -30, 110); text(g, AGENTS[i][0], 0, 80, 34, { maxW: 250 }); if (lit < 1) { g.fillStyle = `rgba(247,241,225,${1 - lit})`; g.beginPath(); g.arc(0, 0, 152, 0, 7); g.fill(); } }); }
shot(s8.six, s8.reading, {
  tin: "flash", bg: bgBurst(C.lviolet, "rgba(90,62,142,.12)", 0.5),
  fg(g, t, lt, u) {
    cam2(g, drift(u, 1.0, 1.1, 0, 0, 0, 0.03), () => {
      for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + i * Math.PI / 3 + lt * 0.15, k = ew(t, s8.six + 0.05 + i * 0.1, s8.six + 0.35 + i * 0.1, E.outBack), r = 360 * E.o3(k); agentBadge(g, i, 960 + Math.cos(a) * r * 1.45, 520 + Math.sin(a) * r, 0.95 * k); }
      const kc = ew(t, s8.language, s8.language + 0.25, E.outBack); withT(g, 960, 520, 0, kc, () => { card(g, -170, -70, 340, 140, { fill: C.card, sh: 10 }); text(g, "LANGUAGE", 0, 4, 46, { color: C.violet }); });
    });
  },
});
for (let i = 0; i < 6; i++) cue(s8.six + 0.05 + i * 0.1, "pop", 0.45); cue(s8.language, "thump", 0.5);
// one beat per agent: a vignette plus the agent card stamping in on the left
function agentCard(g, t, i, t0) { const k = ew(t, t0, t0 + 0.22, E.outBack); withT(g, 300, 200, -0.05, k, () => { card(g, -250, -90, 500, 180, { fill: ACOL[i], sh: 10 }); icon(g, AGENTS[i][1], -170, 0, 90); text(g, AGENTS[i][0], 40, -22, 46, { maxW: 300 }); text(g, `AGENT ${i + 1} OF 6`, 40, 36, 24, { color: C.violet }); }); }
shot(s8.reading, s8.interviewing, {
  tin: "whip", bg: bgPaper(C.paper), cap: true,
  fg(g, t, lt, u) {
    cam2(g, drift(u, 1.0, 1.12, 0, 0, 0.02, 0), () => { pahani(g, 520, 300, 1000, 640, { hl: Math.min(3, Math.floor(prog(t, s8.reading, s8.interviewing) * 5)), hlk: 1, hlColor: C.lviolet }); const ey = 300 + 160 + prog(t, s8.reading, s8.interviewing) * 440; withT(g, 1640, ey, 0, 1.4, () => { card(g, -70, -50, 140, 100, { fill: C.card, sh: 6, r: 50 }); icon(g, "eye", 0, 0, 90, { color: C.violet }); }); });
    agentCard(g, t, 0, s8.reading);
  },
});
cue(s8.reading, "slap", 0.6);
shot(s8.interviewing, s8.explaining, {
  gl(t, lt, u) { return { set: "village", cam: cam(E.out(u), [2.0, 1.3, 11], [2.8, 1.2, 10.2], [4.6, 1.1, 7.2], [4.8, 1.1, 7.2], 34, 30, -0.05, 0), cast: [["gowramma", 4.4, 7.2, 0.5, "sittalk", "happy", 0, null, 0.06], ["helper", 6.0, 7.3, -0.9, "sitphone", "neutral", 0, "phone", 0.06]] }; },
  fg(g, t, lt) { agentCard(g, t, 1, s8.interviewing); const k = ew(t, s8.kannada - 0.1, s8.kannada + 0.15, E.outBack); withT(g, 1350, 300, 0.03, k, () => { bubble(g, -420, -90, 840, 180, { fill: C.card, tail: "left", sh: 10 }); text(g, "ಪಹಣಿಯಲ್ಲಿ ಯಾರ ಹೆಸರಿದೆ?", 0, 6, 64, { f: FB, weight: "800", maxW: 780 }); }); },
});
cue(s8.interviewing, "cut", 0.5); cue(s8.kannada - 0.1, "pop", 0.5);
shot(s8.explaining, s8.asking, {
  tin: "whip",
  gl(t, lt, u) { return { set: "village", cam: cam(E.out(u), [24, 1.6, 13.5], [23.2, 1.5, 12.3], [21.8, 1.5, 9.2], [21.8, 1.5, 9.2], 32, 28, 0.05, 0), cast: [["mahesh", 21.8, 9.2, 0.25, "phone", "neutral", 0, "phone"]] }; },
  fg(g, t, lt) { agentCard(g, t, 2, s8.explaining); ["1  Collect the papers", "2  Interview the family", "3  File with the office"].forEach((s, i) => { const k = ew(t, s8.explaining + 0.3 + i * 0.2, s8.explaining + 0.5 + i * 0.2, E.outBack); withT(g, 1460, 520 + i * 120, 0, k, () => { card(g, -300, -46, 600, 92, { fill: i === 0 ? C.lgreen : C.card, sh: 6 }); text(g, s, -270, 4, 36, { align: "left", f: FB, weight: "700" }); if (i === 0) icon(g, "check", 240, 0, 50, { color: C.green }); }); }); },
});
[0, 1, 2].forEach((i) => cue(s8.explaining + 0.3 + i * 0.2, "pop", 0.45));
shot(s8.asking, s8.reading2, {
  tin: "whip",
  gl(t, lt, u) { return { set: "flat", cam: cam(E.out(u), [196.5, 1.5, 6.0], [197.3, 1.55, 5.0], [198.6, 1.4, 1.8], [198.6, 1.5, 1.8], 34, 30, -0.06, 0), cast: [["lakshmi", 198.6, 1.8, -0.3, "phone", "neutral", 0, "phone"]] }; },
  fg(g, t, lt) { agentCard(g, t, 3, s8.asking); const k = ew(t, s8.coheirs - 0.1, s8.coheirs + 0.15, E.outBack); withT(g, 1440, 330, 0.03, k, () => { card(g, -330, -90, 660, 180, { fill: C.card, sh: 10 }); icon(g, "chat", -250, 0, 80); text(g, "Do you agree", -180, -24, 38, { align: "left", f: FB, weight: "800" }); text(g, "to the family's plan?", -180, 30, 38, { align: "left", f: FB, weight: "800" }); }); },
});
cue(s8.coheirs - 0.1, "chime", 0.5);
shot(s8.reading2, s8.and, {
  tin: "whip", sim: "SIMULATED OFFICE", bg: bgDots(C.lred, "rgba(200,50,30,.08)", 70),
  fg(g, t, lt, u) {
    cam2(g, drift(u, 1.0, 1.1, 0, 0, -0.02, 0), () => withT(g, 1100, 560, 0.04, ew(t, s8.reading2, s8.reading2 + 0.25, E.out), () => { card(g, -400, -360, 800, 720, { fill: C.card, sh: 14 }); g.fillStyle = C.red; g.beginPath(); g.arc(0, -360, 22, 0, 7); g.fill(); text(g, "OFFICE NOTICE", 0, -280, 54); for (let r = 0; r < 6; r++) { g.fillStyle = "rgba(36,23,38,.2)"; g.fillRect(-320, -180 + r * 70, 640 - (r % 3) * 120, 20); } const sc = prog(t, s8.reading2 + 0.3, s8.notices + 0.4); g.fillStyle = C.green; g.globalAlpha = 0.8; g.fillRect(-396, -200 + sc * 520, 792, 10); g.globalAlpha = 1; if (t > s8.notices + 0.4) withT(g, 0, 300, -0.04, ew(t, s8.notices + 0.4, s8.notices + 0.6, E.outBack), () => chip(g, "→ NEXT STEP ADDED TO THE PLAN", 0, 0, { size: 30, fill: C.lgreen })); }));
    agentCard(g, t, 4, s8.reading2);
  },
});
cue(s8.reading2, "paper", 0.6); cue(s8.notices + 0.4, "pop", 0.5);
shot(s8.and, s8.they, {
  tin: "whip",
  gl(t, lt, u) { return { set: "field", golden: true, cam: cam(E.io(u), [FX - 6, 3, 30], [FX + 4, 8, 28], [FX, 0.5, 10], [FX, 0.5, 4], 44, 46, 0.06, -0.04), cast: [["maheshfield", FX, 16, 0.3, "point", "happy"]] }; },
  fg(g, t, lt) { agentCard(g, t, 5, s8.and); const k = ew(t, s8.value - 0.2, s8.value + 0.1, E.out); withT(g, 1300, 860, 0, 1, () => { card(g, -420, -70, 840, 140, { fill: C.card, sh: 10 }); text(g, "VALUE RANGE", -380, -30, 28, { align: "left", color: C.violet }); g.fillStyle = C.lgreen; rr(g, -380, 0, 760, 36, 18); g.fill(); g.fillStyle = C.green; rr(g, -380 + 200 * k, 0, 360 * k, 36, 18); g.fill(); }, k); },
});
cue(s8.and, "whoosh", 0.5);
shot(s8.they, s8.with, {
  tin: "flash", bg: bgPaper(C.lgreen),
  fg(g, t, lt, u) {
    cam2(g, drift(u, 1.04, 1.0, 0, 0, 0.01, 0), () => {
      withT(g, 960, 470, 0, 1, () => { card(g, -660, -360, 1320, 760, { fill: C.card, sh: 14 }); g.fillStyle = C.ink; rr(g, -780, 380, 1560, 60, 20); g.fill(); text(g, "THIS LAPTOP", 0, -300, 36, { color: C.violet }); for (let i = 0; i < 6; i++) agentBadge(g, i, -500 + i * 200, -60, 0.6); });
      const st = stampAnim(t, s8.locally); if (st.on) stampMark(g, "RUNS LOCALLY TODAY", 960, 690, { sc: st.sc, color: C.green, rot: -0.04, size: 70, h: 120 });
    });
  },
});
hit(s8.locally + 0.16, 0.6, "stamp", 0.7);
shot(s8.with, s8.while, {
  bg: bgDots(C.lviolet, "rgba(90,62,142,.12)", 60),
  fg(g, t, lt, u) {
    const k = ew(t, s8.with, s8.plug + 0.2, E.io);
    cam2(g, drift(u, 1.0, 1.08), () => {
      withT(g, 1240, 520, 0, 1, () => { card(g, -260, -200, 520, 400, { fill: C.card, sh: 12 }); text(g, "LYZR", 0, -120, 64, { color: C.violet }); g.fillStyle = C.ink; rr(g, -70, -40, 140, 140, 20); g.fill(); g.fillStyle = C.card; g.fillRect(-36, 0, 18, 50); g.fillRect(18, 0, 18, 50); });
      withT(g, lerp(250, 900, k), 580, Math.PI / 2, 2.6, () => icon(g, "plug", 0, 0, 140));
      withT(g, 960, 880, 0, ew(t, s8.plug, s8.plug + 0.25, E.outBack), () => { card(g, -560, -60, 1120, 120, { fill: C.card, sh: 8 }); text(g, "THE PLUG-IN PATH · NOT RUN LIVE YET", 0, 4, 46, { color: C.violet }); });
    });
  },
});
cue(s8.plug - 0.05, "click", 0.8);
// the split: language agents on one side, plain code on the other
shot(s8.while, T("Lakshmi", 108), {
  tin: "whip", cap: true, cuts: [[s8.check - 0.4, 1390, 430, 1.55, -0.02], [s8.file, 1390, 560, 1.9, 0.02], [s8.plain - 0.3, 1390, 790, 1.3, -0.01]],
  bg(g, t) { paperBG(g, C.lviolet); const k = ew(t, s8.while, s8.while + 0.4, E.out); g.fillStyle = C.lgreen; g.fillRect(lerp(1920, 860, k), 0, 1200, 1080); g.fillStyle = C.ink; g.fillRect(lerp(1920, 860, k) - 6, 0, 12, 1080); },
  fg(g, t, lt, u) {
    cam2(g, drift(u, 1.0, 1.05), () => {
      for (let i = 0; i < 6; i++) agentBadge(g, i, 210 + (i % 2) * 300, 250 + Math.floor(i / 2) * 290, 0.62);
      text(g, "AI: LANGUAGE ONLY", 430, 1000, 40, { color: C.violet }); withT(g, 1390, 70, 0, ew(t, s8.while + 0.2, s8.while + 0.45, E.outBack), () => text(g, "NO AI ON THIS SIDE", 0, 0, 44, { color: C.green }));
      const items = [["EVERY SHARE", s8.share], ["EVERY CHECK", s8.check], ["THE FILE ITSELF", s8.file], ["THE CASE PLAN", s8.itself + 0.15], ["THE VALUE RANGE", s8.itself + 0.3]];
      items.forEach(([l, t0], i) => { const k = ew(t, t0 - 0.05, t0 + 0.2, E.outBack); withT(g, 1390, 190 + i * 130, 0, k, () => { card(g, -400, -50, 800, 100, { fill: C.card, sh: 8 }); text(g, l, -360, 4, 46, { align: "left" }); icon(g, "lock", 330, 0, 60); }); });
      const st = stampAnim(t, s8.plain); if (st.on) stampMark(g, "PLAIN CODE · NO AI", 1390, 900, { sc: st.sc, color: C.green, rot: -0.05, size: 64, h: 120 });
    });
  },
});
cue(s8.while, "whoosh", 0.7); [s8.share, s8.check, s8.file, s8.itself + 0.15, s8.itself + 0.3].forEach((x) => cue(x, "pop", 0.5)); hit(s8.plain + 0.16, 0.8, "stamp", 0.8);

// =====================================================================================================
// SCENE 9 · THE OUTPUT  (108.2 - 123.4)
// =====================================================================================================
const s9 = { lakshmi: T("Lakshmi", 108), yes: T("yes", 109), voice: T("voice", 109.5), so: T("so", 110.5), bank: T("bank", 111), receives: T("receives", 111.3), one: T("one", 111.9), clean: T("clean", 112.3), with: T("with", 113.3), heir: T("heir", 113.9), tree: T("tree", 114.2), evidence: T("evidence", 115.1), cautious: T("cautious", 116.4), value: T("value", 117), range: T("range", 117.4), and: T("and", 118), mahesh: T("Mahesh", 118.3), walks: T("walks", 118.7), same: T("same", 119.8), counter: T("counter", 120.1), record: T("record", 121), trust: T("trust", 122.2) };
shot(s9.lakshmi, s9.so, {
  tin: "flash",
  gl(t, lt, u) { const c2 = t > s9.voice + 0.1; return { set: "flat", cam: c2 ? cam(E.out(prog(t, s9.voice + 0.1, s9.so)), [197.4, 1.5, 3.6], [197.7, 1.55, 3.3], [198.6, 1.65, 1.8], [198.6, 1.7, 1.8], 32, 28, -0.05, -0.02) : cam(E.out(u * 1.6), [200.8, 1.7, 5.6], [199.8, 1.75, 4.2], [198.6, 1.6, 1.8], [198.6, 1.7, 1.8], 36, 30, 0.04, 0), cast: [["lakshmi", 198.6, 1.8, c2 ? -0.5 : 0.35, "voice", "happy", 0, "phone"]] }; },
  fg(g, t, lt) {
    const k = ew(t, s9.lakshmi + 0.15, s9.lakshmi + 0.4, E.outBack);
    withT(g, 1360, 300, 0.02, k, () => { bubble(g, -400, -100, 800, 200, { fill: C.lgreen, tail: "left", sh: 10 }); g.fillStyle = C.green; g.beginPath(); g.arc(-300, 0, 50, 0, 7); g.fill(); g.fillStyle = C.card; g.beginPath(); g.moveTo(-318, -26); g.lineTo(-318, 26); g.lineTo(-276, 0); g.fill(); for (let i = 0; i < 26; i++) { const h = 16 + Math.abs(Math.sin(i * 1.7 + t * 9)) * 60 * (i / 26 < prog(t, s9.lakshmi + 0.4, s9.so) ? 1 : 0.4); g.fillStyle = C.ink; rr(g, -220 + i * 22, -h / 2, 12, h, 6); g.fill(); } });
    const st = stampAnim(t, s9.yes + 0.05); if (st.on) stampMark(g, "CONSENT ✓", 1420, 560, { sc: st.sc, color: C.green, rot: -0.1, size: 70, h: 120, sub: "VOICE NOTE, SAVED TO THE CASE" });
  },
});
cue(s9.lakshmi + 0.2, "pop", 0.5); cue(s9.voice + 0.1, "cut", 0.4); hit(s9.yes + 0.2, 0.7, "stamp", 0.7);
shot(s9.so, s9.with, {
  tin: "whip", sim: "SIMULATED BANK", cuts: [[s9.clean, 1300, 560, 1.3, 0.02]], bg: bgBurst(C.lgold, "rgba(233,167,27,.25)", 0.4),
  fg(g, t, lt, u) {
    cam2(g, drift(u, 1.0, 1.08, 0, 0, -0.01, 0.01), () => {
      const k = ew(t, s9.so, s9.receives + 0.3, E.out);
      withT(g, lerp(-200, 640, k), lerp(800, 500, k), lerp(-0.6, -0.04, k), 1, () => photo(g, img.ready, -560, -315, 1120, 630, null));
      if (k > 0.5) tag(g, "THE REAL VAMSHA APP · A SYNTHETIC CASE", 90, 860, { size: 22, fill: C.green });
      withT(g, 1560, 500, 0, ew(t, s9.bank - 0.1, s9.bank + 0.2, E.outBack), () => { card(g, -230, -220, 460, 440, { fill: C.card, sh: 12 }); icon(g, "bank", 0, -70, 160); text(g, "THE BANK", 0, 90, 44); });
      const kf = ew(t, s9.one, s9.clean + 0.3, E.io); if (kf > 0 && kf < 1) withT(g, lerp(900, 1560, kf), 500 - Math.sin(kf * Math.PI) * 260, kf * 6, 1, () => icon(g, "file", 0, 0, 180));
      if (t > s9.clean + 0.3) withT(g, 1560, 800, -0.05, ew(t, s9.clean + 0.3, s9.clean + 0.5, E.outBack), () => chip(g, "1 CLEAN FILE", 0, 0, { size: 44, fill: C.lgreen, color: C.green }));
    });
  },
});
cue(s9.so, "whoosh", 0.6); cue(s9.one, "whoosh", 0.5); hit(s9.clean + 0.3, 0.5, "thump", 0.6);
shot(s9.with, s9.evidence, {
  tin: "whip", bg: bgPaper(C.lgreen),
  fg(g, t, lt, u) { cam2(g, drift(u, 1.0, 1.08), () => { text(g, "THE HEIR TREE", 960, 120, 60); familyTree(g, t, s9.with + 0.05, 960, 560, 1.15, { names: HEIRS, shares: ["1/5", "1/5", "1/5", "1/5", "1/5"] }); }); },
});
for (let i = 0; i < 6; i++) cue(s9.with + 0.05 + i * 0.12 + 0.1, "pop", 0.4);
shot(s9.evidence, s9.cautious, {
  tin: "whip", bg: bgDots(C.sky, "rgba(36,23,38,.08)", 70),
  fg(g, t, lt, u) {
    cam2(g, drift(u, 1.0, 1.1), () => {
      text(g, "THE EVIDENCE", 960, 150, 60);
      [["KHATEDAR: RAMAIAH", "PAHANI · LINE 3"], ["DIED", "DEATH CERTIFICATE"], ["5 HEIRS", "FAMILY TREE CERT."], ["SURVEY NO 123/2", "MUTATION EXTRACT"]].forEach(([a, b], i) => { const k = ew(t, s9.evidence + i * 0.14, s9.evidence + 0.22 + i * 0.14, E.outBack); withT(g, 520 + (i % 2) * 880, 380 + Math.floor(i / 2) * 300, (i % 2 ? 1 : -1) * 0.03, k, () => { card(g, -400, -110, 800, 220, { fill: C.card, sh: 10 }); text(g, a, -360, -30, 48, { align: "left", maxW: 720 }); chip(g, "↳ " + b, -360 + measure(g, "↳ " + b, 26) / 2 + 26, 50, { size: 26, fill: C.gold, sh: 4 }); }); });
    });
  },
});
for (let i = 0; i < 4; i++) cue(s9.evidence + i * 0.14, "pop", 0.45);
shot(s9.cautious, s9.and, {
  bg: bgPaper(C.lgold),
  fg(g, t, lt, u) {
    cam2(g, drift(u, 1.0, 1.08, 0, 0, 0.01, -0.01), () => {
      text(g, "A CAUTIOUS VALUE RANGE", 960, 260, 80);
      const k = ew(t, s9.value - 0.1, s9.range + 0.3, E.io);
      withT(g, 960, 560, 0, 1, () => { card(g, -700, -120, 1400, 240, { fill: C.card, sh: 12 }); g.fillStyle = C.lgreen; rr(g, -620, -20, 1240, 50, 25); g.fill(); g.fillStyle = C.green; rr(g, -620 + 400 * k, -20, 1240 - 800 * k + 0.1, 50, 25); g.fill(); [["LOW", -620 + 400 * k], ["HIGH", 620 - 400 * k]].forEach(([l, x]) => { g.fillStyle = C.ink; g.beginPath(); g.moveTo(x, -40); g.lineTo(x - 20, -80); g.lineTo(x + 20, -80); g.fill(); text(g, l, x, 80, 34); }); });
      tag(g, "WORKED OUT IN PLAIN CODE", 960, 760, { size: 26, fill: C.green, align: "center" });
    });
  },
});
cue(s9.value, "swipe", 0.5);
// match cut: the same bank, the same counter, now with the file
shot(s9.and, s9.counter, {
  tin: "whip", sim: "SIMULATED BANK",
  gl(t, lt, u) { const z = lerp(9, 4.6, E.io(u)); return { set: "bank", cam: cam(E.out(u), [104.5, 2.6, 12.5], [102.6, 2.0, 10.0], [99, 1.6, 4], [97.6, 1.3, 3], 46, 40, 0.1, 0), cast: [["mahesh", 97.4, z, Math.PI, "walkpaper", "happy", 0, "file"], ["officer", BANKO[0], BANKO[1], 0, "idle", "neutral"]] }; },
  fg(g, t) { const k = ew(t, s9.same, s9.same + 0.25, E.outBack); withT(g, 960, 150, 0, k, () => chip(g, "THE SAME COUNTER", 0, 0, { size: 36, fill: C.sky })); },
});
shot(s9.counter, s9.record, {
  sim: "SIMULATED BANK",
  gl(t, lt, u) { return { set: "bank", cam: shakeCam(cam(E.out(u), [97.6, 1.55, 4.6], [97.6, 1.5, 4.2], [97.6, 1.2, 0.6], [97.6, 1.25, 0.6], 50, 46), t, 0.01), cast: [["officer", 97.6, 0.9, 0, t > s9.counter + 0.5 ? "nod" : "idle", "happy"]] }; },
  fg(g, t) { const k = ew(t, s9.counter, s9.counter + 0.45, E.out), y = lerp(1000, 720, k), sc = lerp(1.1, 0.7, k); withT(g, 960, y, -0.03, sc, () => { card(g, -420, -260, 840, 520, { fill: C.gold, sh: 12 }); text(g, "VERIFIED CASE FILE", 0, -170, 50); text(g, "heir tree · evidence · value range", 0, -90, 36, { f: FB, weight: "700" }); familyTree(g, 99, 0, 0, 120, 0.5, { names: HEIRS, shares: ["1/5", "1/5", "1/5", "1/5", "1/5"] }); }); povArm(g, 640 - k * 40, y + 180 * sc + 60, { side: -1, rot: 0.6, sc: sc + 0.3 }); povArm(g, 1280 + k * 40, y + 180 * sc + 60, { side: 1, rot: -0.6, sc: sc + 0.3 }); },
});
cue(s9.counter, "paper", 0.8);
shot(s9.record, T("Next", 123), {
  sim: "SIMULATED BANK",
  gl(t, lt, u) { const late = t > s9.trust + 0.3; return late ? { set: "bank", cam: cam(E.out(prog(t, s9.trust + 0.3, T("Next", 123))), [100.5, 1.8, 7.8], [99.5, 1.9, 7.0], [97.6, 1.4, 2.4], [97.6, 1.5, 2.4], 40, 36, -0.05, 0), cast: [["mahesh", BANKM[0], BANKM[1], 0.3, "cheer", "happy"], ["officer", BANKO[0], BANKO[1], 0.2, "present", "happy"]] } : { set: "bank", blur: 3, cam: cam(u, [97.6, 1.55, 4.3], [97.6, 1.6, 4.1], [97.6, 1.2, 0.6], [97.6, 1.3, 0.6], 46), cast: [["officer", 97.6, 0.9, 0, "stamp", "happy", prog(t, s9.record, s9.trust)]] }; },
  fg(g, t) {
    if (t > s9.trust + 0.3) { const k = ew(t, s9.trust + 0.4, s9.trust + 0.65, E.outBack); withT(g, 960, 860, -0.03, k, () => chip(g, "A RECORD THE BANK CAN TRUST", 0, 0, { size: 44, fill: C.lgreen, color: C.green })); return; }
    const land = s9.trust - 0.2, desc = prog(t, s9.record, land);
    withT(g, 960, 720, -0.03, 0.7, () => { card(g, -420, -260, 840, 520, { fill: C.gold, sh: 12 }); text(g, "VERIFIED CASE FILE", 0, -170, 50); });
    if (t < land) stampTool(g, 960, 640 - (1 - E.in(desc)) * 300, logz(3, E.in(desc)) * 1.0, C.green);
    else { stampMark(g, "VERIFIED", 960, 700, { sc: 1 + 0.08 * Math.exp(-(t - land) * 10) * Math.cos((t - land) * 40), color: C.green, rot: -0.1, size: 120, h: 180 }); splat(g, 960, 700, prog(t, land, land + 0.6), C.green, 33, 600, 30); }
  },
});
cue(s9.record - 0.1, "riser", 0.6, { dur: 1.0 }); hit(s9.trust - 0.2, 1.5, "stamp", 1.2); cue(s9.trust - 0.2, "boom", 0.8); cue(s9.trust + 0.4, "chime", 0.6);

// =====================================================================================================
// SCENE 10 · WHAT COMES NEXT  (123.4 - 138.6)
// =====================================================================================================
const s10 = { next: T("Next", 123), live: T("live", 124), real: T("real", 125), speech: T("speech", 126), reader: T("reader", 127), measured: T("measured", 127.5), consented: T("consented", 128.6), branch: T("branch", 130.3), verdict: T("verdict", 131.3), file: T("file", 132.3), then: T("then", 133.1), pilot: T("pilot", 133.6), district: T("district", 134.4), through: T("through", 135.1), centres: T("centres", 135.9), already: T("already", 137) };
const ROAD = [["LIVE AGENTS + REAL KANNADA SPEECH", "mic"], ["READER MEASURED ON REAL, CONSENTED RECORDS", "eye"], ["A BRANCH MANAGER'S VERDICT ON THE FILE", "bank"], ["A PILOT IN ONE DISTRICT", "people"]];
const RT = [s10.next, s10.reader - 0.3, s10.branch - 0.2, s10.then - 0.1];
// the road ahead: a paper-cut landscape in three parallax planes; the camera trucks along it the whole scene
const RK = [[123.2, -0.35], [RT[1] + 0.35, 1], [RT[2] + 0.35, 2], [RT[3] + 0.35, 3], [138.7, 3.7]];
function roadFocus(t) { for (let i = 0; i < RK.length - 1; i++) { const [t0, v0] = RK[i], [t1, v1] = RK[i + 1]; if (t <= t1) { const u = clamp((t - t0) / (t1 - t0)); return lerp(v0, v1, 0.75 * E.io(u) + 0.25 * u); } } return RK[RK.length - 1][1]; }
function roadmap(g, t) {
  const focus = roadFocus(t), X = (i) => 400 + i * 900, Y = (i) => 600 + (i % 2 ? -70 : 70), cx = 400 + focus * 900;
  // far hills, mid palms, road, near grass
  g.save(); g.translate(-cx * 0.25, 0); for (let k = -1; k < 6; k++) { g.fillStyle = "#A9C9CB"; g.beginPath(); g.ellipse(k * 700 + 200, 520, 420, 160, 0, Math.PI, 0); g.fill(); } g.restore();
  g.save(); g.translate(-cx * 0.55, 0); for (let k = -1; k < 12; k++) { const x = k * 420 + 100; g.fillStyle = "#86B693"; g.beginPath(); g.ellipse(x, 560, 260, 90, 0, Math.PI, 0); g.fill(); g.strokeStyle = "#6a5640"; g.lineWidth = 8; g.beginPath(); g.moveTo(x + 120, 560); g.quadraticCurveTo(x + 130, 440, x + 126, 360); g.stroke(); for (let q = 0; q < 6; q++) { const a = -Math.PI + q * Math.PI / 5; g.strokeStyle = q % 2 ? "#3f7a3a" : "#4d8a42"; g.lineWidth = 10; g.beginPath(); g.moveTo(x + 126, 360); g.quadraticCurveTo(x + 126 + Math.cos(a) * 50, 360 + Math.sin(a) * 40 - 10, x + 126 + Math.cos(a) * 80, 360 + Math.sin(a) * 20 + 40); g.stroke(); } } g.restore();
  g.fillStyle = "#CFE4BF"; g.fillRect(0, 600, 1920, 480);
  g.save(); g.translate(960 - cx, 0);
  g.strokeStyle = C.ink; g.lineWidth = 130; g.lineCap = "round"; g.lineJoin = "round"; g.beginPath(); g.moveTo(-900, 800); for (let i = 0; i <= 4; i++) g.lineTo(X(i), Y(i) + 200); g.stroke(); g.strokeStyle = "#c4beb0"; g.lineWidth = 112; g.stroke(); g.setLineDash([46, 40]); g.lineDashOffset = -t * 60; g.strokeStyle = C.card; g.lineWidth = 9; g.stroke(); g.setLineDash([]);
  ROAD.forEach(([l, ic], i) => { const k = ew(t, RT[i], RT[i] + 0.3, E.outBack); g.strokeStyle = C.ink; g.lineWidth = 8; g.beginPath(); g.moveTo(X(i), Y(i) + 200); g.lineTo(X(i), Y(i) + 40); g.stroke(); withT(g, X(i), Y(i) - 110, (i % 2 ? 1 : -1) * 0.03 * (1 - k), 1.25 * k, () => { card(g, -300, -170, 600, 300, { fill: [C.lviolet, C.sky, C.lgold, C.lgreen][i], sh: 12 }); text(g, `NEXT · ${i + 1}`, -260, -126, 26, { align: "left", color: C.violet }); icon(g, ic, -200, 10, 120); const words = l.split(" "); let line = "", lines = []; words.forEach((w) => { if ((line + " " + w).length > 16) { lines.push(line); line = w; } else line = line ? line + " " + w : w; }); lines.push(line); lines.forEach((s2, j) => text(g, s2, -110, -30 + j * 50 - (lines.length - 1) * 18, 40, { align: "left", maxW: 390 })); }); g.fillStyle = C.ink; g.beginPath(); g.arc(X(i), Y(i) + 200, 26, 0, 7); g.fill(); g.fillStyle = C.gold; g.beginPath(); g.arc(X(i), Y(i) + 200, 16, 0, 7); g.fill(); });
  // a little bus travelling the road, leading the camera
  const bx = cx + 120 + Math.sin(t * 3) * 10, seg = clamp(Math.floor((bx - 400) / 900), -1, 3), f2 = ((bx - 400) / 900) - seg, by = lerp(Y(Math.max(0, seg)), Y(Math.min(4, seg + 1)), clamp(f2)) + 190;
  withT(g, bx, by - 30 + Math.abs(Math.sin(t * 12)) * -4, 0, 1, () => { card(g, -70, -40, 140, 70, { fill: C.red, sh: 0, r: 14 }); g.fillStyle = C.card; [-44, -8, 28].forEach((x) => g.fillRect(x, -28, 26, 22)); g.fillStyle = C.ink; [-40, 40].forEach((x) => { g.beginPath(); g.arc(x, 32, 14, 0, 7); g.fill(); }); });
  g.restore();
  g.save(); g.translate(-cx * 1.6, 0); for (let k = 0; k < 40; k++) { const x = k * 260 + 60; g.fillStyle = k % 2 ? "#5f9a3c" : "#4d8a42"; g.beginPath(); g.moveTo(x - 30, 1090); g.lineTo(x - 6, 990 - (k % 3) * 20); g.lineTo(x + 4, 1090); g.moveTo(x, 1090); g.lineTo(x + 20, 1000 - (k % 4) * 15); g.lineTo(x + 36, 1090); g.fill(); } g.restore();
}
shot(s10.next, s10.reader - 0.3, {
  tin: "flash", bg: bgPaper(C.sky),
  fg(g, t, lt, u) { cam2(g, drift(u, 1.06, 1.0), () => roadmap(g, t)); withT(g, 960, lerp(150, -200, ew(lt, 1.6, 2.1, E.in)), 0, 1, () => slamWord(g, "WHAT'S NEXT", 0, 0, 110, lt, { color: C.card, sw: 14, stroke: C.ink, drop: 8 })); },
});
cue(s10.next, "pop", 0.6); hit(s10.speech, 0.3, "thump", 0.5);
shot(s10.real + 0.3, s10.reader - 0.3, {
  tin: "whip",
  gl(t, lt, u) { return { set: "village", cam: cam(E.out(u), [6.6, 1.2, 10.0], [6.0, 1.15, 9.3], [4.4, 1.15, 7.2], [4.5, 1.1, 7.2], 34, 28, -0.06, 0), cast: [["gowramma", 4.4, 7.2, 0.5, "sittalk", "happy", 0, null, 0.06], ["helper", 3.2, 7.0, 1.0, "sitphone", "happy", 0, "phone", 0.06]] }; },
  fg(g, t, lt) { withT(g, 1380, 300, 0.02, ew(lt, 0.05, 0.3, E.outBack), () => { bubble(g, -380, -90, 760, 180, { fill: C.lgreen, tail: "left", sh: 10 }); icon(g, "mic", -300, 0, 90, { fill: C.card }); for (let i = 0; i < 22; i++) { const h = 14 + Math.abs(Math.sin(i * 1.3 + t * 10)) * 70; g.fillStyle = C.ink; rr(g, -220 + i * 26, -h / 2, 14, h, 7); g.fill(); } }); withT(g, 1380, 450, 0, ew(lt, 0.2, 0.45, E.outBack), () => tag(g, "PLANNED · REAL KANNADA SPEECH", 0, 0, { size: 24, fill: C.violet, align: "center" })); },
});
shot(s10.reader - 0.3, s10.consented, {
  bg: bgPaper(C.sky),
  fg(g, t, lt, u) { cam2(g, drift(u, 1.0, 1.05), () => roadmap(g, t)); },
});
cue(s10.reader - 0.3, "whoosh", 0.6);
shot(s10.consented, s10.branch - 0.2, {
  tin: "whip", bg: bgPaper(C.paper),
  fg(g, t, lt, u) { cam2(g, drift(u, 1.0, 1.12, 0, 0, 0.02, -0.01), () => { pahani(g, 360, 240, 1200, 640, { hl: 2, hlk: 1, hlColor: C.sky }); const st = stampAnim(t, s10.consented + 0.25); if (st.on) stampMark(g, "CONSENT GIVEN", 1380, 300, { sc: st.sc, color: C.green, rot: 0.12, size: 56, h: 100 }); }); tag(g, "PLANNED: REAL RECORDS ONLY WITH CONSENT", 960, 960, { size: 26, align: "center", fill: C.violet }); },
});
hit(s10.consented + 0.41, 0.5, "stamp", 0.6);
shot(s10.branch - 0.2, s10.verdict, {
  bg: bgPaper(C.sky),
  fg(g, t, lt, u) { cam2(g, drift(u, 1.0, 1.05), () => roadmap(g, t)); },
});
cue(s10.branch - 0.2, "whoosh", 0.6);
shot(s10.verdict, s10.then - 0.1, {
  tin: "whip",
  gl(t, lt, u) { return { set: "bank", cam: cam(E.out(u), [99.8, 1.5, 4.2], [98.9, 1.6, 3.3], [97.6, 1.45, 0.8], [97.6, 1.5, 0.8], 34, 30, 0.06, 0), cast: [["officer", 97.6, 0.8, 0.2, "nod", "neutral"]], file: [97.2, 0.8, 1.6] }; },
  fg(g, t) { const k = ew(t, s10.verdict, s10.verdict + 0.25, E.outBack); withT(g, 1460, 830, 0.03, k, () => { card(g, -320, -80, 640, 160, { fill: C.card }); text(g, "BRANCH MANAGER", -280, -18, 46, { align: "left" }); text(g, "WOULD YOU LEND ON THIS FILE?", -280, 40, 26, { align: "left", color: C.violet }); }); },
});
cue(s10.verdict, "cut", 0.5);
shot(s10.then - 0.1, s10.through, {
  bg: bgPaper(C.sky),
  fg(g, t, lt, u) { cam2(g, drift(u, 1.0, 1.06), () => roadmap(g, t)); const k = ew(t, s10.district, s10.district + 0.25, E.outBack); withT(g, 960, 960, 0, k, () => chip(g, "ONE DISTRICT FIRST", 0, 0, { size: 36, fill: C.gold })); },
});
cue(s10.then - 0.1, "whoosh", 0.6); cue(s10.district, "pop", 0.5);
shot(s10.centres + 0.5, T("Each", 138), {
  gl(t, lt, u) { const x = lerp(1.6, 3.4, E.io(u)); return { set: "village", cam: cam(E.out(u), [5.0, 0.7, 10.5], [5.6, 1.6, 12.5], [5.4, 1.5, 7.5], [5.2, 1.9, 7], 40, 44, 0.08, -0.02), cast: [["gowramma", x, 8.2, 1.2, "walk", "happy"], ["mahesh", x - 1.1, 8.8, 1.2, "walk", "happy"], ["helper", 6.4, 7.3, -0.4, "wave", "happy"]] }; },
  fg(g, t) { withT(g, 960, 150, 0, 1, () => chip(g, "THROUGH CENTRES LIKE THE JanAI CAFÉ", 0, 0, { size: 36, fill: C.gold })); },
});
cue(s10.centres + 0.5, "cut", 0.5);
shot(s10.through, T("Each", 138), {
  tin: "whip",
  gl(t, lt, u) { const x = lerp(-2, 4.2, E.io(u)); return { set: "village", cam: cam(E.io(u), [9, 6, 20], [7.5, 2.2, 13.5], [5.2, 2, 5], [5.2, 1.6, 7], 40, 36, 0.05, 0), cast: [["gowramma", x, 8.2, 1.2, "walk", "happy"], ["mahesh", x - 1.1, 8.8, 1.2, "walk", "happy"], ["helper", 6.4, 7.3, -0.4, "wave", "happy"], ["lakshmi0", 9.5, 9, -1.4, "walk", "happy"]] }; },
  fg(g, t) { const k = ew(t, s10.centres, s10.centres + 0.25, E.outBack); withT(g, 960, 150, 0, k, () => chip(g, "THROUGH CENTRES LIKE THE JanAI CAFÉ", 0, 0, { size: 36, fill: C.gold })); },
});

// =====================================================================================================
// SCENE 11 · SCALE AND BUSINESS  (138.6 - 152.9)
// =====================================================================================================
const s11 = { each: T("Each", 138), under: T("under", 139.5), ms: T("millisecond", 140), and: T("and", 141), new: T("new", 141.5), state: T("state", 141.8), rule: T("rule", 143.5), lender: T("lender", 144.3), pays: T("pays", 144.9), verified: T("verified", 145.8), because: T("because", 147), bad: T("bad", 147.7), wastes: T("wastes", 148.3), time: T("time", 149.1), while: T("while", 149.7), families: T("families", 150.1), little: T("little", 150.9), nothing: T("nothing", 151.5) };
shot(s11.each, s11.and, {
  tin: "flash", bg: bgBurst(C.lgreen, "rgba(47,107,58,.14)", 0.8),
  fg(g, t, lt, u) {
    cam2(g, drift(u, 1.0, 1.1, 0, 0, -0.02, 0.01), () => {
      withT(g, 600, 520, 0, ew(t, s11.each, s11.each + 0.25, E.outBack), () => { icon(g, "clock", 0, 0, 520); g.strokeStyle = C.red; g.lineWidth = 14; g.lineCap = "round"; const a = t * 22; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 190, Math.sin(a) * 190); g.stroke(); });
      withT(g, 1340, 440, 0, 1, () => { reels(g, "0.7", -40, 0, 260, t, [s11.under, s11.under + 0.1, s11.under + 0.2], { color: C.ink }); text(g, "ms", 270, 40, 100, { align: "left" }); text(g, "MEDIAN CHECK TIME", 0, 170, 44, { color: C.green }); });
      withT(g, 1340, 820, 0, ew(t, s11.ms, s11.ms + 0.25, E.outBack), () => chip(g, "p95 · 2.5 ms", 0, 0, { size: 44, fill: C.card }));
    });
  },
});
cue(s11.under, "tick", 0.5, { f: 900 }); cue(s11.under + 0.1, "tick", 0.5, { f: 1000 }); hit(s11.under + 0.2, 0.4, "thump", 0.5); cue(s11.ms, "pop", 0.5);
shot(s11.and, s11.lender - 0.25, {
  tin: "whip", bg: bgDots(C.lviolet, "rgba(90,62,142,.12)", 70), cuts: [[s11.rule, 960, 380, 1.45, -0.02]],
  fg(g, t, lt, u) {
    const sw = ew(t, s11.state, s11.rule + 0.2, E.io);
    cam2(g, drift(u, 1.0, 1.08), () => {
      withT(g, 960, 760, 0, 1, () => { card(g, -520, -110, 1040, 220, { fill: C.green, sh: 12 }); text(g, "THE SAME VERIFIER", 0, -20, 60, { color: C.card }); text(g, "8 checks · plain code", 0, 50, 36, { color: C.lgreen, f: FB, weight: "700" }); });
      withT(g, lerp(960, -400, sw), 360, -0.03, 1, () => { card(g, -400, -130, 800, 260, { fill: C.card, sh: 12 }); text(g, "KARNATAKA", 0, -30, 70); text(g, "RULE SET", 0, 50, 44, { color: C.violet }); });
      withT(g, lerp(2400, 960, sw), 360, 0.03, 1, () => { card(g, -400, -130, 800, 260, { fill: C.lgold, sh: 12 }); text(g, "A NEW STATE", 0, -30, 70); text(g, "ITS OWN RULE SET", 0, 50, 44, { color: C.violet }); });
    });
  },
});
cue(s11.state, "whoosh", 0.6); hit(s11.rule + 0.2, 0.4, "slap", 0.5);
shot(s11.lender - 0.25, s11.because, {
  tin: "flash", sim: "SIMULATED LENDER", bg: bgBurst(C.lgold, "rgba(233,167,27,.28)", 0.5), cuts: [[s11.verified + 0.15, 960, 860, 1.45, 0]],
  fg(g, t, lt, u) {
    cam2(g, drift(u, 1.0, 1.08, 0, 0, 0.01, -0.01), () => {
      withT(g, 520, 480, 0, ew(t, s11.lender - 0.2, s11.lender + 0.1, E.outBack), () => { card(g, -300, -260, 600, 520, { fill: C.card, sh: 12 }); icon(g, "bank", 0, -80, 200); text(g, "THE LENDER PAYS", 0, 120, 46); });
      const kf = ew(t, s11.pays, s11.verified + 0.3, E.io); withT(g, lerp(760, 1340, kf), 480 - Math.sin(kf * Math.PI) * 160, 0, 1, () => icon(g, "coin", 0, 0, 160));
      withT(g, 1440, 480, 0, ew(t, s11.verified - 0.1, s11.verified + 0.2, E.outBack), () => { card(g, -280, -200, 560, 400, { fill: C.lgreen, sh: 12 }); icon(g, "file", 0, -50, 170); text(g, "PER VERIFIED FILE", 0, 120, 40, { color: C.green }); });
      withT(g, 960, 900, 0, ew(t, s11.verified + 0.2, s11.verified + 0.45, E.outBack), () => { card(g, -560, -80, 1120, 160, { fill: C.card, sh: 10 }); text(g, "e.g. Rs 300 per file", -510, -18, 52, { align: "left" }); tag(g, "ASSUMPTION", 510, -52, { size: 26, fill: C.red, align: "right" }); text(g, "to be priced with branch managers", -510, 44, 30, { align: "left", f: FB, weight: "700", color: C.violet }); });
    });
  },
});
cue(s11.pays, "coin", 0.7); hit(s11.verified + 0.25, 0.4, "thump", 0.5);
shot(s11.because, s11.while, {
  tin: "whip", bg: bgPaper(C.lred), cuts: [[s11.wastes, 1360, 640, 1.35, -0.03]],
  fg(g, t, lt, u) {
    cam2(g, drift(u, 1.0, 1.1, 0, 0, 0.02, -0.02), () => {
      for (let i = 0; i < 6; i++) { const fall = ew(t, s11.bad + 0.1 + i * 0.07, s11.bad + 0.6 + i * 0.07, E.in); withT(g, 640 + fall * (80 + i * 30), 860 - i * 90 + fall * 120 * i * 0.4, fall * (0.6 + i * 0.2) * (i % 2 ? 1 : -1), 1, () => { card(g, -200, -40, 400, 80, { fill: i % 2 ? C.card : C.lred, sh: 6 }); text(g, "BAD FILE", 0, 4, 36, { color: C.red }); }); }
      withT(g, 1360, 480, 0, 1, () => { icon(g, "clock", 0, 0, 420); g.strokeStyle = C.ink; g.lineWidth = 12; g.lineCap = "round"; const a = (t - s11.because) * 16; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 150, Math.sin(a) * 150); g.stroke(); });
      slamWord(g, "STAFF TIME, WASTED", 1360, 840, 72, t - s11.wastes, { color: C.card, sw: 12, stroke: C.ink, drop: 6 });
    });
  },
});
for (let i = 0; i < 6; i++) cue(s11.bad + 0.4 + i * 0.07, "tick", 0.3, { f: 300 + i * 30 }); hit(s11.wastes + 0.05, 0.5, "thump", 0.6);
shot(s11.little, T("Forty-eight", 152), {
  gl(t, lt, u) { return { set: "village", golden: true, cam: cam(E.out(u), [21.4, 1.3, 12.2], [21.9, 1.45, 11.3], [22.6, 1.7, 9.0], [22.6, 1.75, 9.0], 30, 26, 0.05, 0), cast: [["mahesh", 21.2, 9.3, 0.4, "cheer", "happy"], ["gowramma", 22.6, 9.0, 0.1, "nod", "happy"], ["lakshmi", 24.0, 9.3, -0.3, "wave", "happy"]] }; },
  fg(g, t) { withT(g, 960, 860, -0.02, 1, () => { card(g, -470, -80, 940, 160, { fill: C.card, sh: 12 }); text(g, "FAMILIES PAY LITTLE OR NOTHING", 0, 4, 52, { maxW: 880 }); }); },
});
cue(s11.little, "cut", 0.4);
shot(s11.while, T("Forty-eight", 152), {
  tin: "whip",
  gl(t, lt, u) { return { set: "village", golden: true, cam: cam(E.out(u), [26.5, 1.2, 16], [24.5, 1.4, 13.6], [22.4, 1.4, 9.2], [22.4, 1.5, 9.2], 38, 32, -0.06, 0), cast: [["mahesh", 21.2, 9.3, 0.2, "cheer", "happy"], ["gowramma", 22.6, 9.0, 0, "nod", "happy"], ["lakshmi", 24.0, 9.3, -0.2, "wave", "happy"]] }; },
  fg(g, t) { const k = ew(t, s11.little, s11.little + 0.25, E.outBack); withT(g, 960, 860, -0.02, k, () => { card(g, -470, -80, 940, 160, { fill: C.card, sh: 12 }); text(g, "FAMILIES PAY LITTLE OR NOTHING", 0, 4, 52, { maxW: 880 }); }); },
});
cue(s11.families, "chime", 0.4); cue(s11.little, "pop", 0.5);

// =====================================================================================================
// SCENE 12 · CLOSE  (152.9 - 170)
// =====================================================================================================
const s12 = { forty: T("Forty-eight", 152), families: T("families", 153.5), waiting: T("waiting", 154.5), record: T("record", 155.5), catch: T("catch", 156), vamsha: T("Vamsha", 156.5), gets: T("gets", 157), there: T("there", 157.7), in: T("in", 158.3), kannada: T("Kannada", 158.6), and: T("and", 159.5), never: T("never", 159.7), bank: T("bank", 160.6), file: T("file", 161.1), prove: T("prove", 162), try: T("Try", 162.5), one: T("one", 163.3), command: T("command", 163.6), or: T("or", 164.3), press: T("press", 164.6), check: T("Check", 165), stage: T("stage", 166) };
const LOCK2 = [s12.forty + 0.3, s12.forty + 0.38, s12.forty + 0.44, s12.forty + 0.5, s12.forty + 0.56, s12.forty + 0.62, T("lakh", 153)];
shot(s12.forty, s12.waiting, {
  tin: "flash", cap: false,
  gl(t, lt, u) { return { set: "dots", dots: 1, cam: cam(E.io(u), [-700 - 30, 70, 80], [-700 + 20, 60, 70], [-700, 0, 0], [-700, 0, 0], 44, 40, -0.05, 0.05) }; },
  fg(g, t, lt) { withT(g, 960, 440, 0, ew(t, s12.forty, s12.forty + 0.2, E.outBack), () => { card(g, -560, -150, 1120, 300, { fill: C.card, sh: 14, r: 18 }); reels(g, "48,00,000", 0, 6, 200, t, LOCK2, { spin: 26 }); }); slamWord(g, "FAMILIES ARE WAITING", 960, 700, 90, t - s12.families, { color: C.card, sw: 12, stroke: C.ink, drop: 8 }); },
});
LOCK2.forEach((x, i) => cue(x, "tick", 0.5, { f: 700 + i * 60 })); hit(LOCK2[6], 0.7, "thump", 0.7);
shot(s12.waiting, s12.vamsha, {
  tin: "whip", bg: bgPaper(C.paper),
  fg(g, t, lt, u) { cam2(g, drift(u, 1.0, 1.08, 0, 0, -0.02, 0.0), () => { const strike = ew(t, s12.record, s12.catch, E.io), nn = t > s12.catch + 0.15; pahani(g, 360, 200, 1200, 700, { hl: 2, hlk: 1, hlColor: nn ? C.lgreen : C.gold, name: nn ? "THE HEIRS, 1/5 EACH" : "RAMAIAH", strike: nn ? 0 : strike, nameColor: nn ? C.green : C.ink }); }); slamWord(g, "THE RECORD CATCHES UP", 960, 980, 72, t - s12.catch, { color: C.gold, sw: 12, stroke: C.ink, drop: 6 }); },
});
cue(s12.record, "swipe", 0.6); hit(s12.catch + 0.15, 0.5, "thump", 0.6);
shot(s12.vamsha, s12.and, {
  tin: "flash", cap: true,
  bg(g, t, lt) { paperBG(g, C.paper); const r = 2400 * E.o5(prog(lt, 0, 0.4)); g.fillStyle = C.green; g.beginPath(); g.arc(960, 540, r, 0, 7); g.fill(); burst(g, 960, 380, 22, 0, 1700, "rgba(207,228,191,.13)", t * 0.5, 0.5); },
  fg(g, t, lt, u) { cam2(g, drift(u, 1.0, 1.16, 0, 0, -0.02, 0.02), () => { const k = spring(lt, 15, 0.4); mark(g, 960 - 330 * k, 380, k); withT(g, 1400, 200, 0.06, ew(t, s12.gets, s12.gets + 0.25, E.outBack), () => chip(g, "GETS THEM THERE", 0, 0, { size: 40, fill: C.gold })); const kb = ew(t, s12.in, s12.in + 0.25, E.outBack); withT(g, 960, 720, -0.02, kb, () => { bubble(g, -520, -100, 1040, 200, { fill: C.card, sh: 12 }); text(g, "ಪಹಣಿಯಲ್ಲಿ ಯಾರ ಹೆಸರಿದೆ?", 0, 8, 84, { f: FB, weight: "800", maxW: 960 }); }); }); },
});
hit(s12.vamsha + 0.05, 0.6, "boom", 0.7); cue(s12.in, "pop", 0.6);
shot(s12.and, s12.try, {
  tin: "whip", cap: false, sim: "SIMULATED LENDER", bg: bgBurst(C.lgreen, "rgba(47,107,58,.14)", -0.5),
  fg(g, t, lt, u) {
    cam2(g, drift(u, 1.0, 1.08, 0, 0, 0.02, -0.01), () => {
      // the file slides toward the bank, hits a wall on "prove" and is thrown back
      const ki = ew(t, s12.and, s12.and + 0.25, E.outBack), go = ew(t, s12.and + 0.1, s12.prove, E.io), back = ew(t, s12.prove, s12.prove + 0.3, E.out);
      withT(g, 1460, 830, 0, ki, () => { card(g, -110, -110, 220, 220, { fill: C.card, sh: 10, r: 18 }); icon(g, "bank", 0, -14, 120, {}); text(g, "LENDER", 0, 78, 28, { color: C.ink }); });
      const wall = ew(t, s12.file, s12.file + 0.2, E.outBack);
      if (wall > 0) withT(g, 1250, 830, 0, wall, () => { card(g, -18, -140, 36, 280, { fill: C.red, sh: 6, r: 8 }); });
      const fx = lerp(420, 1150, go) - 420 * back, fr = Math.sin(t * 9) * 0.06 * (1 - back) - back * 0.4;
      withT(g, fx, 830 - 40 * Math.abs(Math.sin(go * Math.PI * 3)), fr, ki, () => { card(g, -95, -115, 190, 230, { fill: C.card, sh: 10, r: 14 }); icon(g, "file", 0, -10, 120, {}); text(g, "?", 62, -70, 70, { color: C.red }); });
      riseLine(g, ["NEVER", "SENDS", "A", "BANK"], 960, 270, 100, t, [s12.never, T("sends", 160), s12.bank - 0.1, s12.bank], { color: C.card, stroke: C.ink, sw: 12, drop: 7 });
      riseLine(g, ["A", "FILE", "IT", "CAN'T", "PROVE"], 960, 420, 100, t, [s12.file - 0.15, s12.file, T("it", 161.4), T("cannot", 161.6), s12.prove - 0.05], { color: C.card, stroke: C.ink, sw: 12, drop: 7, hi: { PROVE: C.gold } });
      const st = stampAnim(t, s12.prove); if (st.on) { stampMark(g, "PROVEN OR NOT SENT", 820, 640, { sc: st.sc * 0.85, color: C.green, rot: -0.06, size: 72, h: 120 }); splat(g, 820, 640, st.k, C.green, 44, 420); }
    });
  },
});
cue(s12.file, "slap", 0.6); cue(s12.and + 0.1, "swipe", 0.4);
hit(s12.prove + 0.16, 1.0, "stamp", 1.0);
shot(s12.try, s12.or, {
  tin: "flash", bg: bgDots(C.lgreen, "rgba(47,107,58,.14)", 70), cap: false,
  fg(g, t, lt, u) { cam2(g, { z: lerp(1.0, 1.1, E.io(u)), x: 0, y: 0, r: 0 }, () => terminal(g, t, s12.one - 0.2, 960, 480, 1.1, "npm run local", { done: s12.command + 0.4, label: "TRY IT · ONE COMMAND" })); riseLine(g, ["TRY", "IT", "WITH", "ONE", "COMMAND"], 960, 900, 80, t, [s12.try, T("it", 162.8), T("with", 163), s12.one, s12.command], { color: C.card, stroke: C.ink, sw: 12, drop: 6 }); },
});
for (let i = 0; i < 13; i++) cue(s12.one - 0.2 + i * 0.04, "key", 0.35);
shot(s12.or, T("stage", 165.5) + 0.7, {
  tin: "whip", bg: bgPaper(C.paper), cap: false,
  fg(g, t, lt, u) {
    const zk = E.io(prog(t, s12.press - 0.35, s12.check + 0.15)), zz = lerp(1, 1.9, zk);
    cam2(g, { z: zz * lerp(1.04, 1.0, u), x: zk * (340 - 588 * zz), y: zk * (-140 + 362 * zz), r: 0 }, () => {
      photo(g, img.heir, 260, 140, 1400, 788, null); tag(g, "THE REAL VAMSHA APP · A SYNTHETIC CASE", 260, 950, { size: 22, fill: C.green });
      // a cursor travels to the real CHECK EVERY STAGE button (top right of the screenshot) and presses it
      const bx = 260 + 1400 * (1472 / 1600), by = 140 + 788 * (43 / 900), k = ew(t, s12.press - 0.1, s12.check, E.io), press = pulse(t, s12.check + 0.05, 0.25);
      g.strokeStyle = C.gold; g.lineWidth = 10; g.globalAlpha = ew(t, s12.check, s12.check + 0.15); rr(g, bx - 190, by - 46, 380, 92, 46); g.stroke(); g.globalAlpha = 1;
      withT(g, lerp(1100, bx + 20, k), lerp(800, by + 20, k), -0.4, 1 - press * 0.2, () => { g.fillStyle = C.card; g.strokeStyle = C.ink; g.lineWidth = 6; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 90); g.lineTo(24, 66); g.lineTo(46, 108); g.lineTo(62, 100); g.lineTo(40, 58); g.lineTo(72, 58); g.closePath(); g.fill(); g.stroke(); });
      ring(g, bx, by, prog(t, s12.check + 0.05, s12.check + 0.6), C.gold, 40, 300, 12);
    });
    slamWord(g, "PRESS “CHECK EVERY STAGE”", 960, 1010, 60, t - s12.press, { color: C.card, sw: 10, stroke: C.ink, drop: 6 });
  },
});
cue(s12.check + 0.05, "click", 0.9); cue(s12.check + 0.1, "chime", 0.6);
// end card
shot(T("stage", 165.5) + 0.7, TL.duration + 0.01, {
  tin: "flash", cap: false,
  bg(g, t, lt) { paperBG(g, C.paper); const r = 2400 * E.o5(prog(lt, 0, 0.5)); g.fillStyle = C.green; g.beginPath(); g.arc(960, 540, r, 0, 7); g.fill(); burst(g, 960, 300, 26, 0, 1800, "rgba(207,228,191,.12)", t * 0.4, 0.5); },
  fg(g, t, lt, u) {
    cam2(g, { z: lerp(1.0, 1.1, E.soft(u)), x: 0, y: lerp(0, 20, u), r: lerp(-0.01, 0.01, u) }, () => {
      const k = spring(lt, 14, 0.45); mark(g, 960 - 330, 300, k);
      withT(g, 960, 560, 0, ew(lt, 0.25, 0.5, E.outBack), () => text(g, "Gets a dead man's land into his family's name,", 0, 0, 50, { color: C.card, f: FB, weight: "800" }));
      withT(g, 960, 630, 0, ew(lt, 0.4, 0.65, E.outBack), () => text(g, "in Kannada, and never sends a bank a file it can't prove.", 0, 0, 50, { color: C.card, f: FB, weight: "800" }));
      withT(g, 760, 800, -0.02, ew(lt, 0.6, 0.85, E.outBack), () => chip(g, "$ npm run local", 0, 0, { size: 40, fill: C.card }));
      withT(g, 1220, 800, 0.02, ew(lt, 0.75, 1.0, E.outBack), () => chip(g, "CHECK EVERY STAGE", 0, 0, { size: 36, fill: C.gold }));
      withT(g, 960, 960, 0, ew(lt, 1.0, 1.3), () => text(g, "TECH4BHARAT 2026 · SYNTHETIC FAMILY AND RECORDS · BANK, OFFICE AND LENDER SIMULATED", 0, 0, 22, { color: C.lgreen }));
    });
  },
});
cue(T("stage", 165.5) + 0.7, "boom", 0.6); cue(T("stage", 165.5) + 0.8, "bell", 0.7);

SHOTS.sort((a, b) => a.a - b.a);
// close any gaps: each shot runs until the next one starts
for (let i = 0; i < SHOTS.length - 1; i++) SHOTS[i].b = SHOTS[i + 1].a;
// auto cues on transitions
SHOTS.forEach((s) => { if (s.tin === "whip") { cue(s.a - 0.14, "whoosh", 0.55); HITS.push({ t: s.a, amp: 0.35, dir: 1 }); } if (s.tin === "flash") cue(s.a, "flashhit", 0.5); });
SHOTS.forEach((s) => (s.cuts || []).forEach((c) => { cue(c[0], "cut", 0.45); HITS.push({ t: c[0], amp: 0.25 }); }));
CUES.sort((a, b) => a.t - b.t);

export function shotAt(t) { let lo = 0, hi = SHOTS.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (SHOTS[m].a <= t) lo = m; else hi = m - 1; } return lo; }
export function shakeAt(t) {
  let x = 0, y = 0, r = 0;
  for (const h of HITS) { const d = t - h.t; if (d < 0 || d > 0.6) continue; const e = Math.exp(-d * 9) * h.amp; x += Math.sin(d * 61 + h.t) * e * 14; y += Math.cos(d * 53 + h.t * 2) * e * 10; r += Math.sin(d * 37) * e * 0.5; }
  return { x, y, r };
}
