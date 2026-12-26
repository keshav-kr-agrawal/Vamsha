// The story's motion: each chapter's words rise once, its picture settles as you scroll. Without this file the page still reads.
document.documentElement.classList.add("js");
const chapters = [...document.querySelectorAll("[data-ch]")], still = matchMedia("(prefers-reduced-motion: reduce)");
const seen = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) e.target.querySelector(".txt").classList.add("in"); }), { threshold: 0.2 });
chapters.forEach((c) => seen.observe(c));
let due = false;
function frame() {
  due = false; const h = innerHeight, max = document.documentElement.scrollHeight - h; document.getElementById("bar").style.scale = `${max > 0 ? scrollY / max : 0} 1`; if (still.matches) return;
  for (const c of chapters) { const r = c.getBoundingClientRect(); if (r.bottom < 0 || r.top > h) continue; const p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - h))); c.querySelector(".bg").style.scale = 1.1 - p * 0.1; }
}
addEventListener("scroll", () => { if (!due) { due = true; requestAnimationFrame(frame); } }, { passive: true }); addEventListener("resize", frame); frame();
