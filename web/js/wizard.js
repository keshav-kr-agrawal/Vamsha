// Vamsha café desk: one question at a time, Kannada first. Rules, the next action and the road live in core/wizard.mjs;
// records and agents go through the server's /api/records/:kind and /api/agent/:job routes (Lyzr when the server has a
// key, a labelled local agent otherwise). Cases stay in this browser (localStorage) under the worker's area.
import { shares, verdict, heirsOf, nextAction, journey, REL, PROBLEMS, PLACES, visibleQs, knShares } from "../core/wizard.mjs";
import { NOTICE as FULL_NOTICE } from "../core/dpdp.mjs";
import { localAgent } from "../core/agents.mjs";
import { doubts } from "../core/doubts.mjs";
import { kn as knOf } from "../core/desk-kn.mjs";
import { knNames, smooth, printPage } from "./shared.js";
import { readAloud, speaking, hush } from "./speak.js";
import { startHearing, hearing, stopHearing, HEARD, NO_VOICE } from "./listen.js";
import { toGrey, findPage, warp, estimateSkew } from "../core/dewarp.mjs";

const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const uid = () => Math.random().toString(36).slice(2, 9);
const LS = { worker: "vamsha.worker", cases: "vamsha.cases", lang: "vamsha.lang", demo: "vamsha.demo" };
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };

let worker = load(LS.worker, null);
let cases = load(LS.cases, []);
let cur = null; // open case id
let step = "start";
const saveCases = () => localStorage.setItem(LS.cases, JSON.stringify(cases));
// Practice mode shows "fill with sample answers". Off for real desks, so a stray key never puts made-up facts in a real
// case. Turn it on from the home page, or open the desk with ?demo=1 (?demo=0 turns it off).
const asked = new URLSearchParams(location.search).get("demo"); if (asked != null) localStorage.setItem(LS.demo, asked === "0" ? "" : "1");
let demo = !!localStorage.getItem(LS.demo);
const C = () => cases.find((c) => c.id === cur);

// ---------- government portals ----------
const GOV = {
  bhoomi: { name: "Bhoomi RTC", kn: "ಭೂಮಿ ಪಹಣಿ", url: "https://landrecords.karnataka.gov.in/Service2/", live: true, does: "Owner of a survey number", doesKn: "ಸರ್ವೆ ನಂಬರಿನ ಮಾಲೀಕರು" },
  echawadi: { name: "e-Chawadi", kn: "ಇ-ಚಾವಡಿ", url: "https://rdservices.karnataka.gov.in/echawadi/", live: true, does: "Court cases and pending changes in the village", doesKn: "ಊರಿನ ಪ್ರಕರಣ, ಬಾಕಿ ಬದಲಾವಣೆ" },
  mutation: { name: "Bhoomi mutation", kn: "ಮ್ಯುಟೇಶನ್", url: "https://landrecords.karnataka.gov.in/Service11/", does: "Mutation extract and status", doesKn: "ಮ್ಯುಟೇಶನ್ ಪ್ರತಿ ಮತ್ತು ಸ್ಥಿತಿ" },
  rccms: { name: "Revenue courts", kn: "ಕಂದಾಯ ನ್ಯಾಯಾಲಯ", url: "https://rccms.karnataka.gov.in/rccms/", does: "Tahsildar / AC / DC cases", doesKn: "ತಹಶೀಲ್ದಾರ್ / AC / DC ಪ್ರಕರಣ" },
  sevasindhu: { name: "Seva Sindhu, e-Janma", kn: "ಸೇವಾ ಸಿಂಧು", url: "https://sevasindhu.karnataka.gov.in/", does: "Death certificate download", doesKn: "ಮರಣ ಪ್ರಮಾಣಪತ್ರ" },
  nadakacheri: { name: "Nadakacheri", kn: "ನಾಡಕಚೇರಿ", url: "https://nadakacheri.karnataka.gov.in/", does: "Family tree certificate", doesKn: "ವಂಶವೃಕ್ಷ ಪ್ರಮಾಣಪತ್ರ" },
  kaveri: { name: "Kaveri Online", kn: "ಕಾವೇರಿ", url: "https://kaverionline.karnataka.gov.in/", does: "EC, registered will or sale", doesKn: "ಋಣಭಾರ ಪ್ರಮಾಣಪತ್ರ, ನೋಂದಾಯಿತ ಉಯಿಲು, ಕ್ರಯ" },
  ecourts: { name: "e-Courts", kn: "ಇ-ನ್ಯಾಯಾಲಯ", url: "https://services.ecourts.gov.in/", does: "Civil court case status", doesKn: "ಸಿವಿಲ್ ಪ್ರಕರಣದ ಸ್ಥಿತಿ" },
  kslsa: { name: "Free legal aid", kn: "ಉಚಿತ ಕಾನೂನು ನೆರವು", url: "https://kslsa.kar.nic.in/", does: "DLSA lawyer for disputes", doesKn: "ವಿವಾದಕ್ಕೆ ಉಚಿತ ವಕೀಲರು" },
  survey: { name: "Survey office (sketch)", kn: "ಭೂಮಾಪನ", url: "https://landrecords.karnataka.gov.in/", does: "11E sketch and measuring", doesKn: "11ಇ ನಕ್ಷೆ, ಅಳತೆ" },
  digilocker: { name: "DigiLocker", kn: "ಡಿಜಿಲಾಕರ್", url: "https://www.digilocker.gov.in/", does: "Family's issued papers", doesKn: "ಕುಟುಂಬದ ದಾಖಲೆಗಳು" },
};

