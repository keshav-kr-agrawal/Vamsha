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
export async function walk(kind, query, { upto = null, press = null, follow = null, fetchImpl = globalThis.fetch, timeoutMs = 20000, onResponse = () => {} } = {}) {
  const P = PORTALS[kind]; if (!P) return { ok: false, reason: `no portal ${kind}` };
  const jar = cookieJar(); const chosen = {}; const lists = {}; const codes = {};
  const req = async (body, url = P.url) => {
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), timeoutMs);
    try {
      const res = await fetchImpl(url, body ? { method: "POST", signal: ctl.signal, headers: { "user-agent": UA, cookie: jar.header(), "content-type": "application/x-www-form-urlencoded; charset=utf-8" }, body: new URLSearchParams(body).toString() }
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
  const [btn, label] = press || [P.fetchButton, "Fetch details"];
  const body = { ...hidden, ...values, __EVENTTARGET: "", __EVENTARGUMENT: "", [btn]: label };
  const out = { ok: true, reached: "record", chosen, codes, lists, html: await req(body) };
  // A page the portal opens from the record in the same session (the RTC View, the MR link): fetched with its cookies.
  if (follow) out.followed = await follow({ get: (u) => req(null, new URL(u, P.url).href), post: (u, b) => req(b, new URL(u, P.url).href), html: out.html, values });
  return out;
}

// e-Chawadi uses Bhoomi's district / taluk / hobli / village codes (checked live 19 Dec 2026, Mandya and
// Chitradurga), but its Village parameter is "<LGD village code>_<village code>" (e.g. "605757_3" for Basavapura),
// so one LoadVillage call finds the LGD code. With a bare village code the portal answers HTTP 500 ("Index was
// outside the bounds of the array"), even from its own page. Lookups are per VILLAGE, not per survey number: the
// answer is HTML "cards", and parseEchawadi keeps the cards whose "Survey No." names this survey.
export const ECHAWADI = {
  base: "https://rdservices.karnataka.gov.in/echawadi/Home/",
  mutationStatus: { path: "GetActiveCasesofMutationStatus", extra: {} },
  rccms: { path: "GetActiveRCCMS", extra: { RCCMSSearchtype: "P" } },   // P = pending revenue-court cases
  epouti: { path: "GetEpoutiData", extra: { EPouthiSearchType: "P" } }, // P = pending e-Pauti cases
};
export async function echawadi(kind, codes, { fetchImpl = globalThis.fetch, timeoutMs = 20000 } = {}) {
  const E = ECHAWADI[kind]; if (!E) throw new Error(`no e-Chawadi lookup ${kind}`);
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), timeoutMs);
  const post = (path, body) => fetchImpl(ECHAWADI.base + path, { method: "POST", signal: ctl.signal, headers: { "user-agent": UA, "content-type": "application/json; charset=utf-8" }, body });
  try {
    let village = codes.village;
    if (!String(village).includes("_")) {
      const lv = await post("LoadVillage", JSON.stringify({ pDistCode: String(codes.district), pTalukCode: String(codes.taluk), pHobliCode: String(codes.hobli) }));
      let j = JSON.parse(await lv.text()); if (typeof j === "string") j = JSON.parse(j);
      const v = (j.data || j).find((x) => String(x.village_code) === String(codes.village));
      if (!v?.LGDCODE) throw new Error(`e-Chawadi has no village ${codes.village} in hobli ${codes.hobli}`);
      village = `${v.LGDCODE}_${v.village_code}`;
    }
    const paramObj = { Dist: String(codes.district), Taluk: String(codes.taluk), Hobli: String(codes.hobli), Village: village, ...E.extra };
    const res = await post(E.path, JSON.stringify({ paramObj }));
    return { status: res.status, ok: res.ok, buf: new Uint8Array(await res.arrayBuffer()), contentType: res.headers?.get?.("content-type") || "", village };
  } finally { clearTimeout(t); }
}

// e-Chawadi's answer: labelled cards ("<strong>Survey No.:</strong> 9/*/*"), or the words "No Records Found".
// Script blocks are dropped first: they hold templates that look like cards but carry no data.
export function parseEchawadi(html, survey, { surnoc = null, hissa = null } = {}) {
  const t = String(html).replace(/<script[\s\S]*?<\/script>/gi, "").replace(/<style[\s\S]*?<\/style>/gi, "");
  const cards = t.split(/class="card-body"/).slice(1).map((c) => {
    const f = {}; for (const m of c.matchAll(/<strong>\s*([^<]+?)\s*:?\s*<\/strong>\s*([^<]*)/g)) { const k = decode(m[1]).replace(/\s*:\s*$/, "").trim(); if (!(k in f)) f[k] = decode(m[2]).replace(/\s+/g, " ").trim(); }
    return f;
  }).filter((f) => Object.keys(f).length);
  const sv = (f) => (Object.entries(f).find(([k]) => /^Survey No/i.test(k)) || [])[1] || "";
  const same = (f) => { const [s, sn, h] = sv(f).replace(/\s/g, "").split("/"); return s === String(survey).trim() && (!surnoc || surnoc === "*" || sn === surnoc) && (!hissa || hissa === "*" || h === hissa); };
  return { noRecords: /No Records Found/i.test(t) && !cards.length, cards: cards.length, mine: cards.filter(same) };
}

