// Creates one extra Lyzr manager agent, "vamsha-orchestrator", with Vamsha's other 11 agents attached as managed
// agents, so the orchestration can be seen and run inside Lyzr Agent Studio. The desk does not use it: it keeps
// calling each agent itself so code gates sit between every step. Usage: node scripts/lyzr-orchestrator.mjs
// (reads LYZR_API_KEY and LYZR_AGENT_IDS from .env; prints the new agent id; re-running creates another one).
import { AGENTS } from "../core/agents.mjs";
try { process.loadEnvFile(".env"); } catch {}
const key = process.env.LYZR_API_KEY, ids = JSON.parse(process.env.LYZR_AGENT_IDS || "{}");
const base = process.env.LYZR_BASE || "https://agent-prod.studio.lyzr.ai";
if (!key || !Object.keys(ids).length) { console.error("Set LYZR_API_KEY and LYZR_AGENT_IDS in .env first."); process.exit(1); }
const WHEN = {
  intake: "Use first, when the family's spoken account needs turning into a draft family list and open questions.",
  reader: "Use when OCR lines from a land paper need each field (owner, survey number, extent) found and copied exactly.",
  skeptic: "Use after a paper is read, to list what the operator must check before trusting it.",
  will_checker: "Use only when there is a will: signature, witnesses, registration, bequests.",
  records: "Use to decide which official records (RTC, mutation extract, EC, court cases) to fetch and what is missing.",
  law_router: "Use to explain the case's triage colour (ready / fix / stop) with the law sections given.",
  planner: "Use to list the next practical steps for the operator and family, in order.",
  consent: "Use when heirs must sign: drafts a short private Kannada and English note to each.",
  explainer: "Use to tell the family in simple Kannada and English what is still open.",
  tracker: "Use after filing, when a rejection reason must be read and fixes suggested.",
  lender_writer: "Use only when a bank or lender needs a short plain summary of the case facts.",
};
const managed = Object.entries(WHEN).filter(([j]) => ids[j]).map(([j, u]) => ({ id: ids[j], name: AGENTS[j].lyzrName, usage_description: u }));
const body = { name: "vamsha-orchestrator", description: "Manager agent for one Vamsha inheritance case: routes work to the 11 Vamsha agents in order.",
  agent_role: "Case orchestrator for a Karnataka land inheritance (pauti) case at a JanAI Café desk",
  agent_goal: "Move one case forward by handing each piece of work to the right Vamsha agent, in a sensible order, and summarising what each returned.",
  agent_instructions: "You coordinate Vamsha's agents for one case. Read the case the operator gives you, decide which agents are needed and in what order (usually: intake, reader, skeptic, will-checker only if there is a will, records, law-router, planner, consent-coordinator, explainer; tracker and lender-file-writer only after filing). Only call an agent when its input is in the case: no OCR lines means no reader, no will means no will-checker, nothing filed means no tracker. Call every agent the case does support (for a death with no will that is at least intake, records, law-router, planner, consent-coordinator and explainer), one after another, passing each the facts it needs. Never stop to ask the operator a question mid-way; collect missing items and list them at the end. Then reply with a short numbered list: which agent you used, why, and the key thing it returned; finish with 'Still needed:' and the missing items. You never approve, clear or decide anything: every result goes to code checks and then a person. Never invent facts, names or numbers that are not in the case. If something is missing, say what to ask for.",
  provider_id: "OpenAI", model: "gpt-4o-mini", llm_credential_id: "lyzr_openai", temperature: 0, top_p: 1, features: [], tools: [], managed_agents: managed };
const res = await fetch(`${base}/v3/agents/`, { method: "POST", headers: { "x-api-key": key, "content-type": "application/json" }, body: JSON.stringify(body) });
const j = await res.json().catch(() => ({}));
if (!res.ok) { console.error(`HTTP ${res.status} ${JSON.stringify(j).slice(0, 400)}`); process.exit(1); }
const id = j.agent_id || j._id || j.id; console.log(`vamsha-orchestrator -> ${id} (${managed.length} managed agents)`);
const back = await (await fetch(`${base}/v3/agents/${id}`, { headers: { "x-api-key": key } })).json();
console.log(`read back: ${back.managed_agents?.length ?? 0} managed agents: ${(back.managed_agents || []).map((m) => m.name).join(", ")}`);
