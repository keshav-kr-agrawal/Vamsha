// Renders the SYNTHETIC demo papers (core/papers.mjs) to PNG images in web/papers/, the way a phone photo or a
// portal download would arrive at the desk. Dev-only: needs Playwright (preinstalled in the build environment).
// Run: node scripts/make-papers.mjs            -> web/papers/<case>/<paper>.png + web/papers/index.json
// The benchmark imports renderPapers() to make its own degraded and forged variants.
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url"; import { createRequire } from "node:module";
import { CASES, KINDS, paperLines } from "../core/papers.mjs";
import { rng } from "../core/rng.mjs";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const font = "file://" + path.join(root, "web/fonts/anek-kannada-kn.woff2");
const fontL = "file://" + path.join(root, "web/fonts/anek-kannada-latin.woff2");

// A signature drawn as one pen stroke from a seed: the same seed is the same hand.
export function signatureSvg(seed, w = 260, h = 70) {
  const r = rng([...String(seed)].reduce((a, c) => a * 31 + c.charCodeAt(0), 7));
  let x = 10, d = `M ${x} ${h * 0.6}`;
  const n = 9 + Math.floor(r() * 5);
  for (let i = 0; i < n; i++) {
    const nx = x + (w - 30) / n; const up = 8 + r() * (h * 0.45); const dn = h * 0.55 + r() * (h * 0.35);
    d += ` C ${x + 6} ${up}, ${nx - 10} ${dn}, ${nx} ${h * (0.35 + r() * 0.35)}`; x = nx;
  }
  d += ` M 14 ${h * 0.78} Q ${w / 2} ${h * (0.7 + r() * 0.2)} ${w - 20} ${h * 0.74}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><path d="${d}" fill="none" stroke="#1d2b6b" stroke-width="2.2" stroke-linecap="round"/></svg>`;
}

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
export function paperHtml(p, { degrade } = {}) {
  const lines = paperLines(p);
  const body = lines.map((l, i) => {
    const sig = /^Signature/.test(l) && p.sig ? `<span class="sig">${signatureSvg(p.sig)}</span>` : "";
    return `<div class="l${i === 0 ? " h" : ""}">${esc(l)}${sig}</div>`;
  }).join("");
  const old = degrade === "old"; const blur = degrade === "blur";
  return `<!doctype html><meta charset="utf-8"><style>
  @font-face{font-family:K;src:url(${font})} @font-face{font-family:K;src:url(${fontL});unicode-range:U+0000-024F}
  body{margin:0;background:${old ? "#b9a47a" : "#e9e6df"}}
  .page{width:1000px;margin:24px;padding:36px 44px;background:${old ? "#d8c49a" : "#fdfcf7"};border:1px solid #bbb;
    font:24px/1.5 K, "Noto Sans Kannada", sans-serif;color:${old ? "#4a3b22" : "#1b1b1b"};
    ${old ? "transform:rotate(-1.6deg);filter:blur(1.5px) contrast(.7);font-style:italic;letter-spacing:1px" : ""}
    ${blur ? "transform:rotate(.8deg);filter:blur(.9px) contrast(.8) brightness(.93)" : ""}}
  .l{padding:4px 0;border-bottom:1px solid ${old ? "transparent" : "#ece9df"};display:flex;align-items:center;gap:18px}
  .h{font-weight:600;border-bottom:2px solid #333;margin-bottom:8px}
  .sig svg{display:block}
  ${old ? ".page{background-image:repeating-radial-gradient(circle at 30% 40%,rgba(80,50,10,.18) 0 2px,transparent 2px 9px)}" : ""}
  </style><div class="page" id="p">${body}</div>`;
}

export async function renderPapers(items, outDir) {
  const { chromium } = require("playwright");
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1100, height: 900 } });
  fs.mkdirSync(outDir, { recursive: true });
  for (const it of items) {
    await pg.setContent(paperHtml(it.paper, { degrade: it.degrade || it.paper.degrade }));
    await pg.evaluate(() => document.fonts.ready);
    await pg.locator("#p").screenshot({ path: path.join(outDir, it.file) });
  }
  await b.close();
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const out = path.join(root, "web/papers"); const index = [];
  const items = [];
  for (const c of CASES) {
    const all = [...c.papers, ...(c.later ? [c.later] : [])];
    for (const p of all) items.push({ paper: p, file: `${c.key}-${p.id}.png` });
    index.push({ key: c.key, label: c.label,
      papers: c.papers.map((p) => ({ id: p.id, kind: p.kind, title: KINDS[p.kind], file: `papers/${c.key}-${p.id}.png` })),
      later: c.later ? { id: c.later.id, kind: c.later.kind, title: KINDS[c.later.kind], file: `papers/${c.key}-${c.later.id}.png` } : null });
  }
  await renderPapers(items, out);
  fs.writeFileSync(path.join(out, "index.json"), JSON.stringify(index, null, 1));
  console.log(`${items.length} synthetic papers -> web/papers/`);
}
