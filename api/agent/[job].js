// Vercel function: POST /api/agent/:job. Runs one Lyzr agent on the server, so the Lyzr key never reaches the
// browser. Without a key it runs the labelled local fallback. Same behaviour as server.mjs.
import { lyzrConfig, runAgent, AGENTS } from "../../core/agents.mjs";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  const job = String(req.query.job || "");
  if (!AGENTS[job]) return res.status(404).json({ error: "no such agent" });
  try {
    const b = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
    res.status(200).json(await runAgent(job, b.input, { lyzr: lyzrConfig(), caseId: String(b.caseId || "case").slice(0, 60) }));
  } catch (e) { res.status(500).json({ error: e.message }); }
}
