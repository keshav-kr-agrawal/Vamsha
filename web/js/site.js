// Landing page: real numbers from the benchmark, the live self-test, and the motion system kept from v1
// (loader, line reveals, staircase wipes, menu). Content is all v2.
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const phone = matchMedia("(max-width: 480px)").matches;
const $ = (s, r = document) => r.querySelector(s); const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const ready = () => new Promise((r) => (window.gsap && window.ScrollTrigger && window.Lenis ? r() : addEventListener("load", r, { once: true })));

// ---------- real data ----------
fetch("data/results.json").then((r) => (r.ok ? r.json() : null)).then((b) => {
  if (!b) return; const K = b.byKind; const fmt = (n) => n.toLocaleString("en-IN");
  const set = { wrong: `${b.suggestedWrong.length} of ${fmt(b.suggested)}`, person: fmt(b.toPerson), fakes: `${K.fake.caught} of ${K.fake.n}`, old: `${K.old.gated} of ${K.old.n}`, false: `${K.clean.falseMismatch + K.blur.falseMismatch + K.old.falseMismatch} of ${K.clean.n + K.blur.n + K.old.n}` };
  for (const [k, v] of Object.entries(set)) { const el = $(`[data-k="${k}"]`); if (el) el.textContent = v; }
  $("#capNum").textContent = set.wrong;
}).catch(() => {});
fetch("papers/index.json").then((r) => r.json()).then((idx) => {
  const verdict = { clean: ["Cleared for filing, after two people", true], fake: ["Not cleared: does not match the official record", false], old: ["Needs human reading: nothing suggested", false], sold: ["Not cleared: the record changed on re-check", false], will: ["Not cleared: one witness, signature differs", false] };
  $("#caseTrack").innerHTML = idx.map((c) => `<a class="casecard" href="app.html?case=${c.key}"><h3>${esc(c.label)}</h3><p class="caps muted">${c.papers.length} papers${c.later ? " + a later official copy" : ""}</p><img class="v2thumb" src="${c.papers[0].file}" alt=""><span class="stamp${verdict[c.key]?.[1] ? " stamp--ok" : ""} casecard__v">${esc(verdict[c.key]?.[0] || "")}</span></a>`).join("");
  if (!reduce && window.gsap) gsap.from(".casecard", { x: 80, autoAlpha: 0, duration: 1, ease: "back.out(1.2)", stagger: .1, scrollTrigger: { trigger: ".cases", start: "top 75%" } });
});

// ---------- self-test ----------
$("#runSelftest").addEventListener("click", async (e) => {
  const b = e.currentTarget; b.disabled = true; $(".drop__label", b).textContent = "Running…"; const hops = $("#hops"); hops.innerHTML = "";
  const [{ selfTest }, ocr] = await Promise.all([import("../core/selftest.mjs"), fetch("data/ocr.json").then((r) => r.json())]);
  const r = selfTest(ocr);
  r.results.forEach((x, i) => { const li = document.createElement("li"); li.innerHTML = `<span class="hop__stage">${x.pass ? "Pass" : "Fail"} · ${esc(x.case)}</span><div><p class="hop__comp">${esc(x.name)}</p></div>`; hops.append(li);
    if (!reduce && window.gsap) gsap.from(li, { autoAlpha: 0, y: 14, duration: .45, ease: "power2.out", delay: i * .04 }); });
  const res = document.createElement("li"); res.className = "hop--result " + (r.pass ? "is-pass" : "is-fail");
  res.textContent = `${r.pass ? "Self-test passed" : "Self-test failed"}: ${r.results.filter((c) => c.pass).length} of ${r.results.length} rules held, in your browser, in ${r.ms} ms.`; hops.append(res);
  $(".drop__label", b).textContent = "Run it again"; b.disabled = false;
});

// ---------- motion ----------
await ready();
const { gsap, ScrollTrigger, SplitText, Lenis } = window;
gsap.registerPlugin(ScrollTrigger, SplitText);
const lenis = reduce ? null : new Lenis({ lerp: 0.1, smoothWheel: true, syncTouch: false });
if (lenis) { lenis.on("scroll", ScrollTrigger.update); gsap.ticker.add((t) => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0); }
$$("[data-tone]").forEach((s) => { if (s.classList.contains("nav")) return;
  ScrollTrigger.create({ trigger: s, start: "top 30px", end: "bottom 30px", onToggle: (st) => st.isActive && $(".nav").setAttribute("data-tone", s.dataset.tone) }); });
