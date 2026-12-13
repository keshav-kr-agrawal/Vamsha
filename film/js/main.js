// The player. The voice <audio> element is the clock: every frame is render(audio.currentTime).
// ?t=SECONDS renders one still (no audio), ?gl=off forces the illustrated fallback.
import { TL, clamp, prog, E, noise1 } from "./core.js";
import { SHOTS, LAYERS, CUES, shotAt, shakeAt, loadImages } from "./shots.js";
import { C, W0, H0, paperBG, tag, withT } from "./g2d.js";
import { drawCaptions, captionAt } from "./captions.js";
import { Sound } from "./audio.js";
import { paintFallback } from "./fallback.js";
import { filmLook } from "./look.js";

const $ = (id) => document.getElementById(id);
const q = new URLSearchParams(location.search);
const DUR = TL.duration;
const stage = $("stage"), camEl = $("cam"), glc = $("gl"), fxc = $("fx"), hudc = $("hud"), audio = $("voice");
const fx = fxc.getContext("2d"), hud = hudc.getContext("2d");
const reduced = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
const staticT = q.has("t") ? clamp(parseFloat(q.get("t")) || 0, 0, DUR) : null;
if (staticT !== null) document.body.classList.add("static");

let gl = null, glPR = Math.min(devicePixelRatio || 1, 1.5), canvasScale = 1, stageW = 960, stageH = 540, ctlH = 0;
let lastErr = "", capScale = 1, portrait = false;

function layout() {
  const ctl = $("controls"); ctlH = staticT !== null ? 0 : ctl.offsetHeight + 14;
  const pad = staticT !== null ? 0 : 24, W = innerWidth - pad - 12, H = innerHeight - pad - ctlH - 12;
  stageW = Math.floor(Math.max(160, Math.min(W, H * 16 / 9))); stageH = Math.round(stageW * 9 / 16);
  if (staticT !== null) { stageW = innerWidth; stageH = Math.round(innerWidth * 9 / 16); }
  // small stages: bigger captions on the frame; a tall phone screen moves them below the frame (more room, larger type)
  portrait = staticT === null && innerHeight > innerWidth * 1.15 && stageW < 700;
  document.body.classList.toggle("portrait", portrait);
  capScale = Math.max(1, Math.min(1.6, 900 / stageW));
  stage.style.width = stageW + "px"; stage.style.height = stageH + "px"; ctl.style.width = Math.max(stageW, Math.min(innerWidth - 24, 520)) + "px"; $("capdom").style.width = ctl.style.width;
  const dpr = Math.min(devicePixelRatio || 1, 2), px = Math.min(W0, Math.round(stageW * dpr * canvasScale));
  [fxc, hudc].forEach((c) => { if (c.width !== px) { c.width = px; c.height = Math.round(px * 9 / 16); } });
  if (gl) gl.setSize(stageW, stageH, Math.min(glPR, (W0 * 1.0) / stageW));
}

