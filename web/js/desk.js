// The reviewer's desk. One case, six steps, one thing to do on each screen: papers, questions, who must sign, a second
// person, the result, filing. Everything the rules decide comes from /core (the same code the tests and the self-test
// run); this file shows the case and records what people do. Papers and the case log stay in this browser (IndexedDB)
// and, when the server has a store, there too. Agents get text only and can only advise.
import * as C from "../core/case.mjs";
import { SPECS } from "../core/fields.mjs";
import { imageSignals } from "../core/imagesig.mjs";
import { reportPdf } from "../core/report.mjs";
import { QUESTIONS, questionsFor } from "../core/facts.mjs";
import { citeText } from "../core/law.mjs";
import { deskChecks } from "../core/deskchecks.mjs";
import { NK_SERVICE, nkAffidavit, nkState, certificateCheck, declaredHeirs, parseHeirs, filingPack, filingPdf } from "../core/filing.mjs";
import { STAGES, trackState } from "../core/tracker.mjs";
import { runManager } from "../core/manager.mjs";
import { consentState, consentRequest, esignConfig, SANDBOX_LABEL } from "../core/esign.mjs";
import { sha256 } from "../core/attest.mjs";
import { NOTICE, noticeHash, dpdpState, dpdpRefuse } from "../core/dpdp.mjs";
import { valuation, lenderData, lenderPdf } from "../core/lender.mjs";
import { inr } from "../core/value.mjs";
import { answersFor } from "../core/selftest.mjs";
import { kn } from "../core/desk-kn.mjs";
import { ocr, straighten, enhanced, crop, signatureBox, loadImg } from "./desk-paper.js";
import { smooth, printPage } from "./shared.js";
import { S, K, FIELD, NAME, fieldName, paperTitle, nick } from "./words.js";

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
let lang = vamshaLang.get();
const E = (s) => esc(K(s));
const raw = (v) => `<span data-raw>${esc(v)}</span>`;          // a value from a paper: never translated
const when = (iso) => esc(C.fmtIst(iso)).replace(" IST", "");
const MAKER = "Meena (operator)", CHECKER = "Ravi (second reviewer)";
const KINDS = { official_rtc: "RTC (Pahani), official copy", rtc: "RTC (Pahani)", death: "Death certificate", family_tree: "Family tree certificate", will: "Will", ref_signature: "Earlier registered document (signature page)", old_record: "Old record / other" };
let INDEX = [], OCR = {}, key = null, log = [], step = null, api = null, hoursLater = 0, lastRun = null, busy = "";
let ui = {};                       // what is open on the screen; never part of the case
const images = new Map(), clips = new Map(); // clips stay in memory only: never in the log, never on disk
const now = () => new Date(Date.now() + hoursLater * 3600e3);
const st = () => C.reduce(log);
const isDemo = () => INDEX.some((c) => c.key === key);
const store = { get: (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set: (k, v) => localStorage.setItem(k, JSON.stringify(v)) };
const maker = () => (isDemo() ? MAKER : store.get("vamsha.worker")?.name || MAKER);
const checker = () => (isDemo() ? CHECKER : store.get("vamsha.desk.second") || CHECKER);
const who = () => (step === "second" ? checker() : maker());

// ---------- storage ----------
const idb = () => new Promise((res, rej) => { const r = indexedDB.open("vamsha-desk", 1); r.onupgradeneeded = () => r.result.createObjectStore("cases"); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
const tx = async (mode, f) => { const db = await idb(); return new Promise((res) => { const r = f(db.transaction("cases", mode).objectStore("cases")); r.onsuccess = () => res(r.result ?? null); r.onerror = () => res(null); }); };
const load = (k) => tx("readonly", (s) => s.get(k)), drop = (k) => tx("readwrite", (s) => s.delete(k)), keysAll = () => tx("readonly", (s) => s.getAllKeys());
async function save() { await tx("readwrite", (s) => s.put(log, key)); sync(); }
// The durable store on the server (SQLite, hash-chained). The browser copy stays the working copy; the server re-checks
// every event against the same rules. If the server or its store is off, the desk says so and carries on.
const synced = new Map(); let storeNote = ["", ""], syncing = Promise.resolve();
function sync() { const k = key, l = log; syncing = syncing.then(() => syncNow(k, l), () => syncNow(k, l)); return syncing; }
async function syncNow(k, l) {
  const a = await health(); if (!a || !a.store) { storeNote = ["Saved in this browser only.", "ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಮಾತ್ರ ಉಳಿಸಿದೆ."]; return; }
  try {
    if (!synced.has(k)) { const r = await fetch(`api/cases/${encodeURIComponent(k)}`, { cache: "no-store" }).then((x) => x.json()); synced.set(k, r.events.length); }
    const from = synced.get(k); if (from >= l.length) return;
    const j = await fetch(`api/cases/${encodeURIComponent(k)}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ from, events: l.slice(from) }) }).then((r) => r.json());
    if (j.ok) { synced.set(k, j.seq); storeNote = [`Also saved on the server: ${j.seq} entries, chain head ${j.head.slice(0, 12)}…`, `ಸರ್ವರ್‌ನಲ್ಲೂ ಉಳಿಸಿದೆ: ${j.seq} ನಮೂದು, ${j.head.slice(0, 12)}…`]; } else storeNote = [`Not saved on the server (${j.error || j.reason}).`, "ಸರ್ವರ್‌ನಲ್ಲಿ ಉಳಿಸಿಲ್ಲ."];
  } catch { storeNote = ["The server did not answer; saved in this browser.", "ಸರ್ವರ್ ಉತ್ತರಿಸಲಿಲ್ಲ; ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಉಳಿಸಿದೆ."]; }
}

// ---------- agents (Lyzr via the server when it has a key; otherwise the labelled local fallback) ----------
async function health() {
  if (api !== null) return api;
  try { const r = await fetch("api/health", { cache: "no-store" }); api = r.ok ? await r.json() : false; } catch { api = false; }
  chrome(); return api;
}
async function agent(job, input) {
  if (await health()) { try { const r = await fetch(`api/agent/${job}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ input, caseId: key }) }); if (r.ok) return r.json(); } catch {} }
  const a = await import("../core/agents.mjs"); return a.runAgent(job, input, { lyzr: null });
}
async function agentEvent(job, paperId, input) { const r = await agent(job, input); log.push({ type: "agent", job, paperId, component: r.component, out: r.out, by: `agent:${job}`, at: now().toISOString() }); }
const agentName = (c) => /^lyzr/i.test(c || "") ? S(c, "Lyzr ಸಹಾಯಕ") : S("this computer, without the online helper", "ಆನ್‌ಲೈನ್ ಸಹಾಯಕ ಇಲ್ಲದೆ, ಈ ಕಂಪ್ಯೂಟರ್");

// ---------- papers ----------
async function askAgents(id) {
  const p = st().papers[id];
  if (p.gate.readable && SPECS[p.kind]?.length) await agentEvent("reader", id, { kind: p.kind, lines: p.ocr.lines, keys: SPECS[p.kind].map((s) => s[0]) });
  if (p.role === "family" && ["rtc", "will", "death"].includes(p.kind)) await agentEvent("skeptic", id, { kind: p.kind, fields: Object.fromEntries(Object.values(p.fields).filter((f) => f.value).map((f) => [f.key, f.value])) });
  if (p.kind === "will") await agentEvent("will_checker", id, { lines: p.ocr.lines });
}
async function addPaper({ paperId, kind, title, role, file, ref, bytes, original = null, clean = null }) {
  const img = await loadImg(file); images.set(paperId, img); const o = await ocr(img);
  log.push(C.addPaperEvent({ paperId, kind, title, role, file, ocr: o, signals: bytes && role === "family" ? imageSignals(bytes) : [], by: maker(), at: now().toISOString(), ref, original, clean }));
  await askAgents(paperId); await save();
}
// A demo paper opens with the reading Tesseract made of it earlier (test/fixtures/ocr.json, the file the tests use), so
// the case opens at once on a slow phone. "Read it again, live" on each paper runs Tesseract here and compares.
function demoPaper(p, recheck = false) {
  const official = p.kind === "official_rtc";
  log.push(C.addPaperEvent({ paperId: p.id, kind: p.kind, title: p.title + (recheck ? " (re-check)" : ""), role: official ? "official" : "family", file: p.file, ocr: OCR[p.file.split("/").pop()], signals: [], by: MAKER, at: now().toISOString(), ref: official ? `Bhoomi RTC (simulated)${recheck ? ", re-check" : ""}` : null }));
}
async function openCase(k, at = null) {
  key = k; hoursLater = 0; lastRun = null; ui = {}; images.clear(); step = null;
  log = (await load(k)) || [];
  if (!log.length) { const c = INDEX.find((x) => x.key === k); if (!c) return home(); log = [{ type: "open", caseId: k, at: now().toISOString(), by: MAKER }]; c.papers.forEach((p) => demoPaper(p)); await save(); }
  const s = st(); await Promise.all(s.order.map(async (id) => { if (s.papers[id].file) try { images.set(id, await loadImg(s.papers[id].file)); } catch {} }));
  go(STEPS.some((x) => x[0] === at) || at === "behind" ? at : firstOpen());
}

// ---------- every action is checked by the rules before it is written ----------
function act(e, by = who(), quiet = false) {
  const full = { ...e, by, at: now().toISOString() }; const why = C.refuse(log, full, now());
  if (why) { toast(K(why)); return false; }
  log.push(full); save(); if (!quiet) redraw(); return true;
}

// ---------- the six steps ----------
const STEPS = [["papers", "Papers", "ದಾಖಲೆಗಳು"], ["questions", "Questions", "ಪ್ರಶ್ನೆಗಳು"], ["family", "Who must sign", "ಯಾರು ಸಹಿ ಮಾಡಬೇಕು"], ["second", "Second person", "ಎರಡನೇ ವ್ಯಕ್ತಿ"], ["result", "Result", "ಫಲಿತಾಂಶ"], ["file", "File and track", "ಅರ್ಜಿ, ಸ್ಥಿತಿ"]];
function work(s = st(), v = C.status(s, now())) {
  const papers = {}; let n = 0;
  for (const id of s.order) { const f = Object.values(s.papers[id].fields);
    const hand = [...f.filter((x) => x.status === "needs_human"), ...v.flags.filter((x) => !x.cleared && x.id.startsWith(`missing:${id}:`)).map((x) => ({ key: x.id.split(":")[2], missing: true }))];
    papers[id] = { sug: f.filter((x) => x.status === "suggested"), hand }; n += papers[id].sug.length + hand.length; }
  const asks = questionsFor(s).filter((q) => !s.facts[q.key]);
  const ids = Object.values(s.identities), lastId = ids.at(-1); const cards = [];
  if (lastId && !lastId.review) cards.push({ t: "id", i: lastId });
  if (s.order.some((id) => s.papers[id].kind === "will")) for (const k of Object.keys(C.WILL_ITEMS)) if (!s.will[k]) cards.push({ t: "will", k });
  for (const f of v.flags) if (f.clearable && !f.cleared) cards.push({ t: "flag", f });
  return { papers, n, asks, cards, video: !lastId || lastId.review?.mark === "redo", tree: !!v.triage.heirs.tree };
}
function states(s, v, w) {
  const t = trackState(s, now());
  return { papers: !s.order.length || w.n ? "open" : "done", questions: w.asks.length ? "open" : "done", family: s.order.length && v.triage.heirs.problems.length ? "warn" : w.video || !w.tree ? "open" : "done", second: w.cards.length || w.video ? "open" : "done",
    result: v.cleared ? "done" : w.n || w.asks.length || w.cards.length || w.video ? "open" : "bad", file: t.stage === "not filed" ? "open" : "done" };
}
function firstOpen() { const s = st(), v = C.status(s, now()), w = work(s, v), x = states(s, v, w); return ["papers", "questions", "family", "second"].find((k) => k === "family" ? w.video : x[k] === "open") || "result"; }

const wide = matchMedia("(min-width: 1024px)");
function go(k, push = true) {
  if (k !== "second") ui.checking = false; ui.edit = ui.own = null; step = k;
  const h = `#${encodeURIComponent(key)}/${k}`; if (push && location.hash !== h) history.pushState(null, "", h);
  return smooth(() => { draw(); scrollTo({ top: 0 }); focusTitle(); });
}
function focusTitle() { const h = $("#view h1"); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }
// The same screen with one thing changed: keep the scroll and any fold that is open.
function redraw(top = false) { const open = $$("#view details[id]").filter((d) => d.open).map((d) => d.id); smooth(() => { draw(); for (const id of open) { const d = document.getElementById(id); if (d) d.open = true; } if (top) { const a = $("#view .now") || $("#view h1"); const r = a?.getBoundingClientRect(); if (r && (r.top < 0 || r.top > innerHeight * .6)) scrollTo({ top: Math.max(0, scrollY + r.top - 90) }); focusTitle(); } }); }

function chrome() {
  document.title = S("Vamsha, checking desk", "ವಂಶ, ಪರಿಶೀಲನೆ");
  $("#runtime").textContent = api === null ? "" : api ? (/lyzr/i.test(api.agents || "") ? S("Helpers run on Lyzr.", "ಸಹಾಯಕರು Lyzr ನಲ್ಲಿ.") : S("Helpers run on this server (no Lyzr key).", "ಸಹಾಯಕರು ಈ ಸರ್ವರ್‌ನಲ್ಲಿ (Lyzr ಕೀ ಇಲ್ಲ).")) : S("Helpers run in this browser (no server).", "ಸಹಾಯಕರು ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ (ಸರ್ವರ್ ಇಲ್ಲ).");
}
const ic = (n, z = 20) => `<svg width="${z}" height="${z}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${{ ok: "M5 12.5l4.5 4.5L19 7.5", go: "M9 5l7 7-7 7", back: "M15 5l-7 7 7 7", stop: "M6 6l12 12M18 6L6 18", eye: "M2 12s4-6.5 10-6.5S22 12 22 12s-4 6.5-10 6.5S2 12 2 12zM12 9.5a2.5 2.5 0 100 5 2.5 2.5 0 000-5z", wait: "M12 7v5l3 2M12 3a9 9 0 100 18 9 9 0 000-18z" }[n]}"/></svg>`;
const btn = (label, d, cls = "") => `<button type="button" class="btn ${cls}" data-do="${d}">${label}</button>`;
const next = (label, d, back = null) => `<div class="nav nav--go">${btn(label, d, "btn--go btn--next")}${back ? btn(S("Back", "ಹಿಂದೆ"), back) : ""}</div>`;

const CASE_TXT = { clean: ["Everything agrees: a will to a son and a neighbour", "ಎಲ್ಲವೂ ಸರಿ: ಮಗನಿಗೂ ನೆರೆಯವರಿಗೂ ಉಯಿಲು"], fake: ["The family's RTC copy was altered", "ಕುಟುಂಬದ ಪಹಣಿ ಪ್ರತಿ ತಿದ್ದಲಾಗಿದೆ"], sold: ["The land was sold after the first check", "ಮೊದಲ ಪರಿಶೀಲನೆಯ ನಂತರ ಜಮೀನು ಮಾರಾಟವಾಗಿದೆ"], will: ["A will with one witness and a different signature", "ಒಬ್ಬರೇ ಸಾಕ್ಷಿ, ಸಹಿ ಬೇರೆ ಇರುವ ಉಯಿಲು"], old: ["An old, faded record in older Kannada", "ಮಾಸಿದ ಹಳಗನ್ನಡ ದಾಖಲೆ"] };
const ORDER = ["clean", "fake", "sold", "will", "old"];
const caseName = (k) => CASE_TXT[k] ? S(...CASE_TXT[k]) : (() => { const s = st(); const o = C.officials(s).at(-1); const n = o && C.val(o, "owner"); return n ? raw(n) : S("New case", "ಹೊಸ ಪ್ರಕರಣ"); })();