const menu = $("#menu"), mb = $(".nav__menu");
const openMenu = (open) => { mb.setAttribute("aria-expanded", open);
  if (open) { menu.hidden = false; gsap.fromTo(".menu__panel", { xPercent: -100 }, { xPercent: 0, duration: .7, ease: "power3.out" }); gsap.fromTo(".menu__panel a", { yPercent: 130 }, { yPercent: 0, duration: .45, ease: "power3.out", stagger: .03, delay: .15 }); gsap.fromTo(menu, { opacity: 0 }, { opacity: 1, duration: .35 }); lenis?.stop(); }
  else { gsap.to(".menu__panel a", { yPercent: 130, duration: .4, ease: "power3.in" }); gsap.to(".menu__panel", { xPercent: -100, duration: .6, ease: "power3.inOut", onComplete: () => { menu.hidden = true; } }); lenis?.start(); } };
mb.addEventListener("click", () => openMenu(mb.getAttribute("aria-expanded") !== "true"));
$(".menu__close").addEventListener("click", () => openMenu(false));
menu.addEventListener("click", (e) => { if (e.target === menu || e.target.closest("a")) openMenu(false); });
addEventListener("keydown", (e) => { if (e.key === "Escape" && !menu.hidden) openMenu(false); });
$$('a[href^="#"]').forEach((a) => a.addEventListener("click", (e) => { const t = $(a.getAttribute("href")); if (t && lenis) { e.preventDefault(); lenis.scrollTo(t, { duration: 1.4 }); } }));
if (reduce) { $(".loader")?.remove(); throw "reduced motion: static page"; }

const splits = $$("[data-split]").map((el) => { const s = SplitText.create(el, { type: "lines,words", linesClass: "split-line", mask: "lines" }); gsap.set(s.words, { yPercent: 100, autoAlpha: 0 }); return { el, s }; });
const reveal = ({ s }, delay = 0) => gsap.to(s.words, { yPercent: 0, autoAlpha: 1, duration: .5, ease: "power3.out", stagger: .015, delay });
splits.filter(({ el }) => !el.closest(".hero")).forEach((x) => ScrollTrigger.create({ trigger: x.el, start: "top 90%", once: true, onEnter: () => reveal(x) }));
const hero = gsap.timeline({ paused: true })
  .from(".nav", { autoAlpha: 0, y: -10, duration: .45, ease: "power2.out" })
  .add(() => splits.filter(({ el }) => el.closest(".hero")).forEach((x, i) => reveal(x, i * .35)), "<.1")
  .fromTo(".hero__rule", { scaleX: 0 }, { scaleX: 1, duration: 2, ease: "power4.out" }, "<.2")
  .from([".hero__cap", ".hero__pill"], { autoAlpha: 0, duration: .45, ease: "power2.out", stagger: .15 }, "<.5")
  .from(".hero__card", { autoAlpha: 0, y: 40, rotate: 2, duration: 1.2, ease: "power3.out" }, "<");
gsap.to(".hero__card", { rotate: -1, y: -8, duration: 4, ease: "sine.inOut", yoyo: true, repeat: -1 });
if (document.documentElement.classList.contains("no-intro") || !$(".loader")) { $(".loader")?.remove(); hero.play(); }
else {
  try { sessionStorage.setItem("vamsha-intro", "1"); } catch {}
  lenis?.stop(); const fr = [".f1", ".f2", ".f3", ".f4"];
  gsap.timeline({ onComplete: () => { $(".loader").remove(); lenis?.start(); } })
    .to(fr, { width: 69, height: 69, duration: 1.4, ease: "expo.out", stagger: .07 }, .2)
    .to(".loader__mark", { opacity: 1, duration: .4 }, .6).to(".loader__mark", { opacity: 0, duration: .4 }, 1.5)
    .to(".loader", { backgroundColor: "transparent", duration: .01 }, 1.9)
    .to(fr, { width: "100vw", height: "100vh", duration: .7, ease: "power3.inOut", stagger: { each: .04, from: "end" } }, 2.0)
    .to(fr, { autoAlpha: 0, duration: .25 }, 2.55).add(() => hero.play(), 2.5);
}
if (!phone) {
  const stair = (sel, trigger, start, end) => { const cells = $$(sel); const tl = gsap.timeline({ scrollTrigger: { trigger, start, end, scrub: .8 } });
    cells.forEach((c, i) => tl.to(c, { scaleY: 1, duration: .56, ease: "none" }, (i % 5) * .12 + Math.floor(i / 5) * .3)); };
  stair(".wipe:not(.wipe--foot) i", ".hero", "top+=10% top", "bottom top");
  stair(".wipe--foot i", ".invite", "top+=55% top", "bottom bottom");
  gsap.from(".v2list li", { autoAlpha: 0, y: 24, duration: .5, ease: "power2.out", stagger: .08, scrollTrigger: { trigger: ".v2list", start: "top 80%" } });
  gsap.from(".stats li", { autoAlpha: 0, y: 20, duration: .45, ease: "power2.out", stagger: .1, scrollTrigger: { trigger: ".stats", start: "top 85%" } });
}
gsap.to(".invite__h", { color: "var(--paper)", scale: 1.04, ease: "none", scrollTrigger: { trigger: ".invite", start: "top top", end: "center center", scrub: .8 } });
