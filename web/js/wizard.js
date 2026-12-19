// Vamsha café desk: one step at a time. Rules live in core/wizard.mjs; records and agents go through the server's
// /api/records/:kind and /api/agent/:job routes (Lyzr when the server has a key, a labelled local agent otherwise).
// Cases stay in this browser (localStorage) under the worker's area.
import { shares, verdict, heirsOf, REL, TRACK, PROBLEMS, visibleQs } from "../core/wizard.mjs";
import { localAgent } from "../core/agents.mjs";

const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const uid = () => Math.random().toString(36).slice(2, 9);
const LS = { worker: "vamsha.worker", cases: "vamsha.cases", onboarded: "vamsha.onboarded" };
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };

let worker = load(LS.worker, null);
let cases = load(LS.cases, []);
let cur = null; // open case id
let step = "start";
const saveCases = () => localStorage.setItem(LS.cases, JSON.stringify(cases));
const C = () => cases.find((c) => c.id === cur);

// ---------- government portals ----------
const GOV = {
  bhoomi: { ab: "BH", name: "Bhoomi RTC", kn: "ಭೂಮಿ ಪಹಣಿ", url: "https://landrecords.karnataka.gov.in/Service2/", live: true, does: "Owner of a survey number" },
  echawadi: { ab: "EC", name: "e-Chawadi", kn: "ಇ-ಚಾವಡಿ", url: "https://rdservices.karnataka.gov.in/echawadi/", live: true, does: "Court cases and pending changes in the village" },
  mutation: { ab: "MR", name: "Bhoomi mutation", kn: "ಮ್ಯುಟೇಶನ್", url: "https://landrecords.karnataka.gov.in/Service11/", does: "Mutation extract and status" },
  rccms: { ab: "RC", name: "Revenue courts", kn: "ಕಂದಾಯ ನ್ಯಾಯಾಲಯ", url: "https://rccms.karnataka.gov.in/rccms/", does: "Tahsildar / AC / DC cases" },
  sevasindhu: { ab: "SS", name: "Seva Sindhu · e-Janma", kn: "ಸೇವಾ ಸಿಂಧು", url: "https://sevasindhu.karnataka.gov.in/", does: "Death certificate download" },
  nadakacheri: { ab: "NK", name: "Nadakacheri", kn: "ನಾಡಕಚೇರಿ", url: "https://nadakacheri.karnataka.gov.in/", does: "Family tree certificate" },
  kaveri: { ab: "KV", name: "Kaveri Online", kn: "ಕಾವೇರಿ", url: "https://kaverionline.karnataka.gov.in/", does: "EC, registered will or sale" },
  ecourts: { ab: "CO", name: "e-Courts", kn: "ಇ-ನ್ಯಾಯಾಲಯ", url: "https://services.ecourts.gov.in/", does: "Civil court case status" },
  kslsa: { ab: "LA", name: "Free legal aid", kn: "ಉಚಿತ ಕಾನೂನು ನೆರವು", url: "https://kslsa.kar.nic.in/", does: "DLSA lawyer for disputes" },
  digilocker: { ab: "DL", name: "DigiLocker", kn: "ಡಿಜಿಲಾಕರ್", url: "https://www.digilocker.gov.in/", does: "Family's issued papers" },
};

// ---------- hand-drawn icons (one stroke family) ----------
const I = {
  plus: '<path d="M12 5v14M5 12h14"/>',
  start: '<circle cx="12" cy="8" r="3.2"/><path d="M5.5 19c.8-3.6 3.4-5.4 6.5-5.4s5.7 1.8 6.5 5.4"/>',
  land: '<path d="M3 17l5-9 4 5 3-3 6 7z"/><path d="M3 20h18"/>',
  death: '<path d="M12 3c2 3 3 4.6 3 6.6a3 3 0 0 1-6 0C9 7.6 10 6 12 3z"/><path d="M7 20h10M9 20c0-3 1.2-5 3-5s3 2 3 5"/>',
  will: '<path d="M7 3h8l3 3v15H7z"/><path d="M10 9h5M10 12h5"/><circle cx="12.5" cy="17" r="2"/>',
  family: '<circle cx="12" cy="5.5" r="2"/><circle cx="6" cy="18" r="2"/><circle cx="12" cy="18" r="2"/><circle cx="18" cy="18" r="2"/><path d="M12 7.5v6M6 16v-2.5h12V16"/>',
  papers: '<path d="M8 15l3 3 6-7"/><rect x="4" y="3" width="16" height="18" rx="2"/>',
  result: '<circle cx="12" cy="10" r="6"/><path d="M9 15l-2 6 5-2 5 2-2-6"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M6 11a6 6 0 0 0 12 0M12 17v4"/>',
  out: '<path d="M14 4h6v6M20 4l-9 9M18 14v5H5V6h5"/>',
  print: '<path d="M7 9V3h10v6M7 17H4v-7h16v7h-3"/><rect x="7" y="14" width="10" height="7"/>',
  died: '<path d="M12 3c2 3 3 4.6 3 6.6a3 3 0 0 1-6 0C9 7.6 10 6 12 3z"/><path d="M4 21h16M8 21v-5h8v5"/>',
  sold: '<path d="M3 12l9-8 9 8"/><path d="M6 10v10h12V10"/><path d="M10 15h4M12 13v4"/>',
  gift: '<rect x="4" y="9" width="16" height="11" rx="1.5"/><path d="M4 13h16M12 9v11"/><path d="M12 9c-2-4-6-4-6-1.5S10 9 12 9zM12 9c2-4 6-4 6-1.5S14 9 12 9z"/>',
  partition: '<rect x="3" y="4" width="18" height="16" rx="1.5"/><path d="M12 4v16M3 12h9"/>',
  correction: '<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 7l3 3"/>',
  stuck: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2"/>',
  check: '<path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
  dispute: '<path d="M4 7h7M4 7l-1.5 5a2.5 2.5 0 0 0 5 0zM13 7h7M20 7l-1.5 5a2.5 2.5 0 0 0 5 0z" transform="translate(-1 0)"/><path d="M12 4v16M8 20h8"/>',
  live: '<circle cx="12" cy="12" r="3"/><path d="M6.3 6.3a8 8 0 0 0 0 11.4M17.7 6.3a8 8 0 0 1 0 11.4"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  ok: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', warn: '<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17v.5"/>', stop: '<circle cx="12" cy="12" r="9"/><path d="M7 7l10 10"/>',
};
const ic = (k, s = 22) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[k]}</svg>`;

// ---------- the crew: blobs with eyes, a laptop while working ----------
const CREW = [
  { id: "bhoo", name: "Land checker", job: "reads the land record and court cases from Bhoomi and e-Chawadi", col: "oklch(0.80 0.12 145)", seed: 11 },
  { id: "kivi", name: "Family listener", job: "turns what the family says into the family list", col: "oklch(0.86 0.10 128)", seed: 23 },
  { id: "daari", name: "Case planner", job: "works out the next steps for this family", col: "oklch(0.74 0.10 165)", seed: 37 },
  { id: "sandesha", name: "Message writer", job: "writes notes for the heirs and the family", col: "oklch(0.83 0.08 185)", seed: 53 },
];
function blobPath(seed) {
  let s = seed; const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const n = 7, pts = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 - Math.PI / 2, rad = 25 + r() * 9; pts.push([40 + Math.cos(a) * rad * 1.08, 44 + Math.sin(a) * rad * (0.92 + r() * 0.1)]); }
  const P = (i) => pts[(i + n) % n]; const f = (p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
  let d = `M${f(P(0))}`;
  for (let i = 0; i < n; i++) { const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
    d += `C${f([p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6])} ${f([p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6])} ${f(p2)}`; }
  return d + "Z";
}
function drawCrew() {
  $("#crew").innerHTML = CREW.map((a) => `
  <div class="agent" id="ag-${a.id}" tabindex="0" aria-label="${a.name} ${a.job}">
    <div class="agent__bubble"><b>${a.name}</b><br>${a.job[0].toUpperCase() + a.job.slice(1)}.</div>
    <svg viewBox="0 0 80 84" aria-hidden="true">
      <g class="agent__body">
        <path d="${blobPath(a.seed)}" fill="${a.col}"/>
        <path d="${blobPath(a.seed)}" fill="url(#sheen)" opacity=".5"/>
        <g class="agent__eyes">
          <circle cx="31" cy="36" r="7.5" fill="#fff"/><circle cx="49" cy="36" r="7.5" fill="#fff"/>
          <g class="agent__pupil"><circle cx="31" cy="36" r="3.4" fill="#1d2a22"/><circle cx="49" cy="36" r="3.4" fill="#1d2a22"/><circle cx="32.2" cy="34.6" r="1" fill="#fff"/><circle cx="50.2" cy="34.6" r="1" fill="#fff"/></g>
        </g>
      </g>
      <g class="agent__laptop">
        <ellipse cx="40" cy="47" rx="18" ry="6" fill="#cfe9ff" class="agent__screen" opacity=".35"/>
        <rect x="21" y="52" width="38" height="23" rx="3" fill="#2e3a33"/>
        <circle cx="40" cy="63" r="2.2" fill="#a9b8ae"/>
        <rect x="15" y="74.5" width="50" height="4" rx="2" fill="#56655b"/>
        <ellipse cx="19" cy="73" rx="4.5" ry="3" fill="${a.col}"/><ellipse cx="61" cy="73" rx="4.5" ry="3" fill="${a.col}"/>
      </g>
    </svg>
    <span class="agent__name">${a.name}</span><span class="agent__tag" hidden></span>
  </div>`).join("") + `<svg width="0" height="0" style="position:absolute"><defs><radialGradient id="sheen" cx=".35" cy=".25" r=".7"><stop offset="0" stop-color="#fff" stop-opacity=".7"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/></radialGradient></defs></svg>`;
  for (const a of CREW) { const el = $(`#ag-${a.id}`); el.addEventListener("mouseenter", () => el.classList.add("talk")); el.addEventListener("mouseleave", () => { if (!el.classList.contains("working")) el.classList.remove("talk"); }); }
}
const timers = {};
function agentSay(id, text, { working = false, tag = null, hold = 5000 } = {}) {
  const el = $(`#ag-${id}`); if (!el) return;
  clearTimeout(timers[id]);
  el.classList.toggle("working", working); el.classList.add("talk");
  $(".agent__bubble", el).textContent = text;
  const t = $(".agent__tag", el); t.hidden = !tag; t.textContent = tag || "";
  if (!working) timers[id] = setTimeout(() => el.classList.remove("talk"), hold);
}
addEventListener("pointermove", (e) => {
  for (const a of CREW) { const el = $(`#ag-${a.id}`); if (!el) continue; const p = $(".agent__pupil", el);
    if (el.classList.contains("working")) { p.style.transform = "translate(0px, 2.6px)"; continue; }
    const r = el.getBoundingClientRect(); const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height * 0.4); const m = Math.hypot(dx, dy) || 1;
    p.style.transform = `translate(${(dx / m * 2.6).toFixed(2)}px, ${(dy / m * 2.6).toFixed(2)}px)`; }
});

