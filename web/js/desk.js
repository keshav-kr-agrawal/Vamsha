// The operator's desk. Everything the rules decide comes from /core (the same code the tests and the self-test
// run); this file only shows the case and records what people do. OCR runs here, in the browser (Tesseract,
// vendored, offline). Papers and the case log stay in this browser (IndexedDB); agents get OCR text only.
import * as C from "../core/case.mjs";
import { normalise } from "../core/ocr.mjs";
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
import { toGrey, findPage, warp, estimateSkew } from "../core/dewarp.mjs";
import { valuation, lenderData, lenderPdf } from "../core/lender.mjs";
import { inr } from "../core/value.mjs";

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const KINDS = { rtc: "RTC (Pahani)", official_rtc: "RTC (Pahani), official copy", death: "Death certificate", family_tree: "Family tree certificate", will: "Will", ref_signature: "Earlier registered document (signature page)", old_record: "Old record / other" };

let INDEX = [], key = null, log = [], sel = null, selField = null, view = "orig", hoursLater = 0, api = null, busy = false;
const images = new Map(); // paperId -> HTMLImageElement
const clips = new Map();  // personId -> blob URL (kept in memory only, never in the log or the report)
const now = () => new Date(Date.now() + hoursLater * 3600e3);
const who = () => $("#who").value;
const st = () => C.reduce(log);

// ---------- storage (IndexedDB, this browser only) ----------
const idb = () => new Promise((res, rej) => { const r = indexedDB.open("vamsha-desk", 1); r.onupgradeneeded = () => r.result.createObjectStore("cases"); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
async function save() { const db = await idb(); db.transaction("cases", "readwrite").objectStore("cases").put(log, key); sync(); }
// The durable store on the server (SQLite, hash-chained). The browser copy stays the working copy; the server
// re-checks every event against the same rules. If the server or its store is off, the desk says so and carries on.
const synced = new Map(); let storeNote = "", syncing = Promise.resolve();
function sync() { syncing = syncing.then(syncNow, syncNow); return syncing; }
async function syncNow() {
  const a = await health(); if (!a || !a.store) { storeNote = "Case store: off (browser copy only)."; return; }
  try {
    if (!synced.has(key)) { const r = await fetch(`api/cases/${encodeURIComponent(key)}`, { cache: "no-store" }).then((x) => x.json()); synced.set(key, r.events.length); }
    const from = synced.get(key); if (from >= log.length) return;
    const r = await fetch(`api/cases/${encodeURIComponent(key)}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ from, events: log.slice(from) }) });
    const j = await r.json(); if (j.ok) { synced.set(key, j.seq); storeNote = `Case store: ${j.seq} events saved on the server, head ${j.head.slice(0, 12)}…`; } else storeNote = `Case store: not saved (${j.error || j.reason}).`;
  } catch (e) { storeNote = "Case store: server not reachable; browser copy only."; }
  const el = $("#storeNote"); if (el) el.textContent = storeNote;
}
async function load(k) { const db = await idb(); return new Promise((res) => { const r = db.transaction("cases").objectStore("cases").get(k); r.onsuccess = () => res(r.result || null); r.onerror = () => res(null); }); }
async function drop(k) { const db = await idb(); db.transaction("cases", "readwrite").objectStore("cases").delete(k); }

// ---------- OCR ----------
let worker = null;
async function ocr(src, size) {
  if (!worker) {
    const abs = (p) => new URL(p, location.href).href;
    worker = await Tesseract.createWorker(["kan", "eng"], 1, { workerPath: abs("vendor/tesseract/worker.min.js"), corePath: abs("vendor/tesseract/core"), langPath: abs("vendor/tesseract/lang"), gzip: true });
  }
  const r = await worker.recognize(src, {}, { blocks: true });
  return normalise(r.data, size);
}
const loadImg = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });

// ---------- agents (Lyzr via the server when it has a key; otherwise the labelled local fallback) ----------
async function health() {
  if (api !== null) return api;
  try { const r = await fetch("api/health", { cache: "no-store" }); api = r.ok ? await r.json() : false; } catch { api = false; }
  $("#runtime").textContent = api ? `Agents: ${api.runtime}.` : "Agents: in this browser, local fallback (no server, no Lyzr key).";
  return api;
}
async function agent(job, input) {
  if (await health()) { try { const r = await fetch(`api/agent/${job}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ input, caseId: key }) }); if (r.ok) return r.json(); } catch {} }
  const a = await import("../core/agents.mjs"); return a.runAgent(job, input, { lyzr: null });
}
async function agentEvent(job, paperId, input) {
  const r = await agent(job, input);
  log.push({ type: "agent", job, paperId, component: r.component, out: r.out, by: `agent:${job}`, at: now().toISOString() });
}

// ---------- adding a paper ----------
// Straighten a photographed page before reading it (core/dewarp.mjs): corners → perspective, then text tilt.
// Returns null when nothing needed doing; the original photo is always kept on the paper.
async function straighten(dataUrl) {
  const img = await loadImg(dataUrl); const k = Math.min(1, 3000 / Math.max(img.naturalWidth, img.naturalHeight));
  let c = document.createElement("canvas"); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
  let x = c.getContext("2d"); x.drawImage(img, 0, 0, c.width, c.height);
  let px = x.getImageData(0, 0, c.width, c.height); const did = [];
  const page = findPage(toGrey(px.data, c.width, c.height), c.width, c.height);
  if (page?.ok) { const out = warp(px.data, c.width, c.height, page.quad); if (out) { c = document.createElement("canvas"); c.width = out.w; c.height = out.h; x = c.getContext("2d"); px = new ImageData(out.rgba, out.w, out.h); x.putImageData(px, 0, 0); did.push("page corners found, perspective undone"); } }
  const sk = estimateSkew(toGrey(px.data, c.width, c.height), c.width, c.height);
  if (sk.confident && Math.abs(sk.angle) >= 0.5) {
    const r = (-sk.angle * Math.PI) / 180, W = c.width, H = c.height; const R = document.createElement("canvas");
    R.width = Math.round(Math.abs(W * Math.cos(r)) + Math.abs(H * Math.sin(r))); R.height = Math.round(Math.abs(W * Math.sin(r)) + Math.abs(H * Math.cos(r)));
    const y = R.getContext("2d"); y.fillStyle = "#fff"; y.fillRect(0, 0, R.width, R.height); y.translate(R.width / 2, R.height / 2); y.rotate(r); y.drawImage(c, -W / 2, -H / 2); c = R;
    did.push(`text turned ${-sk.angle}° level`);
  }
  if (!did.length) return { file: null, note: page?.why ? `not straightened: ${page.why}` : "already straight" };
  return { file: c.toDataURL("image/jpeg", 0.92), note: did.join("; ") };
}

async function addPaper({ paperId, kind, title, role, file, ref, bytes, signals = true, original = null, clean = null }) {
  progress(`Reading “${title}” with Tesseract (Kannada + English), in this browser…`);
  const img = await loadImg(file); images.set(paperId, img);
  const o = await ocr(img, { w: img.naturalWidth, h: img.naturalHeight });
  const sig = signals && bytes && role === "family" ? imageSignals(bytes) : [];
  log.push(C.addPaperEvent({ paperId, kind, title, role, file, ocr: o, signals: sig, by: who(), at: now().toISOString(), ref, original, clean }));
  const p = st().papers[paperId];
  if (p.gate.readable && SPECS[kind]?.length) {
    progress(`Second reading by the reader agent…`);
    await agentEvent("reader", paperId, { kind, lines: o.lines, keys: SPECS[kind].map((s) => s[0]) });
  }
  if (role === "family" && ["rtc", "will", "death"].includes(kind)) await agentEvent("skeptic", paperId, { kind, fields: Object.fromEntries(Object.values(p.fields).filter((f) => f.value).map((f) => [f.key, f.value])) });
  if (kind === "will") await agentEvent("will_checker", paperId, { lines: o.lines });
  await save();
}

async function openCase(k) {
  key = k; sel = null; selField = null; images.clear(); hoursLater = 0;
  const saved = await load(k);
  if (saved) { log = saved; for (const id of st().order) images.set(id, await loadImg(st().papers[id].file)); }
  else {
    const c = INDEX.find((x) => x.key === k);
    log = [{ type: "open", caseId: k, at: now().toISOString(), by: who() }];
    render();
    for (const p of c?.papers || []) await addPaper({ paperId: p.id, kind: p.kind, title: p.title, role: p.kind === "official_rtc" ? "official" : "family", file: p.file, ref: p.kind === "official_rtc" ? "Bhoomi RTC (simulated)" : null, signals: false });
    await save();
  }
  sel = st().order[0] || null; progress(""); render();
}

// ---------- actions (every one is checked by the rules before it is written) ----------
function act(e) {
  const full = { ...e, by: who(), at: now().toISOString() };
  const why = C.refuse(log, full, now());
  if (why) { toast(why, true); return false; }
  log.push(full); save(); render(); return true;
}

