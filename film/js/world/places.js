// Places of the story, built once and laid out along x: the village street (x about 0), the co-op bank hall (x = 100) and a Bengaluru flat (x = 200).
import { THREE, part, toon, canvasTex, sign, rng, INK, FONT } from "./toon.js";

const TAU = Math.PI * 2;
const roofTex = (base, rx, ry) => canvasTex(256, 256, (g) => { const r = rng(7); g.fillStyle = base; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 256; y += 32) for (let x = 0; x < 256; x += 32) { const d = (r() - 0.5) * 0.18; g.fillStyle = `rgba(${d > 0 ? "255,230,200" : "60,10,0"},${Math.abs(d)})`; g.fillRect(x, y, 32, 32); } g.strokeStyle = "rgba(60,15,5,.35)"; g.lineWidth = 3; for (let x = 0; x < 256; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); } }, [rx, ry]);
const plasterTex = (c, s) => canvasTex(256, 256, (g) => { const r = rng(s); g.fillStyle = c; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(${r() > 0.5 ? "255,255,255" : "70,50,40"},${0.03 + r() * 0.06})`; g.beginPath(); g.ellipse(r() * 256, r() * 256, 3 + r() * 14, 2 + r() * 8, r() * 3, 0, 7); g.fill(); } }, [2, 1]);
const earthTex = () => canvasTex(256, 256, (g) => { const r = rng(5); g.fillStyle = "#8a6a56"; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(${r() > 0.5 ? "255,220,180" : "70,25,10"},${0.05 + r() * 0.12})`; g.beginPath(); g.arc(r() * 256, r() * 256, 1 + r() * 3.5, 0, 7); g.fill(); } }, [40, 40]);
const laneTex = () => canvasTex(256, 256, (g) => { const r = rng(8); g.fillStyle = "#c4beb0"; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${r() > 0.5 ? "255,255,255" : "60,50,40"},${0.03 + r() * 0.07})`; g.fillRect(r() * 256, r() * 256, 2 + r() * 10, 2 + r() * 8); } g.strokeStyle = "rgba(50,40,30,.4)"; g.lineWidth = 4; g.strokeRect(0, 0, 256, 256); }, [60, 8]);
const ragiTex = () => canvasTex(256, 256, (g) => { const r = rng(11); g.fillStyle = "#86a04e"; g.fillRect(0, 0, 256, 256); for (let x = 0; x < 256; x += 32) { g.fillStyle = "#6f8f40"; g.fillRect(x + 5, 0, 22, 256); g.fillStyle = "#94785a"; g.fillRect(x, 0, 5, 256); } for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(${r() > 0.5 ? "210,235,120" : "40,80,20"},.25)`; g.fillRect(r() * 256, r() * 256, 2, 7 + r() * 7); } }, [60, 60]);
const plane = (w, h, tex, x, y, z, rx = -Math.PI / 2) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), toon("#ffffff", { map: tex })); m.rotation.x = rx; m.position.set(x, y, z); m.receiveShadow = true; return m; };

