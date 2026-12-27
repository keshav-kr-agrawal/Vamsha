// The Vamsha Box, as seen from a phone (enter your code, read the case, lock) and from the big screen (?screen=1: shut or
// open, whose code is in, and the scrambled text on the card; never a name or a code). Everything secret stays on the
// box (core/box.mjs); this page asks for the state about twice a second and forgets the case the moment the box shuts.
import { verdict, nextAction, REL } from "../core/wizard.mjs";
import { knNames } from "./shared.js";
const $ = (s) => document.querySelector(s), S = (en, kn) => (vamshaLang.get() === "kn" ? kn : en);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const screen = new URLSearchParams(location.search).get("screen") === "1"; document.body.classList.toggle("screen", screen);
const PEOPLE = [["Meena", "ಮೀನಾ", "café worker", "ಕೆಫೆ ಕೆಲಸಗಾರ್ತಿ"], ["Ravi", "ರವಿ", "second person", "ಎರಡನೇ ವ್ಯಕ್ತಿ"]], name = (i) => S(PEOPLE[i][0], PEOPLE[i][1]);
let me = (() => { const v = localStorage.getItem("vamsha.box.me"); return v === "0" || v === "1" ? +v : null; })();
let st = null, code = "", first = "", msg = null, cases = null, pick = 0, sending = false, miss = 0, drawn = "", wasIn = false;

