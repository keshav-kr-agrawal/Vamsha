// Calm phrase captions in a clean lower third. The word stamps' caption groups are joined into short phrase lines
// (break on punctuation, at most 7 words / 40 characters), shown whole on a paper pill. Words not yet spoken sit at
// low ink; one key word per line gets a marigold underline when it is spoken. No pops, no scale, no jitter.
import { TL, clamp, E } from "./core.js";
import { C, FD, text, measure, rr } from "./g2d.js";

// key words, best first: the line underlines the first of these it contains
const KEY = ["forty-eight", "lakh", "dead", "rupee", "vamsha", "mahesh", "moneylender", "nobody", "few", "ramaiah", "bengaluru", "kannada", "gowramma", "every", "exact", "plain", "ai", "five", "quarters", "quarter", "refuses", "line", "nothing", "forty", "flawed", "six", "rewrites", "offline", "command", "agents", "record", "co-heirs", "notices", "value", "locally", "lyzr", "plug-in", "lakshmi", "yes", "clean", "tree", "evidence", "cautious", "same", "trust", "live", "consented", "verdict", "pilot", "centres", "millisecond", "state", "lender", "verified", "staff", "little", "waiting", "prove", "check"];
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

export function drawCaptions(g, t, mode = "low") {
  if (mode === false) return;
  const l = captionAt(t); if (!l) return;
  const size = 42, words = TL.words.slice(l.a, l.b + 1);
  const sp = measure(g, " ", size) * 1.05, ws = words.map((w) => measure(g, w[0], size));
  const tot = ws.reduce((a, b) => a + b, 0) + sp * (words.length - 1);
  const inK = clamp((t - (l.t0 - 0.12)) / 0.2), outK = clamp((l.end - t) / 0.16), a = E.out(Math.min(inK, outK));
  const cy = mode === "top" ? 92 : 976 + (1 - E.out(inK)) * 10, padX = 34, H = 74;
  g.save(); g.globalAlpha = a;
  g.fillStyle = "rgba(36,23,38,.18)"; rr(g, 960 - tot / 2 - padX + 5, cy - H / 2 + 6, tot + padX * 2, H, 20); g.fill();
  g.fillStyle = "rgba(255,251,240,.96)"; rr(g, 960 - tot / 2 - padX, cy - H / 2, tot + padX * 2, H, 20); g.fill();
  g.lineWidth = 3; g.strokeStyle = C.ink; g.stroke();
  let x = 960 - tot / 2;
  words.forEach((w, i) => {
    const said = clamp((t - w[1] + 0.05) / 0.14), idx = l.a + i;
    g.globalAlpha = a * (0.4 + 0.6 * said);
    if (idx === l.key && said > 0) { g.fillStyle = C.gold; rr(g, x - 2, cy + 20, (ws[i] + 4) * E.out(said), 8, 4); g.fill(); }
    text(g, w[0], x + ws[i] / 2, cy - 1, size, { f: FD, color: C.ink });
    x += ws[i] + sp;
  });
  g.restore();
}