// ---------- render ----------
function render() {
  const s = st(); const v = C.status(s, now());
  const sb = $("#status"); sb.className = "dbar__status " + (v.cleared ? "is-ok" : "is-no");
  sb.innerHTML = `<b>${esc(v.label)}</b><span class="caps muted">${v.freshness.asOf ? `True as of ${esc(C.fmtIst(v.freshness.asOf))} · expires ${esc(C.fmtIst(v.freshness.expires))}` : "No official copy yet: nothing is true as of any time"}${hoursLater ? ` · demo clock +${hoursLater} h` : ""}</span>`;
  renderPapers(s); renderViewer(s); renderFields(s); renderFlags(s, v); renderId(s); renderAudit(); renderTriage(s, v);
}

// ---------- Nadakacheri step, filing pack, tracker ----------
function afterPanels(s, v) {
  const aff = nkAffidavit(s, { applicant: s.identities.applicant?.name || null }), nk = nkState(s), cc = certificateCheck(s), fp = filingPack(s, now()), tr = trackState(s, now());
  return `<details class="panel"><summary><h3 style="display:inline">Nadakacheri: family tree certificate (${esc(nk.stage)})</h3></summary>
    <p class="hint">The café worker applies on the family's behalf on ${esc(NK_SERVICE.portal)} with the family's OTP, so the family never goes to an agent. ${esc(NK_SERVICE.note)}</p>
    <label class="caps muted">Every family member, as the family says it (one per line, “Relation: Name”; ask daughters directly)</label>
    <textarea class="inl" id="nkHeirs" rows="4" placeholder="Wife: Gowramma&#10;Son: Ravi&#10;Daughter: Kavya">${esc(declaredHeirs(s).map((h) => `${h.rel}: ${h.name}`).join("\n"))}</textarea>
    <span class="tqrow"><button class="dbtn" id="nkSave">Record the family's list</button></span>
    ${aff.problems.map((p) => `<p class="tf tf--r">${esc(p)}</p>`).join("")}
    <details><summary class="caps">Affidavit draft (for notarisation)</summary><pre class="draft">${esc(aff.lines.join("\n"))}</pre></details>
    <span class="tqrow"><input class="inl" id="nkAck" placeholder="Application no. from the portal"><button class="dbtn" data-nk="applied">Applied</button><button class="dbtn" data-nk="issued">Certificate issued</button><button class="dbtn dbtn--red" data-nk="rejected">Rejected</button></span>
    ${nk.events.map((e) => `<p class="hint">${esc(C.fmtIst(e.at))} · ${esc(e.action)}${e.ack ? ` · ${esc(e.ack)}` : ""} · ${esc(e.by)}</p>`).join("")}
    ${cc ? `<p class="tf ${cc.same ? "tf--g" : "tf--r"}"><b>Issued certificate vs the family's list:</b> ${cc.same ? "same names" : `${cc.missing.length ? `missing ${esc(cc.missing.map((h) => h.name).join(", "))}. ` : ""}${cc.extra.length ? `not declared ${esc(cc.extra.map((h) => h.name).join(", "))}.` : ""}`}</p>` : ""}
  </details>
  <details class="panel"><summary><h3 style="display:inline">Filing pack and tracking (${esc(tr.stage)})</h3></summary>
    <p class="tf ${fp.ready ? "tf--g" : "tf--r"}"><b>${esc(fp.banner)}</b></p>
    <p class="hint">${esc(fp.office)}. ${esc(fp.timing)} No shares appear anywhere in the pack.</p>
    <span class="tqrow"><button class="dbtn dbtn--solid" id="fpPdf">Filing pack (PDF draft)</button></span>
    ${consentPanel(s)}
    <span class="tqrow"><select class="inl" id="trStage">${STAGES.map(([k, t]) => `<option value="${k}">${esc(t)}</option>`).join("")}</select><input class="inl" id="trNote" placeholder="Ack no. / reason exactly as written"><button class="dbtn" id="trAdd">Record</button></span>
    ${tr.events.map((e) => `<p class="hint">${esc(C.fmtIst(e.at))} · ${esc(e.stage)}${e.ack ? ` · ${esc(e.ack)}` : ""}${e.reason ? ` · “${esc(e.reason)}”` : ""} · ${esc(e.by)}</p>`).join("")}
    <p class="hint"><b>Next:</b> ${esc(tr.next)}</p>
    ${tr.plan ? `<div class="tf tf--a"><b>Fix plan: ${esc(tr.plan.what)}</b>${tr.plan.steps.map((x) => `<span class="fd">· ${esc(x)}</span>`).join("")}${tr.plan.law ? `<span class="lawc">${esc(tr.plan.law)}</span>` : ""}</div>` : ""}
  </details>
  ${valuePanel(s)}`;
}

// ---------- intake (voice is for intake and explanation only, never identity) and the case manager ----------
let lastRun = null;
const SR = typeof window !== "undefined" && (window.SpeechRecognition || window.webkitSpeechRecognition);
function agentsPanel(s) {
  const tx = s.facts.intakeTranscript?.value || "";
  const hop = (j) => lastRun?.hops.find((h) => h.job === j);
  const intake = hop("intake"), law = hop("law_router"), plan = hop("planner"), consent = hop("consent"), rec = hop("records"), trk = hop("tracker");
  return `<details class="panel"><summary><h3 style="display:inline">Intake and the case manager (Lyzr)</h3></summary>
    <p class="hint">Voice is used for intake and for explaining, never for identity. The transcript is a draft the operator reads before recording it.</p>
    <textarea class="inl" id="ixText" rows="3" placeholder="What the family says: who died, who the children are (daughters too)…">${esc(tx)}</textarea>
    <span class="tqrow">${SR ? `<button class="dbtn" id="ixMic">🎙 Speak (Kannada)</button>` : `<span class="hint">This browser has no speech recognition; type instead. Sarvam / Bhashini speech needs a key (HANDOFF).</span>`}<button class="dbtn" id="ixSave">Record what the family said</button></span>
    <span class="tqrow"><button class="dbtn dbtn--solid" id="mgrRun">Run the case manager</button></span>
    ${lastRun ? `<p class="hint">${esc(lastRun.note)}</p>
      <ol class="tqs">${lastRun.hops.map((h) => `<li class="tq"><b>${esc(h.job)}</b><span class="caps muted">${esc(h.component)}</span>${h.job === "manager" ? `<span class="hint">next: ${esc(h.out.next)} · ${esc(h.out.why || "")}</span>` : ""}${(h.notes || []).map((n) => `<span class="hint">Gate: ${esc(n)}</span>`).join("")}</li>`).join("")}</ol>
      ${intake ? `<div class="tf tf--a"><b>Intake draft (not a fact)</b>${intake.out.heirs.map((h) => `<span class="fd">${esc(h.rel)}: ${esc(h.name)}</span>`).join("")}${intake.out.ask.map((a) => `<span class="ff">${esc(a)}</span>`).join("")}<button class="dbtn" id="ixUse">I checked it: copy to the family's list</button></div>` : ""}
      ${rec ? `<p class="hint"><b>Records to fetch:</b> ${esc(rec.out.fetch.join(", ") || "none")}${rec.out.missing.length ? ` · missing: ${esc(rec.out.missing.join("; "))}` : ""}</p>` : ""}
      ${law ? `<div class="tf"><b>Why this colour (Law-router)</b><span lang="kn">${esc(law.out.kn)}</span><span class="fd">${esc(law.out.en)}</span>${"speechSynthesis" in window ? `<button class="dbtn" id="sayKn">🔊 Read aloud in Kannada</button>` : ""}</div>` : ""}
      ${plan ? `<div class="tf"><b>Plan (Planner)</b>${plan.out.steps.map((x, i) => `<span class="fd">${i + 1}. ${esc(x)}</span>`).join("")}</div>` : ""}
      ${consent ? `<div class="tf"><b>Consent messages (drafts; each heir signs on their own phone)</b>${consent.out.messages.map((m) => `<span class="fd"><b>${esc(m.name)}</b>: <span lang="kn">${esc(m.kn)}</span></span>`).join("")}</div>` : ""}
      ${trk && trk.out.extra.length ? `<div class="tf"><b>Tracker's extra steps</b>${trk.out.extra.map((x) => `<span class="fd">${esc(x)}</span>`).join("")}</div>` : ""}` : ""}
  </details>`;
}
async function managerRun() {
  toast("Case manager running…");
  const { localAgent } = await import("../core/agents.mjs");
  lastRun = await runManager(st(), { now: now(), call: (job, input) => agent(job, input), fallback: localAgent });
  for (const h of lastRun.hops) log.push({ type: "agent", job: h.job, component: h.component, out: h.out, notes: h.notes, by: `agent:${h.job}`, at: now().toISOString() });
  save(); render();
}
function listen() {
  const r = new SR(); r.lang = "kn-IN"; r.interimResults = false; r.maxAlternatives = 1;
  r.onresult = (e) => { const t = [...e.results].map((x) => x[0].transcript).join(" "); $("#ixText").value = ($("#ixText").value + " " + t).trim(); toast("Heard. Read it and correct it before recording."); };
  r.onerror = (e) => toast(`Speech: ${e.error}`, true); r.start(); toast("Listening (Kannada)…");
}
function sayKn(text) { const u = new SpeechSynthesisUtterance(text); u.lang = "kn-IN"; const v = speechSynthesis.getVoices().find((x) => /kn/i.test(x.lang)); if (v) u.voice = v; else toast("No Kannada voice on this device; the operator reads it aloud.", true); speechSynthesis.speak(u); }

// ---------- after the mutation: value range and lender file ----------
function valuePanel(s) {
  const v = s.facts.valuation?.value || {}; const r = valuation(s, now()); const L = lenderData(s, now());
  const lw = lastRun?.hops.find((h) => h.job === "lender_writer");
  return `<details class="panel"><summary><h3 style="display:inline">Value range and lender file (${L.ready ? "ready" : "not a lender file"})</h3></summary>
    <p class="hint">Type the guidance value from Kaveri and the comparable sales from the EC. The range is never a price; it leans low, shows its sample size and expires in 72 hours. No figures are filled in for you.</p>
    <span class="tqrow"><input class="inl" id="vGuide" type="number" min="0" placeholder="Guidance value, Rs per acre" value="${esc(v.guidancePerAcre ?? "")}"><input class="inl" id="vSrc" placeholder="Source (Kaveri, date)" value="${esc(v.guidanceSource ?? "")}"></span>
    <textarea class="inl" id="vSales" rows="4" placeholder="One EC sale per line: dd/mm/yyyy, extent a-gg, consideration Rs">${esc((v.sales || []).map((x) => `${x.date}, ${x.extent}, ${x.consideration}`).join("\n"))}</textarea>
    <span class="tqrow"><button class="dbtn" id="vSave">Record the inputs</button><button class="dbtn dbtn--solid" id="lenderPdf">Lender file (PDF with QR)</button></span>
    ${r ? (r.ok ? `<p class="tf tf--g"><b>Low end ${esc(inr(r.low))} · range ${esc(inr(r.low))} to ${esc(inr(r.high))}</b><span class="fd">${esc(r.method)}. Sample size ${r.n}${r.dropped ? ` (${r.dropped} row(s) unusable)` : ""}. Guidance floor ${esc(inr(r.floor))}${r.flooredAtGuidance ? " (the low end sits on the floor)" : ""}. Expires ${esc(C.fmtIst(r.expires))}.</span><span class="ff">${esc(r.label)}</span></p>`
      : `<p class="tf tf--a"><b>No range.</b> ${esc(r.reason || "")}${r.floor ? ` Guidance floor ${esc(inr(r.floor))}.` : ""}</p>`) : ""}
    <p class="hint"><b>Lender file:</b> ${L.ready ? "ready" : `NOT A LENDER FILE: ${esc(L.why.join("; "))}`}. QR holds the case id and SHA-256 ${esc(L.hash.slice(0, 16))}…</p>
    ${lw ? `<p class="hint"><b>Lender-file writer (gated):</b> ${esc(lw.out.summary)}</p>` : ""}
  </details>`;
}

// ---------- the family's consent to the café keeping their data (DPDP Act 2023 ss.5-6, 8(7)) ----------
function dpdpPanel(s) {
  const d = dpdpState(s);
  if (!d.required) return `<p class="hint">${esc(d.label)}. A new case shows the family the consent notice before anything is taken.</p>`;
  return `<div class="tf ${d.active ? "tf--g" : "tf--r"}"><b>Data consent: ${esc(d.label)}</b>
    <span class="fd">${d.active ? `${esc(C.fmtIst(d.last.at))} · recorded by ${esc(d.last.by)} · notice ${esc(NOTICE.version)}, SHA-256 ${esc(d.last.noticeHash.slice(0, 12))}…` : "Papers, records and the family's details wait until they agree."}</span>
    <span class="tqrow">${d.erased ? "" : `<button class="dbtn" data-dpdp="notice">${d.active ? "Show the notice again" : "Show the notice"}</button>`}
    ${d.active ? `<button class="dbtn dbtn--red" data-dpdp="withdraw">They withdraw consent</button>` : ""}${d.withdrawn ? `<button class="dbtn dbtn--red" data-dpdp="erase">Erase this case</button>` : ""}</span></div>`;
}
function noticeDialog() {
  const lang = localStorage.getItem("vamsha-notice-lang") || "kn";
  $("#dlgBody").innerHTML = `<h2 style="font-size:1.6em;margin-bottom:.3em">Before we take anything: your data</h2>
    <p class="hint">Read this to the family in the language they choose, or let them read it. ${esc(NOTICE.law)} · notice ${esc(NOTICE.version)}</p>
    <span class="tqrow"><button class="dbtn ${lang === "kn" ? "dbtn--solid" : ""}" data-dpdp="lang-kn">ಕನ್ನಡ</button><button class="dbtn ${lang === "en" ? "dbtn--solid" : ""}" data-dpdp="lang-en">English</button></span>
    <div ${lang === "kn" ? 'lang="kn" style="font-size:1.12em"' : ""}>${NOTICE[lang].map((l) => `<p style="margin:.45em 0">${esc(l)}</p>`).join("")}</div>
    ${lang === "kn" && !NOTICE.knChecked ? `<p class="hint">Kannada draft: not yet checked by a Kannada speaker.</p>` : ""}
    <label class="caps muted">Who is agreeing (name, relation to the person who died)</label><input class="inl" id="dpWho" placeholder="Gowramma, wife">
    <label class="caps muted">If any heir is under 18: their names, and the parent or guardian agreeing for them</label>
    <span class="tqrow"><input class="inl" id="dpMinors" placeholder="Kavya (14)"><input class="inl" id="dpGuardian" placeholder="Gowramma, mother"></span>
    <span class="tqrow"><select class="inl" id="dpHow"><option value="read_aloud">I read it aloud to them</option><option value="read_by_them">They read it themselves</option></select>
    <button class="dbtn dbtn--solid" data-dpdp="give">They agree</button><button class="dbtn" data-dpdp="refuse">They do not agree</button></span>`;
  $("#dlg").showModal();
}
async function dpdpAct(what) {
  if (what === "notice") return noticeDialog();
  if (what === "lang-kn" || what === "lang-en") { localStorage.setItem("vamsha-notice-lang", what.slice(5)); return noticeDialog(); }
  if (what === "refuse") { $("#dlg").close(); return toast("Nothing was taken. Tell them which papers a pauti khata needs: death certificate, family tree certificate, RTC; they can file themselves at the Nadakacheri."); }
  if (what === "give") {
    const ok = act({ type: "dpdp", action: "given", principal: $("#dpWho").value.trim(), lang: localStorage.getItem("vamsha-notice-lang") || "kn", method: $("#dpHow").value,
      noticeVersion: NOTICE.version, noticeHash: noticeHash(), minorsFor: $("#dpMinors").value.trim() || null, guardian: $("#dpGuardian").value.trim() || null });
    if (ok) { $("#dlg").close(); $("#addp").open = true; } return;
  }
  const d = dpdpState(st());
  if (what === "withdraw") { if (!confirm(`Record that ${d.last.principal} withdraws consent? Nothing more will be taken.`)) return; act({ type: "dpdp", action: "withdrawn", principal: d.last.principal }); return; }
  if (what === "erase") {
    if (!confirm("Erase this case? The server deletes the case's key, so its papers and details can never be read again. This cannot be undone.")) return;
    if (!act({ type: "dpdp", action: "erased", principal: d.last.principal })) return;
    await sync(); let r = null;
    try { r = await fetch(`api/cases/${encodeURIComponent(key)}/erase`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ by: who() }) }).then((x) => x.json()); } catch {}
    await drop(key);
    $("#dlgBody").innerHTML = `<h2 style="font-size:1.6em">Case erased</h2><p>This browser's copy is deleted.</p>
      <p>${r?.ok ? `Server: the key for ${r.events} events is deleted; the hash chain still verifies (${r.chainStillVerifies ? "yes" : "NO"}). ${r.cacheEntries} cached AI replies dropped.` : `Server: not erased (${esc(r?.error || r?.reason || "server not reachable")}). Erase it there before closing the case.`}</p>
      ${r?.lyzrSessions?.length ? `<p class="hint">Lyzr keeps chat history for this case. Delete these sessions in Agent Studio: ${r.lyzrSessions.map(esc).join(", ")}</p>` : ""}`;
    $("#dlg").showModal(); await openCase(INDEX[0].key); $("#casePick").value = INDEX[0].key;
  }
}