// ---------- server calls ----------
let server = null; // null = unknown, false = static (no server), {agents}
async function health() { if (server !== null) return server; try { const r = await fetch("api/health"); server = r.ok ? await r.json() : false; } catch { server = false; } return server; }
async function api(path, body) { const r = await fetch(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }); const j = await r.json(); if (!r.ok) throw new Error(j.error || r.status); return j; }
async function agent(job, input, who, says) {
  agentSay(who, says, { working: true });
  const h = await health(); let res;
  if (h) { try { res = await api(`api/agent/${job}`, { input, caseId: cur }); } catch {} }
  if (!res) res = { out: localAgent(job, input), component: "local (no server)", fallback: true };
  await new Promise((r) => setTimeout(r, 500));
  agentSay(who, "Ready. Have a look.", { tag: res.fallback ? "basic" : "AI" });
  return res;
}

// ---------- case model ----------
function newCase(seed = {}) {
  const c = { id: `V-${new Date().toISOString().slice(2, 10).replace(/-/g, "")}-${uid().slice(0, 4).toUpperCase()}`, created: Date.now(), area: areaKey(),
    applicant: {}, consent: false, land: { district: worker?.district || "", taluk: worker?.taluk || "", hobli: worker?.hobli || "", village: worker?.village || "" },
    deceased: {}, will: {}, family: { members: [], asked: {} }, papers: {}, gov: {}, track: {}, ...seed };
  cases.unshift(c); saveCases(); return c;
}
const areaKey = () => worker ? `${worker.district}/${worker.taluk}/${worker.hobli || ""}`.toLowerCase() : "";
function setPath(obj, path, v) { const ks = path.split("."); let o = obj; for (const k of ks.slice(0, -1)) o = o[k] ??= {}; o[ks.at(-1)] = v; }
function getPath(obj, path) { return path.split(".").reduce((o, k) => o?.[k], obj); }
function touch() { const c = C(); if (c) { c.updated = Date.now(); saveCases(); } }

// A sample family to practise on (fictional names, test RTC).
function exampleCase() {
  const s = uid, a = s(), b = s(), d = s(), p = s();
  return newCase({ sample: true, applicant: { name: "Mahesh R.", phone: "90000 00000", relation: "son" }, consent: true,
    land: { district: worker?.district || "Chitradurga", taluk: worker?.taluk || "Holalkere", hobli: worker?.hobli || "", village: "Basavapura", survey: "6",
      owners: [{ name: "RAMAPPA BIN KARIYAPPA", extent: "2.10.00", category: "Raitha" }, { name: "SIDDAPPA BIN HANUMAPPA", extent: "1.05.00", category: "Raitha" }],
      source: "test", ownerIndex: 0, ownerMatch: "yes", courtCase: "no", flags: {}, fetchedAt: new Date().toISOString() },
    deceased: { name: "RAMAPPA BIN KARIYAPPA", sex: "male", law: "hindu", religion: "Hindu", dod: "2025-08-14", deathCert: "yes" },
    gov: { deathCertNo: "D-2025-0000 (sample)" },
    will: { has: "no" },
    family: { landType: "self", asked: { daughters: true, mother: true, predeceased: true }, members: [
      { id: s(), rel: "spouse", name: "Gowramma", age: "62", alive: true },
      { id: a, rel: "son", name: "Mahesh", age: "40", alive: true },
      { id: b, rel: "son", name: "Suresh", age: "36", alive: true },
      { id: d, rel: "daughter", name: "Lakshmi", age: "34", alive: true, outside: true },
      { id: p, rel: "son", name: "Prakash", age: "", alive: false },
      { id: s(), rel: "childSpouse", name: "Shobha", age: "33", alive: true, parentId: p },
      { id: s(), rel: "grandchild", name: "Anu", age: "9", alive: true, parentId: p },
      { id: s(), rel: "mother", name: "Kariyamma", alive: false },
    ] },
    papers: { tree: "no" } });
}

// ---------- views ----------
const stepsFor = (c) => (!c?.problem || c.problem === "died") ? STEPS : [STEPS[0], STEPS[1], { k: "details", en: PROBLEMS[c.problem].en.split(",")[0].split(":")[0], kn: "ವಿವರ", icon: c.problem }, STEPS.at(-1)];
const STEPS = [
  { k: "start", en: "Family", kn: "ಸಂಪರ್ಕ", icon: "start" },
  { k: "land", en: "Land", kn: "ಜಮೀನು", icon: "land" },
  { k: "death", en: "Who died", kn: "ಮೃತರು", icon: "death" },
  { k: "will", en: "Will", kn: "ಉಯಿಲು", icon: "will" },
  { k: "family", en: "Family tree", kn: "ವಂಶವೃಕ್ಷ", icon: "family" },
  { k: "papers", en: "Heirs agree", kn: "ಒಪ್ಪಿಗೆ", icon: "papers" },
  { k: "result", en: "Result", kn: "ಫಲಿತಾಂಶ", icon: "result" },
];
const pick = (path, opts, cls = "") => { const v = getPath(C(), path); return `<div class="pick ${cls}">${opts.map(([val, en, kn]) => `<button type="button" class="${String(v) === String(val) ? "on" : ""}" data-pick="${path}" data-v="${esc(val)}">${en}${kn ? `<span class="kn">${kn}</span>` : ""}</button>`).join("")}</div>`; };
const field = (path, label, { type = "text", ph = "", r = false } = {}) => `<label><span class="fl">${label}</span><input type="${type}" data-f="${path}" ${r ? "data-r" : ""} value="${esc(getPath(C(), path) ?? "")}" placeholder="${esc(ph)}"></label>`;
const govCard = (key, ask, path, ph = "") => { const g = GOV[key]; return `<div class="gov"><div class="gov__ic">${g.ab}</div><div class="gov__t"><b>${g.name} <span class="kn" style="display:inline">${g.kn}</span></b>${ask}${path ? `<input type="text" data-f="${path}" value="${esc(getPath(C(), path) ?? "")}" placeholder="${esc(ph)}">` : ""}</div><a class="btn btn--v btn--sm" href="${g.url}" target="_blank" rel="noopener">${ic("out", 16)} Open</a></div>`; };
const nav = (prev, next, nextLabel = "Next") => `<div class="nav">${prev ? `<button class="btn" data-go="${prev}">Back</button>` : "<span></span>"}${next ? `<button class="btn btn--go" data-go="${next}">${nextLabel}</button>` : ""}</div>`;
const note = (kind, title, body = "") => `<div class="note note--${kind}"><b>${title}</b>${body ? `<div>${body}</div>` : ""}</div>`;
const relName = (m) => m.name || REL[m.rel]?.en || "—";

