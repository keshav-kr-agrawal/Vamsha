// The fetch layer and the durable store. A failed fetch reads UNKNOWN, never clear; one request per case per
// source; every copy carries its time and SHA-256. The store is append-only and hash-chained.
import test from "node:test"; import assert from "node:assert/strict";
import fs from "node:fs"; import os from "node:os"; import path from "node:path";
import { fetchRecord, parse, _resetForTests, MIN_GAP_MS, VERIFIED } from "../core/records.mjs";
import { sha256 } from "../core/attest.mjs";
import { openStore } from "../core/store.mjs";

const T = Date.parse("2026-12-19T06:00:00Z");
const fake = (status, body, type = "text/html") => async () => ({ ok: status >= 200 && status < 300, status, headers: { get: () => type }, arrayBuffer: async () => new TextEncoder().encode(body).buffer, text: async () => body });
const PLACE = { district: "Mandya", taluk: "Mandya", hobli: "Basaralu - 1", village: "Basaralu", survey: "112" };
const resolve = async () => ({ district: "13", taluk: "4", hobli: "4", village: "605757_3" });
const card = (survey, extra = "") => `<div class="card"><div class="card-body"><p><strong> Applicant Name: </strong>A</p><p><strong> Survey No.: </strong>${survey}</p>${extra}</div></div>`;