// ---------- home: which case ----------
async function home(push = true) {
  key = null; step = null; log = []; if (push && location.hash) history.pushState(null, "", location.pathname);
  const all = await keysAll() || []; const rows = [];
  for (const k of [...all.filter((x) => String(x).startsWith("new-")).reverse(), ...ORDER]) { const l = await load(k); let state = S("Not started", "ಇನ್ನೂ ಆರಂಭಿಸಿಲ್ಲ"), lv = "";
    if (l) { const s = C.reduce(l), v = C.status(s, new Date()), w = work(s, v), x = states(s, v, w); const at = STEPS.find(([i]) => x[i] === "open" && i !== "file" && !(i === "result")); lv = at && !v.cleared ? "warn" : v.triage.colour === "GREEN" ? "ok" : v.triage.colour === "AMBER" ? "warn" : "red";
      state = l.length <= s.order.length + 1 ? state : at ? `${S("Next", "ಮುಂದೆ")}: ${S(at[1], at[2])}` : K(v.triage.label).split(":")[0]; if (l.length <= s.order.length + 1) lv = ""; }
    rows.push({ k, state, lv, l }); }
  smooth(() => { chrome(); $("#view").innerHTML = `<div class="home"><section class="hi hi--rv"><h1>${S("Which case are you checking?", "ಯಾವ ಪ್ರಕರಣ ಪರಿಶೀಲಿಸುತ್ತೀರಿ?")}</h1><p class="lead">${S("Two people check every case. Meena reads the papers; Ravi checks what Meena did.", "ಪ್ರತಿ ಪ್ರಕರಣವನ್ನು ಇಬ್ಬರು ನೋಡುತ್ತಾರೆ. ಮೀನಾ ದಾಖಲೆ ಓದುತ್ತಾರೆ; ಮೀನಾ ಮಾಡಿದ್ದನ್ನು ರವಿ ಪರಿಶೀಲಿಸುತ್ತಾರೆ.")}</p></section>
    <section class="pane"><div><h2>${S("Practice cases", "ಅಭ್ಯಾಸದ ಪ್ರಕರಣಗಳು")}</h2><p class="help">${S("Made-up families and papers. Start with the first one.", "ಕಾಲ್ಪನಿಕ ಕುಟುಂಬ, ದಾಖಲೆಗಳು. ಮೊದಲನೆಯದರಿಂದ ಆರಂಭಿಸಿ.")}</p>
      <div class="cases">${rows.filter((r) => CASE_TXT[r.k]).map(row).join("")}</div></div>
      <div><h2>${S("A real family", "ನಿಜವಾದ ಕುಟುಂಬ")}</h2>${rows.some((r) => !CASE_TXT[r.k]) ? `<div class="cases">${rows.filter((r) => !CASE_TXT[r.k]).map(row).join("")}</div>` : `<p class="help">${S("First they read a notice and agree. Then you add their papers.", "ಮೊದಲು ಅವರು ಸೂಚನೆ ಓದಿ ಒಪ್ಪಬೇಕು. ನಂತರ ಅವರ ದಾಖಲೆ ಸೇರಿಸಿ.")}</p>`}<p>${btn(S("New case", "ಹೊಸ ಪ್ರಕರಣ"), "newcase", "btn--mt")}</p></div></section></div>`; scrollTo({ top: 0 }); });
  function row(r) { const s = r.l && C.reduce(r.l); const own = s && C.officials(s).at(-1); const name = CASE_TXT[r.k] ? S(...CASE_TXT[r.k]) : raw((own && C.val(own, "owner")) || S("New case", "ಹೊಸ ಪ್ರಕರಣ"));
    return `<button type="button" class="crow crow--rv" data-do="open" data-k="${esc(r.k)}"><span class="crow__ic ${r.lv ? `lv-${r.lv}` : "lv-new"}"></span><span class="crow__t"><b>${name}</b></span><span class="crow__n">${r.state}</span><span class="todo__go">${ic("go")}</span></button>`; }
}

// ---------- the frame of a case ----------
function draw() {
  chrome(); const s = st(), v = C.status(s, now()), w = work(s, v), x = states(s, v, w); const d = dpdpState(s);
  if (d.required && !d.active && step !== "behind") return drawNotice(d);
  const i = STEPS.findIndex((y) => y[0] === step); const mk = { done: ic("ok", 16), warn: "!", bad: ic("stop", 14) };
  const rail = step === "behind" ? "" : `<details class="rail rail--rv" ${wide.matches ? "open" : ""}><summary><span>${i + 1} / 6</span><b>${S(STEPS[i][1], STEPS[i][2])}</b><span class="bar2">${STEPS.map((y, j) => `<i class="${j === i ? "on" : x[y[0]] === "done" ? "p" : ""}"></i>`).join("")}</span></summary>
    <ol class="phs">${STEPS.map((y, j) => `<li class="ph"><button type="button" class="st ${x[y[0]] !== "open" ? `st--${x[y[0]]}` : ""} ${j === i ? "on" : ""}" data-do="step" data-k="${y[0]}" ${j === i ? 'aria-current="step"' : ""}><span class="st__m">${mk[x[y[0]]] || j + 1}</span><span class="t1">${S(y[1], y[2])}</span></button></li>`).join("")}</ol></details>`;
  const body = { papers: drawPapers, questions: drawQuestions, family: drawFamily, second: drawSecond, result: drawResult, file: drawFile, behind: drawBehind }[step](s, v, w);
  $("#view").innerHTML = `<div class="case case--rv case--${step}"><aside class="table">${side(s, v, w)}</aside><section class="work">${rail}${body}
    ${step === "behind" ? "" : `<p class="under"><button type="button" class="link" data-do="step" data-k="behind">${S("How Vamsha worked this out", "ವಂಶ ಇದನ್ನು ಹೇಗೆ ಕಂಡುಕೊಂಡಿತು")}</button>${isDemo() ? `<button type="button" class="link" data-do="restart">${S("Start this case again", "ಈ ಪ್ರಕರಣ ಮೊದಲಿನಿಂದ")}</button>` : `<button type="button" class="link" data-do="notice">${S("Their consent", "ಅವರ ಒಪ್ಪಿಗೆ")}</button>`}</p>`}</section></div>`;
  paint(s);
}
// Left: the paper being read, or the record as people have confirmed it so far.
function side(s, v, w) {
  const back = `<button type="button" class="back link" data-do="home">${ic("back", 18)} <span>${S("All cases", "ಎಲ್ಲ ಪ್ರಕರಣ")}</span></button><p class="table__t">${caseName(key)}</p>`;
  if (step === "papers" && s.order.length && !ui.adding) { const p = s.papers[curPaper(s, w)]; return `${back}<div class="pg ${ui.whole ? "pg--open" : ""}">${p.file ? `<div class="pg__img" id="pgImg"></div><div class="pg__c"><button type="button" class="link" data-do="view" data-k="enh">${ui.view === "enh" ? S("Show as it is", "ಇರುವಂತೆ ತೋರಿಸಿ") : S("Make it clearer", "ಸ್ಪಷ್ಟವಾಗಿ ತೋರಿಸಿ")}</button>${p.original ? `<button type="button" class="link" data-do="view" data-k="raw">${ui.view === "raw" ? S("Straightened copy", "ನೇರ ಮಾಡಿದ ಪ್ರತಿ") : S("Photo as taken", "ತೆಗೆದ ಫೋಟೋ")}</button>` : ""}</div>` : `<p class="help">${S("Read from the portal's page; there is no picture. Compare with the portal.", "ಜಾಲತಾಣದ ಪುಟದಿಂದ ಓದಿದೆ; ಚಿತ್ರ ಇಲ್ಲ. ಜಾಲತಾಣದೊಂದಿಗೆ ಹೋಲಿಸಿ.")}</p>`}</div>`; }
  const o = C.officials(s).at(-1); const f = (k) => (o && C.val(o, k)) || ""; const dc = s.order.map((id) => s.papers[id]).find((p) => p.kind === "death"); const dn = dc && C.val(dc, "name");
  const ln = (a, b) => `<div class="ln"><small>${a}</small>${b ? `<span class="own">${raw(b)}</span>` : `<span class="blank"></span>`}</div>`;
  return `${back}<details class="slip slip--rv" ${wide.matches ? "open" : ""}><summary><b>${S("The record so far", "ಇದುವರೆಗಿನ ದಾಖಲೆ")}</b></summary><div class="sheet1"><div class="sheet1__h"><b>${S("The record so far", "ಇದುವರೆಗಿನ ದಾಖಲೆ")}</b><small>${S("Only what a person has confirmed", "ಒಬ್ಬರು ಒಪ್ಪಿದ್ದು ಮಾತ್ರ")}</small></div>
    ${ln(S("Owner on the official RTC", "ಸರ್ಕಾರಿ ಪಹಣಿಯ ಮಾಲೀಕರು"), f("owner"))}<div class="ln ln--place"><div class="cells"><div class="cell"><small>${S("Village", "ಊರು")}</small><b>${raw(f("village"))}</b></div><div class="cell"><small>${S("Survey", "ಸರ್ವೆ")}</small><b>${raw(f("survey"))}</b></div><div class="cell"><small>${S("Extent", "ವಿಸ್ತೀರ್ಣ")}</small><b>${raw(f("extent"))}</b></div></div></div>
    ${ln(S("Person who died", "ತೀರಿಕೊಂಡವರು"), dn)}<ul class="ln tick2">${s.order.map((id) => { const n = w.papers[id].sug.length + w.papers[id].hand.length; return `<li><button type="button" data-do="paper" data-k="${esc(id)}"><span class="tk ${n ? "" : "tk--ok"}">${n || ic("ok", 14)}</span>${esc(paperTitle(s.papers[id]))}</button></li>`; }).join("")}</ul></div></details>`;
}
function paint(s) {
  for (const c of $$("canvas[data-crop]")) { const [id, ...b] = c.dataset.crop.split("|"); const img = images.get(id); if (img) crop(c, img, { x0: +b[0], y0: +b[1], x1: +b[2], y1: +b[3] }, +(c.dataset.pad || 8)); }
  const box = $("#pgImg"); if (!box) return; const id = curPaper(s, work(s)), p = s.papers[id], img = images.get(id); if (!img) return;
  if (ui.view === "raw" && p.original) { const r = new Image(); r.src = p.original; r.alt = ""; return box.replaceChildren(r); }
  const el = ui.view === "enh" ? enhanced(img) : img.cloneNode(); if (el.alt !== undefined) el.alt = paperTitle(p); box.replaceChildren(el);
  const { w, h } = p.ocr.size || { w: 1, h: 1 }; const hot = ui.hot || (w && work(s).papers[id].sug.length ? null : work(s).papers[id].hand[0]?.key);
  const R = (b, c) => `<rect class="${c}" x="${b.x0 - 5}" y="${b.y0 - 5}" width="${b.x1 - b.x0 + 10}" height="${b.y1 - b.y0 + 10}" rx="3"/>`;
  box.insertAdjacentHTML("beforeend", `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">${Object.values(p.fields).filter((f) => f.bbox && f.status !== "rejected").map((f) => R(f.bbox, `bx ${f.key === hot ? "bx--hot" : ["approved", "corrected"].includes(f.status) ? "bx--ok" : "bx--w"}`)).join("")}</svg>`);
}

