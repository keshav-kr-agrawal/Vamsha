// The live app. Same stage code as the server and the CLI (via runtime.js); this file only shows it.
import * as rt from "./runtime.js";
import { rtcCard, treeSvg, plotSvg } from "./art.js";

const $ = (s, r = document) => r.querySelector(s); const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const lakh = (n) => `Rs ${(n / 1e5).toFixed(1)} lakh`;
const DOCS = [["rtc", "RTC (Pahani)"], ["mutation", "Mutation extract"], ["deathCert", "Death certificate"], ["genealogy", "Family tree certificate"]];
let kase, key, turn = 0, t0 = 0, tick = null, consent = {}, lastResult = null, docTab = "rtc";

$("#runtime").textContent = `Running ${await rt.runtimeLabel()}.`;
const all = await rt.cases();
$("#casePick").innerHTML = all.map((c) => `<option value="${c.key}">${esc(c.label)}</option>`).join("");
const params = new URLSearchParams(location.search);
await openCase(params.get("case") || "clean");
$("#casePick").addEventListener("change", (e) => { history.replaceState(null, "", `?case=${e.target.value}`); openCase(e.target.value); });
if (location.hash === "#jury") toggleJury(true);

// ---------- the clock: real elapsed time of this sitting, stopped when the lender file exists ----------
function startClock() { t0 = performance.now(); clearInterval(tick); $(".bar__clock").classList.remove("is-done"); $("#machine").textContent = "";
  tick = setInterval(() => { $("#clock").textContent = fmt(performance.now() - t0); }, 100); }
const fmt = (ms) => { const s = ms / 1000; return `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, "0")}`; };

async function openCase(k) {
  key = k; kase = await rt.getCase(k); turn = 0; consent = { ...kase.consent }; lastResult = null; docTab = "rtc";
  $("#casePick").value = k; $("#transcript").innerHTML = ""; $("#checkBtn").disabled = true; $("#q").classList.remove("is-done");
  $("#out").innerHTML = `<p class="empty">Answer the questions, then press “Check the case”. Nothing is decided until the code has checked every document.</p>`;
  renderTabs(); renderDoc(); renderQ(); startClock();
}

function renderTabs() {
  $("#docTabs").innerHTML = DOCS.map(([k, l]) => `<button class="tab${kase.docs[k] ? "" : " is-missing"}" role="tab" aria-selected="${k === docTab}" data-doc="${k}">${l}${kase.docs[k] ? "" : " · missing"}</button>`).join("");
  $$("#docTabs .tab").forEach((b) => b.addEventListener("click", () => { docTab = b.dataset.doc; renderTabs(); renderDoc(); }));
}
function renderDoc(cites = []) {
  const lines = kase.docs[docTab];
  if (!lines) { $("#docView").innerHTML = `<div class="missing">This document was not brought. The verifier will refuse the case until it is.</div>`; return; }
  $("#docView").innerHTML = rtcCard(lines, docTab === "rtc" ? 9 : 0);
  for (const c of cites) { const [d, n] = c.split(":"); if (d === docTab) $(`#docView [data-line="${n}"]`)?.classList.add(lastResult?.outcome === "refused" ? "is-blocked" : "is-cited"); }
}

