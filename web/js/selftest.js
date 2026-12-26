// The self-test, played as it happens. core/selftest.mjs runs the five cases through the real rules in a few
// milliseconds; this page takes the log each case left behind and plays it back slowly, one hop at a time, naming who or
// what did it. Nothing here is acted out: every line on the screen is an event in that log or an answer from the rules.
import { CASES } from "../core/papers.mjs";
import { runScenario, selfTest, EXPECT } from "../core/selftest.mjs";
import { reduce } from "../core/case.mjs";
import { QUESTIONS } from "../core/facts.mjs";
import { S, K, NAME, fieldName, nick } from "./words.js";
import { smooth } from "./shared.js";

const $ = (s) => document.querySelector(s); const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const E = (s) => esc(K(s)), raw = (s) => `<span data-raw>${esc(s)}</span>`;
const ORDER = ["clean", "fake", "sold", "will", "old"];
const TXT = { clean: ["All papers agree", "ಎಲ್ಲ ದಾಖಲೆ ಸರಿ"], fake: ["An altered RTC copy", "ತಿದ್ದಿದ ಪಹಣಿ ಪ್ರತಿ"], sold: ["Sold after the first check", "ಪರಿಶೀಲನೆ ನಂತರ ಮಾರಾಟ"], will: ["A doubtful will", "ಅನುಮಾನದ ಉಯಿಲು"], old: ["A faded old record", "ಮಾಸಿದ ಹಳೆಯ ದಾಖಲೆ"] };
const STAGE = {
  read: ["Read the papers", "ದಾಖಲೆ ಓದುವುದು", "Tesseract, the text reader", "Tesseract, ಅಕ್ಷರ ಓದುವ ಯಂತ್ರ"], match: ["Compare with the paper", "ದಾಖಲೆಯೊಂದಿಗೆ ಹೋಲಿಸುವುದು", "Meena, a person", "ಮೀನಾ, ಒಬ್ಬ ವ್ಯಕ್ತಿ"],
  second: ["Second person checks", "ಎರಡನೇ ವ್ಯಕ್ತಿ ಪರಿಶೀಲನೆ", "Ravi, another person", "ರವಿ, ಬೇರೊಬ್ಬ ವ್ಯಕ್ತಿ"], ask: ["Ask the family", "ಕುಟುಂಬವನ್ನು ಕೇಳುವುದು", "Meena, a person", "ಮೀನಾ, ಒಬ್ಬ ವ್ಯಕ್ತಿ"], again: ["Fetch the RTC again", "ಪಹಣಿ ಮತ್ತೆ ತರುವುದು", "Meena and Tesseract", "ಮೀನಾ, Tesseract"],
  clear: ["Look at what is left", "ಉಳಿದದ್ದನ್ನು ನೋಡುವುದು", "Ravi, another person", "ರವಿ, ಬೇರೊಬ್ಬ ವ್ಯಕ್ತಿ"], rules: ["Decide", "ತೀರ್ಮಾನ", "The rules, plain code", "ನಿಯಮಗಳು, ತಂತ್ರಾಂಶ"], stale: ["Look again after 73 hours", "73 ಗಂಟೆಯ ನಂತರ ಮತ್ತೆ ನೋಡುವುದು", "The rules, plain code", "ನಿಯಮಗಳು, ತಂತ್ರಾಂಶ"] };

let OCR, runs = {}, sum = null, cur = "clean", at = -1, playing = false, timer = 0, all = false; const done = new Set();

