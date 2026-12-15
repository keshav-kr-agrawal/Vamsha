import { test } from "node:test";
import assert from "node:assert/strict";
import { parcelKey, appendEntry, verifyLedger, reconcile, conflicts, STATUS_LABELS } from "../core/ledger.mjs";
import { sha256 } from "../core/attest.mjs";

const PLACE = { district: "Bengaluru Rural", taluk: "Doddaballapura", hobli: "Kasaba", village: "Hosahalli" };

test("parcelKey builds canonical parcel identifier", () => {
  assert.equal(parcelKey(PLACE, "42/1"), "bengaluru-rural|doddaballapura|kasaba|hosahalli|42/1");
  assert.equal(parcelKey(PLACE, "42", "2"), "bengaluru-rural|doddaballapura|kasaba|hosahalli|42/2");
});

test("hash chain verifies when intact and breaks at the exact edited index", () => {
  const p = parcelKey(PLACE, "42/1");
  let entries = appendEntry([], { parcel: p, kind: "sale", assertedBy: "Ramaiah", assertedShare: "1", docHash: sha256("d1"), registeredNo: "DOC-1", registeredAt: "2020-01-01", source: "public-record" });
  entries = appendEntry(entries, { parcel: p, kind: "sale", assertedBy: "Ramaiah", assertedShare: "1", docHash: sha256("d2"), registeredNo: "DOC-2", registeredAt: "2024-01-01", source: "app-claim" });
  assert.deepEqual(verifyLedger(entries), { ok: true, brokenAt: -1 });

  const tampered = entries.map((e, i) => (i === 0 ? { ...e, assertedShare: "1/2" } : e));
  const res = verifyLedger(tampered);
  assert.equal(res.ok, false);
  assert.equal(res.brokenAt, 0);
});

test("reconcile never promotes an app-claim to public-record without an exact match on doc no, reg date, and transferor", () => {
  const p = parcelKey(PLACE, "42/1");
  const [entry] = appendEntry([], {
    parcel: p, kind: "sale", assertedBy: "Ramaiah", assertedShare: "1",
    docHash: sha256("d1"), registeredNo: "DOC-101/2021", registeredAt: "12/05/2021", source: "app-claim",
  });

  // Wrong doc number -> stays app-claim
  const wrongDoc = reconcile(entry, [{ registeredNo: "DOC-999/2021", registeredAt: "12/05/2021", transferor: "Ramaiah" }]);
  assert.equal(wrongDoc.source, "app-claim");
  assert.equal(wrongDoc.statusLabel, STATUS_LABELS.APP_CLAIM);

  // Wrong date -> stays app-claim
  const wrongDate = reconcile(entry, [{ registeredNo: "DOC-101/2021", registeredAt: "13/05/2021", transferor: "Ramaiah" }]);
  assert.equal(wrongDate.source, "app-claim");

  // Wrong transferor -> stays app-claim
  const wrongPerson = reconcile(entry, [{ registeredNo: "DOC-101/2021", registeredAt: "12/05/2021", transferor: "Ramappa" }]);
  assert.equal(wrongPerson.source, "app-claim");

  // Exact match (allowing spelling variant) -> promoted to public-record
  const matched = reconcile(entry, [{ registeredNo: "DOC-101/2021", registeredAt: "12/05/2021", transferor: "Ramayya" }]);
  assert.equal(matched.source, "public-record");
  assert.equal(matched.statusLabel, STATUS_LABELS.VERIFIED);
});

test("conflicts detects overlapping transfers on the same parcel and reports both hashes and dates", () => {
  const p = parcelKey(PLACE, "42/1");
  const h1 = sha256("deed-1");
  const h2 = sha256("deed-2");
  let entries = appendEntry([], { parcel: p, kind: "sale", assertedBy: "Ramaiah", assertedShare: "1", docHash: h1, registeredNo: "DOC-101", registeredAt: "2021-05-12", source: "public-record" });
  entries = appendEntry(entries, { parcel: p, kind: "sale", assertedBy: "Ramaiah", assertedShare: "1", docHash: h2, registeredNo: "DOC-204", registeredAt: "2024-08-18", source: "app-claim" });
  const c = conflicts(entries);
  assert.equal(c.length, 1);
  assert.equal(c[0].code, "CLAIM_CONFLICT");
  assert.deepEqual(c[0].hashes, [h1, h2]);
  assert.deepEqual(c[0].dates, ["2021-05-12", "2024-08-18"]);
  assert.deepEqual(c[0].shares, ["1", "1"]);
});