// ---------- hand-drawn icons (one stroke family) ----------
const I = {
  plus: '<path d="M12 5v14M5 12h14"/>', back: '<path d="M14.5 5.5L8 12l6.5 6.5"/>', go: '<path d="M9.5 5.5L16 12l-6.5 6.5"/>',
  died: '<path d="M12 3c2 3 3 4.6 3 6.6a3 3 0 0 1-6 0C9 7.6 10 6 12 3z"/><path d="M6 21h12M9 21c0-3 1.2-5 3-5s3 2 3 5"/>',
  sold: '<path d="M4 9h13l-3-3M20 15H7l3 3"/>',
  gift: '<rect x="4" y="10" width="16" height="10" rx="1.5"/><path d="M3 7h18v3H3zM12 7v13M12 7c-2-4-6-3-5 0M12 7c2-4 6-3 5 0"/>',
  partition: '<rect x="3.5" y="4" width="17" height="16" rx="2"/><path d="M12 4v16M3.5 12H12"/>',
  correction: '<path d="M4 20l1-4L16 5l3 3L8 19z"/><path d="M14 7l3 3"/>',
  stuck: '<path d="M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9"/>',
  check: '<path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
  dispute: '<path d="M4 7h7M4 7l3-3M4 7l3 3M20 17h-7M20 17l-3-3M20 17l-3 3"/><circle cx="17" cy="7" r="2.5"/><circle cx="7" cy="17" r="2.5"/>',
  details: '<path d="M7 3h8l3 3v15H7z"/><path d="M10 10h5M10 13.5h5M10 17h3"/>',
  land: '<path d="M3 17l5-9 4 5 3-3 6 7z"/><path d="M3 20h18"/>',
  papers: '<path d="M8 15l3 3 6-7"/><rect x="4" y="3" width="16" height="18" rx="2"/>',
  result: '<circle cx="12" cy="10" r="6"/><path d="M9 15l-2 6 5-2 5 2-2-6"/>',
  out: '<path d="M14 4h6v6M20 4l-9 9M18 14v5H5V6h5"/>',
  print: '<path d="M7 9V3h10v6M7 17H4v-7h16v7h-3"/><rect x="7" y="14" width="10" height="7"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/>',
  speak: '<path d="M4 9.5v5h3.5L12 18V6L7.5 9.5z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>',
  camera: '<path d="M4 8h3l1.5-2.5h7L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.3"/>',
  ok: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', warn: '<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17v.5"/>', stop: '<circle cx="12" cy="12" r="9"/><path d="M7 7l10 10"/>',
};
const ic = (k, s = 22) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[k]}</svg>`;

// ---------- pictures an elder can point at: the eight reasons people come (flat shapes, one light, 96 x 72) ----------
const PG = { page: (x = 26, y = 8) => `<path d="M${x} ${y}h34l10 10v46H${x}z" fill="#fff" stroke="#1f1a10" stroke-width="2"/><path d="M${x + 34} ${y}v10h10" fill="#e9e2cc" stroke="#1f1a10" stroke-width="2" stroke-linejoin="round"/>`,
  lines: (x, y, n, w = 28) => `<path d="${Array.from({ length: n }, (_, i) => `M${x} ${y + i * 8}h${i === n - 1 ? w * .6 : w}`).join("")}" stroke="#b9ae90" stroke-width="2.4" stroke-linecap="round" fill="none"/>`,
  plot: `<path d="M8 50L34 24h54L70 62H22z" fill="#5b9a4a"/><path d="M8 50l14 12h48v6H22L8 56z" fill="#7a4b2a"/><path d="M19 46h58M27 38h54M34 31h52M15 54h58" stroke="#3f7a34" stroke-width="2" fill="none"/>`,
  man: (x, y, c) => `<path d="M${x - 13} ${y + 29}c0-11 5-17 13-17s13 6 13 17z" fill="${c}"/><circle cx="${x}" cy="${y + 4}" r="7.5" fill="#8a5a3a"/><path d="M${x - 9} ${y + 1}c0-8 5-10 9-10s9 2 9 10c-5-3-13-3-18 0z" fill="#fff" stroke="#1f1a10" stroke-width="1.6"/>` };
const PIC = {
  died: `<rect x="24" y="3" width="48" height="58" fill="#7a4b2a"/><rect x="29" y="8" width="38" height="48" fill="#dfe9e4"/>${PG.man(48, 26, "#fff")}<path d="M35 55c0-11 5-17 13-17s13 6 13 17" fill="none" stroke="#1f1a10" stroke-width="1.6"/>
    <path d="M24 6c2 30 12 44 24 44S70 36 72 6" fill="none" stroke="#e8761e" stroke-width="7" stroke-linecap="round" stroke-dasharray="0.1 7.2"/><path d="M24 6c2 30 12 44 24 44S70 36 72 6" fill="none" stroke="#ffd23d" stroke-width="3" stroke-linecap="round" stroke-dasharray="0.1 7.2"/>
    <path d="M78 62h14c0 5-3 7-7 7s-7-2-7-7z" fill="#9c5a2e"/><path d="M85 49c3 4 4 6 4 8a4 4 0 0 1-8 0c0-2 1-4 4-8z" fill="#ffb21c"/>`,
  sold: `${PG.page(16, 5)}${PG.lines(23, 24, 3)}<circle cx="29" cy="52" r="7" fill="none" stroke="#5b3fa0" stroke-width="2.2"/><circle cx="69" cy="48" r="17" fill="#f7c51e" stroke="#1f1a10" stroke-width="2"/><path d="M62 40h14M62 46h14M62 40h5c8 0 8 11 0 11h-4l10 8" stroke="#1f1a10" stroke-width="2.4" fill="none" stroke-linejoin="round" stroke-linecap="round"/>`,
  gift: `${PG.plot}<path d="M43 24h11L48 68H36zM17 43l62-1-3 7-65 1z" fill="#f7c51e"/><path d="M50 24c-14-1-18-8-15-13s13 1 15 13zM50 24c14-1 18-8 15-13s-13 1-15 13z" fill="#f7c51e" stroke="#1f1a10" stroke-width="2" stroke-linejoin="round"/>`,
  partition: `${PG.plot}<path d="M61 24h27L70 62H46z" fill="#a8c65a"/><path d="M61 24L46 62v6" stroke="#fff" stroke-width="4" fill="none"/><path d="M57 14h8v14h-8zM42 52h9v16h-9z" fill="#e9e2cc" stroke="#1f1a10" stroke-width="2" stroke-linejoin="round"/>`,
  correction: `${PG.page(18, 5)}${PG.lines(25, 24, 4)}<path d="M24 41l31-2" stroke="#c0281f" stroke-width="3" stroke-linecap="round"/><path d="M52 52L78 20l9 7-26 32-11 4z" fill="#f7c51e" stroke="#1f1a10" stroke-width="2" stroke-linejoin="round"/><path d="M50 63l2-11 9 7z" fill="#1f1a10"/>`,
  stuck: `<path d="M10 22h50v44H10z" fill="#c99a63"/><path d="M14 16h50v44H14z" fill="#fff" stroke="#1f1a10" stroke-width="2"/>${PG.lines(21, 26, 3, 30)}<path d="M10 50h56M38 14v52" stroke="#c0281f" stroke-width="2.6"/><circle cx="70" cy="48" r="17" fill="#fff" stroke="#1f1a10" stroke-width="2.4"/><path d="M70 37v11l8 5" stroke="#1f1a10" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
  check: `${PG.page(18, 5)}${PG.lines(25, 24, 4)}<path d="M72 56l14 13" stroke="#1f1a10" stroke-width="7" stroke-linecap="round"/><circle cx="60" cy="43" r="17" fill="#d9ecf2" fill-opacity=".9" stroke="#1f1a10" stroke-width="3"/><path d="M52 43l6 6 11-12" stroke="#2f7a3c" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
  dispute: `<path d="M4 70l10-16h68l10 16z" fill="#5b9a4a"/><path d="M12 63h72" stroke="#3f7a34" stroke-width="2"/>${PG.man(22, 22, "#2b6f86")}${PG.man(74, 22, "#c9702a")}<path d="M42 66V44c0-8 12-8 12 0v22z" fill="#e9e2cc" stroke="#1f1a10" stroke-width="2"/><path d="M48 14v14M48 34v.5" stroke="#c0281f" stroke-width="5" stroke-linecap="round"/>`,
};
const picture = (k) => `<svg class="pic" viewBox="${k === "died" ? "18 -2 78 74" : "0 0 96 72"}" aria-hidden="true">${PIC[k] || PIC.check}</svg>`;

// ---------- two languages ----------
// One language on the screen at a time, all of it, picked with the button at the top and remembered on every page.
// T(): a label. S(): plain text (long lines, placeholders). say(): the family can hear it.
let lang = load(LS.lang, "kn");
const S = (en, kn) => (lang === "kn" && kn) || en;
const T = (en, kn) => `<span class="t"><span class="t1">${S(en, kn)}</span></span>`;
const pair = (x, f = T) => Array.isArray(x) ? f(x[0], x[1]) : x || "";
// Read-aloud: Sarvam's Kannada voice through the server, else the device's own. Only the desk's fixed questions and the note to the family.
const say = (kn) => kn ? `<button type="button" class="say" data-say="${esc(kn)}" aria-label="${S("Read it aloud in Kannada", "ಓದಿ ಹೇಳಿ")}">${ic("speak", 22)}</button>` : "";

// ---------- one quiet status line, instead of anything floating over the work ----------
let sayTimer = null;
function agentSay(who, text, { working = false, hold = 4500 } = {}) {
  const el = $("#say"); clearTimeout(sayTimer);
  el.innerHTML = `${working ? `<span class="spin"></span>` : ""}<span>${WHO[who] ? `<b>${pair(WHO[who], S)}</b> ` : ""}${esc(pair(text, S))}</span>`;
  el.hidden = false; if (!working) sayTimer = setTimeout(() => { el.hidden = true; }, hold);
}
const toast = (en, kn) => agentSay(null, [en, kn]);

// ---------- server calls ----------
let server = null; // null = unknown, false = static (no server), {agents}
async function health() { if (server !== null) return server; try { const r = await fetch("api/health"); server = r.ok ? await r.json() : false; } catch { server = false; } return server; }
async function api(path, body, ms = 120000) { const r = await fetch(path, { method: "POST", signal: AbortSignal.timeout(ms), headers: { "content-type": "application/json" }, body: JSON.stringify(body) }); const j = await r.json(); if (!r.ok) throw new Error(j.error || r.status); return j; }
// What the helpers did, newest first: shown on every case so the worker sees who did what, and how (live or backup).
function logAct(who, what, how, found = "") { const c = C(); if (!c) return; (c.activity ||= []).unshift({ who, what, how, found: String(found).slice(0, 160), at: Date.now() }); c.activity.length = Math.min(c.activity.length, 30); saveCases(); const el = $("#acts"); if (el) el.outerHTML = actsPanel(c); }
const WHO = { bhoo: ["Land checker", "ಜಮೀನು ಪರಿಶೀಲಕ"], skeptic: ["Paper checker", "ದಾಖಲೆ ಪರಿಶೀಲಕ"], kivi: ["Family listener", "ಕುಟುಂಬದ ಮಾತು"], daari: ["Route planner", "ದಾರಿ ಯೋಜಕ"], sandesha: ["Note writer", "ಚೀಟಿ ಬರಹಗಾರ"], reader: ["Paper reader", "ದಾಖಲೆ ಓದುಗ"] };
const actsPanel = (c) => (c.activity || []).length ? `<details class="acts" id="acts" ${actsOpen ? "open" : ""}><summary>${S("What the helpers did", "ಸಹಾಯಕರು ಮಾಡಿದ ಕೆಲಸ")} (${c.activity.length})</summary>
  ${c.activity.slice(0, 12).map((a) => `<div class="act"><b>${WHO[a.who] ? pair(WHO[a.who], S) : esc(a.who)}</b><span>${esc(logT(a.what))}${logT(a.found) ? `<small>${esc(logT(a.found))}</small>` : ""}</span><em class="${/live|Lyzr/.test(a.how) ? "on" : ""}">${esc(logT(a.how))}</em></div>`).join("")}</details>` : `<div id="acts"></div>`;
let actsOpen = false;
document.addEventListener("toggle", (e) => { if (e.target.id === "acts") actsOpen = e.target.open; if (e.target.classList?.contains("rail")) railOpen = e.target.open && !wide.matches; if (e.target.classList?.contains("slip")) slipOpen = e.target.open && !wide.matches; }, true);
const JOBTXT = { intake: "Turned the family's words into a list", planner: "Planned the next steps", explainer: "Wrote a note for the family", consent: "Wrote a note for each heir", reader: "Found the fields on the paper", skeptic: "Listed what to check before trusting the paper" };
// The activity log is kept in English; this is how it reads in Kannada.
const LOGKN = { "Turned the family's words into a list": "ಕುಟುಂಬದ ಮಾತನ್ನು ಪಟ್ಟಿ ಮಾಡಿದೆ", "Planned the next steps": "ಮುಂದಿನ ಹೆಜ್ಜೆ ಯೋಜಿಸಿದೆ", "Wrote a note for the family": "ಕುಟುಂಬಕ್ಕೆ ಚೀಟಿ ಬರೆದಿದೆ", "Wrote a note for each heir": "ಪ್ರತಿ ವಾರಸುದಾರರಿಗೆ ಚೀಟಿ ಬರೆದಿದೆ", "Found the fields on the paper": "ದಾಖಲೆಯ ವಿವರ ಗುರುತಿಸಿದೆ", "Listed what to check before trusting the paper": "ನಂಬುವ ಮೊದಲು ನೋಡಬೇಕಾದ್ದನ್ನು ಪಟ್ಟಿ ಮಾಡಿದೆ",
  "local backup": "ಈ ಕಂಪ್ಯೂಟರ್‌ನಲ್ಲಿ", "Lyzr agent, live": "Lyzr, ನೇರ", code: "ತಂತ್ರಾಂಶ", "code check": "ತಂತ್ರಾಂಶ ತಪಾಸಣೆ", "by a person": "ಒಬ್ಬ ವ್ಯಕ್ತಿ", "saved reading": "ಉಳಿಸಿದ ಓದು", "not read": "ಓದಿಲ್ಲ", "not reached": "ಸಿಗಲಿಲ್ಲ", "Straightened the photo": "ಫೋಟೋ ನೇರ ಮಾಡಿದೆ", "Tried to read a paper": "ದಾಖಲೆ ಓದಲು ಯತ್ನಿಸಿದೆ", "Set aside the agent's reading": "ದಾಖಲೆಯಲ್ಲಿ ಇಲ್ಲದ್ದನ್ನು ಬದಿಗಿಟ್ಟಿದೆ", "Compared the paper with Bhoomi": "ದಾಖಲೆಯನ್ನು ಭೂಮಿಯೊಂದಿಗೆ ಹೋಲಿಸಿದೆ", "Checked revenue court cases": "ಕಂದಾಯ ಪ್ರಕರಣ ನೋಡಿದೆ", "Cleared a name that differs only in spelling": "ಕಾಗುಣಿತ ಮಾತ್ರ ಬೇರೆ ಇರುವ ಹೆಸರನ್ನು ಒಪ್ಪಿದೆ",
  "Bhoomi, live": "ಭೂಮಿ, ನೇರ", "Bhoomi, saved copy": "ಭೂಮಿ, ಉಳಿಸಿದ ಪ್ರತಿ", "e-Chawadi, live": "ಇ-ಚಾವಡಿ, ನೇರ", "e-Chawadi, saved copy": "ಇ-ಚಾವಡಿ, ಉಳಿಸಿದ ಪ್ರತಿ", "Sarvam Vision, live": "Sarvam, ನೇರ", "Bhashini, live": "Bhashini, ನೇರ", "matches the official record": "ಸರ್ಕಾರಿ ದಾಖಲೆಗೆ ಹೊಂದುತ್ತದೆ" };
const logT = (x) => { if (lang !== "kn" || !x) return x; if (LOGKN[x]) return LOGKN[x]; let m;
  if ((m = x.match(/^Read the official RTC for Sy\. No\. (.+), (.+)$/))) return `ಪಹಣಿ ಓದಿದೆ: ${m[2]}, ಸ.ನಂ. ${m[1]}`; if (/^Read the /.test(x)) return "ದಾಖಲೆ ಓದಿದೆ"; if ((m = x.match(/^(\d+) lines$/))) return `${m[1]} ಸಾಲು`; if ((m = x.match(/^(\d+) owner\(s\): (.+)$/))) return `${m[1]} ಮಾಲೀಕರು: ${m[2]}`; if ((m = x.match(/^(\d+) field\(s\) do not match/))) return `${m[1]} ವಿವರ ಹೊಂದುತ್ತಿಲ್ಲ`;
  return knOf(x) ?? (/^[A-Z][\w. ]*$/.test(x) && x.split(" ").length < 4 ? x : ""); };
async function agent(job, input, who, says) {
  agentSay(who, says, { working: true });
  const h = await health(); let res;
  if (h) { try { res = await api(`api/agent/${job}`, { input, caseId: cur }); } catch {} }
  if (!res) res = { out: localAgent(job, input), component: "local (no server)", fallback: true };
  await new Promise((r) => setTimeout(r, 500));
  $("#say").hidden = true; // the answer appears in its own place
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
// Ticking a stage at the office, or a helper's note, is not a change to the facts: it keeps the signature.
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

// ---------- the steps ----------
const STEP = {
  start: { en: "Problem", kn: "ಸಮಸ್ಯೆ" }, land: { en: "Land", kn: "ಜಮೀನು" }, details: { en: "Details", kn: "ವಿವರ" },
  death: { en: "Who died", kn: "ಮೃತರು" }, will: { en: "Will", kn: "ಉಯಿಲು" }, family: { en: "Family", kn: "ಕುಟುಂಬ" },
  photos: { en: "Papers", kn: "ದಾಖಲೆಗಳು" }, papers: { en: "Agreement", kn: "ಒಪ್ಪಿಗೆ" }, result: { en: "Result", kn: "ಫಲಿತಾಂಶ" },
};
// The order follows the talk at the desk: why they came, the land, the people, then the papers, which can now be
// compared with everything already said.
const PHASES = {
  died: [["Listen", "ಕೇಳಿ", ["start", "land"]], ["The family", "ಕುಟುಂಬ", ["death", "will", "family"]], ["Papers and agreement", "ದಾಖಲೆ, ಒಪ್ಪಿಗೆ", ["photos", "papers"]], ["What to do", "ಏನು ಮಾಡಬೇಕು", ["result"]]],
  other: [["Listen", "ಕೇಳಿ", ["start", "land"]], ["Details and papers", "ವಿವರ, ದಾಖಲೆ", ["details", "photos"]], ["What to do", "ಏನು ಮಾಡಬೇಕು", ["result"]]],
};
const phasesFor = (c) => PHASES[c.problem === "died" || !c.problem ? "died" : "other"];
const stepsFor = (c) => phasesFor(c).flatMap((p) => p[2]);
const nextOf = (c, k, d = 1) => { const s = stepsFor(c); return s[s.indexOf(k) + d] || null; };
const locked = (c) => !c.problem || !c.consent; // nothing past the first step before the family agrees
const pick = (path, opts, cls = "") => { const v = getPath(C(), path); return `<div class="pick ${cls}">${opts.map(([val, en, kn]) => `<button type="button" class="${String(v) === String(val) ? "on" : ""}" aria-pressed="${String(v) === String(val)}" data-pick="${path}" data-v="${esc(val)}">${T(en, kn)}</button>`).join("")}</div>`; };
const field = (path, en, kn, { type = "text", ph = "" } = {}) => `<label class="f"><span class="fl">${T(en, kn)}</span><input type="${type}" ${type === "tel" ? 'inputmode="numeric"' : ""} data-f="${path}" value="${esc(getPath(C(), path) ?? "")}" placeholder="${esc(ph)}"></label>`;
const govCard = (key, en, kn, path, ph = "") => { const g = GOV[key]; return `<div class="gov"><div class="gov__t"><b>${T(g.name, g.kn)}</b><p>${S(en, kn)}</p>${path ? `<input type="text" data-f="${path}" value="${esc(getPath(C(), path) ?? "")}" placeholder="${esc(ph)}" aria-label="${esc(ph)}">` : ""}</div><a class="btn btn--sm" href="${g.url}" target="_blank" rel="noopener">${ic("out", 18)} ${S("Open site", "ತೆರೆಯಿರಿ")}</a></div>`; };
const note = (kind, title, body = "") => `<div class="note note--${kind}"><b>${pair(title)}</b>${body ? `<div>${pair(body, S)}</div>` : ""}</div>`;
const wife = (m) => m.rel === "spouse" ? { male: ["Wife", "ಹೆಂಡತಿ"], female: ["Husband", "ಗಂಡ"] }[C()?.deceased?.sex] : null;
const relEn = (m) => wife(m)?.[0] || REL[m.rel]?.en.split(" (")[0] || "", relKn = (m) => wife(m)?.[1] || REL[m.rel]?.kn || "";
const relName = (m) => m.name || relEn(m) || "—";
const shareT = (x) => x.with === 1 ? S(`1 of ${x.of} equal shares`, `${x.of} ಸಮಪಾಲಿನಲ್ಲಿ 1`) : S(`1 of ${x.of}, shared by ${x.with}`, `${x.of} ರಲ್ಲಿ 1, ${x.with} ಜನರಿಗೆ ಸೇರಿ`);

// ---------- one question at a time ----------
// QS[step](c) lists the questions of a step. The first one without an answer is open; answered ones fold into a line
// that can be tapped to change; later ones wait. `ok: true` = has typed fields, so it closes on "Continue", not by itself.
// Anything left for later stays amber in the result: nothing is guessed, and nobody is stuck.
let edit = null; // the question reopened by hand
const isDone = (c, k, x) => x.done && (!x.ok || c.okd?.[`${k}.${x.id}`]);
const isLeft = (c, k, x) => !isDone(c, k, x) && c.left?.[`${k}.${x.id}`];
function openQ(c, k, list) { return list.find((x) => x.id === edit) || list.find((x) => !isDone(c, k, x) && !isLeft(c, k, x)) || null; }
// On entering a step: answers already there count as given; things left for later are offered again.
function enter(k, q = null) { const c = C(); step = k; edit = q; if (!c) return;
  for (const x of QS[k]?.(c) || []) { const id = `${k}.${x.id}`; if (x.ok && x.done) (c.okd ??= {})[id] = true; if (c.left?.[id]) delete c.left[id]; } }
function questions(c, k) {
  const list = QS[k](c); const open = openQ(c, k, list); const v = verdict(c);
  const folded = list.filter((x) => x !== open && (isDone(c, k, x) || isLeft(c, k, x))).map((x) => { const d = isDone(c, k, x);
    const due = d && v.items.some((i) => i.where === k && i.q === x.id); // answered, but the answer leaves work to do
    return `<li class="q ${d && !due ? "q--done" : "q--left"}"><button data-edit="${x.id}"><span class="q__m">${ic(d && !due ? "ok" : "warn", 16)}</span><span class="q__s"><small>${S(x.short?.[0] || x.en, x.short?.[1] || x.kn)}</small><b>${d ? pair(x.sum, S) : S("Left for later", "ನಂತರಕ್ಕೆ")}</b></span><span class="q__c">${S("Change", "ಬದಲಿಸಿ")}</span></button></li>`; }).join("");
  const ask = (x) => `<section class="ask1" id="openq">${list.length > 1 ? `<p class="ask1__n">${S(`Question ${list.indexOf(x) + 1} of ${list.length}`, `ಪ್ರಶ್ನೆ ${list.indexOf(x) + 1} / ${list.length}`)}</p>` : ""}
      <div class="q__top"><h1 class="q__h" tabindex="-1">${T(x.en, x.kn)}</h1>${say(x.say || x.kn)}</div>
      ${x.help ? `<p class="help">${pair(x.help, S)}</p>` : ""}${x.body}
      <div class="q__foot">${x.ok ? `<button class="btn btn--go" data-okq="${x.id}">${S("Continue", "ಮುಂದುವರಿಸಿ")}</button>` : ""}${x.must || isDone(c, k, x) ? "" : `<button class="link" data-leave="${x.id}">${S("Leave for later", "ನಂತರ ಕೇಳುತ್ತೇನೆ")}</button>`}</div></section>`;
  return { open, html: `${open ? ask(open) : ""}${folded ? `<ol class="qs">${folded}</ol>` : ""}` };
}
const sumOf = (opts, v) => { const o = opts.find((x) => String(x[0]) === String(v)); return o ? [o[1], o[2]] : ""; };
// A tap-to-answer question: closes by itself.
const tap = (id, path, en, kn, opts, more = {}) => { const v = getPath(C(), path); return { id, en, kn, done: v != null && v !== "", sum: sumOf(opts, v), body: pick(path, opts) + (more.after || ""), ...more }; };

const RELIGION = [["Hindu", "Hindu", "ಹಿಂದೂ"], ["Jain", "Jain", "ಜೈನ"], ["Sikh", "Sikh", "ಸಿಖ್"], ["Buddhist", "Buddhist", "ಬೌದ್ಧ"], ["Muslim", "Muslim", "ಮುಸ್ಲಿಂ"], ["Christian", "Christian", "ಕ್ರೈಸ್ತ"], ["Other", "Other", "ಇತರೆ"]];
// Must say what the code does: photos go to the reading service and text to the AI helpers when the server has their
// keys, and "Delete this case" removes it from this browser. The full DPDP notice (core/dpdp.mjs) folds out below it.
const NOTICE = ["We use your papers only for this work. This café, its reading software (AI), and the government office will see them. You may say no. Ask any day, and we delete this case from this desk.", "ನಿಮ್ಮ ದಾಖಲೆಗಳನ್ನು ಈ ಕೆಲಸಕ್ಕೆ ಮಾತ್ರ ಬಳಸುತ್ತೇವೆ. ಈ ಕೆಫೆ, ದಾಖಲೆ ಓದುವ ತಂತ್ರಾಂಶ (AI) ಮತ್ತು ಸರ್ಕಾರಿ ಕಚೇರಿ ನೋಡುತ್ತವೆ. ಬೇಡ ಎನ್ನಬಹುದು. ಯಾವಾಗ ಕೇಳಿದರೂ ಈ ಪ್ರಕರಣವನ್ನು ಇಲ್ಲಿಂದ ಅಳಿಸುತ್ತೇವೆ."];
const QS = {
  start: (c) => { const rel = c.problem === "died" ? [["son", "Son", "ಮಗ"], ["daughter", "Daughter", "ಮಗಳು"], ["spouse", "Wife / Husband", "ಹೆಂಡತಿ / ಗಂಡ"], ["other", "Other heir", "ಇತರೆ"]]
      : [["owner", "Owner", "ಮಾಲೀಕರು"], ["buyer", "Buyer", "ಖರೀದಿದಾರರು"], ["family", "Owner's family", "ಮಾಲೀಕರ ಕುಟುಂಬ"], ["other", "Other", "ಇತರೆ"]];
    const P = PROBLEMS[c.problem]; const A = c.applicant;
    return [
      { id: "problem", must: true, en: "Why have they come?", kn: "ಯಾಕೆ ಬಂದಿದ್ದಾರೆ?", say: "ನೀವು ಯಾಕೆ ಬಂದಿದ್ದೀರಿ?", done: !!P, sum: P && [P.en, P.kn],
        body: `${reasons(c.problem)}` },
      { id: "consent", must: true, en: "Read this to them. Do they agree?", kn: "ಇದನ್ನು ಓದಿ ಹೇಳಿ. ಒಪ್ಪುತ್ತಾರೆಯೇ?", say: NOTICE[1], short: ["Consent", "ಒಪ್ಪಿಗೆ"], done: !!c.consent, sum: ["The family agreed", "ಕುಟುಂಬ ಒಪ್ಪಿದೆ"],
        body: `<blockquote class="read">${T(...NOTICE)}</blockquote>${c.problem === "died" ? `<details class="more"><summary>${S("The full notice", "ಪೂರ್ಣ ಸೂಚನೆ")}</summary>${(lang === "kn" ? FULL_NOTICE.kn : FULL_NOTICE.en).map((x) => `<p class="help">${esc(x)}</p>`).join("")}</details>` : ""}<div class="pick"><button type="button" class="yes ${c.consent ? "on" : ""}" data-consent="1">${T("Yes, they agree", "ಹೌದು, ಒಪ್ಪುತ್ತಾರೆ")}</button><button type="button" data-consent="0">${T("No", "ಇಲ್ಲ")}</button></div>
          ${c.consent === false && c.refused ? note("bad", ["Then stop here", "ಹಾಗಾದರೆ ಇಲ್ಲಿಗೆ ನಿಲ್ಲಿಸಿ"], ["Take no papers and no names. They can go straight to the Nadakacheri.", "ದಾಖಲೆ, ಹೆಸರು ಏನನ್ನೂ ಪಡೆಯಬೇಡಿ. ಅವರು ನೇರವಾಗಿ ನಾಡಕಚೇರಿಗೆ ಹೋಗಬಹುದು."]) : ""}` },
      { id: "who", ok: true, en: "Who is sitting with you?", kn: "ನಿಮ್ಮ ಮುಂದೆ ಯಾರಿದ್ದಾರೆ?", say: "ನಿಮ್ಮ ಹೆಸರು ಮತ್ತು ಫೋನ್ ನಂಬರ್ ಹೇಳಿ.", done: !!A.name && !!A.relation, sum: `${esc(A.name || "")}, ${pair(sumOf(rel, A.relation), S)}${A.phone ? `, ${esc(A.phone)}` : ""}`,
        body: `<div class="row">${field("applicant.name", "Name", "ಹೆಸರು")}${field("applicant.phone", "Phone", "ಫೋನ್", { type: "tel" })}</div>${pick("applicant.relation", rel)}` },
    ]; },

  land: (c) => { const L = c.land; const died = c.problem === "died"; const own = L.owners || []; const O = own[L.ownerIndex];
    const src = L.source === "live" ? S(`Official record, Bhoomi, ${when(L.fetchedAt)}`, `ಅಧಿಕೃತ ದಾಖಲೆ, ಭೂಮಿ, ${when(L.fetchedAt)}`) : L.source === "saved" ? S(`Bhoomi, saved copy of ${when(L.fetchedAt)}`, `ಭೂಮಿ, ಉಳಿಸಿದ ಪ್ರತಿ, ${when(L.fetchedAt)}`) : L.source === "test" ? S("Practice record, not real", "ಅಭ್ಯಾಸದ ದಾಖಲೆ, ನಿಜವಲ್ಲ") : S("Typed from their copy, not official", "ಅವರ ಪ್ರತಿಯಿಂದ, ಅಧಿಕೃತವಲ್ಲ");
    const area = [L.hobli, L.taluk, L.district].filter(Boolean).map(esc).join(", ");
    const list = [
      { id: "find", en: "Which village and survey number?", kn: "ಯಾವ ಊರು, ಸರ್ವೆ ನಂಬರ್ ಎಷ್ಟು?", short: ["Land record (RTC)", "ಪಹಣಿ"], done: own.length > 0, sum: `${esc(L.village || "")}${L.survey ? `, ${S("Sy.", "ಸ.ನಂ.")} ${esc(L.survey)}` : ""}, ${src}`,
        help: ["The survey number is on any old land paper.", "ಸರ್ವೆ ನಂಬರ್ ಯಾವುದೇ ಹಳೆಯ ಜಮೀನು ದಾಖಲೆಯಲ್ಲಿ ಇರುತ್ತದೆ."],
        body: `<div class="row">${field("land.village", "Village", "ಊರು")}${field("land.survey", "Survey number", "ಸರ್ವೆ ನಂಬರ್", { ph: "6" })}</div>
          <details class="more" ${!L.district || !L.taluk || !L.hobli ? "open" : ""}><summary>${area || S("Area", "ಪ್ರದೇಶ")}, ${S("change", "ಬದಲಿಸಿ")}</summary><div class="row">${field("land.district", "District", "ಜಿಲ್ಲೆ")}${field("land.taluk", "Taluk", "ತಾಲ್ಲೂಕು")}${field("land.hobli", "Hobli", "ಹೋಬಳಿ")}</div></details>
          <button class="btn btn--go btn--wide" data-act="fetchRtc">${ic("land", 20)} ${S("Get the record from Bhoomi", "ಭೂಮಿಯಿಂದ ಪಹಣಿ ತನ್ನಿ")}</button>
          <div id="rtcMsg">${L.fetchMsg ? note(L.fetchMsg.kind, L.fetchMsg.title, L.fetchMsg.body) : ""}</div>
          ${L.choices?.length ? `<div class="pick pick--sm">${L.choices.map((ch) => `<button data-choice="${esc(ch)}">${esc(ch)}</button>`).join("")}</div>` : ""}
          <p class="alt">${S("Bhoomi not answering?", "ಭೂಮಿ ಉತ್ತರಿಸುತ್ತಿಲ್ಲವೇ?")} <button class="link" data-act="typeOwner">${S("Type the owner from their copy", "ಅವರ ಪ್ರತಿಯಿಂದ ಮಾಲೀಕರ ಹೆಸರು ಬರೆಯಿರಿ")}</button>${practising(c) ? `, <button class="link" data-act="testRtc">${S("Use a practice record", "ಅಭ್ಯಾಸದ ದಾಖಲೆ ಬಳಸಿ")}</button>` : ""}</p>` },
      { id: "owner", en: died ? "Which of these owners died?" : "Which owner is this about?", kn: died ? "ಇವರಲ್ಲಿ ಯಾರು ತೀರಿಕೊಂಡರು?" : "ಯಾವ ಮಾಲೀಕರ ಬಗ್ಗೆ?", done: died ? !!L.ownerMatch : L.ownerIndex != null,
        sum: L.ownerMatch === "ancestor" ? ["A grandparent's name is on it", "ಅಜ್ಜ/ಅಜ್ಜಿ ಹೆಸರಿದೆ"] : L.ownerMatch === "other" ? ["None of them", "ಯಾರೂ ಅಲ್ಲ"] : esc(O?.name || ""),
        body: `<div class="owners">${own.map((o, n) => `<button class="owner ${L.ownerMatch === "yes" && L.ownerIndex === n ? "on" : ""}" data-owner="${n}"><b>${esc(o.name)}</b><small>${esc([o.extent && `${o.extent} ${S("acres", "ಎಕರೆ")}`, o.category].filter(Boolean).join(", "))}</small></button>`).join("")}</div>
          ${died ? pick("land.ownerMatch", [["ancestor", "A grandparent is on it", "ಅಜ್ಜ/ಅಜ್ಜಿ ಹೆಸರಿದೆ"], ["other", "None of them", "ಯಾರೂ ಅಲ್ಲ"]]) : ""}` },
    ];
    if (!died) list.push(tap("alive", "land.ownerAlive", `Is ${esc(O?.name || "that owner")} alive today?`, `${esc(O?.name || "ಆ ಮಾಲೀಕರು")} ಇಂದು ಬದುಕಿದ್ದಾರೆಯೇ?`, [["yes", "Alive", "ಬದುಕಿದ್ದಾರೆ"], ["no", "Has died", "ತೀರಿಕೊಂಡಿದ್ದಾರೆ"], ["unsure", "Not sure", "ಗೊತ್ತಿಲ್ಲ"]], { help: ["Ask. Never assume.", "ಕೇಳಿ. ಊಹೆ ಮಾಡಬೇಡಿ."] }));
    const K = L.court;
    list.push(tap("court", "land.courtCase", "Is there a court case on this land?", "ಈ ಜಮೀನಿನ ಮೇಲೆ ನ್ಯಾಯಾಲಯದ ಪ್ರಕರಣ ಇದೆಯೇ?", [["no", "No", "ಇಲ್ಲ"], ["yes", "Yes", "ಹೌದು"]], {
      after: `${K ? K.status === "loading" ? `<p class="wait"><span class="spin"></span> ${S("Asking e-Chawadi…", "ಇ-ಚಾವಡಿಯನ್ನು ಕೇಳುತ್ತಿದೆ…")}</p>` : note(K.status === "fetched" ? "ok" : "warn", K.status === "fetched" ? [`e-Chawadi says: ${esc(K.summary)}`, `ಇ-ಚಾವಡಿ: ${esc(knOf(K.summary) ?? "ಉತ್ತರಿಸಿದೆ")}`] : ["e-Chawadi could not be checked", "ಇ-ಚಾವಡಿ ನೋಡಲು ಆಗಲಿಲ್ಲ"], K.status === "fetched" ? (Array.isArray(K.from) ? K.from.map(esc) : esc(K.from || "")) : [esc(K.reason || ""), esc(knOf(K.reason) ?? "ಜಾಲತಾಣ ಉತ್ತರಿಸಲಿಲ್ಲ. ನೀವೇ ನೋಡಿ ಉತ್ತರಿಸಿ.")]) : ""}
        ${govCard("rccms", "See if this survey number has a case.", "ಈ ಸರ್ವೆ ನಂಬರ್ ಮೇಲೆ ಪ್ರಕರಣ ಇದೆಯೇ ನೋಡಿ.")}` }));
    return list; },

  details: (c) => visibleQs(c.problem, c.answers || {}).map((q) => { const id = `answers.${q.k}`, v = c.answers?.[q.k];
    if (q.input) return { id: q.k, ok: true, en: q.input, kn: q.kn, done: !!v, sum: esc(v), body: q.portal ? govCard(q.portal, GOV[q.portal].does, GOV[q.portal].doesKn, id, S(q.input, q.kn)) : field(id, q.input, q.kn) };
    return tap(q.k, id, q.q, q.kn, q.opts, { after: q.portal ? govCard(q.portal, GOV[q.portal].does, GOV[q.portal].doesKn) : "" }); }),

  death: (c) => { const d = c.deceased; return [
    { id: "name", ok: true, en: "Their name, and the day they died?", kn: "ತೀರಿಕೊಂಡವರ ಹೆಸರು, ದಿನಾಂಕ?", done: !!d.name && !!d.dod, sum: `${esc(d.name || "")}${d.dod ? `, ${esc(new Date(d.dod).toLocaleDateString("en-IN"))}` : ""}`, help: ["The name as it is on the RTC.", "ಪಹಣಿಯಲ್ಲಿ ಇರುವಂತೆಯೇ ಹೆಸರು."],
      body: `<div class="row">${field("deceased.name", "Name", "ಹೆಸರು")}${field("deceased.dod", "Date of death", "ಮರಣ ದಿನಾಂಕ", { type: "date" })}</div>` },
    tap("sex", "deceased.sex", "Man or woman?", "ಗಂಡೋ, ಹೆಣ್ಣೋ?", [["male", "Man", "ಗಂಡು"], ["female", "Woman", "ಹೆಣ್ಣು"]]),
    tap("religion", "deceased.religion", "Their religion?", "ಅವರ ಧರ್ಮ?", RELIGION, { help: ["The law of inheritance depends on it.", "ಪೌತಿಯ ಕಾನೂನು ಇದರ ಮೇಲೆ ನಿಂತಿದೆ."] }),
    tap("cert", "deceased.deathCert", "Do they have the death certificate?", "ಮರಣ ಪ್ರಮಾಣಪತ್ರ ಇದೆಯೇ?", [["yes", "They have it", "ಇದೆ"], ["lost", "Lost", "ಕಳೆದಿದೆ"], ["no", "Never registered", "ನೋಂದಣಿ ಆಗಿಲ್ಲ"]],
      { after: govCard("sevasindhu", "Download it with the family's phone OTP. Write its number here.", "ಕುಟುಂಬದ ಫೋನ್ OTP ಬಳಸಿ ಪಡೆಯಿರಿ. ಸಂಖ್ಯೆ ಇಲ್ಲಿ ಬರೆಯಿರಿ.", "gov.deathCertNo", S("Certificate number", "ಪ್ರಮಾಣಪತ್ರ ಸಂಖ್ಯೆ")) }),
  ]; },

  will: (c) => { const w = c.will; const list = [tap("has", "will.has", "Did they leave a will?", "ಉಯಿಲು ಬರೆದಿದ್ದಾರೆಯೇ?", [["no", "No will", "ಇಲ್ಲ"], ["yes", "Yes, a will", "ಹೌದು"], ["unknown", "Not sure", "ಗೊತ್ತಿಲ್ಲ"]])];
    if (w.has === "yes") list.push(
      tap("registered", "will.registered", "Is the will registered?", "ಉಯಿಲು ನೋಂದಣಿ ಆಗಿದೆಯೇ?", [["yes", "Registered", "ಆಗಿದೆ"], ["no", "Not registered", "ಆಗಿಲ್ಲ"]], { after: govCard("kaveri", "Search by document number.", "ದಾಖಲೆ ಸಂಖ್ಯೆಯಿಂದ ಹುಡುಕಿ.", "gov.willDocNo", S("Document number", "ದಾಖಲೆ ಸಂಖ್ಯೆ")) }),
      tap("accepted", "will.accepted", "Does every heir accept the will?", "ಎಲ್ಲ ವಾರಸುದಾರರೂ ಉಯಿಲನ್ನು ಒಪ್ಪುತ್ತಾರೆಯೇ?", [["all", "All accept", "ಎಲ್ಲರೂ ಒಪ್ಪುತ್ತಾರೆ"], ["contested", "Someone objects", "ಒಬ್ಬರು ಒಪ್ಪುತ್ತಿಲ್ಲ"]]),
      { id: "gives", ok: true, en: "What does the will give, and to whom?", kn: "ಉಯಿಲು ಯಾರಿಗೆ, ಏನು ಕೊಡುತ್ತದೆ?", help: ["Copy the words exactly. Vamsha never works out shares from a will.", "ಉಯಿಲಿನಲ್ಲಿ ಇರುವಂತೆಯೇ ಬರೆಯಿರಿ. ವಂಶ ಪಾಲು ಲೆಕ್ಕ ಹಾಕುವುದಿಲ್ಲ."], done: (w.beneficiaries || []).some((b) => b.name), sum: (w.beneficiaries || []).map((b) => esc(b.name)).join(", "),
        body: `<div class="people">${(w.beneficiaries || []).map((b, n) => `<div class="person person--will"><input type="text" data-wb="${n}" data-k="name" value="${esc(b.name)}" placeholder="${S("Name", "ಹೆಸರು")}" aria-label="${S("Name", "ಹೆಸರು")}"><input type="text" data-wb="${n}" data-k="gets" value="${esc(b.gets)}" placeholder="${S("What it gives", "ಏನು ಕೊಡುತ್ತದೆ")}" aria-label="${S("What it gives", "ಏನು ಕೊಡುತ್ತದೆ")}"><button class="x" data-act="delWb" data-n="${n}" aria-label="${S("Remove", "ತೆಗೆಯಿರಿ")}">×</button></div>`).join("")}</div><button class="btn btn--sm" data-act="addWb">${ic("plus", 18)} ${S("Add a person", "ಹೆಸರು ಸೇರಿಸಿ")}</button>` });
    return list; },

  family: (c) => { const f = c.family, d = c.deceased, ms = f.members; const n3 = ["daughters", "mother", "predeceased"].filter((k) => f.asked?.[k]).length;
    const list = [
      { id: "list", ok: true, en: "Who is in the family?", kn: "ಕುಟುಂಬದಲ್ಲಿ ಯಾರ್ಯಾರು ಇದ್ದಾರೆ?", say: "ನಿಮ್ಮ ಕುಟುಂಬದಲ್ಲಿ ಯಾರ್ಯಾರು ಇದ್ದಾರೆ? ತೀರಿಕೊಂಡವರನ್ನೂ ಹೇಳಿ.", help: ["Everyone, alive or not. Married daughters too.", "ಎಲ್ಲರೂ: ಬದುಕಿರುವವರು, ತೀರಿಕೊಂಡವರು, ಮದುವೆಯಾದ ಹೆಣ್ಣುಮಕ್ಕಳೂ."],
        done: ms.length > 0, sum: ms.map((m) => esc(relName(m))).join(", "),
        body: `<div class="people">${familyRows(c)}</div>
          <div class="adds">${["spouse", "son", "daughter", "mother", "grandchild", "childSpouse"].map((r) => { const h = r === "spouse" ? (d.sex === "female" ? ["Husband", "ಗಂಡ"] : ["Wife", "ಹೆಂಡತಿ"]) : r === "childSpouse" ? ["Son's widow", "ಸೊಸೆ (ವಿಧವೆ)"] : [REL[r].en.split(" (")[0], REL[r].kn]; return `<button class="btn btn--sm" data-act="addM" data-rel="${r}">${ic("plus", 16)} ${S(...h)}</button>`; }).join("")}</div>
          <section class="told"><h2>${S("Or let them say it", "ಅಥವಾ ಅವರೇ ಹೇಳಲಿ")}</h2><p class="help">${S("Tap the microphone and let the family speak, or type it. You read the words, then Vamsha makes the list.", "ಮೈಕ್ ಒತ್ತಿ ಕುಟುಂಬ ಮಾತಾಡಲಿ, ಅಥವಾ ಬರೆಯಿರಿ. ಮಾತನ್ನು ನೀವು ಓದಿ, ನಂತರ ವಂಶ ಪಟ್ಟಿ ಮಾಡುತ್ತದೆ.")}</p>
            <textarea id="said" rows="3" aria-label="${S("What the family says", "ಕುಟುಂಬ ಹೇಳುವುದು")}" placeholder="${S("Wife Gowramma, son Mahesh, daughter Lakshmi…", "ಹೆಂಡತಿ ಗೌರಮ್ಮ, ಮಗ ಮಹೇಶ್, ಮಗಳು ಲಕ್ಷ್ಮಿ…")}">${esc(f.said || "")}</textarea><div class="told__b"><button type="button" class="btn mic ${hearing() ? "on" : ""}" data-act="mic">${micIn()}</button><button class="btn" data-act="intake">${S("Make the list", "ಪಟ್ಟಿ ಮಾಡಿ")}</button></div>
            ${f.intakeAsk?.length ? note("warn", ["Also ask", "ಇದನ್ನೂ ಕೇಳಿ"], `<ul>${f.intakeAsk.map((a) => `<li>${esc(S(a, knOf(a) ?? a))}</li>`).join("")}</ul>`) : ""}</section>` },
      { id: "asked", en: "Did you ask these three?", kn: "ಈ ಮೂರನ್ನು ಕೇಳಿದ್ದೀರಾ?", say: "ಮದುವೆಯಾದ ಹೆಣ್ಣುಮಕ್ಕಳು ಇದ್ದಾರೆಯೇ? ತೀರಿಕೊಂಡವರ ತಾಯಿ ಬದುಕಿದ್ದಾರೆಯೇ? ಮೊದಲೇ ತೀರಿಕೊಂಡ ಮಕ್ಕಳು ಇದ್ದಾರೆಯೇ?", help: ["People left out here are the usual reason a case is stopped later.", "ಇಲ್ಲಿ ಹೆಸರು ಬಿಟ್ಟರೆ ಮುಂದೆ ಪ್ರಕರಣ ನಿಲ್ಲುತ್ತದೆ."], done: n3 === 3, sum: ["All three asked", "ಮೂರನ್ನೂ ಕೇಳಲಾಗಿದೆ"],
        body: `<div class="asks">${[["daughters", "All daughters, even married ones", "ಎಲ್ಲ ಹೆಣ್ಣುಮಕ್ಕಳು, ಮದುವೆಯಾದವರೂ"], ["mother", "Is the dead person's mother alive?", "ತೀರಿಕೊಂಡವರ ತಾಯಿ ಬದುಕಿದ್ದಾರೆಯೇ?"], ["predeceased", "Any child who died earlier, and their family", "ಮೊದಲೇ ತೀರಿಕೊಂಡ ಮಕ್ಕಳು, ಅವರ ಕುಟುಂಬ"]].map(([k, en, kn]) => `<label class="ask"><input type="checkbox" data-check="family.asked.${k}" ${f.asked?.[k] ? "checked" : ""}>${T(en, kn)}</label>`).join("")}</div>` },
    ];
    if (d.sex === "male" && c.will.has !== "yes") list.push(tap("landType", "family.landType", "How did he get this land?", "ಈ ಜಮೀನು ಅವರಿಗೆ ಹೇಗೆ ಬಂತು?", [["self", "He bought it", "ಸ್ವಂತ ಖರೀದಿ"], ["ancestral", "From his family", "ಪಿತ್ರಾರ್ಜಿತ"], ["unknown", "Not sure", "ಗೊತ್ತಿಲ್ಲ"]]));
    return list; },

  // One card per heir, then the certificate.
  papers: (c) => { const p = c.papers; const sh = shareMap(c);
    const heirs = heirsOf(c).map((m) => { const minor = m.age && +m.age < 18; const nm = esc(relName(m));
      return { id: `h-${m.id}`, ok: true, short: [nm, nm], en: `Does ${nm} agree?`, kn: `${nm} ಒಪ್ಪುತ್ತಾರೆಯೇ?`, say: "ಜಮೀನನ್ನು ಎಲ್ಲ ವಾರಸುದಾರರ ಹೆಸರಿಗೆ ಮಾಡಲು ನೀವು ಒಪ್ಪುತ್ತೀರಾ?",
        help: `${S(relEn(m), relKn(m))}${m.age ? `, ${esc(m.age)}` : ""}${sh[m.id] ? `, ${shareT(sh[m.id])}` : ""}. ${S("Ask them directly, not through a relative.", "ಅವರನ್ನೇ ಕೇಳಿ, ಬೇರೆಯವರ ಮೂಲಕ ಬೇಡ.")}`,
        done: (m.missing || (["agree", "disagree"].includes(m.consent) && m.idSeen)) && (!minor || !!m.guardian) && (!m.outside || !!m.outsideHow || m.missing),
        sum: m.missing ? ["Missing", "ಕಾಣೆಯಾಗಿದ್ದಾರೆ"] : m.consent === "disagree" ? ["Does not agree", "ಒಪ್ಪುತ್ತಿಲ್ಲ"] : ["Agrees, Aadhaar seen", "ಒಪ್ಪಿದ್ದಾರೆ, ಆಧಾರ್ ನೋಡಿದೆ"],
        body: `${pickM(m, "consent", [["agree", "Agrees", "ಒಪ್ಪುತ್ತಾರೆ"], ["disagree", "Does not agree", "ಒಪ್ಪುವುದಿಲ್ಲ"]])}
          <div class="asks"><label class="ask"><input type="checkbox" data-mc="${m.id}" data-k="idSeen" ${m.idSeen ? "checked" : ""}>${T("I saw their Aadhaar card", "ಅವರ ಆಧಾರ್ ಕಾರ್ಡ್ ನೋಡಿದೆ")}</label></div>
          <div class="row">${m.idSeen ? `<label class="f f--s"><span class="fl">${T("Last 4 digits only", "ಕೊನೆಯ 4 ಅಂಕಿ ಮಾತ್ರ")}</span><input type="text" inputmode="numeric" data-m="${m.id}" data-k="idLast4" maxlength="4" value="${esc(m.idLast4)}"></label>` : ""}
          <label class="f"><span class="fl">${T("What they said", "ಅವರು ಹೇಳಿದ್ದು")}</span><input type="text" data-m="${m.id}" data-k="statement" value="${esc(m.statement)}"></label></div>
          ${minor ? `<label class="f"><span class="fl">${T("Guardian's name (they are under 18)", "ಪೋಷಕರ ಹೆಸರು (18 ವರ್ಷದೊಳಗಿನವರು)")}</span><input type="text" data-m="${m.id}" data-k="guardian" value="${esc(m.guardian)}"></label>` : ""}
          <details class="more" ${m.outside || m.missing ? "open" : ""}><summary>${S("Not here in person?", "ಇಲ್ಲಿ ಇಲ್ಲವೇ?")}</summary><div class="asks">
            <label class="ask"><input type="checkbox" data-mc="${m.id}" data-k="outside" ${m.outside ? "checked" : ""}>${T("Lives outside Karnataka", "ಕರ್ನಾಟಕದ ಹೊರಗೆ ಇದ್ದಾರೆ")}</label>
            ${m.outside ? pickM(m, "outsideHow", [["ekyc", "Aadhaar e-KYC from there (e-Pauti)", "ಅಲ್ಲಿಂದಲೇ ಆಧಾರ್ ಇ-ಕೆವೈಸಿ (ಇ-ಪೌತಿ)"], ["poa", "Registered power of attorney", "ನೋಂದಾಯಿತ ಅಧಿಕಾರ ಪತ್ರ"]]) : ""}
            <label class="ask"><input type="checkbox" data-mc="${m.id}" data-k="missing" ${m.missing ? "checked" : ""}>${T("Missing, nobody knows where", "ಕಾಣೆಯಾಗಿದ್ದಾರೆ")}</label></div></details>
          ${c.msgs?.[m.name] ? `<div class="msg">${esc(S(c.msgs[m.name].en, c.msgs[m.name].kn))}</div>` : `<button class="link" data-act="consentMsgs">${S("Write a note I can send them", "ಅವರಿಗೆ ಕಳುಹಿಸಲು ಚೀಟಿ ಬರೆಯಿರಿ")}</button>`}` }; });
    const tree = tap("tree", "papers.tree", "Do they have the family tree certificate?", "ವಂಶವೃಕ್ಷ ಪ್ರಮಾಣಪತ್ರ ಇದೆಯೇ?", [["have", "They have it", "ಇದೆ"], ["applied", "Applied", "ಅರ್ಜಿ ಹಾಕಿದೆ"], ["no", "Not yet", "ಇನ್ನೂ ಇಲ್ಲ"]], { short: ["Family tree certificate", "ವಂಶವೃಕ್ಷ ಪ್ರಮಾಣಪತ್ರ"] });
    const out = [...heirs, tree];
    if (p.tree === "have") out.push(tap("match", "papers.treeMatches", "Is everyone in the family on the certificate?", "ಕುಟುಂಬದ ಎಲ್ಲರ ಹೆಸರೂ ಅದರಲ್ಲಿ ಇದೆಯೇ?", [["yes", "Yes, everyone", "ಹೌದು, ಎಲ್ಲರೂ"], ["no", "Someone is missing", "ಒಬ್ಬರ ಹೆಸರಿಲ್ಲ"]], { after: govCard("nadakacheri", "Write the certificate number.", "ಪ್ರಮಾಣಪತ್ರದ ಸಂಖ್ಯೆ ಬರೆಯಿರಿ.", "gov.treeNo", S("Certificate number", "ಪ್ರಮಾಣಪತ್ರ ಸಂಖ್ಯೆ")) }));
    return out; },
};
const pickM = (m, k, opts) => `<div class="pick">${opts.map(([val, en, kn]) => `<button type="button" class="${m[k] === val ? "on" : ""}" aria-pressed="${m[k] === val}" data-mp="${m.id}" data-k="${k}" data-v="${val}">${T(en, kn)}</button>`).join("")}</div>`;
function familyRows(c) { const ms = c.family.members; if (!ms.length) return "";
  const dead = ms.filter((m) => (m.rel === "son" || m.rel === "daughter") && m.alive === false);
  const row = (m) => `<div class="person ${m.alive === false ? "dead" : ""} ${m.parentId ? "sub" : ""}">
      <input type="text" data-m="${m.id}" data-k="name" value="${esc(m.name)}" placeholder="${S("Name", "ಹೆಸರು")}" aria-label="${S("Name", "ಹೆಸರು")}">
      <select class="quiet" data-m="${m.id}" data-k="rel" aria-label="${S("Relation", "ಸಂಬಂಧ")}">${Object.entries(REL).map(([k, r]) => `<option value="${k}" ${m.rel === k ? "selected" : ""}>${k === "spouse" ? S(relEn({ rel: k }), relKn({ rel: k })) : S(r.en.split(" (")[0], r.kn)}</option>`).join("")}</select>
      <input type="number" data-m="${m.id}" data-k="age" value="${esc(m.age)}" placeholder="${S("Age", "ವಯಸ್ಸು")}" aria-label="${S("Age", "ವಯಸ್ಸು")}" min="0" max="120">
      <select class="quiet" data-m="${m.id}" data-k="alive" aria-label="${S("Alive or died", "ಬದುಕಿದ್ದಾರೆಯೇ")}"><option value="1" ${m.alive !== false ? "selected" : ""}>${S("Alive", "ಬದುಕಿದ್ದಾರೆ")}</option><option value="0" ${m.alive === false ? "selected" : ""}>${S("Died", "ತೀರಿಕೊಂಡರು")}</option></select>
      <button class="x" data-act="delM" data-id="${m.id}" aria-label="${S("Remove", "ತೆಗೆಯಿರಿ")}">×</button>
      ${(m.rel === "grandchild" || m.rel === "childSpouse") ? `<select class="person__p" data-m="${m.id}" data-k="parentId" aria-label="${S("Whose family", "ಯಾರ ಕುಟುಂಬ")}"><option value="">${S("Whose family? (a son or daughter who died)", "ಯಾರ ಕುಟುಂಬ? (ತೀರಿಕೊಂಡ ಮಗ / ಮಗಳು)")}</option>${dead.map((p) => `<option value="${p.id}" ${m.parentId === p.id ? "selected" : ""}>${esc(relName(p))}</option>`).join("")}</select>` : ""}</div>`;
  const out = [];
  for (const m of ms.filter((x) => !x.parentId || !ms.some((p) => p.id === x.parentId))) { out.push(row(m)); for (const k of ms.filter((x) => x.parentId === m.id)) out.push(row(k)); }
  return out.join(""); }

// ---------- screens ----------
const practising = (c) => demo || c?.sample;
const when = (x) => new Date(x).toLocaleString(S("en-IN", "kn-IN-u-nu-latn"), { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
function chrome() {
  document.documentElement.lang = lang; document.documentElement.dataset.lang = lang; document.title = S("Vamsha café desk", "ವಂಶ ಕೆಫೆ ಮೇಜು");
  $(".bar__logo span").textContent = S("Vamsha", "ವಂಶ"); $(".bar__logo").setAttribute("aria-label", S("Vamsha, all cases", "ವಂಶ, ಎಲ್ಲ ಪ್ರಕರಣ")); $("#langBtn").setAttribute("aria-label", S("Change language", "ಭಾಷೆ ಬದಲಿಸಿ"));
  $("#who").innerHTML = worker ? esc(worker.name) : S("Your name", "ನಿಮ್ಮ ಹೆಸರು");
  $("#langBtn").innerHTML = `<span class="${lang === "kn" ? "on" : ""}">ಕನ್ನಡ</span><span class="${lang === "en" ? "on" : ""}">English</span>`;
  $("#tourBtn").textContent = S("How a case goes", "ಪ್ರಕರಣ ಹೇಗೆ ಸಾಗುತ್ತದೆ"); $("#moreLink").textContent = S("Checking desk", "ಪರಿಶೀಲನೆ ಮೇಜು");
  $("#runtime").textContent = !server ? S("Practice copy: no server, so Bhoomi cannot be read here.", "ಅಭ್ಯಾಸದ ಪ್ರತಿ: ಇಲ್ಲಿ ಭೂಮಿಯನ್ನು ಓದಲು ಆಗದು.") : server.agents === "lyzr" ? S("Connected. Helpers run on Lyzr; Bhoomi and e-Chawadi are read live.", "ಸಂಪರ್ಕದಲ್ಲಿದೆ. ಸಹಾಯಕರು Lyzr ನಲ್ಲಿ; ಭೂಮಿ, ಇ-ಚಾವಡಿ ನೇರವಾಗಿ.") : S("Helpers run on this server (no Lyzr key). Bhoomi and e-Chawadi are read live when they answer.", "ಸಹಾಯಕರು ಈ ಸರ್ವರ್‌ನಲ್ಲಿ (Lyzr ಕೀ ಇಲ್ಲ). ಭೂಮಿ, ಇ-ಚಾವಡಿ ಉತ್ತರಿಸಿದಾಗ ನೇರವಾಗಿ.");
}
function render() {
  chrome();
  if (!worker && demo) { worker = { name: "Meena", cafe: "JanAI Café, Holalkere", district: "Chitradurga", taluk: "Holalkere", hobli: "Talya", village: "Basavapura" }; localStorage.setItem(LS.worker, JSON.stringify(worker)); } // practice: a made-up worker, changed by tapping the name
  if (!worker) return profileModal(true);
  if (!cur) home(); else caseView();
}
// In Kannada the practice family's names are shown in Kannada letters too, wherever they land on the page.
new MutationObserver(() => { if (lang === "kn") knNames(document.body, demo || !!C()?.sample); }).observe(document.body, { childList: true, subtree: true });
addEventListener("storage", (e) => { if (e.key === LS.lang) { lang = load(LS.lang, "kn"); render(); } });
// Go to a step (and a question on it). The first step holds until the family has agreed.
function go(k, q = null) { const c = C(); if (k !== "start" && locked(c)) { k = "start"; q = null; toast("First the problem and the family's consent.", "ಮೊದಲು ಸಮಸ್ಯೆ ಮತ್ತು ಕುಟುಂಬದ ಒಪ್ಪಿಗೆ."); }
  enter(k, q); smooth(() => { render(); scrollTo({ top: 0 }); focusQ(); }); }
function focusQ() { const h = $("#openq h1"); if (h) { h.focus({ preventScroll: true }); const r = $("#openq").getBoundingClientRect(); if (r.top < 0 || r.top > innerHeight * .55) scrollTo({ top: scrollY + r.top - 24, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); } }
// After an answer: keep the typed answers, fold what is now answered, open the next question.
function answered() { const c = C(); const x = QS[step]?.(c).find((q) => q.id === edit); if (x && isDone(c, step, x) && !x.ok) edit = null; touch(); render(); focusQ(); }

const road = (c, v) => `<ol class="road">${journey(c, v).map((s, i) => `<li class="road__s road--${s.state}"><span class="road__m">${s.state === "done" ? ic("ok", 16) : i + 1}</span><div>${T(s.en, s.kn)}<small>${S(s.hint, s.hintKn)}</small></div></li>`).join("")}</ol>`;

const reasons = (on) => `<div class="why">${Object.entries(PROBLEMS).map(([k, x]) => `<button class="why__b why--${k} ${on === k ? "on" : ""}" data-problem="${k}">${picture(k)}${T(x.en, x.kn)}</button>`).join("")}</div>`;
function home() {
  const mine = cases.filter((c) => c.area === areaKey());
  $("#view").innerHTML = `<div class="home">
  <section class="hi"><h1>${T("Why have they come today?", "ಇಂದು ಯಾಕೆ ಬಂದಿದ್ದಾರೆ?")}</h1>${reasons()}</section>
  <div class="pane">  <section class="reg"><h2>${T(`Cases in ${esc(worker.taluk)}`, `${esc(worker.taluk)} ಪ್ರಕರಣಗಳು`)}</h2>
    ${mine.length ? `<div class="cases">${mine.map((c) => { const v = verdict(c); const P = PROBLEMS[c.problem]; const n = nextAction(c, v);
      return `<button class="crow" data-open="${c.id}"><span class="crow__ic lv-${v.level}">${picture(P?.icon)}</span>
        <span class="crow__t"><b>${esc(c.applicant.name || c.deceased.name || S("No name yet", "ಹೆಸರಿಲ್ಲ"))}</b><small>${S(esc(P?.en || "Problem not picked"), P?.kn || "ಸಮಸ್ಯೆ ಆರಿಸಿಲ್ಲ")}${c.land.village ? `, ${esc(c.land.village)}${c.land.survey ? ` ${esc(c.land.survey)}` : ""}` : ""}${c.sample ? `, ${S("practice", "ಅಭ್ಯಾಸ")}` : ""}</small></span>
        <span class="crow__n"><small>${S("Next", "ಮುಂದಿನದು")}</small>${S(esc(n.en), esc(n.kn))}</span><span class="todo__go">${ic("go", 20)}</span></button>`; }).join("")}</div>`
    : `<p class="empty">${S("No cases yet. Tap the reason above when a family sits down.", "ಇನ್ನೂ ಪ್ರಕರಣಗಳಿಲ್ಲ. ಕುಟುಂಬ ಬಂದು ಕುಳಿತಾಗ ಮೇಲಿನ ಕಾರಣ ಒತ್ತಿ.")}</p>`}</section>
  <section class="fold"><details ${mine.length ? "" : "open"}><summary>${T("Practise with a made-up family", "ಕಾಲ್ಪನಿಕ ಕುಟುಂಬದೊಂದಿಗೆ ಅಭ್ಯಾಸ")}</summary>
      <div class="samples">${Object.entries(SAMPLES).map(([k, x]) => `<button class="btn" data-sample="${k}">${T(x.en, x.kn)}</button>`).join("")}</div>
      <label class="ask"><input type="checkbox" id="demoOn" ${demo ? "checked" : ""}>${T("Practice mode: show “fill with sample answers” on every case", "ಅಭ್ಯಾಸ ಕ್ರಮ: ಪ್ರತಿ ಪ್ರಕರಣದಲ್ಲಿ “ಮಾದರಿ ಉತ್ತರ” ತೋರಿಸಿ")}</label></details>
    <details><summary>${T("Government websites", "ಸರ್ಕಾರಿ ಜಾಲತಾಣಗಳು")}</summary><div class="portals">${Object.values(GOV).map((g) => `<a class="portal" href="${g.url}" target="_blank" rel="noopener">${T(g.name, g.kn)}<small>${S(g.does, g.doesKn)}${g.live ? `, ${S("Vamsha reads this for you", "ವಂಶ ಇದನ್ನು ಓದುತ್ತದೆ")}` : ""}</small></a>`).join("")}</div></details></section></div></div>`;
}

const HEAD = {
  start: ["Listen first", "ಮೊದಲು ಕೇಳಿ"], land: ["The land", "ಜಮೀನು"], death: ["The person who died", "ತೀರಿಕೊಂಡವರು"], will: ["The will", "ಉಯಿಲು"], family: ["The family", "ಕುಟುಂಬ"],
  papers: ["Everyone's agreement", "ಎಲ್ಲರ ಒಪ್ಪಿಗೆ"], photos: ["Photograph the papers", "ದಾಖಲೆಗಳ ಫೋಟೋ ತೆಗೆಯಿರಿ"],
  details: { sold: ["About the sale", "ಖರೀದಿಯ ಬಗ್ಗೆ"], gift: ["About the gift", "ದಾನದ ಬಗ್ಗೆ"], partition: ["About the division", "ವಿಭಾಗದ ಬಗ್ಗೆ"], correction: ["What is wrong", "ಏನು ತಪ್ಪಾಗಿದೆ"], stuck: ["About the application", "ಅರ್ಜಿಯ ಬಗ್ಗೆ"], check: ["Before a sale or loan", "ಮಾರಾಟ / ಸಾಲಕ್ಕೆ ಮೊದಲು"], dispute: ["About the claim", "ವಿವಾದದ ಬಗ್ಗೆ"] },
};
// ---------- the record on the table ----------
// The case drawn as the thing it is about: the land record, whose name is on it, and who should come after. It fills in
// as the family answers, the line being asked about is lit, and a tap on a line goes to its question. Always labelled as
// the desk's own note, never dressed up as the government's paper. Heirs are in pencil until they agree with Aadhaar seen.
const LIT = { land: (q) => q === "find" ? "place" : "owner", death: () => "owner", will: () => "will", family: () => "kin", papers: () => "kin", photos: () => "papers", details: () => "ask" };
const shown = new Set(); // names already drawn, so only a new one is written in
const late = (m) => m.alive === false ? `<i>${S("late", "ದಿ.")}</i> ` : "";
function kin(c, openId = "") {
  const ms = c.family.members, sh = shareMap(c); const heirs = new Set(heirsOf(c).map((m) => m.id));
  const li = (m) => { const kids = ms.filter((k) => k.parentId === m.id); const fresh = !shown.has(m.id); shown.add(m.id); const h = heirs.has(m.id);
    const st = m.missing ? ["no", "missing", "ಕಾಣೆಯಾಗಿದ್ದಾರೆ"] : m.consent === "disagree" ? ["no", "does not agree", "ಒಪ್ಪಿಲ್ಲ"] : m.consent === "agree" && m.idSeen ? ["in", "agrees", "ಒಪ್ಪಿದ್ದಾರೆ"] : ["", "", ""];
    return `<li class="${h ? `k--${st[0] || "pencil"}` : "k--off"} ${fresh ? "k--new" : ""} ${openId === `h-${m.id}` ? "k--lit" : ""}"><span class="k"><b>${late(m)}${esc(m.name || "…")}</b><small>${S(relEn(m), relKn(m))}${sh[m.id] ? `, ${shareT(sh[m.id])}` : ""}</small>${st[0] ? `<em>${st[0] === "in" ? ic("ok", 14) : ""}${S(st[1], st[2])}</em>` : ""}</span>${kids.length ? `<ul>${kids.map(li).join("")}</ul>` : ""}</li>`; };
  const top = ms.filter((m) => !m.parentId || !ms.some((p) => p.id === m.parentId)); const rank = { spouse: 0, son: 1, daughter: 1, mother: 3, father: 3 };
  return top.length ? `<ul class="kin">${top.map((m, i) => [m, i]).sort((a, b) => (rank[a[0].rel] ?? 2) - (rank[b[0].rel] ?? 2) || a[1] - b[1]).map(([m]) => li(m)).join("")}</ul>` : `<p class="blank" aria-hidden="true"></p><p class="blank" aria-hidden="true"></p>`;
}
function sheet(c, openId = "") {
  const L = c.land, d = c.deceased, own = L.owners || [], O = own[L.ownerIndex], died = c.problem === "died", so = c.signoff, over = c.track?.rtc; const lit = LIT[step]?.(openId);
  const cell = (k, en, kn, v) => `<span class="cell"><small>${S(en, kn)}</small><b>${v ? esc(v) : ""}</b></span>`;
  const line = (id, go, q, label, body) => `<${locked(c) ? "div" : `button data-go="${go}" ${q ? `data-q="${q}"` : ""}`} class="ln ln--${id} ${lit === id ? "lit" : ""}"><small>${label}</small>${body}</${locked(c) ? "div" : "button"}>`;
  const owner = died ? d.name || O?.name : O?.name; const gone = died || L.ownerAlive === "no";
  const papers = (c.photos || []).filter((p) => p.img || p.thumb || p.src); const P = PROBLEMS[c.problem];
  const names = c.problem === "partition" ? own.map((o) => o.name) : ["sold", "gift"].includes(c.problem) && c.applicant.name ? [c.applicant.name] : [];
  const tag = L.source === "live" || L.source === "saved" ? S("read from Bhoomi", "ಭೂಮಿಯಿಂದ ಓದಿದ್ದು") : L.source === "test" ? S("practice record", "ಅಭ್ಯಾಸದ ದಾಖಲೆ") : L.source ? S("from the family's copy", "ಕುಟುಂಬದ ಪ್ರತಿಯಿಂದ") : "";
  return `<div class="sheet1__h"><b>${S("Land record", "ಪಹಣಿ")}</b><small>${S("Our working note, not the government's paper", "ನಮ್ಮ ಟಿಪ್ಪಣಿ, ಸರ್ಕಾರಿ ಪ್ರತಿ ಅಲ್ಲ")}</small></div>
    ${line("place", "land", "find", "", `<span class="cells">${cell("v", "Village", "ಊರು", L.village)}${cell("s", "Survey no.", "ಸರ್ವೆ ನಂ.", L.survey)}${cell("e", "Acres", "ಎಕರೆ", O?.extent)}</span>`)}
    ${line("owner", died ? "death" : "land", died ? "name" : "owner", over ? S("Was on the record", "ಹಿಂದೆ ಪಹಣಿಯಲ್ಲಿ") : S("On the record now", "ಈಗ ಪಹಣಿಯಲ್ಲಿ"), `<b class="own">${owner ? `${gone ? `<i>${S("late", "ದಿ.")}</i> ` : ""}${esc(owner)}` : `<span class="blank"></span>`}</b>${gone && d.dod ? `<span class="sub">${S("died", "ತೀರಿಕೊಂಡದ್ದು")} ${esc(new Date(d.dod).toLocaleDateString("en-IN"))}</span>` : ""}${tag && owner ? `<span class="sub">${tag}</span>` : ""}`)}
    ${died ? line("kin", "family", "", over ? S("On the new record", "ಹೊಸ ಪಹಣಿಯಲ್ಲಿ") : S("The family after them", "ಅವರ ನಂತರ ಕುಟುಂಬ"), kin(c, openId))
      : names.length ? line("ask", "details", "", c.problem === "partition" ? S("Wants to divide between", "ಇವರ ನಡುವೆ ಹಂಚಿಕೆ") : S("Name asked for", "ಬರಬೇಕಾದ ಹೆಸರು"), `<ul class="kin">${names.map((x) => `<li class="k--pencil"><span class="k"><b>${esc(x)}</b></span></li>`).join("")}</ul>`)
      : line("ask", "details", "", S("They ask", "ಅವರ ಕೋರಿಕೆ"), `<b class="req">${P ? S(P.en, P.kn) : ""}</b>`)}
    ${died && c.will.has ? line("will", "will", "", S("Will", "ಉಯಿಲು"), `<b class="req">${{ no: S("None", "ಇಲ್ಲ"), yes: S("There is one", "ಇದೆ"), unknown: S("Not known", "ಗೊತ್ತಿಲ್ಲ") }[c.will.has]}</b>`) : ""}
    ${(c.photos || []).length ? line("papers", "photos", "", S("Papers", "ದಾಖಲೆಗಳು"), `<span class="clips">${c.photos.map((p) => `<span class="${p.bad ? "bad" : ""}">${S(...kindT(c, p.kind))}</span>`).join("")}</span>`) : ""}
    ${so && Date.now() <= so.expires ? `<div class="stamp ${stamped === c.id ? "stamp--new" : ""}"><b>${S("Read and signed", "ಓದಿ ಸಹಿ ಮಾಡಿದೆ")}</b><span>${esc(so.by)}${so.second ? ` + ${esc(so.second)}` : ""}</span><small>${when(so.at)}, ${S("good for 72 hours", "72 ಗಂಟೆ ಮಾನ್ಯ")}</small></div>` : ""}`;
}
let stamped = null; // the case signed a moment ago: its stamp lands once
// Typing writes straight onto the record, without redrawing the question.
function syncSheet() { const el = $("#rec"), c = C(); if (el && c) el.innerHTML = sheet(c, QS[step] ? openQ(c, step, QS[step](c))?.id : ""); }

const wide = matchMedia("(min-width: 1024px)"); wide.addEventListener("change", () => cur && render());
function caseView() {
  const c = C(); for (const p of c.photos || []) p.bad = badRows(c, p).length;
  const v = verdict(c); const steps = stepsFor(c); if (!steps.includes(step)) step = "start";
  const P = PROBLEMS[c.problem]; const at = steps.indexOf(step);
  const state = (k) => { const its = v.items.filter((x) => x.where === k); if (!c.seen?.[k] || k === "result" || (k === "photos" && !(c.photos || []).length)) return ""; return its.some((x) => x.level === "red" || x.level === "stop") ? "bad" : its.length ? "warn" : "done"; };
  let n = 0;
  const path = phasesFor(c).map(([en, kn, ks]) => `<li class="ph"><ol aria-label="${S(en, kn)}">${ks.map((k) => { n++; const st = state(k); return `<li><button class="st st--${st || "todo"} ${k === step ? "on" : ""}" data-go="${k}" ${k === step ? 'aria-current="step"' : ""} ${k !== "start" && locked(c) ? "disabled" : ""}><span class="st__m">${st === "done" ? ic("ok", 14) : st === "bad" ? "!" : n}</span>${T(STEP[k].en, STEP[k].kn)}</button></li>`; }).join("")}</ol></li>`).join("");
  let body, open = null;
  if (QS[step]) { const q = questions(c, step); open = q.open; body = q.html + (step === "family" ? `<div id="treeOut">${treeAndPlot(c)}</div>` : ""); 
    const bad = v.items.filter((x) => x.where === step && (x.level === "red" || x.level === "stop") || (x.where === step && ["That owner has died", "An owner on the RTC has died"].includes(x.title)));
    body += bad.map((x) => note(x.level === "amber" ? "warn" : "bad", [esc(x.title), esc(x.kn)], [esc(x.todo), esc(x.todoKn)])).join("");
    if (bad.some((x) => /has died|is a will/.test(x.title)) && c.problem !== "died") body += `<button class="btn" data-act="toDied">${T("Switch to “Owner died”", "“ಮಾಲೀಕರು ತೀರಿಕೊಂಡಿದ್ದಾರೆ” ಎಂದು ಬದಲಿಸಿ")}</button>`;
  } else body = VIEWS[step](c, v);
  const h = step === "details" ? HEAD.details[c.problem] : HEAD[step]; const prev = nextOf(c, step, -1), next = nextOf(c, step);
  const owner = c.deceased.name || c.land.owners?.[c.land.ownerIndex]?.name;
  $("#view").innerHTML = `<div class="case">
  <aside class="table"><button class="back" data-act="home">${ic("back", 20)}${S("All cases", "ಎಲ್ಲ ಪ್ರಕರಣಗಳು")}</button>
    <details class="slip" ${wide.matches || slipOpen ? "open" : ""}><summary><b>${esc(owner || c.applicant.name || S("New family", "ಹೊಸ ಕುಟುಂಬ"))}</b><small>${[c.land.survey && c.land.owners?.length ? `${esc(c.land.village)} ${esc(c.land.survey)}` : "", P ? S(P.en, P.kn) : ""].filter(Boolean).join(", ")}</small></summary>
      <div class="sheet1" id="rec">${sheet(c, open?.id)}</div><button class="back back--del" data-act="erase">${S("Delete this case", "ಈ ಪ್ರಕರಣ ಅಳಿಸಿ")}</button></details></aside>
  <section class="work work--${step}"><details class="rail" ${wide.matches || railOpen ? "open" : ""}><summary><span>${at + 1} / ${steps.length}</span><b>${T(STEP[step].en, STEP[step].kn)}</b><span class="bar2">${steps.map((k, i) => `<i class="${i < at ? "p" : i === at ? "on" : ""}"></i>`).join("")}</span></summary><ol class="phs">${path}</ol></details>
    ${h && !open ? `<h1>${T(...h)}</h1>` : ""}${body}
    <div class="nav ${next && !open ? "nav--go" : ""}">${prev ? `<button class="btn" data-go="${prev}">${S("Back", "ಹಿಂದೆ")}</button>` : "<span></span>"}${next && !open ? `<button class="btn btn--go btn--next" data-go="${next}">${S("Next", "ಮುಂದೆ")}: ${S(STEP[next].en, STEP[next].kn)}</button>` : ""}</div>
    ${practising(c) && step !== "result" ? `<div class="demobar"><span>${S("Practice", "ಅಭ್ಯಾಸ")}</span><button class="link" data-act="demoFill">${S("Fill this step with sample answers", "ಈ ಹಂತಕ್ಕೆ ಮಾದರಿ ಉತ್ತರ")} (F)</button><button class="link" data-act="demoAll">${S("Fill everything", "ಎಲ್ಲವನ್ನೂ ತುಂಬಿ")} (Shift F)</button></div>` : ""}
    ${actsPanel(c)}</section></div>`;
  c.seen = { ...(c.seen || {}), [step]: true }; saveCases();
  if (step === "result") autoPlan(c, v);
}
let railOpen = false, slipOpen = false;

const KINDS = { rtc: "Family's RTC copy", death: "Death certificate", will: "Will", tree: "Family tree certificate", other: "Other paper" };
const KINDS_KN = { rtc: "ಕುಟುಂಬದ ಪಹಣಿ ಪ್ರತಿ", death: "ಮರಣ ಪ್ರಮಾಣಪತ್ರ", will: "ಉಯಿಲು", tree: "ವಂಶವೃಕ್ಷ ಪ್ರಮಾಣಪತ್ರ", other: "ಬೇರೆ ದಾಖಲೆ" };
const kindT = (c, k) => k === "other" && c.problem !== "died" ? ["Deed, order or other paper", "ಪತ್ರ, ಆದೇಶ ಅಥವಾ ಬೇರೆ ದಾಖಲೆ"] : [KINDS[k], KINDS_KN[k]];
const wanted = (c) => c.problem === "died" ? ["rtc", "death", ...(c.will.has === "yes" ? ["will"] : []), "tree", "other"] : ["rtc", "other"];
// Real family papers kept on this machine (served by the desk's own server from local-records/papers, never in git).
// For practice there are also two photographed old papers that come with the desk (papers/photos.json). They are too worn to
// be read without the online reader, so each carries a saved reading; the card says so when that is what is shown.
let LOCAL_PAPERS = null, DEMO_PHOTOS = [];
async function loadLocalPapers() { if (LOCAL_PAPERS) return; LOCAL_PAPERS = [];
  try { DEMO_PHOTOS = (await (await fetch("papers/photos.json")).json()).map((x) => ({ ...x, src: `papers/${x.file}` })); } catch {}
  try { if (await health()) { const r = await fetch("api/local-papers"); if (r.ok) LOCAL_PAPERS = ((await r.json()).papers || []).map((x) => ({ ...x, en: x.name, kn: x.name, src: `local-papers/${encodeURIComponent(x.file)}` })); } } catch {}
  if (step === "photos" && cur && photographed(C()).length) render(); }
const photographed = (c) => [...(LOCAL_PAPERS || []), ...(practising(c) ? DEMO_PHOTOS : [])];
const VIEWS = {
  // One row per paper this family needs, so the worker sees what is still to be photographed.
  photos: (c) => { const P = c.photos || []; loadLocalPapers(); for (const p of P) if (p.status === "reading" && p.at < LOADED) { p.status = "failed"; delete p.stage; }
    return `<p class="help">${S("Lay it flat, all four corners in view. Vamsha reads it and compares it with the government record. No paper today? Go on; you can add it later.", "ಸಮತಟ್ಟಾಗಿ ಇಟ್ಟು ನಾಲ್ಕೂ ಮೂಲೆ ಕಾಣುವಂತೆ ತೆಗೆಯಿರಿ. ವಂಶ ಅದನ್ನು ಓದಿ ಸರ್ಕಾರಿ ದಾಖಲೆಯೊಂದಿಗೆ ಹೋಲಿಸುತ್ತದೆ. ಇಂದು ದಾಖಲೆ ಇಲ್ಲವೇ? ಮುಂದೆ ಹೋಗಿ; ನಂತರ ಸೇರಿಸಬಹುದು.")}</p>
    ${!c.land.owners?.length ? note("warn", ["Get the land record first", "ಮೊದಲು ಪಹಣಿ ತನ್ನಿ"], ["Without it there is nothing to compare with.", "ಅದಿಲ್ಲದೆ ಹೋಲಿಸಲು ಆಗದು."]) : ""}
    ${photographed(c).length ? `<section class="ready"><h2>${S("Already photographed", "ಈಗಾಗಲೇ ತೆಗೆದ ಫೋಟೋ")}</h2><div>${photographed(c).map((x) => { const used = P.some((p) => p.file === x.file); return `<button class="ready__b" data-localpaper="${esc(x.file)}" ${used ? "disabled" : ""}><img src="${x.src}" alt="" width="72" height="96"><span><b>${esc(S(x.en, x.kn))}</b><small>${used ? S("Added", "ಸೇರಿಸಿದೆ") : S("Tap to use this paper", "ಬಳಸಲು ಒತ್ತಿ")}</small></span></button>`; }).join("")}</div></section>` : ""}
    <ul class="plist">${wanted(c).map((k) => { const mine = P.map((p, i) => [p, i]).filter(([p]) => p.kind === k); const last = mine.at(-1)?.[0];
      const st = !last ? S("No photo yet", "ಫೋಟೋ ಇಲ್ಲ") : last.status === "reading" ? S("Reading…", "ಓದುತ್ತಿದೆ…") : last.status === "failed" ? S("Could not read it", "ಓದಲು ಆಗಲಿಲ್ಲ") : last.bad ? S("Does not match", "ಹೊಂದುತ್ತಿಲ್ಲ") : S("Read", "ಓದಿದೆ");
      return `<li class="prow"><div class="prow__h"><div>${T(...kindT(c, k))}<small class="${last?.bad ? "bad" : ""}">${st}</small></div>
        <label class="btn ${last ? "btn--sm" : ""}">${ic("camera", 20)} ${last ? S("Another photo", "ಮತ್ತೊಂದು ಫೋಟೋ") : S("Take photo", "ಫೋಟೋ ತೆಗೆಯಿರಿ")}<input type="file" class="shot" data-kind="${k}" accept="image/*" capture="environment"></label></div>
        ${mine.map(([p, i]) => paperCard(c, p, i)).join("")}</li>`; }).join("")}</ul>
    ${practising(c) ? `<div class="samples"><span class="help">${S("Made-up pages for practice (another village, so they will not match)", "ಅಭ್ಯಾಸದ ಕಾಲ್ಪನಿಕ ಪುಟಗಳು (ಬೇರೆ ಊರು, ಹೊಂದುವುದಿಲ್ಲ)")}</span>${SAMPLE_PAPERS.map(([k, f, en, kn], i) => `<button class="btn btn--sm" data-samplepaper="${i}">${S(en, kn)}</button>`).join("")}</div>` : ""}`; },

  // The answer first, one next action, then what is left grouped by where it gets done, then sign, print, and the road.
  result: (c, v) => { const lv = v.level, t = c.track || {}, died = c.problem === "died"; const n = nextAction(c, v);
    const so = c.signoff, stale = so && Date.now() > so.expires, needs2 = lv === "red" || lv === "stop";
    const ist = (ms) => new Date(ms).toLocaleString(S("en-IN", "kn-IN-u-nu-latn"), { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) ;
    const act = { desk: `<button class="btn btn--go" data-go="${n.go}" ${n.q ? `data-q="${n.q}"` : ""}>${S("Do it now", "ಈಗಲೇ ಮಾಡಿ")}</button>`, stale: `<button class="btn btn--go" data-go="land" data-q="find">${S("Fetch again", "ಮತ್ತೆ ತನ್ನಿ")}</button>`,
      family: `<button class="btn btn--go" data-doc="bring">${ic("print", 20)} ${S("Print a slip for the family", "ಕುಟುಂಬಕ್ಕೆ ಚೀಟಿ ಮುದ್ರಿಸಿ")}</button>`, sign: `<a class="btn btn--go" href="#sign">${S("Go to signing", "ಸಹಿ ಮಾಡಲು")}</a>`, track: `<a class="btn btn--go" href="#road">${S("See the road", "ದಾರಿ ನೋಡಿ")}</a>` };
    act.office = act.print = act.family; act.blocked = act.sign;
    const worst = (k) => v.items.some((x) => (x.at || "desk") === k && (x.level === "red" || x.level === "stop")) ? 0 : 1;
    const groups = Object.entries(PLACES).sort((a, b) => worst(a[0]) - worst(b[0])).map(([k, p]) => { const its = v.items.filter((x) => (x.at || "desk") === k); if (!its.length) return "";
      const rows = []; for (const x of its) { const r = x.who && rows.find((y) => y.who === x.who); if (r) r.xs.push(x); else rows.push({ who: x.who, xs: [x] }); }
      return `<section class="grp"><h3>${T(p.en, p.kn)}<small>${S(p.who, p.whoKn)}</small></h3><ul>${rows.map((r) => { const x = r.xs[0]; const inner = `<span class="dot lv-${x.level}"></span><span class="todo__t">${r.xs.length > 1 ? `<b>${esc(r.who)}</b>${r.xs.map((y) => `<small>${esc(S(y.todo, y.todoKn))}</small>`).join("")}` : `${T(esc(x.title), esc(x.kn))}<small>${esc(S(x.todo, x.todoKn))}</small>`}</span>`;
        return `<li>${x.where && x.where !== "result" ? `<button class="todo" data-go="${x.where}" ${x.q ? `data-q="${x.q}"` : ""}>${inner}<span class="todo__go">${ic("go", 20)}</span></button>` : `<div class="todo">${inner}</div>`}</li>`; }).join("")}</ul></section>`; }).join("");
    const docs = died ? [["bring", "Slip for the family", "ಕುಟುಂಬಕ್ಕೆ ಚೀಟಿ"], ["statement", "Family statement", "ಕುಟುಂಬದ ಹೇಳಿಕೆ"], ["form1", "Form-1", "ಫಾರಂ-1"]] : [["bring", "Slip for the family", "ಕುಟುಂಬಕ್ಕೆ ಚೀಟಿ"], ["summary", "Case summary for the office", "ಕಚೇರಿಗೆ ಪ್ರಕರಣದ ಸಾರಾಂಶ"]];
    const ready = lv === "ok" && so && !stale;
    return `<div class="verdict lv-${lv}"><span class="verdict__ic">${ic(lv === "ok" ? "ok" : lv === "amber" ? "warn" : "stop", 34)}</span><h1 class="verdict__h">${T(esc(v.headline), esc(v.kn))}</h1>
    <div class="next"><small>${S("Do this next", "ಈಗ ಇದನ್ನು ಮಾಡಿ")}${n.place ? `, ${S(n.place.en, n.place.kn)}` : ""}</small><b>${T(esc(n.en), esc(n.kn))}</b>${n.todo ? `<p>${esc(S(n.todo, n.todoKn))}</p>` : ""}${act[n.kind] || ""}</div></div>
    ${groups ? `<h2 class="sec">${T("What is left, and where", "ಏನು ಬಾಕಿ, ಎಲ್ಲಿ")}</h2>${groups}` : ""}
    <section class="box" id="sign"><h2>${T("A person checks and signs", "ಒಬ್ಬರು ಓದಿ ಸಹಿ ಮಾಡಬೇಕು")}</h2>
      ${so ? `<p><b>${esc(so.by)}</b>${so.second ? ` + <b>${esc(so.second)}</b>` : ""}, ${S("true as of", "ಈ ಸಮಯಕ್ಕೆ ಸರಿ:")} ${ist(so.at)}</p><p class="help">${stale ? S("More than 72 hours old. Fetch the RTC and check again.", "72 ಗಂಟೆಗಿಂತ ಹಳೆಯದು. ಪಹಣಿ ತಂದು ಮತ್ತೆ ನೋಡಿ.") : S(`Good until ${ist(so.expires)}. Any change clears it.`, `${ist(so.expires)} ವರೆಗೆ ಮಾನ್ಯ. ಏನಾದರೂ ಬದಲಿಸಿದರೆ ಮತ್ತೆ ಸಹಿ ಬೇಕು.`)}</p><button class="link" data-act="unsign">${S("Clear the signature", "ಸಹಿ ತೆಗೆಯಿರಿ")}</button>`
      : `<p class="help">${S("Vamsha decides nothing. Read every line above, then sign.", "ವಂಶ ಏನನ್ನೂ ತೀರ್ಮಾನಿಸುವುದಿಲ್ಲ. ಮೇಲಿನ ಪ್ರತಿ ಸಾಲು ಓದಿ, ನಂತರ ಸಹಿ ಮಾಡಿ.")}</p>${needs2 ? `<label class="f"><span class="fl">${T("A red result needs a second person. Their name:", "ಕೆಂಪು ಫಲಿತಾಂಶಕ್ಕೆ ಇನ್ನೊಬ್ಬರೂ ನೋಡಬೇಕು. ಅವರ ಹೆಸರು:")}</span><input type="text" id="second"></label>` : ""}<button class="btn ${n.kind === "sign" || n.sign ? "btn--go" : ""}" data-act="sign">${ic("ok", 20)} ${S(`I read it all: ${esc(worker.name)}`, `ಎಲ್ಲ ಓದಿದ್ದೇನೆ: ${esc(worker.name)}`)}</button>`}</section>
    <section class="box"><h2>${T("Print and explain", "ಮುದ್ರಿಸಿ, ವಿವರಿಸಿ")}</h2><div class="docs">${docs.map(([k, en, kn]) => `<button class="btn ${k === "form1" && ready ? "btn--go" : ""}" data-doc="${k}">${ic("print", 20)} ${S(en, kn)}${k === "form1" && !ready ? ` (${S("draft", "ಕರಡು")})` : ""}</button>`).join("")}</div>
      ${died && !ready ? `<p class="help">${S("Form-1 stays a draft until nothing is left and you have signed.", "ಏನೂ ಬಾಕಿ ಇಲ್ಲದೆ, ನೀವು ಸಹಿ ಮಾಡುವವರೆಗೆ ಫಾರಂ-1 ಕರಡು ಮಾತ್ರ.")}</p>` : ""}
      ${c.explain ? `<blockquote class="read">${T(esc(c.explain.en), esc(c.explain.kn))}</blockquote>${say(c.explain.kn)}<p class="help">${esc(srcT(c.explain.src))}</p>` : `<button class="link" data-act="explain">${S("Write a few words to read to the family", "ಕುಟುಂಬಕ್ಕೆ ಓದಿ ಹೇಳಲು ಕೆಲವು ಮಾತು ಬರೆಯಿರಿ")}</button>`}
      ${needs2 || c.problem === "dispute" ? govCard("kslsa", "A free lawyer, from the District Legal Services Authority.", "ಜಿಲ್ಲಾ ಕಾನೂನು ಸೇವಾ ಪ್ರಾಧಿಕಾರದಿಂದ ಉಚಿತ ವಕೀಲರು.") : ""}</section>
    <section class="box" id="road"><h2>${T(`From today to the new RTC`, "ಇಂದಿನಿಂದ ಹೊಸ ಪಹಣಿಯವರೆಗೆ")}</h2><p class="help">${S("Tick each office step when it happens.", "ಕಚೇರಿಯ ಪ್ರತಿ ಹಂತ ಆದಾಗ ಗುರುತಿಸಿ.")}</p>
      <ol class="road">${journey(c, v).map((s, i) => `<li class="road__s road--${s.state}">${s.tick ? `<label><input type="checkbox" data-check="track.${s.key}" ${t[s.key] ? "checked" : ""}><span>${T(s.en, s.kn)}<small>${S(s.hint, s.hintKn)}</small></span></label>` : `<span class="road__m">${s.state === "done" ? ic("ok", 16) : i + 1}</span><div>${T(s.en, s.kn)}<small>${S(s.hint, s.hintKn)}</small></div>`}</li>`).join("")}</ol>
      ${["check", "dispute"].includes(c.problem) ? "" : `${field("track.ack", "Acknowledgement or MR number", "ಸ್ವೀಕೃತಿ ಅಥವಾ ಎಂ.ಆರ್. ಸಂಖ್ಯೆ")}<button class="link" data-act="objection">${t.objection ? S("Undo: nobody objected", "ಹಿಂತೆಗೆ: ಆಕ್ಷೇಪ ಇಲ್ಲ") : S("Someone filed an objection", "ಯಾರೋ ಆಕ್ಷೇಪಿಸಿದ್ದಾರೆ")}</button>`}</section>
    <details class="more"><summary>${S("The route planner's own notes", "ದಾರಿ ಯೋಜಕರ ಟಿಪ್ಪಣಿ")}</summary><div id="planOut">${c.plan ? planHtml(c.plan) : `<p class="help">…</p>`}</div></details>`; },
};
const SAMPLE_PAPERS = [["rtc", "papers/clean-rtc.png", "RTC copy", "ಪಹಣಿ ಪ್ರತಿ"], ["rtc", "papers/fake-rtc.png", "Edited RTC copy", "ತಿದ್ದಿದ ಪಹಣಿ"], ["death", "papers/clean-death.png", "Death certificate", "ಮರಣ ಪ್ರಮಾಣಪತ್ರ"], ["will", "papers/will-will.png", "Will", "ಉಯಿಲು"]];

function shareMap(c) { const r = shares({ law: c.deceased.law, sex: c.deceased.sex, landType: c.family.landType, members: c.family.members }); const o = {}; if (c.will.has !== "yes") for (const x of r.rows || []) o[x.id] = x; return o; }
// The planner answers in English. In Kannada the desk shows its own Kannada line for each step; a step the agent put in
// its own words has none, so then the desk's list for this case is shown instead.
const srcT = (x) => /^Lyzr/i.test(x || "") ? S(x, "Lyzr ಸಹಾಯಕ") : S("Written on this computer, without the online helper", "ಆನ್‌ಲೈನ್ ಸಹಾಯಕ ಇಲ್ಲದೆ ಈ ಕಂಪ್ಯೂಟರ್‌ನಲ್ಲೇ ಬರೆದದ್ದು");
const planHtml = (p) => { let steps = p.steps; if (lang === "kn") { const items = verdict(C()).items; const k = steps.map((s) => items.find((x) => x.todo === s)?.todoKn || knOf(s)); steps = k.every(Boolean) ? k : items.slice(0, 5).map((x) => x.todoKn || x.kn); }
  return `<ol class="plan">${steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ol><p class="help">${esc(srcT(p.src))}</p>`; };

function treeAndPlot(c) {
  const ms = c.family.members, d = c.deceased; if (!ms.length) return "";
  const will = c.will.has === "yes"; const r = will ? null : shares({ law: d.law, sex: d.sex, landType: c.family.landType, members: ms });
  const foot = will ? note("ok", ["The will decides who gets what", "ಯಾರಿಗೆ ಏನು ಎಂಬುದನ್ನು ಉಯಿಲು ಹೇಳುತ್ತದೆ"], ["Vamsha copies the will's words. It works out no shares.", "ವಂಶ ಉಯಿಲಿನ ಮಾತನ್ನು ನಕಲಿಸುತ್ತದೆ. ಪಾಲು ಲೆಕ್ಕ ಹಾಕುವುದಿಲ್ಲ."])
    : r?.refer ? note("warn", ["Shares are not shown", "ಪಾಲು ತೋರಿಸಿಲ್ಲ"], [esc(r.refer), knShares(r.refer)])
    : r?.rows?.length ? `<p class="help">${S(esc(r.basis), knShares(r.basis))} ${S("A guide only: the Tahsildar records the shares.", "ಇದು ಮಾಹಿತಿ ಮಾತ್ರ: ಪಾಲನ್ನು ತಹಶೀಲ್ದಾರ್ ದಾಖಲಿಸುತ್ತಾರೆ.")}${r.unsure ? ` ${S(esc(r.unsure), knShares(r.unsure))}` : ""}</p>` : "";
  return `<section class="box fam"><div class="fam__k"><h2>${T("The family", "ಕುಟುಂಬ")}</h2>${kin(c)}</div>${foot}</section>`;
}

// ---------- demo fill: fill the step on screen with sample answers (fictional people, the real Basavapura Sy. 6) ----------
// For rehearsals and the stage. The land step still asks Bhoomi and e-Chawadi live; everything typed is sample data.
const DEMO_PLACE = { district: "Chitradurga", taluk: "Holalkere", hobli: "Talya", village: "Basavapura", survey: "6" };
const notGov = (o) => !/gov|sarkar|ಸರ್ಕಾರ/i.test(`${o.category || ""} ${o.name || ""}`);
const FILL = {
  start: (c) => { c.problem ||= "died"; c.consent = true; c.refused = false;
    c.applicant = { name: "Mahesh R.", phone: "90000 00000", relation: c.problem === "died" ? "son" : c.problem === "sold" ? "buyer" : "owner", ...Object.fromEntries(Object.entries(c.applicant || {}).filter(([, v]) => v)) }; },
  land: async (c) => { Object.assign(c.land, DEMO_PLACE); touch(); render(); await fetchRtc();
    const L = C().land; if (!L.owners?.length) Object.assign(L, { owners: TEST_OWNERS, source: "test", fetchedAt: new Date().toISOString() });
    const n = Math.max(0, L.owners.findIndex(notGov)); L.ownerIndex = n; L.ownerMatch = "yes"; L.courtCase ||= "no";
    if (c.problem !== "died") L.ownerAlive ||= "yes"; },
  details: (c) => { const a = (c.answers ||= {});
    for (let i = 0; i < 6; i++) for (const q of visibleQs(c.problem, a)) if (a[q.k] == null) a[q.k] = q.input ? "1188/2024-25 (sample)" : (q.opts.find(([v]) => ["registered", "yes", "deed", "have", "clean", "no"].includes(v)) || q.opts[0])[0];
 },
  death: (c) => { const L = c.land; const o = L.owners?.[L.ownerIndex ?? 0];
    Object.assign(c.deceased, { name: c.deceased.name || o?.name || "RAMAPPA BIN KARIYAPPA", sex: "male", religion: "Hindu", law: "hindu", dod: "2025-08-14", deathCert: "yes" });
    (c.gov ||= {}).deathCertNo ||= "D-2025-0000 (sample)"; },
  will: (c) => { c.will.has ||= "no"; },
  family: (c) => { if (!c.family.members.length) c.family = { ...sampleDied.family(), asked: { daughters: true, mother: true, predeceased: true } }; c.family.landType ||= "self"; },
  // The photographs kept on this computer, if there are any. Stays on the step so everyone can watch them being read.
  photos: async (c) => { await loadLocalPapers(); const left = photographed(c).filter((x) => !(c.photos || []).some((p) => p.file === x.file)); (async () => { for (const x of left) await addLocal(x); })(); return left.length > 0; },
  papers: (c) => { for (const m of heirsOf(c)) Object.assign(m, { ...(m.age && +m.age < 18 ? { guardian: m.guardian || "Shobha" } : {}), ...(m.outside ? { outsideHow: m.outsideHow || "ekyc" } : {}), consent: m.consent && m.consent !== "pending" ? m.consent : "agree", idSeen: true, idLast4: m.idLast4 || "0000", statement: m.statement || "Agrees to the change, said in person (sample)." });
    Object.assign(c.papers, { tree: "have", treeMatches: "yes" }); (c.gov ||= {}).treeNo ||= "NK-2025-0000 (sample)"; },
};
addEventListener("keydown", (e) => { if (!cur || !practising(C()) || $("#modal").innerHTML || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || "") || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === "f" || e.key === "F") { e.preventDefault(); demoFill(e.shiftKey); } });
async function demoFill(all = false) {
  let c = C(); if (!c) return;
  do { const k = step; const f = all && k === "photos" ? null : FILL[k]; if (f) { c.sample = true; toast(`Sample answers: ${STEP[k].en}`, `ಮಾದರಿ ಉತ್ತರ: ${STEP[k].kn}`); const stay = await f(c); c = C(); touch(); if (stay === true) return; }
    const nx = nextOf(c, step); if (!nx) break; enter(nx); render(); scrollTo({ top: 0 });
    if (!all) break; await new Promise((r) => setTimeout(r, 350));
  } while (step !== "result");
  render();
}

// ---------- printable papers ----------
// Printed in the language on the screen. The office's own form is what gets filed; these are for checking and copying.
function printDoc(kind) {
  const c = C(); const d = c.deceased, L = c.land; const heirs = heirsOf(c); const v = verdict(c); const line = "________";
  const owner = L.owners?.[L.ownerIndex ?? 0]?.name || d.name || line;
  const draft = kind === "form1" && (v.level !== "ok" || !c.signoff || Date.now() > c.signoff.expires);
  const place = [L.village, L.hobli, L.taluk, L.district].filter(Boolean).join(", ") || line;
  const rel = (m) => esc(S(relEn(m), relKn(m)).split(" (")[0]); const day = (x) => x ? new Date(x).toLocaleDateString("en-IN", { day: "2-digit", month: "2-digit", year: "numeric" }) : line;
  const REL_A = { son: ["son", "ಮಗ"], daughter: ["daughter", "ಮಗಳು"], spouse: ["wife / husband", "ಹೆಂಡತಿ / ಗಂಡ"], owner: ["owner", "ಮಾಲೀಕರು"], buyer: ["buyer", "ಖರೀದಿದಾರರು"], family: ["owner's family", "ಮಾಲೀಕರ ಕುಟುಂಬ"], other: ["heir", "ವಾರಸುದಾರರು"] }[c.applicant.relation] || [line, line];
  const tbl = (cols, rows) => `<table><tr>${cols.map((h) => `<th>${h}</th>`).join("")}</tr>${rows.map((r) => `<tr>${r.map((x) => `<td>${x}</td>`).join("")}</tr>`).join("")}</table>`;
  const idc = (m) => m.idLast4 ? `XXXX XXXX ${esc(m.idLast4)}` : "";
  const H = { name: S("Name", "ಹೆಸರು"), rel: S("Relation", "ಸಂಬಂಧ"), age: S("Age", "ವಯಸ್ಸು"), alive: S("Alive", "ಬದುಕಿದ್ದಾರೆಯೇ"), id: S("Aadhaar (last 4)", "ಆಧಾರ್ (ಕೊನೆಯ 4)") };
  const sign = `<div class="sigs">${heirs.map((m) => `<div class="sig">${esc(relName(m))}<br><span>${S("Signature or thumb", "ಸಹಿ ಅಥವಾ ಹೆಬ್ಬೆಟ್ಟು")}</span></div>`).join("")}</div>`;
  const wit = (n) => `<div class="sig">${S("Witness", "ಸಾಕ್ಷಿ")} ${n}<br><span>${S("Name, address, signature", "ಹೆಸರು, ವಿಳಾಸ, ಸಹಿ")}</span></div>`;
  const cert = c.gov.deathCertNo ? esc(c.gov.deathCertNo) : line, dead = esc(d.name || line), land = `${S("survey no.", "ಸರ್ವೆ ನಂ.")} <b>${esc(L.survey || "____")}</b>, ${esc(place)}`;
  const bodies = {
    statement: () => `<h1>${S("Family statement for the family tree certificate", "ವಂಶವೃಕ್ಷ ಪ್ರಮಾಣಪತ್ರಕ್ಕಾಗಿ ಕುಟುಂಬದ ಹೇಳಿಕೆ")}</h1>
      <p>${S(`I, <b>${esc(c.applicant.name || line)}</b>, ${REL_A[0]} of the late <b>${dead}</b>, of ${esc(place)}, state that the above person died on <b>${day(d.dod)}</b> (death certificate ${cert}) and left behind these family members:`,
        `ನಾನು, <b>${esc(c.applicant.name || line)}</b>, ದಿವಂಗತ <b>${dead}</b> ಅವರ ${REL_A[1]}, ವಾಸ ${esc(place)}. ಅವರು <b>${day(d.dod)}</b> ರಂದು ತೀರಿಕೊಂಡರು (ಮರಣ ಪ್ರಮಾಣಪತ್ರ ${cert}). ಅವರ ಕುಟುಂಬದವರು:`)}</p>
      ${tbl([H.name, H.rel, H.age, H.alive, H.id], c.family.members.map((m) => [esc(relName(m)), rel(m), esc(m.age || ""), m.alive === false ? S("Died", "ತೀರಿಕೊಂಡಿದ್ದಾರೆ") : S("Alive", "ಬದುಕಿದ್ದಾರೆ"), idc(m)]))}
      <p>${c.will.has === "yes" ? S("There is a will; a copy is attached.", "ಉಯಿಲು ಇದೆ; ಪ್ರತಿ ಲಗತ್ತಿಸಿದೆ.") : S("To the best of our knowledge there is no will.", "ನಮಗೆ ತಿಳಿದ ಮಟ್ಟಿಗೆ ಉಯಿಲು ಇಲ್ಲ.")} ${S("No family member has been left out, including married daughters.", "ಮದುವೆಯಾದ ಹೆಣ್ಣುಮಕ್ಕಳೂ ಸೇರಿ ಯಾರ ಹೆಸರನ್ನೂ ಬಿಟ್ಟಿಲ್ಲ.")}</p>${sign}<div class="sigs">${wit(1)}${wit(2)}</div>`,
    form1: () => `<h1>${S("Application for inheritance khata (pauti), Form-1", "ಪೌತಿ ಖಾತೆಗಾಗಿ ಅರ್ಜಿ, ನಮೂನೆ-1")}</h1>
      <p>${S(`To the Village Accountant, ${esc(L.village || line)} village, ${esc(L.taluk || line)} taluk.`, `ಗ್ರಾಮ ಲೆಕ್ಕಾಧಿಕಾರಿಗಳಿಗೆ, ${esc(L.village || line)} ಗ್ರಾಮ, ${esc(L.taluk || line)} ತಾಲ್ಲೂಕು.`)}</p>
      <p>${S(`The land at ${land}, stands in the name of <b>${esc(owner)}</b>, who died on ${day(d.dod)}. We, the legal heirs, request that the land record be changed to our names.`, `${land}: ಈ ಜಮೀನು <b>${esc(owner)}</b> ಅವರ ಹೆಸರಿನಲ್ಲಿದೆ. ಅವರು ${day(d.dod)} ರಂದು ತೀರಿಕೊಂಡರು. ವಾರಸುದಾರರಾದ ನಮ್ಮ ಹೆಸರಿಗೆ ಖಾತೆ ಬದಲಿಸಿಕೊಡಬೇಕೆಂದು ಕೋರುತ್ತೇವೆ.`)}</p>
      ${tbl([S("Heir", "ವಾರಸುದಾರರು"), H.rel, H.age, H.id], heirs.map((m) => [esc(relName(m)), rel(m), esc(m.age || ""), idc(m)]))}
      <p><b>${S("Enclosed:", "ಲಗತ್ತು:")}</b> ${S("death certificate", "ಮರಣ ಪ್ರಮಾಣಪತ್ರ")} (${cert}), ${S("family tree certificate", "ವಂಶವೃಕ್ಷ ಪ್ರಮಾಣಪತ್ರ")} (${esc(c.gov.treeNo || line)}), ${S("RTC copy, ID of each heir", "ಪಹಣಿ ಪ್ರತಿ, ಪ್ರತಿ ವಾರಸುದಾರರ ಗುರುತಿನ ಚೀಟಿ")}${c.will.has === "yes" ? S(", copy of the will", ", ಉಯಿಲಿನ ಪ್ರತಿ") : ""}.</p>${sign}`,
    summary: () => `<h1>${S("Case summary", "ಪ್ರಕರಣದ ಸಾರಾಂಶ")}</h1>
      <p><b>${S("Problem", "ಸಮಸ್ಯೆ")}:</b> ${esc(S(PROBLEMS[c.problem]?.en || "", PROBLEMS[c.problem]?.kn || ""))}<br><b>${S("Land", "ಜಮೀನು")}:</b> ${land}<br><b>${S("Owner on the RTC", "ಪಹಣಿಯ ಮಾಲೀಕರು")}:</b> ${esc(owner)}${L.ownerAlive ? ` (${{ yes: S("alive", "ಬದುಕಿದ್ದಾರೆ"), no: S("died", "ತೀರಿಕೊಂಡಿದ್ದಾರೆ") }[L.ownerAlive] || S("not known", "ಗೊತ್ತಿಲ್ಲ")})` : ""}<br><b>${S("Asked by", "ಕೇಳಿದವರು")}:</b> ${esc(c.applicant.name || "")} (${S(...REL_A)})</p>
      ${tbl([S("Question", "ಪ್ರಶ್ನೆ"), S("Answer", "ಉತ್ತರ")], visibleQs(c.problem, c.answers || {}).map((q) => { const o = q.opts?.find((x) => x[0] === c.answers?.[q.k]); return [esc(S(q.q || q.input, q.kn)), esc(o ? S(o[1], o[2]) : c.answers?.[q.k] || S("not answered", "ಉತ್ತರ ಇಲ್ಲ"))]; }))}
      <p><b>${S("Result", "ಫಲಿತಾಂಶ")}:</b> ${esc(S(v.headline, v.kn))}</p><ol>${v.items.map((x) => `<li><b>${esc(S(x.title, x.kn))}</b> ${esc(S(x.todo, x.todoKn))}</li>`).join("")}</ol>
      <p>${c.signoff ? `${S("Read and signed by", "ಓದಿ ಸಹಿ ಮಾಡಿದವರು")} ${esc(c.signoff.by)}${c.signoff.second ? `, ${esc(c.signoff.second)}` : ""}, ${when(c.signoff.at)}. ${S("Vamsha decides nothing; the office decides.", "ವಂಶ ಏನನ್ನೂ ತೀರ್ಮಾನಿಸುವುದಿಲ್ಲ; ಕಚೇರಿ ತೀರ್ಮಾನಿಸುತ್ತದೆ.")}` : S("Not signed by a person yet.", "ಇನ್ನೂ ಯಾರೂ ಸಹಿ ಮಾಡಿಲ್ಲ.")}</p>`,
    // The slip goes home with the family, grouped by where each thing gets done.
    bring: () => `<h1>${S("What to do, and where to go", "ಏನು ಮಾಡಬೇಕು, ಎಲ್ಲಿ ಹೋಗಬೇಕು")}</h1><p><b>${esc(c.applicant.name || "")}</b>, ${esc(L.village || "")}, ${S("survey no.", "ಸರ್ವೆ ನಂ.")} ${esc(L.survey || "____")}</p>
      ${Object.entries(PLACES).map(([k, p]) => { const its = v.items.filter((x) => (x.at || "desk") === k); return its.length ? `<h2>${k === "desk" ? S("At this café", "ಈ ಕೆಫೆಯಲ್ಲಿ") : S(p.en, p.kn)}</h2><ul class="tick">${its.map((x) => `<li><b>${esc(S(x.title, x.kn || x.title))}</b><br>${esc(S(x.todo, x.todoKn || x.todo))}</li>`).join("")}</ul>` : ""; }).join("") || `<p><b>${S("Nothing is left.", "ಏನೂ ಬಾಕಿ ಇಲ್ಲ.")}</b> ${died(c) ? S("File Form-1 with the Village Accountant.", "ಗ್ರಾಮ ಲೆಕ್ಕಾಧಿಕಾರಿಗೆ ಫಾರಂ-1 ಸಲ್ಲಿಸಿ.") : ""}</p>`}
      <h2>${S("Always bring", "ಯಾವಾಗಲೂ ತನ್ನಿ")}</h2><p>${died(c) ? S("Aadhaar of every heir, death certificate, family tree certificate, RTC", "ಪ್ರತಿ ವಾರಸುದಾರರ ಆಧಾರ್, ಮರಣ ಪ್ರಮಾಣಪತ್ರ, ವಂಶವೃಕ್ಷ ಪ್ರಮಾಣಪತ್ರ, ಪಹಣಿ") : S("Applicant's Aadhaar, the deed or order, encumbrance certificate, RTC", "ಅರ್ಜಿದಾರರ ಆಧಾರ್, ಪತ್ರ ಅಥವಾ ಆದೇಶ, ಋಣಭಾರ ಪ್ರಮಾಣಪತ್ರ, ಪಹಣಿ")}</p>`,
  };
  const html = `${draft ? `<div class="draft">${S("DRAFT, not ready to file", "ಕರಡು, ಸಲ್ಲಿಸಲು ಸಿದ್ಧವಿಲ್ಲ")}: ${esc(S(v.headline, v.kn))}</div>` : ""}${c.sample ? `<div class="draft">${S("SAMPLE FAMILY, practice only", "ಮಾದರಿ ಕುಟುಂಬ, ಅಭ್ಯಾಸಕ್ಕೆ ಮಾತ್ರ")}</div>` : ""}${bodies[kind]()}
    <p class="foot">${S(`Prepared at ${esc(worker.cafe || "the JanAI Café")} by ${esc(worker.name)} on ${day(Date.now())}, case ${c.id}. Check the current form at the office.`, `ಸಿದ್ಧಪಡಿಸಿದ್ದು ${esc(worker.name)}, ${esc(worker.cafe || "JanAI ಕೆಫೆ")}, ${day(Date.now())}, ಪ್ರಕರಣ ${c.id}. ಈಗಿನ ಫಾರಂ ಕಚೇರಿಯಲ್ಲಿ ಖಚಿತಪಡಿಸಿ.`)}</p>`;
  if (!printPage(S({ statement: "Family statement", form1: "Form-1", summary: "Case summary", bring: "What to do" }[kind], { statement: "ಕುಟುಂಬದ ಹೇಳಿಕೆ", form1: "ಫಾರಂ-1", summary: "ಸಾರಾಂಶ", bring: "ಏನು ಮಾಡಬೇಕು" }[kind]), html, lang, (doc) => { if (lang === "kn") knNames(doc.body, !!c.sample); })) toast("Allow pop-ups to print.", "ಮುದ್ರಿಸಲು ಪಾಪ್-ಅಪ್ ಅನುಮತಿಸಿ.");
}
const died = (c) => c.problem === "died";

// ---------- papers: photo -> straighten -> read (Sarvam, or this computer when Sarvam cannot be reached) -> fields (Lyzr reader) -> compare with Bhoomi -> checks (Lyzr skeptic) ----------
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
// Rows that differ from the official record. A person may clear a NAME that differs only in spelling or script;
// a survey number or a village that differs can never be cleared here (rule R3).
const badRows = (c, p) => compareRows(c, p).filter((r) => r[3] === false && !(p.looked && (r[0] === "Owner" || r[0] === "Name")));
const FIELDS = { rtc: ["owner", "survey number", "village", "extent"], death: ["name of the deceased", "date of death"], will: ["testator", "date of will", "beneficiaries"], tree: ["head of family", "members"], other: ["names", "survey number"] };
const FIELDKN = { owner: "ಮಾಲೀಕರು", "survey number": "ಸರ್ವೆ ನಂ.", village: "ಊರು", extent: "ವಿಸ್ತೀರ್ಣ", "name of the deceased": "ಮೃತರ ಹೆಸರು", "date of death": "ಮರಣ ದಿನಾಂಕ", testator: "ಉಯಿಲು ಬರೆದವರು", "date of will": "ಉಯಿಲಿನ ದಿನಾಂಕ", beneficiaries: "ಯಾರಿಗೆ", "head of family": "ಕುಟುಂಬದ ಮುಖ್ಯಸ್ಥರು", members: "ಸದಸ್ಯರು", names: "ಹೆಸರುಗಳು" };
const LOADED = Date.now(); // a photo still "reading" from before this page was opened was cut off: say so, never spin for ever
const ROWKN = { Owner: "ಮಾಲೀಕರು", "Survey no.": "ಸರ್ವೆ ನಂ.", Village: "ಊರು", Extent: "ವಿಸ್ತೀರ್ಣ", Name: "ಹೆಸರು", "Date of death": "ಮರಣ ದಿನಾಂಕ" };
function paperCard(c, p, i) {
  const rows = compareRows(c, p); const bad = badRows(c, p); const onlyName = bad.length && bad.every((r) => r[0] === "Owner" || r[0] === "Name");
  return `<div class="pcard"><div class="pcard__h">${p.thumb ? `<button type="button" class="see" data-big="${i}" aria-label="${S("See the whole photo", "ಪೂರ್ಣ ಫೋಟೋ ನೋಡಿ")}"><img src="${p.thumb}" alt=""></button>` : ""}<div>
      ${p.status === "reading" ? `<p class="wait"><span class="spin"></span> ${esc(pair(p.stage || ["Reading…", "ಓದುತ್ತಿದೆ…"], S))}</p>` : ""}
      ${p.by === "saved" ? `<p class="help">${S("Demo photo. This is a saved reading, not read just now: the page is too worn to read without the online reader.", "ಪ್ರದರ್ಶನದ ಫೋಟೋ. ಇದು ಮೊದಲೇ ಉಳಿಸಿದ ಓದು, ಈಗ ಓದಿದ್ದಲ್ಲ: ಆನ್‌ಲೈನ್ ಓದುಗ ಇಲ್ಲದೆ ಓದಲಾಗದಷ್ಟು ಪುಟ ಸವೆದಿದೆ.")}</p>` : ""}${p.by === "local" ? `<p class="help">${S("Read on this computer, without the online reader", "ಆನ್‌ಲೈನ್ ಓದುಗ ಇಲ್ಲದೆ ಈ ಕಂಪ್ಯೂಟರ್‌ನಲ್ಲೇ ಓದಿದೆ")}</p>` : ""}${p.sample ? `<p class="help">${S("Made-up page", "ಕಾಲ್ಪನಿಕ ಪುಟ")}</p>` : ""}<button class="link" data-delpaper="${i}">${S("Remove", "ತೆಗೆಯಿರಿ")}</button></div></div>
      ${p.status === "failed" ? note("warn", ["Could not read this photo", "ಈ ಫೋಟೋ ಓದಲು ಆಗಲಿಲ್ಲ"], [`Take it again, flat and bright, or type the details on the other steps.`, `ಬೆಳಕಿನಲ್ಲಿ ಮತ್ತೆ ತೆಗೆಯಿರಿ, ಅಥವಾ ವಿವರವನ್ನು ಬೇರೆ ಹಂತಗಳಲ್ಲಿ ಬರೆಯಿರಿ.`]) : ""}
      ${p.faint ? note("warn", ["Too faint for this computer to be sure", "ಈ ಕಂಪ್ಯೂಟರ್‌ಗೆ ಖಚಿತವಾಗಿ ಓದಲು ಆಗುತ್ತಿಲ್ಲ"], ["It fills nothing in from this photo. Read the paper yourself, or take the photo again in better light.", "ಈ ಫೋಟೋದಿಂದ ಏನನ್ನೂ ತುಂಬಿಲ್ಲ. ದಾಖಲೆಯನ್ನು ನೀವೇ ಓದಿ, ಅಥವಾ ಹೆಚ್ಚು ಬೆಳಕಿನಲ್ಲಿ ಮತ್ತೆ ಫೋಟೋ ತೆಗೆಯಿರಿ."]) : ""}
      ${rows.length ? `<table class="cmp"><tr><th></th><th>${S("This paper", "ಈ ದಾಖಲೆ")}</th><th>${S("Government", "ಸರ್ಕಾರಿ")}</th><th></th></tr>${rows.map(([k, a, b, ok]) => `<tr class="${ok === false ? "bad" : ok ? "ok" : ""}"><th>${S(esc(k[0].toUpperCase() + k.slice(1)), ROWKN[k] || FIELDKN[k])}</th><td>${esc(a)}</td><td>${b == null ? "—" : esc(b)}</td><td>${ok === false ? S("Different", "ಬೇರೆ") : ok ? S("Same", "ಒಂದೇ") : ""}</td></tr>`).join("")}</table>` : ""}
      ${bad.length ? note("bad", ["This paper differs from the government record", "ಈ ದಾಖಲೆ ಸರ್ಕಾರಿ ದಾಖಲೆಗಿಂತ ಬೇರೆ ಇದೆ"], ["Trust the government copy. Ask where this paper came from.", "ಸರ್ಕಾರಿ ಪ್ರತಿಯನ್ನೇ ನಂಬಿ. ಈ ದಾಖಲೆ ಎಲ್ಲಿಂದ ಬಂತು ಎಂದು ಕೇಳಿ."]) + (onlyName ? `<button class="btn btn--sm" data-looked="${i}">${S("I looked: same person, only the spelling differs", "ನೋಡಿದೆ: ಅದೇ ವ್ಯಕ್ತಿ, ಕಾಗುಣಿತ ಮಾತ್ರ ಬೇರೆ")}</button>` : "")
        : p.looked ? note("ok", [`${esc(p.looked)} looked: same person, different spelling`, `${esc(p.looked)} ನೋಡಿದ್ದಾರೆ: ಅದೇ ವ್ಯಕ್ತಿ, ಕಾಗುಣಿತ ಬೇರೆ`]) : rows.some((r) => r[3]) ? note("ok", ["Same as the government record", "ಸರ್ಕಾರಿ ದಾಖಲೆಯಂತೆಯೇ ಇದೆ"]) : ""}
      ${p.checks?.some((x) => lang !== "kn" || x.titleKn || knOf(x.title)) ? `<div class="checks"><b>${S("Look at these before trusting it", "ನಂಬುವ ಮೊದಲು ಇವನ್ನು ನೋಡಿ")}</b>${p.checks.filter((x) => lang !== "kn" || x.titleKn || knOf(x.title)).map((x) => `<p class="${x.titleKn ? "doubt" : ""}">${esc(S(x.title, x.titleKn || knOf(x.title)))} <small>${esc(lang === "kn" ? x.whyKn || knOf(x.why) || "" : x.why)}</small></p>`).join("")}</div>` : ""}
      ${p.rejected?.length ? note("warn", ["Set aside: the reader wrote something that is not on the paper", "ದಾಖಲೆಯಲ್ಲಿ ಇಲ್ಲದ್ದನ್ನು ಬದಿಗಿಡಲಾಗಿದೆ"], p.rejected.map((x) => `${esc(S(x.key, FIELDKN[x.key]))}: “${esc(x.value)}”`).join("<br>")) : ""}
      ${p.lines?.length ? `<details class="more"><summary>${S("Everything that was read", "ಓದಿದ್ದೆಲ್ಲ")} (${p.lines.length})</summary><pre>${esc(p.lines.join("\n"))}</pre></details>` : ""}</div>`;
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
// Reads the page on this computer. Only words it is sure of may become fields (core/ocr.mjs page gate and WORD_MIN).
async function readHere(jpeg) {
  const [{ ocr }, { pageGate, WORD_MIN }] = await Promise.all([import("./desk-paper.js"), import("../core/ocr.mjs")]);
  const o = await ocr(await loadImg(jpeg)); const sure = pageGate(o).readable ? o.lines.filter((l) => l.words.every((w) => w.conf >= WORD_MIN)).map((l) => l.text) : [];
  return { all: o.lines.map((l) => l.text), sure };
}
const addLocal = (x) => { const c = C(); c.nextKind = wanted(c).includes(x.kind) ? x.kind : "other"; return addPhoto(x.src, false, x.file, x.lines); };
async function addPhoto(src, sample = false, file = null, saved = null) {
  const c = C(); const kind = c.nextKind || "rtc"; const p = { kind, status: "reading", stage: ["Straightening the photo…", "ಫೋಟೋ ನೇರ ಮಾಡುತ್ತಿದೆ…"], sample, ...(file ? { file } : {}), at: Date.now() };
  const show = () => { if (cur !== c.id) return saveCases(); touch(); if (step === "photos") render(); };
  const fail = (why) => { p.status = "failed"; p.why = why; delete p.stage; logAct("reader", "Tried to read a paper", "not read", why); agentSay("reader", ["could not read that one.", "ಓದಲು ಆಗಲಿಲ್ಲ."], { hold: 6000 }); show(); };
  (c.photos ||= []).push(p); show();
  let prep; try { prep = await prepare(src); } catch { return fail("this picture could not be opened"); }
  p.thumb = prep.thumb; if (prep.did.length) logAct("reader", "Straightened the photo", "code", prep.did.join(", ")); p.stage = ["Reading the paper…", "ದಾಖಲೆ ಓದುತ್ತಿದೆ…"]; show();
  agentSay("reader", ["is reading the paper…", "ದಾಖಲೆ ಓದುತ್ತಿದೆ…"], { working: true });
  let r = null; if (await health()) try { r = await api("api/read", { image: prep.jpeg.split(",")[1] }, 45000); } catch {}
  let lines = r?.a?.lines || r?.b?.lines || [], usable = lines;
  if (lines.length) logAct("reader", `Read the ${KINDS[kind].toLowerCase()}`, r.a ? "Sarvam Vision, live" : "Bhashini, live", `${lines.length} lines`);
  else if (saved) { lines = usable = saved; p.by = "saved"; logAct("reader", `Read the ${KINDS[kind].toLowerCase()}`, "saved reading", `${lines.length} lines`); }
  else { p.stage = ["Reading it on this computer…", "ಈ ಕಂಪ್ಯೂಟರ್‌ನಲ್ಲೇ ಓದುತ್ತಿದೆ…"]; show();
    try { const h = await readHere(prep.jpeg); lines = h.all; usable = h.sure; } catch {}
    if (!lines.length) return fail(r?.reason || "no words found");
    p.by = "local"; p.faint = !usable.length; logAct("reader", `Read the ${KINDS[kind].toLowerCase()}`, "local backup", `${lines.length} lines`); }
  p.lines = lines; lines = usable;
  p.stage = ["Finding the name and numbers…", "ಹೆಸರು, ಸಂಖ್ಯೆ ಹುಡುಕುತ್ತಿದೆ…"]; show();
  const fr = lines.length ? await agent("reader", { kind, lines, keys: FIELDS[kind] }, "reader", ["is finding the name and numbers…", "ಹೆಸರು, ಸಂಖ್ಯೆ ಹುಡುಕುತ್ತಿದೆ…"]) : {};
  // Code gate: keep an agent's value only if it is printed on the paper; anything else is set aside and named.
  // Whole value only: "17 ಎಕರೆ" cut from "2.17 ಎಕರೆ" does not count.
  const onPaper = (v) => { const n = (x) => String(x).replace(/\s+/g, " ").trim(); const e = n(v).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(`(^|[^\\d./])${e}($|[^\\d./])`); return !!n(v) && lines.some((l) => re.test(n(l))); };
  const said = fr.out?.fields?.filter((x) => x.value) || [];
  p.fields = said.filter((x) => onPaper(x.value)); p.rejected = said.filter((x) => !onPaper(x.value));
  for (const q of quickFields(kind, lines)) if (!p.fields.some((x) => x.key === q.key)) p.fields.push(q);
  if (p.rejected.length) logAct("reader", "Set aside the agent's reading", "code check", p.rejected.map((x) => `${x.key}: "${x.value}" is not on the paper`).join("; "));
  p.stage = ["Comparing with Bhoomi…", "ಭೂಮಿಯೊಂದಿಗೆ ಹೋಲಿಸುತ್ತಿದೆ…"]; show();
  const ck = await agent("skeptic", { kind, fields: Object.fromEntries(p.fields.map((x) => [x.key, x.value])) }, "skeptic", ["is looking for what to doubt…", "ಅನುಮಾನದ ಅಂಶ ನೋಡುತ್ತಿದೆ…"]);
  p.checks = [...doubts(lines), ...(ck.out?.checks || [])];
  const bad = compareRows(c, p).filter((x) => x[3] === false).length;
  if (bad) logAct("skeptic", "Compared the paper with Bhoomi", "code check", `${bad} field(s) do not match the official record`);
  else if (compareRows(c, p).some((x) => x[3])) logAct("skeptic", "Compared the paper with Bhoomi", "code check", "matches the official record");
  agentSay("skeptic", bad ? ["This paper differs from Bhoomi. Look closely.", "ಈ ದಾಖಲೆ ಭೂಮಿಗಿಂತ ಬೇರೆ ಇದೆ. ಗಮನಿಸಿ."] : p.faint ? ["Too faint. Read it yourself.", "ಮಸುಕಾಗಿದೆ. ನೀವೇ ಓದಿ."] : ["Read. Check the table.", "ಓದಿದೆ. ಪಟ್ಟಿ ನೋಡಿ."], { hold: 7000 });
  p.status = "read"; delete p.stage; show();
}

// ---------- actions ----------
// Where a record came from, said plainly: live now, or the last real answer this desk got from the portal.
function fromWhere(r, portal) {
  const t = (x) => x ? new Date(x).toLocaleString(S("en-IN", "kn-IN-u-nu-latn"), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "";
  const pk = portal === "Bhoomi" ? "ಭೂಮಿ" : "ಇ-ಚಾವಡಿ";
  return r.source === "saved" ? [`${portal} is slow right now, so this is the desk's last copy from ${portal}, fetched ${t(r.savedAt)}. Fetch again before filing.`, `${pk} ಈಗ ನಿಧಾನವಾಗಿದೆ. ಇದು ${t(r.savedAt)} ರಂದು ತಂದ ಪ್ರತಿ. ಅರ್ಜಿಗೆ ಮೊದಲು ಮತ್ತೆ ತನ್ನಿ.`] : [`Live from ${portal}, ${t(r.fetchedAt)}.`, `${pk}ಯಿಂದ ಈಗಷ್ಟೇ, ${t(r.fetchedAt)}.`];
}
async function fetchRtc() {
  const c = C(), L = c.land;
  const miss = ["district", "taluk", "hobli", "village", "survey"].filter((k) => !String(L[k] || "").trim());
  if (miss.length) { const KN = { district: "ಜಿಲ್ಲೆ", taluk: "ತಾಲ್ಲೂಕು", hobli: "ಹೋಬಳಿ", village: "ಊರು", survey: "ಸರ್ವೆ ನಂಬರ್" }; L.fetchMsg = { kind: "warn", title: [`First fill: ${miss.join(", ")}`, `ಮೊದಲು ಬರೆಯಿರಿ: ${miss.map((k) => KN[k]).join(", ")}`], body: "" }; touch(); return render(); }
  agentSay("bhoo", ["is asking Bhoomi…", "ಭೂಮಿಯನ್ನು ಕೇಳುತ್ತಿದೆ…"], { working: true });
  L.fetchMsg = { kind: "", title: [`<span class="spin"></span> Asking Bhoomi now…`, `<span class="spin"></span> ಭೂಮಿಯನ್ನು ಕೇಳುತ್ತಿದೆ…`], body: ["The government site can take 10 to 20 seconds.", "ಸರ್ಕಾರಿ ಜಾಲತಾಣ 10 ರಿಂದ 20 ಸೆಕೆಂಡು ತೆಗೆದುಕೊಳ್ಳಬಹುದು."] }; render();
  const h = await health(); let r = null;
  if (!h) r = { status: "unknown", reason: "this copy of the desk has no server (static site)" };
  else try { r = await api("api/records/rtc", { caseId: c.id, query: { district: L.district, taluk: L.taluk, hobli: L.hobli, village: L.village, survey: L.survey } }); } catch (e) { r = { status: "unknown", reason: e.message }; }
  L.choices = null;
  if (r.status === "fetched" && r.rtc?.owners?.length) {
    L.owners = r.rtc.owners.map((o) => ({ name: o.name, extent: o.extent?.text, category: o.category }));
    L.flags = { courtStay: r.rtc.owners.some((o) => o.courtStay), govRestriction: r.rtc.owners.some((o) => o.govRestriction), ongoingMutation: !!r.rtc.ongoingMutation };
    L.source = r.source === "saved" ? "saved" : "live"; L.fetchedAt = r.fetchedAt; L.sha = r.sha256; L.ownerMatch = null; L.ownerIndex = null;
    L.fetchMsg = { kind: "ok", title: [`${L.owners.length} owner(s) on the official RTC`, `ಅಧಿಕೃತ ಪಹಣಿಯಲ್ಲಿ ${L.owners.length} ಮಾಲೀಕರು`], body: fromWhere(r, "Bhoomi") };
    edit = null;
    logAct("bhoo", `Read the official RTC for Sy. No. ${L.survey}, ${L.village}`, r.source === "saved" ? "Bhoomi, saved copy" : "Bhoomi, live", `${L.owners.length} owner(s): ${L.owners.slice(0, 2).map((o) => o.name).join(", ")}${L.owners.length > 2 ? "…" : ""}`);
    touch(); render(); await checkCourt();
  } else {
    L.fetchMsg = { kind: "warn", title: r.choices?.length ? ["Bhoomi has no such name. Pick one of these:", "ಭೂಮಿಯಲ್ಲಿ ಆ ಹೆಸರಿಲ್ಲ. ಇವುಗಳಲ್ಲಿ ಆರಿಸಿ:"] : ["Bhoomi did not answer", "ಭೂಮಿ ಉತ್ತರಿಸಲಿಲ್ಲ"], reason: r.reason || "", body: [`Try again in a minute, or type the owner from the family's copy. (${esc(r.reason || "unknown")})`, "ಒಂದು ನಿಮಿಷ ಬಿಟ್ಟು ಪ್ರಯತ್ನಿಸಿ, ಅಥವಾ ಕುಟುಂಬದ ಪ್ರತಿಯಿಂದ ಮಾಲೀಕರ ಹೆಸರು ಬರೆಯಿರಿ."] };
    if (r.choices?.length) L.choices = r.choices;
    $("#say").hidden = true;
    touch(); render();
  }
}
async function checkCourt() {
  const c = C(), L = c.land; let r;
  agentSay("bhoo", ["is asking e-Chawadi about court cases…", "ಪ್ರಕರಣಗಳ ಬಗ್ಗೆ ಇ-ಚಾವಡಿಯನ್ನು ಕೇಳುತ್ತಿದೆ…"], { working: true });
  L.court = { status: "loading" }; render();
  try { r = await api("api/records/rccms", { caseId: c.id, query: { district: L.district, taluk: L.taluk, hobli: L.hobli, village: L.village, survey: L.survey } }); } catch (e) { r = { status: "unknown", reason: e.message }; }
  L.court = { status: r.status, summary: r.summary, reason: r.reason, rows: r.rows, from: fromWhere(r, "e-Chawadi") };
  logAct("bhoo", "Checked revenue court cases", r.status === "fetched" ? (r.source === "saved" ? "e-Chawadi, saved copy" : "e-Chawadi, live") : "not reached", r.status === "fetched" ? r.summary : r.reason);
  agentSay("bhoo", r.status === "fetched" ? ["e-Chawadi answered. You confirm.", "ಇ-ಚಾವಡಿ ಉತ್ತರಿಸಿದೆ. ನೀವು ಖಚಿತಪಡಿಸಿ."] : ["could not check court cases.", "ಪ್ರಕರಣ ನೋಡಲು ಆಗಲಿಲ್ಲ."], { hold: 6000 });
  touch(); render();
}
// Voice only fills the box; the worker reads it before anything is made of it.
const micIn = () => `${ic("mic", 22)} ${hearing() ? S("Stop", "ನಿಲ್ಲಿಸಿ") : S("Speak in Kannada", "ಕನ್ನಡದಲ್ಲಿ ಮಾತಾಡಿ")}`;
function listenToFamily() {
  if (hearing()) return stopHearing(); hush(); const c = C(), before = $("#said").value.trim();
  const show = () => { const b = $("[data-act=mic]"); if (b) { b.innerHTML = micIn(); b.classList.toggle("on", hearing()); } };
  startHearing({ server, say: (t) => { c.family.said = `${before} ${t}`.trim(); const box = $("#said"); if (box) box.value = c.family.said; }, done: (why) => { show(); saveCases(); toast(...HEARD[why || "ok"]); } });
  if (hearing()) { show(); $("#say").hidden = true; } // the button says it is listening; nothing may cover the words
}
async function runIntake() {
  const c = C(); const text = $("#said")?.value.trim(); c.family.said = text; touch();
  if (!text) return toast("Type what the family said first.", "ಮೊದಲು ಕುಟುಂಬ ಹೇಳಿದ್ದನ್ನು ಬರೆಯಿರಿ.");
  const res = await agent("intake", { transcript: text }, "kivi", ["is writing the list…", "ಪಟ್ಟಿ ಬರೆಯುತ್ತಿದೆ…"]);
  const map = { Wife: "spouse", Husband: "spouse", Son: "son", Daughter: "daughter", Mother: "mother", Father: "father" };
  let added = 0;
  for (const h of res.out.heirs || []) { const rel = map[h.rel]; if (!rel || !h.name) continue;
    if (c.family.members.some((m) => m.name.toLowerCase() === h.name.toLowerCase())) continue;
    c.family.members.push({ id: uid(), rel, name: h.name, alive: true }); added++; }
  c.family.intakeAsk = res.out.ask || [];
  agentSay("kivi", added ? [`added ${added}. Check each name.`, `${added} ಹೆಸರು ಸೇರಿಸಿದೆ. ಪ್ರತಿಯೊಂದನ್ನೂ ನೋಡಿ.`] : ["found no names. Add them by hand.", "ಹೆಸರು ಸಿಗಲಿಲ್ಲ. ಕೈಯಿಂದ ಸೇರಿಸಿ."], { hold: 6000 });
  touch(); render();
}
async function autoPlan(c, v) {
  const sig = v.items.map((x) => x.title).join("|") + v.level;
  if (c.planSig === sig && c.plan) return; c.planSig = sig;
  const colour = { ok: "GREEN", amber: "AMBER", red: "RED", stop: "NO PATH" }[v.level];
  const res = await agent("planner", { colour, findings: v.items.map((x) => ({ title: x.title, next: x.todo })) }, "daari", ["is planning…", "ದಾರಿ ಯೋಜಿಸುತ್ತಿದೆ…"]);
  c.plan = { steps: res.out.steps || [], src: res.component }; touch(true);
  const el = $("#planOut"); if (el && step === "result" && cur === c.id) el.innerHTML = planHtml(c.plan);
}
async function explain() {
  const c = C(); const v = verdict(c);
  const res = await agent("explainer", { flags: v.items.map((x) => ({ title: x.title, fix: x.todo })) }, "sandesha", ["is writing…", "ಬರೆಯುತ್ತಿದೆ…"]);
  c.explain = { ...res.out, src: res.component }; touch(true); render();
}
async function consentMsgs() {
  const c = C(); const heirs = heirsOf(c).filter((m) => m.name).map((m) => ({ name: m.name, rel: REL[m.rel].en.split(" (")[0] }));
  if (!heirs.length) return toast("Give the heirs names first.", "ಮೊದಲು ವಾರಸುದಾರರ ಹೆಸರು ಬರೆಯಿರಿ.");
  const res = await agent("consent", { heirs }, "sandesha", ["is writing to each heir…", "ಪ್ರತಿ ವಾರಸುದಾರರಿಗೆ ಬರೆಯುತ್ತಿದೆ…"]);
  c.msgs = Object.fromEntries((res.out.messages || []).map((m) => [m.name, m])); touch(true); render();
}


