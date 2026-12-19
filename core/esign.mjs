// Consent from each heir who must sign. Two ways count:
//   1. Aadhaar eSign through a licensed eSign Service Provider (CCA eSign API; Vamsha as the ASP). Needs a contract
//      and keys (ESIGN_ASP_ID, ESIGN_URL). NOT configured in this repo.
//   2. In person at the desk: a recorded statement, reviewed by a second operator (maker-checker).
// The SANDBOX adapter below simulates an ESP round trip so the flow can be shown. A sandbox signature is labelled
// "SANDBOX: not a legal signature" everywhere and NEVER counts towards filing.
// Vamsha cannot run Aadhaar authentication itself; the state's own e-KYC happens in e-Pauti with the village accountant.
import { sha256 } from "./attest.mjs";
import { triage } from "./triage.mjs";

export function esignConfig(env = (typeof process !== "undefined" ? process.env : {})) {
  return env.ESIGN_ASP_ID && env.ESIGN_URL ? { mode: "esp", asp: env.ESIGN_ASP_ID, url: env.ESIGN_URL } : { mode: "sandbox" };
}
export const SANDBOX_LABEL = "SANDBOX: simulated eSign, not a legal signature. It does not count towards filing.";

// Builds the request for one heir over the exact document (the filing pack's hash). Sandbox: no network.
export function consentRequest(heir, docHash, cfg = { mode: "sandbox" }, now = new Date()) {
  const txn = `${cfg.mode === "sandbox" ? "SANDBOX" : "ESP"}-${sha256(`${heir}|${docHash}|${now.toISOString()}`).slice(0, 12)}`;
  return { heir, docHash, mode: cfg.mode, txn, label: cfg.mode === "sandbox" ? SANDBOX_LABEL : "Aadhaar eSign via the licensed ESP", url: null };
}

// Per heir: what has happened and whether it counts.
export function consentState(st, now = new Date()) {
  const must = triage(st, now).heirs.rows.filter((r) => r.mustSign);
  const rows = must.map((h) => {
    const evs = (st.consents || []).filter((c) => c.heir === h.name);
    const last = [...evs].reverse().find((c) => c.action !== "reviewed") || null;
    const review = [...evs].reverse().find((c) => c.action === "reviewed") || null;
    let state = "not asked", counts = false;
    if (last?.action === "requested") state = `requested (${last.mode})`;
    if (last?.action === "declined") state = "declined";
    if (last?.action === "signed" && last.mode === "sandbox") state = "signed in SANDBOX (does not count)";
    if (last?.action === "signed" && last.mode === "esp") { state = "signed by Aadhaar eSign"; counts = true; }
    if (last?.action === "signed" && last.mode === "in_person") { state = review ? `signed in person, reviewed by ${review.by}` : "signed in person, waiting for a second operator's review"; counts = !!review; }
    return { name: h.name, rel: h.rel, state, counts, last, review };
  });
  return { rows, all: rows.length > 0 && rows.every((r) => r.counts), declined: rows.filter((r) => r.state === "declined").map((r) => r.name) };
}
