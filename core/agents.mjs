// The agents. With a Lyzr key each job below is a Lyzr agent (created by scripts/lyzr-provision.mjs and called
// over the Lyzr Agent API). Without a key the same job runs on a local fallback that only understands the
// synthetic record format, and every trace hop says which one ran. The verifier is never an agent.
import { readRecords, readInterview } from "./reader.mjs";
import { maskIds } from "./text.mjs";

export const AGENTS = {
  reader: { lyzrName: "vamsha-reader", role: "Kannada land-record reader",
    goal: "Read an RTC (Pahani), mutation extract, death certificate and family tree certificate, and return every field with the line it came from.",
    instructions: "You receive numbered lines from Karnataka land documents in Kannada and English. Return JSON only, matching the schema. Every field must cite {doc, line} and its value must be copied exactly as written on that line (keep Kannada digits as Arabic digits). Never guess a value that is not on a line; leave it out instead." },
  interviewer: { lyzrName: "vamsha-interviewer", role: "Voice interviewer for a farming family, in Kannada",
    goal: "Turn the family's spoken answers into a family structure: the owner, when he died, and every spouse, child, mother and grandchild with whether they are alive.",
    instructions: "Ask one short question at a time in simple Kannada. Return JSON {owner:{name,died}, members:[{name,relation,alive,died,parentName}]}. relation is one of widow, son, daughter, mother, son_widow, grandson, granddaughter. Never compute shares; code does that." },
  caseworker: { lyzrName: "vamsha-caseworker", role: "Land-record case worker",
    goal: "Explain each blocker and the next step to the family in plain spoken Kannada and English, from the plan the code produced.",
    instructions: "You get the verifier's findings and the step list. Say what is wrong, what to bring and where to go, in two or three short spoken sentences per step. Do not add steps, change facts, offices or documents, or promise outcomes. Ownership is decided by the revenue authorities." },
  coheir: { lyzrName: "vamsha-coheir", role: "Co-heir outreach",
    goal: "Draft a short consent voice note for each co-heir in their language, and classify each reply as agree, disagree or question.",
    instructions: "Explain their share as the code computed it, what the family is applying for, and that they can say no. Never pressure. Classify replies strictly; anything unclear is 'question'. On any 'disagree' the case stops and goes to a person." },
  followup: { lyzrName: "vamsha-followup", role: "Case follow-up and rejection recovery",
    goal: "Read a notice from the office, find what is missing, and re-plan the case.",
    instructions: "Return JSON {status, missing:[...], nextStep}. Only name documents the notice itself mentions." },
  valuer: { lyzrName: "vamsha-valuer", role: "Cautious land value explainer",
    goal: "Explain the value range and its confidence the code computed, leaning low for borrowing.",
    instructions: "Never give one number. Say the range, the confidence and why. Never raise the range." },
};

export function lyzrConfig(env = (typeof process !== "undefined" ? process.env : {})) {
  const key = env.LYZR_API_KEY; if (!key) return null;
  let ids = {}; try { ids = JSON.parse(env.LYZR_AGENT_IDS || "{}"); } catch {}
  return { key, ids, base: env.LYZR_BASE || "https://agent-prod.studio.lyzr.ai", userId: env.LYZR_USER_ID || "vamsha-demo" };
}

async function lyzrChat(cfg, job, sessionId, message, { timeoutMs = 25000 } = {}) {
  const id = cfg.ids[job]; if (!id) throw new Error(`no Lyzr agent id for ${job}`);
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    // Documented Agent API: POST /v3/agent/{id}/chat with a stable session_id (the case id) for memory.
    const res = await fetch(`${cfg.base}/v3/agent/${id}/chat`, { method: "POST", signal: ctl.signal,
      headers: { "x-api-key": cfg.key, "content-type": "application/json" },
      body: JSON.stringify({ message, session_id: sessionId, user_id: cfg.userId }) });
    if (!res.ok) throw new Error(`Lyzr ${job} HTTP ${res.status}`);
    const j = await res.json();
    return typeof j === "string" ? j : j.response ?? j.message ?? j.output ?? JSON.stringify(j);
  } finally { clearTimeout(t); }
}
const jsonOf = (s) => { const m = String(s).match(/\{[\s\S]*\}/); return JSON.parse(m ? m[0] : s); };