// ---------- consent from each heir (eSign sandbox, clearly labelled; in person + second operator) ----------
function consentPanel(s) {
  const c = consentState(s, now()); if (!c.rows.length) return `<p class="hint">Consent opens once the heir checklist lists who must sign.</p>`;
  return `<div class="tf ${c.all ? "tf--g" : "tf--a"}"><b>Consent: ${c.rows.filter((r) => r.counts).length} of ${c.rows.length} heirs counted</b>
    <span class="hint">Aadhaar eSign needs a licensed eSign Service Provider contract (not configured). ${esc(SANDBOX_LABEL)} In person counts only after a second operator reviews the recorded statement.</span>
    ${c.rows.map((r) => `<span class="fd"><b>${esc(r.name)}</b> (${esc(r.rel)}): ${esc(r.state)}</span><span class="tqrow">
      <button class="dbtn" data-cs="requested" data-h="${esc(r.name)}">Send eSign link (sandbox)</button><button class="dbtn" data-cs="signed-sandbox" data-h="${esc(r.name)}">Simulate eSign (SANDBOX)</button>
      <button class="dbtn" data-cs="signed-in_person" data-h="${esc(r.name)}">Signed in person</button><button class="dbtn" data-cs="reviewed" data-h="${esc(r.name)}">Review (second person)</button><button class="dbtn dbtn--red" data-cs="declined" data-h="${esc(r.name)}">Declined</button></span>`).join("")}</div>`;
}
function consentAct(action, heir) {
  const docHash = sha256(new Uint8Array(filingPdf(st(), now())));
  if (action === "requested") { const r = consentRequest(heir, docHash, esignConfig({}), now()); return act({ type: "consent", heir, action: "requested", mode: r.mode, txn: r.txn, docHash, label: r.label }); }
  if (action === "signed-sandbox") return act({ type: "consent", heir, action: "signed", mode: "sandbox", txn: consentRequest(heir, docHash, { mode: "sandbox" }, now()).txn, docHash, label: SANDBOX_LABEL });
  if (action === "signed-in_person") return act({ type: "consent", heir, action: "signed", mode: "in_person", docHash, note: "statement recorded at the desk" });
  if (action === "reviewed") { const note = prompt(`What did you review for ${heir}? (recorded statement, photo ID)`); if (note === null) return; return act({ type: "consent", heir, action: "reviewed", note }); }
  if (action === "declined") return act({ type: "consent", heir, action: "declined", docHash });
}