// ---------- the interview ----------
function renderQ() {
  const t = kase.interview[turn];
  if (!t) { $("#q").classList.add("is-done"); $("#qStep").textContent = "All answers in"; $("#qKn").textContent = "ಧನ್ಯವಾದಗಳು. ಈಗ ದಾಖಲೆಗಳನ್ನು ಪರಿಶೀಲಿಸುತ್ತೇನೆ."; $("#qEn").textContent = "Thank you. Now I will check the documents."; $("#checkBtn").disabled = false; $("#heard").textContent = ""; return; }
  $("#qStep").textContent = `Question ${turn + 1} of ${kase.interview.length}`; $("#qKn").textContent = t.q_kn; $("#qEn").textContent = t.q_en; $("#heard").textContent = "";
}
function answer(heard) {
  const t = kase.interview[turn]; if (!t) return;
  const li = document.createElement("li");
  li.innerHTML = `<span class="t__q">${esc(t.q_kn)}</span><span class="t__a" lang="kn">${esc(t.a_kn)}</span><span class="t__en">${esc(t.a_en.replace(/\b(\d{4})\s(\d{4})\s(\d{4})\b/, "XXXX XXXX $3"))}${heard ? ` · heard: “${esc(heard)}”` : ""}</span>`;
  $("#transcript").append(li); turn++; renderQ();
}
$("#useBtn").addEventListener("click", () => answer());
$("#hearBtn").addEventListener("click", () => speak($("#qKn").textContent, "kn-IN", $("#qEn").textContent));
function speak(kn, lang, en) {
  if (!("speechSynthesis" in window)) { $("#heard").textContent = "This browser has no speech output."; return; }
  speechSynthesis.cancel(); const voices = speechSynthesis.getVoices(); const v = voices.find((x) => x.lang?.startsWith("kn")) || null;
  const u = new SpeechSynthesisUtterance(v ? kn : en); u.lang = v ? "kn-IN" : "en-IN"; if (v) u.voice = v; u.rate = .95; speechSynthesis.speak(u);
  if (!v) $("#heard").textContent = "No Kannada voice on this device, so the English line is read. Lyzr Voice Agents speak Kannada on the phone channel.";
}
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
$("#speakBtn").addEventListener("click", () => {
  if (!SR) { $("#heard").textContent = "Speech input needs Chrome or Edge. Use the family’s answer instead."; return; }
  const r = new SR(); r.lang = "kn-IN"; r.interimResults = false; const b = $("#speakBtn"); b.classList.add("is-live"); $("span", b).textContent = "Listening";
  r.onresult = (e) => { const said = e.results[0][0].transcript; $("#heard").textContent = `Heard: “${said}”. Turning speech into the family structure is the Lyzr interviewer’s job; offline, the family’s recorded answer is used.`; setTimeout(() => answer(said), 900); };
  r.onerror = (e) => { $("#heard").textContent = `Speech input stopped (${e.error}). Use the family’s answer instead.`; };
  r.onend = () => { b.classList.remove("is-live"); $("span", b).textContent = "Speak"; };
  r.start();
});

// ---------- the verdict ----------
$("#checkBtn").addEventListener("click", () => check());
async function check() {
  $("#checkBtn").disabled = true; $("#out").innerHTML = `<p class="empty">Checking every document…</p>`;
  const r = await rt.runCase(key, consent); lastResult = r; render(r);
  if (r.outcome === "ready") { clearInterval(tick); $("#clock").textContent = fmt(performance.now() - t0); $(".bar__clock").classList.add("is-done"); }
  $("#machine").textContent = `machine ${r.clockMs} ms`; $("#checkBtn").disabled = false;
}

