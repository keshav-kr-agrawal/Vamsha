// Landing choreography. Timings are the reference's measured ones (docs/web-reference.md); content is Vamsha's own.
import { rtcCard, treeSvg, treeModel, plotSvg, drawScene } from "./art.js";
import * as rt from "./runtime.js";

const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const phone = matchMedia("(max-width: 480px)").matches;
const $ = (s, r = document) => r.querySelector(s); const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const ready = () => new Promise((r) => (window.gsap && window.ScrollTrigger && window.Lenis ? r() : addEventListener("load", r, { once: true })));

// ---------- real data first ----------
const [clean, bad, bench] = await Promise.all([rt.runCase("clean"), rt.runCase("shares"), rt.benchmark()]);
const cleanCase = await rt.getCase("clean");
$("#heroCard").innerHTML = rtcCard(cleanCase.docs.rtc, 9);
$("#windowLine").innerHTML = rtcCard(cleanCase.docs.rtc.slice(5, 11), 4, { compact: true }).replace(/data-line="(\d+)"><span class="rtc__n">\d+/g, (m, n) => `data-line="${+n + 5}"><span class="rtc__n">${+n + 5}`);
$("#tensionTree").innerHTML = treeSvg(clean.extraction.owners[0].name.value, clean.verdict.shares, { width: 720, height: 340 });
const checkHtml = (c) => `<div class="check is-${c.status}"><span class="check__s">${c.status === "pass" ? "Pass" : c.status === "fail" ? "Refused" : c.status}</span><div><p class="check__n">${c.name}</p><p class="check__e">${c.evidence}</p></div></div>`;
$("#verifierPanel").innerHTML = `<p class="caps muted">Verifier, synthetic case ${clean.caseId}</p>${clean.verdict.checks.map(checkHtml).join("")}<span class="stamp stamp--ok">Ready for a lender</span>`;
const sharesCheck = bad.verdict.checks.find((c) => c.code === "SHARES_SUM");
$("#refusalEvidence").textContent = `In synthetic case ${bad.caseId}, ${sharesCheck.evidence}. The verifier refuses it, shows the law’s shares instead, and nothing goes to the co-heirs or a lender.`;
$("#refusalPanel").innerHTML = `<p class="caps muted">Verifier, synthetic case ${bad.caseId}</p>${bad.verdict.checks.filter((c) => c.status === "fail" || c.code === "CITATION" || c.code === "MISSING_HEIR").map(checkHtml).join("")}<span class="stamp">Refused · not sent</span>`;
$("#depthPlot").innerHTML = plotSvg(clean.verdict.shares, { width: 720, height: 130 });
if (bench) {
  const set = { flawed: `${bench.flawedSentToLender} of ${bench.flawed}`, clean: `${bench.cleanReachedLender} of ${bench.ready}`, misreads: `${bench.misreads.caught} of ${bench.misreads.injected}`, clock: `${bench.clockMs.p95} ms` };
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

// ---------- motion ----------
await ready();
const { gsap, ScrollTrigger, SplitText, Lenis } = window;
gsap.registerPlugin(ScrollTrigger, SplitText);
const lenis = reduce ? null : new Lenis({ lerp: 0.1, smoothWheel: true, syncTouch: false });
window.__lenis = lenis;
if (lenis) { lenis.on("scroll", ScrollTrigger.update); gsap.ticker.add((t) => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0); }

// nav tone follows the section under it
$$("[data-tone]").forEach((s) => { if (s.classList.contains("nav")) return;
  ScrollTrigger.create({ trigger: s, start: "top 30px", end: "bottom 30px", onToggle: (st) => st.isActive && $(".nav").setAttribute("data-tone", s.dataset.tone) }); });

// menu drawer: 0.7s power3.out, links rise staggered
const menu = $("#menu"), mb = $(".nav__menu");
const openMenu = (open) => { mb.setAttribute("aria-expanded", open);
  if (open) { menu.hidden = false; gsap.fromTo(".menu__panel", { xPercent: -100 }, { xPercent: 0, duration: .7, ease: "power3.out" }); gsap.fromTo(".menu__panel a", { yPercent: 130 }, { yPercent: 0, duration: .45, ease: "power3.out", stagger: .03, delay: .15 }); gsap.fromTo(menu, { opacity: 0 }, { opacity: 1, duration: .35 }); lenis?.stop(); }
  else { gsap.to(".menu__panel a", { yPercent: 130, duration: .4, ease: "power3.in" }); gsap.to(".menu__panel", { xPercent: -100, duration: .6, ease: "power3.inOut", onComplete: () => { menu.hidden = true; } }); lenis?.start(); } };
mb.addEventListener("click", () => openMenu(mb.getAttribute("aria-expanded") !== "true"));
$(".menu__close").addEventListener("click", () => openMenu(false));
menu.addEventListener("click", (e) => { if (e.target === menu || e.target.closest("a")) openMenu(false); });
addEventListener("keydown", (e) => { if (e.key === "Escape" && !menu.hidden) openMenu(false); });
$$('a[href^="#"]').forEach((a) => a.addEventListener("click", (e) => { const t = $(a.getAttribute("href")); if (t && lenis) { e.preventDefault(); lenis.scrollTo(t, { duration: 1.4 }); } }));

if (phone) $("#windowLine").innerHTML = rtcCard(cleanCase.docs.rtc.slice(8, 9), 1, { compact: true });
if (reduce) { $(".loader")?.remove(); gsap.set([".tension__tree", ".tension__stat", ".tension__cite", ".depth__statement", ".chips"], { opacity: 1 }); drawStatic(); throw "reduced motion: static page"; }

// shared text reveal: lines rise 100% -> 0, 0.5s power3.out, stagger .02, once at top 90%
const splits = $$("[data-split]").map((el) => { const s = SplitText.create(el, { type: "lines,words", linesClass: "split-line", mask: "lines" }); gsap.set(s.words, { yPercent: 100, autoAlpha: 0 }); return { el, s }; });
const reveal = ({ el, s }, delay = 0) => gsap.to(s.words, { yPercent: 0, autoAlpha: 1, duration: .5, ease: "power3.out", stagger: .015, delay });
splits.filter(({ el }) => !el.closest(".hero")).forEach((x) => ScrollTrigger.create({ trigger: x.el, start: "top 90%", once: true, onEnter: () => reveal(x) }));

// intro: four frames shrink to a survey stone, the mark shows, then we zoom out through the stone
const hero = gsap.timeline({ paused: true })
  .from(".nav", { autoAlpha: 0, y: -10, duration: .45, ease: "power2.out" })
  .add(() => splits.filter(({ el }) => el.closest(".hero")).forEach((x, i) => reveal(x, i * .35)), "<.1")
  .fromTo(".hero__rule", { scaleX: 0 }, { scaleX: 1, duration: 2, ease: "power4.out" }, "<.2")
  .from([".hero__cap", ".hero__pill"], { autoAlpha: 0, duration: .45, ease: "power2.out", stagger: .15 }, "<.5")
  .from(".hero__card", { autoAlpha: 0, y: 40, rotate: 2, duration: 1.2, ease: "power3.out" }, "<");
gsap.to(".hero__card", { rotate: -1, y: -8, duration: 4, ease: "sine.inOut", yoyo: true, repeat: -1 });
if (document.documentElement.classList.contains("no-intro") || !$(".loader")) hero.play();
else {
  try { sessionStorage.setItem("vamsha-intro", "1"); } catch {}
  lenis?.stop();
  const fr = [".f1", ".f2", ".f3", ".f4"];
  gsap.timeline({ onComplete: () => { $(".loader").remove(); lenis?.start(); } })
    .to(fr, { width: 69, height: 69, duration: 1.4, ease: "expo.out", stagger: .07 }, .2)
    .to(".loader__mark", { opacity: 1, duration: .4 }, .6).to(".loader__mark", { opacity: 0, duration: .4 }, 1.5)
    .to(".loader", { backgroundColor: "transparent", duration: .01 }, 1.9)
    .to(fr, { width: "100vw", height: "100vh", duration: .7, ease: "power3.inOut", stagger: { each: .04, from: "end" } }, 2.0)
    .to(fr, { autoAlpha: 0, duration: .25 }, 2.55)
    .add(() => hero.play(), 2.5);
}

if (!phone) {
  // S1 staircase wipe, scrubbed .8
  const stair = (sel, trigger, start, end) => { const cells = $$(sel); const tl = gsap.timeline({ scrollTrigger: { trigger, start, end, scrub: .8 } });
    cells.forEach((c, i) => tl.to(c, { scaleY: 1, duration: .56, ease: "none" }, (i % 5) * .12 + Math.floor(i / 5) * .3)); };
  stair(".wipe:not(.wipe--foot) i", ".hero", "top+=10% top", "bottom top");

  // S2 tension: lines rise, the window opens on line 9, lines exit, grid re-flows, the tree draws in
  const t2 = gsap.timeline({ scrollTrigger: { trigger: ".tension", start: "top top", end: "bottom bottom", scrub: .8 } });
  t2.from(".tension__line span", { yPercent: 110, autoAlpha: 0, stagger: .15, duration: 1 })
    .to(".tension__window", { width: "20vw", duration: 1 }, "<.2")
    .from(".tension__note", { autoAlpha: 0, duration: .5 }, "<.4")
    .to({}, { duration: .8 })
    .to(".tension__line span", { yPercent: -110, autoAlpha: 0, stagger: .1, duration: .8 })
    .to(".tension__window", { width: 0, duration: .8 }, "<").to(".tension__note", { autoAlpha: 0, duration: .4 }, "<")
    .to(".grid-rules--flow", { gridTemplateColumns: "1.1fr .55fr 2.2fr .55fr .6fr", duration: 1 }, "<.3")
    .to(".tension__tree", { opacity: 1, duration: .2 })
    .fromTo(".tension__tree .tree__links path", { strokeDashoffset: 1, strokeDasharray: "1 1" }, { strokeDashoffset: 0, duration: 1.2, stagger: .08 }, "<")
    .from(".tension__tree .tree__root, .tension__tree .tree__node", { autoAlpha: 0, y: 10, stagger: .06, duration: .5 }, "<.3")
    .to(".tension__stat", { opacity: 1, duration: .6 }, "<.4").from(".tension__stat", { y: 30, duration: .6 }, "<")
    .to(".tension__cite", { opacity: 1, duration: .6 }, "<.3")
    .to({}, { duration: .6 });

  // S4/S5: media narrows 100vw -> 50vw over 2s / 1.6s power3.inOut on entry
  gsap.to(".numbers .split__media", { width: "100%", duration: 2, ease: "power3.inOut", scrollTrigger: { trigger: ".numbers", start: "top+=20% bottom" } });
  gsap.from(".stats li", { autoAlpha: 0, y: 20, duration: .45, ease: "power2.out", stagger: .1, scrollTrigger: { trigger: ".stats", start: "top 85%" } });
  gsap.to(".split--mirror .split__media", { width: "100%", marginLeft: "0%", duration: 1.6, ease: "power3.inOut", scrollTrigger: { trigger: ".refusal", start: "top+=30% bottom" } });
}

// S3: the record becomes the tree (scrubbed canvas), cards grow in height and rise
const canvas = $("#scene"), ctx = canvas.getContext("2d");
const sceneData = { rtc: cleanCase.docs.rtc, owner: clean.extraction.owners[0].name.value, died: clean.extraction.deathDate.value, tree: treeModel(clean.extraction.owners[0].name.value, clean.verdict.shares), shares: clean.verdict.shares };
let sceneP = 0;
const size = () => { const r = canvas.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); canvas.width = r.width * d; canvas.height = r.height * d; ctx.setTransform(d, 0, 0, d, 0, 0); paint(); };
const paint = () => { const r = canvas.getBoundingClientRect(); drawScene(ctx, r.width, r.height * (phone ? 1 : 0.78), sceneP, sceneData); };
addEventListener("resize", size); document.fonts?.ready.then(size); size();
const t3 = gsap.timeline({ scrollTrigger: { trigger: ".turn", start: "top top", end: "bottom bottom", scrub: 1, onUpdate: (s) => { sceneP = Math.min(1, s.progress / 0.72); paint(); } } });
t3.from(".turn__h--tl", { autoAlpha: 0, duration: .5 }, 0).to(".turn__h--tl", { autoAlpha: 0, duration: .4 }, 2.2)
  .from(".turn__h--br", { autoAlpha: 0, duration: .5 }, 2.6)
  .from(".card", { scaleY: 0, y: 60, autoAlpha: 0, duration: .8, stagger: .17 }, 3.0)
  .from(".card .ico", { rotation: -90, duration: .6, ease: "power3.in", stagger: .17 }, 3.0)
  .to({}, { duration: .6 });

