// Live Bhoomi RTC (Service2) and mutation extract (Service11), walked the way a person does in a browser:
// district → taluk → hobli → village → survey → surnoc → hissa → period, one ASP.NET partial postback per choice.
// One case, one walk; no bulk crawling. Names are matched to the portal's own option text (or its numeric code),
// and a name that matches nothing or more than one option stops the walk with the options shown, never a guess.
// Server-side only (it needs cookies and the portal's view state). Every response is hashed by the caller.

const UA = "Vamsha case desk (one request per case)";
export const PORTALS = {
  rtc: {
    url: "https://landrecords.karnataka.gov.in/Service2/",
    sm: "ctl00$MainContent$ScriptManager1", panel: "ctl00$MainContent$UpdatePanel1",
    steps: [
      ["district", "ctl00$MainContent$ddlCDistrict"], ["taluk", "ctl00$MainContent$ddlCTaluk"],
      ["hobli", "ctl00$MainContent$ddlCHobli"], ["village", "ctl00$MainContent$ddlCVillage"],
      ["survey", "ctl00$MainContent$txtCSurveyNo", "ctl00$MainContent$btnCGo"],
      ["surnoc", "ctl00$MainContent$ddlCSurnocNo"], ["hissa", "ctl00$MainContent$ddlCHissaNo"],
      ["period", "ctl00$MainContent$ddlCPeriod"],
    ],
    fetchButton: "ctl00$MainContent$btnCFetchDetails",
  },
};

const decode = (s) => String(s).replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, " ");
export const norm = (s) => decode(s).toUpperCase().replace(/[^A-Z0-9\u0C80-\u0CFF*/]/g, "");

// Hidden inputs (__VIEWSTATE and friends) from a full page.
export function hiddenOf(html) {
  const out = {};
  for (const m of String(html).matchAll(/<input[^>]*type="hidden"[^>]*>/gi)) {
    const name = (m[0].match(/name="([^"]*)"/) || [])[1]; const value = (m[0].match(/value="([^"]*)"/) || [, ""])[1];
    if (name) out[name] = decode(value);
  }
  return out;
}

// The options of one <select>, by its name.
export function optionsOf(html, name) {
  const esc = name.replace(/\$/g, "\\$");
  const sel = String(html).match(new RegExp(`<select[^>]*name="${esc}"[^>]*>([\\s\\S]*?)</select>`, "i"));
  if (!sel) return null;
  const disabled = /disabled/i.test(sel[0].slice(0, sel[0].indexOf(">")));
  const opts = [...sel[1].matchAll(/<option([^>]*)value="([^"]*)"[^>]*>([^<]*)/gi)].map((m) => ({ value: decode(m[2]), text: decode(m[3]).trim(), selected: /selected/i.test(m[1] + m[0]) }));
  return { disabled, options: opts.filter((o) => !/^select\b/i.test(o.text) && o.value !== "0") };
}

// ASP.NET AJAX delta: "length|type|id|content|" repeated. Returns panels, hidden fields and any error or redirect.
export function parseDelta(text) {
  const s = String(text); const out = { panels: {}, hidden: {}, error: null, redirect: null, other: [] }; let i = 0;
  while (i < s.length) {
    const a = s.indexOf("|", i); if (a < 0) break; const len = parseInt(s.slice(i, a), 10);
    const b = s.indexOf("|", a + 1); const c = s.indexOf("|", b + 1); if (isNaN(len) || b < 0 || c < 0) break;
    const type = s.slice(a + 1, b), id = s.slice(b + 1, c), content = s.slice(c + 1, c + 1 + len);
    if (type === "updatePanel") out.panels[id] = content;
    else if (type === "hiddenField") out.hidden[id] = content;
    else if (type === "error") out.error = content || id;
    else if (type === "pageRedirect") out.redirect = decodeURIComponent(content);
    else out.other.push([type, id]);
    i = c + 1 + len + 1;
  }
  return out;
}

// Picks the option a person meant: exact code, exact name, then a unique prefix. Ambiguity is an error with choices.
export function pick(opts, want) {
  const w = String(want ?? "").trim(); if (!w) return { error: "not given", choices: opts.map((o) => o.text) };
  const byCode = opts.filter((o) => o.value === w); if (byCode.length === 1) return { option: byCode[0] };
  const n = norm(w); const exact = opts.filter((o) => norm(o.text) === n);
  if (exact.length === 1) return { option: exact[0] };
  if (exact.length > 1) return { error: `“${w}” matches ${exact.length} options`, choices: exact.map((o) => `${o.text} (${o.value})`) };
  const pre = opts.filter((o) => norm(o.text).startsWith(n));
  if (pre.length === 1) return { option: pre[0] };
  return { error: pre.length ? `“${w}” matches ${pre.length} options` : `no option matches “${w}”`, choices: (pre.length ? pre : opts).map((o) => o.text) };
}

function cookieJar() {
  const jar = new Map();
  return {
    take(res) { const list = res.headers?.getSetCookie?.() || []; for (const c of list) { const [kv] = c.split(";"); const k = kv.indexOf("="); jar.set(kv.slice(0, k).trim(), kv.slice(k + 1)); } },
    header() { return [...jar].map(([k, v]) => `${k}=${v}`).join("; "); },
  };
}