function render() {
  $("#who").innerHTML = worker ? `${esc(worker.name)} · ${esc(worker.taluk)}${worker.hobli ? `, ${esc(worker.hobli)}` : ""}` : "Set your area";
  if (!localStorage.getItem(LS.onboarded)) return onboarding();
  if (!worker) return profileModal(true);
  if (!cur) return home();
  caseView();
}

function home() {
  const mine = cases.filter((c) => c.area === areaKey());
  $("#view").innerHTML = `
  <div class="hero">
    <div><h1>Who walked in today?</h1><p class="lead">ಇಂದು ಯಾವ ಕುಟುಂಬ ಬಂದಿದೆ?</p></div>
    <div class="row" style="flex:0 0 auto;gap:10px"><button class="big big--ghost" data-act="example">Practise with a sample</button><button class="big" data-act="new">${ic("plus")} New family</button></div>
  </div>
  ${mine.length ? `<div class="cases">${mine.map((c) => { const v = verdict(c); return `<button class="ccard" data-open="${c.id}">
      <span class="row" style="gap:8px;align-items:center;flex:none"><span class="dot lv-${v.level}"></span><span class="tiny muted">${c.id}${c.sample ? " · sample" : ""}</span></span>
      <b>${esc(c.deceased.name || c.applicant.name || "New family")}</b>
      <span class="muted tiny">${esc([c.land.village, c.land.survey && `Sy. ${c.land.survey}`].filter(Boolean).join(" · ") || "Land not added")}</span>
      <span class="tiny">${esc(v.headline)}</span></button>`; }).join("")}</div>`
    : `<div class="empty">No families yet in ${esc(worker.taluk)}. Start with <b>New family</b>.</div>`}
  <div class="sect"><h2>Government portals</h2><span class="muted tiny">Green ones Vamsha reads for you.</span></div>
  <div class="portals">${Object.values(GOV).map((g) => `<a class="portal ${g.live ? "portal--live" : ""}" href="${g.url}" target="_blank" rel="noopener"><span class="portal__ic">${g.ab}</span><span><b>${g.name}</b><span>${g.does}</span></span></a>`).join("")}</div>`;
}

function caseView() {
  const c = C(); const v = verdict(c);
  const state = (k) => { const its = v.items.filter((x) => x.where === k); if (its.some((x) => x.level === "red" || x.level === "stop")) return "bad"; if (its.length) return "warn"; return "done"; };
  const ST = stepsFor(c); if (!ST.some((s) => s.k === step)) step = ST[0].k;
  const i = ST.findIndex((s) => s.k === step); const P = PROBLEMS[c.problem];
  $("#view").innerHTML = `
  <div class="casehead"><button class="back" data-act="home">← My cases</button><span class="tiny muted">${c.id}${c.sample ? " · sample family" : ""}</span>${P ? `<button class="usecase" data-act="repick">${ic(c.problem, 18)} ${esc(P.en)} <span class="muted">· change</span></button>` : `<button class="usecase usecase--none" data-act="repick">Pick what brought them in</button>`}</div>
  <div class="case">
    <nav class="steps" aria-label="Steps">${ST.map((s, n) => `<button class="step ${s.k === step ? "on" : ""} ${s.k !== step && s.k !== "result" && n < ST.length ? (c.seen?.[s.k] ? state(s.k) : "") : ""}" data-go="${s.k}"><span class="step__n">${n + 1}</span><span>${s.en}<span class="kn">${s.kn}</span></span></button>`).join("")}</nav>
    <section id="stepBody">${VIEWS[step](c, v, i)}</section>
  </div>`;
  c.seen = { ...(c.seen || {}), [step]: true }; saveCases();
  if (step === "result") autoPlan(c, v);
}

