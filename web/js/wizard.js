// Vamsha café desk: one step at a time. Rules live in core/wizard.mjs; records and agents go through the server's
// /api/records/:kind and /api/agent/:job routes (Lyzr when the server has a key, a labelled local agent otherwise).
// Cases stay in this browser (localStorage) under the worker's area.
import { shares, verdict, heirsOf, REL, TRACK, PROBLEMS, visibleQs } from "../core/wizard.mjs";
import { localAgent } from "../core/agents.mjs";
import { toGrey, findPage, warp, estimateSkew } from "../core/dewarp.mjs";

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
  survey: { ab: "SV", name: "Survey office (sketch)", kn: "ಭೂಮಾಪನ", url: "https://landrecords.karnataka.gov.in/", does: "11E sketch and measuring" },
  digilocker: { ab: "DL", name: "DigiLocker", kn: "ಡಿಜಿಲಾಕರ್", url: "https://www.digilocker.gov.in/", does: "Family's issued papers" },
};

// ---------- hand-drawn icons (one stroke family) ----------
const I = {
  plus: '<path d="M12 5v14M5 12h14"/>',
  died: '<path d="M12 3c2 3 3 4.6 3 6.6a3 3 0 0 1-6 0C9 7.6 10 6 12 3z"/><path d="M6 21h12M9 21c0-3 1.2-5 3-5s3 2 3 5"/>',
  sold: '<path d="M4 9h13l-3-3M20 15H7l3 3"/>',
  gift: '<rect x="4" y="10" width="16" height="10" rx="1.5"/><path d="M3 7h18v3H3zM12 7v13M12 7c-2-4-6-3-5 0M12 7c2-4 6-3 5 0"/>',
  partition: '<rect x="3.5" y="4" width="17" height="16" rx="2"/><path d="M12 4v16M3.5 12H12"/>',
  correction: '<path d="M4 20l1-4L16 5l3 3L8 19z"/><path d="M14 7l3 3"/>',
  stuck: '<path d="M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9"/>',
  check: '<path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
  dispute: '<path d="M4 7h7M4 7l3-3M4 7l3 3M20 17h-7M20 17l-3-3M20 17l-3 3"/><circle cx="17" cy="7" r="2.5"/><circle cx="7" cy="17" r="2.5"/>',
  details: '<path d="M7 3h8l3 3v15H7z"/><path d="M10 10h5M10 13.5h5M10 17h3"/>',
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
  ok: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', warn: '<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17v.5"/>', stop: '<circle cx="12" cy="12" r="9"/><path d="M7 7l10 10"/>',
};
const ic = (k, s = 22) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[k]}</svg>`;

// ---------- the crew: blobs with eyes, a laptop while working ----------
const CREW = [
  { id: "bhoo", name: "Land checker", job: "Reads the official RTC and court cases. Trusts the government copy, not the family's.", col: "oklch(0.74 0.14 142)", dark: "oklch(0.48 0.12 145)" },
  { id: "skeptic", name: "Fake spotter", job: "Doubts every paper. Looks for what could be forged or not match.", col: "oklch(0.70 0.09 300)", dark: "oklch(0.45 0.10 300)" },
  { id: "kivi", name: "Family listener", job: "Turns what the family says into a list. You check every name.", col: "oklch(0.80 0.11 45)", dark: "oklch(0.56 0.12 40)" },
  { id: "daari", name: "Route planner", job: "Says which office, which form, and what comes next.", col: "oklch(0.74 0.11 235)", dark: "oklch(0.50 0.11 240)" },
  { id: "sandesha", name: "Note writer", job: "Writes short notes for the family, in Kannada and English.", col: "oklch(0.88 0.13 95)", dark: "oklch(0.62 0.12 85)" },
];
// One shape and one kind of eyes per helper, so each is recognisable at a glance.
const pupils = (pts, r = 3.4) => `<g class="agent__pupil">${pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#1d2a22"/><circle cx="${x + 1.2}" cy="${y - 1.3}" r="${r * .3}" fill="#fff"/>`).join("")}</g>`;
const BODY = {
  // a hill: wide and grounded, round glasses
  bhoo: (a) => `<path d="M8 74 C6 74 5 71 6 67 C10 40 24 20 40 20 C56 20 70 40 74 67 C75 71 74 74 72 74 Z" fill="${a.col}"/>
    <g class="agent__eyes"><circle cx="31" cy="44" r="8" fill="#fff"/><circle cx="49" cy="44" r="8" fill="#fff"/>${pupils([[31, 44], [49, 44]])}</g>
    <g fill="none" stroke="${a.dark}" stroke-width="2.2"><circle cx="31" cy="44" r="10"/><circle cx="49" cy="44" r="10"/><path d="M41 44h-2"/></g>`,
  // a tall pill: narrowed, doubtful eyes and one raised brow
  skeptic: (a) => `<rect x="21" y="8" width="38" height="68" rx="19" fill="${a.col}"/>
    <g class="agent__eyes"><ellipse cx="33" cy="32" rx="6.5" ry="6" fill="#fff"/><ellipse cx="47" cy="32" rx="6.5" ry="6" fill="#fff"/>${pupils([[33, 33], [47, 33]], 3)}
    <path d="M25.5 29h15M39.5 29h15" stroke="${a.col}" stroke-width="6"/></g>
    <path d="M27 21l11 2M42 23l11-5" stroke="${a.dark}" stroke-width="2.4" stroke-linecap="round"/>`,
  // a round body with two ears: listens
  kivi: (a) => `<circle cx="17" cy="30" r="9" fill="${a.col}"/><circle cx="63" cy="30" r="9" fill="${a.col}"/><circle cx="17" cy="30" r="4" fill="${a.dark}" opacity=".35"/><circle cx="63" cy="30" r="4" fill="${a.dark}" opacity=".35"/>
    <ellipse cx="40" cy="47" rx="27" ry="28" fill="${a.col}"/>
    <g class="agent__eyes"><circle cx="31" cy="41" r="8.5" fill="#fff"/><circle cx="49" cy="41" r="8.5" fill="#fff"/>${pupils([[31, 41], [49, 41]], 4)}</g>
    <path d="M35 55q5 4 10 0" stroke="${a.dark}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`,
  // a rounded triangle pointing the way: one big eye
  daari: (a) => `<path d="M40 8 C44 8 46 10 48.5 14.5 L71 62 C74 69 70 75 63 75 L17 75 C10 75 6 69 9 62 L31.5 14.5 C34 10 36 8 40 8 Z" fill="${a.col}"/>
    <g class="agent__eyes"><circle cx="40" cy="43" r="12" fill="#fff"/>${pupils([[40, 43]], 5.2)}</g>`,
  // a flower: cheerful, smiling eyes
  sandesha: (a) => `${[0, 72, 144, 216, 288].map((d) => { const r = (d - 90) * Math.PI / 180; return `<circle cx="${(40 + Math.cos(r) * 19).toFixed(1)}" cy="${(46 + Math.sin(r) * 19).toFixed(1)}" r="15" fill="${a.col}"/>`; }).join("")}
    <circle cx="40" cy="46" r="20" fill="${a.col}"/>
    <g class="agent__eyes"><path d="M29 44q4.5-6 9 0M42 44q4.5-6 9 0" stroke="#1d2a22" stroke-width="2.6" fill="none" stroke-linecap="round"/></g>
    <circle cx="27" cy="52" r="3.5" fill="${a.dark}" opacity=".25"/><circle cx="53" cy="52" r="3.5" fill="${a.dark}" opacity=".25"/>`,
};
function drawCrew() {
  $("#crew").innerHTML = CREW.map((a) => `
  <div class="agent" id="ag-${a.id}" tabindex="0" aria-label="${a.name}: ${a.job}" style="--ac:${a.col};--acd:${a.dark}">
    <div class="agent__bubble"><b>${a.name}</b><span>${a.job}</span></div>
    <svg viewBox="0 0 80 84" aria-hidden="true">
      <ellipse cx="40" cy="80" rx="22" ry="3" fill="#1d2a22" opacity=".08"/>
      <g class="agent__body">${BODY[a.id](a)}</g>
      <g class="agent__laptop">
        <rect x="21" y="54" width="38" height="22" rx="3" fill="#2e3a33"/>
        <rect x="24" y="57" width="32" height="16" rx="1.5" fill="${a.col}" opacity=".35" class="agent__screen"/>
        <rect x="14" y="75" width="52" height="4" rx="2" fill="#56655b"/>
        <ellipse cx="18" cy="74" rx="4.5" ry="3" fill="${a.col}" stroke="${a.dark}" stroke-width="1"/><ellipse cx="62" cy="74" rx="4.5" ry="3" fill="${a.col}" stroke="${a.dark}" stroke-width="1"/>
      </g>
    </svg>
    <span class="agent__name">${a.name}</span><span class="agent__tag" hidden></span>
  </div>`).join("");
  for (const a of CREW) { const el = $(`#ag-${a.id}`); el.addEventListener("mouseenter", () => { el.classList.add("talk"); $(".agent__bubble span", el).textContent = a.job; }); el.addEventListener("mouseleave", () => { if (!el.classList.contains("working")) el.classList.remove("talk"); }); }
}
const timers = {};
function agentSay(id, text, { working = false, tag = null, hold = 5000 } = {}) {
  const el = $(`#ag-${id}`); if (!el) return;
  clearTimeout(timers[id]);
  el.classList.toggle("working", working); el.classList.add("talk");
  $(".agent__bubble span", el).textContent = text;
  const t = $(".agent__tag", el); t.hidden = !tag; t.textContent = tag || "";
  if (!working) timers[id] = setTimeout(() => el.classList.remove("talk"), hold);
}
addEventListener("pointermove", (e) => {
  for (const a of CREW) { const el = $(`#ag-${a.id}`); const p = el && $(".agent__pupil", el); if (!p) continue;
    if (el.classList.contains("working")) { p.style.transform = "translate(0px, 2.6px)"; continue; }
    const r = el.getBoundingClientRect(); const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height * 0.4); const m = Math.hypot(dx, dy) || 1;
    p.style.transform = `translate(${(dx / m * 2.4).toFixed(2)}px, ${(dy / m * 2.4).toFixed(2)}px)`; }
});