// S6: display line slides in, paper flips to moss, the stone mask grows, the statement lights word by word
const statement = $("#lyzrStatement"); statement.innerHTML = statement.textContent.split(" ").map((w) => `<span class="w">${w}</span>`).join(" ");
const words = $$(".w", statement);
const t6 = gsap.timeline({ scrollTrigger: { trigger: ".depth", start: "top top", end: "bottom bottom", scrub: .8, onUpdate: (s) => { const q = gsap.utils.clamp(0, 1, (s.progress - .62) / .3); words.forEach((w, i) => { w.style.opacity = i / words.length < q ? 1 : .22; }); } } });
t6.fromTo(".depth__marquee", { x: () => innerWidth * .82 }, { x: () => -Math.max(0, $(".depth__marquee").scrollWidth - innerWidth * .95), duration: 2, ease: "none" })
  .to(".depth__sticky", { backgroundColor: "var(--moss-900)", duration: .3 }, 1.7).to(".depth__marquee", { color: "var(--paper)", duration: .3 }, 1.7)
  .to(".depth__marquee", { autoAlpha: 0, duration: .4 }, 2.1)
  .to(".depth__mask", { opacity: 1, duration: .1 }, 2.05)
  .fromTo(".depth__mask", { width: "4em", height: "4em" }, { width: "120vmax", height: "120vmax", duration: 1.4, ease: "power2.in" }, 2.1)
  .to(".depth__plot", { y: "-14vh", scale: .8, duration: .5 }, 3.3)
  .to(".depth__statement", { opacity: 1, duration: .3 }, 3.4).to(".chips", { opacity: 1, duration: .3 }, 3.5)
  .from(".chips li", { x: 30, autoAlpha: 0, stagger: .08, duration: .4 }, 3.5).to({}, { duration: 1.6 });

