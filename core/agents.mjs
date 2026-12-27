// Vamsha's four Lyzr agents. They read, doubt, list and explain. None of them can approve, clear or decide:
// every output goes through code gates (core/case.mjs) and then to a person. An agent can make a case
// STRICTER (mark a field for human reading, add a flag); it can never make it looser.
// With LYZR_API_KEY + LYZR_AGENT_IDS on the server, each job runs on its Lyzr agent (scripts/lyzr-provision.mjs).
// Without them a labelled local fallback runs and every log entry says which one ran.
import { redact } from "./redact.mjs";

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

// The plan's Case Manager and its sub-agents (docs/winning-plan.md §5). Same contract: JSON out, advice only,
// code gates in core/manager.mjs between every hop. The four agents above are Reader-B (reader), Skeptic,
// the will checker and the explainer.
Object.assign(AGENTS, {
  manager: { lyzrName: "vamsha-case-manager", role: "Case manager for one inheritance case",
    goal: "Pick the next sub-agent to run for this case from the allowed list, and say why in one line.",
    instructions: "You get a case summary (triage colour, open findings, what has run) and the list of allowed next hops. Return JSON only: {\"next\":\"<one of the allowed hops or done>\",\"why\":\"...\"}. Choose only from the allowed list. You cannot approve, clear, file or decide anything; a person does." },
  intake: { lyzrName: "vamsha-intake", role: "Intake assistant",
    goal: "Turn what the family said (transcribed speech) into a draft family list and the questions still to ask.",
    instructions: "You get a transcript in Kannada or English. Return JSON only: {\"heirs\":[{\"rel\":\"Wife|Husband|Son|Daughter|Mother|Father|Other\",\"name\":\"as said\"}],\"ask\":[\"question still to ask\"]}. Copy names as said. Never invent a person. Always add a question about daughters if none were named. This is a draft for the operator, not a fact." },
  records: { lyzrName: "vamsha-records", role: "Records planner",
    goal: "Say which official records to fetch for this case and what is still missing.",
    instructions: "You get the case summary. Return JSON only: {\"fetch\":[\"rtc|mutation|rccms|mutationStatus|epouti\"],\"missing\":[\"...\"]}. You do not fetch anything and cannot mark a record as checked." },
  law_router: { lyzrName: "vamsha-law-router", role: "Explains the triage colour",
    goal: "Explain the triage colour and its rules to the family in simple Kannada and English, citing the sections given.",
    instructions: "You get the colour and the findings with their law sections. Return JSON only: {\"kn\":\"...\",\"en\":\"...\"}, at most 5 short sentences each. Use only the colour and sections given. Never change the colour, never predict the officer's decision, never say approved." },
  planner: { lyzrName: "vamsha-planner", role: "Next-steps planner",
    goal: "List the next practical steps for the operator and the family, in order.",
    instructions: "You get the triage colour and findings. Return JSON only: {\"steps\":[\"...\"]} with at most 6 steps. If the colour is not GREEN, do not include filing. Never mention shares." },
  consent: { lyzrName: "vamsha-consent-coordinator", role: "Consent coordinator",
    goal: "Draft a short, private Kannada and English message to each heir who must sign, explaining what they are signing.",
    instructions: "You get the heirs who must sign. Return JSON only: {\"messages\":[{\"name\":\"...\",\"kn\":\"...\",\"en\":\"...\"}]}. Say that signing is their free choice, that a daughter has the same right as a son, and that giving up a share needs a registered deed. Never say anyone has signed." },
  tracker: { lyzrName: "vamsha-tracker", role: "Rejection reader",
    goal: "Read a rejection reason and suggest extra steps to fix it.",
    instructions: "You get the rejection reason and the desk's fix plan. Return JSON only: {\"extra\":[\"...\"]} with at most 3 extra steps. Do not remove or contradict the desk's steps." },
  lender_writer: { lyzrName: "vamsha-lender-file-writer", role: "Lender file writer",
    goal: "Write a short plain summary for a lender from the facts given.",
    instructions: "You get the facts of the file (RTC as of a time, heirs on record, value range with its sample size). Return JSON only: {\"summary\":\"...\"} in at most 4 sentences. Use only numbers given. Never say clear title, approved, guaranteed or price." },
});

export function lyzrConfig(env = (typeof process !== "undefined" ? process.env : {})) {
  const key = env.LYZR_API_KEY; if (!key) return null;
  let ids = {}; try { ids = JSON.parse(env.LYZR_AGENT_IDS || "{}"); } catch {}
  return { key, ids, base: env.LYZR_BASE || "https://agent-prod.studio.lyzr.ai", userId: env.LYZR_USER_ID || "vamsha-desk",
    maxCalls: Number(env.LYZR_MAX_CALLS ?? 40), used: 0, cacheFile: env.LYZR_CACHE ?? ".lyzr-cache.json" };
}