// ---------- server calls ----------
let server = null; // null = unknown, false = static (no server), {agents}
async function health() { if (server !== null) return server; try { const r = await fetch("api/health"); server = r.ok ? await r.json() : false; } catch { server = false; } return server; }
async function api(path, body) { const r = await fetch(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }); const j = await r.json(); if (!r.ok) throw new Error(j.error || r.status); return j; }
// What the helpers did, newest first: shown on every case so the worker sees who did what, and how (live or backup).
function logAct(who, what, how, found = "") { const c = C(); if (!c) return; (c.activity ||= []).unshift({ who, what, how, found: String(found).slice(0, 160), at: Date.now() }); c.activity.length = Math.min(c.activity.length, 30); saveCases(); const el = $("#acts"); if (el) el.outerHTML = actsPanel(c); }
const WHO = { bhoo: "Land checker", skeptic: "Fake spotter", kivi: "Family listener", daari: "Route planner", sandesha: "Note writer", reader: "Paper reader" };
const actsPanel = (c) => `<aside class="acts" id="acts"><div class="acts__h"><b>Helpers at work</b><span class="tiny muted">${(c.activity || []).length ? "newest first" : "they start when you fetch the land or add a paper"}</span></div>
  ${(c.activity || []).slice(0, 8).map((a) => `<div class="act"><span class="act__who">${esc(WHO[a.who] || a.who)}</span><span class="act__what">${esc(a.what)}${a.found ? `<span class="act__found">${esc(a.found)}</span>` : ""}</span><span class="act__how ${/live|Lyzr/.test(a.how) ? "on" : ""}">${esc(a.how)}</span></div>`).join("")}</aside>`;
const JOBTXT = { intake: "Turned the family's words into a list", planner: "Planned the next steps", explainer: "Wrote a note for the family", consent: "Wrote a note for each heir", reader: "Found the fields on the paper", skeptic: "Listed what to check before trusting the paper" };
async function agent(job, input, who, says) {
  agentSay(who, says, { working: true });
  const h = await health(); let res;
  if (h) { try { res = await api(`api/agent/${job}`, { input, caseId: cur }); } catch {} }
  if (!res) res = { out: localAgent(job, input), component: "local (no server)", fallback: true };
  await new Promise((r) => setTimeout(r, 500));
  agentSay(who, "Ready. Have a look.", { tag: res.fallback ? "basic" : "AI" });
  logAct(who, JOBTXT[job] || job, res.fallback ? "local backup" : "Lyzr agent, live", res.fallback ? "" : (res.component || "").replace("Lyzr agent ", ""));
  return res;
}

// ---------- case model ----------
function newCase(seed = {}) {
  const c = { id: `V-${new Date().toISOString().slice(2, 10).replace(/-/g, "")}-${uid().slice(0, 4).toUpperCase()}`, created: Date.now(), area: areaKey(),
    problem: null, answers: {}, applicant: {}, consent: false, land: { district: worker?.district || "", taluk: worker?.taluk || "", hobli: worker?.hobli || "", village: worker?.village || "" },
    deceased: {}, will: {}, family: { members: [], asked: {} }, papers: {}, gov: {}, track: {}, ...seed };
  cases.unshift(c); saveCases(); return c;
}
const areaKey = () => worker ? `${worker.district}/${worker.taluk}/${worker.hobli || ""}`.toLowerCase() : "";
function setPath(obj, path, v) { const ks = path.split("."); let o = obj; for (const k of ks.slice(0, -1)) o = o[k] ??= {}; o[ks.at(-1)] = v; }
function getPath(obj, path) { return path.split(".").reduce((o, k) => o?.[k], obj); }
function touch(keepSign = false) { const c = C(); if (c) { c.updated = Date.now(); if (!keepSign && c.signoff) c.signoff = null; saveCases(); } }

// A sample family to practise on (fictional names, test RTC).
sampleDied.family = () => { const s = uid, p = s(); return { landType: "self", members: [
  { id: s(), rel: "spouse", name: "Gowramma", age: "62", alive: true }, { id: s(), rel: "son", name: "Mahesh", age: "40", alive: true },
  { id: s(), rel: "son", name: "Suresh", age: "36", alive: true }, { id: s(), rel: "daughter", name: "Lakshmi", age: "34", alive: true, outside: true },
  { id: p, rel: "son", name: "Prakash", age: "", alive: false }, { id: s(), rel: "childSpouse", name: "Shobha", age: "33", alive: true, parentId: p },
  { id: s(), rel: "grandchild", name: "Anu", age: "9", alive: true, parentId: p }, { id: s(), rel: "mother", name: "Kariyamma", alive: false } ] }; };
