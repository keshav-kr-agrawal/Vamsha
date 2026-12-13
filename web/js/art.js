// Vamsha's drawings, all from real case data: the record card, the heir tree, the plot split by shares,
// and the scrubbed "record becomes the tree" sequence. No images; everything is drawn in code.
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();

export function rtcCard(lines, lit = 9, { compact = false } = {}) {
  return `<div class="rtc${compact ? " rtc--compact" : ""}" aria-label="Synthetic RTC record">${lines.map((l, i) => {
    const [kn, rest] = l.includes(" / ") && l.indexOf(":") > 0 ? [l.slice(0, l.indexOf(":")), l.slice(l.indexOf(":") + 1)] : [l, ""];
    return `<div class="rtc__line${i + 1 === lit ? " is-lit" : ""}" data-line="${i + 1}"><span class="rtc__n">${i + 1}</span><span class="rtc__k">${esc(kn)}</span><span class="rtc__v">${esc(rest)}</span></div>`; }).join("")}</div>`;
}

// Groups heirs into branches: direct heirs hang from the root; heirs "in the branch of X" hang from X, drawn as died.
export function treeModel(owner, shares) {
  const direct = [], branches = new Map();
  for (const s of shares) { const m = /branch of ([^)]+)\)/.exec(s.rule || ""); if (m) { if (!branches.has(m[1])) branches.set(m[1], []); branches.get(m[1]).push(s); } else direct.push(s); }
  const kids = [...direct.map((s) => ({ ...s, kids: [] })), ...[...branches].map(([name, ks]) => ({ name, relation: "son", died: true, share: null, kids: ks }))];
  return { owner, kids };
}

export function treeSvg(owner, shares, { width = 640, height = 340, dark = false } = {}) {
  const t = treeModel(owner, shares); const n = t.kids.length; const ink = dark ? "var(--paper)" : "var(--ink)";
  const rootX = width / 2, rootY = 44, rowY = 170, gY = 280;
  const xs = t.kids.map((_, i) => (width / (n + 1)) * (i + 1));
  let s = `<svg class="tree" viewBox="0 0 ${width} ${height}" role="img" aria-label="Heir tree of ${esc(owner)}: ${shares.map((x) => esc(x.name) + " " + x.share).join(", ")}">`;
  s += `<g class="tree__links" fill="none" style="stroke:${dark ? "var(--moss-300)" : "var(--moss-600)"}" stroke-width="1.4">`;
  t.kids.forEach((k, i) => { s += `<path pathLength="1" d="M${rootX} ${rootY + 22} C ${rootX} ${rowY - 40}, ${xs[i]} ${rootY + 70}, ${xs[i]} ${rowY - 18}" ${k.died ? 'stroke-dasharray="0.02 0.02"' : ""}/>`;
    k.kids.forEach((g, j) => { const gx = xs[i] + (j - (k.kids.length - 1) / 2) * 92; s += `<path pathLength="1" d="M${xs[i]} ${rowY + 26} C ${xs[i]} ${gY - 40}, ${gx} ${rowY + 60}, ${gx} ${gY - 18}"/>`; }); });
  s += `</g><g class="tree__root"><text x="${rootX}" y="${rootY}" text-anchor="middle" style="fill:${ink}" font-size="20" font-weight="500">${esc(owner)}</text><text x="${rootX}" y="${rootY + 18}" text-anchor="middle" style="fill:${dark ? "var(--moss-300)" : "var(--muted)"}" font-size="11" letter-spacing=".06em">ON THE RECORD · DIED</text></g>`;
  const node = (x, y, k) => `<g class="tree__node${k.died ? " is-died" : ""}"><text x="${x}" y="${y}" text-anchor="middle" style="fill:${ink}" font-size="15" font-weight="500">${esc(k.name)}</text><text x="${x}" y="${y + 16}" text-anchor="middle" style="fill:${dark ? "var(--moss-300)" : "var(--muted)"}" font-size="10.5" letter-spacing=".05em">${k.died ? "DIED EARLIER · ONE SHARE" : esc(String(k.relation).replace("_", "'S ").toUpperCase())}</text>${k.share ? `<text x="${x}" y="${y + 38}" text-anchor="middle" class="tree__share" font-size="17" font-weight="500">${k.share}</text>` : ""}</g>`;
  t.kids.forEach((k, i) => { s += node(xs[i], rowY, k); k.kids.forEach((g, j) => { s += node(xs[i] + (j - (k.kids.length - 1) / 2) * 92, gY, g); }); });
  return s + "</svg>";
}