const VIEWS = {
  details: (c) => { const P = PROBLEMS[c.problem]; const a = c.answers || {};
    const qs = visibleQs(c.problem, a).map((q) => q.input
      ? `<div class="q">${q.portal && GOV[q.portal] ? govCard(q.portal, q.input, `answers.${q.k}`, q.input) : `<div class="row">${field(`answers.${q.k}`, q.input)}</div>`}</div>`
      : `<div class="q"><span class="ql">${esc(q.q)} <span class="kn" style="display:inline">${esc(q.kn || "")}</span></span>${pick(`answers.${q.k}`, q.opts)}${q.portal && GOV[q.portal] && a[q.k] && a[q.k] !== "yes" && a[q.k] !== "clean" ? govCard(q.portal, "Check it on the portal.", null) : ""}</div>`).join("");
    return `<div class="card"><h1>${ic(c.problem, 30)} ${esc(P.en)}</h1><p class="lead">${esc(P.kn)}</p>
    ${c.problem === "dispute" ? note("warn", "A dispute goes to a lawyer or free legal aid", "Vamsha does not decide who owns land. Note the facts, then refer.") + govCard("kslsa", "Free legal aid for the family.", null) : ""}
    ${qs}${nav("land", "result", "See result")}</div>`; },
  start: (c) => `<div class="card">
    <h1>Who came in?</h1><p class="lead">The person asking for help. ಸಹಾಯ ಕೇಳುತ್ತಿರುವವರು.</p>
    <div class="row">${field("applicant.name", "Name · ಹೆಸರು", { ph: "e.g. Mahesh R." })}${field("applicant.phone", "Phone · ಫೋನ್", { type: "tel", ph: "10 digits" })}</div>
    <div class="q"><span class="ql">${!c.problem || c.problem === "died" ? "They are the dead person's…" : "They are the land owner's…"}</span>${pick("applicant.relation", [["son", "Son", "ಮಗ"], ["daughter", "Daughter", "ಮಗಳು"], ["spouse", "Wife / Husband", "ಹೆಂಡತಿ / ಗಂಡ"], ["other", "Other", "ಇತರೆ"]])}</div>
    <div class="q"><label class="ask"><input type="checkbox" data-check="consent" ${c.consent ? "checked" : ""}><span>I read this to them and they agree: <i>“Your papers are used only for this case, seen by the café and the government office, and deleted after 90 days.”</i><span class="kn">ನಿಮ್ಮ ದಾಖಲೆಗಳು ಈ ಪ್ರಕರಣಕ್ಕೆ ಮಾತ್ರ; 90 ದಿನಗಳ ನಂತರ ಅಳಿಸಲಾಗುತ್ತದೆ.</span></span></label></div>
    ${nav(null, "land")}</div>`,

  land: (c) => { const L = c.land;
    const owners = L.owners?.length ? `<div class="q"><span class="ql">Which owner died? <span class="kn" style="display:inline">ಯಾರು ತೀರಿಕೊಂಡರು?</span></span>
      <div class="owners">${L.owners.map((o, n) => `<button class="owner ${L.ownerMatch === "yes" && L.ownerIndex === n ? "on" : ""}" data-owner="${n}"><span><b>${esc(o.name)}</b><span class="kn">${esc([o.extent && `${o.extent} acres`, o.category].filter(Boolean).join(" · "))}</span></span>${L.ownerMatch === "yes" && L.ownerIndex === n ? ic("ok") : ""}</button>`).join("")}</div>
      ${pick("land.ownerMatch", [["ancestor", "Grandparent is on it", "ಅಜ್ಜ/ಅಜ್ಜಿ ಹೆಸರು"], ["other", "None of them", "ಯಾರೂ ಅಲ್ಲ"]], "pick--sm")}
      <p class="stamp">${L.source === "live" ? `Official copy · Bhoomi · fetched ${new Date(L.fetchedAt).toLocaleString()} · ${esc(L.sha?.slice(0, 12) || "")}` : L.source === "test" ? "Test RTC · sample data, not a real record" : "Typed from the family's copy · not official"}</p>
      ${L.flags?.courtStay ? note("bad", "RTC shows a court stay") : ""}${L.flags?.ongoingMutation ? note("warn", "A mutation is already pending on this land") : ""}${L.flags?.govRestriction ? note("warn", "RTC shows a government restriction") : ""}
      </div>
      <div class="q"><span class="ql">Any court case on this land? <span class="kn" style="display:inline">ನ್ಯಾಯಾಲಯ ಪ್ರಕರಣ?</span></span>
        ${L.court ? (L.court.status === "loading" ? `<p class="tiny"><span class="live-dot"></span> Fetching live data from e-Chawadi…</p>` : `<p class="tiny ${L.court.status === "fetched" ? "" : "muted"}">e-Chawadi: ${esc(L.court.status === "fetched" ? L.court.summary : `could not check (${L.court.reason})`)}${L.court.status === "fetched" && L.court.from ? ` · <span class="muted">${esc(L.court.from)}</span>` : ""}</p>`) : ""}
        ${pick("land.courtCase", [["no", "No", "ಇಲ್ಲ"], ["yes", "Yes", "ಹೌದು"]])}
        ${govCard("rccms", "Check revenue court cases if e-Chawadi could not.", null)}</div>` : "";
    return `<div class="card">
    <h1>Which land?</h1><p class="lead">Survey number from any old paper. ಸರ್ವೆ ನಂಬರ್.</p>
    <div class="row">${field("land.district", "District")}${field("land.taluk", "Taluk")}${field("land.hobli", "Hobli")}${field("land.village", "Village")}</div>
    <div class="row" style="margin-top:12px;align-items:end">${field("land.survey", "Survey no. · ಸರ್ವೆ ನಂ.", { ph: "e.g. 6" })}<div style="flex:0 0 auto"><button class="btn btn--go" data-act="fetchRtc">${ic("land", 18)} Get RTC from Bhoomi</button></div></div>
    <div id="rtcMsg">${L.fetchMsg ? note(L.fetchMsg.kind, L.fetchMsg.title, L.fetchMsg.body) : ""}</div>
    ${L.choices?.length ? `<div class="choices">${L.choices.map((ch) => `<button data-choice="${esc(ch)}">${esc(ch)}</button>`).join("")}</div>` : ""}
    <p class="tiny muted" style="margin-top:12px">Portal not answering? <button class="link" data-act="typeOwner">Type the owner from their copy</button> · <button class="link" data-act="testRtc">Use a test RTC</button></p>
    ${owners}
    ${nav("start", c.problem && c.problem !== "died" ? "details" : "death")}</div>`; },

  death: (c) => { const d = c.deceased; return `<div class="card">
    <h1>Who died?</h1><p class="lead">ತೀರಿಕೊಂಡವರ ವಿವರ.</p>
    <div class="row">${field("deceased.name", "Name as on the RTC")}${field("deceased.dod", "Date of death", { type: "date" })}</div>
    <div class="q"><span class="ql">Man or woman</span>${pick("deceased.sex", [["male", "Man", "ಗಂಡು"], ["female", "Woman", "ಹೆಣ್ಣು"]])}</div>
    <div class="q"><span class="ql">Religion <span class="kn" style="display:inline">ಧರ್ಮ</span></span>${pick("deceased.religion", [["Hindu", "Hindu"], ["Jain", "Jain"], ["Sikh", "Sikh"], ["Buddhist", "Buddhist"], ["Muslim", "Muslim"], ["Christian", "Christian"], ["Other", "Other"]], "pick--sm")}
      ${d.law && d.law !== "hindu" ? note("warn", "Different succession law", "Vamsha won't work out shares. Send them to free legal aid for the heir list.") : ""}</div>
    <div class="q"><span class="ql">Death certificate <span class="kn" style="display:inline">ಮರಣ ಪ್ರಮಾಣಪತ್ರ</span></span>${pick("deceased.deathCert", [["yes", "They have it", "ಇದೆ"], ["lost", "Lost", "ಕಳೆದುಹೋಗಿದೆ"], ["no", "Never registered", "ನೋಂದಾಯಿಸಿಲ್ಲ"]])}
      ${d.deathCert === "no" ? note("warn", "Register the death late at the taluk office", "Hospital papers or a panchayat letter as proof.") : ""}
      ${govCard("sevasindhu", d.deathCert === "lost" ? "Download it again with the family's phone OTP." : "Check or download it with the family's phone OTP. Write the certificate number.", "gov.deathCertNo", "Certificate / registration no.")}</div>
    ${nav("land", "will")}</div>`; },

  will: (c) => { const w = c.will; return `<div class="card">
    <h1>Did they leave a will?</h1><p class="lead">ಉಯಿಲು ಬರೆದಿದ್ದಾರೆಯೇ?</p>
    ${pick("will.has", [["no", "No will", "ಇಲ್ಲ"], ["yes", "Yes, a will", "ಹೌದು"], ["unknown", "Not sure", "ಗೊತ್ತಿಲ್ಲ"]])}
    ${w.has === "no" ? note("ok", "No will: the law decides the shares", "Every heir writes “no will” in the family statement.") : ""}
    ${w.has === "unknown" ? note("warn", "Check if a will was registered", "If it was, the Sub-Registrar has it. Otherwise heirs declare “no will”.") + govCard("kaveri", "Search registered documents for the land or the person.", "gov.willSearch", "What you found") : ""}
    ${w.has === "yes" ? `
      <div class="q"><span class="ql">Is it registered?</span>${pick("will.registered", [["yes", "Registered", "ನೋಂದಾಯಿತ"], ["no", "Not registered", "ನೋಂದಾಯಿಸಿಲ್ಲ"]])}${w.registered === "yes" ? govCard("kaveri", "Find it by document number.", "gov.willDocNo", "Document no.") : ""}</div>
      <div class="q"><span class="ql">Does every heir accept it?</span>${pick("will.accepted", [["all", "All accept", "ಎಲ್ಲರೂ ಒಪ್ಪುತ್ತಾರೆ"], ["contested", "Someone objects", "ಆಕ್ಷೇಪ ಇದೆ"]])}
        ${w.accepted === "contested" ? note("bad", "A disputed will goes to the civil court", "Vamsha takes no side. Give them free legal aid.") + govCard("kslsa", "Free lawyer from the District Legal Services Authority.", null) : ""}</div>
      <div class="q"><span class="ql">What the will gives, exactly as written</span>
        <div class="people">${(w.beneficiaries || []).map((b, n) => `<div class="person" style="grid-template-columns:1fr 1.4fr 36px"><input type="text" data-wb="${n}" data-k="name" value="${esc(b.name)}" placeholder="Name"><input type="text" data-wb="${n}" data-k="gets" value="${esc(b.gets)}" placeholder="What it gives (copy the words)"><button class="x" data-act="delWb" data-n="${n}" aria-label="Remove">×</button></div>`).join("")}</div>
        <button class="btn btn--sm" style="margin-top:10px" data-act="addWb">${ic("plus", 16)} Add person</button></div>` : ""}
    ${nav("death", "family")}</div>`; },

  family: (c) => { const f = c.family, d = c.deceased; const ms = f.members;
    const dead = ms.filter((m) => (m.rel === "son" || m.rel === "daughter") && m.alive === false);
    const row = (m) => `<div class="person ${m.alive === false ? "dead" : ""} ${m.parentId ? "sub" : ""}">
      <input type="text" data-m="${m.id}" data-k="name" value="${esc(m.name)}" placeholder="Name">
      <select data-m="${m.id}" data-k="rel">${Object.entries(REL).map(([k, r]) => `<option value="${k}" ${m.rel === k ? "selected" : ""}>${r.en.replace(" (child of a son/daughter who died)", "")}</option>`).join("")}</select>
      <input type="number" data-m="${m.id}" data-k="age" value="${esc(m.age)}" placeholder="Age" min="0" max="120">
      <select data-m="${m.id}" data-k="alive"><option value="1" ${m.alive !== false ? "selected" : ""}>Alive</option><option value="0" ${m.alive === false ? "selected" : ""}>Died</option></select>
      <button class="x" data-act="delM" data-id="${m.id}" aria-label="Remove">×</button>
      ${(m.rel === "grandchild" || m.rel === "childSpouse") ? `<select data-m="${m.id}" data-k="parentId" style="grid-column:1/-1"><option value="">Whose family? (son/daughter who died)</option>${dead.map((p) => `<option value="${p.id}" ${m.parentId === p.id ? "selected" : ""}>${esc(relName(p))}</option>`).join("")}</select>` : ""}
    </div>`;
    const ordered = [...ms.filter((m) => !m.parentId), ...[]]; const out = [];
    for (const m of ordered) { out.push(row(m)); for (const k of ms.filter((x) => x.parentId === m.id)) out.push(row(k)); }
    for (const m of ms.filter((x) => x.parentId && !ms.some((p) => p.id === x.parentId))) out.push(row(m));
    return `<div class="card">
    <h1>Who is in the family?</h1><p class="lead">Everyone, alive or not. ಎಲ್ಲರೂ, ಬದುಕಿರುವವರು ಮತ್ತು ತೀರಿಕೊಂಡವರು.</p>
    <div class="q"><span class="ql">Let the family speak. The Family listener writes the list.</span>
      <textarea id="said" rows="3" placeholder="e.g. Wife Gowramma, son Mahesh, son Suresh, daughter Lakshmi…">${esc(f.said || "")}</textarea>
      <div class="row" style="margin-top:8px;gap:8px;flex-wrap:wrap"><button class="btn btn--sm btn--go" data-act="intake">Make the family list</button></div>
      <div id="intakeOut">${f.intakeAsk?.length ? note("warn", "Also ask the family:", `<ul style="margin:4px 0 0;padding-left:18px">${f.intakeAsk.map((a) => `<li>${esc(a)}</li>`).join("")}</ul>`) : ""}</div></div>
    <div class="q"><span class="ql">Family members</span><div class="people">${out.join("") || `<p class="muted tiny">No one added yet.</p>`}</div>
      <div class="row" style="margin-top:10px;gap:8px;flex-wrap:wrap">${["spouse", "son", "daughter", "mother", "grandchild"].map((r) => `<button class="btn btn--sm" data-act="addM" data-rel="${r}">${ic("plus", 14)} ${r === "spouse" ? (d.sex === "female" ? "Husband" : "Wife") : REL[r].en.split(" (")[0]}</button>`).join("")}</div></div>
    <div class="q"><span class="ql">Did you ask? <span class="kn" style="display:inline">ಕೇಳಿದ್ದೀರಾ?</span></span><div class="asks">
      ${[["daughters", "All daughters, even married ones", "ಮದುವೆಯಾದ ಹೆಣ್ಣುಮಕ್ಕಳೂ ಸೇರಿ"], ["mother", "Is the dead person's mother alive?", "ತಾಯಿ ಬದುಕಿದ್ದಾರೆಯೇ?"], ["predeceased", "Any child who died earlier, and their family", "ಮೊದಲೇ ತೀರಿಕೊಂಡ ಮಕ್ಕಳು"]].map(([k, en, kn]) => `<label class="ask"><input type="checkbox" data-check="family.asked.${k}" ${f.asked?.[k] ? "checked" : ""}><span>${en}<span class="kn">${kn}</span></span></label>`).join("")}</div></div>
    ${d.sex === "male" && c.will.has !== "yes" ? `<div class="q"><span class="ql">The land was…</span>${pick("family.landType", [["self", "Bought by him", "ಸ್ವಂತ ಖರೀದಿ"], ["ancestral", "From his family", "ಪಿತ್ರಾರ್ಜಿತ"], ["unknown", "Not sure", "ಗೊತ್ತಿಲ್ಲ"]])}</div>` : ""}
    ${treeAndPlot(c)}
    ${nav("will", "papers")}</div>`; },

  papers: (c) => { const p = c.papers; const heirs = heirsOf(c); const sh = shareMap(c);
    return `<div class="card">
    <h1>Do all heirs agree?</h1><p class="lead">See each heir's ID. Hear each one. ಪ್ರತಿ ವಾರಸುದಾರರ ಒಪ್ಪಿಗೆ.</p>
    ${heirs.length ? heirs.map((m) => `<div class="heir">
      <div class="heir__top"><span><b>${esc(relName(m))}</b> <span class="muted tiny">${REL[m.rel]?.en.split(" (")[0]}${m.age ? ` · ${m.age} yrs` : ""}${sh[m.id] ? ` · ${sh[m.id]}` : ""}</span></span>
        ${pickM(m, "consent", [["agree", "Agrees", "ಒಪ್ಪುತ್ತಾರೆ"], ["disagree", "Objects", "ಆಕ್ಷೇಪ"], ["pending", "Not asked", "ಕೇಳಿಲ್ಲ"]])}</div>
      <div class="row" style="gap:8px;flex-wrap:wrap">
        <label class="tog"><input type="checkbox" data-mc="${m.id}" data-k="idSeen" ${m.idSeen ? "checked" : ""}> Aadhaar seen</label>
        ${m.idSeen ? `<input type="text" data-m="${m.id}" data-k="idLast4" maxlength="4" value="${esc(m.idLast4)}" placeholder="Last 4 digits only" style="max-width:170px;padding:7px 10px">` : ""}
        <label class="tog"><input type="checkbox" data-mc="${m.id}" data-k="outside" ${m.outside ? "checked" : ""}> Lives outside Karnataka</label>
        <label class="tog"><input type="checkbox" data-mc="${m.id}" data-k="missing" ${m.missing ? "checked" : ""}> Missing</label></div>
      <input type="text" data-m="${m.id}" data-k="statement" value="${esc(m.statement)}" placeholder="What they said, in a line" style="padding:9px 12px;font-size:15px">
      ${c.msgs?.[m.name] ? `<div class="msg">${esc(c.msgs[m.name].en)}<span class="kn">${esc(c.msgs[m.name].kn)}</span></div>` : ""}
    </div>`).join("") : note("warn", "Add the family first", "Heirs appear here once the family tree has people.")}
    ${heirs.length ? `<button class="btn btn--sm" style="margin-top:12px" data-act="consentMsgs">Write a note for each heir</button>` : ""}
    <div class="q"><span class="ql">Family tree certificate <span class="kn" style="display:inline">ವಂಶವೃಕ್ಷ ಪ್ರಮಾಣಪತ್ರ</span></span>${pick("papers.tree", [["have", "They have it", "ಇದೆ"], ["applied", "Applied", "ಅರ್ಜಿ ಹಾಕಿದೆ"], ["no", "Not yet", "ಇನ್ನೂ ಇಲ್ಲ"]])}
      ${p.tree === "have" ? `<div class="q"><span class="ql">Is everyone from the family list on it?</span>${pick("papers.treeMatches", [["yes", "Yes, everyone", "ಹೌದು"], ["no", "Someone is missing", "ಯಾರೋ ಇಲ್ಲ"]])}</div>` : ""}
      ${p.tree !== "have" ? `<div class="docs"><button class="btn btn--sm" data-doc="statement">${ic("print", 16)} Print family statement</button></div><p class="tiny muted">Notarise on Rs 100 stamp paper with 2 witnesses, then apply.</p>` : ""}
      ${govCard("nadakacheri", p.tree === "have" ? "Write the certificate number." : "Apply for “Attestation of Family Tree” with the applicant's Aadhaar e-KYC.", p.tree === "have" ? "gov.treeNo" : "gov.treeApp", p.tree === "have" ? "Certificate no." : "Application no.")}</div>
    ${nav("family", "result", "See result")}</div>`; },

  result: (c, v) => { const lv = v.level; const t = c.track || {};
    return `<div class="card" style="padding:0;overflow:hidden;background:none;border:0">
      <div class="verdict lv-${lv}"><div class="verdict__ic">${ic(lv === "ok" ? "ok" : lv === "amber" ? "warn" : "stop", 34)}</div><div><h2>${esc(v.headline)}</h2><span class="kn">${esc(v.kn)}</span></div></div></div>
    ${v.items.length ? `<div class="card"><h3>To do</h3><div class="todo">${v.items.map((x) => `<button data-go="${x.where}"><span class="dot lv-${x.level}"></span><span><b>${esc(x.title)}</b><small>${esc(x.todo)}</small></span></button>`).join("")}</div></div>` : ""}
    <div class="card"><h3>Next steps</h3><div id="planOut">${c.plan ? planHtml(c.plan) : `<p class="muted tiny">Thinking…</p>`}</div>
      <div class="docs"><button class="btn btn--sm" data-act="explain">Note for the family (ಕನ್ನಡ + English)</button></div><div id="explainOut">${c.explain ? `<div class="agentout">${esc(c.explain.kn)}<br><br>${esc(c.explain.en)}<div class="src">${esc(c.explain.src)}</div></div>` : ""}</div></div>
    <div class="card"><h3>Papers to print</h3><div class="docs">
      <button class="btn" data-doc="statement">${ic("print", 18)} Family statement</button>
      <button class="btn ${lv === "ok" ? "btn--go" : ""}" data-doc="form1">${ic("print", 18)} Form-1 for the Village Accountant</button>
      <button class="btn" data-doc="bring">${ic("print", 18)} What to bring</button></div>
      ${lv !== "ok" ? `<p class="tiny muted">Form-1 prints as a draft until the result is ready.</p>` : ""}
      ${lv === "red" ? govCard("kslsa", "Free lawyer for the dispute, from the District Legal Services Authority.", null) : ""}</div>
    <div class="card"><h3>After filing</h3><p class="tiny muted">Tick each stage as it happens.</p>
      <div class="row" style="margin:10px 0">${field("track.ack", "Acknowledgement no. from the VA", { ph: "after filing Form-1" })}</div>
      <div class="track">${TRACK.map((s) => `<label class="tstep ${t[s.key] ? "done" : ""}"><input type="checkbox" data-check="track.${s.key}" ${t[s.key] ? "checked" : ""}><div><b>${s.en}</b><span class="kn">${s.kn}</span><small>${s.hint}</small></div></label>`).join("")}</div>
      <div class="row" style="margin-top:12px;gap:8px">${govCard("echawadi", "See the mutation status for the village.", null)}</div>
      <button class="btn btn--sm" style="margin-top:12px" data-act="objection">Someone filed an objection</button>
      ${t.objection ? note("bad", "Objection filed: this is now a dispute", "It goes to the Assistant Commissioner (KLR s.136). Help them with free legal aid.") : ""}</div>
    ${nav("papers", null)}`; },
};