// Transitions: hard cuts by default; "dis" is a short cross-dissolve (0.22 s) at a change of place or time;
// "whip" (at most a few per film) is a quick eased blur + slide that carries a scene change. No flashes, no shake
// except one small settle the shots ask for (shakeAt), and a slow handheld breath on the camera.
const DIS = 0.22, WHIP_IN = 0.2, WHIP_OUT = 0.14;
let snap = null, snapG = null;
function transitionAt(t, i) {
  const s = SHOTS[i], n = SHOTS[i + 1]; let whip = 0, dir = i % 2 ? 1 : -1;
  if (reduced) { const d = (s.tin === "dis" || s.tin === "whip") && i > 0 ? 1 - clamp((t - s.a) / DIS) : 0; return { whip: 0, dir, dis: d }; }
  if (s.tin === "whip") whip = Math.max(whip, 1 - E.out(clamp((t - s.a) / WHIP_IN)));
  if (n && n.tin === "whip") { whip = Math.max(whip, E.in(clamp((t - (n.a - WHIP_OUT)) / WHIP_OUT))); dir = (i + 1) % 2 ? 1 : -1; }
  const dis = s.tin === "dis" && i > 0 ? 1 - clamp((t - s.a) / DIS) : 0;
  return { whip, dir, dis };
}
// paint one shot's picture (3D or painted background, then its 2D layer) for time t into g; returns the spec
function paintShot(g, i, t, toSnap) {
  const s = SHOTS[i], lt = t - s.a, u = clamp(lt / Math.max(0.01, s.b - s.a));
  let spec = null;
  try { spec = s.gl ? s.gl(t, lt, u) : null; } catch (e) { report(e); }
  if (spec && gl) {
    try { gl.render(spec, t); } catch (e) { report(e); }
    if (toSnap) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(glc, 0, 0, g.canvas.width, g.canvas.height); g.restore(); }
    else { glc.style.visibility = "visible"; const blur = spec.blur || 0; glc.style.filter = blur > 0.2 ? `blur(${(blur * stageW / 1920).toFixed(2)}px)` : "none"; }
  } else {
    if (!toSnap) glc.style.visibility = "hidden";
    try { if (spec) paintFallback(g, spec, t); else { if (s.bg) s.bg(g, t, lt, u); else paperBG(g); } } catch (e) { report(e); }
  }
  try { if (s.fg) s.fg(g, t, lt, u); } catch (e) { report(e); }
  return spec;
}

export function render(t) {
  t = clamp(t, 0, DUR);
  const i = shotAt(t), s = SHOTS[i], lt = t - s.a;
  const tr = transitionAt(t, i);
  const sx = fxc.width / W0;
  // a dissolve: paint the outgoing shot at the same instant into a snapshot first (it also drives the GL canvas)
  if (tr.dis > 0) {
    if (!snap || snap.width !== fxc.width || snap.height !== fxc.height) { snap = document.createElement("canvas"); snap.width = fxc.width; snap.height = fxc.height; snapG = snap.getContext("2d"); }
    snapG.setTransform(1, 0, 0, 1, 0, 0); snapG.clearRect(0, 0, snap.width, snap.height); snapG.setTransform(sx, 0, 0, sx, 0, 0);
    paintShot(snapG, i - 1, t, true);
  }
  fx.setTransform(1, 0, 0, 1, 0, 0); fx.clearRect(0, 0, fxc.width, fxc.height); fx.setTransform(sx, 0, 0, sx, 0, 0);
  const spec = paintShot(fx, i, t, false);
  for (const L of LAYERS) if (t >= L.a && t < L.b) try { L.draw(fx, t); } catch (e) { report(e); }
  if (tr.dis > 0) { fx.save(); fx.setTransform(1, 0, 0, 1, 0, 0); fx.globalAlpha = E.io(tr.dis); fx.drawImage(snap, 0, 0); fx.restore(); }
  // the film look: scene grade, light shafts and dust in the open air, paper vignette, grain
  try { filmLook(fx, t, { ...lookFor(s, spec), reduced }); } catch (e) { report(e); }
  // camera body: whip slide + blur, the one settle, and a slow handheld breath
  const sh = reduced ? { x: 0, y: 0, r: 0 } : shakeAt(t), k = stageW / 1920, wx = tr.whip * tr.dir * 90, hb = reduced ? 0 : 1;
  const bx = noise1(t * 0.35, 11) * 3.5 * hb, by = noise1(t * 0.3, 12) * 2.5 * hb, br = noise1(t * 0.25, 13) * 0.06 * hb;
  camEl.style.transform = `translate(${((sh.x + wx + bx) * k).toFixed(2)}px, ${((sh.y + by) * k).toFixed(2)}px) rotate(${(sh.r + br).toFixed(3)}deg) scale(1.02)`;
  camEl.style.filter = tr.whip > 0.02 ? `blur(${(tr.whip * 7 * k).toFixed(2)}px)` : "none";
  // steady HUD: captions and honesty tags
  const hx = hudc.width / W0; hud.setTransform(1, 0, 0, 1, 0, 0); hud.clearRect(0, 0, hudc.width, hudc.height); hud.setTransform(hx, 0, 0, hx, 0, 0);
  try {
    if (s.sim) { const ka = E.out(clamp(lt / 0.4)); withT(hud, 1880, 36, 0, 1, () => tag(hud, s.sim, 0, 0, { size: 20, fill: C.violet, align: "right" }), ka); }
    if (portrait) domCaption(t); else drawCaptions(hud, t, s.cap === false ? false : s.cap === "top" ? "top" : "low", capScale);
  } catch (e) { report(e); }
  return i;
}
// portrait phones: the caption line as text under the frame, spoken words at full ink (same lines as on the frame)
let capLine = null, capSpans = [];
function domCaption(t) {
  const el = $("capdom"); if (!el) return; const l = captionAt(t);
  if (l !== capLine) { capLine = l; el.textContent = ""; capSpans = []; if (l) for (let i = l.a; i <= l.b; i++) { const sp = document.createElement("span"); sp.textContent = TL.words[i][0] + " "; el.appendChild(sp); capSpans.push([sp, TL.words[i][1]]); } }
  for (const [sp, w0] of capSpans) sp.className = t >= w0 - 0.05 ? "said" : "";
}
function lookFor(s, spec) {
  if (s.look) return s.look;
  if (!spec) return { grade: null, air: 0 };
  if (spec.set === "field" || spec.golden) return { grade: "warm", air: 1 };
  if (spec.set === "village") return { grade: "soft", air: 0.45 };
  if (spec.set === "bank") return { grade: "cool", air: 0 };
  return { grade: "soft", air: 0 };
}
function report(e) { const m = String(e && e.stack || e); if (m !== lastErr) { lastErr = m; console.error(m); } }

