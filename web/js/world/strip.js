// A small 3D cast strip for the dashboard. The cast reacts to what the case is doing (events from app.js).
import { THREE, toon, part } from "./toon.js";
import { makeChar } from "./chars.js";
import { tier } from "./story.js";

const MOODS = {
  idle:     { mahesh: ["idle", "worried"], gowramma: ["idle", "neutral"], helper: ["idle", "happy"], officer: ["idle", "neutral"] },
  answer:   { mahesh: ["think", "neutral"], gowramma: ["talk", "happy"], helper: ["idle", "happy"], officer: ["idle", "neutral"] },
  checking: { mahesh: ["think", "worried"], gowramma: ["idle", "neutral"], helper: ["idle", "neutral"], officer: ["point", "neutral"] },
  ready:    { mahesh: ["cheer", "happy"], gowramma: ["cheer", "happy"], helper: ["cheer", "happy"], officer: ["present", "happy"] },
  refused:  { mahesh: ["slump", "sad"], gowramma: ["idle", "worried"], helper: ["shrug", "sad"], officer: ["shrug", "sad"] },
  stopped:  { mahesh: ["think", "worried"], gowramma: ["idle", "worried"], helper: ["idle", "neutral"], officer: ["shrug", "neutral"] },
};
const LINE = { idle: "Waiting for the family", answer: "Listening", checking: "The code is checking", ready: "Ready for a lender", refused: "Refused. Nothing sent", stopped: "Stopped for mediation" };

export function startStrip(canvas, label) {
  const mode = tier(); if (mode === "off") return null;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: mode === "high", alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 4, 0.1, 100);
  const sun = new THREE.DirectionalLight("#fff3dc", 2.1); sun.position.set(6, 12, 10); scene.add(new THREE.HemisphereLight("#ffffff", "#b9a58f", 1.5), sun);
  scene.add(part("box", [80, 0.2, 40], "#a9c98f", { pos: [0, -0.1, 0], ink: 0 }));
  const cast = {}; [["mahesh", -2.6], ["gowramma", -0.9], ["helper", 0.9], ["officer", 2.6]].forEach(([id, x]) => { const c = makeChar(id); c.position.set(x, 0, 0); scene.add(c); cast[id] = c; });
  cam.position.set(0, 1.5, 6.6); cam.lookAt(0, 1.15, 0);
  let mood = "idle", on = true, run = false;
  const set = (m) => { if (!MOODS[m]) return; mood = m; for (const [id, [a, e]] of Object.entries(MOODS[m])) cast[id].userData.set(a, e); if (label) label.textContent = LINE[m]; poke(); };
  const clock = new THREE.Clock();
  function frame() {
    run = false; if (!on) return;
    const w = canvas.clientWidth, h = canvas.clientHeight; if (w && (canvas.width !== Math.round(w * renderer.getPixelRatio()))) { renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
    const dt = Math.min(clock.getDelta(), 0.05);
    for (const c of Object.values(cast)) c.userData.update(dt, cam.position);
    renderer.render(scene, cam); run = true; setTimeout(() => requestAnimationFrame(frame), mode === "low" ? 50 : 16);
  }
  const poke = () => { if (!run && on) requestAnimationFrame(frame); };
  new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on) poke(); }).observe(canvas);
  set("idle");
  addEventListener("vamsha:stage", (e) => set(e.detail));
  return { set };
}