const pickM = (m, k, opts) => `<div class="pick pick--sm">${opts.map(([val, en]) => `<button type="button" class="${(m[k] || "pending") === val ? "on" : ""}" data-mp="${m.id}" data-k="${k}" data-v="${val}">${en}</button>`).join("")}</div>`;
function shareMap(c) { const r = shares({ law: c.deceased.law, sex: c.deceased.sex, landType: c.family.landType, members: c.family.members }); const o = {}; if (c.will.has !== "yes") for (const x of r.rows || []) o[x.id] = x.text; return o; }
const planHtml = (p) => `<div class="agentout"><ol>${p.steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ol><div class="src">${esc(p.src)}</div></div>`;

function treeAndPlot(c) {
  const ms = c.family.members, d = c.deceased; if (!ms.length) return "";
  const sp = ms.filter((m) => m.rel === "spouse"); const kids = ms.filter((m) => m.rel === "son" || m.rel === "daughter");
  const elders = ms.filter((m) => m.rel === "mother" || m.rel === "father");
  const will = c.will.has === "yes";
  const r = will ? null : shares({ law: d.law, sex: d.sex, landType: c.family.landType, members: ms });
  const pct = Object.fromEntries((r?.rows || []).map((x) => [x.id, x]));
  const node = (m, cls = "") => `<div class="tnode ${m.alive === false ? "gone" : ""} ${cls}"><b>${esc(relName(m))}</b>${REL[m.rel]?.en.split(" (")[0]}${m.alive === false ? " · died" : ""}${pct[m.id] ? `<br><span class="pct">${pct[m.id].text}</span>` : ""}
    ${ms.some((k) => k.parentId === m.id) ? `<div class="kids">${ms.filter((k) => k.parentId === m.id).map((k) => `<span>${esc(relName(k))}${pct[k.id] ? ` · ${pct[k.id].text}` : ""}</span>`).join("")}</div>` : ""}</div>`;
  const tree = `<div class="tree">
    ${elders.length ? `<div class="tree__row">${elders.map((m) => node(m)).join("")}</div>` : ""}
    <div class="tree__row"><div class="tnode root"><b>${esc(d.name || "Person who died")}</b>died${d.dod ? ` · ${new Date(d.dod).getFullYear()}` : ""}</div>${sp.map((m) => node(m)).join("")}</div>
    ${kids.length ? `<div class="tree__row">${kids.map((m) => node(m)).join("")}</div>` : ""}</div>`;
  let plot = "";
  if (will) plot = note("ok", "Shares come from the will", "Vamsha copies the will's words; it does not work out shares.");
  else if (r?.refer) plot = note("warn", "Shares not worked out", esc(r.refer));
  else if (r?.rows?.length) {
    const tints = ["oklch(0.86 0.09 143)", "oklch(0.94 0.05 143)", "oklch(0.80 0.11 146)", "oklch(0.90 0.07 150)", "oklch(0.97 0.03 140)"];
    plot = `<div class="q"><span class="ql">How the land is shared if there is no will <span class="kn" style="display:inline">ಉಯಿಲು ಇಲ್ಲದಿದ್ದರೆ ಪಾಲು</span></span>
      <div style="display:flex;height:120px;border-radius:14px;overflow:hidden;border:2px solid var(--moss-600);background:var(--moss-100)">${r.rows.map((x, n) => `<div title="${esc(x.name)}: ${x.text}" style="flex:${(12 / x.with).toFixed(2)} 0 0;background:${tints[n % tints.length]};border-right:1.5px dashed var(--moss-600);display:grid;place-content:center;text-align:center;padding:6px;min-width:0;font-size:13px;overflow:hidden"><b style="font-size:15px">${x.with === 1 ? `1 of ${x.of}` : `part of 1`}</b><span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(x.name || REL[x.rel].en)}</span><span class="muted" style="font-size:11px">${x.with === 1 ? "equal share" : `with ${x.with - 1} more`}</span></div>`).join("")}</div>
      <p class="tiny muted" style="margin-top:8px">${esc(r.basis)} Guidance only: the Tahsildar records the shares.</p>
      ${r.unsure ? note("warn", "Assumed he bought the land", esc(r.unsure.replace("These shares assume he bought it.", ""))) : ""}</div>`;
  }
  return `<div class="q"><span class="ql">Family tree</span>${tree}</div>${plot}`;
}