function render(r) {
  const v = r.verdict; const head = { ready: ["Ready for a lender", "stamp--ok", "Every check passed and every living co-heir said yes. The lender file is built and sent only to the lender the family chose."],
    refused: ["Refused · not sent", "", `The verifier found ${v.codes.length === 1 ? "a problem" : v.codes.length + " problems"}. Nothing goes to co-heirs or a lender until ${v.codes.length === 1 ? "it is" : "they are"} fixed; the plan below says how.`],
    incomplete: ["Incomplete · s.57 copy", "", "A page is torn, unreadable, or missing its sub-registrar endorsement. Never sent to a lender; apply for a certified copy under Registration Act s.57."],
    stopped: ["Stopped · mediation", "", "A co-heir said no. Vamsha stops here and offers a mediator; it never pushes."], waiting: ["Waiting for co-heirs", "", "The record is clean; some co-heirs have not replied yet."] }[r.outcome];
  let h = `<div class="verdict"><div class="verdict__head"><span class="stamp verdict__stamp ${head[1]}">${head[0]}</span><span class="caps muted">${esc(r.caseId)} · checked in ${r.clockMs} ms</span></div><p class="verdict__line">${head[2]}</p></div>`;

  h += `<div class="block"><p class="block__h">What the code checked <small>click a check to see its lines</small></p><div class="checks">${v.checks.map((c, i) => `<div class="check is-${c.status}" data-i="${i}" tabindex="0"><span class="check__s">${c.status === "pass" ? "Pass" : c.status === "fail" ? "Refused" : c.status}</span><div><p class="check__n">${esc(c.name)}</p><p class="check__e">${esc(c.evidence)}</p></div></div>`).join("")}</div></div>`;

  const lawOnly = r.outcome === "refused" && v.codes.every((c) => c === "SHARES_SUM");
  if (v.shares?.length && (r.outcome !== "refused" || lawOnly)) h += `<div class="block"><p class="block__h">${lawOnly ? "What the law gives instead" : "The heir tree"} <small>${esc(v.ruleset)}</small></p>${treeSvg(r.extraction.owners[0].name.value, v.shares, { width: 640, height: v.shares.some((s) => /branch/.test(s.rule)) ? 340 : 240 })}${plotSvg(v.shares, { width: 640, height: 90 })}<p class="caps muted">${v.shares.map((s) => s.share).join(" + ")} = ${v.sharesTotal}, in exact fractions</p></div>`;

  const p = r.plan; h += `<div class="block"><p class="block__h">The plan <small>${esc(p.office)}</small></p><ol class="steps">${p.steps.map((s) => `<li><p class="s__t">${esc(s.title)} <span class="s__kn" lang="kn">${esc(s.title_kn || "")}</span></p><p class="s__d">${esc(s.detail)}</p>${s.docs?.length ? `<p class="s__d">Bring: ${esc(s.docs.join("; "))}</p>` : ""}<p class="s__o">${esc(s.office)}</p></li>`).join("")}</ol>
    <div class="spoken"><p class="caps muted">Said aloud to the family by ${esc(r.hops.find((x) => x.stage === "plan")?.component.replace("code: planner + ", ""))}</p><p lang="kn">${esc(p.spoken?.spoken_kn || "")}</p><button class="btn" id="sayPlan"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 9c1 1 1 5 0 6"/></svg>Hear the plan</button></div></div>`;

  if (r.gapReport && r.certifiedCopyApp) {
    const gr = r.gapReport; const app57 = r.certifiedCopyApp;
    h += `<div class="block"><p class="block__h">Gap report &amp; s.57 certified-copy application <small>${esc(app57.section)} · never a lender file</small></p>`;
    if (gr.missingParts?.length) h += `<p class="check__e">Missing parts: ${esc(gr.missingParts.map((m) => `${m.label} (${m.consequence})`).join("; "))}</p>`;
    if (gr.unreadablePages?.length) h += `<p class="check__e">Unreadable pages: ${esc(gr.unreadablePages.map((p) => `Page ${p.pageNo} [${p.state}: ${p.reason}]`).join("; "))}</p>`;
    if (gr.missingPages?.length) h += `<p class="check__e">Absent pages: ${esc(gr.missingPages.map((p) => `Page ${p.pageNo} [${p.state}: ${p.reason}]`).join("; "))}</p>`;
    h += `<div class="spoken"><p class="caps muted">Application (English &amp; Kannada)</p><p>${esc(app57.application_en.join(" · "))}</p><p lang="kn">${esc(app57.application_kn.join(" · "))}</p></div></div>`;
  }

  if (kase.ledger?.length) {
    h += `<div class="block"><p class="block__h">Claim ledger <small>tamper-evident hash chain</small></p><ol class="steps">${kase.ledger.map((e) => {
      const label = e.source === "public-record" ? "VERIFIED IN PUBLIC RECORD" : "APP-SIDE CLAIM ONLY";
      return `<li><p class="s__t"><span class="caps">${esc(label)}</span> · ${esc(e.kind)} by ${esc(e.assertedBy)} (share ${esc(e.assertedShare)})</p><p class="s__d">Doc hash: ${esc(e.docHash.slice(0, 16))}… · Reg: ${esc(e.registeredNo || "unregistered")} (${esc(e.registeredAt || "no date")})</p></li>`;
    }).join("")}</ol></div>`;
  }

  const fieldEntries = Object.entries(r.extraction || {}).filter(([, val]) => val && typeof val === "object" && "state" in val && (val.state !== "CONFIRMED" || val.normalised?.length));
  if (fieldEntries.length) {
    h += `<div class="block"><p class="block__h">Reading panel <small>raw Kannada span, normalisation, state &amp; alternatives</small></p><ol class="steps">${fieldEntries.map(([k, f]) => {
      const lbl = f.state === "ATTESTED" ? "ATTESTED BY A PERSON" : f.state;
      return `<li><p class="s__t">${esc(k)} · <span class="caps">${esc(lbl)}</span> (conf ${f.confidence})</p><p class="s__d">Raw: <span lang="kn">${esc(f.raw)}</span>${f.normalised?.length ? ` · Normalised: ${esc(f.normalised.join(", "))}` : ""}${f.alternatives?.length ? ` · Alternatives: ${esc(f.alternatives.join(" | "))}` : ""}</p></li>`;
    }).join("")}</ol></div>`;
  }

  if (r.integrity) {
    const ig = r.integrity;
    h += `<div class="block"><p class="block__h">Document integrity <small>${esc(ig.label)}</small></p><p class="s__d">Document hash: <code>${esc(ig.documentHash.slice(0, 24))}…</code></p><p class="s__d">${Object.entries(ig.pages).map(([pn, pv]) => `${esc(pn)}: ${esc(pv.hash.slice(0, 12))}…`).join(" · ")}</p><p class="caps muted">${esc(ig.disclaimer)}</p></div>`;
  }

  if (r.consentNotes) h += `<div class="block"><p class="block__h">Co-heirs’ consent <small>voice notes, replies simulated</small></p><div class="consent">${Object.entries(r.consentNotes).map(([name, n]) => `<div class="heir"><b>${esc(name)}</b><span class="heir__toggle"><button class="yes" aria-pressed="${consent[name] === "agree"}" data-h="${esc(name)}" data-v="agree">Yes</button><button class="no" aria-pressed="${consent[name] === "disagree"}" data-h="${esc(name)}" data-v="disagree">No</button></span><p class="heir__note" lang="kn">${esc(n.note_kn)}</p><p class="heir__note">Reply: ${esc(n.reply || "none yet")} → ${esc(r.consent?.[name] || "pending")}</p></div>`).join("")}</div></div>`;

  if (r.value) { const val = r.value; const lo = val.low, hi = val.high, g = val.guidancePerAcre * val.acres; const min = Math.min(g, lo) * .85, max = hi * 1.15; const pc = (x) => ((x - min) / (max - min)) * 100;
    h += `<div class="block"><p class="block__h">Value range <small>${esc(val.confidence)} confidence · illustrative data</small></p>${val.lendable ? `<div class="range"><div class="range__band" style="left:${pc(lo)}%;width:${pc(hi) - pc(lo)}%"></div><div class="range__g" style="left:${pc(g)}%" title="Guidance value"></div><span class="range__tick" style="left:${pc(lo)}%">${lakh(lo)} · lender view</span><span class="range__tick" style="left:${pc(hi)}%">${lakh(hi)}</span></div><p class="caps muted">${val.acres} acres · ${val.comparables} comparable sales · floored at the guidance value (the bar). ${esc(val.note)}.</p>` : `<p>Not valued for lending until the record is clear.</p>`}</div>`; }

  if (r.outcome === "ready") h += `<div class="block"><p class="block__h">Lender file <small>${r.lenderFile?.bytes || ""} bytes · mock lender inbox</small></p><button class="pill" id="pdfBtn"><span class="pill__stone"></span>Open the lender PDF</button></div>`;

  if (r.journey) h += `<div class="block"><p class="block__h">The weeks after <small>simulated calendar, mock office</small></p><ol class="journey">${r.journey.events.map((e) => `<li class="is-${e.kind || "x"}"><span class="j__d">Day ${e.day}</span><div><p class="j__w">${esc(e.who)}</p><p>${esc(e.what)}</p></div></li>`).join("")}</ol></div>`;

  h += `<div class="block"><p class="block__h">Trace <small>${esc(r.runtime || "")}</small></p><ol class="trace">${r.hops.map((x) => `<li><span class="tr__s">${x.stage}</span><span class="tr__c">${esc(x.component)}</span><span class="tr__m">${x.ms} ms</span><span class="tr__sum">${esc(x.summary)}</span></li>`).join("")}</ol></div>`;
  $("#out").innerHTML = h;

  $$(".checks .check").forEach((el) => el.addEventListener("click", () => { $$(".checks .check").forEach((x) => x.classList.remove("is-on")); el.classList.add("is-on");
    const c = v.checks[+el.dataset.i]; const first = c.cites[0]?.split(":")[0]; if (first && kase.docs[first]) { docTab = first; renderTabs(); } renderDoc(c.cites); }));
  $$(".heir__toggle button").forEach((b) => b.addEventListener("click", () => { consent[b.dataset.h] = b.dataset.v; check(); }));
  $("#sayPlan")?.addEventListener("click", () => speak(p.spoken?.spoken_kn || "", "kn-IN", p.spoken?.spoken_en || ""));
  $("#pdfBtn")?.addEventListener("click", async () => { const url = await rt.lenderPdfUrl(key, consent); if (url) window.open(url, "_blank", "noopener"); });
  const fail = v.checks.find((c) => c.status === "fail"); if (fail) { const first = fail.cites[0]?.split(":")[0]; if (first && kase.docs[first]) { docTab = first; renderTabs(); } renderDoc(fail.cites); }
}