// Runs one agent job. Returns { out, component, fallback, attempts }.
// opts.chaos lets tests kill an agent: { down: ["reader"], flaky: { reader: 1 } } (fail the first N calls).
export async function runAgent(job, input, ctx) {
  const cfg = ctx.lyzr; const chaos = ctx.chaos || {}; const tries = [];
  const local = () => LOCAL[job](input, ctx);
  if (cfg && cfg.ids[job]) {
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        if (chaos.down?.includes(job)) throw new Error("chaos: agent killed");
        const raw = await lyzrChat(cfg, job, ctx.caseId, PROMPT[job](input));
        return { out: PARSE[job](raw, input, ctx), component: `Lyzr agent ${AGENTS[job].lyzrName}`, fallback: false, attempts: attempt };
      } catch (e) { tries.push(e.message); }
    }
    return { out: local(), component: `local fallback (${AGENTS[job].lyzrName} failed: ${tries[tries.length - 1]})`, fallback: true, attempts: 3 };
  }
  // No key: the model stage is simulated locally; chaos still applies so recovery can be tested offline.
  const flaky = chaos.flaky?.[job] || 0; ctx._calls = ctx._calls || {}; ctx._calls[job] = (ctx._calls[job] || 0) + 1;
  if (chaos.down?.includes(job) || ctx._calls[job] <= flaky) {
    tries.push("chaos: agent killed");
    if (!chaos.down?.includes(job)) return { out: local(), component: `local agent ${AGENTS[job].lyzrName} (retried after a killed call)`, fallback: false, attempts: 2 };
    return { out: local(), component: `local fallback (agent ${AGENTS[job].lyzrName} down)`, fallback: true, attempts: 3 };
  }
  return { out: local(), component: `local agent ${AGENTS[job].lyzrName} (no Lyzr key)`, fallback: false, attempts: 1 };
}

const numbered = (docs) => Object.entries(docs).filter(([, v]) => v).map(([k, lines]) => `## ${k}\n` + lines.map((l, i) => `${i + 1}: ${l}`).join("\n")).join("\n\n");
const PROMPT = {
  reader: ({ docs }) => `Extract fields as JSON with keys village,hobli,taluk,district,survey,totalExtent,kharab,mode,liabilities,crop,mutMr,mutDate,mutSurvey,mutFrom,mutTo,deathName,deathFather,deathDate,deathReg,genDeceased (each {value,doc,line}), owners:[{name,father,extent,khata}] (each {value,doc,line}), genealogy:[{name,relation,alive,died,of,doc,line}].\n\n${numbered(docs)}`,
  interviewer: ({ interview }) => `Family answers (Kannada with English):\n${interview.map((t) => `Q: ${t.q_kn} (${t.q_en})\nA: ${t.a_kn} (${maskIds(t.a_en)})`).join("\n")}\nReturn the family JSON.`,
  caseworker: ({ plan, findings }) => `Findings: ${JSON.stringify(findings)}\nSteps: ${JSON.stringify(plan.steps.map((s) => s.title))}\nReturn JSON {spoken_kn, spoken_en}.`,
  coheir: ({ heir, share, reply }) => reply ? `Classify this reply from ${heir}: "${reply}". Return JSON {label}.` : `Draft a consent voice note for ${heir}, share ${share}. Return JSON {note_kn, note_en}.`,
  followup: ({ notice }) => `Office notice:\n${notice}\nReturn JSON {status, missing, nextStep}.`,
  valuer: ({ value }) => `Range ${JSON.stringify(value)}. Return JSON {spoken_en, spoken_kn}.`,
};
const PARSE = {
  reader: (raw) => jsonOf(raw), interviewer: (raw) => { const j = jsonOf(raw); j.members?.forEach((m, i) => { m.id = "h" + (i + 1); }); j.members?.forEach((m) => { if (m.parentName) m.parent = j.members.find((x) => x.name === m.parentName)?.id; }); return j; },
  caseworker: (raw, input) => ({ ...LOCAL.caseworker(input), ...jsonOf(raw) }),
  coheir: (raw, input) => ({ ...LOCAL.coheir(input), ...jsonOf(raw) }),
  followup: (raw, input) => ({ ...LOCAL.followup(input), ...jsonOf(raw) }),
  valuer: (raw, input) => ({ ...LOCAL.valuer(input), ...jsonOf(raw) }),
};