// ---------- player
const sound = new Sound(audio, CUES, DUR);
let playing = false, scrubbing = false, lastT = -1;
const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
function ui(t) { $("time").textContent = `${fmt(t)} / ${fmt(DUR)}`; if (!scrubbing) $("scrub").value = t.toFixed(2); $("bplay").textContent = playing ? "❚❚" : "▶"; $("bplay").setAttribute("aria-label", playing ? "Pause" : "Play"); }
async function play() {
  $("bigplay").hidden = true;
  if (audio.ended || audio.currentTime >= DUR - 0.05) audio.currentTime = 0;
  const si = sound.init().catch(report); // AudioContext is created synchronously inside the gesture
  try { await audio.play(); playing = true; } catch (e) { report(e); playing = false; }
  si.then(() => { if (playing) sound.start(audio.currentTime); });
  sound.sync(audio.currentTime, playing); ui(audio.currentTime);
}
function pause() { audio.pause(); playing = false; sound.sync(audio.currentTime, false); ui(audio.currentTime); }
function seek(t) { t = clamp(t, 0, DUR); try { audio.currentTime = t; } catch { } lastT = -1; render(t); ui(t); if (playing) sound.start(t); }
// adaptive quality: if frames run long, lower the GL pixel ratio and the 2D canvas size
let slow = 0, fast = 0, prevNow = 0;
function adapt(now) { const dt = now - prevNow; prevNow = now; if (!playing || dt > 200) return; if (dt > 24) { slow++; fast = 0; } else { fast++; slow = Math.max(0, slow - 1); } if (slow > 40) { slow = 0; if (glPR > 0.55) glPR -= 0.2; else if (canvasScale > 0.6) canvasScale -= 0.15; layout(); } if (fast > 600 && glPR < Math.min(devicePixelRatio || 1, 1.5)) { fast = 0; glPR = Math.min(glPR + 0.1, 1.5); layout(); } }
function loop(now) {
  adapt(now);
  const t = playing ? audio.currentTime : parseFloat($("scrub").value) || 0;
  if (playing) sound.sync(t, true);
  if (Math.abs(t - lastT) > 1e-4) { render(t); lastT = t; ui(t); }
  if (playing && audio.ended) { playing = false; sound.sync(t, false); ui(DUR); }
  requestAnimationFrame(loop);
}

