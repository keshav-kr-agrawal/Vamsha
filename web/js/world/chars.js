// The cast: flat white-ball heads on stick limbs, in Karnataka dress, drawn with ink hulls. Procedural animation only.
import { THREE, part, toon, canvasTex, INK, rng } from "./toon.js";

const SKIN = "#f4ecdf", LIMB = "#3a2438";
export const CAST = {
  mahesh:   { body: "#6f8fb3", lower: "#f2eadb", sash: "#c8321e", hair: INK, kind: "man" },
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
    const brow = expr === "worried" || expr === "sad" ? [[58, 78, 100, 66], [156, 66, 198, 78]] : expr === "angry" ? [[58, 66, 100, 80], [156, 80, 198, 66]] : [[58, 72, 100, 70], [156, 70, 198, 72]];
    brow.forEach(([a, b, c, d]) => { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); });
    if (expr === "happy") { g.lineWidth = 8; [[82, 112], [174, 112]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 14, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }); }
    else [[82, 108], [174, 108]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); });
    g.lineWidth = 8; g.beginPath();
    if (expr === "happy") g.arc(128, 150, 30, 0.15 * Math.PI, 0.85 * Math.PI); else if (expr === "sad" || expr === "worried") g.arc(128, 188, 26, 1.18 * Math.PI, 1.82 * Math.PI); else if (expr === "talk") { g.ellipse(128, 168, 22, 16, 0, 0, 7); g.fillStyle = "#7a2a2a"; g.fill(); g.stroke(); } else { g.moveTo(104, 168); g.quadraticCurveTo(128, 176, 152, 166); }
    if (expr !== "talk") g.stroke();
  });
}
const faces = {}; const face = (e) => faces[e] || (faces[e] = faceTex(e));