// ---------- local fallbacks (deterministic; they only know the synthetic format) ----------
const LOCAL = {
  reader: ({ docs }) => readRecords(docs),
  interviewer: ({ interview }) => readInterview(interview),
  caseworker: ({ plan }) => ({
    spoken_en: plan.steps.slice(0, 3).map((s, i) => `${i + 1}. ${s.title}. ${s.detail}`).join(" "),
    spoken_kn: plan.steps.slice(0, 3).map((s, i) => `${i + 1}. ${s.title_kn || s.title}`).join(" "),
  }),
  coheir: ({ heir, share, reply }) => {
    if (reply != null) { const t = reply.toLowerCase();
      const label = /(\bno\b|disagree|not agree|ಇಲ್ಲ|ಒಪ್ಪುವುದಿಲ್ಲ|ಬೇಡ)/.test(t) ? "disagree" : /(\byes\b|agree|okay|ok\b|ಹೌದು|ಒಪ್ಪಿಗೆ|ಸರಿ)/.test(t) ? "agree" : "question";
      return { label }; }
    return { note_en: `Namaskara ${heir}. The family is applying to bring the land into the heirs' names. Under the law your share is ${share}. Reply yes if you agree, or no if you do not; saying no is fine and the case will stop for a talk.`,
      note_kn: `ನಮಸ್ಕಾರ ${heir}. ಜಮೀನನ್ನು ವಾರಸುದಾರರ ಹೆಸರಿಗೆ ಮಾಡಿಸಲು ಕುಟುಂಬ ಅರ್ಜಿ ಹಾಕುತ್ತಿದೆ. ಕಾನೂನಿನ ಪ್ರಕಾರ ನಿಮ್ಮ ಪಾಲು ${share}. ಒಪ್ಪಿಗೆ ಇದ್ದರೆ "ಹೌದು" ಎನ್ನಿ, ಇಲ್ಲದಿದ್ದರೆ "ಇಲ್ಲ" ಎನ್ನಿ.` };
  },
  followup: ({ notice }) => {
    const missing = [];
    if (/death certificate/i.test(notice)) missing.push("Attested copy of the death certificate");
    if (/family tree|genealogy|vamshavruksha/i.test(notice)) missing.push("Family tree (vamshavruksha) certificate");
    if (/consent|no objection|affidavit/i.test(notice)) missing.push("Co-heirs' consent / no-objection");
    if (/fee/i.test(notice)) missing.push("Fee receipt");
    const rejected = /reject|return|deficien/i.test(notice);
    return { status: rejected ? "returned" : /approv|accepted|entered/i.test(notice) ? "approved" : "pending", missing,
      nextStep: missing.length ? `Bring ${missing.join(" and ")} to the Nadakacheri and resubmit the same application` : "Wait for the office" };
  },
  valuer: ({ value }) => ({ spoken_en: value.lendable ? `Between Rs ${fmtLakh(value.low)} and Rs ${fmtLakh(value.high)}, ${value.confidence} confidence. A lender should start from the lower figure.` : "Not valued for lending until the record is clear." }),
};
export const fmtLakh = (n) => (n / 100000).toFixed(1) + " lakh";
