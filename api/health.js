// Vercel function: GET /api/health. Tells the desk whether Lyzr is configured (LYZR_API_KEY + LYZR_AGENT_IDS in
// the Vercel project's Environment Variables). Same answer as server.mjs.
import { lyzrConfig, AGENTS } from "../core/agents.mjs";

export default function handler(req, res) {
  const lyzr = lyzrConfig();
  res.status(200).json({ ok: true, agents: lyzr ? "lyzr" : "local", runtime: lyzr ? "server · Lyzr agents" : "server · local agents (no Lyzr key)",
    lyzrAgents: Object.values(AGENTS).map((a) => a.lyzrName) });
}