export function backdrop(top = "#7fc2e8", bot = "#dff1f2") {
  const W = 4096, H = 768, r = rng(21);
  const t = canvasTex(W, H, (g) => {
    const sky = g.createLinearGradient(0, 0, 0, H * 0.62); sky.addColorStop(0, top); sky.addColorStop(1, bot); g.fillStyle = sky; g.fillRect(0, 0, W, H);
    const wrap = (fn) => { fn(0); fn(-W); fn(W); };
    for (let i = 0; i < 22; i++) { const x = r() * W, yy = 70 + r() * 240, s = 0.7 + r() * 1.4; wrap((ox) => { g.fillStyle = "rgba(255,255,255,.93)"; for (let q = 0; q < 6; q++) { g.beginPath(); g.ellipse(ox + x + q * 38 * s, yy - Math.sin(q / 5 * Math.PI) * 20 * s, 50 * s, 28 * s, 0, 0, 7); g.fill(); } }); }
    const hill = (base, amp, col, ph) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 32) { const u = x / W * TAU; g.lineTo(x, base - amp * (0.5 * Math.sin(u * 3 + ph) + 0.3 * Math.sin(u * 7 + ph * 2) + 0.2 * Math.sin(u * 13 + ph * 3))); } g.lineTo(W, H); g.fill(); };
    hill(450, 70, "#a9c9cb", 1); hill(495, 45, "#86b693", 2.5); hill(535, 28, "#69a066", 4);
    const gx = 1500, gy = 505; for (let q = 0; q < 6; q++) { const w = 150 - q * 20; g.fillStyle = q % 2 ? "#d7b898" : "#bf9a7a"; g.fillRect(gx - w / 2, gy - q * 26 - 26, w, 24); }
    g.fillStyle = "#b08a6a"; g.beginPath(); g.moveTo(gx - 24, gy - 156); g.lineTo(gx + 24, gy - 156); g.lineTo(gx, gy - 194); g.fill(); g.fillStyle = "#e0b84a"; g.fillRect(gx - 3, gy - 208, 6, 16);
    for (let i = 0; i < 150; i++) { const x = r() * W, rr = 22 + r() * 30, yy = 565 - r() * 10; wrap((ox) => { g.fillStyle = ["#4d8a48", "#5a9a4e", "#437d42"][i % 3]; g.beginPath(); g.ellipse(ox + x, yy - rr * 0.8, rr * 1.15, rr, 0, 0, 7); g.fill(); }); }
    for (let i = 0; i < 16; i++) { const x = r() * W, hh = 110 + r() * 60, yy = 570; wrap((ox) => { g.strokeStyle = "#6a5640"; g.lineWidth = 6; g.beginPath(); g.moveTo(ox + x, yy); g.quadraticCurveTo(ox + x + 8, yy - hh / 2, ox + x + 4, yy - hh); g.stroke(); for (let q = 0; q < 8; q++) { const a = -Math.PI + q * Math.PI / 7; g.beginPath(); g.moveTo(ox + x + 4, yy - hh); g.quadraticCurveTo(ox + x + 4 + Math.cos(a) * 34, yy - hh + Math.sin(a) * 30 - 6, ox + x + 4 + Math.cos(a) * 56, yy - hh + Math.sin(a) * 18 + 30); g.lineWidth = 5; g.strokeStyle = q % 2 ? "#3f7a3a" : "#4d8a42"; g.stroke(); } }); }
    g.fillStyle = "#5a9a4a"; g.fillRect(0, 585, W, H);
  });
  t.wrapT = THREE.ClampToEdgeWrapping; t.repeat.set(1, 1);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(260, 260, 150, 48, 1, true), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false })); m.position.y = 45; return m;
}