// Walks the portal for one query. `upto` stops after that step (e.g. "village") so a test can check the lists
// without ever reaching an owner's record. Returns { ok, reached, chosen, lists, html?, reason? }.
export async function walk(kind, query, { upto = null, fetchImpl = globalThis.fetch, timeoutMs = 20000, onResponse = () => {} } = {}) {
  const P = PORTALS[kind]; if (!P) return { ok: false, reason: `no portal ${kind}` };
  const jar = cookieJar(); const chosen = {}; const lists = {}; const codes = {};
  const req = async (body) => {
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), timeoutMs);
    try {
      const res = await fetchImpl(P.url, body ? { method: "POST", signal: ctl.signal, headers: { "user-agent": UA, cookie: jar.header(), "content-type": "application/x-www-form-urlencoded; charset=utf-8" }, body: new URLSearchParams(body).toString() }
        : { method: "GET", signal: ctl.signal, headers: { "user-agent": UA, cookie: jar.header() } });
      jar.take(res); const text = await res.text(); onResponse(text);
      if (!res.ok) throw new Error(`portal answered HTTP ${res.status}`);
      return text;
    } finally { clearTimeout(t); }
  };
  let html = await req(null); let hidden = hiddenOf(html); const values = {};
  const fail = (reason, extra = {}) => ({ ok: false, reason, chosen, codes, lists, ...extra });
  for (let k = 0; k < P.steps.length; k++) {
    const [step, field, button] = P.steps[k];
    if (step === "survey") {
      const s = String(query.survey ?? "").trim(); if (!/^\d{1,4}$/.test(s)) return fail("survey number must be 1–4 digits (the part before any / or *)");
      values[field] = s; chosen.survey = s;
    } else {
      const sel = optionsOf(html, field); if (!sel) return fail(`the portal page has no ${step} list (layout changed?)`);
      lists[step] = sel.options.map((o) => o.text);
      // Surnoc, hissa and period may have a single sensible choice; take it only if the person gave none and it is alone.
      const want = query[step] ?? (sel.options.length === 1 ? sel.options[0].value : (step === "period" ? sel.options[0]?.value : undefined));
      const p = pick(sel.options, want); if (p.error) return fail(`${step}: ${p.error}`, { choices: p.choices, reached: step });
      values[field] = p.option.value; chosen[step] = p.option.text; codes[step] = p.option.value;
    }
    if (upto === step) return { ok: true, reached: step, chosen, codes, lists };
    // A full postback (the portal refuses partial rendering to a client that isn't a known browser).
    const body = { ...hidden, ...values, __EVENTTARGET: button ? "" : field, __EVENTARGUMENT: "" };
    if (button) body[button] = "Go";
    html = await req(body); hidden = hiddenOf(html);
    if (!Object.keys(hidden).length) return fail(`the portal sent no form after ${step}`);
  }
  // All choices made: ask for the record itself.
  const body = { ...hidden, ...values, __EVENTTARGET: "", __EVENTARGUMENT: "", [P.fetchButton]: "Fetch details" };
  return { ok: true, reached: "record", chosen, codes, lists, html: await req(body) };
}

// e-Chawadi uses the same district / taluk / hobli / village codes as Bhoomi (checked live on 19 Dec 2026 for
// Mandya: taluks, hoblis and the 31 villages of Basaralu-1 line up). Its lookups are per VILLAGE, not per survey
// number, so the caller picks out the rows that name the survey number. Body shape as the e-Chawadi page sends it.
export const ECHAWADI = {
  base: "https://rdservices.karnataka.gov.in/echawadi/Home/",
  mutationStatus: { path: "GetActiveCasesofMutationStatus", extra: {} },
  rccms: { path: "GetActiveRCCMS", extra: { RCCMSSearchtype: "P" } },   // P = pending revenue-court cases
  epouti: { path: "GetEpoutiData", extra: { EPouthiSearchType: "P" } }, // P = pending e-Pauti cases
};
export async function echawadi(kind, codes, { fetchImpl = globalThis.fetch, timeoutMs = 20000 } = {}) {
  const E = ECHAWADI[kind]; if (!E) throw new Error(`no e-Chawadi lookup ${kind}`);
  const paramObj = { Dist: codes.district, Taluk: codes.taluk, Hobli: codes.hobli, Village: codes.village, ...E.extra };
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const res = await fetchImpl(ECHAWADI.base + E.path, { method: "POST", signal: ctl.signal, headers: { "user-agent": UA, "content-type": "application/json; charset=utf-8" }, body: JSON.stringify({ paramObj }) });
    return { status: res.status, ok: res.ok, buf: new Uint8Array(await res.arrayBuffer()), contentType: res.headers?.get?.("content-type") || "" };
  } finally { clearTimeout(t); }
}

// Table rows of an HTML fragment, as plain text cells; and the rows that name a survey number as a whole token.
export function rowsOf(html) {
  return [...String(html).matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)].map((m) => [...m[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((c) => decode(c[1].replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim())).filter((r) => r.length && r.some(Boolean));
}
export function rowsForSurvey(rows, survey) {
  const s = String(survey).trim(); if (!s) return [];
  const re = new RegExp(`(^|[^0-9])${s.replace(/[^0-9]/g, "")}([^0-9]|$)`);
  return rows.filter((r) => r.some((c) => re.test(c)));
}