test("records: a refused connection reads UNKNOWN with the reason, and no hash", async () => {
  _resetForTests();
  const r = await fetchRecord("c1", "rtc", PLACE, { fetchImpl: async () => { throw Object.assign(new Error("fetch failed"), { cause: { code: "ECONNRESET" } }); }, now: () => T });
  assert.equal(r.status, "unknown"); assert.match(r.reason, /could not reach/); assert.equal(r.fetchedAt, new Date(T).toISOString()); assert.equal(r.sha256, undefined);
});
test("records: HTTP 500, an empty body, a captcha page and bad JSON all read UNKNOWN", async () => {
  for (const [st, body, type, re] of [[500, "x", "text/html", /HTTP 500/], [200, "", "text/html", /empty/], [200, "<title>Login</title> captcha", "text/html", /captcha/], [200, "{oops", "application/json", /not valid JSON/]]) {
    _resetForTests(); const r = await fetchRecord("c1", "rccms", PLACE, { fetchImpl: fake(st, body, type), now: () => T, resolve });
    assert.equal(r.status, "unknown"); assert.match(r.reason, re);
  }
});
test("records: a good answer is stamped with its time and the SHA-256 of the exact bytes", async () => {
  _resetForTests(); const body = '[{"CaseNo":"RA 12/2026"}]';
  const r = await fetchRecord("c1", "rccms", PLACE, { fetchImpl: fake(200, body, "application/json"), now: () => T, resolve });
  assert.equal(r.status, "fetched"); assert.equal(r.sha256, sha256(new TextEncoder().encode(body))); assert.equal(r.rows, 1);
  assert.equal(r.verifiedEndpoint, false, "the endpoint shape is labelled unverified until a person checks it");
});
test("records: e-Chawadi gets the page's own JSON body, and only cards whose Survey No. is this survey count", async () => {
  _resetForTests(); let sent;
  const html = `<script>var t = '<div class="card-body"><strong>Survey No.:</strong> 112/*/*</div>';</script>` + card("112/*/*") + card("1124/*/*") + card("45/112/*") + card("112/3/1");
  const r = await fetchRecord("c4", "epouti", PLACE, { fetchImpl: async (url, o) => { sent = { url, body: JSON.parse(o.body) }; return fake(200, html)(); }, now: () => T, resolve });
  assert.match(sent.url, /GetEpoutiData$/); assert.deepEqual(sent.body, { paramObj: { Dist: "13", Taluk: "4", Hobli: "4", Village: "605757_3", EPouthiSearchType: "P" } });
  assert.equal(r.status, "fetched"); assert.equal(r.villageRows, 4, "the template inside <script> is not a card");
  assert.equal(r.rows, 2, "112/*/* and 112/3/1 are survey 112; 1124 and 45/112 are not");
});
test("records: e-Chawadi's village value is looked up as LGD_village with one LoadVillage call", async () => {
  _resetForTests(); const calls = [];
  const fetchImpl = async (url, o) => { calls.push([url.split("/").pop(), JSON.parse(o.body)]);
    return url.endsWith("LoadVillage") ? fake(200, JSON.stringify(JSON.stringify({ data: [{ village_code: 1, LGDCODE: 605762 }, { village_code: 3, LGDCODE: 605757 }] })), "application/json")() : fake(200, "<p>No Records Found</p>")(); };
  const r = await fetchRecord("c6", "mutationStatus", PLACE, { fetchImpl, now: () => T, resolve: async () => ({ district: "13", taluk: "4", hobli: "4", village: "3" }) });
  assert.deepEqual(calls[0], ["LoadVillage", { pDistCode: "13", pTalukCode: "4", pHobliCode: "4" }]);
  assert.equal(calls[1][1].paramObj.Village, "605757_3"); assert.equal(r.status, "fetched"); assert.equal(r.rows, 0); assert.match(r.summary, /No Records Found/);
});
test("records: only a source a person has checked in their own browser is marked verified", () => {
  assert.deepEqual(VERIFIED, { rtc: true, mutation: false, rccms: false, mutationStatus: false, epouti: false });
});
test("records: zero rows is reported as zero rows, not as 'no court case'; an unrecognised page is UNKNOWN", () => {
  const p = parse("rccms", "[]", "application/json"); assert.ok(p.ok); assert.match(p.summary, /0 rows.*before reading this as none/);
  const h = parse("rccms", card("9/*/*"), "text/html", "112"); assert.ok(h.ok); assert.equal(h.rows, 0); assert.match(h.summary, /0 of 1 .*none for this survey/);
  const u = parse("rccms", "<html><body>Maintenance</body></html>", "text/html", "112"); assert.equal(u.ok, false); assert.match(u.reason, /page may have changed/);
});
test("records: one request per case per source; a second within the window is refused and reads UNKNOWN", async () => {
  _resetForTests(); let calls = 0; const f = async (...a) => { calls++; return fake(200, "[]", "application/json")(...a); };
  await fetchRecord("c2", "epouti", PLACE, { fetchImpl: f, now: () => T, resolve });
  const again = await fetchRecord("c2", "epouti", PLACE, { fetchImpl: f, now: () => T + 1000, resolve });
  assert.equal(again.status, "unknown"); assert.match(again.reason, /one request per case/); assert.equal(calls, 1);
  const later = await fetchRecord("c2", "epouti", PLACE, { fetchImpl: f, now: () => T + MIN_GAP_MS + 1, resolve }); assert.equal(later.status, "fetched"); assert.equal(calls, 2);
});
test("records: without the full place and a survey number nothing is sent", async () => {
  _resetForTests(); let calls = 0;
  for (const kind of ["rccms", "rtc"]) {
    const r = await fetchRecord("c3", kind, { survey: "112" }, { fetchImpl: async () => { calls++; }, now: () => T, resolve });
    assert.equal(r.status, "unknown"); assert.match(r.reason, /district, taluk, hobli, village missing/);
  }
  assert.equal(calls, 0);
});
// A fake Service11: the survey box opens after the village, Fetch only after the survey number is posted.
const S11PLACE = { district: "Chitradurga", taluk: "Holalkere", hobli: "Talya", village: "Basavapura", survey: "6" };
const s11 = (rows) => { const posts = []; let phase = 0;
  const sel = (n, o, c) => `<select name="ctl00$MainContent$${n}"><option value="0">Select</option>${o.map(([v, t]) => `<option ${v === c ? 'selected="selected" ' : ""}value="${v}">${t}</option>`).join("")}</select>`;
  const pg = (b) => `<form><input type="hidden" name="__VIEWSTATE" value="v${posts.length}" />${sel("drpdist", [["13", "chitradurga"]], b.get("ctl00$MainContent$drpdist"))}${sel("drptaluk", [["4", "holalkere"]], b.get("ctl00$MainContent$drptaluk"))}${sel("drphobli", [["4", "TALYA"]], b.get("ctl00$MainContent$drphobli"))}${sel("drpvillage", [["3", "BASAVAPURA"]], b.get("ctl00$MainContent$drpvillage"))}`
    + `<input name="ctl00$MainContent$txtSurvey" ${b.get("ctl00$MainContent$drpvillage") ? "" : 'disabled="disabled" '}/><input type="submit" name="ctl00$MainContent$btnFetch" ${phase >= 1 ? "" : 'disabled="disabled" '}/>`
    + `<span id="ctl00_MainContent_lblMutation"> Mutation Details</span><div>${phase === 2 ? rows : ""}</div><span id="ctl00_MainContent_lblerrormsg"></span><span id="ctl00_MainContent_lblItem">Selected</span></form>`;
  const fetchImpl = async (url, o) => { const b = new URLSearchParams(o.body); posts.push(Object.fromEntries(b));
    if (b.get("ctl00$MainContent$btnFetch")) phase = phase === 0 ? 1 : 2;
    return { ok: true, status: 200, headers: { getSetCookie: () => ["ASP.NET_SessionId=s11; path=/"] }, text: async () => pg(b) }; };
  return { fetchImpl, posts }; };