// ---------- live public records (one request per case per source; failure reads UNKNOWN) ----------
const SRC = [["rtc", "Bhoomi RTC"], ["mutation", "Mutation extract"], ["rccms", "e-Chawadi court cases"], ["mutationStatus", "e-Chawadi mutation status"], ["epouti", "e-Chawadi e-Pauti"]];
function recordsPanel(s) {
  const off = C.officials(s).slice(-1)[0]; const v = (k) => (off && C.val(off, k)) || "";
  return `<details class="panel"><summary><h3 style="display:inline">Official records: live fetch (${s.records.length})</h3></summary>
    <p class="hint">The server walks the portal's own lists (district → village → survey) as a person would, one request per case per source, stamps the copy with its time and SHA-256, and reads UNKNOWN on any failure. Type names as Bhoomi spells them; if one doesn't match, the portal's choices are shown. e-Chawadi answers per village, so only rows naming this survey number are kept. A fetched record is evidence: you read it, then answer the question above.</p>
    <span class="tqrow"><input class="inl" id="rqDistrict" placeholder="District"><input class="inl" id="rqTaluk" placeholder="Taluk" value="${esc(v("taluk"))}"><input class="inl" id="rqHobli" placeholder="Hobli" value="${esc(v("hobli"))}"></span>
    <span class="tqrow"><input class="inl" id="rqVillage" placeholder="Village" value="${esc(v("village"))}"><input class="inl" id="rqSurvey" placeholder="Survey no." value="${esc(String(v("survey")).split(/[\/*]/)[0])}" style="width:6em"><input class="inl" id="rqSurnoc" placeholder="Surnoc" style="width:5em"><input class="inl" id="rqHissa" placeholder="Hissa" style="width:5em"></span>
    <span class="tqrow">${SRC.map(([k, t]) => `<button class="dbtn" data-rec="${k}">${esc(t)}</button>`).join("")}</span>
    <ol class="tqs">${s.records.slice().reverse().map((r) => `<li class="tq ${r.status === "fetched" ? "" : "tq--unk"}"><b>${esc(r.source)}: ${r.status === "fetched" ? "fetched" : "UNKNOWN"}</b>
      <span class="hint">${esc(r.status === "fetched" ? r.summary : r.reason)}</span>${r.choices?.length ? `<span class="hint">The portal's choices: ${esc(r.choices.join(", "))}</span>` : ""}${r.chosen ? `<span class="hint">Picked on the portal: ${esc(Object.values(r.chosen).join(" › "))}</span>` : ""}${r.copyPath ? `<span class="hint">Copy kept on this machine: ${esc(r.copyPath)}</span>` : ""}${r.ocr && r.status === "fetched" ? (s.papers[`live-${r.sha256.slice(0, 12)}`] ? `<span class="hint">Added to the case as the official RTC.</span>` : `<button class="dbtn dbtn--solid" data-userec="${esc(r.sha256)}">Use as the official RTC</button>`) : ""}<span class="caps muted">${esc(C.fmtIst(r.fetchedAt))} · asked by ${esc(r.by)}${r.sha256 ? ` · SHA-256 ${esc(r.sha256.slice(0, 16))}…` : ""}${r.verifiedEndpoint ? "" : " · endpoint unverified"}</span></li>`).join("")}</ol>
  </details>`;
}
async function fetchRec(kind) {
  const query = { district: $("#rqDistrict").value, taluk: $("#rqTaluk").value, hobli: $("#rqHobli").value, village: $("#rqVillage").value, survey: $("#rqSurvey").value, surnoc: $("#rqSurnoc").value, hissa: $("#rqHissa").value };
  const src = SRC.find((x) => x[0] === kind)[1]; let r;
  if (!(await health())) r = { kind, source: src, status: "unknown", reason: "no server: this page is the static build, which cannot reach the portals", fetchedAt: now().toISOString(), query };
  else { toast(`Asking ${src}…`); try { r = await fetch(`api/records/${kind}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ caseId: key, query }) }).then((x) => x.json()); }
    catch { r = { kind, source: src, status: "unknown", reason: "the desk could not reach its own server", fetchedAt: now().toISOString(), query }; } }
  act({ type: "record", ...r, at: now().toISOString() });
}

// ---------- triage, heirs, questions, record checks ----------
const TONE = { GREEN: "g", AMBER: "a", RED: "r", "NO PATH": "k" };
const lawChip = (l) => `<span class="lawc" title="${esc(l.says)}">${esc(citeText(l.id))}</span>`;
function renderTriage(s, v) {
  const t = v.triage, h = t.heirs, d = deskChecks(s, log);
  const qs = questionsFor(s);
  const fRow = (f) => `<li class="tf tf--${TONE[f.colour]}"><span class="tchip tchip--${TONE[f.colour]}">${esc(f.colour)}${f.flag ? " + flag" : ""}${f.unknown ? " · unknown" : ""}</span>
    <b>${esc(f.title)}</b><span class="fd">${esc(f.why)}</span><span class="ff">Next: ${esc(f.next)}</span>
    <span class="tlaw"><span class="caps muted">Rule ${esc(f.rule)}${f.code ? ` · case ${esc(f.code)}` : ""}</span>${f.law.map(lawChip).join("")}</span></li>`;
  const q = (Q) => { const cur = s.facts[Q.key];
    const input = Q.number ? `<input class="inl" type="number" min="0" max="20" data-fq="${Q.key}" value="${esc(cur?.value ?? "")}" style="width:5em">`
      : `<select class="inl" data-fq="${Q.key}"><option value="">Unknown (not asked)</option>${Q.options.map(([val, lab]) => `<option value="${esc(val)}" ${cur?.value === val ? "selected" : ""}>${esc(lab)}</option>`).join("")}</select>`;
    return `<li class="tq ${cur ? "" : "tq--unk"}"><span>${esc(Q.ask)} <span lang="kn" class="muted">${esc(Q.kn)}</span></span><span class="caps muted">Source: ${esc(Q.source)}${cur ? ` · recorded by ${esc(cur.by)}, ${esc(C.fmtIst(cur.at))}` : " · UNKNOWN"}</span>
      <span class="tqrow">${input}<button class="dbtn" data-fact="${Q.key}">Record</button></span></li>`; };
  // Keep open panels open across re-renders (every recorded action re-renders the desk).
  const wasOpen = [...$("#triBox").querySelectorAll("details")].map((d) => d.open);
  setTimeout(() => { const ds = $("#triBox").querySelectorAll("details"); if (wasOpen.length === ds.length) ds.forEach((d, i) => { d.open = wasOpen[i]; }); });
  $("#triBox").innerHTML = `
  <div class="tcol">
    ${dpdpPanel(s)}
    <div class="tverdict tverdict--${TONE[t.colour]}"><span class="caps">Triage</span><b>${esc(t.label)}</b><span class="hint">${esc(t.note)} ${t.unknowns ? `${t.unknowns} unknown${t.unknowns === 1 ? "" : "s"}: an unknown is never read as clear.` : ""}</span></div>
    <ol class="tfl">${t.findings.map(fRow).join("")}</ol>
    <details class="tsteps"><summary class="caps">The path through the decision tree</summary><ol>${t.steps.map((x) => `<li><b>${esc(x.q)}</b> ${esc(x.a)}${x.src ? ` <span class="muted">(${esc(x.src)})</span>` : ""}</li>`).join("")}</ol></details>
  </div>
  <div class="tcol">
    <div class="panel"><h3>Heir checklist: who must sign</h3>
      <p class="hint">${h.basis ? `${esc(h.basis.note)} ${lawChip(h.basis.law)}` : "Answer the law and the deceased's sex first; the checklist follows the law that applies."}</p>
      ${h.tree ? `<table class="ftable"><tr><th>On the certificate</th><th>Relation</th><th>Signs?</th></tr>${h.members.length ? h.rows.map((r) => `<tr><td>${esc(r.name)}</td><td>${esc(r.rel)}</td><td class="${r.mustSign ? "m--ok" : "muted"}" title="${esc(r.why)}">${r.mustSign ? "Must sign" : "Not in first group"}</td></tr>`).join("") || h.members.map((m) => `<tr><td>${esc(m.name)}</td><td>${esc(m.label)}</td><td class="muted">—</td></tr>`).join("") : `<tr><td colspan="3" class="muted">No member approved on the certificate yet.</td></tr>`}</table>` : `<p class="hint">No family tree certificate on file. The café worker can apply for it at the Nadakacheri from this desk.</p>`}
      ${h.problems.map((p) => `<p class="tf tf--${TONE[p.colour]}"><span class="tchip tchip--${TONE[p.colour]}">${esc(p.colour)}</span> <b>${esc(p.title)}</b></p>`).join("")}
    </div>
    ${h.defaultShares ? `<div class="panel tshare"><h3>What the law gives if there is no will</h3><p class="hint"><b>${esc(h.defaultShares.label)}</b> ${lawChip(h.defaultShares.rule)}</p>
      <table class="ftable">${h.defaultShares.rows.map((r) => `<tr><td>${esc(r.who)}</td><td>${esc(r.rel)}</td><td>${esc(r.share)}</td></tr>`).join("")}</table>
      ${h.defaultShares.caveats.map((c) => `<p class="hint">${esc(c)}</p>`).join("")}</div>` : `<p class="hint">Default shares are shown only for a Hindu man's intestate case with every heir question answered and no problem open. A will, if any, decides; the office records shares.</p>`}
    ${afterPanels(s, v)}
  </div>
  <div class="tcol">
    <details class="panel" open><summary><h3 style="display:inline">Questions the triage needs (${qs.filter((Q) => !s.facts[Q.key]).length} unknown)</h3></summary>
      <p class="hint">A person records each answer, with where it came from. Agents can't. Ask daughters directly.</p><ol class="tqs">${qs.map(q).join("")}</ol></details>
    ${agentsPanel(s)}
    ${recordsPanel(s)}
    <details class="panel"><summary><h3 style="display:inline">Record checks and reading aids</h3></summary>
      <p class="hint" id="storeNote">${esc(storeNote)}</p>
      <p class="hint"><b>Case SHA-256</b> <code class="hash">${esc(d.attest.caseHash)}</code> over ${d.attest.events} log events. ${esc(d.attest.disclaimer)}</p>
      <p class="hint"><b>Parcel ledger</b>: ${d.ledger.entries.length} official fetch(es), chain ${d.ledger.check.ok ? "intact" : `broken at ${d.ledger.check.brokenAt}`}. ${esc(d.ledger.note)}</p>
      ${d.ledger.entries.map((e) => `<p class="hint">#${e.seq} ${esc(e.kind)} · ${esc(e.assertedBy)} · ${esc(e.docRef)} · <code class="hash">${esc(e.hash.slice(0, 16))}…</code></p>`).join("")}
      <p class="hint"><b>30-year title chain</b>: ${d.chain.state === "unknown" ? "UNKNOWN. " : ""}${d.chain.gaps.map((g) => esc(g.evidence)).join(" ")}</p>
      <p class="hint"><b>Tenure words</b>: ${d.tenure.length ? d.tenure.map((x) => `${esc(x.title)}: ${esc(x.flag)}`).join("; ") + " (raised as flags)" : "none seen on any page"}.</p>
      ${d.glossary.map((g) => `<p class="hint"><b>${esc(g.title)}</b>: ${g.hits.map((x) => `<span lang="kn">${esc(x.term)}</span> = ${esc(x.gloss_en)}${x.needs_human ? " (more than one meaning: a person reads it)" : ""}`).join("; ")}</p>`).join("")}
    </details>
  </div>`;
}

function paperState(p) {
  if (!p.gate.readable) return ["needs human reading", "s--human"];
  const f = Object.values(p.fields);
  const waiting = f.filter((x) => x.status === "suggested").length, human = f.filter((x) => x.status === "needs_human").length;
  if (human) return [`${human} to read`, "s--human"];
  if (waiting) return [`${waiting} to approve`, "s--wait"];
  return ["checked", "s--ok"];
}
function renderPapers(s) {
  $("#pCount").textContent = `${s.order.length} on file`;
  $("#plist").innerHTML = s.order.map((id) => { const p = s.papers[id]; const [t, c] = paperState(p);
    return `<li><button data-p="${esc(id)}" aria-current="${id === sel}"><span class="t">${esc(p.title)}</span><span class="s ${c}">${esc(t)}</span><span class="r">${p.role === "official" ? `official copy · fetched ${esc(C.fmtIst(p.at))}` : "brought by the family · a copy, not proof"}</span></button></li>`; }).join("");
  const c = INDEX.find((x) => x.key === key);
  const hasLater = c?.later && !s.papers[c.later.id];
  $("#recheckBox").innerHTML = C.officials(s).length ? `<p class="caps muted">Checks expire ${C.TTL_HOURS} h after the official copy was fetched. Before anyone relies on this case, fetch the RTC again.</p>
    <div class="fx">${hasLater ? `<button class="dbtn dbtn--solid" id="recheck">Re-check: fetch the official RTC again (simulated, 18 Dec)</button>` : `<span class="caps muted">To re-check a real case, add the new official copy under “Add a paper”.</span>`}
    <button class="dbtn" id="later">${hoursLater ? "Back to now" : `Look at this case ${C.TTL_HOURS + 1} h later`}</button></div>` : "";
}

function boxesSvg(p) {
  const { w, h } = p.ocr.size || { w: 1, h: 1 };
  const rects = Object.values(p.fields).filter((f) => f.bbox).map((f) => {
    const cls = f.status === "needs_human" ? "box--h" : f.status === "suggested" ? "box--s" : f.status === "rejected" ? "" : "box--a";
    const b = f.bbox; return cls ? `<rect class="box ${cls}${f.key === selField ? " box--hl" : ""}" x="${b.x0 - 4}" y="${b.y0 - 4}" width="${b.x1 - b.x0 + 8}" height="${b.y1 - b.y0 + 8}" rx="4"/>` : ""; }).join("");
  const gate = !p.gate.readable ? p.ocr.lines.map((l) => `<rect class="box box--h" x="${l.bbox.x0 - 4}" y="${l.bbox.y0 - 4}" width="${l.bbox.x1 - l.bbox.x0 + 8}" height="${l.bbox.y1 - l.bbox.y0 + 8}"/>`).join("") : "";
  return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">${rects}${gate}</svg>`;
}
function enhanced(img) {
  // A reading aid for a person: grey, contrast stretched between the 2nd and 98th percentile, drawn at 2x.
  const c = document.createElement("canvas"); c.width = img.naturalWidth * 2; c.height = img.naturalHeight * 2;
  const x = c.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(img, 0, 0, c.width, c.height);
  const d = x.getImageData(0, 0, c.width, c.height); const px = d.data; const hist = new Array(256).fill(0);
  for (let i = 0; i < px.length; i += 4) { const g = (px[i] * .3 + px[i + 1] * .59 + px[i + 2] * .11) | 0; px[i] = g; hist[g]++; }
  const n = px.length / 4; let lo = 0, hi = 255, acc = 0; for (; lo < 255 && (acc += hist[lo]) < n * .02; lo++); acc = 0; for (; hi > 0 && (acc += hist[hi]) < n * .02; hi--);
  for (let i = 0; i < px.length; i += 4) { const g = Math.max(0, Math.min(255, ((px[i] - lo) * 255) / Math.max(1, hi - lo))); px[i] = px[i + 1] = px[i + 2] = g; }
  x.putImageData(d, 0, 0); return c;
}
function renderViewer(s) {
  const p = s.papers[sel]; const box = $("#vImg");
  if (!p) { box.innerHTML = `<p class="progress" style="padding:1em" id="prog"></p>`; $("#vTitle").textContent = ""; $("#vCap").textContent = ""; return; }
  $("#vTitle").textContent = p.title; box.innerHTML = "";
  const img = images.get(sel);
  if (view === "raw" && !p.original) view = "orig";
  if (view === "raw") { const raw = new Image(); raw.src = p.original; box.appendChild(raw); }
  else if (img) { const el = view === "enh" ? enhanced(img) : img.cloneNode(); box.appendChild(el); box.insertAdjacentHTML("beforeend", boxesSvg(p)); }
  $("#vOrig").setAttribute("aria-pressed", view === "orig"); $("#vEnh").setAttribute("aria-pressed", view === "enh");
  $("#vRaw").hidden = !p.original; $("#vRaw").setAttribute("aria-pressed", view === "raw");
  if (view === "raw") { $("#vCap").textContent = `The photo as taken, kept as the record. Vamsha read a straightened copy (${p.clean}).`; return; }
  $("#vCap").textContent = view === "enh" ? "Enhanced view: grey, contrast stretched, 2× size. A reading aid for you; the original is the record." : `${p.original ? `Straightened before reading (${p.clean}); “Photo as taken” shows the original. ` : ""}Violet: suggested, waiting for a person. Dashed red: a person must read this. Green: approved by a person. ${p.ocr.source ? `Read from ${p.ocr.source}; there is no image, so check each field against the portal.` : `Tesseract mean confidence ${p.ocr.meanConf}%.`}`;
}

function renderFields(s) {
  const p = s.papers[sel];
  if (!p) { $("#ftable").innerHTML = ""; $("#gateBox").innerHTML = ""; $("#addField").innerHTML = ""; $("#willBox").innerHTML = ""; $("#agentBox").innerHTML = ""; $("#fSub").textContent = ""; return; }
  $("#fSub").textContent = `${KINDS[p.kind] || p.kind} · ${p.role === "official" ? "official copy" : "family's copy"}`;
  $("#gateBox").innerHTML = p.gate.readable ? "" : `<div class="gate"><b>Needs human reading. Vamsha suggests nothing from this page.</b>${p.gate.reasons.map((r) => `<span>${esc(r)}</span>`).join("")}<span class="caps">Use the enhanced view, read it yourself, and type only what you can read.</span></div>`;
  const rows = Object.values(p.fields).map((f) => {
    const st = { suggested: "suggested", needs_human: "read it yourself", approved: `approved · ${f.by}`, corrected: `typed · ${f.by}`, rejected: `rejected · ${f.by}` }[f.status];
    const val = f.value != null ? esc(f.value) : "—";
    const sub = f.status === "needs_human" ? `<small>${esc(f.reason)}${f.seen ? ` · OCR saw “${esc(f.seen)}” (not used)` : ""}</small>` : f.conf != null && f.src === "ocr" ? `<small>OCR ${f.conf}% · line ${f.line}</small>` : f.note ? `<small>${esc(f.note)}</small>` : "";
    const acts = [f.status === "suggested" ? `<button class="dbtn dbtn--solid" data-a="approve" data-k="${esc(f.key)}">Approve</button>` : "",
      f.status !== "approved" ? `<button class="dbtn" data-a="type" data-k="${esc(f.key)}">${f.status === "corrected" ? "Retype" : "Type"}</button>` : "",
      ["suggested", "needs_human"].includes(f.status) ? `<button class="dbtn dbtn--red" data-a="reject" data-k="${esc(f.key)}">Reject</button>` : ""].join("");
    return `<tr class="${f.status === "needs_human" ? "is-h" : ""}" data-row="${esc(f.key)}"><td>${esc(f.label)}</td><td class="v">${val}${sub}</td><td class="st">${esc(st)}</td><td><div class="act">${acts}</div></td></tr>`;
  }).join("");
  const nSug = Object.values(p.fields).filter((f) => f.status === "suggested").length;
  $("#gateBox").insertAdjacentHTML("beforeend", nSug > 1 ? `<button class="dbtn" id="approveAll">Approve all ${nSug} suggested: I compared each with the image</button>` : "");
  $("#ftable").innerHTML = rows ? `<tr><th>Field</th><th>Value</th><th>Status</th><th></th></tr>${rows}` : `<tr><td class="muted">No fields suggested. Type what you can read below.</td></tr>`;
  const keys = (SPECS[p.kind] || []).map((x) => x[0]);
  $("#addField").innerHTML = `<details><summary class="caps muted">Type a field the machine missed</summary><div class="addp__body">
    <label>Field <input class="inl" id="nfKey" list="nfKeys" placeholder="e.g. owner, testator, witness2"></label><datalist id="nfKeys">${keys.map((k) => `<option>${esc(k)}</option>`).join("")}</datalist>
    <label>Exactly as written <input class="inl" id="nfVal"></label><button class="dbtn" id="nfAdd">Add as typed by me</button></div></details>`;
  renderWill(s, p); renderAgents(s, p);
}

function sigCrop(paperId) {
  const p = st().papers[paperId]; const img = images.get(paperId); if (!p || !img) return null;
  const l = p.ocr.lines.find((x) => /^Signature/i.test(x.text)); if (!l) return null;
  const words = l.words.filter((w) => /Signature|testator|:/.test(w.text)); const x0 = Math.max(...words.map((w) => w.bbox.x1), l.bbox.x0) + 8;
  const c = document.createElement("canvas"); const H = 90, W = 300; c.width = W; c.height = H;
  c.getContext("2d").drawImage(img, x0, l.bbox.y0 - 30, W, H, 0, 0, W, H); return c;
}
function renderWill(s, p) {
  if (p.kind !== "will") { $("#willBox").innerHTML = ""; return; }
  const ref = s.order.find((id) => s.papers[id].kind === "ref_signature");
  const items = Object.entries(C.WILL_ITEMS).map(([k, t]) => { const m = s.will[k];
    return `<li><span>${esc(t)}</span>${m ? `<span class="m ${m.mark === "ok" ? "m--ok" : "m--no"}">${m.mark === "ok" ? "checked" : "problem"} · ${esc(m.by)}: ${esc(m.note)}</span>` : `<span class="fx" style="display:flex;gap:.4em;flex-wrap:wrap"><input class="inl" data-wn="${k}" placeholder="What you looked at"><button class="dbtn" data-w="${k}" data-m="ok">Checked</button><button class="dbtn dbtn--red" data-w="${k}" data-m="problem">Problem</button></span>`}</li>`; }).join("");
  $("#willBox").innerHTML = `<div class="panel"><h3>Will checklist</h3><p class="hint">People mark these, never the software. A second person (not the one who approved the fields) must do it. Vamsha never divides land: bequests are taken exactly as written.</p>
    <div class="sigs"><figure><figcaption class="caps muted">Signature on this will</figcaption><div id="sigA"></div></figure><figure><figcaption class="caps muted">${ref ? "Reference: earlier registered document" : "No reference signature on file. Add one."}</figcaption><div id="sigB"></div></figure></div>
    <ul class="wl">${items}</ul></div>`;
  const a = sigCrop(p.id), b = ref && sigCrop(ref); if (a) $("#sigA").appendChild(a); if (b) $("#sigB").appendChild(b);
}
function renderAgents(s, p) {
  const notes = s.agents.filter((a) => a.paperId === p.id && a.job !== "readers");
  const two = [...s.agents].reverse().find((a) => a.paperId === p.id && a.job === "readers");
  $("#agentBox").innerHTML = (notes.length ? `<div class="panel"><h3>What the agents said (advice only)</h3>${notes.map((a) => `<p class="hint"><b>${esc(a.component)}</b> · ${esc(a.job)}: ${esc(summary(a))}</p>`).join("")}</div>` : "")
    + `<div class="panel"><h3>Two readers</h3><p class="hint">Reader A (printed: Sarvam Vision, or this browser's Tesseract) and reader B (handwriting: Bhashini). Only words both agree on count; every other word goes to you. Agreement is not truth: format checks and the official copy still decide.</p>
      <button class="dbtn" id="twoRead">Run the two-reader check</button>
      ${two ? `<p class="hint"><b>${esc(two.out.a)}</b> vs <b>${esc(two.out.b || "reader B absent")}</b> · ${two.out.rate == null ? "nothing agreed: only one reader" : `${two.out.agreed} of ${two.out.total} words agree (${Math.round(two.out.rate * 100)}%)`}${two.out.reason ? ` · ${esc(two.out.reason)}` : ""}</p>
        <ol class="tqs">${two.out.toPerson.slice(0, 12).map((w) => `<li class="hint">Line ${w.line}: ${w.a != null || w.b != null ? `A “${esc(w.a ?? "—")}” · B “${esc(w.b ?? "—")}”` : esc(w.text)} · ${esc(w.why)}</li>`).join("")}${two.out.toPerson.length > 12 ? `<li class="hint">…and ${two.out.toPerson.length - 12} more</li>` : ""}</ol>` : ""}</div>`;
}
async function twoReaders() {
  const p = st().papers[sel]; const img = images.get(sel); if (!p || !img) return;
  const { agreement } = await import("../core/readers.mjs");
  let A = { lines: p.ocr.lines.map((l) => l.text), component: "Tesseract in this browser (reader A stand-in: no Sarvam key)" }, B = null, reason = "";
  if (await health()) {
    const c = document.createElement("canvas"); c.width = img.naturalWidth; c.height = img.naturalHeight; c.getContext("2d").drawImage(img, 0, 0);
    try { const r = await fetch("api/read", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ image: c.toDataURL("image/png").split(",")[1] }) }).then((x) => x.json());
      if (r.a) A = r.a; if (r.b) B = r.b; reason = r.reason || ""; } catch { reason = "server not reachable"; }
  } else reason = "no server: reader B needs the Bhashini key on a server";
  const g = agreement(A.lines, B ? B.lines : null);
  log.push({ type: "agent", job: "readers", paperId: sel, component: "two-reader agreement (code)", out: { a: A.component, b: B?.component || null, agreed: g.agreed, total: g.total, rate: g.rate, toPerson: g.toPerson.slice(0, 60), reason }, by: "agent:readers", at: now().toISOString() });
  save(); render();
}
const summary = (a) => a.job === "reader" ? (a.out.fields.length ? `${a.out.fields.length} fields compared with the OCR` : "no disagreement with the OCR") : a.job === "skeptic" ? (a.out.checks.map((c) => c.title).join("; ") || "nothing to add") : a.job === "will_checker" ? `${a.out.witnesses.length} witness line(s) found; registration: ${a.out.registration || "not found"}; ${a.out.bequests.length} bequest(s) copied as written` : "";

