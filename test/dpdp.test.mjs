// Consent before data (DPDP Act 2023 ss.5-6), withdrawal, and erasure that leaves the hash chain intact (s.8(7)).
import test from "node:test"; import assert from "node:assert/strict";
import fs from "node:fs"; import os from "node:os"; import path from "node:path";
import { refuse, reduce } from "../core/case.mjs";
import { NOTICE, noticeHash, dpdpState } from "../core/dpdp.mjs";
import { openStore } from "../core/store.mjs";

const at = "2026-12-19T09:00:00Z";
const open = (real) => [{ type: "open", caseId: "r1", real, at, by: "Meena" }];
const give = (o = {}) => ({ type: "dpdp", action: "given", principal: "Gowramma, wife", lang: "kn", method: "read_aloud", noticeVersion: NOTICE.version, noticeHash: noticeHash(), by: "Meena", at, ...o });
const fact = { type: "fact", key: "ec", value: "no_transfer", by: "Meena", at };

test("dpdp: a real case takes nothing before consent; a demo case is not gated", () => {
  assert.match(refuse(open(true), fact), /consent notice first/);
  assert.match(refuse(open(true), { type: "record", kind: "rtc", by: "Meena", at }), /consent notice first/);
  assert.equal(refuse(open(false), fact), null);
  assert.equal(dpdpState(reduce(open(false))).required, false);
});
test("dpdp: consent must name who agreed, the notice shown (its hash), the language and how it was read", () => {
  const L = open(true);
  assert.match(refuse(L, give({ principal: " " })), /name of the person/);
  assert.match(refuse(L, give({ noticeHash: "0".repeat(64) })), /different notice/);
  assert.match(refuse(L, give({ method: "nodded" })), /read the notice/);
  assert.match(refuse(L, give({ minorsFor: "Kavya (14)" })), /parent or lawful guardian/);
  assert.equal(refuse(L, give({ minorsFor: "Kavya (14)", guardian: "Gowramma, mother" })), null);
  const after = [...L, give()]; assert.equal(refuse(after, fact), null);
  assert.equal(dpdpState(reduce(after)).active, true);
});
test("dpdp: after withdrawal nothing more is taken, and erasure needs the withdrawal first", () => {
  const L = [...open(true), give()];
  assert.match(refuse(L, { type: "dpdp", action: "erased", principal: "Gowramma", by: "Meena", at }), /after consent is withdrawn/);
  const W = [...L, { type: "dpdp", action: "withdrawn", principal: "Gowramma", by: "Meena", at }];
  assert.match(refuse(W, fact), /withdrawn/);
  assert.equal(refuse(W, { type: "dpdp", action: "erased", principal: "Gowramma", by: "Meena", at }), null);
  assert.match(refuse(W, { type: "dpdp", action: "withdrawn", principal: "Gowramma", by: "Meena", at }), /no consent in force/);
});
test("dpdp: the notice has the s.5(1) parts in both languages, and its hash changes if a word changes", () => {
  assert.equal(NOTICE.en.length, NOTICE.kn.length);
  for (const w of [/withdraw/i, /erase/i, /Data Protection Board/, /under 18/]) assert.ok(NOTICE.en.some((l) => w.test(l)), String(w));
  assert.ok(NOTICE.kn.some((l) => /Data Protection Board/.test(l)));
  assert.notEqual(noticeHash({ ...NOTICE, en: [...NOTICE.en.slice(0, -1), "changed"] }), noticeHash());
});
test("store: events are encrypted per case; erase() deletes the key, the chain still verifies, and nothing reads back", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "vamsha-")); const s = openStore(path.join(dir, "e.db"));
  const ev = [...open(true), give(), { ...fact, key: "heirs", value: "Gowramma; Ravi; Kavya" }];
  assert.ok(s.append("r1", ev).ok);
  assert.ok(s.rows("r1").every((r) => r.body.startsWith("enc1:") && !r.body.includes("Gowramma")), "no plain names at rest");
  assert.deepEqual(s.log("r1").map((e) => e.type), ["open", "dpdp", "fact"]);
  const r = s.erase("r1", { by: "Ravi (second operator)" });
  assert.equal(r.ok, true); assert.equal(r.events, 3); assert.equal(r.chainStillVerifies, true);
  assert.deepEqual(s.log("r1"), []); assert.ok(s.verify("r1").ok);
  assert.match(s.append("r1", [fact]).reason, /erased/);
  assert.equal(s.erased("r1").by, "Ravi (second operator)");
  s.close();
});