// One case's log → beats. Each beat: the stage it belongs to, a line of text (as a function, so the language can change
// half way), what it does to the picture, and how long it stays.
function beats(c) {
  const r = runScenario(c, OCR, { late: true }), st = r.st, B = []; const refused = [...r.refusals]; let fieldStage = "match";
  const add = (stage, text, ms, more = {}) => B.push({ stage, text, ms, ...more });
  for (const e of r.log) {
    if (e.type === "paper") { const p = st.papers[e.paperId]; const later = /re-check/.test(e.title); if (later) fieldStage = "again"; const f = Object.values(reduce([e]).papers[e.paperId].fields); const hand = f.filter((x) => x.status === "needs_human").length;
      add(later ? "again" : "read", () => `<b>${S(...NAME[p.kind])}</b> ${p.gate.readable ? `${S(`${p.ocr.lines.length} lines read`, `${p.ocr.lines.length} ಸಾಲು ಓದಿದೆ`)}${hand ? `, ${S(`${hand} not clear: left to a person`, `${hand} ಸ್ಪಷ್ಟವಿಲ್ಲ: ಮನುಷ್ಯರಿಗೆ ಬಿಟ್ಟಿದೆ`)}` : ""}` : S("cannot be read safely. Nothing is suggested; a person must read it", "ನಂಬುವಂತೆ ಓದಲು ಆಗದು. ಏನನ್ನೂ ಸೂಚಿಸಿಲ್ಲ; ಒಬ್ಬರೇ ಓದಬೇಕು")}`, p.gate.readable ? 750 : 1900, { paper: e.paperId, scan: true, bad: !p.gate.readable }); }
    else if (e.type === "field") { const typed = e.action !== "approve"; add(fieldStage, () => `<b>${esc(fieldName(e.key))}</b> ${e.action === "reject" ? S("cannot be read", "ಓದಲು ಆಗದು") : `${raw(st.papers[e.paperId].fields[e.key]?.value)} ${typed ? S("typed by hand", "ಕೈಯಿಂದ ಬರೆದದ್ದು") : S("matches", "ಹೊಂದುತ್ತದೆ")}`}`, typed ? 620 : 130, { paper: e.paperId, field: e.key, typed }); }
    else if (e.type === "identity") add("second", () => `<b>${S("Video recorded", "ವಿಡಿಯೋ ದಾಖಲಾಗಿದೆ")}</b> ${S("by Meena: turn the head, read four words", "ಮೀನಾ ದಾಖಲಿಸಿದರು: ತಲೆ ತಿರುಗಿಸಿ, ನಾಲ್ಕು ಪದ ಓದಿ")}`, 800);
    else if (e.type === "identity_review") { if (refused.length) add("second", () => refusedLine(S("the video", "ವಿಡಿಯೋ")), 2200, { bad: true, no: refused.shift() }); add("second", () => `<b>${S("Same person", "ಅವರೇ")}</b> ${E(e.note)}`, 900); }
    else if (e.type === "will_mark") add("second", () => `<b>${S({ signature: "Signature", witnesses: "Witnesses", original: "Original will" }[e.item], { signature: "ಸಹಿ", witnesses: "ಸಾಕ್ಷಿಗಳು", original: "ಮೂಲ ಉಯಿಲು" }[e.item])}</b> ${E(e.note)}`, 950, { paper: c.papers.find((p) => p.kind === (e.item === "signature" ? "ref_signature" : "will"))?.id, bad: e.mark !== "ok" });
    else if (e.type === "fact") { const Q = QUESTIONS.find((q) => q.key === e.key); add("ask", () => `${E(Q.ask)} <b>${Q.number ? esc(e.value) : E(Q.options.find((o) => o[0] === e.value)?.[1] || e.value)}</b>`, 330); }
    else if (e.type === "clear") { const f = r.status.flags.find((x) => x.id === e.flagId); if (f?.severity === "high" && refused.length) add("clear", () => refusedLine(E(f.title)), 1700, { bad: true, no: refused.shift() }); add("clear", () => `<b>${E(f?.title || "")}</b> ${E(e.reason)}`, 900); }
  }
  const t = r.status.triage; for (const x of t.steps) add("rules", () => `${E(x.q)} <b>${E(x.a)}</b>`, 420, { q: true });
  for (const f of r.status.flags.filter((x) => !x.cleared && (x.hard || !x.clearable))) add("rules", () => `<b>${E(f.title)}</b>`, 1000, { bad: true });
  const v = r.status; add("rules", () => `<b>${E(t.label)}</b>`, 900, { verdict: { colour: t.colour, cleared: v.cleared, label: () => E(t.label), next: () => E(t.findings[0].next), title: () => E(t.findings[0].title) } });
  for (const [name, ok] of EXPECT[c.key](r)) add("check", () => E(name), 420, { check: true, ok: !!ok });
  if (c.key === "clean") { const x = sum.results.at(-1); add("stale", () => S("The answer is no longer trusted. Fetch the RTC again.", "ಈ ಉತ್ತರವನ್ನು ಇನ್ನು ನಂಬುವುದಿಲ್ಲ. ಪಹಣಿ ಮತ್ತೆ ತನ್ನಿ."), 1300, { bad: true }); add("check", () => E(x.name), 420, { check: true, ok: x.pass }); }
  return { B, r, n: B.filter((b) => b.check).length };
}
const refusedLine = (what) => `<b>${S("Refused", "ನಿರಾಕರಿಸಲಾಗಿದೆ")}</b> ${S(`Meena tried to approve ${what}. Whoever read the papers cannot do this.`, `ಮೀನಾ ಒಪ್ಪಲು ಯತ್ನಿಸಿದರು: ${what}. ದಾಖಲೆ ಓದಿದವರೇ ಇದನ್ನು ಮಾಡಲು ಆಗದು.`)}`;