// ---------- first run, and "How a case goes" ----------
function langPick() { return `<div class="langs" role="group" aria-label="${S("Language", "ಭಾಷೆ")}"><button type="button" class="${lang === "kn" ? "on" : ""}" data-lang="kn">ಕನ್ನಡ</button><button type="button" class="${lang === "en" ? "on" : ""}" data-lang="en">English</button></div>`; }
function profileModal(first = false) {
  const w = worker || {};
  const f = (k, en, kn, req) => `<label class="f"><span class="fl">${T(en, kn)}</span><input type="text" name="${k}" value="${esc(w[k] || "")}" ${req ? "required" : ""}></label>`;
  if (first) $("#view").innerHTML = "";
  $("#modal").innerHTML = `<div class="modal" ${first ? 'data-first="1"' : ""}><form class="sheet" id="pf" role="dialog" aria-modal="true" aria-labelledby="pfh">
    ${first ? langPick() : ""}<h1 id="pfh">${T(first ? "Set up this desk" : "Your name and area", first ? "ಈ ಮೇಜನ್ನು ಸಿದ್ಧಪಡಿಸಿ" : "ನಿಮ್ಮ ಹೆಸರು, ಪ್ರದೇಶ")}</h1>
    <p class="help">${S("Your name goes on every result you sign. The area fills itself in on each case.", "ನೀವು ಸಹಿ ಮಾಡುವ ಪ್ರತಿ ಫಲಿತಾಂಶದಲ್ಲಿ ನಿಮ್ಮ ಹೆಸರು ಇರುತ್ತದೆ. ಪ್ರದೇಶ ಪ್ರತಿ ಪ್ರಕರಣದಲ್ಲಿ ತಾನಾಗಿ ಬರುತ್ತದೆ.")}</p>
    <div class="row">${f("name", "Your name", "ನಿಮ್ಮ ಹೆಸರು", 1)}${f("cafe", "Café", "ಕೆಫೆ")}</div>
    <div class="row">${f("district", "District", "ಜಿಲ್ಲೆ", 1)}${f("taluk", "Taluk", "ತಾಲ್ಲೂಕು", 1)}</div>
    <div class="row">${f("hobli", "Hobli", "ಹೋಬಳಿ")}${f("village", "Usual village", "ಸಾಮಾನ್ಯ ಊರು")}</div>
    <p class="help">${S("Type place names in English, as Bhoomi spells them.", "ಊರಿನ ಹೆಸರುಗಳನ್ನು ಭೂಮಿಯಲ್ಲಿ ಇರುವಂತೆ ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ಬರೆಯಿರಿ.")}</p>
    <div class="nav">${first ? "<span></span>" : `<button type="button" class="btn" data-act="closeModal">${S("Cancel", "ರದ್ದು")}</button>`}<button class="btn btn--go">${S("Save", "ಉಳಿಸಿ")}</button></div></form></div>`;
  $("#pf").onsubmit = (e) => { e.preventDefault(); const fd = Object.fromEntries(new FormData(e.target)); const old = areaKey(); worker = fd; localStorage.setItem(LS.worker, JSON.stringify(worker));
    if (old && old !== areaKey()) cur = null; $("#modal").innerHTML = ""; render(); };
}
// The whole job on one page: what happens at this desk, and what the offices do after it.
let tourOf = "died";
function tour() {
  const c = { problem: tourOf, answers: {}, papers: {}, track: {} };
  $("#modal").innerHTML = `<div class="modal"><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="th"><h1 id="th">${T("How a case goes", "ಪ್ರಕರಣ ಹೇಗೆ ಸಾಗುತ್ತದೆ")}</h1>
    <h2>${T("At this desk", "ಈ ಮೇಜಿನಲ್ಲಿ")}</h2><ol class="road road--plain">${phasesFor(c).map(([en, kn, ks], i) => `<li class="road__s"><span class="road__m">${i + 1}</span><div>${T(en, kn)}<small>${ks.map((k) => S(STEP[k].en, STEP[k].kn)).join(", ")}</small></div></li>`).join("")}</ol>
    <h2>${T("From today to the new RTC", "ಇಂದಿನಿಂದ ಹೊಸ ಪಹಣಿಯವರೆಗೆ")}</h2>
    <label class="f"><span class="fl">${T("Why they came", "ಯಾಕೆ ಬಂದಿದ್ದಾರೆ")}</span><select id="tourSel">${Object.entries(PROBLEMS).map(([k, p]) => `<option value="${k}" ${k === tourOf ? "selected" : ""}>${S(p.en, p.kn)}</option>`).join("")}</select></label>
    ${road(c, { items: [{ at: "desk" }] })}
    <div class="nav"><span></span><button class="btn btn--go" data-act="closeModal">${S("Close", "ಮುಚ್ಚಿ")}</button></div></div></div>`;
  $("#modal .btn--go").focus({ preventScroll: true });
}

