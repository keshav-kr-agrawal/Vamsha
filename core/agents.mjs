// Vamsha's four Lyzr agents. They read, doubt, list and explain. None of them can approve, clear or decide:
// every output goes through code gates (core/case.mjs) and then to a person. An agent can make a case
// STRICTER (mark a field for human reading, add a flag); it can never make it looser.
// With LYZR_API_KEY + LYZR_AGENT_IDS on the server, each job runs on its Lyzr agent (scripts/lyzr-provision.mjs).
// Without them a labelled local fallback runs and every log entry says which one ran.

export const AGENTS = {
  reader: { lyzrName: "vamsha-reader", role: "Second reader of Karnataka land papers",
    goal: "Read OCR lines from a land paper and say which line holds each field, copying the value exactly.",
    instructions: "You get numbered OCR lines from one paper (Kannada and English) and the list of fields to find. Return JSON only: {\"fields\":[{\"key\":\"...\",\"line\":n,\"value\":\"...\"}]}. Copy values exactly as they appear on that line. Where a line prints Kannada and English as \"ಕನ್ನಡ / English\", return only the English part after the slash. If a value looks misread (digits inside a name, broken letters, old Kannada letters), return \"value\": null for it. Never guess, never fill in a value from elsewhere, never compute anything." },
  skeptic: { lyzrName: "vamsha-skeptic", role: "Fraud-aware reviewer's assistant",
    goal: "List the few things a careful operator should check on this paper before trusting it.",
    instructions: "You get a paper's type and the fields people have approved. Return JSON only: {\"checks\":[{\"title\":\"...\",\"why\":\"...\"}]} with at most 3 checks, in plain English, specific to this paper (for example: compare the owner's name with the official copy; look for signs the page was edited; check the seal). You can only raise checks. Never say a paper is genuine or fake, never clear anything." },
  will_checker: { lyzrName: "vamsha-will-checker", role: "Will checklist assistant",
    goal: "From a will's OCR lines, list what the operator must look at: signature, witnesses, registration, bequests as written.",
    instructions: "Return JSON only: {\"witnesses\":[names as written], \"registration\":\"as written or null\", \"bequests\":[\"as written\"], \"notes\":[\"...\"]}. Copy text exactly. Never compute or adjust shares, never say the will is valid or invalid, never mark a checklist item." },
  explainer: { lyzrName: "vamsha-explainer", role: "Explains the open flags to the family",
    goal: "Explain, in simple Kannada and English, what is still open on the family's case and what they need to bring or do.",
    instructions: "You get the list of open flags. Return JSON only: {\"kn\":\"...\",\"en\":\"...\"}, at most 5 short sentences each. Use only the facts in the flags; add nothing, promise nothing, and say the operator will confirm. Never say the land is theirs or that the case is approved." },
};

export function lyzrConfig(env = (typeof process !== "undefined" ? process.env : {})) {
  const key = env.LYZR_API_KEY; if (!key) return null;
  let ids = {}; try { ids = JSON.parse(env.LYZR_AGENT_IDS || "{}"); } catch {}
  return { key, ids, base: env.LYZR_BASE || "https://agent-prod.studio.lyzr.ai", userId: env.LYZR_USER_ID || "vamsha-desk" };
}

async function lyzrChat(cfg, job, sessionId, message, { timeoutMs = 30000 } = {}) {
  const id = cfg.ids[job]; if (!id) throw new Error(`no Lyzr agent id for ${job}`);
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    // Lyzr Agent API: POST /v3/inference/chat/ with agent_id and a session per case (memory per case).
    const res = await fetch(`${cfg.base}/v3/inference/chat/`, { method: "POST", signal: ctl.signal,
      headers: { "x-api-key": cfg.key, "content-type": "application/json" },
      body: JSON.stringify({ agent_id: id, user_id: cfg.userId, session_id: `${id}-${sessionId}`, message }) });
    if (!res.ok) throw new Error(`Lyzr ${job} HTTP ${res.status}`);
    const j = await res.json();
    return typeof j === "string" ? j : j.response ?? j.message ?? j.output ?? JSON.stringify(j);
  } finally { clearTimeout(t); }
}
const jsonOf = (s) => { const m = String(s).match(/\{[\s\S]*\}/); return JSON.parse(m ? m[0] : s); };

