// The 3D side of the film: one WebGL canvas, every set built once, rendered from a spec that is a pure function of time.
// spec = { set, sky:[top,bottom], cam:{p:[x,y,z], l:[x,y,z], fov, roll}, cast:[[id,x,z,ry,act,expr,k,hold]], dots:0..1, garland, extra }
import { THREE, part, toon, canvasTex, rng, INK } from "./world/toon.js";
import { makeChar } from "./world/chars.js";
import { buildVillage, buildBank, buildFlat, backdrop } from "./world/places.js";
import { KA, inKA } from "./map.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;

export function glAvailable() {
  const q = new URLSearchParams(location.search); if (q.get("gl") === "off") return false;
  try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch { return false; }
}

const fieldEarth = () => canvasTex(256, 256, (g) => { const r = rng(15); g.fillStyle = "#9a7458"; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(${r() > 0.5 ? "255,225,185" : "80,35,15"},${0.05 + r() * 0.12})`; g.beginPath(); g.arc(r() * 256, r() * 256, 1 + r() * 3, 0, 7); g.fill(); } }, [60, 60]);
const furrowTex = () => canvasTex(64, 256, (g) => { g.fillStyle = "#8b6a4f"; g.fillRect(0, 0, 64, 256); g.fillStyle = "#6f8f40"; g.fillRect(14, 0, 36, 256); g.fillStyle = "rgba(200,230,120,.35)"; for (let y = 0; y < 256; y += 9) g.fillRect(18 + (y * 7) % 26, y, 3, 6); }, [80, 40]);

function palm(x, z, h, seed) {
  const g = new THREE.Group(), r = rng(seed); g.position.set(x, 0, z);
  const lean = (r() - 0.5) * 0.25; const trunk = part("cyl", [0.22, h, 0.22], "#8a6a48", { pos: [Math.sin(lean) * h / 2, h / 2, 0], rot: [0, 0, -lean], ink: 0.03 }); g.add(trunk);
  const top = new THREE.Group(); top.position.set(Math.sin(lean) * h, h, 0);
  for (let i = 0; i < 10; i++) { const o = new THREE.Group(); o.rotation.y = i / 10 * TAU + r() * 0.3; o.add(part("box", [2.6, 0.05, 0.4], i % 2 ? "#4f8a3a" : "#5f9a42", { pos: [1.2, -0.2, 0], rot: [0, 0, -0.5], ink: 0.02 })); top.add(o); }
  top.add(part("sph", [0.5, 0.4, 0.5], "#6a7a2a", { pos: [0, -0.25, 0], ink: 0.02 }));
  g.add(top); return g;
}

// a finger-millet head: five short fingers splayed from one point (one merged geometry)
function fingerHead() {
  const parts = []; for (let i = 0; i < 5; i++) { const c = new THREE.CylinderGeometry(0.16, 0.24, 1.0, 5); c.translate(0, 0.5, 0); const m = new THREE.Matrix4().makeRotationY(i / 5 * TAU).multiply(new THREE.Matrix4().makeRotationZ(0.55 + (i % 2) * 0.2)); c.applyMatrix4(m); parts.push(c.toNonIndexed()); }
  const n = parts.reduce((a, p) => a + p.attributes.position.count, 0), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let o = 0;
  parts.forEach((p) => { pos.set(p.attributes.position.array, o * 3); nor.set(p.attributes.normal.array, o * 3); o += p.attributes.position.count; });
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); return geo;
}
// the ragi field at x = -300: rows of finger millet, bunds, palms, a farmhouse, and Ramaiah's small headstone
function buildField() {
  const g = new THREE.Group(); g.position.x = -300; g.name = "field";
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), toon("#ffffff", { map: fieldEarth() })); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.03; g.add(ground);
  const rows = new THREE.Mesh(new THREE.PlaneGeometry(200, 160), toon("#ffffff", { map: furrowTex() })); rows.rotation.x = -Math.PI / 2; rows.position.set(0, -0.01, -40); g.add(rows);
  const n = 9000, r = rng(31), tuft = new THREE.InstancedMesh(new THREE.ConeGeometry(0.5, 1, 5), toon("#5f9a3c"), n), heads = new THREE.InstancedMesh(fingerHead(), toon("#7a4f2c"), n), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  let k = 0;
  for (let row = -14; row <= 14 && k < n; row++) {
    if (row === 0) continue; // the walking bund
    for (let zz = 30; zz > -70 && k < n; zz -= 0.34) {
      const x = row * 0.9 + (r() - 0.5) * 0.18, z = zz + (r() - 0.5) * 0.15, s = 0.75 + r() * 0.5;
      M.compose(V(x, 0.3 * s, z), q.setFromEuler(e.set((r() - 0.5) * 0.35, r() * 6, (r() - 0.5) * 0.35)), V(0.16 * s, 0.6 * s, 0.16 * s)); tuft.setMatrixAt(k, M);
      M.compose(V(x + (r() - 0.5) * 0.1, 0.6 * s, z), q.setFromEuler(e.set((r() - 0.5) * 0.5, r() * 6, (r() - 0.5) * 0.5)), V(0.11 * s, 0.13 * s, 0.11 * s)); heads.setMatrixAt(k, M); k++;
    }
  }
  tuft.count = heads.count = k; g.add(tuft, heads);
  // bunds
  g.add(part("box", [0.9, 0.12, 100], "#a5835f", { pos: [0, 0.02, -20], ink: 0.015 }));
  g.add(part("box", [30, 0.35, 0.8], "#a5835f", { pos: [0, 0.15, 31], ink: 0.02 }));
  // palms ring and a far grove
  [[-15, 20], [15, 14], [-17, -10], [16, -24], [-14, -40], [17, -52], [-9, -66], [10, -70], [22, 4], [-23, -28]].forEach(([x, z], i) => g.add(palm(x, z, 6 + (i % 3) * 1.4, 40 + i)));
  // farmhouse with tiled roof
  const fh = new THREE.Group(); fh.position.set(-10, 0, -78); fh.add(part("box", [7, 3.2, 5], "#f2ead8", { pos: [0, 1.6, 0], ink: 0.04 })); fh.add(part("box", [7.8, 0.15, 3.4], "#9a5238", { pos: [0, 3.7, 1.25], rot: [0.5, 0, 0] })); fh.add(part("box", [7.8, 0.15, 3.4], "#9a5238", { pos: [0, 3.7, -1.25], rot: [-0.5, 0, 0] })); fh.add(part("box", [1.1, 2.0, 0.1], "#5a3a24", { pos: [0, 1.0, 2.52] })); g.add(fh);
  // headstone of Ramaiah at the corner of the field, with a marigold garland
  const hs = new THREE.Group(); hs.position.set(-3.2, 0, 22); hs.name = "headstone";
  hs.add(part("box", [0.9, 0.9, 0.22], "#c9c2b4", { pos: [0, 0.45, 0], ink: 0.03 })); hs.add(part("cyl", [0.9, 0.22, 0.9], "#c9c2b4", { pos: [0, 0.9, 0], rot: [Math.PI / 2, 0, 0], ink: 0.03 }));
  hs.add(part("box", [1.3, 0.12, 0.6], "#a89f90", { pos: [0, 0.06, 0], ink: 0.02 }));
  const lbl = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.36), new THREE.MeshBasicMaterial({ map: canvasTex(256, 128, (c) => { c.fillStyle = "#c9c2b4"; c.fillRect(0, 0, 256, 128); c.fillStyle = INK; c.textAlign = "center"; c.font = '800 46px "Archivo Black", sans-serif'; c.fillText("RAMAIAH", 128, 62); c.font = '600 26px "Anek Kannada", sans-serif'; c.fillText("on the record", 128, 104); }), transparent: false }));
  lbl.position.set(0, 0.62, 0.115); hs.add(lbl);
  for (let i = 0; i < 18; i++) { const a = Math.PI * (0.08 + 0.84 * i / 17); hs.add(part("sph", [0.11, 0.11, 0.11], i % 3 === 0 ? "#c8321e" : "#e9a71b", { pos: [Math.cos(a) * 0.46, 0.25 + Math.sin(a) * 0.62, 0.15], ink: 0.012 })); }
  [-0.5, 0.5].forEach((x) => { hs.add(part("cyl", [0.12, 0.1, 0.12], "#b8642e", { pos: [x, 0.17, 0.25], ink: 0.012 })); hs.add(part("cone", [0.06, 0.14, 0.06], "#e9a71b", { pos: [x, 0.3, 0.25], ink: 0 })); });
  g.add(hs);
  // Mahesh's land: a small boundary stone with survey number
  const st = part("box", [0.3, 0.6, 0.3], "#e8e0cc", { pos: [3.2, 0.3, 24], ink: 0.02 }); g.add(st);
  return g;
}

// one house per 1,000 owners: 4,800 houses (48 lakh)
function buildDots() {
  const dots = new THREE.Group(); dots.position.set(-700, 0, 0); dots.name = "dots";
  const N = 4800, r = rng(9), inst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), toon("#ffffff"), N), roofs = new THREE.InstancedMesh(new THREE.ConeGeometry(0.72, 0.55, 4), toon("#b0603e"), N);
  // the houses fill a stylised Karnataka (a rounded paper cut-out, not a surveyed border), north away from camera
  const KW = 100, KH = 112, KX = (u) => (u - 0.5) * KW, KZ = (v) => (v - 0.52) * KH;
  const pts = []; for (let i = 0; i < N; i++) { let u, v; do { u = r(); v = r(); } while (!inKA(u, v)); pts.push([KX(u), KZ(v), r()]); }
  pts.sort((a, b) => (a[0] * a[0] + a[1] * a[1]) - (b[0] * b[0] + b[1] * b[1]));
  const cols = ["#f2ead8", "#e8c15a", "#6fb7c4", "#e59a9a", "#8fc27a"], col = new THREE.Color(); pts.forEach((p, i) => inst.setColorAt(i, col.set(cols[(p[2] * 5) | 0])));
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1100), toon("#a9c98f")); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.05; dots.add(ground, inst, roofs);
  // region highlight: the state as a lighter paper field with an ink outline lying on the ground
  const sh = new THREE.Shape(KA.map(([u, v]) => new THREE.Vector2(KX(u), -KZ(v))));
  const reg = new THREE.Mesh(new THREE.ShapeGeometry(sh, 2), toon("#d6e8c4")); reg.rotation.x = -Math.PI / 2; reg.position.y = -0.03; dots.add(reg);
  const inkM = new THREE.MeshBasicMaterial({ color: INK });
  KA.forEach((p, i) => { const q = KA[(i + 1) % KA.length], x0 = KX(p[0]), z0 = KZ(p[1]), x1 = KX(q[0]), z1 = KZ(q[1]), L = Math.hypot(x1 - x0, z1 - z0); const m = new THREE.Mesh(new THREE.BoxGeometry(L + 0.5, 0.08, 0.6), inkM); m.position.set((x0 + x1) / 2, -0.01, (z0 + z1) / 2); m.rotation.y = -Math.atan2(z1 - z0, x1 - x0); dots.add(m); });
  for (let i = 0; i < 40; i++) { const a = r() * TAU, d = 70 + r() * 60; dots.add(palm(Math.cos(a) * d, Math.sin(a) * d * 0.8, 6, 80 + i)); }
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(); let lastK = -1;
  dots.userData.place = (k) => { if (Math.abs(k - lastK) < 1e-4) return; lastK = k; for (let i = 0; i < N; i++) { const [x, z] = pts[i], f = Math.min(1, Math.max(0, k * N * 1.04 - i) / (N * 0.04)), s = f <= 0 ? 0.0001 : 0.3 + 0.7 * f + Math.sin(f * Math.PI) * 0.35; M.compose(V(x, 0.5 * s, z), q.identity(), V(0.9 * s, 0.9 * s, 0.9 * s)); inst.setMatrixAt(i, M); M.compose(V(x, 0.9 * s + 0.27 * s, z), q.setFromAxisAngle(V(0, 1, 0), Math.PI / 4), V(0.95 * s, 0.9 * s, 0.95 * s)); roofs.setMatrixAt(i, M); } inst.instanceMatrix.needsUpdate = roofs.instanceMatrix.needsUpdate = true; if (inst.instanceColor) inst.instanceColor.needsUpdate = true; };
  return dots;
}

export function createGL(canvas, { low = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !low, alpha: false, powerPreference: "high-performance", preserveDrawingBuffer: true });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog("#dff1f2", 60, 240);
  const cam = new THREE.PerspectiveCamera(38, 16 / 9, 0.05, 700);
  const sun = new THREE.DirectionalLight("#fff3dc", 2.2); sun.position.set(30, 50, 40); scene.add(new THREE.HemisphereLight("#ffffff", "#b9a58f", 1.55), sun);
  const sets = { village: buildVillage(), bank: buildBank(), flat: buildFlat(), field: buildField(), dots: buildDots() };
  Object.values(sets).forEach((s) => scene.add(s));
  const sky = backdrop(); scene.add(sky);
  const skyG = backdrop("#f3b27e", "#ffe9c6"); scene.add(skyG); // golden-hour variant
  const cast = {}; const pool = ["mahesh", "maheshfield", "gowramma", "lakshmi", "officer", "lender", "helper"];
  pool.forEach((id) => { cast[id] = makeChar(id); cast[id].visible = false; scene.add(cast[id]); });
  // extra copies for crowds (family line-ups)
  for (let i = 0; i < 2; i++) pool.forEach((id) => { const c = makeChar(id); c.visible = false; scene.add(c); cast[id + i] = c; });
  // props in world space
  const fileProp = part("box", [0.9, 0.05, 0.65], "#e9a71b", { pos: [0, 0, 0] }); fileProp.visible = false; scene.add(fileProp);
  const bg = new THREE.Color();
  let size = [0, 0];
  const self = {
    renderer, scene, cam,
    setSize(w, h, pr) { if (size[0] !== w || size[1] !== h || renderer.getPixelRatio() !== pr) { size = [w, h]; renderer.setPixelRatio(pr); renderer.setSize(w, h, false); } },
    render(spec, t) {
      for (const [n, s] of Object.entries(sets)) s.visible = n === spec.set;
      const indoor = spec.set === "bank" || spec.set === "flat";
      const golden = spec.golden;
      sky.visible = !indoor && spec.set !== "dots" && !golden; skyG.visible = !indoor && spec.set !== "dots" && !!golden;
      const s2 = spec.sky || (spec.set === "dots" ? ["#cfe8f3", "#f7f1e1"] : golden ? ["#f3b27e", "#ffe9c6"] : ["#7fc2e8", "#dff1f2"]);
      bg.set(s2[1]); scene.background = bg; scene.fog.color.copy(bg); scene.fog.near = spec.fogNear ?? (spec.set === "dots" ? 80 : 60); scene.fog.far = spec.fogFar ?? (spec.set === "dots" ? 300 : 240);
      if (spec.set === "dots") sets.dots.userData.place(spec.dots ?? 1);
      for (const c of Object.values(cast)) c.visible = false;
      (spec.cast || []).forEach(([id, x, z, ry = 0, act = "idle", expr = "neutral", k = 0, hold = null, y = 0]) => { const c = cast[id]; if (!c) return; c.visible = true; c.position.set(x, y, z); c.rotation.set(0, ry, 0); c.userData.pose(t + (id.length * 0.37), act, expr, k, hold); });
      if (spec.file) { fileProp.visible = true; fileProp.position.set(...spec.file); } else fileProp.visible = false;
      sets.bank.userData.fans?.forEach((b) => (b.rotation.y = t * 5));
      const c = spec.cam; cam.position.set(...c.p); cam.up.set(0, 1, 0); cam.lookAt(V(...c.l)); if (c.roll) cam.rotateZ(c.roll);
      cam.fov = c.fov || 38; cam.aspect = 16 / 9; cam.updateProjectionMatrix();
      sky.position.set(cam.position.x, 45, cam.position.z); skyG.position.copy(sky.position);
      renderer.render(scene, cam);
    },
  };
  return self;
}