const HOUSES = [
  { x0: -34, x1: -25, wall: "#6fb7c4" }, { x0: -25, x1: -16, wall: "#f2ead8", shop: ["ಕಿರಾಣಿ ಅಂಗಡಿ", "KIRANA STORE", "#2a6f4f", "#fff1c8", "#2f7a8a"] },
  { x0: -16, x1: -7.6, wall: "#e8c15a", floors: 2 }, { x0: -7.6, x1: 1.0, wall: "#f4efe2", shop: ["ಶ್ರೀ ಲಕ್ಷ್ಮಿ ಫೈನಾನ್ಸ್", "SRI LAKSHMI FINANCE", "#8a2c3a", "#ffe9a8", "#3b6fa0"], id: "finance" },
  { x0: 1.0, x1: 9.4, wall: "#f2ead8", shop: ["ಜನ ಸೇವಾ ಕೇಂದ್ರ", "JanAI CAFÉ", "#2a4f8a", "#fff1c8", "#e6d9b8"], id: "cafe" },
  { x0: 9.4, x1: 18, wall: "#8fc27a", shop: ["ಹಾಲು ಕೇಂದ್ರ", "MILK CENTRE", "#fff6dc", "#2a5f9a", "#d9a02b"] },
  { x0: 18, x1: 27, wall: "#f2ead8", floors: 2, id: "home" }, { x0: 27, x1: 36, wall: "#6fb7c4" },
];
export const FRONT = 4.12;
function house(h) {
  const g = new THREE.Group(), w = h.x1 - h.x0, H = h.floors === 2 ? 6.9 : 4.0, cx = (h.x0 + h.x1) / 2; g.position.set(cx, 0, FRONT);
  const tile = roofTex("#9a5238", Math.max(2, w / 1.4), 3), wallM = toon("#ffffff", { map: plasterTex(h.wall, Math.round(Math.abs(cx) * 7) + 3) }), rm = toon("#ffffff", { map: tile });
  g.add(part("box", [w, H, 6], "#fff", { pos: [0, H / 2, -3], mat: wallM, ink: 0.04 }));
  g.add(part("box", [w + 0.02, 1.0, 0.1], "#8f6a5c", { pos: [0, 0.5, 0.1], ink: 0 }));
  const eave = H - 0.1, ridge = H + 1.5, run = 3.3, ang = Math.atan2(ridge - eave, run), len = Math.hypot(run, ridge - eave);
  g.add(part("box", [w + 0.9, 0.12, len], "#fff", { pos: [0, (eave + ridge) / 2 + 0.05, -run / 2 + 0.05], rot: [ang, 0, 0], mat: rm, ink: 0.03 }));
  g.add(part("box", [w + 0.9, 0.12, len], "#fff", { pos: [0, (eave + ridge) / 2 + 0.05, -run * 1.5 + 0.05], rot: [-ang, 0, 0], mat: rm, ink: 0.03 }));
  g.add(part("box", [w, 0.4, 2.0], "#c2ab94", { pos: [0, 0.2, 1.1] }));
  g.add(part("box", [w + 0.6, 0.12, 2.2], "#fff", { pos: [0, 3.0, 0.9], rot: [0.18, 0, 0], mat: rm, ink: 0.03 }));
  const n = Math.floor(w / 2.6); for (let i = 0; i <= n; i++) g.add(part("cyl", [0.2, 2.6, 0.2], "#3e2a20", { pos: [-w / 2 + 0.35 + i * (w - 0.7) / n, 1.7, 1.95], ink: 0.025 }));
  if (h.shop) {
    g.add(part("box", [w - 2.4, 2.5, 0.14], h.shop[4], { pos: [0, 1.65, 0.07] }));
    for (let i = 0; i < 12; i++) g.add(part("box", [w - 2.44, 0.025, 0.04], "#1d2a38", { pos: [0, 0.5 + i * 0.2, 0.15], ink: 0 }));
    const s = sign(h.shop[0], h.shop[1], h.shop[2], h.shop[3], w - 2.6, (w - 2.6) / 4); s.position.set(0, 3.5, 0.2); g.add(s);
  } else {
    g.add(part("box", [1.3, 2.3, 0.14], "#5a3a24", { pos: [-w / 4, 1.6, 0.07] }));
    [-1, 1].forEach((s) => { g.add(part("box", [1.0, 1.2, 0.14], "#2a2230", { pos: [w / 4 + s * 1.1, 1.9, 0.08] })); g.add(part("box", [1.14, 1.34, 0.04], "#fff1d8", { pos: [w / 4 + s * 1.1, 1.9, 0.0], ink: 0 })); });
  }
  if (h.floors === 2) [-1, 0, 1].forEach((i) => g.add(part("box", [1.1, 1.5, 0.12], "#2a2230", { pos: [i * w / 3.4, 5.55, 0.09] })));
  return g;
}
const palm = (x, z, h = 7, seed = 1) => {
  const g = new THREE.Group(), r = rng(seed); g.position.set(x, 0, z); g.add(part("cyl", [0.2, h, 0.2], "#8a6a48", { pos: [0, h / 2, 0], ink: 0.03 }));
  const top = new THREE.Group(); top.position.y = h; for (let i = 0; i < 9; i++) { const f = part("box", [2.4, 0.05, 0.36], i % 2 ? "#4f8a3a" : "#5f9a42", { pos: [1.15, -0.1, 0], rot: [0, 0, -0.45], ink: 0.02 }); const o = new THREE.Group(); o.rotation.y = i / 9 * TAU + r() * 0.3; o.add(f); top.add(o); } g.add(top); return g;
};