// ---------- events ----------
document.addEventListener("click", (e) => {
  const t = e.target.closest("[data-say],[data-lang],[data-okq],[data-leave],[data-edit],[data-consent],[data-looked],[data-samplepaper],[data-localpaper],[data-big],[data-delpaper],[data-act],[data-go],[data-pick],[data-open],[data-owner],[data-mp],[data-doc],[data-choice],[data-problem],[data-sample]"); if (!t || t === document.documentElement) return;
  const c = C(); const a = t.dataset;
  if (a.say) { if (speaking()) return hush(); t.classList.add("on"); readAloud(a.say, server).then((ok) => { t.classList.remove("on"); if (!ok) toast(...NO_VOICE); }); return; }
  if (a.lang) { lang = a.lang; localStorage.setItem(LS.lang, JSON.stringify(lang)); if ($("#pf")) worker = worker || null; return render(); }
  if (a.go) return go(a.go, a.q || null);
  if (a.edit) { edit = a.edit; delete c.okd?.[`${step}.${a.edit}`]; saveCases(); render(); return focusQ(); }
  if (a.okq) { const x = QS[step](c).find((q) => q.id === a.okq); const id = `${step}.${a.okq}`; if (x.done) (c.okd ??= {})[id] = true; else (c.left ??= {})[id] = true; edit = null; saveCases(); render(); return focusQ(); }
  if (a.leave) { (c.left ??= {})[`${step}.${a.leave}`] = true; edit = null; saveCases(); render(); return focusQ(); }
  if (a.consent) { c.consent = a.consent === "1"; c.refused = a.consent === "0"; return answered(); }
  if (a.localpaper != null) return addLocal(photographed(c).find((x) => x.file === a.localpaper));
  if (a.samplepaper != null) { const [k, f] = SAMPLE_PAPERS[+a.samplepaper]; c.nextKind = wanted(c).includes(k) ? k : "other"; return addPhoto(f, true); }
  if (a.big === "") { $("#modal").innerHTML = ""; return; }
  if (a.big != null) { const p = c.photos[+a.big], x = photographed(c).find((y) => y.file === p.file); $("#modal").innerHTML = `<button type="button" class="big" data-big="" aria-label="${S("Close", "ಮುಚ್ಚಿ")}"><img src="${x?.src || p.thumb}" alt=""></button>`; $(".big").focus(); return; }
  if (a.delpaper != null) { c.photos.splice(+a.delpaper, 1); touch(); return render(); }
  if (a.looked != null) { c.photos[+a.looked].looked = worker.name; logAct("skeptic", "Cleared a name that differs only in spelling", "by a person", worker.name); touch(); return render(); }
  if (a.open) { cur = a.open; const oc = C(); const S1 = stepsFor(oc); const n = nextAction(oc); const k = oc.signoff || oc.seen?.result ? "result" : S1.filter((x) => oc.seen?.[x]).at(-1) || n.go || "start"; return go(k); }
  if (a.sample) { cur = SAMPLES[a.sample].make().id; for (const k of stepsFor(C())) { enter(k); (C().seen ??= {})[k] = true; } return go("result"); }
  if (a.problem) { if (!c) { cur = newCase({ problem: a.problem }).id; return go("start"); } if (c.problem && c.problem !== a.problem) { c.answers = {}; c.applicant.relation = null; } c.problem = a.problem; return answered(); }
  if (a.pick) { let v = a.v; setPath(c, a.pick, v);
    if (a.pick === "deceased.religion") c.deceased.law = ["Hindu", "Jain", "Sikh", "Buddhist"].includes(v) ? "hindu" : "other";
    if (a.pick === "land.ownerMatch") c.land.ownerIndex = null;
    return answered(); }
  if (a.owner != null) { c.land.ownerIndex = +a.owner; c.land.ownerMatch = "yes"; if (c.problem === "died" && !c.deceased.name) c.deceased.name = c.land.owners[+a.owner].name; return answered(); }
  if (a.mp) { const m = c.family.members.find((x) => x.id === a.mp); m[a.k] = a.v; touch(); return render(); }
  if (a.doc) return printDoc(a.doc);
  if (a.choice) { const L = c.land; const reason = L.fetchMsg?.reason || "";
    const k = ["district", "taluk", "hobli", "village"].find((x) => reason.toLowerCase().includes(`${x}:`)) || "village"; L[k] = a.choice; L.choices = null; L.fetchMsg = null; touch(); render(); return fetchRtc(); }
  if (t.tagName !== "A") e.preventDefault();
  switch (a.act) {
    case "home": e.preventDefault(); cur = null; render(); return scrollTo({ top: 0 });
    case "profile": return profileModal();
    case "lang": lang = lang === "kn" ? "en" : "kn"; localStorage.setItem(LS.lang, JSON.stringify(lang)); if ($("#modal").innerHTML && worker) $("#modal").innerHTML = ""; return render();
    case "demoFill": return demoFill(false);
    case "demoAll": return demoFill(true);
    case "tour": return worker && tour();
    case "closeModal": $("#modal").innerHTML = ""; return;
    case "new": cur = newCase().id; return go("start");
    case "toDied": c.problem = "died"; c.applicant.relation = null; if (c.land.ownerIndex != null) { c.land.ownerMatch = "yes"; if (!c.deceased.name) c.deceased.name = c.land.owners?.[c.land.ownerIndex]?.name || ""; } touch(); return go(c.land.ownerIndex != null ? "death" : "land");
    case "sign": { const v = verdict(c); const sec = $("#second")?.value.trim();
      if ((v.level === "red" || v.level === "stop") && (!sec || sec.toLowerCase() === worker.name.toLowerCase())) { toast("A red result needs a second person, not you again.", "ಕೆಂಪು ಫಲಿತಾಂಶಕ್ಕೆ ನಿಮ್ಮನ್ನು ಬಿಟ್ಟು ಇನ್ನೊಬ್ಬರು ಬೇಕು."); $("#second")?.focus(); return; }
      c.signoff = { by: worker.name, second: sec || null, at: Date.now(), expires: Date.now() + 72 * 3600e3, level: v.level }; touch(true); stamped = c.id; setTimeout(() => { stamped = null; }, 900); toast("Signed. Good for 72 hours.", "ಸಹಿ ಆಯಿತು. 72 ಗಂಟೆ ಮಾನ್ಯ."); return render(); }
    case "erase": if (!confirm(S("Delete this case and its photos from this desk? This cannot be undone.", "ಈ ಪ್ರಕರಣ ಮತ್ತು ಅದರ ಫೋಟೋಗಳನ್ನು ಇಲ್ಲಿಂದ ಅಳಿಸಬೇಕೇ? ಮತ್ತೆ ಪಡೆಯಲು ಆಗದು."))) return; cases = cases.filter((x) => x.id !== cur); cur = null; saveCases(); render(); return toast("Deleted from this desk.", "ಇಲ್ಲಿಂದ ಅಳಿಸಲಾಗಿದೆ.");
    case "unsign": c.signoff = null; touch(); return render();
    case "fetchRtc": return fetchRtc();
    case "testRtc": Object.assign(c.land, { owners: TEST_OWNERS, ownerAlive: null, source: "test", flags: {}, fetchedAt: new Date().toISOString(), ownerMatch: null, ownerIndex: null, fetchMsg: null }); edit = null; return answered();
    case "typeOwner": { const n = prompt(S("Owner's name exactly as on the family's RTC copy:", "ಕುಟುಂಬದ ಪಹಣಿಯಲ್ಲಿ ಇರುವಂತೆಯೇ ಮಾಲೀಕರ ಹೆಸರು:")); if (!n?.trim()) return; Object.assign(c.land, { owners: [{ name: n.trim() }], source: "typed", flags: {}, ownerMatch: null, ownerIndex: null, fetchMsg: null }); edit = null; return answered(); }
    case "addM": c.family.members.push({ id: uid(), rel: a.rel, name: "", alive: true }); touch(); render(); setTimeout(() => { const ins = document.querySelectorAll(".person input[data-k=name]"); [...ins].find((x) => !x.value)?.focus(); }); return;
    case "delM": c.family.members = c.family.members.filter((m) => m.id !== a.id && m.parentId !== a.id); touch(); return render();
    case "addWb": (c.will.beneficiaries ??= []).push({ name: "", gets: "" }); touch(); return render();
    case "delWb": c.will.beneficiaries.splice(+a.n, 1); touch(); return render();
    case "intake": stopHearing(); return runIntake();
    case "mic": return listenToFamily();
    case "explain": return explain();
    case "consentMsgs": return consentMsgs();
    case "objection": c.track.objection = !c.track.objection; touch(); return render();
  }
});
document.addEventListener("input", (e) => {
  const t = e.target, c = C(); if (!c) return;
  if (t.dataset.f) { setPath(c, t.dataset.f, t.value); touch(t.dataset.f.startsWith("track.")); syncSheet(); }
  // Typing never redraws the page (a redraw would swallow the next tap); only the tree below follows along.
  if (t.dataset.m && t.tagName === "INPUT") { const m = c.family.members.find((x) => x.id === t.dataset.m); if (m) { m[t.dataset.k] = t.value; touch(); const o = $("#treeOut"); if (o) o.innerHTML = treeAndPlot(c); syncSheet(); } }
  if (t.dataset.wb != null) { c.will.beneficiaries[+t.dataset.wb][t.dataset.k] = t.value; touch(); }
  if (t.id === "said") { c.family.said = t.value; touch(); }
});
document.addEventListener("change", (e) => {
  const t = e.target;
  if (t.id === "tourSel") { tourOf = t.value; return tour(); }
  if (t.id === "demoOn") { demo = t.checked; localStorage.setItem(LS.demo, demo ? "1" : ""); return; }
  const c = C(); if (!c) return;
  if (t.classList.contains("shot") && t.files?.[0]) { c.nextKind = t.dataset.kind; const fr = new FileReader(); fr.onload = () => addPhoto(fr.result); fr.readAsDataURL(t.files[0]); return; }
  if (t.dataset.check) { const tr = t.dataset.check.startsWith("track."); setPath(c, t.dataset.check, t.checked); touch(tr); return tr ? render() : answered(); }
  if (t.dataset.mc) { const m = c.family.members.find((x) => x.id === t.dataset.mc); m[t.dataset.k] = t.checked; touch(); return render(); }
  if (t.dataset.m && t.tagName === "SELECT") { const m = c.family.members.find((x) => x.id === t.dataset.m); if (!m) return; m[t.dataset.k] = t.dataset.k === "alive" ? t.value === "1" : t.value; touch(); return render(); }
});
addEventListener("keydown", (e) => { if (e.key === "Escape" && worker && $("#modal").innerHTML) { $("#modal").innerHTML = ""; $("#tourBtn").focus(); } });

// ---------- boot ----------
render(); globalThis.speechSynthesis?.getVoices(); // asks the browser to load its list of voices before the first tap
health().then(() => chrome());