// ---------- printable papers ----------
function printDoc(kind) {
  const c = C(); const d = c.deceased, L = c.land; const heirs = heirsOf(c); const v = verdict(c); const sh = shareMap(c);
  const owner = L.owners?.[L.ownerIndex ?? 0]?.name || d.name || "________";
  const draft = kind === "form1" && v.level !== "ok";
  const place = [L.village, L.hobli, L.taluk, L.district].filter(Boolean).join(", ");
  const tbl = (rows, cols) => `<table><tr>${cols.map((h) => `<th>${h}</th>`).join("")}</tr>${rows.join("")}</table>`;
  const famRows = c.family.members.map((m) => `<tr><td>${esc(relName(m))}</td><td>${esc(REL[m.rel]?.en.split(" (")[0])}</td><td>${esc(m.age || "")}</td><td>${m.alive === false ? "Died" : "Alive"}</td><td>${m.idLast4 ? `XXXX XXXX ${esc(m.idLast4)}` : ""}</td></tr>`);
  const sign = heirs.map((m) => `<div class="sig">${esc(relName(m))}<br><span>Signature / thumb</span></div>`).join("");
  const bodies = {
    statement: `<h1>Family statement for the family tree certificate</h1><p class="kn">ವಂಶವೃಕ್ಷ ಪ್ರಮಾಣಪತ್ರಕ್ಕಾಗಿ ಕುಟುಂಬದ ಹೇಳಿಕೆ</p>
      <p>I, <b>${esc(c.applicant.name || "________")}</b>, ${esc(c.applicant.relation || "")} of the late <b>${esc(d.name || "________")}</b>, resident of ${esc(place || "________")}, state that he/she died on <b>${esc(d.dod || "________")}</b>${c.gov.deathCertNo ? ` (death certificate ${esc(c.gov.deathCertNo)})` : ""} and left behind the following family members:</p>
      ${tbl(famRows, ["Name", "Relation", "Age", "Alive", "Aadhaar (last 4)"])}
      <p>${c.will.has === "yes" ? "He/she left a will; a copy is attached." : "He/she did not leave any will, to the best of our knowledge."} No family member has been left out, including married daughters.</p>
      <div class="sigs">${sign}</div><div class="sigs"><div class="sig">Witness 1<br><span>Name, address, signature</span></div><div class="sig">Witness 2<br><span>Name, address, signature</span></div></div>`,
    form1: `<h1>Application for inheritance khata (pauti) — Form-1</h1><p class="kn">ಪೌತಿ ಖಾತೆಗಾಗಿ ಅರ್ಜಿ — ನಮೂನೆ-1</p>
      <p>To the Village Accountant, ${esc(L.village || "________")} village, ${esc(L.taluk || "")} taluk.</p>
      <p>The land at survey no. <b>${esc(L.survey || "____")}</b>, ${esc(place)}, stands in the name of <b>${esc(owner)}</b>, who died on ${esc(d.dod || "________")}. We, the legal heirs, request that the land record be changed to our names.</p>
      ${tbl(heirs.map((m) => `<tr><td>${esc(relName(m))}</td><td>${esc(REL[m.rel]?.en.split(" (")[0])}</td><td>${esc(m.age || "")}</td><td>${m.idLast4 ? `XXXX ${esc(m.idLast4)}` : ""}</td></tr>`), ["Heir", "Relation", "Age", "Aadhaar (last 4)"])}
      <p><b>Enclosed:</b> death certificate${c.gov.deathCertNo ? ` (${esc(c.gov.deathCertNo)})` : ""}; family tree certificate${c.gov.treeNo ? ` (${esc(c.gov.treeNo)})` : ""}; RTC copy; ID of each heir${c.will.has === "yes" ? "; copy of the will" : ""}.</p>
      <div class="sigs">${sign}</div>`,
    bring: `<h1>What to bring</h1><p class="kn">ಏನು ತರಬೇಕು</p><ol>${v.items.map((x) => `<li><b>${esc(x.title)}</b><br>${esc(x.todo)}</li>`).join("") || "<li>Nothing more. File Form-1 at the Village Accountant.</li>"}</ol>
      <p>Always: Aadhaar card of every heir, death certificate, family tree certificate, RTC of survey no. ${esc(L.survey || "")}.</p>`,
  };
  const w = open("", "_blank"); if (!w) return toast("Allow pop-ups to print.");
  w.document.write(`<!doctype html><title>${kind} · ${c.id}</title><style>body{font:15px/1.5 "Anek Kannada",system-ui;max-width:760px;margin:30px auto;padding:0 20px;color:#1c2b22}h1{font-size:22px;margin:0}.kn{color:#666;margin-top:2px}table{width:100%;border-collapse:collapse;margin:14px 0}th,td{border:1px solid #999;padding:6px 8px;text-align:left}.sigs{display:flex;flex-wrap:wrap;gap:18px;margin-top:28px}.sig{width:200px;border-top:1px solid #333;padding-top:4px;font-size:14px}.sig span{color:#777;font-size:12px}.draft{border:2px solid #b8893a;color:#8a6420;padding:8px 12px;margin-bottom:16px;font-weight:600}.foot{margin-top:30px;font-size:12px;color:#777}</style>
    ${draft ? `<div class="draft">DRAFT — not ready to file: ${esc(v.headline)}</div>` : ""}${c.sample ? `<div class="draft">SAMPLE FAMILY — practice only</div>` : ""}
    ${bodies[kind]}<p class="foot">Prepared at ${esc(worker.cafe || "the JanAI Café")} by ${esc(worker.name)} on ${new Date().toLocaleDateString()} · case ${c.id}. Check the current form and format at the office.</p><script>onload=()=>print()<\/script>`);
  w.document.close();
}