const frac = (f) => { const [a, b] = String(f).split("/").map(Number); return b ? a / b : a; };
export function plotSvg(shares, { width = 640, height = 120 } = {}) {
  let x = 0; let s = `<svg class="plot" viewBox="0 0 ${width} ${height}" role="img" aria-label="The plot split by share">`;
  shares.forEach((h, i) => { const w = frac(h.share) * width; s += `<g><rect x="${x + 1}" y="1" width="${Math.max(0, w - 2)}" height="${height - 2}" rx="3" style="fill:${i % 2 ? "var(--ochre-300)" : "var(--ochre-100)"};stroke:var(--ochre-700)" stroke-width="1"/><text x="${x + w / 2}" y="${height / 2 - 4}" text-anchor="middle" font-size="14" font-weight="500" style="fill:var(--ink)">${esc(h.name)}</text><text x="${x + w / 2}" y="${height / 2 + 16}" text-anchor="middle" font-size="13" style="fill:var(--ochre-700)">${h.share}</text></g>`; x += w; });
  return s + "</svg>";
}

// The scrubbed sequence for the landing page: p in [0, 1].
export function drawScene(ctx, W, H, p, data) {
  const C = { paper: css("--paper"), ink: css("--moss-900"), moss3: css("--moss-300"), moss6: css("--moss-600"), ochre: css("--ochre-500"), ochre1: css("--ochre-100"), ochre7: css("--ochre-700"), violet: css("--violet-500") };
  const ease = (t) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3); const seg = (a, b) => ease((p - a) / (b - a));
  ctx.clearRect(0, 0, W, H);
  const u = Math.min(W, H) / 100; ctx.textBaseline = "middle"; ctx.textAlign = "left";
  // 1. the record
  const recA = 1 - seg(0.28, 0.42); const cardW = Math.min(W * 0.62, 112 * u), cardX = (W - cardW) / 2, lh = 4.6 * u, cardY = H * 0.5 - (data.rtc.length * lh) / 2;
  if (recA > 0.01) {
    ctx.globalAlpha = recA; ctx.fillStyle = C.paper; ctx.fillRect(cardX - 3 * u, cardY - 4 * u, cardW + 6 * u, data.rtc.length * lh + 8 * u);
    data.rtc.forEach((l, i) => { const lit = i === 8; const a = 0.35 + 0.65 * seg(0.0 + i * 0.01, 0.06 + i * 0.01);
      if (lit) { ctx.fillStyle = C.ochre1; ctx.fillRect(cardX - 1.5 * u, cardY + i * lh - lh / 2 + 2, cardW + 3 * u, lh - 4); }
      ctx.globalAlpha = recA * a; ctx.fillStyle = lit ? C.ink : C.moss6; ctx.font = `${lit ? 500 : 400} ${1.9 * u}px "Anek Kannada"`;
      ctx.fillText(`${i + 1}  ${l.length > 78 ? l.slice(0, 76) + "…" : l}`, cardX, cardY + i * lh); ctx.globalAlpha = recA; });
    ctx.globalAlpha = 1;
  }
  // 2. the owner's name lifts off line 9 and becomes the root
  const lift = seg(0.18, 0.42); const rootX = W / 2, rootY = H * 0.16;
  const fromX = cardX + 22 * u, fromY = cardY + 8 * lh; const nx = fromX + (rootX - fromX) * lift, ny = fromY + (rootY - fromY) * lift;
  if (p > 0.12) { ctx.fillStyle = p < 0.42 ? C.ink : C.paper; ctx.font = `500 ${(2.2 + 2.2 * lift) * u}px "Anek Kannada"`; ctx.textAlign = "center"; ctx.fillText(data.owner, nx, ny);
    if (lift > 0.98) { ctx.font = `400 ${1.4 * u}px "Anek Kannada"`; ctx.fillStyle = C.moss3; ctx.fillText("ON THE RECORD · DIED " + data.died, rootX, rootY + 4.2 * u); } }
  // 3. branches grow to the heirs
  const grow = seg(0.44, 0.72); const t = data.tree; const n = t.kids.length; const rowY = H * 0.48;
  const xs = t.kids.map((_, i) => (W / (n + 1)) * (i + 1));
  if (grow > 0) {
    ctx.strokeStyle = C.moss3; ctx.lineWidth = Math.max(1, 0.22 * u);
    t.kids.forEach((k, i) => { const g = Math.min(1, Math.max(0, grow * 1.25 - i * 0.08)); if (g <= 0) return;
      ctx.setLineDash(k.died ? [0.8 * u, 0.8 * u] : []); ctx.beginPath();
      const steps = 40; for (let s = 0; s <= steps * g; s++) { const q = s / steps; const my = (rootY + rowY) / 2; const bx = bez(rootX, rootX, xs[i], xs[i], q), by = bez(rootY + 6 * u, my, my, rowY - 5 * u, q); s ? ctx.lineTo(bx, by) : ctx.moveTo(bx, by); }
      ctx.stroke(); ctx.setLineDash([]);
      if (g > 0.95) { ctx.globalAlpha = Math.min(1, (g - 0.95) * 20); ctx.textAlign = "center"; ctx.fillStyle = C.paper; ctx.font = `500 ${2.2 * u}px "Anek Kannada"`; ctx.fillText(k.name, xs[i], rowY);
        ctx.font = `400 ${1.3 * u}px "Anek Kannada"`; ctx.fillStyle = C.moss3; ctx.fillText(k.died ? "DIED EARLIER" : String(k.relation).replace("_", "'S ").toUpperCase(), xs[i], rowY + 3.2 * u);
        if (k.share) { ctx.fillStyle = C.ochre; ctx.font = `500 ${2.4 * u}px "Anek Kannada"`; ctx.fillText(k.share, xs[i], rowY + 7.4 * u); }
        k.kids.forEach((gk, j) => { const gx = xs[i] + (j - (k.kids.length - 1) / 2) * 16 * u; const gy = rowY + 17 * u; ctx.strokeStyle = C.moss3; ctx.beginPath(); ctx.moveTo(xs[i], rowY + 10 * u); ctx.lineTo(gx, gy - 3 * u); ctx.stroke();
          ctx.fillStyle = C.paper; ctx.font = `500 ${1.9 * u}px "Anek Kannada"`; ctx.fillText(gk.name, gx, gy); ctx.fillStyle = C.ochre; ctx.font = `500 ${2 * u}px "Anek Kannada"`; ctx.fillText(gk.share, gx, gy + 3.6 * u); });
        ctx.globalAlpha = 1; } });
  }
  // 4. the plot splits by share, and the sum lands at exactly 1
  const split = seg(0.74, 0.94);
  if (split > 0) { const pw = Math.min(W * 0.7, 120 * u), px = (W - pw) / 2, py = H * 0.80, ph = 7 * u; let x = px;
    ctx.globalAlpha = split; ctx.strokeStyle = C.ochre; ctx.lineWidth = 1; ctx.strokeRect(px, py, pw, ph);
    data.shares.forEach((s, i) => { const w = frac(s.share) * pw * split; ctx.fillStyle = i % 2 ? C.ochre : C.ochre7; ctx.globalAlpha = split * 0.85; ctx.fillRect(x + 1, py + 1, Math.max(0, w - 2), ph - 2); x += frac(s.share) * pw; });
    ctx.globalAlpha = seg(0.9, 0.98); ctx.textAlign = "center"; ctx.fillStyle = C.paper; ctx.font = `500 ${2.3 * u}px "Anek Kannada"`;
    ctx.fillText(data.shares.map((s) => s.share).join(" + ") + " = 1", W / 2, py + ph + 4.5 * u); ctx.globalAlpha = 1; }
}
const bez = (p0, p1, p2, p3, t) => { const m = 1 - t; return m * m * m * p0 + 3 * m * m * t * p1 + 3 * m * t * t * p2 + t * t * t * p3; };
