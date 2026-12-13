// The player. The voice <audio> element is the clock: every frame is render(audio.currentTime).
// ?t=SECONDS renders one still (no audio), ?gl=off forces the illustrated fallback.
import { TL, clamp, prog, E } from "./core.js";
import { SHOTS, LAYERS, CUES, shotAt, shakeAt, loadImages } from "./shots.js";
import { C, W0, H0, paperBG, speedLines, flash, tag, withT, ambient } from "./g2d.js";
import { drawCaptions } from "./captions.js";
import { Sound } from "./audio.js";
import { paintFallback } from "./fallback.js";

const $ = (id) => document.getElementById(id);
const q = new URLSearchParams(location.search);
const DUR = TL.duration;
const stage = $("stage"), camEl = $("cam"), glc = $("gl"), fxc = $("fx"), hudc = $("hud"), audio = $("voice");
const fx = fxc.getContext("2d"), hud = hudc.getContext("2d");
const staticT = q.has("t") ? clamp(parseFloat(q.get("t")) || 0, 0, DUR) : null;
if (staticT !== null) document.body.classList.add("static");

let gl = null, glPR = Math.min(devicePixelRatio || 1, 1.5), canvasScale = 1, stageW = 960, stageH = 540, ctlH = 0;
let lastErr = "";

function layout() {
  const ctl = $("controls"); ctlH = staticT !== null ? 0 : ctl.offsetHeight + 14;
  const pad = staticT !== null ? 0 : 24, W = innerWidth - pad - 12, H = innerHeight - pad - ctlH - 12;
  stageW = Math.floor(Math.max(160, Math.min(W, H * 16 / 9))); stageH = Math.round(stageW * 9 / 16);
  if (staticT !== null) { stageW = innerWidth; stageH = Math.round(innerWidth * 9 / 16); }
  stage.style.width = stageW + "px"; stage.style.height = stageH + "px"; ctl.style.width = Math.max(stageW, Math.min(innerWidth - 24, 520)) + "px";
  const dpr = Math.min(devicePixelRatio || 1, 2), px = Math.min(W0, Math.round(stageW * dpr * canvasScale));
  [fxc, hudc].forEach((c) => { if (c.width !== px) { c.width = px; c.height = Math.round(px * 9 / 16); } });
  if (gl) gl.setSize(stageW, stageH, Math.min(glPR, (W0 * 1.0) / stageW));
}

function shotTransition(t, i) {
  // incoming transition of shot i (and the tail of the previous shot)
  const s = SHOTS[i], n = SHOTS[i + 1]; let whip = 0, fl = 0, dir = 1;
  if (s.tin === "whip") whip = Math.max(whip, 1 - clamp((t - s.a) / 0.16));
  if (n && n.tin === "whip") whip = Math.max(whip, clamp((t - (n.a - 0.12)) / 0.12));
  if (s.tin === "flash") fl = 1 - clamp((t - s.a) / 0.09);
  dir = i % 2 ? 1 : -1; return { whip, fl, dir };
}

export function render(t) {
  t = clamp(t, 0, DUR);
  const i = shotAt(t), s = SHOTS[i], lt = t - s.a, u = clamp(lt / Math.max(0.01, s.b - s.a));
  const tr = shotTransition(t, i);
  let spec = null;
  try { spec = s.gl ? s.gl(t, lt, u) : null; } catch (e) { report(e); }
  const sx = fxc.width / W0;
  fx.setTransform(1, 0, 0, 1, 0, 0); fx.clearRect(0, 0, fxc.width, fxc.height); fx.setTransform(sx, 0, 0, sx, 0, 0);
  if (spec && gl) {
    glc.style.visibility = "visible";
    try { gl.render(spec, t); } catch (e) { report(e); }
    const blur = Math.max(spec.blur || 0, tr.whip * 9); glc.style.filter = blur > 0.2 ? `blur(${(blur * stageW / 1920).toFixed(2)}px)` : "none";
  } else {
    glc.style.visibility = "hidden";
    try { if (spec) paintFallback(fx, spec, t); else { if (s.bg) s.bg(fx, t, lt, u); else paperBG(fx); if (s.amb !== false && q.get("amb") !== "off") ambient(fx, t, i * 7 + 3); } } catch (e) { report(e); }
  }
  // in-shot camera cuts: a new framing (focus point, zoom, roll) on a word stamp, drifting until the next one
  let cut = null; if (s.cuts) for (let k = 0; k < s.cuts.length; k++) if (t >= s.cuts[k][0]) cut = [s.cuts[k], s.cuts[k + 1] ? s.cuts[k + 1][0] : s.b];
  try {
    if (cut) { const [[c0, fxp, fyp, z, r = 0], c1] = cut, cu = clamp((t - c0) / Math.max(0.1, c1 - c0)), zz = z * (1 + 0.06 * cu); fx.save(); fx.translate(960, 540); fx.rotate(r + cu * 0.01); fx.scale(zz, zz); fx.translate(-fxp - cu * 20, -fyp); }
    if (s.fg) s.fg(fx, t, lt, u);
    if (cut) fx.restore();
  } catch (e) { report(e); }
  for (const L of LAYERS) if (t >= L.a && t < L.b) try { L.draw(fx, t); } catch (e) { report(e); }
  speedLines(fx, tr.whip, { dir: tr.dir, seed: i * 3 + 1, color: "rgba(255,251,240,.9)" });
  speedLines(fx, tr.whip * 0.8, { dir: tr.dir, seed: i * 3 + 2, color: C.ink, n: 26 });
  flash(fx, tr.fl, C.card);
  // camera shake on impacts + whip shove, outside the canvases
  const sh = shakeAt(t), k = stageW / 1920, wx = tr.whip * tr.dir * 70;
  camEl.style.transform = `translate(${((sh.x + wx) * k).toFixed(2)}px, ${(sh.y * k).toFixed(2)}px) rotate(${sh.r.toFixed(3)}deg) scale(${(1.03 + Math.abs(sh.x) * 0.0008).toFixed(4)})`;
  // steady HUD: captions and honesty tags
  const hx = hudc.width / W0; hud.setTransform(1, 0, 0, 1, 0, 0); hud.clearRect(0, 0, hudc.width, hudc.height); hud.setTransform(hx, 0, 0, hx, 0, 0);
  try {
    if (s.sim) { const ka = E.outBack(clamp(lt / 0.25)); withT(hud, 1880, 40, 0, 1, () => tag(hud, s.sim, 0, 0, { size: 22, fill: C.violet, align: "right" }), ka); }
    drawCaptions(hud, t, s.cap === false ? false : s.cap === "top" ? "top" : "low");
  } catch (e) { report(e); }
  return i;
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
  window.film = { duration: DUR, seek, render: (t) => { render(t); return t; }, play, pause, get time() { return audio.currentTime; }, get soundReady() { return sound.ready; }, get playing() { return playing; }, gl: !!gl };
  if (staticT !== null) { render(staticT); document.documentElement.dataset.ready = "1"; return; }
  render(1.75); ui(0); // poster: the count locked over the houses; play starts from 0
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
  document.documentElement.dataset.ready = "1";
  requestAnimationFrame(loop);
}
boot();