// ---------- actions ----------
// Where a record came from, said plainly: live now, or the last real answer this desk got from the portal.
function fromWhere(r, portal) {
  const t = (x) => x ? new Date(x).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "";
  return r.source === "saved" ? `${portal} is slow right now, so this is the desk's last copy from ${portal}, fetched ${t(r.savedAt)}. Fetch again before filing.` : `Live from ${portal}, ${t(r.fetchedAt)}.`;
}
async function fetchRtc() {
  const c = C(), L = c.land;
  const miss = ["district", "taluk", "hobli", "village", "survey"].filter((k) => !String(L[k] || "").trim());
  if (miss.length) { L.fetchMsg = { kind: "warn", title: `Fill ${miss.join(", ")} first`, body: "" }; touch(); return render(); }
  agentSay("bhoo", `Fetching live from Bhoomi: Sy. No. ${L.survey}, ${L.village}…`, { working: true });
  L.fetchMsg = { kind: "", title: `<span class="live-dot"></span> Fetching live data from Bhoomi (landrecords.karnataka.gov.in)…`, body: "The government portal can take 10 to 20 seconds." }; render();
  const h = await health(); let r = null;
  if (!h) r = { status: "unknown", reason: "this copy of the desk has no server (static site)" };
  else try { r = await api("api/records/rtc", { caseId: c.id, query: { district: L.district, taluk: L.taluk, hobli: L.hobli, village: L.village, survey: L.survey } }); } catch (e) { r = { status: "unknown", reason: e.message }; }
  L.choices = null;
  if (r.status === "fetched" && r.rtc?.owners?.length) {
    L.owners = r.rtc.owners.map((o) => ({ name: o.name, extent: o.extent?.text, category: o.category }));
    L.flags = { courtStay: r.rtc.owners.some((o) => o.courtStay), govRestriction: r.rtc.owners.some((o) => o.govRestriction), ongoingMutation: !!r.rtc.ongoingMutation };
    L.source = r.source === "saved" ? "saved" : "live"; L.fetchedAt = r.fetchedAt; L.sha = r.sha256; L.ownerMatch = null; L.ownerIndex = null;
    L.fetchMsg = { kind: "ok", title: `Found ${L.owners.length} owner(s) on the official RTC`, body: fromWhere(r, "Bhoomi") };
    agentSay("bhoo", `Found ${L.owners.length} owner(s). Now checking court cases…`, { working: true });
    touch(); render(); await checkCourt();
  } else {
    L.fetchMsg = { kind: "warn", title: "Bhoomi did not answer", body: `${esc(r.reason || "unknown")}. Open Bhoomi yourself, or type the owner from the family's copy.` };
    if (r.choices?.length) L.choices = r.choices;
    agentSay("bhoo", r.choices?.length ? "That name didn't match. Pick one of the portal's names." : "Bhoomi didn't answer. Try the portal yourself.", { hold: 7000 });
    touch(); render();
  }
}
async function checkCourt() {
  const c = C(), L = c.land; let r;
  agentSay("bhoo", "Fetching live from e-Chawadi: court cases and pending changes…", { working: true });
  L.court = { status: "loading" }; render();
  try { r = await api("api/records/rccms", { caseId: c.id, query: { district: L.district, taluk: L.taluk, hobli: L.hobli, village: L.village, survey: L.survey } }); } catch (e) { r = { status: "unknown", reason: e.message }; }
  L.court = { status: r.status, summary: r.summary, reason: r.reason, rows: r.rows, from: fromWhere(r, "e-Chawadi") };
  agentSay("bhoo", r.status === "fetched" ? `e-Chawadi: ${r.summary}. You confirm.` : "Couldn't check court cases. Use the RCCMS portal.", { hold: 7000 });
  touch(); render();
}
async function runIntake() {
  const c = C(); const text = $("#said")?.value.trim(); c.family.said = text; touch();
  if (!text) return toast("Type or speak what the family said first.");
  const res = await agent("intake", { transcript: text }, "kivi", "Listening and writing the list…");
  const map = { Wife: "spouse", Husband: "spouse", Son: "son", Daughter: "daughter", Mother: "mother", Father: "father" };
  let added = 0;
  for (const h of res.out.heirs || []) { const rel = map[h.rel]; if (!rel || !h.name) continue;
    if (c.family.members.some((m) => m.name.toLowerCase() === h.name.toLowerCase())) continue;
    c.family.members.push({ id: uid(), rel, name: h.name, alive: true }); added++; }
  c.family.intakeAsk = res.out.ask || [];
  agentSay("kivi", added ? `Added ${added}. Please check each name.` : "I couldn't find names. Add them by hand.", { tag: res.fallback ? "basic" : "AI", hold: 6000 });
  touch(); render();
}
async function autoPlan(c, v) {
  const sig = v.items.map((x) => x.title).join("|") + v.level;
  if (c.planSig === sig && c.plan) return; c.planSig = sig;
  const colour = { ok: "GREEN", amber: "AMBER", red: "RED", stop: "NO PATH" }[v.level];
  const res = await agent("planner", { colour, findings: v.items.map((x) => ({ title: x.title, next: x.todo })) }, "daari", "Making the plan…");
  c.plan = { steps: res.out.steps || [], src: res.component }; touch();
  const el = $("#planOut"); if (el && step === "result" && cur === c.id) el.innerHTML = planHtml(c.plan);
}
async function explain() {
  const c = C(); const v = verdict(c);
  const res = await agent("explainer", { flags: v.items.map((x) => ({ title: x.title, fix: x.todo })) }, "sandesha", "Writing a note for the family…");
  c.explain = { ...res.out, src: res.component }; touch(); render();
}
async function consentMsgs() {
  const c = C(); const heirs = heirsOf(c).filter((m) => m.name).map((m) => ({ name: m.name, rel: REL[m.rel].en.split(" (")[0] }));
  if (!heirs.length) return toast("Give the heirs names first.");
  const res = await agent("consent", { heirs }, "sandesha", `Writing to ${heirs.length} heir(s)…`);
  c.msgs = Object.fromEntries((res.out.messages || []).map((m) => [m.name, m])); touch(); render();
}
// ---------- what brought them in: the use-case picker ----------
function pickProblem(forCase = null) {
  $("#view").innerHTML = `<div class="casehead"><button class="back" data-act="${forCase ? "backToCase" : "home"}">← ${forCase ? "Back to the case" : "My cases"}</button></div>
  <div class="hero"><div><h1>What brought them in?</h1><p class="lead">ಯಾವ ಕೆಲಸಕ್ಕೆ ಬಂದಿದ್ದಾರೆ? Ask in their words, then tap the closest one.</p></div></div>
  <div class="uc-grid">${Object.entries(PROBLEMS).map(([k, p], n) => `<button class="uc ${forCase && C()?.problem === k ? "on" : ""}" data-problem="${k}" style="--i:${n}">
    <span class="uc__ic">${ic(k, 30)}</span><span class="uc__t"><b>${esc(p.en)}</b><span class="kn">${esc(p.kn)}</span></span>
    <span class="uc__go">${k === "died" ? "Inheritance: who died, will or no will, heirs" : k === "dispute" ? "Note the facts, refer to legal aid" : "A few short questions, then the checks"}</span></button>`).join("")}</div>`;
}
const SLIDES = [
  { ic: "land", t: "Help a family get their land into the right names", kn: "ಕುಟುಂಬದ ಜಮೀನು ಸರಿಯಾದ ಹೆಸರಿಗೆ", b: "When an owner dies, land is bought, gifted or divided, the RTC must change. Vamsha walks you through it, one question at a time, in Kannada and English." },
  { ic: "live", t: "It reads the government portals for you, live", kn: "ಸರ್ಕಾರಿ ಪೋರ್ಟಲ್‌ಗಳನ್ನು ನೇರವಾಗಿ ಓದುತ್ತದೆ", b: "Type the survey number. Vamsha fetches the official RTC from Bhoomi and court cases from e-Chawadi while you watch, and shows the time it fetched them." },
  { ic: "family", t: "Pick the problem, answer the questions, see what is missing", kn: "ಸಮಸ್ಯೆ ಆರಿಸಿ, ಪ್ರಶ್ನೆಗೆ ಉತ್ತರಿಸಿ", b: "Who died? Was there a will, and does it split the land equally? If not, who are the heirs by law? Each answer turns into a clear list: ready, fix this, or stop." },
  { ic: "lock", t: "You decide. The family agrees first.", kn: "ನಿರ್ಧಾರ ನಿಮ್ಮದು. ಕುಟುಂಬದ ಒಪ್ಪಿಗೆ ಮೊದಲು.", b: "Nothing is taken before the family agrees. The helpers only suggest; you and the revenue officer decide. Papers stay on this desk." },
];
let slide = 0;
function onboarding() {
  const s = SLIDES[slide], last = slide === SLIDES.length - 1;
  $("#modal").innerHTML = `<div class="modal modal--onb"><div class="card onb" role="dialog" aria-label="Welcome to Vamsha">
    <div class="onb__art">${ic(s.ic, 64)}</div>
    <p class="tiny muted">Welcome to Vamsha · ${slide + 1} of ${SLIDES.length}</p>
    <h2>${s.t}</h2><p class="kn" style="font-size:16px">${s.kn}</p><p class="lead">${s.b}</p>
    <div class="onb__dots">${SLIDES.map((_, n) => `<span class="${n === slide ? "on" : ""}"></span>`).join("")}</div>
    <div class="nav">${slide ? `<button class="btn" data-act="onbBack">Back</button>` : `<button class="btn" data-act="onbSkip">Skip</button>`}<button class="btn btn--go" data-act="${last ? "onbDone" : "onbNext"}">${last ? "Set up my desk" : "Next"}</button></div>
  </div></div>`;
}

