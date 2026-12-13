// Creates Vamsha's six Lyzr agents through the Lyzr Agent API and prints the LYZR_AGENT_IDS value to set.
// Usage: LYZR_API_KEY=... node scripts/lyzr-provision.mjs [provider=gpt-4o-mini]
// Docs: https://docs.lyzr.ai/enterprise/get-started/quickstart.md (POST /v3/agent, x-api-key)
import { AGENTS } from "../core/agents.mjs";
const key = process.env.LYZR_API_KEY; if (!key) { console.error("Set LYZR_API_KEY first."); process.exit(1); }
const base = process.env.LYZR_BASE || "https://agent-prod.studio.lyzr.ai";
const provider = process.argv[2] || process.env.LYZR_PROVIDER || "gpt-4o-mini";
const ids = {};
for (const [job, a] of Object.entries(AGENTS)) {
  const res = await fetch(`${base}/v3/agent`, { method: "POST", headers: { "x-api-key": key, "content-type": "application/json" },
    body: JSON.stringify({ name: a.lyzrName, provider, role: a.role, goal: a.goal, instructions: a.instructions }) });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) { console.error(`${a.lyzrName}: HTTP ${res.status} ${JSON.stringify(j).slice(0, 300)}`); process.exit(1); }
  ids[job] = j.agent_id || j._id || j.id; console.log(`${a.lyzrName} -> ${ids[job]}`);
}
console.log(`\nSet this (never commit it):\nLYZR_AGENT_IDS='${JSON.stringify(ids)}'`);
console.log("Then in Agent Studio, enable on each agent: Memory, Responsible AI (PII redaction) and Structured Output; add vamsha-manager as a Manager Agent over the six if you want Studio-side orchestration.");
