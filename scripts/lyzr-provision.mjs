// Creates Vamsha's four Lyzr agents (reader, skeptic, will-checker, explainer) and prints LYZR_AGENT_IDS.
// Usage: LYZR_API_KEY=... node scripts/lyzr-provision.mjs [provider model, default gpt-4o-mini]
// Then set LYZR_API_KEY and LYZR_AGENT_IDS on the server (never commit them) and open /api/health.
import { AGENTS } from "../core/agents.mjs";
const key = process.env.LYZR_API_KEY; if (!key) { console.error("Set LYZR_API_KEY first."); process.exit(1); }
const base = process.env.LYZR_BASE || "https://agent-prod.studio.lyzr.ai";
const model = process.argv[2] || process.env.LYZR_MODEL || "gpt-4o-mini";
const ids = {};
// LYZR_ONLY=manager,intake,... creates only those (the four v2 agents already exist; see HANDOFF).
const only = (process.env.LYZR_ONLY || "").split(",").map((x) => x.trim()).filter(Boolean);
for (const [job, a] of Object.entries(AGENTS)) {
  if (only.length && !only.includes(job)) continue;
  const res = await fetch(`${base}/v3/agents/`, { method: "POST", headers: { "x-api-key": key, "content-type": "application/json" },
    body: JSON.stringify({ name: a.lyzrName + (process.env.LYZR_NAME_SUFFIX ?? "-v2"), description: a.goal, agent_role: a.role, agent_goal: a.goal, agent_instructions: a.instructions,
      provider_id: "OpenAI", model, temperature: 0, top_p: 1, llm_credential_id: "lyzr_openai", features: [], tools: [] }) });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) { console.error(`${a.lyzrName}: HTTP ${res.status} ${JSON.stringify(j).slice(0, 400)}`); process.exit(1); }
  ids[job] = j.agent_id || j._id || j.id; console.log(`${a.lyzrName} -> ${ids[job]}`);
}
console.log(`\nSet this on the server (never commit it):\nLYZR_AGENT_IDS='${JSON.stringify(ids)}'`);
console.log("In Agent Studio, turn on Responsible AI (PII redaction) for each agent. Check with: curl localhost:8080/api/health");