async function boot() {
  try { await Promise.all([document.fonts.load('400 60px "Archivo Black"'), document.fonts.load('800 60px "Anek Kannada"', "ಪಹಣಿ ಹೊಸಹಳ್ಳಿ"), document.fonts.load('700 60px "Anek Kannada"', "Hosahalli")]); } catch (e) { report(e); }
  await loadImages();
  const want = q.get("gl") !== "off";
  if (want) { try { const { createGL, glAvailable } = await import("./gl.js"); if (glAvailable()) gl = createGL(glc, { low: (navigator.hardwareConcurrency || 8) < 4 }); } catch (e) { report(e); gl = null; } }
  layout(); addEventListener("resize", () => { layout(); lastT = -1; });
  window.film = { duration: DUR, cuts: SHOTS.map((s) => +s.a.toFixed(3)), seek, render: (t) => { render(t); return t; }, play, pause, get time() { return audio.currentTime; }, get soundReady() { return sound.ready; }, get playing() { return playing; }, gl: !!gl };
  if (staticT !== null) { render(staticT); document.documentElement.dataset.ready = "1"; return; }
  render(2.4); lastT = 0; ui(0); // poster: the count locked over the houses (kept until play or a seek); play starts from 0
  $("bigplay").onclick = play; $("bplay").onclick = () => (playing ? pause() : play());
  $("brestart").onclick = () => { seek(0); if (!playing) play(); };
  const sc = $("scrub"); sc.max = DUR.toFixed(2);
  sc.oninput = () => { scrubbing = true; seek(parseFloat(sc.value)); }; sc.onchange = () => { scrubbing = false; };
  $("bmute").onclick = () => { const m = !audio.muted; audio.muted = m; sound.muted = m; sound.apply(); $("bmute").setAttribute("aria-pressed", String(m)); $("bmute").textContent = m ? "🔇" : "🔊"; };
  $("bmusic").onclick = () => { sound.music = !sound.music; sound.apply(); $("bmusic").setAttribute("aria-pressed", String(sound.music)); };
  $("bfull").onclick = async () => { try { if (document.fullscreenElement) await document.exitFullscreen(); else await $("page").requestFullscreen(); } catch (e) { report(e); } setTimeout(layout, 120); };
  stage.addEventListener("click", (e) => { if (e.target === $("bigplay") || $("bigplay").contains(e.target)) return; playing ? pause() : play(); });
  addEventListener("keydown", (e) => { if (e.code === "Space") { e.preventDefault(); playing ? pause() : play(); } if (e.code === "ArrowRight") seek(audio.currentTime + 5); if (e.code === "ArrowLeft") seek(audio.currentTime - 5); });
  audio.addEventListener("pause", () => { if (playing && !audio.ended) { playing = false; sound.sync(audio.currentTime, false); ui(audio.currentTime); } });
  // the voice as an in-memory blob, so seeking works even where the server ignores byte ranges (kept if it fails)
  if (location.protocol !== "file:") fetch(audio.currentSrc || audio.src).then((r) => (r.ok ? r.blob() : null)).then((bl) => { if (!bl || playing || audio.currentTime > 0) return; audio.src = URL.createObjectURL(bl); }).catch(() => { });
  $("bigplay").disabled = false; $("bigplay").classList.remove("loading"); $("bigplay").querySelector(".lbl").textContent = "PLAY THE FILM";
  document.documentElement.dataset.ready = "1";
  requestAnimationFrame(loop);
}
boot();
