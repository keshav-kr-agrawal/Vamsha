// The fetch layer and the durable store. A failed fetch reads UNKNOWN, never clear; one request per case per
// source; every copy carries its time and SHA-256. The store is append-only and hash-chained.
import test from "node:test"; import assert from "node:assert/strict";
import fs from "node:fs"; import os from "node:os"; import path from "node:path";
import { fetchRecord, parse, _resetForTests, MIN_GAP_MS } from "../core/records.mjs";
import { sha256 } from "../core/attest.mjs";
import { openStore } from "../core/store.mjs";

const T = Date.parse("2026-12-19T06:00:00Z");
const fake = (status, body, type = "text/html") => async () => ({ ok: status >= 200 && status < 300, status, headers: { get: () => type }, arrayBuffer: async () => new TextEncoder().encode(body).buffer, text: async () => body });
const PLACE = { district: "Mandya", taluk: "Mandya", hobli: "Basaralu - 1", village: "Basaralu", survey: "112" };
const resolve = async () => ({ district: "22", taluk: "5", hobli: "9", village: "1" });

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
test("records: e-Chawadi sends the page's own JSON body with Bhoomi's codes, and keeps only this survey's rows", async () => {
  _resetForTests(); let sent;
  const html = "<table><tr><th>Sl</th><th>Survey</th><th>Case</th></tr><tr><td>1</td><td>112/3</td><td>MR 4/2026</td></tr><tr><td>2</td><td>1124</td><td>MR 5/2026</td></tr><tr><td>3</td><td>45</td><td>MR 6/2026</td></tr></table>";
  const r = await fetchRecord("c4", "mutationStatus", PLACE, { fetchImpl: async (url, o) => { sent = { url, body: JSON.parse(o.body) }; return fake(200, html)(); }, now: () => T, resolve });
  assert.match(sent.url, /GetActiveCasesofMutationStatus$/); assert.deepEqual(sent.body, { paramObj: { Dist: "22", Taluk: "5", Hobli: "9", Village: "1" } });
  assert.equal(r.status, "fetched"); assert.equal(r.rows, 1, "112/3 matches survey 112; 1124 and 45 do not"); assert.equal(r.villageRows, 3);
});
test("records: zero rows is reported as zero rows, not as 'no court case'", () => {
  const p = parse("rccms", "[]", "application/json"); assert.ok(p.ok); assert.match(p.summary, /0 rows.*before reading this as none/);
  const h = parse("rccms", "<table><tr><th>Survey</th></tr><tr><td>9</td></tr></table>", "text/html", "112"); assert.ok(h.ok); assert.equal(h.rows, 0); assert.match(h.summary, /before reading this as none/);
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
test("records: the mutation extract says plainly that its walk isn't built, and sends nothing", async () => {
  _resetForTests(); let calls = 0;
  const r = await fetchRecord("c5", "mutation", PLACE, { fetchImpl: async () => { calls++; }, now: () => T });
  assert.equal(r.status, "unknown"); assert.match(r.reason, /not built yet/); assert.equal(calls, 0);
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