// ---------- 1. papers ----------
const curPaper = (s, w) => (ui.paper && s.papers[ui.paper] ? ui.paper : s.order.find((id) => w.papers[id].sug.length + w.papers[id].hand.length) || s.order[0]);
const strip = (id, b, cls = "") => b && images.get(id) ? `<canvas class="crop ${cls}" data-crop="${esc(id)}|${b.x0}|${b.y0}|${b.x1}|${b.y1}"></canvas>` : "";
function drawPapers(s, v, w) {
  if (ui.adding || !s.order.length) return drawAdd(s);
  const id = curPaper(s, w), p = s.papers[id], { sug, hand } = w.papers[id]; const f = Object.values(p.fields); const done = f.filter((x) => ["approved", "corrected", "rejected"].includes(x.status));
  const tabs = `<div class="tabs" role="tablist">${s.order.map((x) => { const n = w.papers[x].sug.length + w.papers[x].hand.length; return `<button type="button" role="tab" aria-selected="${x === id}" data-do="paper" data-k="${esc(x)}"><span class="tk ${n ? "" : "tk--ok"}">${n || ic("ok", 14)}</span>${esc(paperTitle(s.papers[x]))}</button>`; }).join("")}<button type="button" class="tabs__add" data-do="adding">+ ${S("Add a paper", "ದಾಖಲೆ ಸೇರಿಸಿ")}</button></div>`;
  const src = p.role === "official" ? (/simulated/.test(p.ref || "") ? S("Made up for practice", "ಅಭ್ಯಾಸಕ್ಕಾಗಿ ಮಾಡಿದ್ದು") : S("From the government office", "ಸರ್ಕಾರಿ ಕಚೇರಿಯಿಂದ")) : S("Brought by the family: a copy, not proof", "ಕುಟುಂಬ ತಂದದ್ದು: ಪ್ರತಿ ಮಾತ್ರ, ಸಾಕ್ಷ್ಯವಲ್ಲ");
  const whole = p.file ? `<button type="button" class="btn btn--sm only-phone" data-do="whole">${ic("eye", 20)} ${ui.whole ? S("Hide the paper", "ದಾಖಲೆ ಮುಚ್ಚಿ") : S("See the whole paper", "ಪೂರ್ತಿ ದಾಖಲೆ ನೋಡಿ")}</button>` : "";
  let now1, foot;
  if (ui.edit) { const x = p.fields[ui.edit] || { key: ui.edit }; now1 = typeBox(id, x, x.value ?? ""); foot = ""; }
  else if (!p.gate.readable && !ui.passed?.[id]) { now1 = `<h1>${S("A person must read this page.", "ಈ ಪುಟವನ್ನು ಒಬ್ಬ ವ್ಯಕ್ತಿಯೇ ಓದಬೇಕು.")}</h1><div class="note note--warn"><b>${S("Vamsha suggests nothing from it, so it cannot be wrong about it.", "ವಂಶ ಇದರಿಂದ ಏನನ್ನೂ ಸೂಚಿಸುವುದಿಲ್ಲ; ಆದ್ದರಿಂದ ತಪ್ಪು ಹೇಳುವುದೂ ಇಲ್ಲ.")}</b><ul>${p.gate.reasons.map((r) => `<li>${E(r)}</li>`).join("")}</ul></div>
      <p class="help">${S("Look at the paper. If you can read something that matters, write it below.", "ದಾಖಲೆ ನೋಡಿ. ಬೇಕಾದದ್ದು ಓದಲು ಆದರೆ ಕೆಳಗೆ ಬರೆಯಿರಿ.")}</p>${missed(p)}${rowsDone(id, done)}`; foot = next(S("I have looked at it", "ನಾನು ನೋಡಿದ್ದೇನೆ"), `passed`); }
  else if (sug.length) { now1 = `<h1>${S(sug.length === 1 ? "Is this line the same as the paper?" : `Are these ${sug.length} the same as the paper?`, `ಈ ${sug.length} ವಿವರ ದಾಖಲೆಯಂತೆಯೇ ಇವೆಯೇ?`)}</h1><p class="help">${S("On top is the paper. Under it is what the machine read.", "ಮೇಲೆ ಇರುವುದು ದಾಖಲೆ. ಕೆಳಗೆ ಯಂತ್ರ ಓದಿದ್ದು.")}</p>
      <ul class="cmp1">${sug.map((x) => `<li data-hot="${esc(x.key)}"><small>${esc(fieldName(x.key, x.label))}</small>${strip(id, x.bbox)}<b>${raw(x.value)}</b><button type="button" class="link" data-do="edit" data-k="${esc(x.key)}">${S("Not the same", "ಒಂದೇ ಅಲ್ಲ")}</button></li>`).join("")}</ul>`;
    foot = next(S(sug.length === 1 ? "Yes, it is the same" : `Yes, all ${sug.length} are the same`, sug.length === 1 ? "ಹೌದು, ಒಂದೇ" : `ಹೌದು, ಎಲ್ಲ ${sug.length} ಒಂದೇ`), "approveAll"); }
  else if (hand.length) { now1 = typeBox(id, hand[0].missing ? { ...p.fields[hand[0].key], key: hand[0].key, status: "missing" } : hand[0], ""); foot = ""; }
  else { const nx = s.order.find((y) => w.papers[y].sug.length + w.papers[y].hand.length); const nq = work(s, v);
    now1 = `<h1>${nx ? S("This paper is checked.", "ಈ ದಾಖಲೆ ಪರಿಶೀಲಿಸಿದೆ.") : S("Every paper is checked.", "ಎಲ್ಲ ದಾಖಲೆ ಪರಿಶೀಲಿಸಿದೆ.")}</h1>${rowsDone(id, done, true)}`; foot = nx ? next(`${S("Next", "ಮುಂದೆ")}: ${esc(paperTitle(s.papers[nx]))}`, "nextpaper") : next(nq.asks.length ? S("Next: the questions", "ಮುಂದೆ: ಪ್ರಶ್ನೆಗಳು") : S("See the result", "ಫಲಿತಾಂಶ ನೋಡಿ"), nq.asks.length ? "to-questions" : "to-result"); }
  return `${tabs}<div class="now"><p class="ask1__n">${esc(paperTitle(p))}. ${src}.</p>${whole}${now1}</div>${foot}${more(s, p, done, sug.length || hand.length)}`;
}
const rowsDone = (id, done, open = false) => done.length ? `<ul class="got ${open ? "" : "got--s"}">${done.map((x) => `<li><small>${esc(fieldName(x.key, x.label))}</small><b>${x.status === "rejected" ? `<i>${S("Could not be read", "ಓದಲು ಆಗಲಿಲ್ಲ")}</i>` : raw(x.value)}</b><span>${x.status === "approved" ? S("matched", "ಹೊಂದಿದೆ") : x.status === "corrected" ? S("typed", "ಬರೆದದ್ದು") : ""}</span><button type="button" class="link" data-do="edit" data-k="${esc(x.key)}">${S("Change", "ಬದಲಿಸಿ")}</button></li>`).join("")}</ul>` : "";
function typeBox(id, x, val) {
  const why = x.status === "missing" ? S("The machine did not find this on the paper.", "ಯಂತ್ರಕ್ಕೆ ಇದು ದಾಖಲೆಯಲ್ಲಿ ಸಿಗಲಿಲ್ಲ.") : x.reason ? K(x.reason) : "";
  return `<h1>${S("Read this yourself", "ಇದನ್ನು ನೀವೇ ಓದಿ")}: ${esc(fieldName(x.key, x.label))}</h1>${strip(id, x.bbox, "crop--big")}${why ? `<p class="help">${esc(why.replace(/\.?$/, "."))}${x.seen ? ` ${S("It is not used.", "ಅದನ್ನು ಬಳಸಿಲ್ಲ.")}` : ""}</p>` : ""}
    <form data-form="type" data-k="${esc(x.key)}"><label class="f"><span class="fl">${S("Write it exactly as on the paper", "ದಾಖಲೆಯಲ್ಲಿ ಇರುವಂತೆಯೇ ಬರೆಯಿರಿ")}</span><input type="text" id="ty" value="${esc(val)}" autocomplete="off" data-raw></label>
    <div class="nav nav--go"><button class="btn btn--go btn--next">${S("Save", "ಉಳಿಸಿ")}</button>${btn(S("I cannot read it", "ಓದಲು ಆಗದು"), "reject")}${ui.edit ? btn(S("Cancel", "ಬೇಡ"), "cancel") : ""}</div>${isDemo() && !val && x.bbox == null ? `<p class="help">${S("Look at the paper for this line.", "ಈ ಸಾಲಿಗಾಗಿ ದಾಖಲೆ ನೋಡಿ.")}</p>` : ""}</form>`;
}
const missed = (p) => `<form class="row" data-form="missed"><label class="f"><span class="fl">${S("What is it?", "ಇದು ಏನು?")}</span><select name="k">${(SPECS[p.kind]?.length ? SPECS[p.kind] : SPECS.rtc).map((x) => `<option value="${esc(x[0])}">${esc(fieldName(x[0]))}</option>`).join("")}</select></label><label class="f"><span class="fl">${S("Exactly as written", "ಬರೆದಿರುವಂತೆಯೇ")}</span><input type="text" name="v" autocomplete="off"></label><button class="btn">${S("Add", "ಸೇರಿಸಿ")}</button></form>`;
function more(s, p, done, working) {
  const notes = s.agents.filter((a) => a.paperId === p.id && a.job !== "readers"), two = [...s.agents].reverse().find((a) => a.paperId === p.id && a.job === "readers"); const L = ui.live?.[p.id];
  return `<details class="more" id="morePaper"><summary>${S("More about this paper", "ಈ ದಾಖಲೆಯ ಬಗ್ಗೆ ಇನ್ನಷ್ಟು")}</summary>
    ${working && done.length ? `<h3>${S("Already done", "ಆಗಿರುವುದು")}</h3>${rowsDone(p.id, done)}` : ""}
    <h3>${S("How it was read", "ಹೇಗೆ ಓದಲಾಯಿತು")}</h3><p>${p.ocr.source ? S("From the portal's own page.", "ಜಾಲತಾಣದ ಪುಟದಿಂದ.") : isDemo() && !p.id.startsWith("u") ? S(`Tesseract read it earlier (${p.ocr.meanConf}% sure on average). The reading was saved so the case opens at once.`, `Tesseract ಮೊದಲೇ ಓದಿದೆ (ಸರಾಸರಿ ${p.ocr.meanConf}% ಖಚಿತ). ಪ್ರಕರಣ ಬೇಗ ತೆರೆಯಲು ಅದನ್ನು ಉಳಿಸಿದೆ.`) : S(`Tesseract read it in this browser (${p.ocr.meanConf}% sure on average).`, `Tesseract ಈ ಬ್ರೌಸರ್‌ನಲ್ಲೇ ಓದಿದೆ (ಸರಾಸರಿ ${p.ocr.meanConf}% ಖಚಿತ).`)}${p.clean && p.original ? ` ${S("The photo was straightened first; the photo as taken is kept.", "ಮೊದಲು ಫೋಟೋ ನೇರ ಮಾಡಿದೆ; ತೆಗೆದ ಫೋಟೋ ಹಾಗೆಯೇ ಇದೆ.")}` : ""}</p>
    ${p.file ? btn(S("Read it again, live", "ಈಗ ಮತ್ತೆ ಓದಿಸಿ"), "live", "btn--sm") : ""}${L ? `<p class="note ${L.same ? "note--ok" : "note--warn"}">${L.err ? S("It could not be read here.", "ಇಲ್ಲಿ ಓದಲು ಆಗಲಿಲ್ಲ.") : `${S(`${L.lines} lines in ${L.s} seconds, in this browser, with no internet.`, `${L.s} ಸೆಕೆಂಡಿನಲ್ಲಿ ${L.lines} ಸಾಲು, ಈ ಬ್ರೌಸರ್‌ನಲ್ಲೇ, ಇಂಟರ್ನೆಟ್ ಇಲ್ಲದೆ.`)} ${L.same ? S("The same text as before.", "ಮೊದಲಿನಂತೆಯೇ ಇದೆ.") : S(`${L.diff} lines differ from the saved reading. The case keeps what people confirmed.`, `ಉಳಿಸಿದ ಓದಿಗಿಂತ ${L.diff} ಸಾಲು ಬೇರೆ. ಒಬ್ಬರು ಒಪ್ಪಿದ್ದೇ ಪ್ರಕರಣದಲ್ಲಿ ಉಳಿಯುತ್ತದೆ.`)}`}</p>` : ""}
    <h3>${S("A second reader", "ಎರಡನೇ ಓದುಗ")}</h3><p>${S("Another reader reads the same page. Where the two differ, you decide.", "ಇನ್ನೊಂದು ಯಂತ್ರ ಅದೇ ಪುಟ ಓದುತ್ತದೆ. ಎರಡೂ ಬೇರೆ ಹೇಳಿದರೆ ನೀವೇ ನೋಡಿ.")}</p><p class="row0">${btn(S("Compare two readers", "ಎರಡು ಓದು ಹೋಲಿಸಿ"), "two", "btn--sm")}${btn(S("Ask the helpers", "ಸಹಾಯಕರನ್ನು ಕೇಳಿ"), "askagents", "btn--sm")}</p>
    ${two ? `<p class="note">${two.out.rate == null ? S("Only one reader answered, so nothing counts as agreed.", "ಒಂದೇ ಓದುಗ ಉತ್ತರಿಸಿದೆ; ಆದ್ದರಿಂದ ಯಾವುದನ್ನೂ ಒಪ್ಪಿದಂತೆ ಅಲ್ಲ.") : S(`${two.out.agreed} of ${two.out.total} words agree. You read the rest.`, `${two.out.total} ಪದಗಳಲ್ಲಿ ${two.out.agreed} ಹೊಂದುತ್ತವೆ. ಉಳಿದದ್ದನ್ನು ನೀವು ಓದಿ.`)}</p>` : ""}
    ${notes.map((a) => `<p class="note"><b>${{ reader: S("Second reading", "ಎರಡನೇ ಓದು"), skeptic: S("What to doubt", "ಯಾವುದನ್ನು ಅನುಮಾನಿಸಬೇಕು"), will_checker: S("In the will", "ಉಯಿಲಿನಲ್ಲಿ") }[a.job] || ""}</b> ${agentSays(a)} <small>${esc(agentName(a.component))}</small></p>`).join("")}
    <h3>${S("Something the machine missed", "ಯಂತ್ರ ಬಿಟ್ಟದ್ದು")}</h3>${missed(p)}</details>`;
}
const agentSays = (a) => a.job === "reader" ? (a.out.fields.length ? S(`${a.out.fields.length} lines compared.`, `${a.out.fields.length} ಸಾಲು ಹೋಲಿಸಿದೆ.`) : S("Nothing differs.", "ವ್ಯತ್ಯಾಸ ಇಲ್ಲ.")) : a.job === "skeptic" ? a.out.checks.map((c) => S(c.title, kn(c.title) ?? "")).filter(Boolean).map(esc).join(". ") || S("Nothing to add.", "ಹೇಳಲು ಏನೂ ಇಲ್ಲ.") : S(`${a.out.witnesses.length} witness lines, ${a.out.bequests.length} bequests, copied as written.`, `${a.out.witnesses.length} ಸಾಕ್ಷಿ, ${a.out.bequests.length} ಕೊಡುಗೆ, ಬರೆದಿರುವಂತೆಯೇ.`);
function drawAdd(s) {
  const k = ui.kind; const have = new Set(s.order.map((id) => s.papers[id].kind));
  return `<div class="now"><h1>${k ? S(...NAME[k]) : S("Which paper is it?", "ಯಾವ ದಾಖಲೆ?")}</h1>${k ? `${k === "official_rtc" ? `<p class="help">${S("Open Bhoomi, find the land, and save the page as a picture. Or fetch it live.", "ಭೂಮಿ ತೆರೆದು ಜಮೀನು ಹುಡುಕಿ, ಪುಟವನ್ನು ಚಿತ್ರವಾಗಿ ಉಳಿಸಿ. ಅಥವಾ ನೇರವಾಗಿ ತನ್ನಿ.")}</p><label class="f"><span class="fl">${S("Reference number on the copy", "ಪ್ರತಿಯ ಮೇಲಿನ ಸಂಖ್ಯೆ")}</span><input type="text" id="addRef" autocomplete="off" aria-describedby="refMiss"></label><p class="miss" id="refMiss" role="alert" hidden>${S("Write this number first. It shows the copy came from the office.", "ಮೊದಲು ಈ ಸಂಖ್ಯೆ ಬರೆಯಿರಿ. ಪ್ರತಿ ಕಚೇರಿಯಿಂದ ಬಂದದ್ದು ಎಂದು ಇದೇ ತೋರಿಸುತ್ತದೆ.")}</p>` : `<p class="help">${S("Lay it flat in good light. The whole page must be in the picture.", "ಬೆಳಕಿನಲ್ಲಿ ಚಪ್ಪಟೆಯಾಗಿ ಇಡಿ. ಪೂರ್ತಿ ಪುಟ ಚಿತ್ರದಲ್ಲಿ ಇರಲಿ.")}</p>`}
      <div class="nav nav--go"><label class="btn btn--go btn--next">${S("Take or choose the picture", "ಚಿತ್ರ ತೆಗೆಯಿರಿ ಅಥವಾ ಆರಿಸಿ")}<input type="file" id="addFile" accept="image/*"></label>${btn(S("Another paper", "ಬೇರೆ ದಾಖಲೆ"), "kind0")}</div>${k === "official_rtc" ? `<p>${btn(S("Fetch it live from Bhoomi", "ಭೂಮಿಯಿಂದ ನೇರವಾಗಿ ತನ್ನಿ"), "records")}</p>` : ""}`
    : `<div class="owners">${Object.keys(KINDS).map((x) => `<button type="button" class="owner" data-do="kind" data-k="${x}">${S(...NAME[x])}<small>${have.has(x) ? S("Already here. Add another.", "ಈಗಾಗಲೇ ಇದೆ. ಇನ್ನೊಂದು ಸೇರಿಸಿ.") : ({ official_rtc: S("Needed. Fetched by you, from Bhoomi", "ಬೇಕು. ನೀವು ಭೂಮಿಯಿಂದ ತರುವುದು"), death: S("Needed", "ಬೇಕು"), family_tree: S("Needed", "ಬೇಕು"), will: S("If there is one", "ಇದ್ದರೆ"), ref_signature: S("To compare the signature on a will", "ಉಯಿಲಿನ ಸಹಿ ಹೋಲಿಸಲು"), rtc: S("The family's own copy", "ಕುಟುಂಬದ ಬಳಿ ಇರುವ ಪ್ರತಿ"), old_record: S("Anything else", "ಬೇರೆ ಯಾವುದಾದರೂ") })[x]}</small></button>`).join("")}</div>${s.order.length ? `<div class="nav">${btn(S("Back", "ಹಿಂದೆ"), "adding0")}</div>` : ""}`}</div>`;
}

// ---------- 2. questions ----------
const optLabel = (Q, v) => Q.number ? esc(v) : E(Q.options.find((o) => o[0] === v)?.[1] ?? v).replace(" (HSA 1956)", "");
function drawQuestions(s, v, w) {
  const qs = questionsFor(s); const open = w.asks.filter((q) => !ui.skipped?.[q.key]); const Q = qs.find((q) => q.key === ui.q) || open[0]; const cur = Q && s.facts[Q.key]?.value;
  const line = (q) => { const a = s.facts[q.key]; return `<li class="${a ? "q--done" : "q--left"}"><button type="button" data-do="q" data-k="${q.key}"><span class="q__m">${a ? ic("ok", 16) : "?"}</span><span class="q__s"><small>${E(q.ask)}</small><b>${a ? optLabel(q, String(a.value)) : S("Not known yet", "ಇನ್ನೂ ಗೊತ್ತಿಲ್ಲ")}</b></span><span class="q__c">${a ? S("Change", "ಬದಲಿಸಿ") : S("Answer", "ಉತ್ತರಿಸಿ")}</span></button></li>`; }; const rest = qs.filter((q) => q !== Q), got = rest.filter((q) => s.facts[q.key]), not = rest.filter((q) => !s.facts[q.key]);
  const picks = Q && (Q.number ? `<div class="pick pick--n">${[0, 1, 2, 3, 4, 5].map((n) => `<button type="button" class="${String(cur) === String(n) ? "on" : ""}" data-do="answer" data-v="${n}">${n}</button>`).join("")}</div><form class="row" data-form="num"><label class="f f--s"><span class="fl">${S("More than 5", "5 ಕ್ಕಿಂತ ಹೆಚ್ಚು")}</span><input type="number" min="6" max="30" name="v" inputmode="numeric"></label><button class="btn">${S("Save", "ಉಳಿಸಿ")}</button></form>` : `<div class="pick">${Q.options.map((o) => `<button type="button" class="${cur === o[0] ? "on" : ""}" data-do="answer" data-v="${esc(o[0])}">${optLabel(Q, o[0])}</button>`).join("")}</div>`);
  return `<div class="now ask1">${Q ? `<p class="ask1__n">${S(`${w.asks.length} left to ask`, `ಇನ್ನೂ ${w.asks.length} ಕೇಳಬೇಕು`)}. ${S("Ask", "ಕೇಳಬೇಕಾದದ್ದು")}: ${E(Q.source)}</p><h1>${E(Q.ask)}</h1>${picks}<div class="q__foot"><button type="button" class="link" data-do="skip">${S("They do not know", "ಅವರಿಗೆ ಗೊತ್ತಿಲ್ಲ")}</button>${isDemo() && w.asks.length > 1 ? `<button type="button" class="link" data-do="practiceAnswers">${S("Fill in this practice family's answers", "ಅಭ್ಯಾಸದ ಕುಟುಂಬದ ಉತ್ತರ ತುಂಬಿ")}</button>` : ""}</div>`
    : `<h1>${w.asks.length ? S(`${w.asks.length} answers are not known yet.`, `${w.asks.length} ಉತ್ತರ ಇನ್ನೂ ಗೊತ್ತಿಲ್ಲ.`) : S("Every question is answered.", "ಎಲ್ಲ ಪ್ರಶ್ನೆಗೂ ಉತ್ತರ ಸಿಕ್ಕಿದೆ.")}</h1>${w.asks.length ? `<p class="help">${S("You can go on. Vamsha never reads an unknown as good news.", "ಮುಂದೆ ಹೋಗಬಹುದು. ಗೊತ್ತಿಲ್ಲದ್ದನ್ನು ವಂಶ ಸರಿ ಎಂದು ಎಂದೂ ತಿಳಿಯುವುದಿಲ್ಲ.")}</p>` : ""}`}</div>
    ${Q ? "" : next(S("Next: who must sign", "ಮುಂದೆ: ಯಾರು ಸಹಿ ಮಾಡಬೇಕು"), "to-family", "to-papers")}${not.length ? `<details class="more" id="qleft" ${Q ? "" : "open"}><summary>${S(`${not.length} more to ask`, `ಇನ್ನೂ ${not.length} ಪ್ರಶ್ನೆ`)}</summary><ul class="qs qs--in">${not.map(line).join("")}</ul></details>` : ""}${got.length ? `<ul class="qs">${got.map(line).join("")}</ul>` : ""}`;
}