function renderFlags(s, v) {
  const order = (f) => (f.cleared ? 2 : 0) + (f.severity === "high" ? 0 : 1);
  const fl = [...v.flags].sort((a, b) => order(a) - order(b));
  $("#flSub").textContent = `${v.open} open · ${v.high} high · ${v.pending} to approve`;
  $("#flags").innerHTML = fl.map((f) => `<li class="flag ${f.severity === "high" ? "flag--high" : ""} ${f.cleared ? "is-cleared" : ""}">
    <span class="ft">${esc(f.title)}</span><span class="fd">${esc(f.detail)}</span>
    ${f.cleared ? `<span class="ff">Cleared by ${esc(f.cleared.by)} · ${esc(C.fmtIst(f.cleared.at))}: ${esc(f.cleared.reason)}</span>` : `<span class="ff">${esc(f.fix)}</span>`}
    <span class="fx"><span class="tag">${f.severity}${f.hard ? " · no one can clear this" : f.clearable ? " · a person clears it with a reason" : " · goes away when done"}</span>
      ${(f.cites || []).filter((c) => c.paper).map((c) => `<button class="dbtn" data-cite="${esc(c.paper)}">Show ${esc(s.papers[c.paper]?.title || c.paper)}</button>`).join("")}
      ${f.clearable && !f.cleared ? `<input class="inl" style="flex:1;min-width:10em" data-cr="${esc(f.id)}" placeholder="Why you are clearing it"><button class="dbtn" data-clear="${esc(f.id)}">Clear</button>` : ""}</span></li>`).join("") || `<li class="muted">No flags.</li>`;
  $("#explainBox").innerHTML = `<div class="panel"><h3>For the family</h3><p class="hint">The explainer agent drafts a plain-language note from the open flags only. Read it before you show it.</p><button class="dbtn" id="explain">Draft the note</button><div id="explainOut"></div></div>`;
}

