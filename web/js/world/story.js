// The scroll story: one fixed canvas, one scene, four places. Each chapter section owns a camera move; the world only
// renders while the story is on screen. All numbers shown on top of it come from the real stage code (see ../site.js).
import { THREE, toon, part, canvasTex, rng, INK } from "./toon.js";
import { makeChar } from "./chars.js";
import { buildVillage, buildBank, buildFlat, backdrop } from "./places.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const ease = (t) => t * t * (3 - 2 * t), cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

export function tier() {
  const q = new URLSearchParams(location.search), force = q.get("gl") === "force";
  if (q.get("gl") === "off") return "off";
  if (matchMedia("(prefers-reduced-motion: reduce)").matches && !force) return "off";
  try { const c = document.createElement("canvas"); if (!(c.getContext("webgl2") || c.getContext("webgl"))) return "off"; } catch { return "off"; }
  const phone = matchMedia("(max-width: 700px)").matches || (navigator.hardwareConcurrency || 8) < 4 || (navigator.deviceMemory || 8) <= 3;
  return phone ? "low" : "high";
}

// camera keyframes per chapter: a = at the top of the chapter, b = at the bottom
const CH = {
  field:  { side: -1, set: "village", sky: ["#f2b98a", "#ffe6c0"], a: [[-5, 1.7, 12.5], [0, 1.3, 24], 42], b: [[-0.5, 1.7, 15.5], [0.4, 1.2, 24], 38] },
  bank:   { side: 1, set: "bank", sky: ["#bcd2ee", "#e6efe4"], a: [[104, 2.2, 15], [96.5, 1.1, 2.2], 40], b: [[100.5, 1.9, 11.4], [96.8, 1.1, 2.2], 36] },
  dots:   { side: 0, set: "dots", sky: ["#cfe8f3", "#f7f1e1"], a: [[-400, 9, 62], [-400, 0, 0], 40], b: [[-400, 100, 74], [-400, 0, 6], 40] },
  cafe:   { side: -1, set: "village", sky: ["#7fc2e8", "#dff1f2"], a: [[10, 2.0, 17.5], [5.1, 1.1, 7.1], 36], b: [[7.6, 1.7, 14.2], [5.1, 1.1, 7.1], 33] },
  table:  { side: 1, set: "village", sky: ["#7fc2e8", "#dff1f2"], a: [[27, 3.0, 15.5], [22.3, 0.9, 7.7], 36], b: [[19.6, 2.2, 13.4], [22.3, 0.9, 7.7], 33] },
  refuse: { side: -1, set: "village", sky: ["#7fc2e8", "#dff1f2"], a: [[26.2, 2.6, 14.6], [22.3, 0.9, 7.7], 34], b: [[22.8, 2.0, 12.4], [22.3, 0.9, 7.7], 31] },
  voice:  { side: 1, set: "flat", sky: ["#bcd2ee", "#e6efe4"], a: [[202.4, 2.0, 11], [198.4, 1.2, 3.4], 38], b: [[199.6, 1.7, 8.6], [198.4, 1.3, 3.4], 33] },
  file:   { side: -1, set: "bank", sky: ["#bcd2ee", "#e6efe4"], a: [[103, 2.0, 12.5], [96.6, 0.9, 2.5], 38], b: [[98.6, 1.6, 8.8], [96.6, 0.9, 2.5], 34] },
  proof:  { side: 0, set: "village", sky: ["#7fc2e8", "#dff1f2"], a: [[-3, 3.0, 20], [6, 1.0, 7.4], 42], b: [[10, 2.2, 16.5], [6, 1.0, 7.4], 38] },
  open:   { side: 1, set: "village", sky: ["#f2c28a", "#ffe9c8"], a: [[13, 2.4, 19], [7.7, 1.2, 7.2], 40], b: [[10.5, 1.9, 15], [7.7, 1.2, 7.2], 34] },
};