// ---------- 3. who must sign, and the person at the desk ----------
function drawFamily(s, v, w) {
  const h = v.triage.heirs; const rows = h.rows.length ? h.rows : h.members.map((m) => ({ name: m.name, rel: m.label })); const cc = certificateCheck(s); const id = Object.values(s.identities).at(-1);
  const must = rows.filter((r) => r.mustSign).length;
  return `<div class="now"><h1>${!h.tree ? S("There is no family tree certificate yet.", "ವಂಶವೃಕ್ಷ ಪ್ರಮಾಣಪತ್ರ ಇನ್ನೂ ಇಲ್ಲ.") : must ? S(`${must} people must sign.`, `${must} ಜನ ಸಹಿ ಮಾಡಬೇಕು.`) : S("Who must sign is not known yet.", "ಯಾರು ಸಹಿ ಮಾಡಬೇಕು ಎಂದು ಇನ್ನೂ ಗೊತ್ತಿಲ್ಲ.")}</h1>
    <p class="help">${h.tree ? must ? S("From the family tree certificate. A daughter signs like a son.", "ವಂಶವೃಕ್ಷ ಪ್ರಮಾಣಪತ್ರದಿಂದ. ಮಗನಂತೆಯೇ ಮಗಳೂ ಸಹಿ ಮಾಡಬೇಕು.") : S("Answer the questions first.", "ಮೊದಲು ಪ್ರಶ್ನೆಗಳಿಗೆ ಉತ್ತರಿಸಿ.") : S("You can apply for it for the family, from here.", "ಕುಟುಂಬದ ಪರವಾಗಿ ಇಲ್ಲಿಂದಲೇ ಅರ್ಜಿ ಹಾಕಬಹುದು.")}</p>
    ${rows.length ? `<ul class="heirs">${rows.map((r) => `<li><b>${raw(r.name)}</b><small>${E(r.rel)}</small><span class="${r.mustSign ? "yes" : ""}">${r.mustSign ? `${ic("ok", 16)} ${S("Must sign", "ಸಹಿ ಬೇಕು")}` : must ? S("Need not", "ಬೇಕಿಲ್ಲ") : ""}</span></li>`).join("")}</ul>` : ""}
    ${h.problems.map((p) => `<div class="note ${p.colour === "RED" ? "note--bad" : "note--warn"}"><b>${E(p.title)}</b><p>${E(p.next)}</p></div>`).join("")}
    ${cc && !cc.same ? `<div class="note note--bad"><b>${S("The certificate and the family's own list differ.", "ಪ್ರಮಾಣಪತ್ರಕ್ಕೂ ಕುಟುಂಬದ ಪಟ್ಟಿಗೂ ವ್ಯತ್ಯಾಸ ಇದೆ.")}</b><p>${[...cc.missing, ...cc.extra].map((x) => raw(x.name)).join(", ")}</p></div>` : ""}
    ${h.defaultShares ? `<details class="more" id="shares"><summary>${S("What the law gives if there is no will", "ಉಯಿಲು ಇಲ್ಲದಿದ್ದರೆ ಕಾನೂನು ಏನು ಕೊಡುತ್ತದೆ")}</summary><ul class="heirs">${h.defaultShares.rows.map((r) => `<li><b>${raw(r.who)}</b><small>${E(r.rel)}</small><span>${E(r.share)}</span></li>`).join("")}</ul>${h.defaultShares.caveats.map((c) => `<p class="help">${E(c)}</p>`).join("")}</details>` : ""}
    ${nkBox(s, h)}
    <h2 class="sec">${S("Is the person at the desk who they say?", "ಮೇಜಿನ ಮುಂದೆ ಇರುವವರು ಅವರೇ ತಾನೇ?")}</h2>
    ${id && id.review?.mark !== "redo" ? `<p class="note note--ok">${ic("ok", 18)} ${S("Recorded", "ದಾಖಲಾಗಿದೆ")}: ${E(id.name)}. ${id.review ? S("Checked by the second person.", "ಎರಡನೇ ವ್ಯಕ್ತಿ ನೋಡಿದ್ದಾರೆ.") : S("The second person watches it next.", "ಮುಂದೆ ಎರಡನೇ ವ್ಯಕ್ತಿ ನೋಡುತ್ತಾರೆ.")}</p>`
      : `<p class="help">${S("A 20 second video: they turn their head as asked, then read four words aloud. The second person compares it with their photo ID.", "20 ಸೆಕೆಂಡಿನ ವಿಡಿಯೋ: ಹೇಳಿದಂತೆ ತಲೆ ತಿರುಗಿಸಿ, ನಾಲ್ಕು ಪದ ಓದಬೇಕು. ಎರಡನೇ ವ್ಯಕ್ತಿ ಅದನ್ನು ಗುರುತಿನ ಚೀಟಿಯೊಂದಿಗೆ ಹೋಲಿಸುತ್ತಾರೆ.")}</p><label class="f"><span class="fl">${S("Name on their photo ID", "ಗುರುತಿನ ಚೀಟಿಯ ಹೆಸರು")}</span><input type="text" id="idName" autocomplete="off" value="${isDemo() ? "Ravi bin Ramaiah" : ""}"></label><div id="cam"></div>
        ${isDemo() ? `<p>${btn(S("Practise without a camera", "ಕ್ಯಾಮರಾ ಇಲ್ಲದೆ ಅಭ್ಯಾಸ ಮಾಡಿ"), "practiceId", "btn--mt")}</p>` : ""}`}</div>
    ${w.video ? next(S("Record the video", "ವಿಡಿಯೋ ದಾಖಲಿಸಿ"), "record", "to-questions") : next(S("Give it to the second person", "ಎರಡನೇ ವ್ಯಕ್ತಿಗೆ ಕೊಡಿ"), "to-second", "to-questions")}`;
}
function nkBox(s, h) {
  const nk = nkState(s), aff = nkAffidavit(s, { applicant: Object.values(s.identities).at(-1)?.name || null }); const list = declaredHeirs(s);
  return `<details class="more" id="nk" ${h.tree ? "" : "open"}><summary>${S("Apply for the family tree certificate", "ವಂಶವೃಕ್ಷ ಪ್ರಮಾಣಪತ್ರಕ್ಕೆ ಅರ್ಜಿ")}: ${E(nk.stage)}</summary>
    <form data-form="heirs"><label class="f"><span class="fl">${S("Everyone in the family, one on each line. Ask about daughters by name.", "ಕುಟುಂಬದ ಪ್ರತಿಯೊಬ್ಬರು, ಒಂದು ಸಾಲಿಗೆ ಒಬ್ಬರು. ಹೆಣ್ಣುಮಕ್ಕಳ ಹೆಸರು ಕೇಳಿ.")}</span><textarea name="v" rows="4" placeholder="${S("Wife: Gowramma", "ಹೆಂಡತಿ: ಗೌರಮ್ಮ")}">${esc(list.map((x) => `${S(x.rel, kn(x.rel) || x.rel)}: ${x.name}`).join("\n"))}</textarea></label><button class="btn btn--sm">${S("Save the list", "ಪಟ್ಟಿ ಉಳಿಸಿ")}</button></form>
    ${list.length ? aff.problems.map((p) => `<p class="note note--warn">${E(p)}</p>`).join("") : ""}
    <div class="row">${btn(S("Print the draft statement (in English)", "ಹೇಳಿಕೆಯ ಕರಡು ಮುದ್ರಿಸಿ (ಇಂಗ್ಲಿಷ್)"), "affidavit", "btn--sm")}<a class="btn btn--sm" href="https://${esc(NK_SERVICE.portal)}" target="_blank" rel="noopener">${S("Open Nadakacheri", "ನಾಡಕಚೇರಿ ತೆರೆಯಿರಿ")}</a></div>
    <label class="f"><span class="fl">${S("Application number from the portal", "ಜಾಲತಾಣ ಕೊಟ್ಟ ಅರ್ಜಿ ಸಂಖ್ಯೆ")}</span><input type="text" id="nkAck" autocomplete="off"></label>
    <div class="row">${[["applied", "Applied", "ಅರ್ಜಿ ಹಾಕಿದೆ"], ["issued", "Certificate came", "ಪ್ರಮಾಣಪತ್ರ ಬಂದಿದೆ"], ["rejected", "Rejected", "ತಿರಸ್ಕರಿಸಿದ್ದಾರೆ"]].map((x) => `<button type="button" class="btn btn--sm" data-do="nk" data-k="${x[0]}">${S(x[1], x[2])}</button>`).join("")}</div>
    ${nk.events.map((e) => `<p class="help">${when(e.at)}: ${E(e.action)}${e.ack ? `, ${raw(e.ack)}` : ""}</p>`).join("")}</details>`;
}

// ---------- 4. the second person ----------
const REASON = (f) => /^gate:/.test(f.id) ? "read the page myself; what matters is typed" : /beneficiary/.test(f.id) ? "identity seen, the name matches" : /left-out/.test(f.id) ? "the family was told" : /liabil|loan/.test(f.id) ? "loan noted, lender named" : /tenure|pending|phodi/.test(f.id) ? "asked at the office and noted" : "looked at it, nothing wrong";
function drawSecond(s, v, w) {
  const R = esc(nick(checker())), M = esc(nick(maker()));
  if (!w.cards.length) return `<div class="now"><h1>${w.video ? S("First record the video.", "ಮೊದಲು ವಿಡಿಯೋ ದಾಖಲಿಸಿ.") : S(`${R} has checked everything.`, `${R} ಎಲ್ಲವನ್ನೂ ಪರಿಶೀಲಿಸಿದ್ದಾರೆ.`)}</h1>${doneBy2(s, v)}</div>${w.video ? next(S("Go to the video", "ವಿಡಿಯೋಗೆ ಹೋಗಿ"), "to-family") : next(S("See the result", "ಫಲಿತಾಂಶ ನೋಡಿ"), "to-result", "to-family")}`;
  if (!ui.checking) return `<div class="now hand"><p class="ask1__n">${S(`${w.cards.length} things to check`, `${w.cards.length} ವಿಷಯ ಪರಿಶೀಲಿಸಬೇಕು`)}</p><h1>${isDemo() ? S(`Give the computer to ${R}.`, `ಕಂಪ್ಯೂಟರ್ ಅನ್ನು ${R}ಗೆ ಕೊಡಿ.`) : S("Give the computer to a second person.", "ಕಂಪ್ಯೂಟರ್ ಅನ್ನು ಎರಡನೇ ವ್ಯಕ್ತಿಗೆ ಕೊಡಿ.")}</h1><p class="help">${S(`${M} read the papers, so ${M} cannot do this part. The rules refuse it.`, `ದಾಖಲೆ ಓದಿದ್ದು ${M}; ಆದ್ದರಿಂದ ಈ ಭಾಗವನ್ನು ${M} ಮಾಡಲು ಆಗದು. ನಿಯಮ ತಡೆಯುತ್ತದೆ.`)}</p>
    ${isDemo() ? "" : `<label class="f"><span class="fl">${S("Second person's name", "ಎರಡನೇ ವ್ಯಕ್ತಿಯ ಹೆಸರು")}</span><input type="text" id="secondName" autocomplete="off" value="${esc(store.get("vamsha.desk.second") || "")}"></label>`}</div>
    ${next(isDemo() ? S(`I am ${R}. Start`, `ನಾನು ${R}. ಆರಂಭಿಸಿ`) : S("I am the second person. Start", "ನಾನೇ ಎರಡನೇ ವ್ಯಕ್ತಿ. ಆರಂಭಿಸಿ"), "checking", "to-family")}<p><button type="button" class="link" data-do="tryMaker">${S(`See what happens if ${M} tries`, `${M} ಪ್ರಯತ್ನಿಸಿದರೆ ಏನಾಗುತ್ತದೆ ನೋಡಿ`)}</button></p>`;
  const c = w.cards[0]; const n = `<p class="ask1__n">${S(`${w.cards.length} left. ${R} is checking.`, `ಇನ್ನೂ ${w.cards.length}. ಪರಿಶೀಲಿಸುತ್ತಿರುವವರು ${R}.`)}</p>`;
  const own = (kind) => ui.own ? `<form data-form="own" data-m="${ui.own}"><label class="f"><span class="fl">${S("What did you see?", "ಏನು ಕಂಡಿತು?")}</span><textarea name="v" rows="2"></textarea></label><button class="btn btn--go">${S("Save", "ಉಳಿಸಿ")}</button></form>` : "";
  if (c.t === "id") { const pr = log.some((e) => e.type === "identity" && e.personId === c.i.personId && e.practice); const clip = clips.get(c.i.personId);
    return `<div class="now">${n}<h1>${S("Is this the person on the photo ID?", "ಗುರುತಿನ ಚೀಟಿಯಲ್ಲಿ ಇರುವವರು ಇವರೇ?")}</h1>${clip ? `<video src="${clip}" controls playsinline></video>` : `<p class="note note--warn">${pr ? S("Practice: no video was recorded. With a real family you would watch it here.", "ಅಭ್ಯಾಸ: ವಿಡಿಯೋ ದಾಖಲಿಸಿಲ್ಲ. ನಿಜವಾದ ಕುಟುಂಬವಾದರೆ ಇಲ್ಲಿ ನೋಡುತ್ತೀರಿ.") : S("The video is no longer on this computer. Videos are never saved. Record it again.", "ವಿಡಿಯೋ ಈಗ ಈ ಕಂಪ್ಯೂಟರ್‌ನಲ್ಲಿ ಇಲ್ಲ. ವಿಡಿಯೋ ಉಳಿಸುವುದಿಲ್ಲ. ಮತ್ತೆ ದಾಖಲಿಸಿ.")}</p>`}
      <dl class="kv"><dt>${S("Name", "ಹೆಸರು")}</dt><dd>${E(c.i.name)}</dd><dt>${S("They should turn", "ತಿರುಗಬೇಕಾದದ್ದು")}</dt><dd>${c.i.order.map((o) => S(...DIR[o])).join(", ")}</dd><dt>${S("They should read", "ಓದಬೇಕಾದದ್ದು")}</dt><dd lang="kn">${esc(String(c.i.phrase).split(" (")[0])}</dd></dl>
      <div class="pick">${[["match", "Yes, the same person", "ಹೌದು, ಅವರೇ"], ["no_match", "No, someone else", "ಅಲ್ಲ, ಬೇರೆಯವರು"], ["redo", "Not clear, record again", "ಸ್ಪಷ್ಟವಿಲ್ಲ, ಮತ್ತೆ ದಾಖಲಿಸಿ"]].map((x) => `<button type="button" data-do="idmark" data-k="${x[0]}">${S(x[1], x[2])}</button>`).join("")}</div></div>`; }
  if (c.t === "will") { const wp = s.order.find((id) => s.papers[id].kind === "will"), rp = s.order.find((id) => s.papers[id].kind === "ref_signature"); const wb = signatureBox(s.papers[wp]), rb = rp && signatureBox(s.papers[rp]); const wit = Object.values(s.papers[wp].fields).filter((f) => /^witness/.test(f.key) && f.bbox);
    const T = { signature: [S("Do these two signatures look the same?", "ಈ ಎರಡು ಸಹಿ ಒಂದೇ ರೀತಿ ಇವೆಯೇ?"), `<div class="sigs2"><figure>${strip(wp, wb, "crop--sig")}<figcaption>${S("On the will", "ಉಯಿಲಿನಲ್ಲಿ")}</figcaption></figure><figure>${rb ? strip(rp, rb, "crop--sig") : `<p>${S("No earlier signature here", "ಹಿಂದಿನ ಸಹಿ ಇಲ್ಲ")}</p>`}<figcaption>${S("On an earlier registered paper", "ಹಿಂದಿನ ನೋಂದಾಯಿತ ಪತ್ರದಲ್ಲಿ")}</figcaption></figure></div>`, ["Yes, the same", "ಹೌದು, ಒಂದೇ", "the two signatures look the same"], ["No, different", "ಇಲ್ಲ, ಬೇರೆ", "the two signatures look different"]],
      witnesses: [S("Did two witnesses sign the original?", "ಮೂಲದಲ್ಲಿ ಇಬ್ಬರು ಸಾಕ್ಷಿಗಳು ಸಹಿ ಮಾಡಿದ್ದಾರೆಯೇ?"), `<p class="help">${S(`The machine found ${wit.length} witness line${wit.length === 1 ? "" : "s"}.`, `ಯಂತ್ರಕ್ಕೆ ${wit.length} ಸಾಕ್ಷಿ ಸಾಲು ಸಿಕ್ಕಿದೆ.`)}</p>${wit.map((f) => strip(wp, f.bbox)).join("")}`, ["Yes, two", "ಹೌದು, ಇಬ್ಬರು", "both witness signatures are on the original"], ["No", "ಇಲ್ಲ", "a witness signature is missing"]],
      original: [S("Did you see the original will, on paper?", "ಮೂಲ ಉಯಿಲನ್ನು ಕಾಗದದಲ್ಲಿ ನೋಡಿದಿರಾ?"), "", ["Yes, the original", "ಹೌದು, ಮೂಲ", "original seen at the desk"], ["Only a photo", "ಫೋಟೋ ಮಾತ್ರ", "only a photo was brought"]] }[c.k];
    return `<div class="now">${n}<h1>${T[0]}</h1>${T[1]}<div class="pick"><button type="button" data-do="will" data-k="${c.k}" data-m="ok" data-v="${T[2][2]}">${S(T[2][0], T[2][1])}</button><button type="button" data-do="will" data-k="${c.k}" data-m="problem" data-v="${T[3][2]}">${S(T[3][0], T[3][1])}</button></div></div>`; }
  const f = c.f, r = REASON(f); const pid = (f.cites || []).find((x) => x.paper)?.paper;
  return `<div class="now">${n}<h1>${E(f.title)}</h1><p class="help">${E(f.detail)}</p><div class="note note--warn"><b>${S("What to do", "ಏನು ಮಾಡಬೇಕು")}</b><p>${E(f.fix)}</p></div>${pid && s.papers[pid]?.file ? `<details class="more" id="fp"><summary>${S("Look at the paper", "ದಾಖಲೆ ನೋಡಿ")}</summary><img class="fullimg" src="${esc(s.papers[pid].file)}" alt="${esc(paperTitle(s.papers[pid]))}"></details>` : ""}
    <div class="pick"><button type="button" data-do="clear" data-k="${esc(f.id)}" data-v="${esc(r)}">${E(r).replace(/^./, (x) => x.toUpperCase())}</button><button type="button" data-do="own" data-k="${esc(f.id)}">${S("Something else", "ಬೇರೆ ಏನೋ")}</button></div>${own()}<p class="help">${S("Your name and this reason stay on the case.", "ನಿಮ್ಮ ಹೆಸರು, ಈ ಕಾರಣ ಪ್ರಕರಣದಲ್ಲಿ ಉಳಿಯುತ್ತದೆ.")}</p></div>`;
}
function doneBy2(s, v) {
  const L = [...Object.values(s.identities).filter((i) => i.review).map((i) => [S("Identity", "ಗುರುತು"), i.review.mark === "match", i.review]), ...Object.entries(s.will).map(([k, m]) => [S({ signature: "Signature on the will", witnesses: "Witnesses", original: "The original will" }[k], { signature: "ಉಯಿಲಿನ ಸಹಿ", witnesses: "ಸಾಕ್ಷಿಗಳು", original: "ಮೂಲ ಉಯಿಲು" }[k]), m.mark === "ok", m]), ...v.flags.filter((f) => f.cleared).map((f) => [K(f.title), true, { note: f.cleared.reason, by: f.cleared.by }])];
  return L.length ? `<ul class="got">${L.map(([t, ok, r]) => `<li><small>${esc(t)}</small><b class="${ok ? "" : "bad"}">${E(r.note)}</b><span>${esc(nick(r.by))}</span></li>`).join("")}</ul>` : `<p class="help">${S("Nothing here needed a second person.", "ಇಲ್ಲಿ ಎರಡನೇ ವ್ಯಕ್ತಿಗೆ ಏನೂ ಇರಲಿಲ್ಲ.")}</p>`;
}

