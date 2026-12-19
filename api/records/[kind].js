// Vercel function: POST /api/records/:kind. One public-record fetch for one case, stamped with time and SHA-256;
// any failure reads UNKNOWN. Same code as server.mjs. (The one-request-per-case guard is per function instance.)
import { fetchRecord, SOURCES } from "../../core/records.mjs";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  const kind = String(req.query.kind || "");
  if (!SOURCES[kind]) return res.status(404).json({ error: "no such source" });
  try {
    const b = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
    const caseId = String(b.caseId || "").slice(0, 60); if (!caseId) return res.status(400).json({ error: "caseId needed" });
    res.status(200).json(await fetchRecord(caseId, kind, b.query || {}));
  } catch (e) { res.status(500).json({ error: e.message }); }
}
