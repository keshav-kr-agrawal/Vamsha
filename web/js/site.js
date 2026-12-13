// Landing: real data first, then the scroll story. Every number on the page comes from the stage code or the benchmark files.
import { rtcCard } from "./art.js";
import * as rt from "./runtime.js";
import { startStory } from "./world/story.js";

const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (s, r = document) => r.querySelector(s); const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const ready = () => new Promise((r) => (window.gsap && window.ScrollTrigger && window.Lenis ? r() : addEventListener("load", r, { once: true })));

const [clean, bad, bench] = await Promise.all([rt.runCase("clean"), rt.runCase("shares"), rt.benchmark()]);
const cleanCase = await rt.getCase("clean");
$("#bankRtc").innerHTML = rtcCard(cleanCase.docs.rtc.slice(5, 11), 4, { compact: true }).replace(/data-line="(\d+)"><span class="rtc__n">\d+/g, (m, n) => `data-line="${+n + 5}"><span class="rtc__n">${+n + 5}`);
const checks = clean.verdict.checks;
$("#checkList").innerHTML = checks.map((c, i) => `<div class="chk" data-i="${i}"><span class="chk__dot"></span><span>${c.name}</span></div>`).join("");
$("#sumClean").textContent = `Synthetic case ${clean.caseId}: ${clean.verdict.shares.map((s) => `${s.name} ${s.share}`).join(" + ")} = 1`;
const sharesCheck = bad.verdict.checks.find((c) => c.code === "SHARES_SUM");
$("#refusalEvidence").textContent = `In synthetic case ${bad.caseId}, ${sharesCheck.evidence}. The verifier refuses it, shows the law’s shares instead, and nothing goes to the co-heirs or a lender.`;
$("#fileLine").textContent = `Synthetic case ${clean.caseId}: ${checks.length} checks passed, every co-heir said yes, and the lender’s file is built from the cited lines only.`;
if (bench) {
  const set = { flawed: `${bench.flawedSentToLender} of ${bench.flawed}`, clean: `${bench.cleanReachedLender} of ${bench.ready}`, misreads: `${bench.misreads.caught} of ${bench.misreads.injected}` };
  for (const [k, v] of Object.entries(set)) { const el = $(`[data-k="${k}"]`); if (el) el.textContent = v; }
}
const cases = await rt.cases();
$("#caseTrack").innerHTML = (await Promise.all(cases.map(async (s) => { const c = await rt.getCase(s.key); const r = await rt.runCase(s.key);
  return `<a class="casecard" href="app.html?case=${s.key}"><h3>${s.label}</h3><p class="caps muted">${c.title}</p>${rtcCard(c.docs.rtc.slice(5, 10), 4, { compact: true })}<span class="stamp${r.outcome === "ready" ? " stamp--ok" : ""} casecard__v">${r.outcome === "ready" ? "Ready" : r.outcome === "stopped" ? "Stopped · mediation" : "Refused · " + r.verdict.codes.join(", ").toLowerCase().replace(/_/g, " ")}</span></a>`; }))).join("");

// ---------- self-test ----------
const hops = $("#hops");
$("#runSelftest").addEventListener("click", async (e) => {
  const b = e.currentTarget; b.disabled = true; $(".drop__label", b).textContent = "Running…"; hops.innerHTML = "";
  const r = await rt.selfTest();
  const rows = [...r.good.hops.map((h) => ({ ...h, side: "Good" })), ...(r.good.journey || []).map((h) => ({ ...h, side: "Good" })), ...r.bad.hops.map((h) => ({ ...h, side: "Bad" }))];
  for (const [i, h] of rows.entries()) { const li = document.createElement("li"); li.innerHTML = `<span class="hop__stage">${h.side} · ${h.stage}</span><div><p class="hop__comp">${h.component}</p><p class="hop__sum">${h.summary}</p></div>`; hops.append(li);
    if (!reduce && window.gsap) gsap.from(li, { autoAlpha: 0, y: 14, duration: .45, ease: "power2.out", delay: i * .05 }); }
  const res = document.createElement("li"); res.className = "hop--result " + (r.pass ? "is-pass" : "is-fail");
  res.textContent = `${r.pass ? "Self-test passed" : "Self-test failed"}: ${r.checks.filter((c) => c.pass).length} of ${r.checks.length} checks, ${r.runtime}.`; hops.append(res);
  $(".drop__label", b).textContent = "Run it again"; b.disabled = false;
});


// ---------- the story ----------
await ready();
const { gsap, ScrollTrigger, Lenis } = window; gsap.registerPlugin(ScrollTrigger);
const lenis = reduce ? null : new Lenis({ lerp: 0.1, smoothWheel: true, syncTouch: false });
if (lenis) { lenis.on("scroll", ScrollTrigger.update); gsap.ticker.add((t) => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0); }
$$('a[href^="#"]').forEach((a) => a.addEventListener("click", (e) => { const t = $(a.getAttribute("href")); if (!t) return; e.preventDefault(); lenis ? lenis.scrollTo(t, { offset: -10 }) : t.scrollIntoView(); }));

const world = await startStory({ canvas: $("#world"), data: { clean, bad } }).catch((e) => { console.warn("world off", e); return null; });
document.body.classList.toggle("no-gl", !world);
const on = (el, v) => el && el.classList.toggle("is-on", v);
const chkEls = $$(".chk");
const lakh = $("#lakh");
const wave = $$(".wave i");
$$(".ch").forEach((sec) => {
  const id = sec.dataset.ch;
  ScrollTrigger.create({ trigger: sec, start: "top bottom", end: "bottom top", onUpdate(self) {
    const vh = innerHeight, top = sec.getBoundingClientRect().top, total = sec.offsetHeight - vh; const p = Math.min(1, Math.max(0, -top / Math.max(1, total)));
    const active = top < vh * 0.5 && top + sec.offsetHeight > vh * 0.5; if (!active) return;
    world?.set(id, p); sec.style.setProperty("--p", p.toFixed(3));
    if (id === "bank") on($("#stBank"), p > 0.55);
    if (id === "dots") { const k = Math.min(1, p * 1.5); const n = 4800000 * k * k * (3 - 2 * k); lakh.textContent = k >= 1 ? "48 lakh" : new Intl.NumberFormat("en-IN").format(Math.round(n)); }
    if (id === "table") chkEls.forEach((c, i) => c.classList.toggle("is-on", p > 0.12 + i * (0.6 / chkEls.length)));
    if (id === "refuse") on($("#stRefuse"), p > 0.5);
    if (id === "voice") on($("#vOk"), p > 0.6);
    if (id === "file") on($("#stFile"), p > 0.55);
  } });
});
if (!world) { $$(".ch").forEach((s) => { s.style.minHeight = "auto"; }); on($("#stBank"), true); on($("#stRefuse"), true); on($("#stFile"), true); on($("#vOk"), true); chkEls.forEach((c) => c.classList.add("is-on")); lakh.textContent = "48 lakh"; }
requestAnimationFrame(() => document.body.classList.add("is-ready"));