// ---------- 5. the result ----------
const LV = { GREEN: "ok", AMBER: "warn", RED: "red", "NO PATH": "stop" };
function drawResult(s, v, w) {
  const t = v.triage, stale = v.freshness.stale; const c = INDEX.find((x) => x.key === key); const later = c?.later && !s.papers[c.later.id];
  const undone = !s.order.length ? ["papers", S("add the papers", "ದಾಖಲೆ ಸೇರಿಸಿ")] : w.n ? ["papers", S(`${w.n} lines on the papers`, `ದಾಖಲೆಯ ${w.n} ವಿವರ`)] : w.asks.length ? ["questions", S(`${w.asks.length} questions`, `${w.asks.length} ಪ್ರಶ್ನೆ`)] : w.video ? ["family", S("the video", "ವಿಡಿಯೋ")] : w.cards.length ? ["second", S(`${w.cards.length} checks by the second person`, `ಎರಡನೇ ವ್ಯಕ್ತಿಯ ${w.cards.length} ಪರಿಶೀಲನೆ`)] : null;
  const f = t.findings[0]; const stops = v.flags.filter((x) => !x.cleared && !x.clearable && !/^(missing|read|id:none|will:(signature|witnesses|original)$)/.test(x.id) || (!x.cleared && x.hard));
  const HEAD = { GREEN: v.cleared ? ["Ready to file.", "ಅರ್ಜಿ ಸಲ್ಲಿಸಬಹುದು."] : ["Nearly ready.", "ಬಹುತೇಕ ಸಿದ್ಧ."], AMBER: ["Not yet. This can be fixed.", "ಈಗಲ್ಲ. ಇದನ್ನು ಸರಿಪಡಿಸಬಹುದು."], RED: ["Stop. A court or an officer decides this.", "ನಿಲ್ಲಿಸಿ. ಇದನ್ನು ನ್ಯಾಯಾಲಯ ಅಥವಾ ಅಧಿಕಾರಿ ತೀರ್ಮಾನಿಸಬೇಕು."], "NO PATH": ["This land cannot be inherited.", "ಈ ಜಮೀನು ಪೌತಿಯಿಂದ ಬರುವುದಿಲ್ಲ."] }[t.colour];
  const h = stale ? S("This check is too old. Look again.", "ಈ ಪರಿಶೀಲನೆ ಹಳೆಯದು. ಮತ್ತೆ ನೋಡಿ.") : undone && t.colour !== "RED" && t.colour !== "NO PATH" ? S("Not finished yet.", "ಇನ್ನೂ ಮುಗಿದಿಲ್ಲ.") : S(...HEAD); const lv = stale || (undone && !["RED", "NO PATH"].includes(t.colour)) ? "warn" : v.cleared ? "ok" : t.colour === "GREEN" ? "warn" : LV[t.colour];
  const [main, does] = undone && !stale ? [`${S("Still to do", "ಇನ್ನೂ ಮಾಡಬೇಕಾದದ್ದು")}: ${undone[1]}`, `to-${undone[0]}`] : later && !hoursLater ? [S("Fetch the RTC again and compare", "ಪಹಣಿ ಮತ್ತೆ ತಂದು ಹೋಲಿಸಿ"), "recheck"] : stale ? [hoursLater ? S("Back to today", "ಇಂದಿಗೆ ಹಿಂತಿರುಗಿ") : S("Add a fresh RTC", "ಹೊಸ ಪಹಣಿ ಸೇರಿಸಿ"), hoursLater ? "later" : "freshRtc"] : v.cleared ? [S("Next: get everyone's signature", "ಮುಂದೆ: ಎಲ್ಲರ ಸಹಿ ಪಡೆಯಿರಿ"), "to-file"] : [S("Print this for the family", "ಕುಟುಂಬಕ್ಕಾಗಿ ಮುದ್ರಿಸಿ"), "printResult"];
  const li = (x, i) => `<li class="find"><span class="dot lv-${LV[x.colour]}"></span><div><b>${E(x.title)}</b><p>${E(x.why)}</p><p class="find__n">${E(x.next)}</p>${x.law.length ? `<small>${x.law.map((l) => esc(K(citeText(l.id)))).join("; ")}</small>` : ""}</div></li>`;
  return `<section class="verdict lv-${lv}"><span class="verdict__ic">${ic(lv === "ok" ? "ok" : lv === "warn" ? "wait" : "stop", 44)}</span><h1 class="verdict__h">${h}</h1><div class="next">${f && !(undone && lv === "warn") && !stale ? `<b>${E(f.title)}</b><p>${E(f.next)}</p>` : stale ? `<p>${S("A land record can change any day, so every check ends after 72 hours.", "ಜಮೀನಿನ ದಾಖಲೆ ಯಾವ ದಿನವೂ ಬದಲಾಗಬಹುದು. ಆದ್ದರಿಂದ ಪ್ರತಿ ಪರಿಶೀಲನೆ 72 ಗಂಟೆ ಮಾತ್ರ.")}</p>` : ""}${later && !undone ? `<p>${S("Before anyone relies on this, look at the record once more.", "ಯಾರಾದರೂ ಇದನ್ನು ನಂಬುವ ಮೊದಲು ದಾಖಲೆಯನ್ನು ಇನ್ನೊಮ್ಮೆ ನೋಡಿ.")}</p>` : ""}${btn(main, does, "btn--go")}</div></section>
    <p class="asof">${v.freshness.asOf ? `${S("True on", "ಈ ದಿನದ ಮಾಹಿತಿ")} ${when(v.freshness.asOf)}. ${S("Ends", "ಮುಗಿಯುವುದು")} ${when(v.freshness.expires)}.` : S("There is no official copy, so nothing here is certain.", "ಸರ್ಕಾರಿ ಪ್ರತಿ ಇಲ್ಲ; ಆದ್ದರಿಂದ ಯಾವುದೂ ಖಚಿತವಲ್ಲ.")} ${E(t.note)}</p>
    ${stops.length ? `<h2 class="sec">${S("What stops it", "ಯಾವುದು ತಡೆಯುತ್ತಿದೆ")}</h2><ul class="finds">${stops.map((x) => `<li class="find"><span class="dot ${x.severity === "high" ? "lv-red" : ""}"></span><div><b>${E(x.title)}</b><p>${E(x.detail)}</p><p class="find__n">${E(x.fix)}</p></div></li>`).join("")}</ul>` : ""}
    ${t.findings.length > 1 || !stops.length ? `<h2 class="sec">${S("Why, and what to do", "ಯಾಕೆ, ಏನು ಮಾಡಬೇಕು")}</h2><ul class="finds">${t.findings.map(li).join("")}</ul>` : ""}
    <details class="more" id="path"><summary>${S("The eight questions behind this answer", "ಈ ಉತ್ತರದ ಹಿಂದಿನ ಎಂಟು ಪ್ರಶ್ನೆಗಳು")}</summary><ol class="path">${t.steps.map((x) => `<li><small>${E(x.q)}</small><b>${E(x.a)}</b></li>`).join("")}</ol></details>
    <h2 class="sec">${S("Take it away", "ಜೊತೆಗೆ ಒಯ್ಯಲು")}</h2><div class="row0">${btn(S("Print this result", "ಈ ಫಲಿತಾಂಶ ಮುದ್ರಿಸಿ"), "printResult", "btn--sm")}${btn(S("Write a note for the family", "ಕುಟುಂಬಕ್ಕೆ ಚೀಟಿ ಬರೆಯಿರಿ"), "explain", "btn--sm")}${btn(S("Full report (PDF)", "ಪೂರ್ಣ ವರದಿ (PDF, ಇಂಗ್ಲಿಷ್)"), "pdf", "btn--sm")}</div>${ui.note ? `<div class="msg" ${lang === "kn" ? 'lang="kn"' : ""}><p>${esc(lang === "kn" ? ui.note.kn : ui.note.en)}</p><small>${S("Written by", "ಬರೆದದ್ದು")}: ${esc(agentName(ui.note.by))}. ${S("Read it before you give it.", "ಕೊಡುವ ಮೊದಲು ನೀವು ಓದಿ.")}</small></div>` : ""}
    ${isDemo() && !stale && !undone ? `<div class="demobar"><button type="button" class="link" data-do="later">${S("See this case 73 hours later", "73 ಗಂಟೆಯ ನಂತರ ಈ ಪ್ರಕರಣ ನೋಡಿ")}</button></div>` : ""}`;
}
function printResult() {
  const s = st(), v = C.status(s, now()), t = v.triage, o = C.officials(s).at(-1); const g = (k) => esc((o && C.val(o, k)) || "________");
  printPage(S("Result", "ಫಲಿತಾಂಶ"), `<h1>${S("Result of the check", "ಪರಿಶೀಲನೆಯ ಫಲಿತಾಂಶ")}</h1>${isDemo() ? `<div class="draft">${S("PRACTICE CASE, made-up papers", "ಅಭ್ಯಾಸದ ಪ್ರಕರಣ, ಕಾಲ್ಪನಿಕ ದಾಖಲೆಗಳು")}</div>` : ""}<p><b>${S("Land", "ಜಮೀನು")}:</b> ${S("survey no.", "ಸರ್ವೆ ನಂ.")} ${g("survey")}, ${g("village")}, ${g("taluk")}<br><b>${S("Owner on the official RTC", "ಸರ್ಕಾರಿ ಪಹಣಿಯ ಮಾಲೀಕರು")}:</b> ${g("owner")}<br><b>${S("Result", "ಫಲಿತಾಂಶ")}:</b> ${E(t.label)}<br><b>${S("Checked", "ಪರಿಶೀಲಿಸಿದ್ದು")}:</b> ${when(v.freshness.asOf)}, ${S("ends", "ಮುಗಿಯುವುದು")} ${when(v.freshness.expires)}</p>
    <h2>${S("What to do", "ಏನು ಮಾಡಬೇಕು")}</h2><ul class="tick">${t.findings.map((x) => `<li><b>${E(x.title)}</b><br>${E(x.next)}</li>`).join("")}</ul><p class="foot">${esc(nick(maker()))}, ${esc(nick(checker()))}. ${S("Vamsha decides nothing; the office decides.", "ವಂಶ ಏನನ್ನೂ ತೀರ್ಮಾನಿಸುವುದಿಲ್ಲ; ಕಚೇರಿ ತೀರ್ಮಾನಿಸುತ್ತದೆ.")}</p>`, lang) || toast(S("Allow pop-ups to print.", "ಮುದ್ರಿಸಲು ಪಾಪ್-ಅಪ್ ಅನುಮತಿಸಿ."));
}