// S9 cards slide in (1s back.in in the reference; we use back.out so they settle, not snap)
gsap.from(".casecard", { x: 80, autoAlpha: 0, duration: 1, ease: "back.out(1.2)", stagger: .1, scrollTrigger: { trigger: ".cases", start: "top 75%" } });
// S10: heading lightens as you scroll, then the same staircase into the footer
gsap.to(".invite__h", { color: "var(--paper)", scale: 1.04, ease: "none", scrollTrigger: { trigger: ".invite", start: "top top", end: "center center", scrub: .8 } });
if (!phone) { const cells = $$(".wipe--foot i"); const tl = gsap.timeline({ scrollTrigger: { trigger: ".invite", start: "top+=55% top", end: "bottom bottom", scrub: .8 } }); cells.forEach((c, i) => tl.to(c, { scaleY: 1, duration: .56, ease: "none" }, (i % 5) * .12 + Math.floor(i / 5) * .3)); }

function drawStatic() { sceneP = 1; const c = $("#scene"); if (c) { const r = c.getBoundingClientRect(); c.width = r.width; c.height = r.height; drawScene(c.getContext("2d"), r.width, r.height * .78, 1, { rtc: cleanCase.docs.rtc, owner: clean.extraction.owners[0].name.value, died: clean.extraction.deathDate.value, tree: treeModel(clean.extraction.owners[0].name.value, clean.verdict.shares), shares: clean.verdict.shares }); } }