export function buildVillage() {
  const g = new THREE.Group(); g.name = "village";
  g.add(plane(900, 900, earthTex(), 0, -0.04, 0));
  g.add(plane(700, 8.2, laneTex(), 0, 0.01, 12.4));
  g.add(part("box", [700, 0.16, 0.5], "#8f867a", { pos: [0, 0.05, 8.3], ink: 0.02 }));
  const field = plane(700, 600, ragiTex(), 0, 0.0, 320); field.position.y = 0.02; g.add(field);
  g.add(part("box", [700, 0.9, 0.5], "#9b8f7e", { pos: [0, 0.5, 17.1], ink: 0.02 }));
  HOUSES.forEach((h) => g.add(house(h)));
  [[-30, 2.6], [-12.4, 2.2], [5.2, 2.5], [22.8, 2.4], [-9, 40], [14, 46], [-37, 36], [31, 42]].forEach(([x, z], i) => g.add(palm(x, z, 6.5 + (i % 3), i + 1)));
  // ragi tufts: instanced thin cones near the lane
  const n = 5200, r = rng(3), inst = new THREE.InstancedMesh(new THREE.ConeGeometry(0.5, 1, 4), toon("#6a9a3c"), n), heads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.5, 6, 5), toon("#4a3322"), n / 3), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let i = 0; i < n; i++) { const x = -34 + r() * 68, z = 18 + r() * 24, s = 0.6 + r() * 0.6; M.compose(new THREE.Vector3(x, 0.25 * s, z), q.setFromEuler(e.set((r() - 0.5) * 0.4, r() * 6, (r() - 0.5) * 0.4)), new THREE.Vector3(0.1 * s, 0.5 * s, 0.1 * s)); inst.setMatrixAt(i, M); if (i % 3 === 0) { M.compose(new THREE.Vector3(x, 0.52 * s, z), q.identity(), new THREE.Vector3(0.05, 0.05, 0.05)); heads.setMatrixAt(i / 3, M); } }
  g.add(inst, heads);
  // bench at the café, table at home, bus stop, pole
  const bench = new THREE.Group(); bench.position.set(5.1, 0, 7.2); bench.add(part("box", [3.6, 0.1, 0.8], "#5a4638", { pos: [0, 0.5, 0] }), part("box", [3.6, 0.7, 0.08], "#5a4638", { pos: [0, 0.95, -0.4] }), part("box", [0.12, 0.5, 0.7], "#46342a", { pos: [-1.6, 0.25, 0] }), part("box", [0.12, 0.5, 0.7], "#46342a", { pos: [1.6, 0.25, 0] })); g.add(bench);
  const table = new THREE.Group(); table.position.set(22.3, 0, 7.7); table.add(part("box", [2.2, 0.08, 1.1], "#5e4332", { pos: [0, 0.72, 0] })); [[-1, -.45], [1, -.45], [-1, .45], [1, .45]].forEach(([x, z]) => table.add(part("box", [0.08, 0.7, 0.08], "#46342a", { pos: [x, 0.35, z], ink: 0.02 }))); g.add(table);
  const bs = new THREE.Group(); bs.position.set(-9.4, 0, 8); bs.add(part("cyl", [0.08, 2.8, 0.08], "#4a4a52", { pos: [0, 1.4, 0], ink: 0.02 })); const sg = sign("ಬಸ್ ನಿಲ್ದಾಣ", "BUS STOP", "#d83a2a", "#ffffff", 1.5, 0.7); sg.position.set(0, 2.5, 0.06); bs.add(sg); g.add(bs);
  return g;
}