const ic = (n, z = 16) => `<svg width="${z}" height="${z}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${{ ok: "M5 12.5l4.5 4.5L19 7.5", stop: "M6 6l12 12M18 6L6 18", play: "M7 4l13 8-13 8z", pause: "M8 5v14M16 5v14", wait: "M12 7v5l3 2M12 3a9 9 0 100 18 9 9 0 000-18z" }[n]}"/></svg>`;
function groups(B) { const g = []; B.forEach((b, i) => { if (b.check) return; const l = g.at(-1); if (l && l.stage === b.stage) l.to = i; else g.push({ stage: b.stage, from: i, to: i }); }); return g; }

function shell() {
  $("#view").innerHTML = `<div class="case case--rv case--papers case--st"><aside class="table"><p class="table__t" id="stCase"></p><div class="pg pg--open"><div class="pg__img" id="stImg"></div><p class="pg__cap" id="stCap"></p></div></aside>
    <section class="work"><div id="stHead"></div><div class="tabs" id="stTabs" role="tablist"></div><ol class="flow" id="stFlow"></ol><div id="stEnd"></div><div class="nav nav--go st-ctl" id="stCtl"></div></section></div>`;
}
function draw() {
  const { B, n } = runs[cur]; const intro = at < 0 && !done.size, fin = at >= B.length - 1; const passed = Object.keys(runs).reduce((a, k) => a + (done.has(k) ? runs[k].n : k === cur ? B.slice(0, at + 1).filter((b) => b.check).length : 0), 0), total = sum.results.length;
  $("#stHead").innerHTML = `<h1>${done.size === 5 ? (sum.pass ? S(`All ${total} checks passed.`, `ಎಲ್ಲ ${total} ಪರೀಕ್ಷೆ ಸರಿಯಾಗಿವೆ.`) : S("A check failed.", "ಒಂದು ಪರೀಕ್ಷೆ ವಿಫಲವಾಗಿದೆ.")) : S("Watch Vamsha check five cases.", "ವಂಶ ಐದು ಪ್ರಕರಣ ಪರಿಶೀಲಿಸುವುದನ್ನು ನೋಡಿ.")}</h1>
    <p class="help">${intro ? S("One is right. Four have something wrong. See who does each step, and where it stops.", "ಒಂದು ಸರಿ ಇದೆ. ನಾಲ್ಕರಲ್ಲಿ ತೊಂದರೆ ಇದೆ. ಪ್ರತಿ ಹಂತವನ್ನು ಯಾರು ಮಾಡುತ್ತಾರೆ, ಎಲ್ಲಿ ನಿಲ್ಲುತ್ತದೆ ನೋಡಿ.") : S(`${passed} of ${total} checks done`, `${total} ರಲ್ಲಿ ${passed} ಪರೀಕ್ಷೆ ಆಗಿವೆ`)}</p><div class="meter" role="progressbar" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${passed}"><i style="scale:${passed / total} 1"></i></div>`;
  $("#stTabs").innerHTML = ORDER.map((k, i) => `<button type="button" role="tab" aria-selected="${k === cur}" data-case="${k}"><span class="tk ${done.has(k) ? "tk--ok" : ""}">${done.has(k) ? ic("ok", 14) : i + 1}</span>${S(...TXT[k])}</button>`).join("");
  $("#stCase").innerHTML = S(...TXT[cur]);
  // stages: what is done folds to one line, the one running shows its last few lines, what is to come is only a name
  $("#stFlow").innerHTML = groups(B).map((g, i) => { const s = STAGE[g.stage], on = at >= g.from && (at <= g.to), past = at > g.to, L = B.slice(g.from, Math.min(at, g.to) + 1); const bad = past && L.some((b) => b.bad);
    const lines = on ? L.slice(-4) : past && g.stage !== "rules" ? L.filter((b) => b.bad) : past ? L.filter((b) => b.bad || b.verdict) : [];
    return `<li class="fl1 ${on ? "fl1--on" : past ? "fl1--past" : ""}"><span class="fl1__m">${past ? ic(g.stage === "stale" ? "wait" : bad && g.stage !== "second" && g.stage !== "clear" ? "stop" : "ok") : i + 1}</span><div><b>${S(s[0], s[1])}</b><small>${S(s[2], s[3])}${past ? `${tally(g.stage, L)}` : ""}</small>${lines.length ? `<ul>${lines.map((b) => `<li class="${b.bad ? "is-bad" : b.typed ? "is-hand" : ""}">${b.text()}</li>`).join("")}</ul>` : ""}</div></li>`; }).join("");
  const seen = B.slice(0, at + 1), vb = seen.find((b) => b.verdict)?.verdict, ck = seen.filter((b) => b.check);
  $("#stEnd").innerHTML = vb ? `<section class="verdict verdict--st lv-${vb.cleared ? "ok" : { AMBER: "warn", RED: "red", "NO PATH": "stop", GREEN: "ok" }[vb.colour]}"><span class="verdict__ic">${ic(vb.cleared ? "ok" : vb.colour === "AMBER" ? "wait" : "stop", 34)}</span><h2 class="verdict__h">${vb.label()}</h2><div class="next"><b>${vb.title()}</b><p>${vb.next()}</p></div></section>${ck.length ? `<h2 class="sec">${S("What this case had to prove", "ಈ ಪ್ರಕರಣ ತೋರಿಸಬೇಕಾದದ್ದು")}</h2><ul class="cks">${ck.map((b) => `<li class="${b.ok ? "" : "is-bad"}">${ic(b.ok ? "ok" : "stop", 18)}<span>${b.text()}</span></li>`).join("")}</ul>` : ""}` : "";
  const i = ORDER.indexOf(cur), nextCase = ORDER[i + 1];
  $("#stCtl").innerHTML = done.size === 5 && fin ? `<a class="btn btn--go btn--next" href="app.html?case=${cur}">${S("Do this case yourself", "ಈ ಪ್ರಕರಣವನ್ನು ನೀವೇ ಮಾಡಿ")}</a><button type="button" class="btn" data-ctl="again">${S("Play again", "ಮತ್ತೆ ನೋಡಿ")}</button>`
    : fin && nextCase ? `<button type="button" class="btn btn--go btn--next" data-ctl="next">${S("Next case", "ಮುಂದಿನ ಪ್ರಕರಣ")}: ${S(...TXT[nextCase])}</button><button type="button" class="btn" data-ctl="all">${S("Skip to the end", "ಕೊನೆಗೆ ಹೋಗಿ")}</button>`
    : `<button type="button" class="btn btn--go btn--next" data-ctl="play">${at < 0 ? `${ic("play", 18)} ${S("Start", "ಆರಂಭಿಸಿ")}` : playing ? `${ic("pause", 18)} ${S("Pause", "ನಿಲ್ಲಿಸಿ")}` : `${ic("play", 18)} ${S("Continue", "ಮುಂದುವರಿಸಿ")}`}</button>${at >= 0 && !playing ? `<button type="button" class="btn" data-ctl="step">${S("One step", "ಒಂದು ಹೆಜ್ಜೆ")}</button>` : ""}<button type="button" class="btn" data-ctl="${at < 0 ? "all" : "skip"}">${at < 0 ? S("Only the result", "ಫಲಿತಾಂಶ ಮಾತ್ರ") : S("Finish this case", "ಈ ಪ್ರಕರಣ ಮುಗಿಸಿ")}</button>`;
  if (done.size === 5 && fin) $("#stEnd").insertAdjacentHTML("beforeend", `<h2 class="sec">${S("All five cases", "ಐದೂ ಪ್ರಕರಣ")}</h2><ul class="cks">${ORDER.map((k) => { const v = runs[k].B.find((b) => b.verdict).verdict; return `<li>${ic("ok", 18)}<span><b>${S(...TXT[k])}</b> ${v.label()}</span></li>`; }).join("")}</ul>`);
  if (intro || (done.size === 5 && fin)) $("#stEnd").insertAdjacentHTML("beforeend", `<p class="help st-true">${S(`This is a real run: the same rules as the desk, in this browser, just now. It took ${sum.ms} milliseconds and is played slowly so you can follow it. Tesseract read the papers earlier and the readings are saved. What Meena and Ravi do is scripted. No AI helper takes part: the rules must hold without one.`, `ಇದು ನಿಜವಾದ ಪರೀಕ್ಷೆ: ಮೇಜಿನ ಅದೇ ನಿಯಮಗಳು, ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ, ಈಗಷ್ಟೇ ನಡೆದದ್ದು. ಅದಕ್ಕೆ ${sum.ms} ಮಿಲಿಸೆಕೆಂಡ್ ಸಾಕಾಯಿತು; ನಿಮಗೆ ಕಾಣಲು ನಿಧಾನವಾಗಿ ತೋರಿಸುತ್ತಿದೆ. ದಾಖಲೆಗಳನ್ನು Tesseract ಮೊದಲೇ ಓದಿದೆ. ಮೀನಾ, ರವಿ ಮಾಡುವುದು ಮೊದಲೇ ಬರೆದದ್ದು. AI ಸಹಾಯಕ ಇದರಲ್ಲಿ ಇಲ್ಲ: ಅದಿಲ್ಲದೆಯೂ ನಿಯಮ ನಿಲ್ಲಬೇಕು.`)}</p>`);
  picture(B, seen);
}
function tally(stage, L) {
  const n = L.length, hand = L.filter((b) => b.typed).length, no = L.filter((b) => b.no).length;
  return { read: S(`${n} papers`, `${n} ದಾಖಲೆ`), match: S(`${n - hand} matched, ${hand} by hand`, `${n - hand} ಹೊಂದಿದೆ, ${hand} ಕೈಯಿಂದ`), again: S("Compared with the first copy", "ಮೊದಲ ಪ್ರತಿಯೊಂದಿಗೆ ಹೋಲಿಸಿದೆ"), second: S(`${n - no} steps, ${no} refused`, `${n - no} ಹೆಜ್ಜೆ, ${no} ನಿರಾಕರಣೆ`), clear: S(`${n - no} cleared with a reason, ${no} refused`, `${n - no} ಕಾರಣ ಬರೆದು ಒಪ್ಪಿದೆ, ${no} ನಿರಾಕರಣೆ`), ask: S(`${n} answers`, `${n} ಉತ್ತರ`), rules: S(`${L.filter((b) => b.q).length} questions`, `${L.filter((b) => b.q).length} ಪ್ರಶ್ನೆ`), stale: "" }[stage].replace(/^(?=.)/, ". ");
}
let shown = null;
function picture(B, seen) {
  const c = CASES.find((x) => x.key === cur), id = [...seen].reverse().find((b) => b.paper)?.paper || c.papers[0].id, p = runs[cur].r.st.papers[id]; const box = $("#stImg"); const key = `${cur}/${id}`; const last = seen.at(-1);
  if (shown !== key) { shown = key; const img = new Image(); img.src = p.file; img.alt = S(...NAME[p.kind]); img.width = p.ocr.size.w; img.height = p.ocr.size.h; box.replaceChildren(img); box.insertAdjacentHTML("beforeend", `<svg viewBox="0 0 ${p.ocr.size.w} ${p.ocr.size.h}" preserveAspectRatio="none" aria-hidden="true"></svg>`); }
  const ok = new Map(seen.filter((b) => b.paper === id && b.field).map((b) => [b.field, b.typed]));
  const R = (b, k) => `<rect class="bx ${k}" x="${b.x0 - 5}" y="${b.y0 - 5}" width="${b.x1 - b.x0 + 10}" height="${b.y1 - b.y0 + 10}" rx="3"/>`; const read = seen.some((b) => b.scan && b.paper === id);
  box.querySelector("svg").innerHTML = !read ? "" : !p.gate.readable ? p.ocr.lines.map((l) => R(l.bbox, "bx--no")).join("") : Object.values(p.fields).filter((f) => f.bbox).map((f) => R(f.bbox, last?.paper === id && last.field === f.key ? "bx--hot" : ok.has(f.key) ? "bx--ok" : "bx--w")).join("");
  box.classList.toggle("scan", !!(last?.scan && last.paper === id)); $("#stCap").innerHTML = `${S(...NAME[p.kind])}${!read ? "" : `. ${p.gate.readable ? S("Yellow: read, waiting for a person. Green: a person agrees.", "ಹಳದಿ: ಓದಿದೆ, ಒಬ್ಬರು ನೋಡಬೇಕು. ಹಸಿರು: ಒಬ್ಬರು ಒಪ್ಪಿದ್ದಾರೆ.") : S("Too faded. The machine stays silent.", "ತುಂಬಾ ಮಾಸಿದೆ. ಯಂತ್ರ ಏನೂ ಹೇಳುವುದಿಲ್ಲ.")}`}`;
}