// ---------- 6. file and track ----------
function drawFile(s, v, w) {
  const fp = filingPack(s, now()), tr = trackState(s, now()), c = consentState(s, now()); const n = c.rows.filter((r) => r.counts).length; const filed = tr.stage !== "not filed";
  const row = (r) => { const H = esc(r.name); return `<li class="sign"><b>${raw(r.name)}</b><small>${E(r.rel)}, ${E(r.state)}</small>${r.counts ? `<span class="yes">${ic("ok", 18)}</span>` : /waiting for a second/.test(r.state) ? `<button type="button" class="btn btn--sm" data-do="cs" data-k="reviewed" data-h="${H}">${S(`${esc(nick(checker()))}: I heard them and saw the ID`, `${esc(nick(checker()))}: ಹೇಳಿಕೆ ಕೇಳಿದೆ, ಚೀಟಿ ನೋಡಿದೆ`)}</button>` : `<button type="button" class="btn btn--sm" data-do="cs" data-k="signed-in_person" data-h="${H}">${S("Signed here, in front of me", "ನನ್ನ ಮುಂದೆ ಸಹಿ ಮಾಡಿದರು")}</button>`}</li>`; };
  if (!fp.ready && !filed && v.triage.colour !== "GREEN") return `<div class="now"><h1>${S("Do not file this yet.", "ಇದನ್ನು ಈಗ ಸಲ್ಲಿಸಬೇಡಿ.")}</h1><p class="help">${E(fp.banner)}</p></div>${next(S("See what to do first", "ಮೊದಲು ಏನು ಮಾಡಬೇಕು ನೋಡಿ"), "to-result")}${valueBox(s)}`;
  const main = filed ? "" : c.all ? next(S("Print the filing papers (PDF, in English)", "ಅರ್ಜಿ ದಾಖಲೆ ಮುದ್ರಿಸಿ (PDF, ಇಂಗ್ಲಿಷ್)"), "filing", "to-result") : "";
  return `<div class="now"><h1>${filed ? E(tr.events.at(-1)?.stage ? STAGES.find((x) => x[0] === tr.stage)?.[1] || tr.stage : tr.stage) : c.all ? S("Everyone has signed. File it.", "ಎಲ್ಲರೂ ಸಹಿ ಮಾಡಿದ್ದಾರೆ. ಅರ್ಜಿ ಸಲ್ಲಿಸಿ.") : S(`${n} of ${c.rows.length} have signed.`, `${c.rows.length} ರಲ್ಲಿ ${n} ಜನ ಸಹಿ ಮಾಡಿದ್ದಾರೆ.`)}</h1><p class="help">${filed ? E(tr.next) : S("Each person signs for themselves. No one signs for a sister.", "ಪ್ರತಿಯೊಬ್ಬರೂ ತಾವೇ ಸಹಿ ಮಾಡಬೇಕು. ತಂಗಿಯ ಪರವಾಗಿ ಯಾರೂ ಸಹಿ ಮಾಡುವಂತಿಲ್ಲ.")}</p>
    ${c.rows.length ? `<ul class="signs">${c.rows.map(row).join("")}</ul>${c.all ? "" : `<details class="more" id="esign"><summary>${S("Someone is far away, or refuses", "ಒಬ್ಬರು ದೂರ ಇದ್ದಾರೆ, ಅಥವಾ ಒಪ್ಪುತ್ತಿಲ್ಲ")}</summary><p>${S("Aadhaar eSign needs a licensed provider, which this desk does not have yet. You can practise it; a practice signature never counts.", "ಆಧಾರ್ ಇ-ಸಹಿಗೆ ಅಧಿಕೃತ ಸಂಸ್ಥೆ ಬೇಕು; ಅದು ಇಲ್ಲಿ ಇನ್ನೂ ಇಲ್ಲ. ಅಭ್ಯಾಸ ಮಾಡಬಹುದು; ಅಭ್ಯಾಸದ ಸಹಿ ಲೆಕ್ಕಕ್ಕಿಲ್ಲ.")}</p>${c.rows.filter((r) => !r.counts).map((r) => `<p class="row0"><b>${raw(r.name)}</b>${[["requested", "Send a link (practice)", "ಲಿಂಕ್ ಕಳಿಸಿ (ಅಭ್ಯಾಸ)"], ["signed-sandbox", "Sign (practice)", "ಸಹಿ (ಅಭ್ಯಾಸ)"], ["declined", "Refuses", "ಒಪ್ಪುವುದಿಲ್ಲ"]].map((x) => `<button type="button" class="btn btn--sm" data-do="cs" data-k="${x[0]}" data-h="${esc(r.name)}">${S(x[1], x[2])}</button>`).join("")}</p>`).join("")}</details>`}` : ""}
    ${tr.plan ? `<div class="note note--warn"><b>${E(tr.plan.what)}</b><ol class="plan">${tr.plan.steps.map((x) => `<li>${E(x)}</li>`).join("")}</ol></div>` : ""}</div>${main}
    ${c.all || filed ? `<h2 class="sec">${S("What the office said", "ಕಚೇರಿ ಏನು ಹೇಳಿತು")}</h2><form data-form="track"><label class="f"><span class="fl">${S("What happened", "ಏನಾಯಿತು")}</span><select name="k">${STAGES.map((x) => `<option value="${x[0]}">${E(x[1])}</option>`).join("")}</select></label><label class="f"><span class="fl">${S("Acknowledgement number, or the reason exactly as written", "ಸ್ವೀಕೃತಿ ಸಂಖ್ಯೆ, ಅಥವಾ ಬರೆದಿರುವಂತೆಯೇ ಕಾರಣ")}</span><input type="text" name="v" autocomplete="off"></label><button class="btn">${S("Save", "ಉಳಿಸಿ")}</button></form>${tr.events.map((e) => `<p class="help">${when(e.at)}: ${E(STAGES.find((x) => x[0] === e.stage)?.[1] || e.stage)}${e.ack ? `, ${raw(e.ack)}` : ""}${e.reason ? `, “${raw(e.reason)}”` : ""}</p>`).join("")}` : ""}
    <p class="help">${E(fp.office)}. ${E(fp.timing)}</p>${valueBox(s)}`;
}
function valueBox(s) {
  const v = s.facts.valuation?.value || {}; const r = valuation(s, now()), L = lenderData(s, now());
  return `<details class="more" id="value"><summary>${S("If they want a loan on the land later", "ಮುಂದೆ ಜಮೀನಿನ ಮೇಲೆ ಸಾಲ ಬೇಕಾದರೆ")}</summary><p>${S("Type the guidance value from Kaveri and nearby sales from the encumbrance certificate. Vamsha shows a range, never a price.", "ಕಾವೇರಿಯ ಮಾರ್ಗಸೂಚಿ ಬೆಲೆ, ಋಣಭಾರ ಪ್ರಮಾಣಪತ್ರದ ಹತ್ತಿರದ ಮಾರಾಟ ಬರೆಯಿರಿ. ವಂಶ ವ್ಯಾಪ್ತಿ ತೋರಿಸುತ್ತದೆ, ಬೆಲೆ ಅಲ್ಲ.")}</p>
    <form data-form="value"><div class="row"><label class="f"><span class="fl">${S("Guidance value, rupees per acre", "ಮಾರ್ಗಸೂಚಿ ಬೆಲೆ, ಎಕರೆಗೆ ರೂ.")}</span><input type="number" name="g" min="0" value="${esc(v.guidancePerAcre ?? "")}"></label><label class="f"><span class="fl">${S("Where from, and the date", "ಎಲ್ಲಿಂದ, ದಿನಾಂಕ")}</span><input type="text" name="s" value="${esc(v.guidanceSource ?? "")}"></label></div><label class="f"><span class="fl">${S("One sale on each line: date, extent, rupees", "ಒಂದು ಸಾಲಿಗೆ ಒಂದು ಮಾರಾಟ: ದಿನಾಂಕ, ವಿಸ್ತೀರ್ಣ, ರೂ.")}</span><textarea name="v" rows="3" placeholder="14/03/2025, 2-00, 1800000">${esc((v.sales || []).map((x) => `${x.date}, ${x.extent}, ${x.consideration}`).join("\n"))}</textarea></label><button class="btn btn--sm">${S("Save", "ಉಳಿಸಿ")}</button></form>
    ${r ? r.ok ? `<p class="note note--ok"><b>${raw(inr(r.low))} ${S("to", "ರಿಂದ")} ${raw(inr(r.high))}</b> ${S(`From ${r.n} sales. Ends`, `${r.n} ಮಾರಾಟದಿಂದ. ಮುಗಿಯುವುದು`)} ${when(r.expires)}. ${E(r.label)}</p>` : `<p class="note note--warn">${E(r.reason || "")}${r.floor ? ` ${S("Guidance value", "ಮಾರ್ಗಸೂಚಿ ಬೆಲೆ")}: ${raw(inr(r.floor))}.` : ""}</p>` : ""}
    <p>${L.ready ? S("The bank file is ready.", "ಬ್ಯಾಂಕ್ ಕಡತ ಸಿದ್ಧ.") : `${S("Not ready for a bank", "ಬ್ಯಾಂಕಿಗೆ ಇನ್ನೂ ಸಿದ್ಧವಲ್ಲ")}: ${L.why.map(E).join("; ")}.`}</p>${btn(S("Bank file (PDF)", "ಬ್ಯಾಂಕ್ ಕಡತ (PDF, ಇಂಗ್ಲಿಷ್)"), "lender", "btn--sm")}</details>`;
}