export async function startStory({ canvas, data }) {
  const mode = tier(); if (mode === "off") return null;
  await document.fonts.load('800 40px "Anek Kannada"').catch(() => {});
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: mode === "high", alpha: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, mode === "high" ? 1.5 : 1)); renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog("#dff1f2", 60, 220);
  const cam = new THREE.PerspectiveCamera(38, 1, 0.1, 600);
  const sun = new THREE.DirectionalLight("#fff3dc", 2.1); sun.position.set(30, 50, 40); scene.add(new THREE.HemisphereLight("#ffffff", "#b9a58f", 1.5), sun);
  const sets = { village: buildVillage(), bank: buildBank(), flat: buildFlat() };
  const sky = backdrop(); scene.add(sky);
  Object.values(sets).forEach((s) => scene.add(s));

  // ---- the dot map: one house per ~1,000 owners, a village-shaped blob (decorative, count from data)
  const dots = new THREE.Group(); dots.position.set(-400, 0, 0); scene.add(dots); sets.dots = dots;
  const N = 4800, r = rng(9), inst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), toon("#ffffff"), N), roofs = new THREE.InstancedMesh(new THREE.ConeGeometry(0.8, 0.7, 4), toon("#9a5238"), N);
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color(), pts = [];
  for (let i = 0; i < N; i++) { let x, z; do { x = (r() * 2 - 1); z = (r() * 2 - 1); } while (x * x * 0.9 + z * z * 1.2 > 1 || (Math.sin(x * 3.1) * 0.3 + z) > 0.9); pts.push([x * 62, z * 46 * 0.8, r()]); }
  pts.sort((a, b) => a[0] - b[0]);
  const wallCols = ["#f2ead8", "#e8c15a", "#6fb7c4", "#e59a9a", "#8fc27a"]; dots.userData.n = N;
  const placeDots = (k) => { for (let i = 0; i < N; i++) { const [x, z, rr] = pts[i], on = i < k * N, s = on ? 1 : 0.0001; M.compose(V(x, 0.5 * s, z), q.identity(), V(0.9 * s, 0.9 * s, 0.9 * s)); inst.setMatrixAt(i, M); roofs.setMatrixAt(i, M.compose(V(x, 1.15 * s, z), q.identity(), V(1.2 * s, 1.2 * s, 1.2 * s))); inst.setColorAt(i, col.set(wallCols[(rr * 5) | 0])); } inst.instanceMatrix.needsUpdate = roofs.instanceMatrix.needsUpdate = true; if (inst.instanceColor) inst.instanceColor.needsUpdate = true; };
  placeDots(0); dots.add(inst, roofs);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(260, 200), toon("#a9c98f")); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.05; dots.add(ground);

  // ---- the pie: wedges are the real shares
  const pie = new THREE.Group(); pie.position.set(22.3, 0.8, 7.7); sets.village.add(pie);
  const plate = part("cyl", [1.9, 0.08, 1.9], "#fffbf0", { pos: [0, 0.02, 0] }); pie.add(plate);
  const wedgeCols = ["#9bcb8e", "#f2c14e", "#8ec3e6", "#e8a0a0", "#c3a8e0"];
  function setPie(parts, over) {
    pie.children.slice(1).forEach((c) => pie.remove(c));
    let a0 = 0; parts.forEach((p, i) => { const sweep = p.frac * Math.PI * 2, g = new THREE.CylinderGeometry(0.8, 0.8, 0.22, 24, 1, false, a0, sweep), m = new THREE.Mesh(g, toon(over && i === parts.length - 1 ? "#c8321e" : wedgeCols[i % 5])); const edge = new THREE.Mesh(g, toon(INK)); edge.scale.setScalar(1.06); edge.material = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide }); const gr = new THREE.Group(); gr.add(edge, m); gr.position.y = 0.17; if (over && i === parts.length - 1) { const mid = a0 + sweep / 2; gr.userData.out = [Math.sin(mid), Math.cos(mid)]; } a0 += sweep; pie.add(gr); });
  }
  const sharesClean = data.clean.verdict.shares.map((s) => { const [a, b] = s.share.split("/").map(Number); return { frac: a / b, name: s.name }; });
  const sharesBad = data.bad.verdict.shares.length ? data.bad.verdict.shares.map(() => ({ frac: 0.25 })) : [];
  // five quarters of one plate: 5/4 does not fit, so the fifth wedge lies past the plate edge
  const draft = [0.25, 0.25, 0.25, 0.25, 0.25];

  // ---- the cast
  const cast = {}; for (const id of ["mahesh", "maheshfield", "gowramma", "lakshmi", "officer", "lender", "helper"]) { cast[id] = makeChar(id); cast[id].visible = false; scene.add(cast[id]); }
  const put = (id, x, y, z, act = "idle", expr = "neutral", ry = 0) => { const c = cast[id]; c.visible = true; c.position.set(x, y, z); c.rotation.y = ry; c.userData.set(act, expr); };
  const hideAll = () => Object.values(cast).forEach((c) => (c.visible = false));
  const file = part("box", [0.9, 0.04, 0.65], "#fffbf0", { pos: [100, 0.82, 4.4] }); file.visible = false; scene.add(file);

  // ---- per chapter staging, called every frame with local progress t
  let curCh = null, lastSwitch = 0, flash = 0;
  const stage = {
    field(t) { hideAll(); put("maheshfield", lerp(-4, 0.4, ease(cl(t * 1.6))), 0, 24, t < 0.62 ? "walk" : "think", t < 0.62 ? "neutral" : "worried"); },
    bank(t) { hideAll(); put("mahesh", 95.6, 0, lerp(8, 4.1, ease(cl(t * 2.2))), t < 0.45 ? "walk" : "idle", t < 0.45 ? "neutral" : "worried"); put("officer", 97.6, 0, 0.8, t > 0.55 ? "shrug" : "talk", t > 0.55 ? "sad" : "neutral"); },
    dots(t) { hideAll(); placeDots(ease(cl(t * 1.5))); },
    cafe(t) { hideAll(); put("gowramma", 4.1, 0.0, 7.1, "talk", "happy"); put("helper", 6.1, 0, 7.1, "idle", "happy"); },
    table(t) { hideAll(); put("mahesh", 20.5, 0, 6.6, "think", "neutral"); put("gowramma", 24.2, 0, 6.8, "idle", "neutral"); setPieOnce("clean", t); },
    refuse(t) { hideAll(); put("mahesh", 20.5, 0, 6.6, t > 0.55 ? "slump" : "think", t > 0.55 ? "sad" : "worried"); put("officer", 24.2, 0, 6.8, t > 0.55 ? "shrug" : "point", t > 0.55 ? "sad" : "worried"); setPieOnce("bad", t); },
    voice(t) { hideAll(); put("lakshmi", 198.4, 0, 3.4, t > 0.4 ? "talk" : "idle", t > 0.7 ? "happy" : "neutral"); },
    file(t) { hideAll(); put("mahesh", 95.6, 0, 4.1, t > 0.5 ? "cheer" : "idle", t > 0.5 ? "happy" : "neutral"); put("officer", 97.6, 0, 0.8, "present", "happy"); file.visible = true; file.position.set(lerp(97.5, 95.6, ease(cl(t * 1.8))), 0.82, lerp(2.2, 3.6, ease(cl(t * 1.8)))); },
    proof(t) { hideAll(); [["mahesh", 2.0], ["gowramma", 3.6], ["lakshmi", 5.2], ["officer", 6.8], ["helper", 8.4], ["lender", 10.0]].forEach(([id, x], i) => put(id, x, 0, 7.4, i % 2 ? "idle" : "talk", "happy")); },
    open(t) { hideAll(); [["mahesh", 5.6], ["gowramma", 7.0], ["lakshmi", 8.4], ["helper", 9.8]].forEach(([id, x]) => put(id, x, 0, 7.4, "cheer", "happy")); },
  };
  const lerp = (a, b, t) => a + (b - a) * t;
  let pieKey = "";
  function setPieOnce(which, t) {
    const key = which + (which === "bad" ? "" : ""); if (pieKey !== key) { pieKey = key; setPie(which === "clean" ? sharesClean : draft.map((f) => ({ frac: f })), which === "bad"); }
    const k = ease(cl(t * 2.2)); pie.children.slice(1).forEach((g, i) => { g.scale.setScalar(lerp(0.01, 1, cl(k * 3 - i * 0.5))); if (g.userData.out) { const o = ease(cl((t - 0.3) * 2.4)) * 1.5; g.position.x = g.userData.out[0] * o; g.position.z = g.userData.out[1] * o; } });
    pie.visible = which === "clean" || which === "bad";
  }

  // ---- loop
  const key = { ch: "field", t: 0 }, clock = new THREE.Clock(); let want = true, running = false, visible = true;
  const resize = () => { const w = canvas.clientWidth, h = canvas.clientHeight; if (canvas.width !== w * renderer.getPixelRatio() || canvas.height !== h * renderer.getPixelRatio()) { renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); } };
  const tmpA = V(0, 0, 0), tmpB = V(0, 0, 0), look = V(0, 0, 0);
  function frame() {
    running = false; if (!visible) return; resize();
    const dt = Math.min(clock.getDelta(), 0.05), c = CH[key.ch], t = key.t;
    if (curCh !== key.ch) { curCh = key.ch; Object.entries(sets).forEach(([n, s]) => (s.visible = n === c.set)); sky.visible = c.set !== "dots"; flash = 1; scene.background = new THREE.Color(c.sky[1]); scene.fog.color.set(c.sky[1]); }
    stage[key.ch](t);
    const e = ease(t); tmpA.set(...c.a[0]).lerp(tmpB.set(...c.b[0]), e); look.set(...c.a[1]).lerp(tmpB.set(...c.b[1]), e);
    cam.position.copy(tmpA); if (mode !== "off") { const d = clock.elapsedTime; cam.position.x += Math.sin(d * 0.21) * 0.08; cam.position.y += Math.sin(d * 0.17) * 0.05; }
    { const fw = tmpB.copy(look).sub(cam.position), rt = new THREE.Vector3().crossVectors(fw, V(0, 1, 0)).normalize(); const por = cam.aspect < 0.95 && c.set !== "dots"; look.addScaledVector(rt, (por ? 0 : c.side) * fw.length() * 0.2); if (por) look.y -= fw.length() * 0.2; }
    cam.lookAt(look); cam.fov = Math.min(80, lerp(c.a[2], c.b[2], e) * (cam.aspect < 0.95 && c.set !== "dots" ? 1 + (0.95 - cam.aspect) * 2.2 : 1)) * (key.ch === "refuse" ? 1 - 0.06 * Math.max(0, 1 - Math.abs(t - 0.47) / 0.08) : 1); cam.updateProjectionMatrix();
    if (key.ch === "dots") { cam.position.x += Math.sin(t * 2) * 4; }
    for (const ch of Object.values(cast)) if (ch.visible) ch.userData.update(dt, cam.position);
    sets.bank.userData.fans?.forEach((b) => (b.rotation.y += dt * 4));
    renderer.render(scene, cam);
    if (mode !== "off") { running = true; setTimeout(() => requestAnimationFrame(frame), mode === "low" ? 33 : 0); }
  }
  const poke = () => { if (!running && visible) requestAnimationFrame(frame); };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) poke(); }).observe(document.getElementById("story"));
  addEventListener("resize", poke);
  return { set(ch, t) { if (CH[ch]) { key.ch = ch; key.t = cl(t); poke(); } }, chapters: Object.keys(CH), mode, renderer };
}
