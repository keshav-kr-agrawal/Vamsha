// When WebGL is not available, each 3D shot is painted as a flat illustrated plate with parallax from the
// same camera spec, so the film still plays (all 2D graphics, captions and sound are unchanged).
import { clamp, lerp, hash } from "./core.js";
import { C, rr, card, text, FB } from "./g2d.js";
import { kaShape, inKA } from "./map.js";

const hills = (g, base, amp, col, ph, ox) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, 1080); for (let x = 0; x <= 1920; x += 24) { const u = (x + ox) / 1920 * 6.283; g.lineTo(x, base - amp * (0.5 * Math.sin(u * 1.5 + ph) + 0.3 * Math.sin(u * 3.7 + ph * 2) + 0.2 * Math.sin(u * 7 + ph * 3))); } g.lineTo(1920, 1080); g.fill(); };
function person(g, x, y, s, body, lower, act) {
  g.save(); g.translate(x, y); g.scale(s, s); g.lineWidth = 8; g.strokeStyle = C.ink;
  g.fillStyle = lower; rr(g, -30, -60, 60, 60, 8); g.fill(); g.stroke();
  g.fillStyle = body; rr(g, -32, -140, 64, 84, 10); g.fill(); g.stroke();
  g.fillStyle = "#f4ecdf"; g.beginPath(); g.arc(0, -180, 38, 0, 7); g.fill(); g.stroke();
  if (act === "cheer") { g.beginPath(); g.moveTo(-30, -130); g.lineTo(-60, -210); g.moveTo(30, -130); g.lineTo(60, -210); g.stroke(); }
  g.restore();
}
const COL = { mahesh: ["#6f8fb3", "#f2eadb"], maheshfield: ["#8a8c5a", "#e9dfc6"], gowramma: ["#c8321e", "#5a3e8e"], lakshmi: ["#5a3e8e", "#e9a71b"], officer: ["#7ea6c4", "#3d4a63"], lender: ["#e9dfc6", "#f4efe2"], helper: ["#2f6b3a", "#2a3552"] };

export function paintFallback(g, spec, t) {
  const c = spec.cam, yaw = Math.atan2(c.l[0] - c.p[0], -(c.l[2] - c.p[2])), ox = yaw * 900 + c.p[0] * 40, oy = (c.p[1] - 1.6) * 18;
  const indoor = spec.set === "bank" || spec.set === "flat";
  if (indoor) {
    g.fillStyle = spec.set === "bank" ? "#d9e6cf" : "#f2e1cc"; g.fillRect(0, 0, 1920, 1080);
    g.fillStyle = spec.set === "bank" ? "#5f8a6e" : "#e8d3c0"; g.fillRect(0, 640 + oy, 1920, 100);
    g.fillStyle = spec.set === "bank" ? "#c9b79c" : "#d9cdb6"; g.fillRect(0, 740 + oy, 1920, 400);
    if (spec.set === "bank") { card(g, 300 - ox % 200, 560 + oy, 1320, 180, { fill: "#56473c", sh: 0 }); card(g, 640 - ox * 0.2, 120, 640, 110, { fill: "#2a5f4a", sh: 0 }); text(g, "VILLAGE CO-OP BANK", 960 - ox * 0.2, 176, 40, { color: "#fff1c8" }); }
    else { card(g, 500 - ox * 0.3, 160, 800, 440, { fill: "#9fd0ee", sh: 0 }); for (let i = 0; i < 14; i++) { g.fillStyle = "#8fa6b8"; g.fillRect(520 - ox * 0.3 + i * 56, 600 - 80 - hash(i, 3) * 200, 40, 200); } }
  } else if (spec.set === "dots") {
    // the houses fill the same stylised Karnataka as the 3D shot, on the right of the frame
    g.fillStyle = "#a9c98f"; g.fillRect(0, 0, 1920, 1080); const k = spec.dots ?? 1, n = Math.floor(1800 * k), z = clamp(150 / c.p[1], 1, 3.2);
    g.save(); g.translate(1370, 560); g.scale(z, z); g.translate(-1370, -560);
    kaShape(g, 1060, 150, 620, 820, { fill: "#d6e8c4", lw: 5, hatch: false });
    let m = 0; for (let i = 0; m < n && i < 9000; i++) { const u = hash(i, 1), v = hash(i, 2); if (!inKA(u, v)) continue; m++; const x = 1060 + u * 620, y = 150 + v * 820; g.fillStyle = ["#f2ead8", "#e8c15a", "#6fb7c4", "#e59a9a", "#8fc27a"][i % 5]; g.fillRect(x - 4, y - 3, 8, 7); g.fillStyle = "#9a5238"; g.fillRect(x - 5, y - 7, 10, 4); }
    g.restore();
  } else {
    const sky = g.createLinearGradient(0, 0, 0, 600); const gold = spec.golden; sky.addColorStop(0, gold ? "#f3b27e" : "#7fc2e8"); sky.addColorStop(1, gold ? "#ffe9c6" : "#dff1f2"); g.fillStyle = sky; g.fillRect(0, 0, 1920, 1080);
    const hz = 520 + oy - (c.l[1] - c.p[1]) * 200;
    hills(g, hz - 40, 60, "#a9c9cb", 1, ox * 0.2); hills(g, hz, 40, "#86b693", 2.5, ox * 0.4); hills(g, hz + 30, 20, "#69a066", 4, ox * 0.6);
    g.fillStyle = spec.set === "field" ? "#86a04e" : "#c4beb0"; g.fillRect(0, hz + 40, 1920, 1080);
    if (spec.set === "field") { g.strokeStyle = "#6f8f40"; g.lineWidth = 10; for (let i = -20; i <= 20; i++) { g.beginPath(); g.moveTo(960 + i * 30 - ox * 0.05, hz + 40); g.lineTo(960 + i * 260 - ox, 1080); g.stroke(); } }
    else { for (let i = 0; i < 8; i++) { const x = ((i * 300 - ox) % 2400 + 2400) % 2400 - 240; card(g, x, hz - 180, 260, 220, { fill: ["#f2ead8", "#6fb7c4", "#e8c15a", "#8fc27a"][i % 4], sh: 0 }); g.fillStyle = "#9a5238"; g.beginPath(); g.moveTo(x - 20, hz - 180); g.lineTo(x + 130, hz - 260); g.lineTo(x + 280, hz - 180); g.fill(); } }
  }
  (spec.cast || []).forEach(([id, x, z], i) => { const base = id.replace(/[0-9]$/, ""), col = COL[base] || COL.mahesh; const dx = (x - c.p[0]), dz = Math.max(0.6, Math.abs(z - c.p[2])); person(g, 960 + dx / dz * 900, 760 + 300 / dz, clamp(3 / dz, 0.4, 3), col[0], col[1], spec.cast[i][4]); });
  void lerp; void FB;
}
