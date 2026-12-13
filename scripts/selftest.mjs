import { selfTest } from "../core/selftest.mjs";
import { lyzrConfig } from "../core/agents.mjs";
const r = await selfTest({ lyzr: lyzrConfig() });
for (const [k, side] of [["GOOD", r.good], ["BAD", r.bad]]) { console.log(`\n${k} ${side.caseId} -> ${side.outcome}`); for (const h of [...side.hops, ...(side.journey || [])]) console.log(`  ${h.stage.padEnd(11)} ${h.component.padEnd(52)} ${h.summary}`); }
console.log(""); for (const c of r.checks) console.log(`${c.pass ? "PASS" : "FAIL"}  ${c.name}`);
console.log(`\nSELF-TEST ${r.pass ? "PASS" : "FAIL"} in ${r.seconds}s`); process.exit(r.pass ? 0 : 1);