const floorTex = (a, b, rep) => canvasTex(256, 256, (g) => { g.fillStyle = a; g.fillRect(0, 0, 256, 256); g.fillStyle = b; g.fillRect(0, 0, 128, 128); g.fillRect(128, 128, 128, 128); g.strokeStyle = "rgba(40,25,20,.25)"; g.lineWidth = 3; g.strokeRect(0, 0, 256, 256); }, rep);
const fan = (x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); g.add(part("cyl", [0.1, 0.5, 0.1], "#bdb7aa", { pos: [0, 0.25, 0], ink: 0.01 })); const bl = new THREE.Group(); for (let i = 0; i < 3; i++) { const a = new THREE.Group(); a.rotation.y = i * TAU / 3; a.add(part("box", [1.0, 0.03, 0.22], "#e6e0d2", { pos: [0.55, -0.04, 0], ink: 0.01 })); bl.add(a); } g.add(bl); g.userData.blades = bl; return g; };
export function buildBank() {
  const g = new THREE.Group(); g.position.x = 100; g.name = "bank"; const fans = [];
  const fl = plane(18, 16, floorTex("#c9b79c", "#b2a086", [9, 8]), 0, 0, 5); g.add(fl);
  g.add(part("box", [18, 4.4, 0.3], "#d9e6cf", { pos: [0, 2.2, -3] })); g.add(part("box", [18, 1.4, 0.1], "#5f8a6e", { pos: [0, 0.7, -2.82], ink: 0 }));
  g.add(part("box", [0.3, 4.4, 16], "#cfe0c6", { pos: [-9, 2.2, 5] })); g.add(part("box", [0.3, 4.4, 16], "#cfe0c6", { pos: [9, 2.2, 5] })); g.add(part("box", [18, 0.15, 16], "#efe9da", { pos: [0, 4.45, 5], ink: 0 }));
  const s = sign("ಗ್ರಾಮ ಸಹಕಾರ ಬ್ಯಾಂಕ್", "VILLAGE CO-OP BANK", "#2a5f4a", "#fff1c8", 7, 1.0); s.position.set(0, 3.55, -2.8); g.add(s);
  g.add(part("box", [10.5, 0.72, 1.1], "#56473c", { pos: [0, 0.36, 2.2] })); g.add(part("box", [10.7, 0.07, 1.3], "#caa77a", { pos: [0, 0.74, 2.2] }));
  [-4.8, -3.2, -1.6, 0, 1.6, 3.2, 4.8].forEach((x) => g.add(part("box", [0.04, 1.1, 0.04], "#8a8f94", { pos: [x, 1.3, 2.0], ink: 0.01 }))); g.add(part("box", [10.7, 0.08, 0.1], "#8a8f94", { pos: [0, 1.85, 2.0], ink: 0.01 }));
  g.add(part("box", [0.75, 0.55, 0.12], "#2a2a30", { pos: [-1.0, 1.1, 1.55] }));
  const tk = new THREE.Group(); tk.position.set(-6.3, 3.0, -2.8); tk.add(part("box", [1.3, 0.62, 0.1], "#1a1a1e")); const ts = sign("ಟೋಕನ್ 17", "TOKEN 17", "#101418", "#ffb04a", 1.15, 0.46); ts.position.z = 0.07; tk.add(ts); g.add(tk);
  g.add(part("box", [2.0, 1.2, 0.06], "#b88a58", { pos: [-3.2, 2.2, -2.8] })); g.add(part("box", [1.8, 1.0, 0.04], "#e9dfc2", { pos: [-3.2, 2.2, -2.76], ink: 0 }));
  [[-3.8, 2.4, "#f2c14e"], [-3.2, 2.3, "#9bd1a8"], [-2.6, 2.4, "#f2a8a0"], [-3.5, 1.95, "#a9c8ee"], [-2.9, 1.95, "#f2c14e"]].forEach(([x, y, c]) => g.add(part("box", [0.4, 0.3, 0.02], c, { pos: [x, y, -2.72], ink: 0 })));
  [[-7.6, 4.5], [7.9, 1.2]].forEach(([x, z]) => { g.add(part("cyl", [0.34, 0.6, 0.34], "#a8542f", { pos: [x, 0.3, z] })); g.add(part("sph", [0.6, 0.6, 0.6], "#4d8a3a", { pos: [x, 0.95, z] })); });
  g.add(part("box", [2.6, 0.12, 0.7], "#5a4638", { pos: [6.2, 0.5, 6.2] }));
  [[-3, 5], [3, 5], [0, 0.5]].forEach(([x, z]) => { const f = fan(x, 4.1, z); fans.push(f.userData.blades); g.add(f); });
  g.userData.fans = fans; return g;
}
export function buildFlat() {
  const g = new THREE.Group(); g.position.x = 200; g.name = "flat";
  g.add(plane(18, 16, floorTex("#d9cdb6", "#cfc1a8", [9, 8]), 0, 0, 5));
  g.add(part("box", [18, 4.4, 0.3], "#f2e1cc", { pos: [0, 2.2, -3] })); g.add(part("box", [0.3, 4.4, 16], "#e8d3c0", { pos: [-9, 2.2, 5] })); g.add(part("box", [0.3, 4.4, 16], "#e8d3c0", { pos: [9, 2.2, 5] })); g.add(part("box", [18, 0.15, 16], "#f4efe4", { pos: [0, 4.45, 5], ink: 0 }));
  const sk = canvasTex(512, 256, (c) => { const r = rng(4), s = c.createLinearGradient(0, 0, 0, 256); s.addColorStop(0, "#9fd0ee"); s.addColorStop(1, "#f4e6d0"); c.fillStyle = s; c.fillRect(0, 0, 512, 256); for (let i = 0; i < 26; i++) { const x = i * 20 + r() * 8, h = 50 + r() * 130, w = 16 + r() * 14; c.fillStyle = ["#8fa6b8", "#a7b8c4", "#c4b2a0", "#9aa8a0"][i % 4]; c.fillRect(x, 256 - h, w, h); c.fillStyle = "rgba(255,240,180,.7)"; for (let y = 256 - h + 8; y < 248; y += 14) c.fillRect(x + 3, y, 4, 6); } });
  g.add(part("box", [4.3, 2.6, 0.08], "#fff6e4", { pos: [-1.2, 2.3, -2.84] })); const sm = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 2.3), new THREE.MeshBasicMaterial({ map: sk })); sm.position.set(-1.2, 2.3, -2.78); g.add(sm);
  g.add(part("box", [0.55, 2.6, 0.18], "#c7547a", { pos: [-3.6, 2.2, -2.7] })); g.add(part("box", [0.55, 2.6, 0.18], "#c7547a", { pos: [1.2, 2.2, -2.7] }));
  g.add(part("box", [5, 0.03, 3.4], "#b8584a", { pos: [-4.5, 0.01, 3], ink: 0 })); g.add(part("box", [3.2, 0.8, 1.1], "#3f6f86", { pos: [-4.5, 0.4, 0.9] })); g.add(part("box", [3.2, 0.9, 0.35], "#356279", { pos: [-4.5, 1.0, 0.5] }));
  g.add(part("box", [1.6, 1.8, 0.4], "#7a5236", { pos: [3.4, 0.9, -2.5] }));
  g.add(part("cyl", [0.06, 1.6, 0.06], "#4a4a52", { pos: [2.2, 0.8, 0.6], ink: 0.01 })); g.add(part("cyl", [0.5, 0.35, 0.5], "#fff0c8", { pos: [2.2, 1.7, 0.6], ink: 0.02 }));
  return g;
}