// ---------- jury and self-test ----------
function toggleJury(open) { $("#jury").hidden = !open; $("#juryBtn").setAttribute("aria-expanded", open); }
$("#juryBtn").addEventListener("click", () => toggleJury($("#jury").hidden)); $("#juryClose").addEventListener("click", () => toggleJury(false));
addEventListener("keydown", (e) => { if (e.key === "Escape") toggleJury(false); });
$("#stBtn").addEventListener("click", async () => {
  const d = $("#stDialog"); $("#stHops").innerHTML = `<li class="hop--result">Running…</li>`; d.showModal();
  const r = await rt.selfTest();
  const rows = [...r.good.hops.map((h) => ({ ...h, side: "Good" })), ...(r.good.journey || []).map((h) => ({ ...h, side: "Good" })), ...r.bad.hops.map((h) => ({ ...h, side: "Bad" }))];
  $("#stHops").innerHTML = rows.map((h) => `<li><span class="hop__stage">${h.side} · ${h.stage}</span><div><p class="hop__comp">${esc(h.component)}</p><p class="hop__sum">${esc(h.summary)}</p></div></li>`).join("") +
    r.checks.map((c) => `<li class="hop--result ${c.pass ? "is-pass" : "is-fail"}" style="font-size:1em;padding-top:.4em">${c.pass ? "PASS" : "FAIL"} · ${esc(c.name)}</li>`).join("") +
    `<li class="hop--result ${r.pass ? "is-pass" : "is-fail"}">Self-test ${r.pass ? "passed" : "failed"} in ${r.seconds} s · ${esc(r.runtime)}</li>`;
});
$("#stClose").addEventListener("click", () => $("#stDialog").close());