// Runs one job. Returns { out, component, fallback }.
export async function runAgent(job, input, ctx = {}) {
  const cfg = ctx.lyzr; let err = null;
  if (cfg && cfg.ids[job]) {
    try {
      const raw = await lyzrChat(cfg, job, ctx.caseId || "case", PROMPT[job](input));
      return { out: SANITISE[job](jsonOf(raw), input), component: `Lyzr agent ${AGENTS[job].lyzrName}`, fallback: false };
    } catch (e) { err = e.message; }
  }
  return { out: LOCAL[job](input), component: err ? `local fallback (${AGENTS[job].lyzrName} failed: ${err})` : `local ${AGENTS[job].lyzrName} (no Lyzr key)`, fallback: true };
}

const numbered = (lines) => lines.map((l) => `${l.i}: ${l.text}`).join("\n");
const PROMPT = {
  reader: ({ kind, lines, keys }) => `Paper type: ${kind}\nFields to find: ${keys.join(", ")}\nOCR lines:\n${numbered(lines)}`,
  skeptic: ({ kind, fields }) => `Paper type: ${kind}\nApproved fields: ${JSON.stringify(fields)}`,
  will_checker: ({ lines }) => `Will OCR lines:\n${numbered(lines)}`,
  explainer: ({ flags }) => `Open flags:\n${flags.map((f) => `- ${f.title}: ${f.fix}`).join("\n")}`,
};
// Model output is data. It is trimmed to the shape and size we accept before anything sees it.
const str = (s, n = 300) => typeof s === "string" ? s.slice(0, n) : null;
const SANITISE = {
  reader: (j) => ({ fields: (j.fields || []).slice(0, 40).map((f) => ({ key: str(f.key, 40), line: +f.line || null, value: f.value == null ? null : str(f.value, 120) })).filter((f) => f.key) }),
  skeptic: (j) => ({ checks: (j.checks || []).slice(0, 3).map((c) => ({ title: str(c.title, 120), why: str(c.why, 300) })).filter((c) => c.title) }),
  will_checker: (j) => ({ witnesses: (j.witnesses || []).slice(0, 6).map((w) => str(w, 80)), registration: str(j.registration, 160), bequests: (j.bequests || []).slice(0, 10).map((b) => str(b, 160)), notes: (j.notes || []).slice(0, 4).map((n) => str(n, 200)) }),
  explainer: (j) => ({ kn: str(j.kn, 1200), en: str(j.en, 1200) }),
};

// ---------- local fallbacks (deterministic) ----------
const LOCAL = {
  // The local second reader agrees with the OCR suggestions as they are (no extra opinion).
  reader: () => ({ fields: [] }),
  skeptic: ({ kind }) => ({ checks: ({
    rtc: [{ title: "Hold the family's RTC next to the official copy", why: "Owner, extent and survey number must be the same on both; a printed or photographed RTC can be edited." }],
    will: [{ title: "Look at the original will, not only the photo", why: "Ink signatures, the stamp paper and the witnesses' signatures can only be judged on the original." }],
    death: [{ title: "Check the death certificate's registration number on the issuing authority's records", why: "A certificate can be printed; its registration number is what the authority can confirm." }],
  })[kind] || [] }),
  will_checker: ({ lines }) => ({
    witnesses: lines.filter((l) => /^Witness/i.test(l.text)).map((l) => l.text.split(":").slice(1).join(":").trim()),
    registration: (lines.find((l) => /^Registration/i.test(l.text))?.text.split(":").slice(1).join(":").trim()) || null,
    bequests: lines.filter((l) => /^Bequest/i.test(l.text)).map((l) => l.text.split(":").slice(1).join(":").trim()),
    notes: [] }),
  explainer: ({ flags }) => ({
    en: flags.length ? `Your papers are not cleared yet. ${flags.length} thing${flags.length === 1 ? " is" : "s are"} still open. First: ${flags[0].title}. The operator will tell you what to bring.` : "The operator has checked your papers. They will tell you the next step at the Nada Kacheri.",
    kn: flags.length ? `ನಿಮ್ಮ ದಾಖಲೆಗಳ ಪರಿಶೀಲನೆ ಇನ್ನೂ ಮುಗಿದಿಲ್ಲ. ${flags.length} ವಿಷಯಗಳು ಬಾಕಿ ಇವೆ. ಏನು ತರಬೇಕು ಎಂದು ಆಪರೇಟರ್ ತಿಳಿಸುತ್ತಾರೆ.` : "ಆಪರೇಟರ್ ನಿಮ್ಮ ದಾಖಲೆಗಳನ್ನು ಪರಿಶೀಲಿಸಿದ್ದಾರೆ. ನಾಡಕಚೇರಿಯಲ್ಲಿ ಮುಂದಿನ ಹಂತವನ್ನು ಅವರು ತಿಳಿಸುತ್ತಾರೆ." }),
};
