// The fetch layer and the durable store. A failed fetch reads UNKNOWN, never clear; one request per case per
// source; every copy carries its time and SHA-256. The store is append-only and hash-chained.
import test from "node:test"; import assert from "node:assert/strict";
import fs from "node:fs"; import os from "node:os"; import path from "node:path";
import { fetchRecord, parse, _resetForTests, MIN_GAP_MS } from "../core/records.mjs";
import { sha256 } from "../core/attest.mjs";
import { openStore } from "../core/store.mjs";

const T = Date.parse("2026-12-19T06:00:00Z");
const fake = (status, body, type = "text/html") => async () => ({ ok: status >= 200 && status < 300, status, headers: { get: () => type }, arrayBuffer: async () => new TextEncoder().encode(body).buffer });

test("records: a refused connection reads UNKNOWN with the reason, and no hash", async () => {
  _resetForTests();
  const r = await fetchRecord("c1", "rtc", { survey: "112/3" }, { fetchImpl: async () => { throw Object.assign(new Error("fetch failed"), { cause: { code: "ECONNRESET" } }); }, now: () => T });
  assert.equal(r.status, "unknown"); assert.match(r.reason, /could not reach/); assert.equal(r.fetchedAt, new Date(T).toISOString()); assert.equal(r.sha256, undefined);
});
test("records: HTTP 500, an empty body, a captcha page and bad JSON all read UNKNOWN", async () => {
  for (const [st, body, type, re] of [[500, "x", "text/html", /HTTP 500/], [200, "", "text/html", /empty/], [200, "<title>Login</title> captcha", "text/html", /captcha/], [200, "{oops", "application/json", /not valid JSON/]]) {
    _resetForTests(); const r = await fetchRecord("c1", "rccms", { survey: "112/3" }, { fetchImpl: fake(st, body, type), now: () => T });
    assert.equal(r.status, "unknown"); assert.match(r.reason, re);
  }
});
test("records: a good answer is stamped with its time and the SHA-256 of the exact bytes", async () => {
  _resetForTests(); const body = '[{"CaseNo":"RA 12/2026"}]';
  const r = await fetchRecord("c1", "rccms", { survey: "112/3", village: "Hosahalli" }, { fetchImpl: fake(200, body, "application/json"), now: () => T });
  assert.equal(r.status, "fetched"); assert.equal(r.sha256, sha256(new TextEncoder().encode(body))); assert.equal(r.rows, 1);
  assert.equal(r.verifiedEndpoint, false, "the endpoint shape is labelled unverified until a person checks it");
});
test("records: zero rows is reported as zero rows, not as 'no court case'", () => {
  const p = parse("rccms", "[]", "application/json"); assert.ok(p.ok); assert.match(p.summary, /0 rows.*before reading this as none/);
});
test("records: one request per case per source; a second within the window is refused and reads UNKNOWN", async () => {
  _resetForTests(); let calls = 0; const f = async (...a) => { calls++; return fake(200, "<title>RTC</title>ok")(...a); };
  await fetchRecord("c2", "rtc", {}, { fetchImpl: f, now: () => T });
  const again = await fetchRecord("c2", "rtc", {}, { fetchImpl: f, now: () => T + 1000 });
  assert.equal(again.status, "unknown"); assert.match(again.reason, /one request per case/); assert.equal(calls, 1);
  const later = await fetchRecord("c2", "rtc", {}, { fetchImpl: f, now: () => T + MIN_GAP_MS + 1 }); assert.equal(later.status, "fetched"); assert.equal(calls, 2);
});
test("records: an e-Chawadi request without a survey number is not sent", async () => {
  _resetForTests(); let calls = 0;
  const r = await fetchRecord("c3", "rccms", {}, { fetchImpl: async () => { calls++; }, now: () => T });
  assert.equal(r.status, "unknown"); assert.equal(calls, 0);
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
