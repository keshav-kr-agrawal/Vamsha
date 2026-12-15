// One command, no installs: runs the real stage code on an in-memory bus and prints every message between stages.
// Usage: node scripts/local.mjs [clean|shares|heir|name|survey|consent|duplicate|ambiguous|torn|all]
import { showcase, SHOWCASE } from "../core/fixtures.mjs";
import { runCase } from "../core/pipeline.mjs";
import { followCase } from "../core/journey.mjs";
import { lyzrConfig } from "../core/agents.mjs";
import { fmtExtent } from "../core/text.mjs";

const C = { dim: "\x1b[2m", b: "\x1b[1m", g: "\x1b[32m", r: "\x1b[31m", y: "\x1b[33m", x: "\x1b[0m" };
const which = process.argv[2] || "all";
const keys = which === "all" ? SHOWCASE.map((s) => s.key) : [which];
const lyzr = lyzrConfig();
console.log(`${C.b}Vamsha local mode${C.x} ${C.dim}(synthetic records; agents: ${lyzr ? "Lyzr" : "local fallback, no LYZR_API_KEY set"})${C.x}`);
for (const k of keys) {
  const c = showcase(k);
  console.log(`\n${C.b}━━ ${c.label} ━━${C.x}  ${c.id} · ${c.title}`);
  console.log(`${C.dim}RTC line 9: ${c.docs.rtc[8]}${C.x}`);
  const st = await runCase(c, { lyzr, onHop: (h) => console.log(`  ${C.y}→ ${h.stage.padEnd(10)}${C.x} ${C.dim}[${h.component}]${C.x} ${h.summary}  ${C.dim}${h.ms} ms${C.x}`) });
  for (const ch of st.verdict.checks) console.log(`     ${ch.status === "pass" ? C.g + "✓" : ch.status === "fail" ? C.r + "✗" : C.y + "■"}${C.x} ${ch.name}: ${C.dim}${ch.evidence}${C.x}`);
  if (st.outcome === "ready") {
    console.log(`  ${C.g}${C.b}READY${C.x} heir tree: ${st.verdict.shares.map((s) => `${s.name} ${s.share}`).join(", ")} · lender file ${st.lenderFile.bytes} bytes · value Rs ${(st.value.low / 1e5).toFixed(1)}-${(st.value.high / 1e5).toFixed(1)} lakh (${st.value.confidence}, illustrative)`);
    const j = await followCase(st, { lyzr });
    for (const e of j.events) console.log(`  ${C.dim}day ${String(e.day).padStart(2)}${C.x} [${e.who}] ${e.what}`);
  } else if (st.outcome === "incomplete") {
    console.log(`  ${C.y}${C.b}INCOMPLETE${C.x} never sent to a lender. Generate ${st.certifiedCopyApp?.section || "s.57"} certified-copy application (${st.certifiedCopyApp?.fields?.documentNumber || ""})`);
  } else console.log(`  ${st.outcome === "stopped" ? C.y : C.r}${C.b}${st.outcome.toUpperCase()}${C.x} nothing sent to a lender. Next step: ${st.plan.steps[0].title}`);
  console.log(`  ${C.dim}checked in ${st.clockMs} ms${C.x}`);
}