// The RTC result page (Service2 after "Fetch details"), as fields. Read by the table's own header row, because the
// portal's element ids don't match their columns (the "khatha" label holds the owner category, for example).
// Extents are acres.guntas.annas as Bhoomi prints them. Returns null if the page has no owner table.
export function parseRtc(html) {
  const s = String(html);
  const t = s.match(/<table[^>]*id="ctl00_MainContent_grdCurrentYearOwnerDetails1"[\s\S]*?<\/table>/i); if (!t) return null;
  const [head, ...body] = rowsOf(t[0]); const col = (re) => head.findIndex((h) => re.test(h));
  const c = { name: col(/^Owner$/i), extent: col(/Extent/i), category: col(/Category/i), restriction: col(/Restriction/i), stay: col(/Court/i), alienated: col(/Alienat/i) };
  const ext = (v) => { const m = String(v).match(/^(\d+)\.(\d+)\.(\d+)$/); return m ? { acres: +m[1], guntas: +m[2], annas: +m[3], text: v } : { text: v }; };
  const yes = (v) => (/^yes$/i.test(v) ? true : /^no$/i.test(v) ? false : null);
  const owners = body.map((r) => ({ name: r[c.name] ?? "", extent: ext(r[c.extent] ?? ""), category: r[c.category] ?? "", govRestriction: yes(r[c.restriction]), courtStay: yes(r[c.stay]), alienated: yes(r[c.alienated]) }));
  const text = decode(s.replace(/<script[\s\S]*?<\/script>/gi, "").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ");
  const after = (label) => (text.match(new RegExp(`${label}\\s*:\\s*(.+?)(?=\\s+(?:Survey Number|Surnoc|Hissa No|Period|Year|Disclaimer)\\s*:|$)`)) || [])[1]?.trim() ?? null;
  const lbl = (id) => decode((s.match(new RegExp(`id="ctl00_MainContent_${id}"[^>]*>([^<]*)`)) || [])[1] ?? "").trim() || null;
  return {
    owners, landId: (text.match(/Land ID is\s*:\s*([\d ]+\d)/) || [])[1] ?? null,
    ongoingMutation: yes(lbl("LblOngoingTransactionResult")), pyki: yes(lbl("LblPYKIResult")),
    village: after("Village"), survey: after("Survey Number"), surnoc: after("Surnoc"), hissa: after("Hissa No"), period: after("Period"), year: after("Year"),
  };
}

// Turns a parsed live RTC into the reading shape a paper uses, so the same field rules, approvals and flags apply.
// These lines are the portal's own text, not OCR: confidence is set to 100 and the source says so. A person still
// approves every field (rule R2); a Kannada owner name fails the Latin-name check and goes to a person to type.
export function rtcToOcr(rtc, { taluk = null, fetchedAt = new Date() } = {}) {
  const pad = (n) => String(n).padStart(2, "0");
  const g = (e) => (e?.acres != null ? e.acres * 40 + e.guntas : null);
  const ag = (guntas) => (guntas == null ? null : `${Math.floor(guntas / 40)}-${pad(guntas % 40)}`);
  const ist = new Date(new Date(fetchedAt).getTime() + 5.5 * 3600e3);
  const gen = `${pad(ist.getUTCDate())}/${pad(ist.getUTCMonth() + 1)}/${ist.getUTCFullYear()} ${pad(ist.getUTCHours())}:${pad(ist.getUTCMinutes())}`;
  const sub = [rtc.surnoc, rtc.hissa].filter((x) => x && x !== "*");
  const total = rtc.owners.reduce((a, o) => (a == null || g(o.extent) == null ? null : a + g(o.extent)), 0);
  const texts = [
    "RTC (Pahani), official copy: Bhoomi Service2, fetched live by the server",
    rtc.village && `Village: ${rtc.village}`, taluk && `Taluk: ${taluk}`, rtc.survey && `Survey No: ${[rtc.survey, ...sub].join("/")}`,
    total != null && `Total extent: ${ag(total)}`,
    ...rtc.owners.flatMap((o, i) => i === 0
      ? [`Khatedar: ${o.name}`, g(o.extent) != null && `Khatedar extent: ${ag(g(o.extent))}`]
      : [`Also on the RTC (owner ${i + 1}) - ${o.name}, ${o.extent.text}, ${o.category}`]),
    rtc.ongoingMutation != null && `Pending mutation: ${rtc.ongoingMutation ? "Yes" : "No"}`,
    rtc.owners.some((o) => o.courtStay) && "Court stay: Yes (on at least one owner row)",
    rtc.owners.some((o) => o.govRestriction) && "Government restriction: Yes (on at least one owner row)",
    rtc.landId && `Land ID - ${rtc.landId}`, rtc.period && `Period - ${rtc.period}`,
    `Generated on: ${gen}`,
  ].filter(Boolean);
  // Notional boxes (word j of line i): there is no image, so nothing is drawn; the field code just needs a box.
  const box = (i, j0, j1) => ({ x0: j0 * 10, y0: i * 20, x1: j1 * 10 + 9, y1: i * 20 + 18 });
  const lines = texts.map((text, i) => { const ws = text.split(" "); return { i: i + 1, text, conf: 100, bbox: box(i, 0, ws.length - 1), words: ws.map((w, j) => ({ text: w, conf: 100, bbox: box(i, j, j) })) }; });
  const words = lines.reduce((a, l) => a + l.words.length, 0);
  return { lines, meanConf: 100, words, lowWords: 0, source: "portal text (Bhoomi Service2), not OCR" };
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

// Service11, the mutation extract. Checked live 19 Dec 2026 (Basavapura, Talya, Holalkere; surveys 1, 6, 9, 15):
// - The public page (/Service11/) loads with its Fetch button disabled, and nothing on it enables the button.
// - The RTC result's "MR" link (Service2/MRRedirect.aspx) only auto-posts UserName=User to MR_MutationExtract.aspx;
//   that page enables the survey box after the village, and Fetch after the survey number is posted (two posts).
// - For every survey tried the "Mutation Details" panel came back empty, in a real browser as well as here.
// So an empty panel is reported as "the portal showed no mutation rows", never as "no mutations": the RTC's own
// View lists MR numbers (MR T5/2025-2026 for Basavapura 6) that this page did not show. Rows, when the portal
// sends them, are kept as the portal's own table text with the page hashed by the caller; nothing is interpreted.
export const SERVICE11 = Object.freeze({
  url: "https://landrecords.karnataka.gov.in/Service11/MR_MutationExtract.aspx",
  steps: [["district", "ctl00$MainContent$drpdist"], ["taluk", "ctl00$MainContent$drptaluk"], ["hobli", "ctl00$MainContent$drphobli"], ["village", "ctl00$MainContent$drpvillage"]],
  survey: "ctl00$MainContent$txtSurvey", fetch: "ctl00$MainContent$btnFetch",
});
const isDisabled = (html, name) => { const m = String(html).match(new RegExp(`<input[^>]*name="${name.replace(/\$/g, "\\$")}"[^>]*>`, "i")); return !m || /disabled/i.test(m[0]); };
export async function mutationExtract(query, { fetchImpl = globalThis.fetch, timeoutMs = 20000 } = {}) {
  const jar = cookieJar(); const chosen = {}; const codes = {}; const values = {};
  const post = async (body) => {
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), timeoutMs);
    try {
      const res = await fetchImpl(SERVICE11.url, { method: "POST", signal: ctl.signal, headers: { "user-agent": UA, cookie: jar.header(), "content-type": "application/x-www-form-urlencoded; charset=utf-8" }, body: typeof body === "string" ? body : new URLSearchParams(body).toString() });
      jar.take(res); const text = await res.text(); if (!res.ok) throw new Error(`portal answered HTTP ${res.status}`); return text;
    } finally { clearTimeout(t); }
  };
  const fail = (reason, extra = {}) => ({ ok: false, reason, chosen, codes, ...extra });
  let html = await post("UserName=User"); // what the RTC page's MR link sends
  for (const [step, field] of SERVICE11.steps) {
    const sel = optionsOf(html, field); if (!sel) return fail(`the mutation-extract page has no ${step} list (layout changed?)`);
    const p = pick(sel.options, query[step]); if (p.error) return fail(`${step}: ${p.error}`, { choices: p.choices, reached: step });
    values[field] = p.option.value; chosen[step] = p.option.text; codes[step] = p.option.value;
    html = await post({ ...hiddenOf(html), ...values, __EVENTTARGET: field, __EVENTARGUMENT: "" });
  }
  const s = String(query.survey ?? "").trim(); if (!/^\d{1,4}$/.test(s)) return fail("survey number must be 1–4 digits (the part before any / or *)");
  values[SERVICE11.survey] = s; chosen.survey = s;
  if (isDisabled(html, SERVICE11.survey)) return fail("the portal kept the survey box disabled after the village");
  const press = () => post({ ...hiddenOf(html), ...values, __EVENTTARGET: "", __EVENTARGUMENT: "", [SERVICE11.fetch]: "Fetch Details" });
  html = await press(); // the first post carries the survey number and enables Fetch
  if (isDisabled(html, SERVICE11.fetch)) return fail("the portal kept its Fetch button disabled after the survey number");
  html = await press();
  return { ok: true, chosen, codes, html, ...parseMutationExtract(html) };
}
// The "Mutation Details" panel: the rows of any table inside it, as the portal's own cell text.
export function parseMutationExtract(html) {
  const s = String(html).replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, "");
  const a = s.indexOf("lblMutation"); if (a < 0) return { panel: false, rows: [], error: null };
  const b = s.indexOf("lblItem", a); const panel = s.slice(a, b > a ? b : a + 200000);
  const error = decode((s.match(/id="ctl00_MainContent_lblerrormsg"[^>]*>([^<]*)/) || [, ""])[1]).trim() || null;
  const rows = rowsOf(panel); return { panel: true, header: rows[0] || null, rows: rows.slice(1), error };
}