// ---------- how Vamsha worked this out: the helpers, the live records, the checks, the log ----------
const SR = typeof window !== "undefined" && (window.SpeechRecognition || window.webkitSpeechRecognition);
const SRC = [["rtc", "RTC from Bhoomi", "ಭೂಮಿಯಿಂದ ಪಹಣಿ"], ["mutation", "Mutation extract", "ಖಾತೆ ಬದಲಾವಣೆ ಪ್ರತಿ"], ["rccms", "Court cases (e-Chawadi)", "ಪ್ರಕರಣಗಳು (ಇ-ಚಾವಡಿ)"], ["mutationStatus", "Mutation status (e-Chawadi)", "ಬದಲಾವಣೆ ಸ್ಥಿತಿ (ಇ-ಚಾವಡಿ)"], ["epouti", "e-Pauti (e-Chawadi)", "ಇ-ಪೌತಿ (ಇ-ಚಾವಡಿ)"]];
const JOB = { manager: ["Picks the next helper", "ಮುಂದಿನ ಸಹಾಯಕ ಯಾರು ಎಂದು ಆರಿಸುತ್ತದೆ"], intake: ["Lists the family from what they said", "ಹೇಳಿದ ಮಾತಿನಿಂದ ಕುಟುಂಬದ ಪಟ್ಟಿ"], records: ["Says which records to fetch", "ಯಾವ ದಾಖಲೆ ತರಬೇಕು ಎಂದು ಹೇಳುತ್ತದೆ"], law_router: ["Explains the answer", "ಉತ್ತರವನ್ನು ವಿವರಿಸುತ್ತದೆ"], planner: ["Plans the steps", "ಹೆಜ್ಜೆ ಯೋಜಿಸುತ್ತದೆ"], consent: ["Writes to each heir", "ಪ್ರತಿ ವಾರಸುದಾರರಿಗೆ ಬರೆಯುತ್ತದೆ"], tracker: ["Watches the filing", "ಅರ್ಜಿ ಗಮನಿಸುತ್ತದೆ"], lender_writer: ["Writes the bank summary", "ಬ್ಯಾಂಕಿಗೆ ಸಾರಾಂಶ"], explainer: ["Writes to the family", "ಕುಟುಂಬಕ್ಕೆ ಬರೆಯುತ್ತದೆ"], reader: ["Reads the paper again", "ದಾಖಲೆ ಮತ್ತೆ ಓದುತ್ತದೆ"], skeptic: ["Doubts the paper", "ದಾಖಲೆಯನ್ನು ಅನುಮಾನಿಸುತ್ತದೆ"], will_checker: ["Lists what to see in the will", "ಉಯಿಲಿನಲ್ಲಿ ನೋಡಬೇಕಾದದ್ದು"], readers: ["Compares two readings", "ಎರಡು ಓದು ಹೋಲಿಸುತ್ತದೆ"] };
const EV = { open: ["opened the case", "ಪ್ರಕರಣ ತೆರೆದರು"], paper: ["added a paper", "ದಾಖಲೆ ಸೇರಿಸಿದರು"], identity: ["recorded the identity check", "ಗುರುತು ದಾಖಲಿಸಿದರು"], identity_review: ["checked the identity", "ಗುರುತು ಪರಿಶೀಲಿಸಿದರು"], will_mark: ["checked the will", "ಉಯಿಲು ಪರಿಶೀಲಿಸಿದರು"], fact: ["recorded an answer", "ಉತ್ತರ ದಾಖಲಿಸಿದರು"], clear: ["cleared a point, with a reason", "ಕಾರಣ ಬರೆದು ಒಪ್ಪಿದರು"], consent: ["recorded an heir's consent", "ವಾರಸುದಾರರ ಒಪ್ಪಿಗೆ ದಾಖಲಿಸಿದರು"], track: ["recorded what the office said", "ಕಚೇರಿ ಹೇಳಿದ್ದನ್ನು ದಾಖಲಿಸಿದರು"], nk: ["Nadakacheri application", "ನಾಡಕಚೇರಿ ಅರ್ಜಿ"], record: ["fetched an official record", "ಸರ್ಕಾರಿ ದಾಖಲೆ ತಂದರು"], dpdp: ["recorded the family's consent", "ಕುಟುಂಬದ ಒಪ್ಪಿಗೆ ದಾಖಲಿಸಿದರು"], agent: ["a helper answered", "ಸಹಾಯಕ ಉತ್ತರಿಸಿತು"] };
export function evText(e, title) {
  if (e.type === "field") return `${S({ approve: "matched", correct: "typed", reject: "could not read" }[e.action], { approve: "ಹೊಂದಿದೆ ಎಂದರು", correct: "ಬರೆದರು", reject: "ಓದಲು ಆಗಲಿಲ್ಲ" }[e.action])}: ${esc(fieldName(e.key))}${title ? ` (${esc(title)})` : ""}`;
  if (e.type === "paper") return `${S(...EV.paper)}: ${NAME[e.kind] ? S(...NAME[e.kind]) : E(e.title)}`; if (e.type === "agent") return `${S(...(JOB[e.job] || EV.agent))}`;
  if (e.type === "fact") { const Q = QUESTIONS.find((q) => q.key === e.key); return Q ? `${E(Q.ask)} ${optLabel(Q, String(e.value))}` : S(...EV.fact); }
  return S(...(EV[e.type] || [e.type, "ದಾಖಲಿಸಿದರು"]));
}
function drawBehind(s, v) {
  const d = deskChecks(s, log), off = C.officials(s).at(-1); const g = (k) => (off && C.val(off, k)) || ""; const hop = (j) => lastRun?.hops.find((h) => h.job === j); const law = hop("law_router"), plan = hop("planner"), intake = hop("intake"), cons = hop("consent");
  const inp = (id, en, k, val = "") => `<label class="f"><span class="fl">${S(en, k)}</span><input type="text" id="${id}" value="${esc(val)}" autocomplete="off" data-raw></label>`;
  return `<div class="now"><h1>${S("How Vamsha worked this out", "ವಂಶ ಇದನ್ನು ಹೇಗೆ ಕಂಡುಕೊಂಡಿತು")}</h1><p class="help">${S("People confirm, rules decide, helpers only advise. Everything is written down.", "ಒಪ್ಪುವವರು ಮನುಷ್ಯರು, ತೀರ್ಮಾನ ನಿಯಮದ್ದು, ಸಹಾಯಕರದು ಸಲಹೆ ಮಾತ್ರ. ಎಲ್ಲವೂ ದಾಖಲಾಗುತ್ತದೆ.")}</p></div>
  <div class="fold">
  <details id="bh1" open><summary>${S("The helpers (Lyzr)", "ಸಹಾಯಕರು (Lyzr)")}</summary>
    <label class="f"><span class="fl">${S("What the family says, in their own words", "ಕುಟುಂಬ ಹೇಳುವುದು, ಅವರದೇ ಮಾತಿನಲ್ಲಿ")}</span><textarea id="ixText" rows="3">${esc(s.facts.intakeTranscript?.value || "")}</textarea></label>
    <p class="row0">${SR ? btn(S("Speak in Kannada", "ಕನ್ನಡದಲ್ಲಿ ಮಾತಾಡಿ"), "mic", "btn--sm") : ""}${btn(S("Save the words", "ಮಾತು ಉಳಿಸಿ"), "saveWords", "btn--sm")}${btn(S("Run the helpers", "ಸಹಾಯಕರನ್ನು ಓಡಿಸಿ"), "manager", "btn--go btn--sm")}</p>
    ${lastRun ? `<ol class="hops">${lastRun.hops.map((h) => `<li><b>${S(...(JOB[h.job] || [h.job, h.job]))}</b><small>${esc(agentName(h.component))}${(h.notes || []).length ? `. ${S("The code corrected its answer.", "ತಂತ್ರಾಂಶ ಅದರ ಉತ್ತರ ಸರಿಪಡಿಸಿದೆ.")}` : ""}</small></li>`).join("")}</ol>
      ${law ? `<div class="msg"><p>${esc(S(law.out.en, law.out.kn))}</p>${"speechSynthesis" in window && lang === "kn" ? btn("ಓದಿ ಹೇಳಿ", "sayKn", "btn--sm") : ""}</div>` : ""}
      ${plan ? `<h3>${S("The plan", "ಯೋಜನೆ")}</h3><ol class="plan">${plan.out.steps.map((x) => S(x, kn(x))).filter(Boolean).map((x) => `<li>${esc(x)}</li>`).join("")}</ol>` : ""}
      ${intake?.out.heirs.length ? `<h3>${S("The family, as heard", "ಕೇಳಿದಂತೆ ಕುಟುಂಬ")}</h3><p>${intake.out.heirs.map((h) => `${E(h.rel)}: ${raw(h.name)}`).join(", ")}</p>${intake.out.ask.map((a) => `<p class="help">${E(a)}</p>`).join("")}${btn(S("I checked it. Use this list", "ನಾನು ನೋಡಿದೆ. ಈ ಪಟ್ಟಿ ಬಳಸಿ"), "useIntake", "btn--sm")}` : ""}
      ${cons?.out.messages?.length ? `<h3>${S("Message to each heir", "ಪ್ರತಿ ವಾರಸುದಾರರಿಗೆ ಸಂದೇಶ")}</h3>${cons.out.messages.map((m) => `<p class="msg"><b>${raw(m.name)}</b> ${esc(S(m.en || m.kn, m.kn))}</p>`).join("")}` : ""}` : ""}</details>
  <details id="bh2"><summary>${S("Official records, live", "ಸರ್ಕಾರಿ ದಾಖಲೆ, ನೇರವಾಗಿ")}${s.records.length ? ` (${s.records.length})` : ""}</summary><p>${S("The server opens the government site as a person would. If it does not answer, the desk says so and never guesses.", "ಸರ್ವರ್ ಸರ್ಕಾರಿ ಜಾಲತಾಣವನ್ನು ಮನುಷ್ಯರಂತೆಯೇ ತೆರೆಯುತ್ತದೆ. ಉತ್ತರ ಬರದಿದ್ದರೆ ಹಾಗೆಯೇ ಹೇಳುತ್ತದೆ, ಊಹಿಸುವುದಿಲ್ಲ.")}</p>
    <div class="row">${inp("rqDistrict", "District", "ಜಿಲ್ಲೆ")}${inp("rqTaluk", "Taluk", "ತಾಲ್ಲೂಕು", g("taluk"))}${inp("rqHobli", "Hobli", "ಹೋಬಳಿ")}${inp("rqVillage", "Village", "ಊರು", g("village"))}${inp("rqSurvey", "Survey no.", "ಸರ್ವೆ ನಂ.", String(g("survey")).split(/[/*]/)[0])}${inp("rqSurnoc", "Surnoc", "ಸರ್ನಾಕ್")}${inp("rqHissa", "Hissa", "ಹಿಸ್ಸಾ")}</div>
    <p class="row0">${SRC.map((x) => `<button type="button" class="btn btn--sm" data-do="rec" data-k="${x[0]}">${S(x[1], x[2])}</button>`).join("")}</p>
    ${s.records.slice().reverse().map((r) => { const src = SRC.find((x) => x[0] === r.kind) || ["", r.source, r.source]; return `<div class="note ${r.status === "fetched" ? "note--ok" : "note--warn"}"><b>${S(src[1], src[2])}: ${r.status === "fetched" ? S("came", "ಬಂದಿದೆ") : S("not known", "ಗೊತ್ತಿಲ್ಲ")}</b><p>${r.status === "fetched" ? esc(S(r.summary, kn(r.summary) ?? "ದಾಖಲೆ ಬಂದಿದೆ. ನೀವೇ ಓದಿ.")) : esc(S(r.reason, kn(r.reason) ?? "ಜಾಲತಾಣ ಉತ್ತರಿಸಲಿಲ್ಲ."))}</p>${r.choices?.length ? `<p>${S("The site offers", "ಜಾಲತಾಣದಲ್ಲಿ ಇರುವುದು")}: ${raw(r.choices.join(", "))}</p>` : ""}${r.ocr && r.status === "fetched" ? s.papers[`live-${r.sha256.slice(0, 12)}`] ? `<p>${S("Added to the case.", "ಪ್ರಕರಣಕ್ಕೆ ಸೇರಿಸಿದೆ.")}</p>` : `<button type="button" class="btn btn--sm" data-do="userec" data-k="${esc(r.sha256)}">${S("Use as the official RTC", "ಸರ್ಕಾರಿ ಪಹಣಿಯಾಗಿ ಬಳಸಿ")}</button>` : ""}<small>${when(r.fetchedAt)}</small></div>`; }).join("")}</details>
  <details id="bh3"><summary>${S("Proof that nothing was changed", "ಏನೂ ಬದಲಾಗಿಲ್ಲ ಎಂಬುದಕ್ಕೆ ಆಧಾರ")}</summary><p>${S(...storeNote)}</p><p>${S(`Every action is sealed with a code. If one entry changes, the code changes.`, "ಪ್ರತಿ ಕೆಲಸಕ್ಕೂ ಒಂದು ಸಂಕೇತ ಇದೆ. ಒಂದು ನಮೂದು ಬದಲಾದರೂ ಸಂಕೇತ ಬದಲಾಗುತ್ತದೆ.")}</p><p class="hash">${raw(d.attest.caseHash)}</p><p>${S(`Official copies on file: ${d.ledger.entries.length}. Chain: ${d.ledger.check.ok ? "unbroken" : "BROKEN"}.`, `ಸರ್ಕಾರಿ ಪ್ರತಿಗಳು: ${d.ledger.entries.length}. ಸರಪಳಿ: ${d.ledger.check.ok ? "ಸರಿಯಾಗಿದೆ" : "ಮುರಿದಿದೆ"}.`)} ${d.chain.state === "unknown" ? S("The last 30 years of owners are not known until the encumbrance certificate is added.", "ಋಣಭಾರ ಪ್ರಮಾಣಪತ್ರ ಸೇರಿಸುವವರೆಗೆ ಹಿಂದಿನ 30 ವರ್ಷದ ಮಾಲೀಕರು ಗೊತ್ತಿಲ್ಲ.") : ""}</p>
    ${d.glossary.some((x) => x.hits.length) && lang === "en" ? `<p>${d.glossary.flatMap((x) => x.hits).map((x) => `<span lang="kn" data-raw>${esc(x.term)}</span>: ${esc(x.gloss_en)}`).join("; ")}</p>` : ""}</details>
  <details id="bh4"><summary>${S(`Who did what (${log.length})`, `ಯಾರು ಏನು ಮಾಡಿದರು (${log.length})`)}</summary><ol class="log">${log.slice().reverse().map((e) => `<li><time>${when(e.at)}</time><b>${/^agent/.test(e.by) ? S("Helper", "ಸಹಾಯಕ") : esc(nick(e.by))}</b><span>${evText(e, e.paperId && s.papers[e.paperId] ? paperTitle(s.papers[e.paperId]) : "")}</span></li>`).join("")}</ol></details>
  </div>${next(S("Back to the case", "ಪ್ರಕರಣಕ್ಕೆ ಹಿಂತಿರುಗಿ"), "tocase")}`;
}
async function managerRun() {
  wait(S("The helpers are working…", "ಸಹಾಯಕರು ಕೆಲಸ ಮಾಡುತ್ತಿದ್ದಾರೆ…"));
  const { localAgent } = await import("../core/agents.mjs");
  lastRun = await runManager(st(), { now: now(), call: (job, input) => agent(job, input), fallback: localAgent });
  for (const h of lastRun.hops) log.push({ type: "agent", job: h.job, component: h.component, out: h.out, notes: h.notes, by: `agent:${h.job}`, at: now().toISOString() });
  wait(""); save(); redraw();
}
// Voice is for telling the story and for reading an explanation aloud. Never for identity, never for an approval.
function listen() {
  const r = new SR(); r.lang = "kn-IN"; r.interimResults = false; r.maxAlternatives = 1;
  r.onresult = (e) => { const t = [...e.results].map((x) => x[0].transcript).join(" "); $("#ixText").value = ($("#ixText").value + " " + t).trim(); toast(S("Heard. Read it and correct it before you save.", "ಕೇಳಿದೆ. ಉಳಿಸುವ ಮೊದಲು ಓದಿ ಸರಿಪಡಿಸಿ.")); };
  r.onerror = () => toast(S("Could not hear. Type instead.", "ಕೇಳಿಸಲಿಲ್ಲ. ಬರೆಯಿರಿ.")); r.start(); toast(S("Listening…", "ಕೇಳುತ್ತಿದೆ…"));
}
function sayKn(text) { const u = new SpeechSynthesisUtterance(text); u.lang = "kn-IN"; const v = speechSynthesis.getVoices().find((x) => /kn/i.test(x.lang)); if (v) u.voice = v; else toast(S("No Kannada voice on this device. Read it aloud yourself.", "ಈ ಸಾಧನದಲ್ಲಿ ಕನ್ನಡ ಧ್ವನಿ ಇಲ್ಲ. ನೀವೇ ಓದಿ ಹೇಳಿ.")); speechSynthesis.speak(u); }
async function twoReaders(id) {
  const p = st().papers[id], img = images.get(id); if (!p || !img) return; const { agreement } = await import("../core/readers.mjs");
  let A = { lines: p.ocr.lines.map((l) => l.text), component: "Tesseract in this browser (reader A stand-in: no Sarvam key)" }, B = null, reason = "";
  if (await health()) { const c = document.createElement("canvas"); c.width = img.naturalWidth; c.height = img.naturalHeight; c.getContext("2d").drawImage(img, 0, 0);
    try { const r = await fetch("api/read", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ image: c.toDataURL("image/png").split(",")[1] }) }).then((x) => x.json()); if (r.a) A = r.a; if (r.b) B = r.b; reason = r.reason || ""; } catch { reason = "server not reachable"; }
  } else reason = "no server: reader B needs the Bhashini key on a server";
  const g = agreement(A.lines, B ? B.lines : null);
  log.push({ type: "agent", job: "readers", paperId: id, component: "two-reader agreement (code)", out: { a: A.component, b: B?.component || null, agreed: g.agreed, total: g.total, rate: g.rate, toPerson: g.toPerson.slice(0, 60), reason }, by: "agent:readers", at: now().toISOString() }); save();
}
async function fetchRec(kind) {
  const q = (id) => $(`#rq${id}`).value.trim(); const query = { district: q("District"), taluk: q("Taluk"), hobli: q("Hobli"), village: q("Village"), survey: q("Survey"), surnoc: q("Surnoc"), hissa: q("Hissa") }; const source = SRC.find((x) => x[0] === kind)[1]; let r;
  const fail = (reason) => ({ kind, source, status: "unknown", reason, fetchedAt: now().toISOString(), query });
  if (!(await health())) r = fail("no server: this page is the static build, which cannot reach the portals");
  else { wait(S("Asking the government site…", "ಸರ್ಕಾರಿ ಜಾಲತಾಣವನ್ನು ಕೇಳುತ್ತಿದೆ…")); try { r = await fetch(`api/records/${kind}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ caseId: key, query }) }).then((x) => x.json()); } catch { r = fail("the desk could not reach its own server"); } wait(""); }
  act({ type: "record", ...r });
}

// ---------- the family's consent to the café keeping their data (DPDP Act 2023) ----------
function drawNotice(d) {
  const ln = `<div class="langs">${[["kn", "ಕನ್ನಡ"], ["en", "English"]].map((x) => `<button type="button" data-do="setlang" data-k="${x[0]}" class="${lang === x[0] ? "on" : ""}">${x[1]}</button>`).join("")}</div>`;
  $("#view").innerHTML = `<div class="solo"><button type="button" class="back link" data-do="home">${ic("back", 18)} <span>${S("All cases", "ಎಲ್ಲ ಪ್ರಕರಣ")}</span></button><section class="sheet">${d.erased ? `<h1>${S("This case was erased.", "ಈ ಪ್ರಕರಣ ಅಳಿಸಲಾಗಿದೆ.")}</h1>` : d.withdrawn ? `<h1>${S("They withdrew their consent.", "ಅವರು ಒಪ್ಪಿಗೆ ಹಿಂಪಡೆದಿದ್ದಾರೆ.")}</h1><p class="help">${S("Nothing more is taken. Erase what is here.", "ಇನ್ನು ಏನನ್ನೂ ಪಡೆಯುವುದಿಲ್ಲ. ಇಲ್ಲಿರುವುದನ್ನು ಅಳಿಸಿ.")}</p><div class="nav">${btn(S("Erase this case", "ಈ ಪ್ರಕರಣ ಅಳಿಸಿ"), "erase", "btn--go")}</div>`
    : `<h1>${S("Before we take anything", "ಏನನ್ನೂ ಪಡೆಯುವ ಮೊದಲು")}</h1><p class="help">${S("Read this to the family.", "ಇದನ್ನು ಕುಟುಂಬಕ್ಕೆ ಓದಿ ಹೇಳಿ.")}</p><div class="read">${NOTICE[lang].map((l) => `<p>${esc(l)}</p>`).join("")}</div>
      <form data-form="consent"><label class="f"><span class="fl">${S("Who agrees, and how they are related", "ಯಾರು ಒಪ್ಪುತ್ತಾರೆ, ಸಂಬಂಧ ಏನು")}</span><input type="text" name="p" required autocomplete="off"></label><details class="more"><summary>${S("One of the heirs is under 18", "ಒಬ್ಬ ವಾರಸುದಾರರು 18 ವರ್ಷದೊಳಗಿನವರು")}</summary><div class="row"><label class="f"><span class="fl">${S("Child's name and age", "ಮಗುವಿನ ಹೆಸರು, ವಯಸ್ಸು")}</span><input type="text" name="m"></label><label class="f"><span class="fl">${S("Parent or guardian who agrees", "ಒಪ್ಪುವ ಪೋಷಕರು")}</span><input type="text" name="g"></label></div></details>
      <div class="pick pick--sm pick--r"><label><input type="radio" name="h" value="read_aloud" checked> ${S("I read it to them", "ನಾನು ಓದಿ ಹೇಳಿದೆ")}</label><label><input type="radio" name="h" value="read_by_them"> ${S("They read it", "ಅವರೇ ಓದಿದರು")}</label></div>
      <div class="nav"><button class="btn btn--go">${S("They agree", "ಅವರು ಒಪ್ಪಿದ್ದಾರೆ")}</button>${btn(S("They do not agree", "ಅವರು ಒಪ್ಪುವುದಿಲ್ಲ"), "refuse")}</div></form>`}</section></div>`;
}

// ---------- identity: a short video, random turns and random words; a person compares it with the photo ID ----------
const WORDS = ["ಹಸಿರು", "ಹೊಲ", "ನದಿ", "ಮಳೆ", "ಬೆಟ್ಟ", "ಏಳು", "ಮೂರು", "ಕೆಂಪು", "ಆನೆ", "ಮನೆ", "ಹೂವು", "ಒಂಬತ್ತು"];
const DIR = { up: ["up", "ಮೇಲೆ"], down: ["down", "ಕೆಳಗೆ"], left: ["left", "ಎಡಕ್ಕೆ"], right: ["right", "ಬಲಕ್ಕೆ"] }, ARROW = { up: "↑", down: "↓", left: "←", right: "→" };
const shuffle = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1); [b[i], b[j]] = [b[j], b[i]]; } return b; };
async function recordIdentity() {
  const name = $("#idName").value.trim(); if (!name) return toast(S("Write the name on their photo ID.", "ಗುರುತಿನ ಚೀಟಿಯ ಹೆಸರು ಬರೆಯಿರಿ."));
  let stream; try { stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true }); } catch { return toast(S("No camera here, or it is not allowed. Identity stays open.", "ಕ್ಯಾಮರಾ ಇಲ್ಲ, ಅಥವಾ ಅನುಮತಿ ಇಲ್ಲ. ಗುರುತು ಬಾಕಿ ಉಳಿಯುತ್ತದೆ.")); }
  const order = shuffle(["up", "down", "left", "right"]), phrase = shuffle(WORDS).slice(0, 4).join(" ");
  $("#cam").innerHTML = `<div class="cam"><video autoplay muted playsinline></video><p class="cam__cue" id="cue" aria-live="assertive">${S("Look at the camera", "ಕ್ಯಾಮರಾ ನೋಡಿ")}</p></div>`; $("#cam").scrollIntoView({ block: "center" });
  $("#cam video").srcObject = stream; const rec = new MediaRecorder(stream), chunks = []; rec.ondataavailable = (e) => chunks.push(e.data); rec.start();
  const pause = (ms) => new Promise((r) => setTimeout(r, ms));
  await pause(2000); for (const d of order) { $("#cue").textContent = `${ARROW[d]} ${S(`Turn ${DIR[d][0]}`, `${DIR[d][1]} ತಿರುಗಿ`)}`; await pause(2500); }
  $("#cue").textContent = `${S("Read aloud", "ಜೋರಾಗಿ ಓದಿ")}: ${phrase}`; await pause(5000);
  rec.stop(); await new Promise((r) => (rec.onstop = r)); stream.getTracks().forEach((t) => t.stop());
  const personId = "p" + Date.now().toString(36); clips.set(personId, URL.createObjectURL(new Blob(chunks, { type: "video/webm" })));
  act({ type: "identity", personId, name: `Applicant (${name})`, order, phrase }, maker());
}

// ---------- small helpers ----------
let toastT; function toast(m) { const t = $("#toast"); clearTimeout(toastT); t.innerHTML = esc(m); t.hidden = false; toastT = setTimeout(() => { t.hidden = true; }, 5000); }
function wait(m) { const t = $("#toast"); clearTimeout(toastT); busy = m; t.innerHTML = m ? `<span class="spin"></span>${esc(m)}` : ""; t.hidden = !m; }
const pdf = (bytes) => { if (!open(URL.createObjectURL(new Blob([bytes], { type: "application/pdf" })), "_blank")) toast(S("Allow pop-ups to open the PDF.", "PDF ತೆರೆಯಲು ಪಾಪ್-ಅಪ್ ಅನುಮತಿಸಿ.")); };
const answer = (k, v, src) => act({ type: "fact", key: k, value: v, source: src || QUESTIONS.find((q) => q.key === k)?.source || "operator" }, maker(), true);
const curQ = () => { const s = st(), w = work(s); return ui.q || w.asks.find((q) => !ui.skipped?.[q.key])?.key; };

// ---------- what each button does ----------
const DO = {
  home: () => home(), open: (d) => openCase(d.k), step: (d) => { ui.q = null; go(d.k); }, tocase: () => go(firstOpen()),
  "to-papers": () => go("papers"), "to-questions": () => go("questions"), "to-family": () => go("family"), "to-second": () => go("second"), "to-result": () => go("result"), "to-file": () => go("file"),
  newcase: async () => { key = "new-" + Date.now().toString(36); ui = {}; images.clear(); log = [{ type: "open", caseId: key, real: true, at: now().toISOString(), by: maker() }]; await save(); go("papers"); },
  restart: async () => { const k = key; await drop(k); openCase(k, "papers"); },
  notice: () => { const d = dpdpState(st()); if (confirm(S(`${d.last?.principal || ""} agreed on ${C.fmtIst(d.last?.at)}. Do they want to withdraw?`, `${d.last?.principal || ""} ${C.fmtIst(d.last?.at).replace(" IST", "")} ರಂದು ಒಪ್ಪಿದ್ದಾರೆ. ಹಿಂಪಡೆಯಬೇಕೇ?`))) act({ type: "dpdp", action: "withdrawn", principal: d.last.principal }, maker()); },
  refuse: () => { toast(S("Nothing was taken. They can file at the Nadakacheri themselves: death certificate, family tree certificate, RTC.", "ಏನನ್ನೂ ಪಡೆದಿಲ್ಲ. ಅವರೇ ನಾಡಕಚೇರಿಯಲ್ಲಿ ಅರ್ಜಿ ಹಾಕಬಹುದು: ಮರಣ ಪ್ರಮಾಣಪತ್ರ, ವಂಶವೃಕ್ಷ, ಪಹಣಿ.")); drop(key); home(); },
  erase: async () => { if (!confirm(S("Erase this case for good? It cannot be brought back.", "ಈ ಪ್ರಕರಣವನ್ನು ಶಾಶ್ವತವಾಗಿ ಅಳಿಸಬೇಕೇ? ಮತ್ತೆ ತರಲು ಆಗದು."))) return; const d = dpdpState(st()); if (!act({ type: "dpdp", action: "erased", principal: d.last.principal }, maker(), true)) return; await sync(); let r = null;
    try { r = await fetch(`api/cases/${encodeURIComponent(key)}/erase`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ by: maker() }) }).then((x) => x.json()); } catch {}
    await drop(key); await home(); toast(r?.ok ? S("Erased here and on the server.", "ಇಲ್ಲಿಯೂ ಸರ್ವರ್‌ನಲ್ಲೂ ಅಳಿಸಿದೆ.") : S("Erased in this browser. The server did not confirm; erase it there too.", "ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಅಳಿಸಿದೆ. ಸರ್ವರ್ ಖಚಿತಪಡಿಸಿಲ್ಲ; ಅಲ್ಲಿಯೂ ಅಳಿಸಿ.")); },
  setlang: (d) => vamshaLang.set(d.k),
  paper: (d) => { ui.paper = d.k; ui.view = ui.hot = ui.edit = null; ui.adding = false; if (step !== "papers") go("papers"); else redraw(true); },
  nextpaper: () => { ui.paper = null; ui.view = ui.hot = null; redraw(true); }, passed: () => { const s = st(), id = curPaper(s, work(s)); (ui.passed ||= {})[id] = true; ui.view = null; const w = work(s); if (s.order.some((x) => w.papers[x].sug.length + w.papers[x].hand.length)) ui.paper = null; redraw(true); },
  whole: () => { ui.whole = !ui.whole; redraw(); if (ui.whole) $(".pg")?.scrollIntoView({ block: "start", behavior: "smooth" }); }, view: (d) => { ui.view = ui.view === d.k ? null : d.k; redraw(); },
  approveAll: () => { const s = st(), id = curPaper(s, work(s)); for (const f of work(s).papers[id].sug) act({ type: "field", paperId: id, key: f.key, action: "approve" }, maker(), true); afterField(id); },
  edit: (d) => { const s = st(); ui.paper = curPaper(s, work(s)); ui.edit = ui.hot = d.k; redraw(true); setTimeout(() => $("#ty")?.focus(), 60); }, cancel: () => { ui.edit = ui.hot = null; redraw(true); },
  reject: () => { const s = st(), id = curPaper(s, work(s)); const k = $("form[data-form=type]").dataset.k; if (act({ type: "field", paperId: id, key: k, action: "reject", reason: "not legible or not on the paper" }, maker(), true)) { ui.edit = null; afterField(id); } },
  adding: () => { ui.adding = true; ui.kind = null; redraw(true); }, adding0: () => { ui.adding = false; redraw(true); }, kind: (d) => { ui.adding = true; ui.kind = d.k; redraw(true); }, kind0: () => { ui.kind = null; redraw(true); },
  records: async () => { await go("behind"); const b = $("#bh2"); $("#bh1").open = false; b.open = true; b.scrollIntoView(); }, freshRtc: () => { ui.adding = true; ui.kind = "official_rtc"; go("papers"); },
  live: async () => { const s = st(), id = curPaper(s, work(s)), p = s.papers[id]; wait(S("Reading the paper in this browser…", "ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ದಾಖಲೆ ಓದುತ್ತಿದೆ…")); const t = performance.now(); let r;
    try { const o = await ocr(images.get(id)); const a = o.lines.map((l) => l.text), b = p.ocr.lines.map((l) => l.text); const diff = Math.max(a.length, b.length) - a.filter((x, i) => x === b[i]).length; r = { lines: a.length, s: ((performance.now() - t) / 1000).toFixed(1), diff, same: !diff }; } catch { r = { err: true }; }
    wait(""); (ui.live ||= {})[id] = r; ui.paper = id; redraw(); },
  two: async () => { const s = st(), id = curPaper(s, work(s)); wait(S("Two readers are reading…", "ಎರಡು ಯಂತ್ರ ಓದುತ್ತಿವೆ…")); await twoReaders(id); wait(""); ui.paper = id; redraw(); },
  askagents: async () => { const s = st(), id = curPaper(s, work(s)); wait(S("The helpers are looking at the paper…", "ಸಹಾಯಕರು ದಾಖಲೆ ನೋಡುತ್ತಿದ್ದಾರೆ…")); await askAgents(id); wait(""); save(); ui.paper = id; redraw(); },
  q: (d) => { ui.q = d.k; redraw(true); }, skip: () => { (ui.skipped ||= {})[curQ()] = true; ui.q = null; redraw(true); },
  answer: (d) => { const k = curQ(); if (answer(k, d.v)) { ui.q = null; redraw(true); } },
  practiceAnswers: () => { const s = st(); for (const [k, v, src] of answersFor(s.order.some((id) => s.papers[id].kind === "will"))) if (!st().facts[k]) answer(k, v, src); ui.q = null; redraw(true); },
  record: () => recordIdentity(), practiceId: () => act({ type: "identity", personId: "practice", name: "Applicant (Ravi bin Ramaiah)", order: ["left", "up", "right", "down"], phrase: "ಹಸಿರು ಹೊಲ ಏಳು ನದಿ", practice: true }, maker()),
  nk: (d) => act({ type: "nk", action: d.k, ack: $("#nkAck").value.trim() }), affidavit: () => { const a = nkAffidavit(st(), { applicant: Object.values(st().identities).at(-1)?.name || null }); printPage("Affidavit draft", `<div class="draft">DRAFT for notarisation</div><pre style="white-space:pre-wrap;font:inherit">${esc(a.lines.join("\n"))}</pre>`, "en"); },
  checking: () => { const i = $("#secondName"); if (i) { const n = i.value.trim(); if (!n) return toast(S("Write the second person's name.", "ಎರಡನೇ ವ್ಯಕ್ತಿಯ ಹೆಸರು ಬರೆಯಿರಿ.")); if (n.toLowerCase() === maker().toLowerCase()) return toast(S("It must be a different person.", "ಬೇರೆ ವ್ಯಕ್ತಿಯೇ ಆಗಬೇಕು.")); store.set("vamsha.desk.second", n); } $("#toast").hidden = true; ui.checking = true; redraw(true); },
  tryMaker: () => { const c = work().cards[0]; act(c.t === "id" ? { type: "identity_review", personId: c.i.personId, mark: "match", note: "checked it myself" } : c.t === "will" ? { type: "will_mark", item: c.k, mark: "ok", note: "checked it myself" } : { type: "clear", flagId: c.f.id, evidence: c.f.evidence, reason: "checked it myself" }, maker(), true) && redraw(); },
  idmark: (d) => { const c = work().cards[0]; if (act({ type: "identity_review", personId: c.i.personId, mark: d.k, note: d.k === "match" ? "face matches the photo ID; phrase read correctly" : d.k === "no_match" ? "face does not match the photo ID" : "see clip" }, checker(), true)) redraw(true); },
  will: (d) => { if (act({ type: "will_mark", item: d.k, mark: d.m, note: d.v }, checker(), true)) redraw(true); },
  clear: (d) => { const f = C.flags(st(), now()).find((x) => x.id === d.k); if (act({ type: "clear", flagId: d.k, evidence: f?.evidence, reason: d.v }, checker(), true)) redraw(true); }, own: (d) => { ui.own = d.k; redraw(); setTimeout(() => $("form[data-form=own] textarea")?.focus(), 60); },
  later: () => { hoursLater = hoursLater ? 0 : C.TTL_HOURS + 1; go("result"); }, recheck: async () => { const c = INDEX.find((x) => x.key === key); demoPaper(c.later, true); images.set(c.later.id, await loadImg(c.later.file)); await save(); ui.paper = c.later.id; go("papers"); toast(S("The RTC was fetched again. Read it.", "ಪಹಣಿ ಮತ್ತೆ ತಂದಿದೆ. ಓದಿ.")); },
  printResult, pdf: () => pdf(reportPdf(st(), now())), filing: () => pdf(filingPdf(st(), now())), lender: () => pdf(lenderPdf(st(), now(), lastRun?.hops.find((h) => h.job === "lender_writer")?.out.summary || null)),
  explain: async () => { wait(S("Writing the note…", "ಚೀಟಿ ಬರೆಯುತ್ತಿದೆ…")); const open = C.flags(st(), now()).filter((f) => !f.cleared); const r = await agent("explainer", { flags: open.map((f) => ({ title: f.title, fix: f.fix })) }); wait(""); log.push({ type: "agent", job: "explainer", component: r.component, out: r.out, by: "agent:explainer", at: now().toISOString() }); save(); ui.note = { ...r.out, by: r.component }; redraw(); },
  cs: (d) => { const docHash = sha256(new Uint8Array(filingPdf(st(), now()))), heir = d.h; const a = d.k;
    if (a === "requested") { const r = consentRequest(heir, docHash, esignConfig({}), now()); act({ type: "consent", heir, action: "requested", mode: r.mode, txn: r.txn, docHash, label: r.label }); }
    else if (a === "signed-sandbox") act({ type: "consent", heir, action: "signed", mode: "sandbox", txn: consentRequest(heir, docHash, { mode: "sandbox" }, now()).txn, docHash, label: SANDBOX_LABEL });
    else if (a === "signed-in_person") act({ type: "consent", heir, action: "signed", mode: "in_person", docHash, note: "statement recorded at the desk" });
    else if (a === "reviewed") act({ type: "consent", heir, action: "reviewed", note: "heard the statement and saw the photo ID" }, checker());
    else act({ type: "consent", heir, action: "declined", docHash }); },
  mic: () => listen(), sayKn: () => { const h = lastRun?.hops.find((x) => x.job === "law_router"); if (h) sayKn(h.out.kn); }, manager: () => managerRun(),
  saveWords: () => { const v = $("#ixText").value.trim(); if (!v) return toast(S("Nothing is written yet.", "ಇನ್ನೂ ಏನೂ ಬರೆದಿಲ್ಲ.")); if (act({ type: "fact", key: "intakeTranscript", value: v, source: "the family, spoken or typed at the desk" }, maker())) toast(S("Saved.", "ಉಳಿಸಿದೆ.")); },
  useIntake: () => { const h = lastRun?.hops.find((x) => x.job === "intake"); if (h && act({ type: "fact", key: "heirsDeclared", value: h.out.heirs, source: "intake draft, checked by the operator" }, maker())) toast(S("Saved as the family's list.", "ಕುಟುಂಬದ ಪಟ್ಟಿಯಾಗಿ ಉಳಿಸಿದೆ.")); },
  rec: (d) => fetchRec(d.k),
  // A live RTC becomes the case's official copy; every field on it still waits for a person (R2).
  userec: (d) => { const r = st().records.find((x) => x.sha256 === d.k); if (!r?.ocr) return; const id = `live-${r.sha256.slice(0, 12)}`; log.push(C.addPaperEvent({ paperId: id, kind: "official_rtc", title: `${KINDS.official_rtc}: fetched live from Bhoomi (${C.fmtIst(r.fetchedAt)})`, role: "official", file: null, ocr: r.ocr, by: maker(), at: now().toISOString(), ref: `Bhoomi Service2, live · SHA-256 ${r.sha256}` })); save(); ui.paper = id; go("papers"); },
};
function afterField(id) { ui.hot = null; const s = st(), w = work(s); ui.paper = w.papers[id].sug.length + w.papers[id].hand.length || !s.order.some((x) => w.papers[x].sug.length + w.papers[x].hand.length) ? id : null; redraw(true); if ($("#ty")) setTimeout(() => $("#ty")?.focus({ preventScroll: true }), 80); }
const FORM = {
  type: (f) => { const s = st(), id = curPaper(s, work(s)); if (act({ type: "field", paperId: id, key: f.dataset.k, action: "correct", value: $("#ty").value, reason: "read from the paper by a person" }, maker(), true)) { ui.edit = null; afterField(id); } },
  missed: (f) => { const s = st(), id = curPaper(s, work(s)); const k = f.elements.k.value; if (act({ type: "field", paperId: id, key: k, action: "correct", value: f.elements.v.value, reason: "typed by a person; not read by the machine", label: FIELD[k] || k }, maker())) toast(S("Added.", "ಸೇರಿಸಿದೆ.")); },
  num: (f) => { const v = f.elements.v.value; if (v && answer(curQ(), v)) { ui.q = null; redraw(true); } },
  own: (f) => { DO.clear({ k: ui.own, v: f.elements.v.value.trim() }); },
  heirs: (f) => { const back = { ಹೆಂಡತಿ: "Wife", ಗಂಡ: "Husband", ಮಗ: "Son", ಮಗಳು: "Daughter", ತಾಯಿ: "Mother", ತಂದೆ: "Father" }; const h = parseHeirs(f.elements.v.value.replace(/^\s*([\u0C80-\u0CFF]+)\s*:/gm, (m, r) => (back[r] ? `${back[r]}:` : m))); if (!h.length) return toast(S("Write at least one person, like “Wife: Gowramma”.", "ಒಬ್ಬರನ್ನಾದರೂ ಬರೆಯಿರಿ, “ಹೆಂಡತಿ: ಗೌರಮ್ಮ” ಎಂಬಂತೆ.")); if (act({ type: "fact", key: "heirsDeclared", value: h, source: "family, at the desk" }, maker())) toast(S("Saved.", "ಉಳಿಸಿದೆ.")); },
  track: (f) => { const stage = f.elements.k.value, note = f.elements.v.value.trim(); act({ type: "track", stage, ...(stage === "filed" ? { ack: note } : stage === "rejected" ? { reason: note } : { note }) }); },
  value: (f) => { const sales = f.elements.v.value.split("\n").map((l) => l.split(",").map((x) => x.trim())).filter((a) => a.length >= 3 && a[0]).map(([date, extent, ...c]) => ({ date, extent, consideration: c.join("") })); act({ type: "fact", key: "valuation", value: { guidancePerAcre: +f.elements.g.value || null, guidanceSource: f.elements.s.value.trim() || null, sales }, source: "Kaveri guidance value and EC, typed by the operator" }, maker()); },
  consent: (f) => { const e = f.elements; if (act({ type: "dpdp", action: "given", principal: e.p.value.trim(), lang, method: e.h.value, noticeVersion: NOTICE.version, noticeHash: noticeHash(), minorsFor: e.m.value.trim() || null, guardian: e.g.value.trim() || null }, maker(), true)) go("papers"); },
};
document.addEventListener("click", (ev) => { const b = ev.target.closest("[data-do]"); if (b && !busy) return DO[b.dataset.do]?.(b.dataset); const h = ev.target.closest("[data-hot]"); if (h) { ui.hot = h.dataset.hot; paint(st()); } });
document.addEventListener("submit", (ev) => { const f = ev.target.closest("form[data-form]"); if (f) { ev.preventDefault(); FORM[f.dataset.form](f); } });
document.addEventListener("change", async (ev) => {
  if (ev.target.id !== "addFile") return; const f = ev.target.files[0]; if (!f) return; const kind = ui.kind, official = kind === "official_rtc", ref = $("#addRef")?.value.trim() || null;
  const no = dpdpRefuse(st(), { type: "paper" }); if (no) return toast(K(no)); if (official && !ref) { ev.target.value = ""; return toast(S("First write the reference number on the copy.", "ಮೊದಲು ಪ್ರತಿಯ ಮೇಲಿನ ಸಂಖ್ಯೆ ಬರೆಯಿರಿ.")); }
  wait(S("Reading the paper… This can take half a minute.", "ದಾಖಲೆ ಓದುತ್ತಿದೆ… ಅರ್ಧ ನಿಮಿಷ ಬೇಕಾಗಬಹುದು."));
  try { const bytes = new Uint8Array(await f.arrayBuffer()); const file = await new Promise((r) => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(f); }); const id = "u" + Date.now().toString(36);
    // A photo of a family paper is straightened before it is read; an official copy is read as the portal gave it.
    let flat = null; if (!official && /^data:image\/(jpe?g|png|webp)/.test(file)) try { flat = await straighten(file); } catch (err) { flat = { file: null, note: `not straightened (${err.message})` }; }
    await addPaper({ paperId: id, kind, title: KINDS[kind], role: official ? "official" : "family", file: flat?.file || file, ref, bytes, original: flat?.file ? file : null, clean: flat?.note || null });
    wait(""); ui.adding = false; ui.kind = null; ui.paper = id; redraw(true);
  } catch { wait(""); toast(S("This picture could not be read. Take it again.", "ಈ ಚಿತ್ರ ಓದಲು ಆಗಲಿಲ್ಲ. ಮತ್ತೆ ತೆಗೆಯಿರಿ.")); }
});
addEventListener("vamsha:lang", (e) => { lang = e.detail; if (!key) home(false); else redraw(); });
wide.addEventListener("change", () => key && draw());
addEventListener("popstate", () => route());
async function route() {
  const [k, s] = location.hash.slice(1).split("/").map(decodeURIComponent); const q = new URLSearchParams(location.search).get("case");
  if (!k && !q) return home(false); if (k && k === key && s) return go(s, false); return openCase(k || q, s);
}
(async () => {
  [INDEX, OCR] = await Promise.all([fetch("papers/index.json").then((r) => r.json()), fetch("data/ocr.json").then((r) => r.json())]);
  INDEX = INDEX.cases || INDEX; await route(); health();
})();
// The official copy needs its reference number: say so on the field, before they go looking for the picture.
document.addEventListener("click", (e) => { const ref = $("#addRef"); if (e.target.id !== "addFile" || !ref) return; const miss = !ref.value.trim(); $("#refMiss").hidden = !miss; ref.toggleAttribute("aria-invalid", miss); if (miss) { e.preventDefault(); ref.focus(); } });