function sampleDied() {
  const s = uid, a = s(), b = s(), d = s(), p = s();
  return newCase({ sample: true, problem: "died", applicant: { name: "Mahesh R.", phone: "90000 00000", relation: "son" }, consent: true,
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

const TEST_OWNERS = [{ name: "RAMAPPA BIN KARIYAPPA", extent: "2.10.00", category: "Raitha" }, { name: "SIDDAPPA BIN HANUMAPPA", extent: "1.05.00", category: "Raitha" }];
const sampleLand = (extra) => ({ district: worker?.district || "Chitradurga", taluk: worker?.taluk || "Holalkere", hobli: worker?.hobli || "", village: "Basavapura", survey: "6",
  owners: TEST_OWNERS, source: "test", flags: {}, courtCase: "no", fetchedAt: new Date().toISOString(), ...extra });
const SAMPLES = {
  died: { en: "Father died, no will", kn: "ತಂದೆ ತೀರಿಕೊಂಡರು, ಉಯಿಲು ಇಲ್ಲ", make: sampleDied },
  sold: { en: "Bought land on stamp paper only", kn: "ಕರಾರು ಮೇಲೆ ಖರೀದಿ", make: () => newCase({ sample: true, problem: "sold", consent: true,
    applicant: { name: "Manjunath K.", phone: "90000 00001", relation: "buyer" }, land: sampleLand({ ownerIndex: 1, ownerAlive: "yes" }),
    answers: { deed: "agreement" } }) },
  partition: { en: "Two brothers want to divide", kn: "ಇಬ್ಬರು ಸಹೋದರರ ಹಂಚಿಕೆ", make: () => newCase({ sample: true, problem: "partition", consent: true,
    applicant: { name: "Suresh R.", phone: "90000 00002", relation: "owner" }, land: sampleLand({ owners: [{ name: "MAHESH BIN RAMAPPA", extent: "1.05.00" }, { name: "SURESH BIN RAMAPPA", extent: "1.05.00" }], ownerIndex: 1, ownerAlive: "yes" }),
    answers: { allAlive: "yes", agree: "yes", how: "deed", sketch: "applied" } }) },
};

// ---------- views ----------
const STEP = {
  start: { en: "Problem", kn: "ಸಮಸ್ಯೆ" }, land: { en: "Land", kn: "ಜಮೀನು" }, details: { en: "Details", kn: "ವಿವರ" },
  death: { en: "Who died", kn: "ಮೃತರು" }, will: { en: "Will", kn: "ಉಯಿಲು" }, family: { en: "Family", kn: "ಕುಟುಂಬ" },
  photos: { en: "Papers", kn: "ದಾಖಲೆಗಳು" }, papers: { en: "Heirs agree", kn: "ಒಪ್ಪಿಗೆ" }, result: { en: "Result", kn: "ಫಲಿತಾಂಶ" },
};
const stepsFor = (c) => !c.problem ? ["start"] : c.problem === "died" ? ["start", "land", "photos", "death", "will", "family", "papers", "result"] : ["start", "land", "photos", "details", "result"];
const nextOf = (c, k, d = 1) => { const s = stepsFor(c); return s[s.indexOf(k) + d] || null; };
const pick = (path, opts, cls = "") => { const v = getPath(C(), path); return `<div class="pick ${cls}">${opts.map(([val, en, kn]) => `<button type="button" class="${String(v) === String(val) ? "on" : ""}" data-pick="${path}" data-v="${esc(val)}">${en}${kn ? `<span class="kn">${kn}</span>` : ""}</button>`).join("")}</div>`; };
const field = (path, label, { type = "text", ph = "", r = false } = {}) => `<label><span class="fl">${label}</span><input type="${type}" data-f="${path}" ${r ? "data-r" : ""} value="${esc(getPath(C(), path) ?? "")}" placeholder="${esc(ph)}"></label>`;
const govCard = (key, ask, path, ph = "") => { const g = GOV[key]; return `<div class="gov"><div class="gov__ic">${g.ab}</div><div class="gov__t"><b>${g.name} <span class="kn" style="display:inline">${g.kn}</span></b>${ask}${path ? `<input type="text" data-f="${path}" value="${esc(getPath(C(), path) ?? "")}" placeholder="${esc(ph)}">` : ""}</div><a class="btn btn--v btn--sm" href="${g.url}" target="_blank" rel="noopener">${ic("out", 16)} Open</a></div>`; };
const navC = (c, k, nextLabel) => nav(nextOf(c, k, -1), nextOf(c, k), nextOf(c, k) === "result" ? "See result" : nextLabel);
const nav = (prev, next, nextLabel = "Next") => `<div class="nav">${prev ? `<button class="btn" data-go="${prev}">Back</button>` : "<span></span>"}${next ? `<button class="btn btn--go" data-go="${next}">${nextLabel}</button>` : ""}</div>`;
const note = (kind, title, body = "") => `<div class="note note--${kind}"><b>${title}</b>${body ? `<div>${body}</div>` : ""}</div>`;
const relName = (m) => m.name || REL[m.rel]?.en || "—";

function render() {
  $("#who").innerHTML = worker ? `${esc(worker.name)} · ${esc(worker.taluk)}${worker.hobli ? `, ${esc(worker.hobli)}` : ""}` : "Set your area";
  if (!localStorage.getItem(LS.onboarded)) return onboarding();
  if (!worker) return profileModal(true);
  $("#demoBar").hidden = !cur || step === "result";
  if (!cur) return home();
  caseView();
}

// ---------- demo fill: fill the step on screen with sample answers (fictional people, the real Basavapura Sy. 6) ----------
// For rehearsals and the stage. The land step still asks Bhoomi and e-Chawadi live; everything typed is sample data.
const DEMO_PLACE = { district: "Chitradurga", taluk: "Holalkere", hobli: "Talya", village: "Basavapura", survey: "6" };
const notGov = (o) => !/gov|sarkar|ಸರ್ಕಾರ/i.test(`${o.category || ""} ${o.name || ""}`);
const FILL = {
  start: (c) => { c.problem ||= "died"; c.consent = true;
    c.applicant = { name: "Mahesh R.", phone: "90000 00000", relation: c.problem === "died" ? "son" : c.problem === "sold" ? "buyer" : "owner", ...Object.fromEntries(Object.entries(c.applicant || {}).filter(([, v]) => v)) }; },
  land: async (c) => { Object.assign(c.land, DEMO_PLACE); touch(); render(); await fetchRtc();
    const L = C().land; if (!L.owners?.length) Object.assign(L, { owners: TEST_OWNERS, source: "test", fetchedAt: new Date().toISOString() });
    const n = Math.max(0, L.owners.findIndex(notGov)); L.ownerIndex = n; L.ownerMatch = "yes"; L.courtCase ||= "no";
    if (c.problem !== "died") L.ownerAlive ||= "yes"; },
  details: (c) => { const a = (c.answers ||= {}); const S = SAMPLES[c.problem];
    for (let i = 0; i < 6; i++) for (const q of visibleQs(c.problem, a)) if (a[q.k] == null) a[q.k] = q.input ? "1188/2024-25 (sample)" : (q.opts.find(([v]) => ["registered", "yes", "deed", "have", "clean", "no"].includes(v)) || q.opts[0])[0];
    if (S && c.problem !== "died") { /* keep the sample's own answers when the sample is open */ } },
  death: (c) => { const L = c.land; const o = L.owners?.[L.ownerIndex ?? 0];
    Object.assign(c.deceased, { name: c.deceased.name || o?.name || "RAMAPPA BIN KARIYAPPA", sex: "male", religion: "Hindu", law: "hindu", dod: "2025-08-14", deathCert: "yes" });
    (c.gov ||= {}).deathCertNo ||= "D-2025-0000 (sample)"; },
  will: (c) => { c.will.has ||= "no"; },
  family: (c) => { if (!c.family.members.length) c.family = { ...sampleDied.family(), asked: { daughters: true, mother: true, predeceased: true } }; c.family.landType ||= "self"; },
  papers: (c) => { for (const m of heirsOf(c)) Object.assign(m, { consent: m.consent && m.consent !== "pending" ? m.consent : "agree", idSeen: true, idLast4: m.idLast4 || "0000", statement: m.statement || "Agrees to the change, said in person (sample)." });
    Object.assign(c.papers, { tree: "have", treeMatches: "yes" }); (c.gov ||= {}).treeNo ||= "NK-2025-0000 (sample)"; },
};
addEventListener("keydown", (e) => { if (!cur || $(".onb") || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || "") || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === "f" || e.key === "F") { e.preventDefault(); demoFill(e.shiftKey); } });
async function demoFill(all = false) {
  let c = C(); if (!c) return;
  do { const k = step; const f = FILL[k]; if (f) { agentSay("daari", `Demo fill: ${STEP[k]?.en || k}`, { hold: 2500 }); await f(c); c = C(); touch(); }
    const nx = nextOf(c, step); if (!nx) break; step = nx; render(); scrollTo({ top: 0, behavior: "smooth" });
    if (!all) break; await new Promise((r) => setTimeout(r, 350));
  } while (step !== "result");
  render();
}

function home() {
  const mine = cases.filter((c) => c.area === areaKey());
  $("#view").innerHTML = `
  <section class="hero">
    <h1>Land that won't move to the right name.</h1>
    <p class="lead">Start with what the family says. Vamsha checks it, step by step.<span class="kn">ಕುಟುಂಬ ಹೇಳಿದ್ದರಿಂದ ಆರಂಭಿಸಿ. ವಂಶ ಹಂತ ಹಂತವಾಗಿ ಪರಿಶೀಲಿಸುತ್ತದೆ.</span></p>
    <div class="hero__go"><button class="big" data-act="new">${ic("plus")} New case</button>
      <div class="samples"><span class="tiny muted">Practise:</span>${Object.entries(SAMPLES).map(([k, x]) => `<button class="chip" data-sample="${k}">${x.en}</button>`).join("")}</div></div>
  </section>
  <ol class="three">
    <li><span class="three__n">${ic("land", 22)}</span><b>Pick the problem</b><span>What the family says brought them in: a death, a sale, a split.</span><span class="kn">ಸಮಸ್ಯೆ ಆರಿಸಿ</span></li>
    <li><span class="three__n">${ic("papers", 22)}</span><b>Photograph the papers</b><span>Vamsha reads each paper and compares it with the live Bhoomi record.</span><span class="kn">ದಾಖಲೆಗಳ ಫೋಟೋ ತೆಗೆಯಿರಿ</span></li>
    <li><span class="three__n">${ic("result", 22)}</span><b>See what's missing</b><span>A plain list: ready, fix this, or stop. Then print the papers to file.</span><span class="kn">ಏನು ಬಾಕಿ ಇದೆ ನೋಡಿ</span></li>
  </ol>
  <section class="block">
    <div class="sect"><h2>Cases in ${esc(worker.taluk)}</h2><span class="tiny muted">${mine.length || "None yet"}</span></div>
    ${mine.length ? `<div class="cases">${mine.map((c) => { const v = verdict(c); const P = PROBLEMS[c.problem]; return `<button class="crow" data-open="${c.id}">
      <span class="crow__ic">${ic(P?.icon || "details", 20)}</span>
      <span class="crow__t"><b>${esc(c.applicant.name || c.deceased.name || "New case")}</b><span class="tiny muted">${esc(P?.en || "Problem not picked")} · ${esc([c.land.village, c.land.survey && `Sy. ${c.land.survey}`].filter(Boolean).join(" · ") || "land not added")}</span></span>
      <span class="pill lv-${v.level}">${esc(v.headline)}</span>
      <span class="tiny muted crow__id">${c.id}${c.sample ? " · sample" : ""}</span></button>`; }).join("")}</div>`
    : `<div class="empty">No cases yet. Press <b>New case</b> when a family walks in.</div>`}
  </section>
  <section class="block">
    <div class="sect"><h2>Government portals</h2><span class="tiny muted">Green: Vamsha reads these for you.</span></div>
    <div class="portals">${Object.values(GOV).map((g) => `<a class="portal ${g.live ? "portal--live" : ""}" href="${g.url}" target="_blank" rel="noopener"><span class="portal__ic">${g.ab}</span><span><b>${g.name}</b><span>${g.does}</span></span></a>`).join("")}</div>
  </section>`;
}

function caseView() {
  const c = C(); const v = verdict(c); const S = stepsFor(c);
  if (!S.includes(step)) step = "start";
  const state = (k) => { const its = v.items.filter((x) => x.where === k); if (its.some((x) => x.level === "red" || x.level === "stop")) return "bad"; if (its.length) return "warn"; return "done"; };
  const P = PROBLEMS[c.problem];
  $("#view").innerHTML = `
  <div class="casehead"><button class="back" data-act="home">← Cases</button>
    <span class="casehead__t">${P ? `${ic(P.icon, 16)} ${esc(P.en)}` : "New case"}</span><span class="tiny muted">${c.id}${c.sample ? " · sample" : ""}</span></div>
  <nav class="steps" aria-label="Steps" style="--n:${S.length}">${S.map((k, n) => { const st = k === step ? "on" : k !== "result" && c.seen?.[k] ? state(k) : "";
    return `<button class="step ${st}" data-go="${k}" ${S.length === 1 ? "disabled" : ""}><span class="step__n">${st === "done" ? ic("ok", 14) : st === "bad" ? "!" : n + 1}</span><span class="step__l">${STEP[k].en}<span class="kn">${STEP[k].kn}</span></span></button>`; }).join("")}</nav>
  <div class="casegrid"><section id="stepBody" class="stepbody">${VIEWS[step](c, v)}</section>${actsPanel(c)}</div>`;
  c.seen = { ...(c.seen || {}), [step]: true }; saveCases();
  if (step === "result") autoPlan(c, v);
}

const KINDS = { rtc: "Family's RTC copy", death: "Death certificate", will: "Will", tree: "Family tree certificate", other: "Other paper" };
const FIELDS = { rtc: ["owner", "survey number", "village", "extent"], death: ["name of the deceased", "date of death"], will: ["testator", "date of will", "beneficiaries"], tree: ["head of family", "members"], other: ["names", "survey number"] };
const SAMPLE_PAPERS = [["rtc", "papers/clean-rtc.png", "RTC copy"], ["rtc", "papers/fake-rtc.png", "Edited RTC copy"], ["death", "papers/clean-death.png", "Death certificate"], ["will", "papers/will-will.png", "Will"]];
// Real family papers kept on this machine (served by the desk's own server from local-records/papers, never in git).
let LOCAL_PAPERS = null;
async function loadLocalPapers() { if (LOCAL_PAPERS) return; LOCAL_PAPERS = [];
  try { if (await health()) { const r = await fetch("api/local-papers"); if (r.ok) LOCAL_PAPERS = (await r.json()).papers || []; } } catch {}
  if (LOCAL_PAPERS.length && document.querySelector("[data-samplepaper]")) render(); }
const VIEWS = {
  photos: (c) => { const P = c.photos || []; const L = c.land;
    return `<div class="card">
    <h1>Photograph the papers</h1><p class="lead">One photo per paper. Vamsha reads it and checks it against the government record.<span class="kn">ಪ್ರತಿ ದಾಖಲೆಗೆ ಒಂದು ಫೋಟೋ.</span></p>
    <div class="shoot"><label class="shoot__btn">${ic("papers", 26)}<span><b>Take or upload a photo</b><span class="tiny muted">Flat on a table, all four corners in view</span></span>
      <input type="file" id="shot" accept="image/*" capture="environment" hidden></label>
      <div class="shoot__kind"><span class="tiny muted">This paper is a</span>${Object.entries(KINDS).map(([k, x]) => `<button class="chip ${(c.nextKind || "rtc") === k ? "on" : ""}" data-kind="${k}">${x}</button>`).join("")}</div></div>
    ${(loadLocalPapers(), LOCAL_PAPERS?.length) ? `<div class="realp"><span class="tiny muted">The family's own papers on this desk</span>${LOCAL_PAPERS.map((x, i) => `<button class="realp__b" data-localpaper="${i}"><img src="local-papers/${encodeURIComponent(x.file)}" alt="" loading="lazy"><span>${esc(x.name)}</span></button>`).join("")}</div>` : ""}
    <p class="tiny muted">No paper at hand? Try a made-up page (for a made-up village, so it will not match a real Bhoomi record): ${SAMPLE_PAPERS.map(([k, f, n], i) => `<button class="link" data-samplepaper="${i}">${n}</button>`).join(" · ")}</p>
    ${!L.owners?.length ? note("warn", "Fetch the land record first", "On the Land step, so each paper can be compared with Bhoomi.") : ""}
    ${P.map((p, i) => paperCard(c, p, i)).join("")}
    ${navC(c, "photos")}</div>`; },
  start: (c) => `<div class="card">
    <h1>What brought them in?</h1><p class="lead">Pick what the family says. ಕುಟುಂಬದ ಸಮಸ್ಯೆ ಏನು?</p>
    <div class="tiles">${Object.entries(PROBLEMS).map(([k, x]) => `<button class="tile ${c.problem === k ? "on" : ""}" data-problem="${k}"><span class="tile__ic">${ic(x.icon, 24)}</span><span class="tile__t"><b>${x.en}</b><span class="kn">${x.kn}</span></span>${c.problem === k ? `<span class="tile__ok">${ic("ok", 16)}</span>` : ""}</button>`).join("")}</div>
    ${c.problem ? `<div class="sub">
      <h3>Who is asking?</h3>
      <div class="row">${field("applicant.name", "Name · ಹೆಸರು", { ph: "e.g. Mahesh R." })}${field("applicant.phone", "Phone · ಫೋನ್", { type: "tel", ph: "10 digits" })}</div>
      <div class="q"><span class="ql">They are…</span>${pick("applicant.relation", c.problem === "died" ? [["son", "Son", "ಮಗ"], ["daughter", "Daughter", "ಮಗಳು"], ["spouse", "Wife / Husband", "ಪತ್ನಿ / ಪತಿ"], ["other", "Other heir", "ಇತರೆ"]]
        : [["owner", "Owner", "ಮಾಲೀಕರು"], ["buyer", "Buyer", "ಖರೀದಿದಾರರು"], ["family", "Family of owner", "ಮಾಲೀಕರ ಕುಟುಂಬ"], ["other", "Other", "ಇತರೆ"]])}</div>
      <label class="ask"><input type="checkbox" data-check="consent" ${c.consent ? "checked" : ""}><span>I read this to them and they agree: <i>“Your papers are used only for this case, seen by the café and the government office, and deleted after 90 days.”</i><span class="kn">ನಿಮ್ಮ ದಾಖಲೆಗಳು ಈ ಪ್ರಕರಣಕ್ಕೆ ಮಾತ್ರ; 90 ದಿನಗಳ ನಂತರ ಅಳಿಸಲಾಗುತ್ತದೆ.</span></span></label>
    </div>` : ""}
    ${c.problem ? navC(c, "start") : ""}</div>`,

  land: (c) => { const L = c.land;
    const died = c.problem === "died";
    const owners = L.owners?.length ? `<div class="q"><span class="ql">${died ? `Which owner died? <span class="kn" style="display:inline">ಯಾರು ತೀರಿಕೊಂಡರು?</span>` : `Which owner is this about? <span class="kn" style="display:inline">ಯಾವ ಮಾಲೀಕರ ಬಗ್ಗೆ?</span>`}</span>
      <div class="owners">${L.owners.map((o, n) => `<button class="owner ${L.ownerMatch === "yes" && L.ownerIndex === n ? "on" : ""}" data-owner="${n}"><span><b>${esc(o.name)}</b><span class="kn">${esc([o.extent && `${o.extent} acres`, o.category].filter(Boolean).join(" · "))}</span></span>${L.ownerMatch === "yes" && L.ownerIndex === n ? ic("ok") : ""}</button>`).join("")}</div>
      ${died ? pick("land.ownerMatch", [["ancestor", "Grandparent is on it", "ಅಜ್ಜ/ಅಜ್ಜಿ ಹೆಸರು"], ["other", "None of them", "ಯಾರೂ ಅಲ್ಲ"]], "pick--sm") : ""}
      ${!died && L.ownerIndex != null ? `<div class="q"><span class="ql">Is ${esc(L.owners[L.ownerIndex].name)} alive today? <span class="kn" style="display:inline">ಇಂದು ಬದುಕಿದ್ದಾರೆಯೇ?</span></span>${pick("land.ownerAlive", [["yes", "Alive", "ಬದುಕಿದ್ದಾರೆ"], ["no", "Has died", "ತೀರಿಕೊಂಡಿದ್ದಾರೆ"], ["unsure", "Not sure", "ಗೊತ್ತಿಲ್ಲ"]])}
        ${L.ownerAlive === "no" ? note("warn", "Then this is an inheritance case first", `<button class="btn btn--sm" data-act="toDied" style="margin-top:8px">Switch to “Owner died”</button>`) : L.ownerAlive === "unsure" ? note("warn", "Find out before going on", "Never assume. Ask the family or the Village Accountant.") : ""}</div>` : ""}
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
    ${navC(c, "land")}</div>`; },

  details: (c, v) => { const a = c.answers || {}; const qs = visibleQs(c.problem, a); const mine = v.items.filter((x) => x.where === "details");
    const H = { sold: "About the sale", gift: "About the gift", partition: "About the division", correction: "What is wrong", stuck: "About the application", check: "Before selling or a loan", dispute: "About the claim" };
    return `<div class="card">
    <h1>${H[c.problem] || "Details"}</h1><p class="lead">A few questions. Pick what their papers show, not what they hope.<span class="kn">ದಾಖಲೆಯಲ್ಲಿ ಇರುವುದನ್ನು ಮಾತ್ರ ಆರಿಸಿ.</span></p>
    ${qs.map((q) => { const id = `answers.${q.k}`;
      if (q.input) return `<div class="q">${q.portal ? govCard(q.portal, q.input, id, q.input) : field(id, q.input)}</div>`;
      return `<div class="q"><span class="ql">${q.q} <span class="kn" style="display:inline">${q.kn || ""}</span></span>${pick(id, q.opts)}${q.portal ? govCard(q.portal, GOV[q.portal].does, null) : ""}</div>`; }).join("")}
    ${mine.length ? `<div class="found">${mine.map((x) => note(x.level === "amber" ? "warn" : "bad", esc(x.title), esc(x.todo))).join("")}</div>` : note("ok", "Nothing found here so far.")}
    ${navC(c, "details")}</div>`; },

  death: (c) => { const d = c.deceased; return `<div class="card">
    <h1>Who died?</h1><p class="lead">ತೀರಿಕೊಂಡವರ ವಿವರ.</p>
    <div class="row">${field("deceased.name", "Name as on the RTC")}${field("deceased.dod", "Date of death", { type: "date" })}</div>
    <div class="q"><span class="ql">Man or woman</span>${pick("deceased.sex", [["male", "Man", "ಗಂಡು"], ["female", "Woman", "ಹೆಣ್ಣು"]])}</div>
    <div class="q"><span class="ql">Religion <span class="kn" style="display:inline">ಧರ್ಮ</span></span>${pick("deceased.religion", [["Hindu", "Hindu"], ["Jain", "Jain"], ["Sikh", "Sikh"], ["Buddhist", "Buddhist"], ["Muslim", "Muslim"], ["Christian", "Christian"], ["Other", "Other"]], "pick--sm")}
      ${d.law && d.law !== "hindu" ? note("warn", "Different succession law", "Vamsha won't work out shares. Send them to free legal aid for the heir list.") : ""}</div>
    <div class="q"><span class="ql">Death certificate <span class="kn" style="display:inline">ಮರಣ ಪ್ರಮಾಣಪತ್ರ</span></span>${pick("deceased.deathCert", [["yes", "They have it", "ಇದೆ"], ["lost", "Lost", "ಕಳೆದುಹೋಗಿದೆ"], ["no", "Never registered", "ನೋಂದಾಯಿಸಿಲ್ಲ"]])}
      ${d.deathCert === "no" ? note("warn", "Register the death late at the taluk office", "Hospital papers or a panchayat letter as proof.") : ""}
      ${govCard("sevasindhu", d.deathCert === "lost" ? "Download it again with the family's phone OTP." : "Check or download it with the family's phone OTP. Write the certificate number.", "gov.deathCertNo", "Certificate / registration no.")}</div>
    ${navC(c, "death")}</div>`; },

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
    ${navC(c, "will")}</div>`; },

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
    ${navC(c, "family")}</div>`; },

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
    ${navC(c, "papers")}</div>`; },

  result: (c, v) => { const lv = v.level; const t = c.track || {}; const died = c.problem === "died";
    const so = c.signoff; const now = Date.now(); const stale = so && now > so.expires; const needs2 = lv === "red" || lv === "stop";
    const ist = (ms) => new Date(ms).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) + " IST";
    const docs = died ? [["statement", "Family statement"], ["form1", "Form-1 for the Village Accountant"], ["bring", "What to bring"]] : [["bring", "What to bring"], ["summary", "Case summary for the office"]];
    return `<div class="verdict lv-${lv}"><div class="verdict__ic">${ic(lv === "ok" ? "ok" : lv === "amber" ? "warn" : "stop", 30)}</div><div><h2>${esc(v.headline || "Checked")}</h2><span class="kn">${esc(v.kn)}</span></div></div>
    ${v.items.length ? `<div class="card"><h3>To do</h3><div class="todo">${v.items.map((x) => `<button data-go="${x.where || "start"}"><span class="dot lv-${x.level}"></span><span><b>${esc(x.title)}</b><small>${esc(x.todo)}</small></span><span class="todo__go">${STEP[x.where]?.en || ""} →</span></button>`).join("")}</div></div>` : ""}
    <div class="card sign ${so ? stale ? "sign--stale" : "sign--on" : ""}"><h3>Checked by a person</h3>
      ${so ? `<p><b>${esc(so.by)}</b>${so.second ? ` and <b>${esc(so.second)}</b>` : ""} · true as of ${ist(so.at)}</p>
        <p class="tiny ${stale ? "" : "muted"}">${stale ? "Stale: more than 72 hours old. Fetch the RTC again and check again." : `Expires ${ist(so.expires)}. Any change clears it.`}</p>
        <button class="btn btn--sm" data-act="unsign">Clear</button>`
      : `<p class="tiny muted">Vamsha decides nothing. You read every line above, then sign.${needs2 ? " Red result: a second person checks too." : ""}</p>
        <div class="row" style="align-items:end">${needs2 ? `<label><span class="fl">Second person</span><input type="text" id="second" placeholder="Name of the second checker"></label>` : ""}<div style="flex:0 0 auto"><button class="btn btn--go" data-act="sign">${ic("ok", 18)} I checked this · ${esc(worker.name)}</button></div></div>`}</div>
    <div class="card"><h3>Next steps</h3><div id="planOut">${c.plan ? planHtml(c.plan) : `<p class="muted tiny">The route planner is thinking…</p>`}</div>
      <div class="docs"><button class="btn btn--sm" data-act="explain">Note for the family (ಕನ್ನಡ + English)</button></div><div id="explainOut">${c.explain ? `<div class="agentout">${esc(c.explain.kn)}<br><br>${esc(c.explain.en)}<div class="src">${esc(c.explain.src)}</div></div>` : ""}</div></div>
    <div class="card"><h3>Papers to print</h3><div class="docs">${docs.map(([k, l]) => `<button class="btn ${k === "form1" && lv === "ok" && so && !stale ? "btn--go" : ""}" data-doc="${k}">${ic("print", 18)} ${l}</button>`).join("")}</div>
      ${died && !(lv === "ok" && so && !stale) ? `<p class="tiny muted">Form-1 prints as a draft until the result is green and signed.</p>` : ""}
      ${lv === "red" || c.problem === "dispute" ? govCard("kslsa", "Free lawyer, from the District Legal Services Authority.", null) : ""}</div>
    ${died || c.problem === "sold" || c.problem === "gift" ? `<div class="card"><h3>After filing</h3><p class="tiny muted">Tick each stage as it happens.</p>
      <div class="row" style="margin:10px 0">${field("track.ack", "Acknowledgement / MR no.", { ph: "after filing" })}</div>
      <div class="track">${TRACK.map((s) => `<label class="tstep ${t[s.key] ? "done" : ""}"><input type="checkbox" data-check="track.${s.key}" ${t[s.key] ? "checked" : ""}><div><b>${s.en}</b><span class="kn">${s.kn}</span><small>${s.hint}</small></div></label>`).join("")}</div>
      <div style="margin-top:12px">${govCard("echawadi", "See the mutation status for the village.", null)}</div>
      <button class="btn btn--sm" style="margin-top:12px" data-act="objection">Someone filed an objection</button>
      ${t.objection ? note("bad", "Objection filed: this is now a dispute", "It goes to the Assistant Commissioner (KLR s.136). Help them with free legal aid.") : ""}</div>` : ""}
    ${navC(c, "result")}`; },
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
  const draft = kind === "form1" && (v.level !== "ok" || !c.signoff || Date.now() > c.signoff.expires);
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
    summary: `<h1>Case summary</h1><p class="kn">ಪ್ರಕರಣದ ಸಾರಾಂಶ</p>
      <p><b>Problem:</b> ${esc(PROBLEMS[c.problem]?.en || "")}<br><b>Land:</b> survey no. ${esc(L.survey || "____")}, ${esc(place)}<br><b>Owner on RTC:</b> ${esc(owner)}${L.ownerAlive ? ` (${L.ownerAlive === "yes" ? "alive" : L.ownerAlive === "no" ? "died" : "not known"})` : ""}<br><b>Asked by:</b> ${esc(c.applicant.name || "")} (${esc(c.applicant.relation || "")})</p>
      ${tbl(visibleQs(c.problem, c.answers || {}).map((q) => `<tr><td>${esc(q.q || q.input)}</td><td>${esc((q.opts?.find((o) => o[0] === c.answers?.[q.k]) || [])[1] || c.answers?.[q.k] || "not answered")}</td></tr>`), ["Question", "Answer"])}
      <p><b>Result:</b> ${esc(v.headline)}</p><ol>${v.items.map((x) => `<li><b>${esc(x.title)}</b> ${esc(x.todo)}</li>`).join("")}</ol>
      ${c.signoff ? `<p>Checked by ${esc(c.signoff.by)}${c.signoff.second ? ` and ${esc(c.signoff.second)}` : ""}, true as of ${new Date(c.signoff.at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} IST. Vamsha decides nothing; the office decides.</p>` : "<p>Not signed by a person yet.</p>"}`,
    bring: `<h1>What to bring</h1><p class="kn">ಏನು ತರಬೇಕು</p><ol>${v.items.map((x) => `<li><b>${esc(x.title)}</b><br>${esc(x.todo)}</li>`).join("") || "<li>Nothing more. File Form-1 at the Village Accountant.</li>"}</ol>
      <p>Always: ${c.problem === "died" ? "Aadhaar card of every heir, death certificate, family tree certificate" : "Aadhaar card of the applicant, the deed or order, an EC from Kaveri"}, RTC of survey no. ${esc(L.survey || "")}.</p>`,
  };
  const w = open("", "_blank"); if (!w) return toast("Allow pop-ups to print.");
  w.document.write(`<!doctype html><title>${kind} · ${c.id}</title><style>body{font:15px/1.5 "Anek Kannada",system-ui;max-width:760px;margin:30px auto;padding:0 20px;color:#1c2b22}h1{font-size:22px;margin:0}.kn{color:#666;margin-top:2px}table{width:100%;border-collapse:collapse;margin:14px 0}th,td{border:1px solid #999;padding:6px 8px;text-align:left}.sigs{display:flex;flex-wrap:wrap;gap:18px;margin-top:28px}.sig{width:200px;border-top:1px solid #333;padding-top:4px;font-size:14px}.sig span{color:#777;font-size:12px}.draft{border:2px solid #b8893a;color:#8a6420;padding:8px 12px;margin-bottom:16px;font-weight:600}.foot{margin-top:30px;font-size:12px;color:#777}</style>
    ${draft ? `<div class="draft">DRAFT — not ready to file: ${esc(v.headline)}</div>` : ""}${c.sample ? `<div class="draft">SAMPLE FAMILY — practice only</div>` : ""}
    ${bodies[kind]}<p class="foot">Prepared at ${esc(worker.cafe || "the JanAI Café")} by ${esc(worker.name)} on ${new Date().toLocaleDateString()} · case ${c.id}. Check the current form and format at the office.</p><script>onload=()=>print()<\/script>`);
  w.document.close();
}