function renderId(s) {
  const ids = Object.values(s.identities);
  $("#idBox").innerHTML = `<div class="panel"><h3>Identity: video check</h3><p class="hint">Like video KYC: the applicant turns their head as asked, in a random order, then reads a random phrase aloud. A second person watches the clip against their photo ID. Nothing passes on its own. No voice-only answers are taken.</p>
    ${ids.map((i) => `<div class="panel"><b>${esc(i.name)}</b><span class="hint">Recorded ${esc(C.fmtIst(i.at))} by ${esc(i.by)} · asked: ${esc(i.order.join(" → "))} · phrase “${esc(i.phrase)}”</span>
      ${clips.get(i.personId) ? `<video src="${clips.get(i.personId)}" controls playsinline style="width:100%"></video>` : `<span class="hint">The clip is not on this computer any more (clips are never stored in the case log).</span>`}
      ${i.review ? `<span class="m ${i.review.mark === "match" ? "m--ok" : "m--no"}">${esc(i.review.mark)} · ${esc(i.review.by)}: ${esc(i.review.note)}</span>` : `<input class="inl" data-in="${esc(i.personId)}" placeholder="What you compared (photo ID, phrase)"><span style="display:flex;gap:.4em;flex-wrap:wrap"><button class="dbtn" data-rv="${esc(i.personId)}" data-m="match">Same person, phrase right</button><button class="dbtn dbtn--red" data-rv="${esc(i.personId)}" data-m="no_match">Does not match</button><button class="dbtn" data-rv="${esc(i.personId)}" data-m="redo">Record again</button></span>`}</div>`).join("")}
    <div id="cam"></div><span style="display:flex;gap:.4em;flex-wrap:wrap"><input class="inl" id="idName" placeholder="Applicant's name as on their photo ID" style="flex:1"><button class="dbtn dbtn--solid" id="idRec">Record the check</button></span></div>`;
}
function renderAudit() {
  $("#audit").innerHTML = log.map((e) => `<li>${esc(C.fmtIst(e.at))} · ${esc(e.by)} · ${esc(e.type)}${e.key ? ` ${esc(e.key)}` : ""}${e.type === "fact" ? ` = ${esc(e.value)}` : ""}${e.action ? ` ${esc(e.action)}` : ""}${e.flagId ? ` ${esc(e.flagId)}` : ""}${e.item ? ` ${esc(e.item)} ${esc(e.mark)}` : ""}${e.component ? ` · ${esc(e.component)}` : ""}${e.title ? ` · ${esc(e.title)}` : ""}</li>`).join("");
}