const post = async (what, b = {}) => { const r = await fetch(`api/box/${what}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(b) }); return r.json(); };
const lockSvg = (x, on) => `<g class="lock ${on ? "in" : ""}"><path class="shackle" d="M${x - 13} 128v-13a13 13 0 0 1 26 0v13"/><rect class="lk" x="${x - 23}" y="125" width="46" height="38" rx="6"/><circle class="kh" cx="${x}" cy="142" r="5"/><path class="kh" d="M${x - 2.5} 143h5l1.5 11h-8z"/></g>`;
const trunk = (open, keys) => `<svg class="trunk ${open ? "open" : ""}" viewBox="0 0 320 220" aria-hidden="true"><rect class="in" x="26" y="92" width="268" height="40" rx="3"/>
  <g class="papers"><rect class="sheet" x="76" y="50" width="78" height="90" rx="3" transform="rotate(-5 115 95)"/><rect class="sheet" x="158" y="44" width="84" height="96" rx="3" transform="rotate(4 200 92)"/><path class="ln" d="M174 64l48 3M173 78l50 3M172 92l34 2"/></g>
  <path class="body" d="M20 108h280v92a8 8 0 0 1-8 8H28a8 8 0 0 1-8-8z"/><path class="rib" d="M52 110v96M160 172v34M268 110v96"/><path class="edge" d="M20 180h14v28h-6a8 8 0 0 1-8-8zM300 180h-14v28h6a8 8 0 0 0 8-8z"/>
  <g class="lidg"><path class="lid" d="M14 112V84a22 22 0 0 1 22-22h248a22 22 0 0 1 22 22v28z"/><path class="rib" d="M52 64v46M268 64v46"/><path class="edge" d="M14 102h292v12H14z"/><path d="M136 62c0-16 48-16 48 0" fill="none" stroke="var(--ink)" stroke-width="7"/></g>${lockSvg(108, keys[0] || open)}${lockSvg(212, keys[1] || open)}</svg>`;

const WHY = {
  wrong: ["Those two codes did not open it. Both try again.", "ಈ ಎರಡು ಸಂಖ್ಯೆಗಳಿಂದ ತೆರೆಯಲಿಲ್ಲ. ಇಬ್ಬರೂ ಮತ್ತೆ ಹಾಕಿ."], format: ["A code is 6 to 12 digits.", "ಗುಪ್ತ ಸಂಖ್ಯೆಯಲ್ಲಿ 6 ರಿಂದ 12 ಅಂಕೆ ಇರಬೇಕು."], weak: ["Too easy to guess. Choose another.", "ಸುಲಭವಾಗಿ ಊಹಿಸಬಹುದು. ಬೇರೆ ಆರಿಸಿ."],
  same: ["Choose a code of your own, not the other person's.", "ಇನ್ನೊಬ್ಬರ ಸಂಖ್ಯೆ ಬೇಡ, ನಿಮ್ಮದೇ ಆರಿಸಿ."], twice: ["The two did not match. Start again.", "ಎರಡೂ ಒಂದೇ ಇಲ್ಲ. ಮತ್ತೆ ಹಾಕಿ."], busy: ["One moment, then try again.", "ಸ್ವಲ್ಪ ತಡೆದು ಮತ್ತೆ ಹಾಕಿ."], net: ["That did not reach the box. Try again.", "ಪೆಟ್ಟಿಗೆಗೆ ತಲುಪಲಿಲ್ಲ. ಮತ್ತೆ ಹಾಕಿ."], full: ["This case could not be put in the box.", "ಈ ಪ್ರಕರಣ ಪೆಟ್ಟಿಗೆಗೆ ಸೇರಲಿಲ್ಲ."] };

const wait = (h, p, open = false, keys = st.keys) => `<div class="wait"><div class="stage">${trunk(open, keys)}</div><h1>${h}</h1>${p ? `<p>${p}</p>` : ""}</div>`;
const lockbar = () => `<div class="lockbar"><button type="button" data-do="lock">${S("Lock the box", "ಪೆಟ್ಟಿಗೆ ಮುಚ್ಚಿ")}</button></div>`;

function big() {
  const n = st.keys.filter(Boolean).length, open = st.box === "open";
  const [h, p] = st.box === "new" ? [S("A new box", "ಹೊಸ ಪೆಟ್ಟಿಗೆ"), n ? S("One code is set. The second person sets theirs.", "ಒಂದು ಸಂಖ್ಯೆ ಆಯಿತು. ಎರಡನೆಯವರು ತಮ್ಮದನ್ನು ಹಾಕಲಿ.") : S("Two people each choose a code.", "ಇಬ್ಬರು ತಲಾ ಒಂದು ಗುಪ್ತ ಸಂಖ್ಯೆ ಆರಿಸಬೇಕು.")]
    : open ? [S("Open, for two people", "ಇಬ್ಬರಿಗೆ ಮಾತ್ರ ತೆರೆದಿದೆ"), S("The family's case is on their two phones only.", "ಕುಟುಂಬದ ಪ್ರಕರಣ ಅವರಿಬ್ಬರ ಫೋನಿನಲ್ಲಿ ಮಾತ್ರ ಇದೆ.")]
    : st.busy ? [S("2 of 2. Checking.", "2 ರಲ್ಲಿ 2. ಪರಿಶೀಲಿಸುತ್ತಿದೆ."), S("The box is working out the key from both codes.", "ಎರಡೂ ಸಂಖ್ಯೆಗಳಿಂದ ಕೀಲಿ ತಯಾರಾಗುತ್ತಿದೆ.")]
    : n ? [S("1 of 2. Still locked.", "2 ರಲ್ಲಿ 1. ಇನ್ನೂ ಮುಚ್ಚಿದೆ."), S("One person alone cannot open it.", "ಒಬ್ಬರೇ ತೆರೆಯಲು ಆಗುವುದಿಲ್ಲ.")]
    : [S("Locked", "ಮುಚ್ಚಿದೆ"), st.last === "wrong" ? S("Those two codes did not open it.", "ಆ ಎರಡು ಸಂಖ್ಯೆಗಳಿಂದ ತೆರೆಯಲಿಲ್ಲ.") : S("It opens only with two people's codes.", "ಇಬ್ಬರ ಗುಪ್ತ ಸಂಖ್ಯೆ ಸೇರಿದರೆ ಮಾತ್ರ ತೆರೆಯುತ್ತದೆ.")];
  const keys = st.busy ? [true, true] : st.keys;
  return `<section class="now" aria-live="polite"><h1>${h}</h1><p>${p}</p>${trunk(open, keys)}<div class="names">${[0, 1].map((i) => `<span class="${open || keys[i] ? "in" : ""}">${name(i)}<small>${open || keys[i] ? S("code is in", "ಸಂಖ್ಯೆ ಹಾಕಿದ್ದಾರೆ") : S("no code yet", "ಇನ್ನೂ ಹಾಕಿಲ್ಲ")}</small></span>`).join("")}</div></section>
  <section class="card"><h2>${st.sealed ? (open ? S("Even now, the card holds only this", "ಈಗಲೂ ಮೆಮೊರಿ ಕಾರ್ಡ್‌ನಲ್ಲಿ ಇರುವುದು ಇಷ್ಟೇ") : S("What a thief would find on the card", "ಕಳ್ಳನಿಗೆ ಕಾರ್ಡ್‌ನಲ್ಲಿ ಸಿಗುವುದು ಇಷ್ಟೇ")) : S("Nothing on the card yet", "ಕಾರ್ಡ್‌ನಲ್ಲಿ ಇನ್ನೂ ಏನೂ ಇಲ್ಲ")}</h2><pre>${esc(st.sealed)}</pre></section>`;
}

function keypad() {
  const fresh = st.box === "new", other = name(1 - me), len = Math.max(6, code.length);
  const h = fresh ? (first ? S("Type it once more", "ಅದನ್ನೇ ಮತ್ತೊಮ್ಮೆ ಹಾಕಿ") : S(`${name(me)}, choose your code`, `${name(me)}, ನಿಮ್ಮ ಗುಪ್ತ ಸಂಖ್ಯೆ ಆರಿಸಿ`)) : S(`${name(me)}, your code`, `${name(me)}, ನಿಮ್ಮ ಗುಪ್ತ ಸಂಖ್ಯೆ`);
  const p = fresh ? S("6 digits or more. If it is forgotten, this box cannot be opened.", "6 ಅಥವಾ ಹೆಚ್ಚು ಅಂಕೆ. ಮರೆತರೆ ಈ ಪೆಟ್ಟಿಗೆ ತೆರೆಯಲು ಆಗದು.") : st.keys[1 - me] ? S(`${other}'s code is in. Yours opens the box.`, `${other} ಹಾಕಿದ್ದಾರೆ. ನೀವು ಹಾಕಿದರೆ ತೆರೆಯುತ್ತದೆ.`) : S("Locked. It needs two people.", "ಮುಚ್ಚಿದೆ. ಇಬ್ಬರು ಬೇಕು.");
  const m = st.waitS ? S(`Too many wrong tries. Wait ${st.waitS} s.`, `ಹಲವು ಬಾರಿ ತಪ್ಪಾಗಿದೆ. ${st.waitS} ಸೆಕೆಂಡು ತಡೆಯಿರಿ.`) : msg ? S(...WHY[msg]) : st.last === "wrong" && !code ? S(...WHY.wrong) : st.last === "made" ? S("The box is ready and locked. Try both codes once.", "ಪೆಟ್ಟಿಗೆ ಸಿದ್ಧ, ಮುಚ್ಚಿದೆ. ಎರಡೂ ಸಂಖ್ಯೆ ಒಮ್ಮೆ ಹಾಕಿ ನೋಡಿ.") : "";
  return `<div class="head"><div class="stage">${trunk(false, st.keys)}</div><h1>${h}</h1><p>${p}</p></div>
  <div class="dots ${msg ? "bad" : ""}" role="img" aria-label="${S(`${code.length} digits typed`, `${code.length} ಅಂಕೆ ಹಾಕಲಾಗಿದೆ`)}">${Array.from({ length: len }, (_, i) => `<i class="${i < code.length ? "on" : ""}"></i>`).join("")}</div><p class="msg ${!msg && st.last === "made" && !st.waitS ? "ok" : ""}" role="status">${m}</p>
  <div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => `<button type="button" data-d="${d}">${d}</button>`).join("")}<button type="button" class="del" data-do="del">${S("Delete", "ಅಳಿಸಿ")}</button><button type="button" data-d="0">0</button><button type="button" class="go" data-do="enter" ${code.length < 6 || sending || st.waitS ? "disabled" : ""}>${S("Enter", "ಹಾಕಿ")}</button></div>`;
}

const local = () => { try { return JSON.parse(localStorage.getItem("vamsha.cases")) || []; } catch { return []; } };
const title = (c) => c.applicant?.name || c.deceased?.name || c.id;
function caseView() {
  const row = cases[Math.min(pick, cases.length - 1)], c = row?.case; let body = "";
  if (!row) body = `<div class="rec"><h1>${S("The box is empty", "ಪೆಟ್ಟಿಗೆ ಖಾಲಿ ಇದೆ")}</h1></div>`;
  else if (!c) body = `<div class="rec"><h1>${S("This case was changed on the card", "ಕಾರ್ಡ್‌ನಲ್ಲಿ ಈ ಪ್ರಕರಣ ಬದಲಾಗಿದೆ")}</h1><p>${S("It does not match its seal, so it is not shown.", "ಮುದ್ರೆಗೆ ಹೊಂದುತ್ತಿಲ್ಲ, ಆದ್ದರಿಂದ ತೋರಿಸುವುದಿಲ್ಲ.")}</p></div>`;
  else {
    const L = c.land || {}, o = L.owners?.[L.ownerIndex ?? 0], ms = c.family?.members || [], v = verdict(c), n = nextAction(c, v);
    const rel = (m) => m.rel === "spouse" ? (c.deceased?.sex === "female" ? S("Husband", "ಗಂಡ") : S("Wife", "ಹೆಂಡತಿ")) : S(REL[m.rel]?.en.split(" (")[0] || "", REL[m.rel]?.kn || "");
    const li = (m, kid) => `<li class="${kid ? "kid " : ""}${m.alive === false ? "dead" : ""}"><b>${esc(m.name || rel(m))}</b><span>${esc(rel(m))}${m.alive === false ? S(", has died", ", ತೀರಿಕೊಂಡಿದ್ದಾರೆ") : m.age ? `, ${esc(m.age)}` : ""}</span></li>`;
    body = `<article class="rec"><p class="tag">${S("Owner on the land record", "ಪಹಣಿಯಲ್ಲಿರುವ ಮಾಲೀಕರು")}</p><h1 tabindex="-1">${esc(o?.name || c.deceased?.name || title(c))}</h1><p class="place">${esc([L.village, L.taluk].filter(Boolean).join(", "))}${L.survey ? ` · ${S("Survey", "ಸರ್ವೆ")} ${esc(L.survey)}` : ""}</p>${c.sample ? `<p class="tag">${S("Made-up family, for practice", "ಅಭ್ಯಾಸಕ್ಕಾಗಿ ಕಾಲ್ಪನಿಕ ಕುಟುಂಬ")}</p>` : ""}
      ${ms.length ? `<ul class="fam">${ms.filter((m) => !m.parentId).map((m) => li(m) + ms.filter((k) => k.parentId === m.id).map((k) => li(k, true)).join("")).join("")}</ul>` : ""}
      <div class="next"><small>${S("Next thing to do", "ಮುಂದೆ ಮಾಡಬೇಕಾದದ್ದು")}</small><b>${esc(S(n.en, n.kn))}</b>${n.todo ? `<p>${esc(S(n.todo, n.todoKn))}</p>` : ""}</div></article>`;
  }
  const more = cases.length > 1 ? `<div class="many"><p>${S(`${cases.length} cases in the box`, `ಪೆಟ್ಟಿಗೆಯಲ್ಲಿ ${cases.length} ಪ್ರಕರಣ`)}</p>${cases.map((r, i) => i === pick ? "" : `<button type="button" data-case="${i}">${esc(r.case ? title(r.case) : r.id)}</button>`).join("")}</div>` : "";
  const mine = local().filter((l) => !cases.some((r) => r.id === l.id));
  const add = mine.length ? `<div class="many"><p>${S("On this phone's café desk", "ಈ ಫೋನಿನ ಕೆಫೆ ಮೇಜಿನಲ್ಲಿ")}</p>${mine.map((l) => `<button type="button" data-put="${esc(l.id)}">${S("Put in the box", "ಪೆಟ್ಟಿಗೆಗೆ ಹಾಕಿ")}: ${esc(title(l))}</button>`).join("")}</div>` : "";
  return `${body}${more}${add}${msg ? `<p class="msg" role="status">${S(...WHY[msg])}</p>` : ""}${lockbar()}`;
}

function phone() {
  if (st.box === "open") return st.mine ? (cases ? caseView() : wait(S("Opening", "ತೆರೆಯುತ್ತಿದೆ"), "", true)) : wait(S("Open on two other phones", "ಬೇರೆ ಎರಡು ಫೋನಿನಲ್ಲಿ ತೆರೆದಿದೆ"), S("This phone gave no code, so it sees nothing.", "ಈ ಫೋನಿನಿಂದ ಸಂಖ್ಯೆ ಹಾಕಿಲ್ಲ, ಆದ್ದರಿಂದ ಏನೂ ಕಾಣುವುದಿಲ್ಲ."), true) + lockbar();
  if (me == null) return `<div class="head"><div class="stage">${trunk(false, st.keys)}</div><h1 tabindex="-1">${S("Who are you?", "ನೀವು ಯಾರು?")}</h1><p>${S("The box needs both people, each on their own phone.", "ಪೆಟ್ಟಿಗೆಗೆ ಇಬ್ಬರೂ ಬೇಕು, ತಮ್ಮ ತಮ್ಮ ಫೋನಿನಲ್ಲಿ.")}</p></div><div class="pickwho">${PEOPLE.map((p, i) => `<button type="button" data-me="${i}">${name(i)}<small>${S(p[2], p[3])}</small></button>`).join("")}</div>`;
  if (st.busy) return wait(st.box === "new" ? S("Making the box", "ಪೆಟ್ಟಿಗೆ ತಯಾರಾಗುತ್ತಿದೆ") : S("Both codes are in", "ಎರಡೂ ಸಂಖ್ಯೆ ಬಂದಿವೆ"), S("One moment.", "ಒಂದು ಕ್ಷಣ."), false, [true, true]);
  if (st.keys[me]) return wait(S("1 of 2. Still locked.", "2 ರಲ್ಲಿ 1. ಇನ್ನೂ ಮುಚ್ಚಿದೆ."), S(`Your code is in. Now ${name(1 - me)}.`, `ನಿಮ್ಮದು ಆಯಿತು. ಈಗ ${name(1 - me)}.`));
  return keypad();
}

function draw() {
  if (!st) return; const w = $("#who"); w.hidden = screen || me == null || st.box === "open"; w.textContent = me == null ? "" : name(me);
  const html = screen ? big() : phone(); if (html === drawn) return;
  const v = $("#view"), focus = document.activeElement?.dataset, sel = focus?.d != null ? `[data-d="${focus.d}"]` : focus?.do ? `[data-do="${focus.do}"]` : "";
  // The trunk moves only if its drawing stays in place: keep it, and change its classes, when the page keeps its shape.
  const old = v.querySelector(".trunk"), t = document.createElement("div"); t.innerHTML = html; const nw = t.querySelector(".trunk");
  if (old && nw) { const cls = nw.getAttribute("class"), lk = [...nw.querySelectorAll(".lock")].map((l) => l.getAttribute("class")); nw.replaceWith(old); v.replaceChildren(...t.childNodes); void old.getBoundingClientRect(); old.setAttribute("class", cls); old.querySelectorAll(".lock").forEach((l, i) => l.setAttribute("class", lk[i])); }
  else v.replaceChildren(...t.childNodes);
  drawn = html; if (sel) $(sel)?.focus({ preventScroll: true });
  if (vamshaLang.get() === "kn" && cases) knNames(v, cases.some((r) => r.case?.sample));
}

async function poll() {
  try {
    const r = await fetch("api/box/state", { cache: "no-store" }); if (r.status === 404) { st = null; $("#view").innerHTML = `<div class="wait"><h1>${S("This page works on the Vamsha Box", "ಈ ಪುಟ ವಂಶ ಪೆಟ್ಟಿಗೆಯಲ್ಲಿ ಕೆಲಸ ಮಾಡುತ್ತದೆ")}</h1><p>${S("Open it from a box on the same Wi-Fi.", "ಅದೇ ವೈ-ಫೈನಲ್ಲಿರುವ ಪೆಟ್ಟಿಗೆಯಿಂದ ತೆರೆಯಿರಿ.")}</p></div>`; return setTimeout(poll, 5000); }
    if (!r.ok) throw 0; const next = await r.json(); miss = 0;
    if (next.box !== st?.box) { code = ""; first = ""; msg = null; }
    if (wasIn && next.box !== "open" && !next.keys[me] && !next.busy) { code = ""; first = ""; } if (me != null) wasIn = next.keys[me];
    st = next; if (!(st.box === "open" && st.mine)) { cases = null; pick = 0; } // shut: the case leaves the phone too
    else if (!cases && !screen) { const c = await fetch("api/box/cases", { cache: "no-store" }); if (c.ok) { cases = (await c.json()).cases; pick = Math.max(0, cases.length - 1); } }
  } catch { miss++; if (miss > 8) { cases = null; } }
  // Out of reach for a few seconds: say so, and don't leave a family's case on the glass.
  $("#lost").hidden = miss < 3; if (st) draw(); setTimeout(poll, 500);
}

async function enter() {
  if (sending || code.length < 6) return;
  if (st.box === "new" && !first) { first = code; code = ""; msg = null; return draw(); }
  if (st.box === "new" && first !== code) { first = code = ""; msg = "twice"; return draw(); }
  sending = true; draw(); const c = code; code = ""; first = "";
  if (st.keys[1 - me]) { st = { ...st, busy: true }; } draw();
  try { const r = await post("enter", { who: me, code: c }); msg = r.ok || !WHY[r.reason] ? null : r.reason; if (r.waiting) st = { ...st, keys: st.keys.map((k, i) => k || i === me) }; } catch { msg = "net"; }
  sending = false; draw();
}
const type = (d) => { if (code.length < 12 && !sending) { code += d; msg = null; if (st.last) st = { ...st, last: null }; draw(); } }, del = () => { code = code.slice(0, -1); msg = null; draw(); };
const lock = async () => { try { await post("lock"); cases = null; st = { ...st, box: "locked", keys: [false, false], mine: false, last: null }; draw(); } catch { $("#lost").hidden = false; } };

document.addEventListener("click", async (e) => {
  keepAwake(); const b = e.target.closest("button"); if (!b || !st) return; const d = b.dataset;
  if (d.d != null) return type(d.d); if (d.do === "del") return del(); if (d.do === "enter") return enter(); if (d.do === "lock") return lock();
  if (d.me != null) { me = +d.me; localStorage.setItem("vamsha.box.me", me); return draw(); }
  if (b.id === "who") { me = null; code = first = ""; msg = null; localStorage.removeItem("vamsha.box.me"); return draw(); }
  if (d.case != null) { pick = +d.case; draw(); return scrollTo({ top: 0 }); }
  if (d.put) { const c = local().find((x) => x.id === d.put); msg = null; try { const r = await post("put", { case: c }); if (!r.ok) throw 0; cases = null; } catch { msg = "full"; draw(); } }
});
addEventListener("keydown", (e) => { if (screen || me == null || !st || st.box === "open" || st.busy || st.keys[me] || e.ctrlKey || e.metaKey || e.altKey) return; if (/^\d$/.test(e.key)) type(e.key); else if (e.key === "Backspace") del(); else if (e.key === "Enter" && !e.target.closest?.("button")) enter(); });
addEventListener("vamsha:lang", () => { drawn = ""; draw(); });
// Keep the phone from going dark on stage, where the browser allows it.
let awake = null; async function keepAwake() { try { if (!awake || awake.released) awake = await navigator.wakeLock.request("screen"); } catch {} }
document.addEventListener("visibilitychange", () => { if (!document.hidden) keepAwake(); }); keepAwake();
poll();
