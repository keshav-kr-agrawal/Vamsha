// The cast for the film: same rigs as the website (white-ball heads, stick limbs, Karnataka dress, ink hulls),
// but posed as a pure function of time: pose(t, act, expr, k) never accumulates state, so any frame can be rendered alone.
import { THREE, part, toon, canvasTex, INK } from "./toon.js";

const SKIN = "#f4ecdf", LIMB = "#3a2438";
export const CAST = {
  mahesh:   { body: "#6f8fb3", lower: "#f2eadb", sash: "#c8321e", hair: INK, kind: "man", hat: "peta" },
  maheshfield: { body: "#8a8c5a", lower: "#e9dfc6", towel: "#c8321e", hat: "wrap", hair: INK, kind: "man" },
  gowramma: { body: "#c8321e", lower: "#5a3e8e", pallu: "#2f6b3a", hair: "#9a9aa8", bun: true, bindi: true, flowers: true, kind: "saree" },
  lakshmi:  { body: "#5a3e8e", lower: "#e9a71b", pallu: "#e9a71b", hair: INK, bindi: true, lanyard: true, kind: "saree" },
  officer:  { body: "#7ea6c4", lower: "#3d4a63", hair: INK, stache: true, lanyard: true, kind: "man" },
  lender:   { body: "#e9dfc6", lower: "#f4efe2", hat: "cap", hair: INK, tilak: true, chain: true, kind: "man" },
  helper:   { body: "#2f6b3a", lower: "#2a3552", hair: INK, lanyard: true, kind: "man" },
};

function faceTex(expr) {
  return canvasTex(256, 256, (g) => {
    g.clearRect(0, 0, 256, 256); g.strokeStyle = INK; g.fillStyle = INK; g.lineCap = "round"; g.lineWidth = 9;
    const brow = expr === "worried" || expr === "sad" ? [[58, 78, 100, 64], [156, 64, 198, 78]] : expr === "angry" ? [[58, 64, 100, 80], [156, 80, 198, 64]] : expr === "shock" ? [[58, 56, 100, 50], [156, 50, 198, 56]] : [[58, 72, 100, 70], [156, 70, 198, 72]];
    brow.forEach(([a, b, c, d]) => { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); });
    if (expr === "happy") { g.lineWidth = 8; [[82, 112], [174, 112]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 14, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }); }
    else if (expr === "shock") [[82, 106], [174, 106]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 13, 0, 7); g.lineWidth = 6; g.stroke(); g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); });
    else [[82, 108], [174, 108]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); });
    g.lineWidth = 8; g.beginPath();
    if (expr === "happy") g.arc(128, 150, 30, 0.15 * Math.PI, 0.85 * Math.PI);
    else if (expr === "sad" || expr === "worried") g.arc(128, 188, 26, 1.18 * Math.PI, 1.82 * Math.PI);
    else if (expr === "talk" || expr === "shock") { g.ellipse(128, 168, expr === "shock" ? 16 : 22, expr === "shock" ? 20 : 16, 0, 0, 7); g.fillStyle = "#7a2a2a"; g.fill(); g.stroke(); }
    else if (expr === "angry") { g.moveTo(104, 172); g.lineTo(152, 172); }
    else { g.moveTo(104, 168); g.quadraticCurveTo(128, 176, 152, 166); }
    if (expr !== "talk" && expr !== "shock") g.stroke();
  });
}
const faces = {}; const face = (e) => faces[e] || (faces[e] = faceTex(e));
const S = Math.sin;
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x), E3 = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };

export function makeChar(id, { scale = 1 } = {}) {
  const c = CAST[id], root = new THREE.Group(), saree = c.kind === "saree";
  const body = new THREE.Group(); root.add(body);
  const torsoTex = canvasTex(128, 128, (g, W, H) => { g.fillStyle = c.body; g.fillRect(0, 0, W, H); if (c.sash) { g.strokeStyle = c.sash; g.lineWidth = 26; g.beginPath(); g.moveTo(10, 10); g.lineTo(W - 10, H * 0.6); g.stroke(); } if (c.pallu) { g.fillStyle = c.pallu; g.fillRect(W * 0.62, 0, W * 0.38, H); g.fillStyle = "#e9a71b"; g.fillRect(W * 0.6, 0, 6, H); } if (c.towel) { g.fillStyle = c.towel; g.fillRect(W * 0.1, 0, 16, H * 0.6); } });
  const tors = part("box", [0.5, 0.62, 0.3], c.body, { pos: [0, 0.98, 0], mat: toon("#ffffff", { map: torsoTex }) }); body.add(tors);
  const skirtTex = canvasTex(128, 64, (g, W, H) => { g.fillStyle = c.lower; g.fillRect(0, 0, W, H); if (saree) { g.fillStyle = "#e9a71b"; g.fillRect(0, H - 14, W, 14); for (let x = 8; x < W; x += 24) { g.fillStyle = "#c8321e"; g.beginPath(); g.moveTo(x, H - 12); g.lineTo(x + 8, H - 7); g.lineTo(x, H - 2); g.lineTo(x - 8, H - 7); g.fill(); } } else { g.strokeStyle = "rgba(40,30,30,.35)"; g.lineWidth = 3; for (let x = 6; x < W; x += 12) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 3, H); g.stroke(); } if (c.sash || c.towel) { g.fillStyle = "#c8321e"; g.fillRect(0, H - 8, W, 8); } } });
  body.add(part("box", [0.54, 0.3, 0.34], c.lower, { pos: [0, 0.58, 0], mat: toon("#ffffff", { map: skirtTex }) }));
  if (saree) body.add(part("box", [0.6, 0.12, 0.38], c.lower, { pos: [0, 0.44, 0], mat: toon("#ffffff", { map: skirtTex }) }));
  // tapered limbs; arms have an elbow so poses bend instead of swinging stiff sticks
  const taper = (top, bot, len, color, w) => { const g = new THREE.Group(), geo = new THREE.CylinderGeometry(top, bot, len, 12); geo.translate(0, -len / 2, 0); g.add(new THREE.Mesh(geo, toon(color))); const hull = new THREE.Mesh(geo, part("cyl", [1, 1, 1], color, { ink: w }).children[1].material); g.add(hull); return g; };
  const leg = (x) => { const p = new THREE.Group(); p.position.set(x, 0.46, 0); p.add(taper(0.042, 0.034, 0.46, LIMB, 0.022)); p.add(part("box", [0.17, 0.07, 0.26], "#6b4630", { pos: [0, -0.47, 0.05], ink: 0.02 })); body.add(p); return p; };
  const arm = (x) => {
    const sh = new THREE.Group(); sh.position.set(x, 1.2, 0); body.add(sh);
    sh.add(part("sph", [0.1, 0.1, 0.1], c.body, { ink: 0.02 })); // shoulder cap in the shirt colour
    sh.add(taper(0.04, 0.036, 0.29, LIMB, 0.022));
    const el = new THREE.Group(); el.position.y = -0.29; sh.add(el);
    el.add(taper(0.036, 0.03, 0.27, LIMB, 0.022));
    el.add(part("sph", [0.115, 0.115, 0.115], LIMB, { pos: [0, -0.29, 0], ink: 0.02 }));
    sh.userData.el = el; return sh;
  };
  const armL = arm(-0.31), armR = arm(0.31), legL = leg(-0.13), legR = leg(0.13);
  const elL = armL.userData.el, elR = armR.userData.el;
  // held props on the right hand
  const phone = part("box", [0.1, 0.18, 0.025], "#241726", { pos: [0, -0.32, 0.06], ink: 0.012 }); phone.add(part("box", [0.08, 0.15, 0.01], "#cfe8f3", { pos: [0, 0, 0.016], ink: 0 })); elR.add(phone);
  const paper = part("box", [0.32, 0.42, 0.01], "#fffbf0", { pos: [0, -0.34, 0.1], rot: [0.3, 0, 0], ink: 0.012 }); elR.add(paper);
  const file = part("box", [0.36, 0.46, 0.05], "#e9a71b", { pos: [0, -0.34, 0.1], rot: [0.2, 0, 0], ink: 0.014 }); elR.add(file);
  const head = new THREE.Group(); head.position.y = 1.62; body.add(head);
  head.add(part("sph", [0.62, 0.6, 0.6], SKIN, { ink: 0.035 }));
  head.add(part("sph", [0.66, 0.5, 0.64], c.hair, { pos: [0, 0.08, -0.04], ink: 0.03 }));
  if (c.bun) head.add(part("sph", [0.2, 0.2, 0.2], c.hair, { pos: [0, 0.34, -0.12] }));
  if (c.flowers) { for (let i = 0; i < 5; i++) head.add(part("sph", [0.06, 0.06, 0.06], i % 2 ? "#ffffff" : "#e9a71b", { pos: [-0.12 + i * 0.06, 0.42, -0.1], ink: 0.012 })); }
  if (c.hat === "wrap") head.add(part("cyl", [0.64, 0.2, 0.64], "#f1e9d2", { pos: [0, 0.27, -0.02], ink: 0.03 }));
  if (c.hat === "peta") { head.add(part("cyl", [0.66, 0.22, 0.66], "#f2eadb", { pos: [0, 0.28, -0.02], ink: 0.03 })); head.add(part("cyl", [0.676, 0.06, 0.676], "#e9a71b", { pos: [0, 0.3, -0.02], ink: 0 })); }
  if (c.hat === "cap") head.add(part("cyl", [0.5, 0.2, 0.5], "#f4efe2", { pos: [0, 0.28, 0], ink: 0.03 }));
  if (c.bindi) head.add(part("sph", [0.05, 0.05, 0.02], "#c8321e", { pos: [0, 0.12, 0.3], ink: 0 }));
  if (c.tilak) head.add(part("box", [0.03, 0.09, 0.02], "#c8321e", { pos: [0, 0.13, 0.3], ink: 0 }));
  const faceM = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), new THREE.MeshBasicMaterial({ map: face("neutral"), transparent: true, depthWrite: false })); faceM.position.set(0, -0.02, 0.305); head.add(faceM);
  if (c.stache) head.add(part("box", [0.2, 0.04, 0.02], INK, { pos: [0, -0.1, 0.31], ink: 0 }));
  if (c.lanyard) body.add(part("box", [0.16, 0.2, 0.03], "#ffffff", { pos: [0, 1.0, 0.16], ink: 0.012 }));
  if (c.chain) body.add(part("box", [0.2, 0.04, 0.02], "#e9a71b", { pos: [0, 1.22, 0.16], ink: 0 }));
  root.scale.setScalar(scale);

  root.userData = {
    /** t: seconds (absolute), act: pose name, expr: face, k: 0..1 progress for one-shot gestures, hold: phone|paper|file */
    pose(t, act = "idle", expr = "neutral", k = 0, hold = null) {
      // all motion is slow and readable: walk 1.1 steps/s per leg, gestures ~0.4 Hz, a gentle breath when still
      const walk = act === "walk" || act === "run" || act === "walkpaper", sp = act === "run" ? 9 : 6.2, sw = walk ? S(t * sp) : 0, amp = act === "run" ? 0.8 : 0.5;
      legL.rotation.set(sw * amp, 0, 0); legR.rotation.set(-sw * amp, 0, 0);
      armL.rotation.set(-sw * 0.45 + 0.04, 0, -0.1); armR.rotation.set(sw * 0.45 + 0.04, 0, 0.1);
      elL.rotation.set(-0.25 - Math.max(0, -sw) * 0.35, 0, 0); elR.rotation.set(-0.25 - Math.max(0, sw) * 0.35, 0, 0);
      const breath = S(t * 1.6) * 0.012;
      body.position.set(0, walk ? Math.abs(S(t * sp)) * 0.035 : breath, 0);
      body.rotation.set(act === "run" ? 0.14 : walk ? 0.04 : 0, 0, walk ? S(t * sp) * 0.025 : 0); head.rotation.set(0, 0, 0);
      let e = expr; const talkMouth = () => (S(t * 10) > 0.15 ? "talk" : expr);
      if (act === "talk") { e = talkMouth(); armR.rotation.set(-0.55 + S(t * 2.4) * 0.15, 0, 0.25); elR.rotation.x = -1.2 + S(t * 2.4 + 0.6) * 0.25; armL.rotation.set(-0.2, 0, -0.12); elL.rotation.x = -0.5; head.rotation.set(S(t * 2.1) * 0.04, S(t * 1.3) * 0.08, S(t * 1.7) * 0.04); }
      else if (act === "think") { armR.rotation.set(-0.5, 0, 0.15); elR.rotation.x = -2.2; armL.rotation.set(-0.35, 0, -0.1); elL.rotation.x = -1.3; head.rotation.set(-0.08, 0.15, 0.08); }
      else if (act === "slump") { body.rotation.x = 0.12; head.rotation.x = 0.3; armL.rotation.set(0.05, 0, -0.04); armR.rotation.set(0.05, 0, 0.04); elL.rotation.x = elR.rotation.x = -0.1; }
      else if (act === "cheer") { const b = S(t * 4); armL.rotation.set(-2.6 + b * 0.12, 0, -0.35); armR.rotation.set(-2.6 - b * 0.12, 0, 0.35); elL.rotation.x = elR.rotation.x = -0.35; body.position.y = Math.abs(S(t * 3.2)) * 0.07; e = "happy"; }
      else if (act === "point") { armR.rotation.set(-1.45, 0, 0.1); elR.rotation.x = -0.1; armL.rotation.set(-0.15, 0, -0.1); head.rotation.y = 0.12; }
      else if (act === "shrug") { const q = 0.5 + 0.5 * S(t * 2.2); armL.rotation.set(-0.3, 0, -0.45 - q * 0.2); armR.rotation.set(-0.3, 0, 0.45 + q * 0.2); elL.rotation.x = elR.rotation.x = -1.3; body.position.y += 0.015 * q; head.rotation.z = 0.08 * q; }
      else if (act === "present") { armR.rotation.set(-0.7, 0, 0.55); elR.rotation.x = -0.9; armL.rotation.set(-0.3, 0, -0.1); elL.rotation.x = -0.6; head.rotation.z = -0.05; }
      else if (act === "slide") { armR.rotation.set(-1.0, 0, -0.1); armL.rotation.set(-1.0, 0, 0.1); elL.rotation.x = elR.rotation.x = -0.5; body.rotation.x = 0.08; }
      else if (act === "phone") { armR.rotation.set(-0.45, 0, 0.1); elR.rotation.x = -1.55; armL.rotation.set(-0.35, 0, -0.15); elL.rotation.x = -1.4; head.rotation.x = 0.26; }
      else if (act === "call") { armR.rotation.set(-0.35, 0, 0.85); elR.rotation.x = -2.5; head.rotation.set(0.04, S(t * 1.2) * 0.06, -0.12); armL.rotation.set(-0.25, 0, -0.1); elL.rotation.x = -0.9; e = talkMouth(); }
      else if (act === "voice") { armR.rotation.set(-0.6, 0, 0.3); elR.rotation.x = -1.9; armL.rotation.set(-0.1, 0, -0.1); elL.rotation.x = -0.5; e = talkMouth(); head.rotation.x = 0.1; }
      else if (act === "stamp") { const up = k < 0.6 ? E3(k / 0.6) : 1 - E3((k - 0.6) / 0.4); armR.rotation.set(-0.5 - up * 1.3, 0, 0.1); elR.rotation.x = -0.6 - up * 1.0; }
      else if (act === "headshake") { head.rotation.y = S(t * 5.5) * 0.26; armL.rotation.z = -0.15; armR.rotation.z = 0.15; }
      else if (act === "nod") { head.rotation.x = 0.06 + S(t * 4.2) * 0.12; }
      else if (act === "wave") { armR.rotation.set(-0.35, 0, 2.3); elR.rotation.set(0, 0, 0); elR.rotation.x = 0; elR.rotation.z = 0.5 + S(t * 6) * 0.45; head.rotation.z = -0.06; }
      else if (act === "turnwave") { const w = clamp01(k); armR.rotation.set(-0.35 * w, 0, 0.1 + 2.2 * E3(w)); elR.rotation.z = (0.5 + S(t * 6) * 0.4) * w; e = w > 0.3 ? "happy" : expr; }
      else if (act === "sit") { body.position.y = -0.42; legL.rotation.x = legR.rotation.x = -1.5; armL.rotation.x = armR.rotation.x = -0.35; elL.rotation.x = elR.rotation.x = -0.8; }
      else if (act === "sitslump") { body.position.y = -0.42; legL.rotation.x = legR.rotation.x = -1.5; body.rotation.x = 0.18; head.rotation.x = 0.32; armL.rotation.x = armR.rotation.x = -0.5; elL.rotation.x = elR.rotation.x = -0.9; }
      else if (act === "sittalk") { body.position.y = -0.42; legL.rotation.x = legR.rotation.x = -1.5; e = talkMouth(); armR.rotation.set(-0.5 + S(t * 2.3) * 0.15, 0, 0.3); elR.rotation.x = -1.3 + S(t * 2.3 + 0.7) * 0.25; armL.rotation.x = -0.35; elL.rotation.x = -0.9; head.rotation.set(S(t * 1.9) * 0.04, S(t * 1.1) * 0.08, S(t * 1.5) * 0.04); }
      else if (act === "sitphone") { body.position.y = -0.42; legL.rotation.x = legR.rotation.x = -1.5; armR.rotation.set(-0.5, 0, -0.1); elR.rotation.x = -1.3; armL.rotation.set(-0.45, 0, 0.1); elL.rotation.x = -1.25; head.rotation.x = 0.28; }
      else if (act === "walkpaper") { armR.rotation.set(-0.35, 0, 0.12); elR.rotation.x = -1.25; }
      phone.visible = hold === "phone"; paper.visible = hold === "paper"; file.visible = hold === "file";
      faceM.material.map = face(e);
    },
  };
  return root;
}