// ---------- identity capture ----------
const WORDS = [["ಹಸಿರು", "green"], ["ಹೊಲ", "field"], ["ನದಿ", "river"], ["ಮಳೆ", "rain"], ["ಬೆಟ್ಟ", "hill"], ["ಏಳು", "seven"], ["ಮೂರು", "three"], ["ಕೆಂಪು", "red"], ["ಆನೆ", "elephant"], ["ಮನೆ", "house"], ["ಹೂವು", "flower"], ["ಒಂಬತ್ತು", "nine"]];
const shuffle = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const CUE = { up: "Look up ⬆ · ಮೇಲೆ ನೋಡಿ", down: "Look down ⬇ · ಕೆಳಗೆ ನೋಡಿ", left: "Turn left ⬅ · ಎಡಕ್ಕೆ ತಿರುಗಿ", right: "Turn right ➡ · ಬಲಕ್ಕೆ ತಿರುಗಿ" };
async function recordIdentity() {
  const name = $("#idName").value.trim(); if (!name) return toast("Type the applicant's name as it is on their photo ID.", true);
  if (!navigator.mediaDevices?.getUserMedia) return toast("No camera here. Identity can only be checked by video, so this stays open.", true);
  let stream; try { stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true }); } catch { return toast("Camera not allowed or not found. Identity stays unchecked.", true); }
  const order = shuffle(["up", "down", "left", "right"]); const ph = shuffle(WORDS).slice(0, 4);
  const phrase = `${ph.map((w) => w[0]).join(" ")} (${ph.map((w) => w[1]).join(" ")})`;
  $("#cam").innerHTML = `<div class="cam"><video autoplay muted playsinline></video><div class="cam__cue" id="cue">Look at the camera · ಕ್ಯಾಮರಾ ನೋಡಿ</div></div>`;
  const v = $("#cam video"); v.srcObject = stream;
  const rec = new MediaRecorder(stream); const chunks = []; rec.ondataavailable = (e) => chunks.push(e.data); rec.start();
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  await wait(2000); for (const d of order) { $("#cue").textContent = CUE[d]; await wait(2500); }
  $("#cue").textContent = `Read aloud · ಜೋರಾಗಿ ಓದಿ: ${ph.map((w) => w[0]).join(" ")}`; await wait(5000);
  rec.stop(); await new Promise((r) => (rec.onstop = r)); stream.getTracks().forEach((t) => t.stop()); $("#cam").innerHTML = "";
  const personId = "p" + Date.now().toString(36); clips.set(personId, URL.createObjectURL(new Blob(chunks, { type: "video/webm" })));
  act({ type: "identity", personId, name, order, phrase });
}