// Lyzr credits are limited: each live reply is cached on disk by (agent, prompt), so a repeat run costs nothing,
// and a per-process cap (LYZR_MAX_CALLS, default 40) stops a loop from draining the account. Set LYZR_CACHE="" to turn the cache off.
let _cache = null;
async function cacheOf(cfg) {
  if (_cache || !cfg.cacheFile) return _cache || {};
  try { const fs = await import("node:fs"); _cache = JSON.parse(fs.readFileSync(cfg.cacheFile, "utf8")); } catch { _cache = {}; }
  return _cache;
}
async function lyzrChat(cfg, job, sessionId, raw, opts) {
  const r = redact(raw); const message = r.text; // identifiers never leave this machine (core/redact.mjs)
  if (r.removed) console.log(`[lyzr] ${job}: removed ${Object.entries(r.counts).filter(([, n]) => n).map(([k, n]) => `${n} ${k}`).join(", ")} before sending`);
  const c = await cacheOf(cfg); const k = job + "|" + sessionId + "|" + message; // per case, so erasure can find it
  if (c[k] !== undefined) return c[k];
  if (cfg.used >= cfg.maxCalls) throw new Error(`Lyzr call cap reached (${cfg.maxCalls}); raise LYZR_MAX_CALLS`);
  cfg.used++; console.log(`[lyzr] live call ${cfg.used}/${cfg.maxCalls}: ${job}`);
  const text = await lyzrLive(cfg, job, sessionId, message, opts);
  if (cfg.cacheFile) { c[k] = text; try { const fs = await import("node:fs"); fs.writeFileSync(cfg.cacheFile, JSON.stringify(c, null, 1)); } catch {} }
  return text;
}
// Erasure (DPDP Act s.8(7)(b): processors erase too). Drops this case's cached replies here, and names the Lyzr
// sessions that hold its chat history, which a person deletes in Agent Studio (no delete API is used here).
export async function forgetCase(cfg, caseId) {
  if (!cfg) return { cacheEntries: 0, lyzrSessions: [] };
  const c = await cacheOf(cfg); let n = 0;
  for (const k of Object.keys(c)) if (k.split("|")[1] === caseId) { delete c[k]; n++; }
  if (n && cfg.cacheFile) { try { const fs = await import("node:fs"); fs.writeFileSync(cfg.cacheFile, JSON.stringify(c, null, 1)); } catch {} }
  return { cacheEntries: n, lyzrSessions: Object.values(cfg.ids).map((id) => `${id}-${caseId}`) };
}
async function lyzrLive(cfg, job, sessionId, message, { timeoutMs = 30000 } = {}) {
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

const numbered = (lines) => lines.map((l, k) => typeof l === "string" ? `${k + 1}: ${l}` : `${l.i}: ${l.text}`).join("\n");
const PROMPT = {
  reader: ({ kind, lines, keys }) => `Paper type: ${kind}\nFields to find: ${keys.join(", ")}\nLabels may be printed in Kannada only: ಮಾಲೀಕರ ಹೆಸರು / ಸ್ವಾಮಿಯ ಹೆಸರು / ಖಾತೆದಾರರು = owner; ಸರ್ವೆ ನಂ. / ಸರ್ವೇ ಸಂಖ್ಯೆ = survey number; ಗ್ರಾಮ / ಗ್ರಾಮದ ಹೆಸರು = village; ವಿಸ್ತೀರ್ಣ = extent. A table row under a header line gives its values in the header's column order. Copy the Kannada value as written.\nOCR lines:\n${numbered(lines)}`,
  skeptic: ({ kind, fields }) => `Paper type: ${kind}\nApproved fields: ${JSON.stringify(fields)}`,
  will_checker: ({ lines }) => `Will OCR lines:\n${numbered(lines)}`,
  explainer: ({ flags }) => `Open flags:\n${flags.map((f) => `- ${f.title}: ${f.fix}`).join("\n")}`,
  manager: ({ summary, allowed }) => `Case: ${JSON.stringify(summary)}\nAllowed next hops: ${allowed.join(", ")}, done`,
  intake: ({ transcript }) => `Transcript:\n${transcript}`,
  records: ({ summary }) => `Case: ${JSON.stringify(summary)}`,
  law_router: ({ colour, findings }) => `Colour: ${colour}\nFindings:\n${findings.map((f) => `- ${f.title} (${f.law.join("; ")})`).join("\n")}`,
  planner: ({ colour, findings }) => `Colour: ${colour}\nFindings:\n${findings.map((f) => `- ${f.title}: ${f.next}`).join("\n")}`,
  consent: ({ heirs }) => `Heirs who must sign:\n${heirs.map((h) => `- ${h.name} (${h.rel})`).join("\n")}`,
  tracker: ({ reason, plan }) => `Rejection reason: ${reason}\nDesk fix plan:\n${plan.map((x) => `- ${x}`).join("\n")}`,
  lender_writer: ({ facts }) => `Facts:\n${JSON.stringify(facts)}`,
};
// Model output is data. It is trimmed to the shape and size we accept before anything sees it.
const str = (s, n = 300) => typeof s === "string" ? s.slice(0, n) : null;
const SANITISE = {
  reader: (j) => ({ fields: (j.fields || []).slice(0, 40).map((f) => ({ key: str(f.key, 40), line: +f.line || null, value: f.value == null ? null : str(f.value, 120) })).filter((f) => f.key) }),
  skeptic: (j) => ({ checks: (j.checks || []).slice(0, 3).map((c) => ({ title: str(c.title, 120), why: str(c.why, 300) })).filter((c) => c.title) }),
  will_checker: (j) => ({ witnesses: (j.witnesses || []).slice(0, 6).map((w) => str(w, 80)), registration: str(j.registration, 160), bequests: (j.bequests || []).slice(0, 10).map((b) => str(b, 160)), notes: (j.notes || []).slice(0, 4).map((n) => str(n, 200)) }),
  explainer: (j) => ({ kn: str(j.kn, 1200), en: str(j.en, 1200) }),
  manager: (j) => ({ next: str(j.next, 30), why: str(j.why, 200) }),
  intake: (j) => ({ heirs: (j.heirs || []).slice(0, 20).map((h) => ({ rel: str(h.rel, 20) || "Other", name: str(h.name, 80) })).filter((h) => h.name), ask: (j.ask || []).slice(0, 6).map((a) => str(a, 200)).filter(Boolean) }),
  records: (j) => ({ fetch: (j.fetch || []).slice(0, 5).map((k) => str(k, 20)).filter(Boolean), missing: (j.missing || []).slice(0, 6).map((m) => str(m, 200)).filter(Boolean) }),
  law_router: (j) => ({ kn: str(j.kn, 1200), en: str(j.en, 1200) }),
  planner: (j) => ({ steps: (j.steps || []).slice(0, 6).map((x) => str(x, 200)).filter(Boolean) }),
  consent: (j) => ({ messages: (j.messages || []).slice(0, 20).map((m) => ({ name: str(m.name, 80), kn: str(m.kn, 600), en: str(m.en, 600) })).filter((m) => m.name) }),
  tracker: (j) => ({ extra: (j.extra || []).slice(0, 3).map((x) => str(x, 200)).filter(Boolean) }),
  lender_writer: (j) => ({ summary: str(j.summary, 800) }),
};

// ---------- local fallbacks (deterministic) ----------
const KN_COLOUR = { GREEN: "ಹಸಿರು", AMBER: "ಹಳದಿ", RED: "ಕೆಂಪು", "NO PATH": "ದಾರಿ ಇಲ್ಲ" };
// Kannada, as people say it: "ಹೆಂಡತಿ ಗೌರಮ್ಮ, ಮಗ ಮಹೇಶ್" or "ಗೌರಮ್ಮ ಹೆಂಡತಿ, ಮಹೇಶ್ ಮಗ". Speech has no commas, so the first word
// that carries meaning tells which way round it is. One name per relation word; a person checks every name.
const KN_REL = [["Wife", /^(ಹೆಂಡತಿ|ಪತ್ನಿ)(ಯ)?$/], ["Husband", /^(ಗಂಡ|ಪತಿ)(ನ|ಯ)?$/], ["Daughter", /^(ಮಗಳು|ಮಗಳ)$/], ["Son", /^(ಮಗ|ಮಗನ)$/], ["Mother", /^(ತಾಯಿ|ಅಮ್ಮ)(ಯ|ನ)?$/], ["Father", /^(ತಂದೆ|ಅಪ್ಪ)(ಯ|ನ)?$/]];
const KN_SKIP = /^(ನನ್ನ|ನಮ್ಮ|ಅವರ|ಅವನ|ಅವಳ|ಅವರು|ಇವರು|ಹೆಸರು|ಒಬ್ಬ|ಒಬ್ಬಳು|ಒಬ್ಬರು|ಇನ್ನೊಬ್ಬ|ಇನ್ನೊಬ್ಬಳು|ಮತ್ತೊಬ್ಬ|ಮತ್ತೊಬ್ಬಳು|ದೊಡ್ಡ|ಚಿಕ್ಕ|ಮೊದಲ|ಎರಡನೇ|ಮೂರನೇ|ಇದ್ದಾರೆ|ಇದ್ದಾಳೆ|ಇದ್ದಾನೆ|ಆಮೇಲೆ|ನಂತರ|ಹಾಗೂ|ಮತ್ತು|ಅಂತ|ಎಂದು|ಕೂಡ|ಮೃತರ)$/;
function knHeirs(text) {
  const out = [];
  for (const part of String(text || "").split(/[,.;:\n]|\sಮತ್ತು\s|\sಹಾಗೂ\s/)) {
    const w = (part.match(/[\u0C80-\u0CFF\u200C\u200D]+/g) || []).filter((x) => !KN_SKIP.test(x)).map((x) => ({ x, rel: KN_REL.find(([, re]) => re.test(x))?.[0] }));
    const after = !!w[0]?.rel; w.forEach((t, i) => { const n = t.rel && w[i + (after ? 1 : -1)]; if (n && !n.rel) out.push({ rel: t.rel, name: n.x }); });
  }
  return out;
}
const LOCAL = {
  manager: ({ allowed }) => ({ next: allowed[0] || "done", why: "local manager: the first hop the code allows, in the plan's order" }),
  intake: ({ transcript }) => {
    const heirs = []; const re = /\b(wife|husband|son|daughter|mother|father)\s*[:\-]?\s*([A-Z][a-z]+)/gi; let m;
    while ((m = re.exec(String(transcript || "")))) heirs.push({ rel: m[1][0].toUpperCase() + m[1].slice(1).toLowerCase(), name: m[2] });
    for (const h of knHeirs(transcript)) if (!heirs.some((x) => x.name === h.name)) heirs.push(h);
    const ask = heirs.some((h) => h.rel === "Daughter") ? [] : ["Ask directly: did the deceased have any daughters, married or not?"];
    return { heirs, ask: [...ask, "Ask: is the mother of the deceased alive?", "Ask: did any child die earlier, leaving children?"] };
  },
  records: ({ summary }) => ({ fetch: ["rtc", "mutation", "rccms", "mutationStatus"].filter((k) => !(summary.fetched || []).includes(k)), missing: summary.unknowns || [] }),
  law_router: ({ colour, findings }) => ({
    en: `The desk's colour is ${colour}. ${findings.slice(0, 2).map((f) => `${f.title} (${f.law[0] || "desk rule"}).`).join(" ")} The officer decides; the operator will confirm.`,
    kn: `ಪರಿಶೀಲನೆಯ ಬಣ್ಣ: ${KN_COLOUR[colour] || colour}. ${findings.length} ವಿಷಯಗಳನ್ನು ಆಪರೇಟರ್ ವಿವರಿಸುತ್ತಾರೆ. ಅಂತಿಮ ತೀರ್ಮಾನ ಅಧಿಕಾರಿಯದು.` }),
  planner: ({ colour, findings }) => ({ steps: colour === "GREEN" ? ["Collect consent from every heir who must sign.", "Print the filing pack; each heir checks and signs.", "File at the Nadakacheri; type the acknowledgement number.", "Check the mutation status daily."] : findings.slice(0, 5).map((f) => f.next) }),
  consent: ({ heirs }) => ({ messages: heirs.map((h) => ({ name: h.name,
    en: `${h.name}, the family has asked to record the land in the heirs' names. Signing is your free choice. A daughter has the same right as a son. Giving up your share needs a registered deed, not this signature.`,
    kn: `${h.name}, ಜಮೀನನ್ನು ವಾರಸುದಾರರ ಹೆಸರಿಗೆ ದಾಖಲಿಸಲು ಕುಟುಂಬ ಕೇಳಿದೆ. ಸಹಿ ಮಾಡುವುದು ನಿಮ್ಮ ಸ್ವಂತ ನಿರ್ಧಾರ. ಮಗಳಿಗೂ ಮಗನಷ್ಟೇ ಹಕ್ಕು ಇದೆ. ಪಾಲು ಬಿಟ್ಟುಕೊಡಲು ನೋಂದಾಯಿತ ಪತ್ರ ಬೇಕು.` })) }),
  tracker: () => ({ extra: [] }),
  lender_writer: ({ facts }) => ({ summary: `RTC fetched ${facts.asOf}; heirs on record: ${facts.heirs}. Value range ${facts.range} from ${facts.n} sales (${facts.method}). A range, not a price; it expires ${facts.expires}.` }),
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
export const localAgent = (job, input) => LOCAL[job](input);
