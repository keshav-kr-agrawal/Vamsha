// Live captions from the word stamps: one short group at a time, each word pops in on its own stamp,
// key words in marigold and a touch bigger. Archivo Black, paper fill, thick ink outline.
import { TL, clamp, E } from "./core.js";
import { C, FD, text, measure } from "./g2d.js";

const KEY = new Set(["forty-eight", "lakh", "dead", "rupee", "vamsha", "mahesh", "ragi", "forty", "moneylender", "nobody", "few", "ramaiah", "two", "bengaluru", "kannada", "gowramma", "every", "exact", "line", "nobody", "plain", "code", "no", "ai", "five", "quarter", "quarters", "refuses", "nothing", "hundred", "one", "not", "six", "killed", "offline", "command", "six", "lyzr", "plug-in", "lakshmi", "yes", "clean", "heir", "evidence", "cautious", "trust", "live", "consented", "verdict", "pilot", "district", "millisecond", "rule", "verified", "little", "never", "prove", "check", "stage", "locally", "agents", "rewrites", "sends", "twice"]);
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9\-']/g, "");
const groups = TL.captionGroups.map(([a, b]) => ({ a, b, t0: TL.words[a][1], t1: TL.words[b][2] }));

export function captionAt(t) { for (let i = groups.length - 1; i >= 0; i--) { const g = groups[i]; if (t >= g.t0 - 0.02) { const next = groups[i + 1]; const end = next ? Math.min(next.t0 - 0.02, g.t1 + 0.6) : g.t1 + 0.8; return t < end ? g : null; } } return null; }

export function drawCaptions(g, t, mode = "low") {
  if (mode === false) return;
  const grp = captionAt(t); if (!grp) return;
  const size = 70, words = []; for (let i = grp.a; i <= grp.b; i++) words.push(TL.words[i]);
  const sp = measure(g, " ", size) * 1.1; const ws = words.map((w) => measure(g, w[0], size * (KEY.has(norm(w[0])) ? 1.12 : 1)));
  const tot = ws.reduce((a, b) => a + b, 0) + sp * (words.length - 1);
  let x = 960 - tot / 2; const y = mode === "top" ? 110 : 990;
  words.forEach((w, i) => {
    const k = clamp((t - w[1] + 0.06) / 0.16); const key = KEY.has(norm(w[0]));
    if (k > 0) {
      const e = E.outBack(k), s = size * (key ? 1.12 : 1) * (0.7 + 0.3 * e);
      g.save(); g.globalAlpha = clamp(k * 2.5);
      text(g, w[0], x + ws[i] / 2, y + (1 - E.out(k)) * 18, s, { f: FD, color: key ? C.gold : C.card, stroke: C.ink, sw: 15, drop: 7 });
      g.restore();
    }
    x += ws[i] + sp;
  });
}