// ---------- events ----------
document.addEventListener("click", async (ev) => {
  const t = ev.target.closest("button, tr[data-row]"); if (!t) return;
  const d = t.dataset;
  if (d.dpdp) await dpdpAct(d.dpdp);
  else if (d.p) { sel = d.p; selField = null; render(); }
  else if (d.row && !ev.target.closest("button")) { selField = d.row; renderViewer(st()); }
  else if (d.a === "approve") act({ type: "field", paperId: sel, key: d.k, action: "approve" });
  else if (d.a === "type") { const f = st().papers[sel].fields[d.k]; const td = t.closest("tr").querySelector(".v");
    td.innerHTML = `<input class="inl" id="ty" value="${esc(f.value ?? "")}" placeholder="Exactly as written on the paper"><button class="dbtn" id="tyOk">Save as typed by me</button>`; $("#ty").focus();
    $("#tyOk").onclick = () => act({ type: "field", paperId: sel, key: d.k, action: "correct", value: $("#ty").value, reason: "read from the paper by a person" }); }
  else if (t.id === "approveAll") { for (const f of Object.values(st().papers[sel].fields)) if (f.status === "suggested") { const e = { type: "field", paperId: sel, key: f.key, action: "approve", by: who(), at: now().toISOString() }; if (!C.refuse(log, e, now())) log.push(e); } save(); render(); }
  else if (d.a === "reject") act({ type: "field", paperId: sel, key: d.k, action: "reject", reason: "not legible or not on the paper" });
  else if (t.id === "nfAdd") act({ type: "field", paperId: sel, key: $("#nfKey").value.trim(), action: "correct", value: $("#nfVal").value, reason: "typed by a person; not read by the machine", label: $("#nfKey").value.trim() });
  else if (d.cite) { sel = d.cite; render(); }
  else if (d.clear) act({ type: "clear", flagId: d.clear, evidence: C.flags(st(), now()).find((f) => f.id === d.clear)?.evidence, reason: document.querySelector(`[data-cr="${CSS.escape(d.clear)}"]`).value });
  else if (d.w) act({ type: "will_mark", item: d.w, mark: d.m, note: document.querySelector(`[data-wn="${d.w}"]`).value.trim() });
  else if (d.rv) act({ type: "identity_review", personId: d.rv, mark: d.m, note: document.querySelector(`[data-in="${CSS.escape(d.rv)}"]`).value.trim() || (d.m === "match" ? "" : "see clip") }) ;
  else if (t.id === "idRec") recordIdentity();
  else if (d.rec) fetchRec(d.rec);
  else if (d.userec) { // A live RTC becomes the case's official copy; every field still waits for a person (R2).
    const r = st().records.find((x) => x.sha256 === d.userec); if (!r?.ocr) return;
    const id = `live-${r.sha256.slice(0, 12)}`; sel = id;
    log.push(C.addPaperEvent({ paperId: id, kind: "official_rtc", title: `${KINDS.official_rtc}: fetched live from Bhoomi (${C.fmtIst(r.fetchedAt)})`, role: "official", file: null, ocr: r.ocr, by: who(), at: now().toISOString(), ref: `Bhoomi Service2, live · SHA-256 ${r.sha256}` }));
    save(); render(); toast("Official RTC added. Approve each field after checking it against the portal.");
  }
  else if (t.id === "ixMic") listen();
  else if (t.id === "ixSave") { const v = $("#ixText").value.trim(); if (!v) return toast("Nothing to record.", true); act({ type: "fact", key: "intakeTranscript", value: v, source: "the family, spoken or typed at the desk" }); }
  else if (t.id === "mgrRun") managerRun();
  else if (t.id === "twoRead") twoReaders();
  else if (d.cs) consentAct(d.cs, d.h);
  else if (t.id === "vSave") { const sales = $("#vSales").value.split("\n").map((l) => l.split(",").map((x) => x.trim())).filter((a) => a.length >= 3 && a[0]).map(([date, extent, ...c]) => ({ date, extent, consideration: c.join("") }));
    act({ type: "fact", key: "valuation", value: { guidancePerAcre: +$("#vGuide").value || null, guidanceSource: $("#vSrc").value.trim() || null, sales }, source: "Kaveri guidance value and EC, typed by the operator" }); }
  else if (t.id === "lenderPdf") { const lw = lastRun?.hops.find((h) => h.job === "lender_writer"); const b = new Blob([lenderPdf(st(), now(), lw?.out.summary || null)], { type: "application/pdf" }); window.open(URL.createObjectURL(b), "_blank"); }
  else if (t.id === "ixUse") { const h = lastRun?.hops.find((x) => x.job === "intake"); if (h) act({ type: "fact", key: "heirsDeclared", value: h.out.heirs, source: "intake draft, checked by the operator" }); }
  else if (t.id === "sayKn") { const h = lastRun?.hops.find((x) => x.job === "law_router"); if (h) sayKn(h.out.kn); }
  else if (t.id === "nkSave") { const h = parseHeirs($("#nkHeirs").value); if (!h.length) return toast("Type at least one family member.", true); act({ type: "fact", key: "heirsDeclared", value: h, source: "family, at the desk" }); }
  else if (d.nk) act({ type: "nk", action: d.nk, ack: $("#nkAck").value.trim() });
  else if (t.id === "fpPdf") { const b = new Blob([filingPdf(st(), now())], { type: "application/pdf" }); window.open(URL.createObjectURL(b), "_blank"); }
  else if (t.id === "trAdd") { const stage = $("#trStage").value, note = $("#trNote").value.trim(); act({ type: "track", stage, ...(stage === "filed" ? { ack: note } : stage === "rejected" ? { reason: note } : { note }) }); }
  else if (d.fact) { const el = document.querySelector(`[data-fq="${d.fact}"]`); const Q = QUESTIONS.find((x) => x.key === d.fact);
    if (!el.value) return toast("Pick an answer. If you don't know, leave it: it stays unknown.", true);
    act({ type: "fact", key: d.fact, value: el.value, source: Q?.source || "operator" }); }
  else if (t.id === "vOrig" || t.id === "vEnh" || t.id === "vRaw") { view = t.id === "vEnh" ? "enh" : t.id === "vRaw" ? "raw" : "orig"; renderViewer(st()); }
  else if (t.id === "later") { hoursLater = hoursLater ? 0 : C.TTL_HOURS + 1; render(); }
  else if (t.id === "recheck" && !busy) { busy = true; const c = INDEX.find((x) => x.key === key); await addPaper({ paperId: c.later.id, kind: c.later.kind, title: c.later.title + " (re-check)", role: "official", file: c.later.file, ref: "Bhoomi RTC (simulated), re-check", signals: false }); busy = false; sel = c.later.id; progress(""); render(); }
  else if (t.id === "explain") { const open = C.flags(st(), now()).filter((f) => !f.cleared); $("#explainOut").innerHTML = `<p class="progress">Asking the explainer…</p>`;
    const r = await agent("explainer", { flags: open.map((f) => ({ title: f.title, fix: f.fix })) }); log.push({ type: "agent", job: "explainer", component: r.component, out: r.out, by: "agent:explainer", at: now().toISOString() }); save();
    $("#explainOut").innerHTML = `<p lang="kn" style="font-size:1.15em">${esc(r.out.kn)}</p><p>${esc(r.out.en)}</p><p class="hint">${esc(r.component)} · a draft for you to read first; it adds no facts.</p>`; renderAudit(); }
  else if (t.id === "pdfBtn") { const b = new Blob([reportPdf(st(), now())], { type: "application/pdf" }); window.open(URL.createObjectURL(b), "_blank"); }
  else if (t.id === "stBtn") selfTestDialog();
  else if (t.id === "dlgClose") $("#dlg").close();
});
$("#casePick").addEventListener("change", async (e) => { if (e.target.value === "__reset") { await drop(key); e.target.value = key; return openCase(key); } if (e.target.value === "__new") { key = "new-" + Date.now().toString(36); log = [{ type: "open", caseId: key, real: true, at: now().toISOString(), by: who() }]; sel = null; images.clear(); await save(); render(); noticeDialog(); return; } openCase(e.target.value); });
$("#addFile").addEventListener("change", async (e) => {
  const f = e.target.files[0]; if (!f) return; const role = $("#addRole").value; const kind = $("#addKind").value;
  const no = dpdpRefuse(st(), { type: "paper" }); if (no) { toast(no, true); e.target.value = ""; return; }
  if (role === "official" && !$("#addRef").value.trim()) { toast("Write the portal reference for the official copy.", true); e.target.value = ""; return; }
  const bytes = new Uint8Array(await f.arrayBuffer());
  const file = await new Promise((r) => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(f); });
  const id = "u" + Date.now().toString(36);
  // A photo of a family paper is straightened before it is read; an official copy is read as the portal gave it.
  let st8 = null; if (role !== "official" && /^data:image\/(jpe?g|png|webp)/.test(file)) { progress("Straightening the photo (page corners, then text tilt)…"); try { st8 = await straighten(file); } catch (err) { st8 = { file: null, note: `not straightened (${err.message})` }; } }
  await addPaper({ paperId: id, kind: role === "official" ? "official_rtc" : kind, title: (role === "official" ? KINDS.official_rtc : KINDS[kind]) + ` (${f.name.slice(0, 30)})`, role, file: st8?.file || file, ref: $("#addRef").value.trim() || null, bytes,
    original: st8?.file ? file : null, clean: st8?.note || null });
  if (st8) toast(`Photo: ${st8.note}.`);
  sel = id; progress(""); render(); e.target.value = "";
});
$("#who").addEventListener("change", render);

async function selfTestDialog() {
  const [{ selfTest }, ocrMap] = await Promise.all([import("../core/selftest.mjs"), fetch("data/ocr.json").then((r) => r.json())]);
  const r = selfTest(ocrMap);
  $("#dlgBody").innerHTML = `<h2 style="font-size:1.8em;margin-bottom:.4em">${r.pass ? "Self-test passed" : "Self-test FAILED"}</h2><p class="hint">Every demo case replayed through the same rules as this desk, with the OCR exactly as Tesseract read the synthetic papers, and scripted actions by an operator and a second reviewer. ${r.results.length} checks in ${r.ms} ms, in this browser.</p><ol>${r.results.map((x) => `<li class="${x.pass ? "pass" : "fail"}">${x.pass ? "PASS" : "FAIL"} [${esc(x.case)}] ${esc(x.name)}</li>`).join("")}</ol>`;
  $("#dlg").showModal();
}
function toast(msg, bad) { const t = document.createElement("div"); t.className = "toast" + (bad ? " toast--no" : ""); t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), 4200); }
function progress(msg) { const p = $("#prog"); if (p) p.textContent = msg; else if (msg) { $("#vImg").innerHTML = `<p class="progress" style="padding:1em" id="prog">${esc(msg)}</p>`; } }

// ---------- boot ----------
(async () => {
  health();
  INDEX = await fetch("papers/index.json").then((r) => r.json());
  $("#addKind").innerHTML = Object.entries(KINDS).filter(([k]) => k !== "official_rtc").map(([k, t]) => `<option value="${k}">${esc(t)}</option>`).join("");
  $("#casePick").innerHTML = INDEX.map((c) => `<option value="${c.key}">${esc(c.label)}</option>`).join("") + `<option value="__new">New case: upload papers</option><option value="__reset">Start this case again</option>`;
  const want = new URLSearchParams(location.search).get("case") || INDEX[0].key; $("#casePick").value = want;
  await openCase(want);
})();
