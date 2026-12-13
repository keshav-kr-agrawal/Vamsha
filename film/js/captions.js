// Calm phrase captions in a clean lower third. The word stamps' caption groups are joined into short phrase lines
// (break on punctuation, at most 7 words / 40 characters), shown whole on a paper pill. Words not yet spoken sit at
// low ink; one key word per line gets a marigold underline when it is spoken. No pops, no scale, no jitter.
import { TL, clamp, E } from "./core.js";
import { C, FD, text, measure, rr } from "./g2d.js";

// key words, best first: the line underlines the first of these it contains
const KEY = ["lakh", "dead", "rupee", "vamsha", "mahesh", "ragi", "ramaiah", "politely", "moneylender", "nobody", "two", "kannada", "own", "janai", "phone", "gowramma", "tree", "ai", "never", "decide", "owns", "six", "gate", "first", "reader", "line", "second", "interviewer", "third", "eight", "plain", "only", "four", "plan", "co-heir", "notices", "cautious", "five", "quarters", "quarter", "fair", "refused", "nothing", "law", "fifth", "fraction", "synthetic", "none", "flawed", "clean", "lakshmi", "yes", "same", "check", "saved", "crashed", "nine", "forty", "lost", "twice", "offline", "command", "locally", "lyzr", "plug-in", "state", "rules", "verified", "assumption", "hundred", "helper", "little", "paper", "moving", "prove", "bank", "field", "file", "families"];
const RANK = new Map(KEY.map((k, i) => [k, i]));
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9\-']/g, "").replace(/'s$/, "");

// build phrase lines from the caption groups
const lines = [];
{
  let cur = null;
  const flush = () => { if (cur) lines.push(cur); cur = null; };
  for (const [a, b] of TL.captionGroups) {
    const words = TL.words.slice(a, b + 1), txt = words.map((w) => w[0]).join(" ");
    if (cur) {
      const gap = words[0][1] - TL.words[cur.b][2], n = cur.b - cur.a + 1 + words.length, len = cur.txt.length + 1 + txt.length;
      if (gap > 0.35 || n > 7 || len > 40 || /[.,:;?!]$/.test(TL.words[cur.b][0])) flush();
    }
    if (!cur) cur = { a, b, txt }; else { cur.b = b; cur.txt += " " + txt; }
  }
  flush();
  lines.forEach((l) => {
    l.t0 = TL.words[l.a][1]; l.t1 = TL.words[l.b][2];
    let best = -1, br = 1e9; for (let i = l.a; i <= l.b; i++) { const r = RANK.get(norm(TL.words[i][0])); if (r !== undefined && r < br) { br = r; best = i; } }
    l.key = best;
  });
  lines.forEach((l, i) => { const n = lines[i + 1]; l.end = n ? Math.min(n.t0 - 0.06, l.t1 + 0.7) : l.t1 + 0.9; });
}
export const CAPTION_LINES = lines;

export function captionAt(t) { for (let i = lines.length - 1; i >= 0; i--) { const l = lines[i]; if (t >= l.t0 - 0.12) return t < l.end ? l : null; } return null; }

// scale > 1 on small stages (phones) so the line stays readable; a line too wide for the frame wraps onto two rows
export function drawCaptions(g, t, mode = "low", scale = 1) {
  if (mode === false) return;
  const l = captionAt(t); if (!l) return;
  const size = Math.round(42 * scale), words = TL.words.slice(l.a, l.b + 1);
  const sp = measure(g, " ", size) * 1.05, ws = words.map((w) => measure(g, w[0], size));
  const padX = 34 * scale, rowH = size * 1.38, maxW = 1800 - padX * 2;
  const tot = ws.reduce((a, b) => a + b, 0) + sp * (words.length - 1);
  let rows = [[0, words.length]];
  if (tot > maxW && words.length > 1) { let acc = 0, cut = 1, best = 1e9; for (let i = 0; i < words.length - 1; i++) { acc += ws[i] + sp; const d = Math.abs(acc - (tot - acc)); if (d < best) { best = d; cut = i + 1; } } rows = [[0, cut], [cut, words.length]]; }
  const rw = rows.map(([a, b]) => ws.slice(a, b).reduce((x, y) => x + y, 0) + sp * (b - a - 1)), W = Math.max(...rw);
  const inK = clamp((t - (l.t0 - 0.12)) / 0.2), outK = clamp((l.end - t) / 0.16), a = E.out(Math.min(inK, outK));
  const H = rows.length * rowH + 74 - rowH * 0.95 + (scale - 1) * 20, base = mode === "top" ? 92 : 1080 - 104 - (H - 74) / 2;
  const cy = base + (1 - E.out(inK)) * 10;
  g.save(); g.globalAlpha = a;
  g.fillStyle = "rgba(36,23,38,.18)"; rr(g, 960 - W / 2 - padX + 5, cy - H / 2 + 6, W + padX * 2, H, 20); g.fill();
  g.fillStyle = "rgba(255,251,240,.96)"; rr(g, 960 - W / 2 - padX, cy - H / 2, W + padX * 2, H, 20); g.fill();
  g.lineWidth = 3; g.strokeStyle = C.ink; g.stroke();
  rows.forEach(([ra, rb], r) => {
    let x = 960 - rw[r] / 2; const y = cy - ((rows.length - 1) * rowH) / 2 + r * rowH;
    for (let i = ra; i < rb; i++) {
      const w = words[i], said = clamp((t - w[1] + 0.05) / 0.14), idx = l.a + i;
      g.globalAlpha = a * (0.4 + 0.6 * said);
      if (idx === l.key && said > 0) { g.fillStyle = C.gold; rr(g, x - 2, y + size * 0.48, (ws[i] + 4) * E.out(said), 8 * scale, 4); g.fill(); }
      text(g, w[0], x + ws[i] / 2, y - 1, size, { f: FD, color: C.ink });
      x += ws[i] + sp;
    }
  });
  g.restore();
}