function toast(t) { agentSay("daari", t, { hold: 4000 }); }

function profileModal(first = false) {
  const w = worker || { name: "Meena", cafe: "JanAI Café, Holalkere", district: "Chitradurga", taluk: "Holalkere", hobli: "", village: "" };
  $("#modal").innerHTML = `<div class="modal"><form class="card" id="pf">
    <h2>${first ? "Set up your desk" : "Your area"}</h2><p class="lead">Your cases are kept for this area.</p>
    <div class="row"><label><span class="fl">Your name</span><input type="text" name="name" value="${esc(w.name)}" required></label><label><span class="fl">Café</span><input type="text" name="cafe" value="${esc(w.cafe)}"></label></div>
    <div class="row" style="margin-top:10px"><label><span class="fl">District</span><input type="text" name="district" value="${esc(w.district)}" required></label><label><span class="fl">Taluk</span><input type="text" name="taluk" value="${esc(w.taluk)}" required></label></div>
    <div class="row" style="margin-top:10px"><label><span class="fl">Hobli</span><input type="text" name="hobli" value="${esc(w.hobli)}"></label><label><span class="fl">Usual village (optional)</span><input type="text" name="village" value="${esc(w.village)}"></label></div>
    <div class="nav">${first ? "<span></span>" : `<button type="button" class="btn" data-act="closeModal">Cancel</button>`}<button class="btn btn--go">Save</button></div></form></div>`;
  $("#pf").onsubmit = (e) => { e.preventDefault(); const fd = Object.fromEntries(new FormData(e.target)); const old = areaKey(); worker = fd; localStorage.setItem(LS.worker, JSON.stringify(worker));
    if (old && old !== areaKey()) cur = null; $("#modal").innerHTML = ""; render(); };
}

// ---------- events ----------
document.addEventListener("click", (e) => {
  const t = e.target.closest("[data-act],[data-go],[data-pick],[data-open],[data-problem],[data-owner],[data-mp],[data-doc],[data-choice]"); if (!t) return;
  const c = C(); const a = t.dataset;
  if (a.go) { step = a.go; render(); scrollTo({ top: 0, behavior: "smooth" }); return; }
  if (a.open) { cur = a.open; step = "start"; return render(); }
  if (a.problem) { if (!c) { cur = newCase({ problem: a.problem }).id; } else { c.problem = a.problem; touch(); } step = "start"; agentSay("daari", `${PROBLEMS[a.problem].en}. Start with who came in.`); render(); scrollTo({ top: 0, behavior: "smooth" }); return; }
  if (a.pick) { let v = a.v; setPath(c, a.pick, v);
    if (a.pick === "deceased.religion") c.deceased.law = ["Hindu", "Jain", "Sikh", "Buddhist"].includes(v) ? "hindu" : "other";
    if (a.pick === "land.ownerMatch") c.land.ownerIndex = null;
    touch(); return render(); }
  if (a.owner != null) { c.land.ownerIndex = +a.owner; c.land.ownerMatch = "yes"; if (!c.deceased.name) c.deceased.name = c.land.owners[+a.owner].name; touch(); return render(); }
  if (a.mp) { const m = c.family.members.find((x) => x.id === a.mp); m[a.k] = a.v; touch(); return render(); }
  if (a.doc) return printDoc(a.doc);
  if (a.choice) { const L = c.land; const reason = L.fetchMsg?.body || "";
    const k = ["district", "taluk", "hobli", "village"].find((x) => reason.toLowerCase().includes(`${x}:`)) || "village"; L[k] = a.choice; L.choices = null; touch(); return render(); }
  e.preventDefault();
  switch (a.act) {
    case "home": cur = null; return render();
    case "profile": return profileModal();
    case "closeModal": $("#modal").innerHTML = ""; return;
    case "new": cur = null; return pickProblem();
    case "repick": return pickProblem(c);
    case "backToCase": return render();
    case "onbNext": slide++; return onboarding();
    case "onbBack": slide--; return onboarding();
    case "onbSkip": case "onbDone": localStorage.setItem(LS.onboarded, "1"); slide = 0; $("#modal").innerHTML = ""; return render();
    case "tour": slide = 0; return onboarding();
    case "example": cur = exampleCase().id; step = "result"; agentSay("daari", "Sample family loaded. Walk through each step."); return render();
    case "fetchRtc": return fetchRtc();
    case "testRtc": Object.assign(c.land, { owners: [{ name: "RAMAPPA BIN KARIYAPPA", extent: "2.10.00", category: "Raitha" }, { name: "SIDDAPPA BIN HANUMAPPA", extent: "1.05.00", category: "Raitha" }], source: "test", flags: {}, fetchedAt: new Date().toISOString(), ownerMatch: null, ownerIndex: null, fetchMsg: { kind: "warn", title: "Test RTC loaded", body: "Sample data for practice only." } }); touch(); return render();
    case "typeOwner": { const n = prompt("Owner name exactly as on the family's RTC copy:"); if (!n) return; Object.assign(c.land, { owners: [{ name: n.trim() }], source: "typed", flags: {}, ownerMatch: null, ownerIndex: null, fetchMsg: { kind: "warn", title: "Using the family's copy", body: "Not official. Fetch the real RTC before filing." } }); touch(); return render(); }
    case "addM": c.family.members.push({ id: uid(), rel: a.rel, name: "", alive: true }); touch(); render(); setTimeout(() => { const ins = document.querySelectorAll(".person input[data-k=name]"); ins[ins.length - 1]?.focus(); }); return;
    case "delM": c.family.members = c.family.members.filter((m) => m.id !== a.id && m.parentId !== a.id); touch(); return render();
    case "addWb": (c.will.beneficiaries ??= []).push({ name: "", gets: "" }); touch(); return render();
    case "delWb": c.will.beneficiaries.splice(+a.n, 1); touch(); return render();
    case "intake": return runIntake();
    case "explain": return explain();
    case "consentMsgs": return consentMsgs();
    case "objection": c.track.objection = true; touch(); return render();
  }
});
document.addEventListener("input", (e) => {
  const t = e.target, c = C(); if (!c) return;
  if (t.dataset.f) { setPath(c, t.dataset.f, t.value); touch(); }
  if (t.dataset.m && t.tagName === "INPUT") { const m = c.family.members.find((x) => x.id === t.dataset.m); if (m) { m[t.dataset.k] = t.value; touch(); } }
  if (t.dataset.wb != null) { c.will.beneficiaries[+t.dataset.wb][t.dataset.k] = t.value; touch(); }
  if (t.id === "said") { c.family.said = t.value; touch(); }
});
document.addEventListener("change", (e) => {
  const t = e.target, c = C(); if (!c) return;
  if (t.dataset.check) { setPath(c, t.dataset.check, t.checked); touch(); return render(); }
  if (t.dataset.mc) { const m = c.family.members.find((x) => x.id === t.dataset.mc); m[t.dataset.k] = t.checked; touch(); return render(); }
  if (t.dataset.m) { const m = c.family.members.find((x) => x.id === t.dataset.m); if (!m) return;
    m[t.dataset.k] = t.dataset.k === "alive" ? t.value === "1" : t.value; touch();
    if (t.tagName === "SELECT" || t.dataset.k === "name" || t.dataset.k === "age") return render(); }
  if (t.dataset.f && step === "family") render();
});

// ---------- boot ----------
drawCrew();
render();
health().then((h) => {
  $("#runtime").textContent = !h ? "Static copy: no server, so Bhoomi can't be read and helpers run locally. Sample data only."
    : h.agents === "lyzr" ? "Connected: helpers run on Lyzr. Bhoomi and e-Chawadi are read live." : "Test mode: helpers run locally (no Lyzr key yet). Bhoomi and e-Chawadi are read live when reachable.";
  setTimeout(() => agentSay("bhoo", "Hi. Start a new family and I'll fetch the land record."), 700);
});