test("records: the mutation extract walks Service11 the way the RTC's MR link does, and posts the survey before Fetch", async () => {
  _resetForTests();
  const f = s11(`<table><tr><th>Sl No</th><th>MR No</th><th>Type</th></tr><tr><td>1</td><td>T5/2025-2026</td><td>Gift to Ayushman Arogya Mandir</td></tr></table>`);
  const r = await fetchRecord("c5", "mutation", S11PLACE, { fetchImpl: f.fetchImpl, now: () => T });
  assert.equal(r.status, "fetched"); assert.equal(r.rows, 1); assert.deepEqual(r.sample[0], ["1", "T5/2025-2026", "Gift to Ayushman Arogya Mandir"]);
  assert.deepEqual(r.header, ["Sl No", "MR No", "Type"]); assert.equal(r.verifiedEndpoint, false); assert.match(r.sha256, /^[0-9a-f]{64}$/);
  assert.equal(f.posts[0].UserName, "User", "the first post is the MR link's own");
  assert.equal(f.posts.filter((p) => p["ctl00$MainContent$btnFetch"]).length, 2, "Fetch is pressed twice: once to post the survey, once to fetch");
});
test("records: an empty Mutation Details panel is UNKNOWN, never no mutations", async () => {
  _resetForTests();
  const r = await fetchRecord("c6", "mutation", S11PLACE, { fetchImpl: s11("").fetchImpl, now: () => T });
  assert.equal(r.status, "unknown"); assert.match(r.reason, /no mutation rows/); assert.match(r.reason, /not proof of no mutations/);
});

test("store: append-only, hash-chained; an edit to a row is caught by verify()", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "vamsha-")); const s = openStore(path.join(dir, "t.db"));
  const a = s.append("k1", [{ type: "open", caseId: "k1", at: "2026-12-19T06:00:00Z", by: "Meena" }, { type: "fact", key: "ec", value: "no_transfer", at: "2026-12-19T06:01:00Z", by: "Meena" }]);
  assert.ok(a.ok); assert.equal(a.seq, 2); assert.equal(s.log("k1").length, 2); assert.ok(s.verify("k1").ok);
  assert.equal(s.append("k1", [{ type: "fact", key: "court", value: "none", by: "Meena" }], 1).ok, false, "stale writer refused");
  assert.throws(() => s.db.exec("UPDATE events SET body = '{}' WHERE seq = 1"), /append-only/);
  assert.throws(() => s.db.exec("DELETE FROM events"), /append-only/);
  s.db.exec("DROP TRIGGER events_no_update"); s.db.exec(`UPDATE events SET body = '{"type":"fact","key":"ec","value":"sale"}' WHERE seq = 1`);
  assert.deepEqual(s.verify("k1"), { ok: false, brokenAt: 1 });
  s.close();
});