// ---------- playing ----------
function follow() { const el = $(".fl1--on") || (at >= runs[cur].B.length - 1 || runs[cur].B[at]?.check ? $("#stEnd .cks li:last-child") || $("#stEnd") : null); if (!el) return; const r = el.getBoundingClientRect(), foot = innerWidth < 1024 ? 100 : 40; if (r.bottom > innerHeight - foot || r.top < 60) scrollBy({ top: r.bottom > innerHeight - foot ? r.bottom - innerHeight + foot + 40 : r.top - 90, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }
function tick() {
  clearTimeout(timer); if (!playing) return; const { B } = runs[cur];
  if (at >= B.length - 1) { finish(); return; }
  at++; if (at >= B.length - 1) { finish(); return; } draw(); follow(); timer = setTimeout(tick, B[at].ms);
}
function finish() { playing = false; at = runs[cur].B.length - 1; done.add(cur); draw(); follow(); }
function pick(k, play) { clearTimeout(timer); cur = k; at = -1; playing = false; smooth(() => { draw(); scrollTo({ top: 0 }); }).then(() => { if (play) { playing = true; tick(); } }); }
document.addEventListener("click", (e) => {
  const t = e.target.closest("[data-case]"); if (t) { return done.has(t.dataset.case) ? (clearTimeout(timer), playing = false, cur = t.dataset.case, at = runs[cur].B.length - 1, smooth(draw)) : pick(t.dataset.case, true); }
  const c = e.target.closest("[data-ctl]")?.dataset.ctl; if (!c) return;
  if (c === "play") { playing = !playing; draw(); if (playing) tick(); } else if (c === "step") { at++; if (at >= runs[cur].B.length - 1) finish(); else { draw(); follow(); } } else if (c === "skip") { clearTimeout(timer); finish(); } else if (c === "next") pick(ORDER[ORDER.indexOf(cur) + 1], true);
  else if (c === "all") { clearTimeout(timer); playing = false; ORDER.forEach((k) => done.add(k)); cur = "old"; at = runs[cur].B.length - 1; smooth(() => { draw(); scrollTo({ top: 0 }); }); } else if (c === "again") { done.clear(); pick("clean", true); }
});
document.addEventListener("visibilitychange", () => { if (document.hidden && playing) { playing = false; clearTimeout(timer); draw(); } });
addEventListener("vamsha:lang", () => { shown = null; if (runs[cur]) draw(); });
shell(); OCR = await fetch("data/ocr.json").then((r) => r.json()); sum = selfTest(OCR); for (const c of CASES) runs[c.key] = beats(c); draw();