export function makeChar(id, { scale = 1 } = {}) {
  const c = CAST[id], root = new THREE.Group(), saree = c.kind === "saree";
  const body = new THREE.Group(); root.add(body);
  const torsoTex = canvasTex(128, 128, (g, W, H) => { g.fillStyle = c.body; g.fillRect(0, 0, W, H); if (c.sash) { g.strokeStyle = c.sash; g.lineWidth = 26; g.beginPath(); g.moveTo(10, 10); g.lineTo(W - 10, H * 0.6); g.stroke(); } if (c.pallu) { g.fillStyle = c.pallu; g.fillRect(W * 0.62, 0, W * 0.38, H); } if (c.towel) { g.fillStyle = c.towel; g.fillRect(W * 0.1, 0, 16, H * 0.6); } });
  const tors = part("box", [0.5, 0.62, 0.3], c.body, { pos: [0, 0.98, 0], mat: toon("#ffffff", { map: torsoTex }) }); body.add(tors);
  const skirtTex = canvasTex(128, 64, (g, W, H) => { g.fillStyle = c.lower; g.fillRect(0, 0, W, H); if (saree) { g.fillStyle = "#e9a71b"; g.fillRect(0, H - 14, W, 14); for (let x = 8; x < W; x += 24) { g.fillStyle = "#c8321e"; g.beginPath(); g.moveTo(x, H - 12); g.lineTo(x + 8, H - 7); g.lineTo(x, H - 2); g.lineTo(x - 8, H - 7); g.fill(); } } else { g.strokeStyle = "rgba(40,30,30,.35)"; g.lineWidth = 3; for (let x = 6; x < W; x += 12) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 3, H); g.stroke(); } } });
  body.add(part("box", [0.54, 0.3, 0.34], c.lower, { pos: [0, 0.58, 0], mat: toon("#ffffff", { map: skirtTex }) }));
  // arms and legs pivot at shoulders / hips
  const limb = (x, y, len) => { const p = new THREE.Group(); p.position.set(x, y, 0); p.add(part("cyl", [0.075, len, 0.075], LIMB, { pos: [0, -len / 2, 0], ink: 0.022 })); body.add(p); return p; };
  const armL = limb(-0.31, 1.22, 0.55), armR = limb(0.31, 1.22, 0.55), legL = limb(-0.13, 0.46, 0.46), legR = limb(0.13, 0.46, 0.46);
  [legL, legR].forEach((l) => l.add(part("box", [0.17, 0.07, 0.26], "#6b4630", { pos: [0, -0.47, 0.05], ink: 0.02 })));
  [armL, armR].forEach((a) => a.add(part("sph", [0.11, 0.11, 0.11], LIMB, { pos: [0, -0.56, 0], ink: 0.02 })));
  // head: white ball, hair cap, face plane that turns to face the camera
  const head = new THREE.Group(); head.position.y = 1.62; body.add(head);
  head.add(part("sph", [0.62, 0.6, 0.6], SKIN, { ink: 0.035 }));
  const hair = part("sph", [0.66, 0.5, 0.64], c.hair, { pos: [0, 0.08, -0.04], ink: 0.03 }); head.add(hair);
  if (c.bun) head.add(part("sph", [0.2, 0.2, 0.2], c.hair, { pos: [0, 0.34, -0.12] }));
  if (c.flowers) { for (let i = 0; i < 5; i++) head.add(part("sph", [0.06, 0.06, 0.06], "#ffffff", { pos: [-0.12 + i * 0.06, 0.42, -0.1], ink: 0.012 })); }
  if (c.hat === "wrap") head.add(part("cyl", [0.64, 0.2, 0.64], "#f1e9d2", { pos: [0, 0.27, -0.02], ink: 0.03 }));
  if (c.hat === "cap") head.add(part("cyl", [0.5, 0.2, 0.5], "#f4efe2", { pos: [0, 0.28, 0], ink: 0.03 }));
  if (c.bindi) head.add(part("sph", [0.05, 0.05, 0.02], "#c8321e", { pos: [0, 0.12, 0.3], ink: 0 }));
  const faceM = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), new THREE.MeshBasicMaterial({ map: face("neutral"), transparent: true, depthWrite: false })); faceM.position.set(0, -0.02, 0.305); head.add(faceM);
  if (c.stache) head.add(part("box", [0.2, 0.04, 0.02], INK, { pos: [0, -0.1, 0.31], ink: 0 }));
  if (c.lanyard) body.add(part("box", [0.16, 0.2, 0.03], "#ffffff", { pos: [0, 1.0, 0.16], ink: 0.012 }));
  if (c.chain) body.add(part("box", [0.2, 0.04, 0.02], "#e9a71b", { pos: [0, 1.22, 0.16], ink: 0 }));
  root.scale.setScalar(scale);
  const st = { expr: "neutral", t: Math.random() * 6, act: "idle", walk: 0 };
  root.userData = {
    st, armL, armR, legL, legR, head, body, faceM,
    set(act, expr) { st.act = act || st.act; if (expr && expr !== st.expr) { st.expr = expr; faceM.material.map = face(expr); } },
    update(dt, camPos) {
      st.t += dt; const t = st.t, a = st.act, sw = a === "walk" ? Math.sin(t * 7) : 0;
      legL.rotation.x = sw * 0.7; legR.rotation.x = -sw * 0.7; armL.rotation.x = -sw * 0.5; armR.rotation.x = sw * 0.5;
      body.position.y = a === "walk" ? Math.abs(Math.sin(t * 7)) * 0.04 : Math.sin(t * 1.8) * 0.012;
      armL.rotation.z = 0.08; armR.rotation.z = -0.08;
      if (a === "talk") { faceM.material.map = face(Math.sin(t * 11) > 0 ? "talk" : st.expr === "talk" ? "neutral" : st.expr); armR.rotation.x = -0.9 + Math.sin(t * 5) * 0.35; armR.rotation.z = -0.5; head.rotation.z = Math.sin(t * 3) * 0.04; }
      else if (a === "think") { armR.rotation.x = -2.2; armR.rotation.z = -0.3; head.rotation.z = 0.06; }
      else if (a === "slump") { body.rotation.x = 0.12; head.rotation.x = 0.15; }
      else if (a === "cheer") { armL.rotation.x = -2.8 + Math.sin(t * 8) * 0.2; armR.rotation.x = -2.8 - Math.sin(t * 8) * 0.2; body.position.y = Math.abs(Math.sin(t * 6)) * 0.1; }
      else if (a === "point") { armR.rotation.x = -1.5; armR.rotation.z = -0.2; }
      else if (a === "shrug") { armL.rotation.z = 0.7; armR.rotation.z = -0.7; body.position.y += 0.02; }
      else if (a === "present") { armR.rotation.x = -1.2; armR.rotation.z = -0.9; }
      if (a !== "slump") { body.rotation.x = 0; head.rotation.x = 0; }
      if (camPos) { root.rotation.y = Math.atan2(camPos.x - root.position.x, camPos.z - root.position.z); }
    },
  };
  return root;
}