// ---------- papers: photo -> straighten -> read (Sarvam) -> fields (Lyzr reader) -> compare with Bhoomi -> checks (Lyzr skeptic) ----------
const normName = (x) => String(x || "").toUpperCase().replace(/[^A-Z\u0C80-\u0CFF ]/g, " ").replace(/\b(BIN|W\/O|S\/O|D\/O|WIFE OF|SON OF)\b/g, " ").replace(/\s+/g, " ").trim();
const nameHit = (a, b) => { const A = normName(a).split(" ").filter((w) => w.length > 2), B = new Set(normName(b).split(" ")); return A.length && A.filter((w) => B.has(w)).length >= Math.min(2, A.length); };
function compareRows(c, p) {
  const f = Object.fromEntries((p.fields || []).map((x) => [x.key, x.value])); const L = c.land; const rows = [];
  if (p.kind === "rtc") {
    if (f.owner) rows.push(["Owner", f.owner, L.owners?.length ? L.owners.map((o) => o.name).join("; ") : null, L.owners?.length ? L.owners.some((o) => nameHit(f.owner, o.name) || nameHit(o.name, f.owner)) : null]);
    if (f["survey number"]) rows.push(["Survey no.", f["survey number"], L.survey || null, L.survey ? String(f["survey number"]).replace(/\s/g, "").startsWith(String(L.survey).replace(/\s/g, "")) : null]);
    if (f.village) rows.push(["Village", f.village, L.village || null, L.village ? normName(f.village).includes(normName(L.village)) || normName(L.village).includes(normName(f.village)) : null]);
    if (f.extent) rows.push(["Extent", f.extent, L.owners?.[L.ownerIndex ?? 0]?.extent || null, null]);
  } else if (p.kind === "death") {
    if (f["name of the deceased"]) rows.push(["Name", f["name of the deceased"], c.deceased.name || L.owners?.[L.ownerIndex ?? 0]?.name || null, (c.deceased.name || L.owners?.length) ? nameHit(f["name of the deceased"], c.deceased.name || L.owners[L.ownerIndex ?? 0]?.name) : null]);
    if (f["date of death"]) rows.push(["Date of death", f["date of death"], c.deceased.dod || null, null]);
  } else for (const [k, v] of Object.entries(f)) rows.push([k, v, null, null]);
  return rows;
}
function paperCard(c, p, i) {
  const rows = compareRows(c, p); const bad = rows.filter((r) => r[3] === false).length;
  return `<div class="pcard">
    <img src="${p.thumb}" alt="${esc(KINDS[p.kind])}">
    <div class="pcard__b"><div class="pcard__h"><b>${esc(KINDS[p.kind])}</b>${p.sample ? `<span class="tiny muted">sample page</span>` : ""}<button class="link" data-delpaper="${i}">Remove</button></div>
      ${p.status === "reading" ? `<p class="tiny"><span class="live-dot"></span> ${esc(p.stage || "Reading…")}</p>` : ""}
      ${p.note ? `<p class="tiny muted">${esc(p.note)}</p>` : ""}
      ${p.status === "failed" ? note("warn", "Could not read this photo", esc(p.why || "") + " Retake it flat and bright, or type the key lines on the next steps.") : ""}
      ${rows.length ? `<table class="cmp"><tr><th></th><th>On the paper</th><th>Bhoomi (official)</th><th></th></tr>${rows.map(([k, a, b, ok]) => `<tr class="${ok === false ? "bad" : ok ? "ok" : ""}"><td>${esc(k)}</td><td>${esc(a)}</td><td>${b == null ? `<span class="muted">—</span>` : esc(b)}</td><td>${ok === false ? "Does not match" : ok ? "Matches" : ""}</td></tr>`).join("")}</table>` : ""}
      ${bad ? note("bad", `${bad} thing(s) on this paper do not match the official record`, "Trust the government copy. Ask the family where this paper came from.") : rows.some((r) => r[3]) ? note("ok", "Matches the official record", "") : ""}
      ${p.checks?.length ? `<div class="checks"><b class="tiny">Check before trusting it</b>${p.checks.map((x) => `<div><b>${esc(x.title)}</b> <span class="muted">${esc(x.why)}</span></div>`).join("")}</div>` : ""}
      ${p.rejected?.length ? note("warn", "Set aside: the reader agent wrote something that is not on the paper", p.rejected.map((x) => `${esc(x.key)}: “${esc(x.value)}”`).join("<br>")) : ""}
      ${p.lines?.length ? `<details open><summary class="tiny">What was read (${p.lines.length} lines)</summary><pre>${esc(p.lines.join("\n"))}</pre></details>` : ""}
    </div></div>`;
}
const loadImg = (src) => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = src; });
async function prepare(src) {
  const img = await loadImg(src); const k = Math.min(1, 2000 / Math.max(img.naturalWidth, img.naturalHeight));
  let cv = document.createElement("canvas"); cv.width = Math.round(img.naturalWidth * k); cv.height = Math.round(img.naturalHeight * k);
  let x = cv.getContext("2d"); x.drawImage(img, 0, 0, cv.width, cv.height); const did = [];
  try { let px = x.getImageData(0, 0, cv.width, cv.height); const page = findPage(toGrey(px.data, cv.width, cv.height), cv.width, cv.height);
    if (page?.ok) { const out = warp(px.data, cv.width, cv.height, page.quad, { maxSide: 2000 }); if (out) { cv = document.createElement("canvas"); cv.width = out.w; cv.height = out.h; x = cv.getContext("2d"); x.putImageData(new ImageData(out.rgba, out.w, out.h), 0, 0); did.push("page corners found, angle undone"); } }
    px = x.getImageData(0, 0, cv.width, cv.height); const sk = estimateSkew(toGrey(px.data, cv.width, cv.height), cv.width, cv.height);
    if (sk.confident && Math.abs(sk.angle) >= 0.5) { const r = (-sk.angle * Math.PI) / 180, W = cv.width, H = cv.height; const R2 = document.createElement("canvas");
      R2.width = Math.round(Math.abs(W * Math.cos(r)) + Math.abs(H * Math.sin(r))); R2.height = Math.round(Math.abs(W * Math.sin(r)) + Math.abs(H * Math.cos(r)));
      const y = R2.getContext("2d"); y.fillStyle = "#fff"; y.fillRect(0, 0, R2.width, R2.height); y.translate(R2.width / 2, R2.height / 2); y.rotate(r); y.drawImage(cv, -W / 2, -H / 2); cv = R2; did.push(`text levelled ${Math.abs(sk.angle)}°`); } } catch {}
  const t = document.createElement("canvas"); const tk = 320 / Math.max(cv.width, cv.height); t.width = Math.round(cv.width * tk); t.height = Math.round(cv.height * tk); t.getContext("2d").drawImage(cv, 0, 0, t.width, t.height);
  return { jpeg: cv.toDataURL("image/jpeg", 0.85), thumb: t.toDataURL("image/jpeg", 0.7), did };
}
// Fields when the reader agent is not reachable: the label before a colon, in the paper's own words.
function quickFields(kind, lines) {
  const find = (re) => { for (const l of lines) { const m = l.match(re); if (m) return m[1].split(" / ").pop().trim(); } return null; };
  const f = kind === "rtc" ? { owner: find(/(?:Khatedar|Owner)[^:]*:\s*(.+)/i), "survey number": find(/Survey No[^:]*:\s*([\w\/-]+)/i), village: find(/Village[^:]*:\s*(.+)/i), extent: find(/(?:Total extent|extent)[^:]*:\s*([\d.-]+)/i) }
    : kind === "death" ? { "name of the deceased": find(/(?:Name of the deceased|Name)[^:]*:\s*(.+)/i), "date of death": find(/Date of death[^:]*:\s*([\d\/.-]+)/i) }
    : kind === "will" ? { testator: find(/Testator[^:]*:\s*(.+)/i), "date of will": find(/Date of will[^:]*:\s*(.+)/i) } : {};
  if (kind === "rtc") { // Kannada-only labels, as on old pahani and patta papers
    f.owner ||= find(/(?:ಮಾಲೀಕರ ಹೆಸರು|ಸ್ವಾಮಿಯ ಹೆಸರು|ಖಾತೆದಾರ[^:]*)\s*:\s*(.+)/);
    f["survey number"] ||= find(/ಸರ್ವ[ೆೇ]\s*(?:ನಂ\.?|ಸಂಖ್ಯೆ)\s*:?\s*([\d][\d\/-]*)/);
    f.village ||= find(/ಗ್ರಾಮ(?:ದ ಹೆಸರು)?\s*:\s*(.+)/);
    f.extent ||= find(/ವಿಸ್ತೀರ್ಣ\s*:\s*(.+)/);
    const h = lines.findIndex((l) => /ಸರ್ವ[ೆೇ] ಸಂಖ್ಯೆ/.test(l) && /ವಿಸ್ತೀರ್ಣ/.test(l)); // table: "1. 287 2.17 ಎಕರೆ" under its header
    const row = h >= 0 && lines[h + 1]?.match(/^\s*\d+\.?\s+([\d\/-]+)\s+(?:.*?\s)?([\d.]+\s*(?:ಎಕರೆ|ಗುಂಟೆ).*)$/);
    if (row) { f["survey number"] ||= row[1]; f.extent ||= row[2]; }
  }
  return Object.entries(f).filter(([, v]) => v).map(([key, value]) => ({ key, value }));
}
async function addPhoto(src, sample = false) {
  const c = C(); const kind = c.nextKind || "rtc"; const p = { kind, status: "reading", stage: "Straightening the photo…", sample, at: Date.now() };
  (c.photos ||= []).push(p); touch(); render();
  const prep = await prepare(src); p.thumb = prep.thumb; p.note = prep.did.length ? `Straightened: ${prep.did.join(", ")}` : ""; p.stage = "Reading with Sarvam Vision (live)…"; touch(); render();
  agentSay("skeptic", "Reading the paper…", { working: true });
  let r = null; try { r = (await health()) ? await api("api/read", { image: prep.jpeg.split(",")[1] }) : null; } catch (e) { p.why = e.message; }
  const lines = r?.a?.lines || r?.b?.lines || [];
  if (!lines.length) { p.status = "failed"; p.why ||= r?.reason || "no server"; logAct("reader", "Tried to read a paper", "not read", p.why); agentSay("skeptic", "I couldn't read that one.", { hold: 6000 }); touch(); return render(); }
  p.lines = lines; logAct("reader", `Read the ${KINDS[kind].toLowerCase()}`, r.a ? "Sarvam Vision, live" : "Bhashini, live", `${lines.length} lines`);
  p.stage = "Finding the fields…"; touch(); render();
  const fr = await agent("reader", { kind, lines, keys: FIELDS[kind] }, "skeptic", "Finding the owner, survey and extent…");
  // Code gate: keep an agent's value only if it is printed on the paper; anything else is set aside and named.
  // Whole value only: "17 ಎಕರೆ" cut from "2.17 ಎಕರೆ" does not count.
  const onPaper = (v) => { const n = (x) => String(x).replace(/\s+/g, " ").trim(); const e = n(v).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(`(^|[^\\d./])${e}($|[^\\d./])`); return !!n(v) && lines.some((l) => re.test(n(l))); };
  const said = fr.out?.fields?.filter((x) => x.value) || [];
  p.fields = said.filter((x) => onPaper(x.value)); p.rejected = said.filter((x) => !onPaper(x.value));
  for (const q of quickFields(kind, lines)) if (!p.fields.some((x) => x.key === q.key)) p.fields.push(q);
  if (p.rejected.length) logAct("reader", "Set aside the agent's reading", "code check", p.rejected.map((x) => `${x.key}: "${x.value}" is not on the paper`).join("; "));
  p.stage = "Comparing with Bhoomi…"; touch(); render();
  const ck = await agent("skeptic", { kind: KINDS[kind], fields: Object.fromEntries(p.fields.map((x) => [x.key, x.value])) }, "skeptic", "What should you check on this paper?");
  p.checks = ck.out?.checks || [];
  const bad = compareRows(c, p).filter((x) => x[3] === false).length;
  if (bad) logAct("skeptic", "Compared the paper with Bhoomi", "code check", `${bad} field(s) do not match the official record`);
  else if (compareRows(c, p).some((x) => x[3])) logAct("skeptic", "Compared the paper with Bhoomi", "code check", "matches the official record");
  agentSay("skeptic", bad ? `${bad} thing(s) don't match Bhoomi. Look closely.` : "Read. Check the table.", { hold: 7000 });
  p.status = "read"; delete p.stage; touch(); render();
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
    logAct("bhoo", `Read the official RTC for Sy. No. ${L.survey}, ${L.village}`, r.source === "saved" ? "Bhoomi, saved copy" : "Bhoomi, live", `${L.owners.length} owner(s): ${L.owners.slice(0, 2).map((o) => o.name).join(", ")}${L.owners.length > 2 ? "…" : ""}`);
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
  logAct("bhoo", "Checked revenue court cases", r.status === "fetched" ? (r.source === "saved" ? "e-Chawadi, saved copy" : "e-Chawadi, live") : "not reached", r.status === "fetched" ? r.summary : r.reason);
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
function toast(t) { agentSay("daari", t, { hold: 4000 }); }

// ---------- first run: the surveyor's sketch ----------
// One plot, drawn in survey ink, changes with each screen: the owner's name; a line to the live portals;
// the heirs' shares; the family's seal and the worker's signature. The lines draw themselves like a pen.
const SCENES = [
  { t: "A family's land, still in the old owner's name.", kn: "ಹಳೆಯ ಮಾಲೀಕರ ಹೆಸರಿನಲ್ಲೇ ಇರುವ ಜಮೀನು.", b: "You help them change it, one question at a time." },
  { t: "The government record, read live.", kn: "ಸರ್ಕಾರಿ ದಾಖಲೆ, ನೇರವಾಗಿ.", b: "Type the survey number. Vamsha asks Bhoomi and e-Chawadi while the family watches." },
  { t: "Who gets what, in plain words.", kn: "ಯಾರಿಗೆ ಎಷ್ಟು, ಸರಳವಾಗಿ.", b: "A will, or the law's equal shares. Vamsha lists what is missing before anyone files." },
  { t: "The family agrees first. You sign.", kn: "ಮೊದಲು ಕುಟುಂಬದ ಒಪ್ಪಿಗೆ. ನಂತರ ನಿಮ್ಮ ಸಹಿ.", b: "Nothing is taken without their consent, and every result carries your name and the time." },
];
const PLOT = "M78 92 L186 70 L262 104 L248 214 L150 236 L70 198 Z";
const SKETCH = `<svg class="sk" viewBox="0 0 400 320" role="img" aria-label="A survey sketch of one plot of land">
  <g class="sk__grid">${Array.from({ length: 9 }, (_, i) => `<path d="M${20 + i * 45} 10V310"/>`).join("")}${Array.from({ length: 7 }, (_, i) => `<path d="M10 ${20 + i * 47}H390"/>`).join("")}</g>
  <g class="sk__nb"><path d="M78 92 L60 30 L170 22 L186 70"/><path d="M262 104 L330 64 L360 150 L248 214"/><path d="M70 198 L40 280 L160 300 L150 236"/><path d="M248 214 L300 290 L160 300"/></g>
  <path class="sk__plot" pathLength="1" d="${PLOT}"/>
  <text class="sk__sy" x="100" y="124">Sy. 6</text>
  <g class="sk__owner"><text x="100" y="152">Ramappa</text><path class="sk__strike" pathLength="1" d="M96 146 H178"/></g>
  <g class="sk__live"><path class="sk__wire" d="M262 104 C300 84 316 60 336 44"/><path class="sk__wire" d="M262 104 C310 112 330 112 350 104"/>
    <circle class="sk__pulse" r="4"><animateMotion dur="1.8s" repeatCount="indefinite" path="M262 104 C300 84 316 60 336 44"/></circle>
    <circle class="sk__pulse" r="4"><animateMotion dur="2.2s" repeatCount="indefinite" begin=".6s" path="M262 104 C310 112 330 112 350 104"/></circle>
    <g class="sk__stamp" transform="translate(336 44)"><circle r="17"/><text y="4">BH</text></g>
    <g class="sk__stamp" transform="translate(354 104)"><circle r="17"/><text y="4">EC</text></g></g>
  <g class="sk__split"><path pathLength="1" d="M130 81 L112 218"/><path pathLength="1" d="M200 76 L196 226"/>
    <text x="85" y="200">1/3</text><text x="142" y="200">1/3</text><text x="208" y="200">1/3</text></g>
  <g class="sk__seal" transform="translate(298 250)"><circle r="26"/><circle r="20"/><text y="7">ವ</text></g>
  <path class="sk__sign" pathLength="1" d="M330 268 c10 -18 18 -4 12 6 s 14 -20 22 -8 s 8 10 18 -2 s 10 4 20 0"/>
</svg>`;
let scene = 0;
function onboarding() {
  if (!$(".onb")) $("#modal").innerHTML = `<div class="onb" role="dialog" aria-modal="true" aria-label="Welcome to Vamsha">
    <div class="onb__art" data-scene="0">${SKETCH}</div>
    <div class="onb__words"><div id="onbText"></div>
      <div class="onb__foot"><div class="chain" aria-hidden="true">${SCENES.map(() => "<i></i>").join("")}</div>
        <div class="onb__btns"><button class="link" data-act="onbSkip">Skip</button><button class="btn" data-act="onbBack" id="onbBack">Back</button><button class="btn btn--go" data-act="onbNext" id="onbNext"></button></div></div></div>
  </div>`;
  const s = SCENES[scene], last = scene === SCENES.length - 1;
  $(".onb__art").dataset.scene = scene;
  $("#onbText").innerHTML = `<div class="onb__in" key="${scene}"><h1>${s.t}</h1><p class="kn">${s.kn}</p><p class="lead">${s.b}</p></div>`;
  $(".chain").style.setProperty("--p", scene / (SCENES.length - 1));
  [...$(".chain").children].forEach((x, n) => x.classList.toggle("on", n <= scene));
  $("#onbBack").hidden = !scene; $("#onbNext").textContent = last ? "Set up my desk" : "Next";
  $("#onbNext").focus({ preventScroll: true });
}
function onbDone() { localStorage.setItem(LS.onboarded, "1"); scene = 0; $("#modal").innerHTML = ""; render(); }
addEventListener("keydown", (e) => { if (!$(".onb")) return;
  if (e.key === "ArrowRight") { if (scene < SCENES.length - 1) { scene++; onboarding(); } }
  else if (e.key === "ArrowLeft") { if (scene) { scene--; onboarding(); } }
  else if (e.key === "Escape") onbDone(); });

function profileModal(first = false) {
  const w = worker || { name: "Meena", cafe: "JanAI Café, Holalkere", district: "Chitradurga", taluk: "Holalkere", hobli: "Talya", village: "Basavapura" };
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
  const t = e.target.closest("[data-kind],[data-samplepaper],[data-localpaper],[data-delpaper],[data-act],[data-go],[data-pick],[data-open],[data-owner],[data-mp],[data-doc],[data-choice],[data-problem],[data-sample]"); if (!t) return;
  const c = C(); const a = t.dataset;
  if (a.go) { step = a.go; render(); scrollTo({ top: 0, behavior: "smooth" }); return; }
  if (a.kind) { c.nextKind = a.kind; touch(); return render(); }
  if (a.localpaper != null) { const x = LOCAL_PAPERS[+a.localpaper]; c.nextKind = x.kind; return addPhoto(`local-papers/${encodeURIComponent(x.file)}`, false); }
  if (a.samplepaper != null) { const [k, f] = SAMPLE_PAPERS[+a.samplepaper]; c.nextKind = k; return addPhoto(f, true); }
  if (a.delpaper != null) { c.photos.splice(+a.delpaper, 1); touch(); return render(); }
  if (a.open) { cur = a.open; const oc = C(); step = oc.signoff ? "result" : "start"; return render(); }
  if (a.sample) { cur = SAMPLES[a.sample].make().id; step = "result"; agentSay("daari", "Sample loaded. Walk back through each step."); return render(); }
  if (a.problem) { if (c.problem && c.problem !== a.problem) c.answers = {}; c.problem = a.problem; touch(); render(); agentSay(a.problem === "died" ? "kivi" : "daari", a.problem === "died" ? "We'll list the family together." : "I'll ask only what this needs.", { hold: 3500 }); return; }
  if (a.pick) { let v = a.v; setPath(c, a.pick, v);
    if (a.pick === "deceased.religion") c.deceased.law = ["Hindu", "Jain", "Sikh", "Buddhist"].includes(v) ? "hindu" : "other";
    if (a.pick === "land.ownerMatch") c.land.ownerIndex = null;
    if (a.pick.startsWith("answers.")) agentSay("skeptic", "Noted. I will check it against the official copy.", { hold: 2500 });
    touch(); return render(); }
  if (a.owner != null) { c.land.ownerIndex = +a.owner; c.land.ownerMatch = "yes"; if (c.problem === "died" && !c.deceased.name) c.deceased.name = c.land.owners[+a.owner].name; touch(); return render(); }
  if (a.mp) { const m = c.family.members.find((x) => x.id === a.mp); m[a.k] = a.v; touch(); return render(); }
  if (a.doc) return printDoc(a.doc);
  if (a.choice) { const L = c.land; const reason = L.fetchMsg?.body || "";
    const k = ["district", "taluk", "hobli", "village"].find((x) => reason.toLowerCase().includes(`${x}:`)) || "village"; L[k] = a.choice; L.choices = null; touch(); return render(); }
  e.preventDefault();
  switch (a.act) {
    case "home": cur = null; return render();
    case "profile": return profileModal();
    case "demoFill": return demoFill(false);
    case "demoAll": return demoFill(true);
    case "onbNext": if (scene === SCENES.length - 1) return onbDone(); scene++; return onboarding();
    case "onbBack": scene = Math.max(0, scene - 1); return onboarding();
    case "onbSkip": return onbDone();
    case "tour": scene = 0; $("#modal").innerHTML = ""; return onboarding();
    case "closeModal": $("#modal").innerHTML = ""; return;
    case "new": cur = newCase().id; step = "start"; return render();
    case "toDied": c.problem = "died"; c.land.ownerMatch = "yes"; if (!c.deceased.name) c.deceased.name = c.land.owners?.[c.land.ownerIndex]?.name || ""; touch(); step = "death"; return render();
    case "sign": { const v = verdict(c); const sec = $("#second")?.value.trim();
      if ((v.level === "red" || v.level === "stop") && (!sec || sec.toLowerCase() === worker.name.toLowerCase())) { agentSay("skeptic", "A red result needs a second person, not you again.", { hold: 4500 }); $("#second")?.focus(); return; }
      c.signoff = { by: worker.name, second: sec || null, at: Date.now(), expires: Date.now() + 72 * 3600e3, level: v.level }; touch(true); agentSay("skeptic", "Signed. I'll call it stale after 72 hours.", { hold: 3500 }); return render(); }
    case "unsign": c.signoff = null; touch(); return render();
    case "fetchRtc": return fetchRtc();
    case "testRtc": Object.assign(c.land, { owners: TEST_OWNERS, ownerAlive: null, source: "test", flags: {}, fetchedAt: new Date().toISOString(), ownerMatch: null, ownerIndex: null, fetchMsg: { kind: "warn", title: "Test RTC loaded", body: "Sample data for practice only." } }); touch(); return render();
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
  setTimeout(() => agentSay("bhoo", "Hi. Pick what the family came for. I read the land record."), 700);
});

document.addEventListener("change", (e) => { if (e.target.id !== "shot" || !e.target.files?.[0]) return;
  const fr = new FileReader(); fr.onload = () => addPhoto(fr.result); fr.readAsDataURL(e.target.files[0]); });
