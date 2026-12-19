// Identifiers are cut from every message before it goes to Lyzr; names and land facts stay.
import test from "node:test"; import assert from "node:assert/strict";
import { redact, verhoeff } from "../core/redact.mjs";

test("redact: Aadhaar (Verhoeff-valid), phone, email and PAN are removed; names, survey and Land ID stay", () => {
  const r = redact("Gowramma, wife. Aadhaar 2341 2341 2346, mobile +91 98450 12345, gowri@example.in, PAN ABCDE1234F. Sy. No. 112/3, Land ID 6057 5700 0209, died 03/02/2021.");
  assert.deepEqual(r.counts, { aadhaar: 1, phone: 1, email: 1, pan: 1 });
  for (const keep of ["Gowramma", "112/3", "6057 5700 0209", "03/02/2021"]) assert.ok(r.text.includes(keep), keep);
  for (const gone of ["2341 2341 2346", "98450", "gowri@", "ABCDE1234F"]) assert.ok(!r.text.includes(gone), gone);
});
test("redact: a 12-digit number that fails the Verhoeff check is not taken for an Aadhaar; Kannada digits are read", () => {
  assert.equal(verhoeff("234123412346"), true); assert.equal(verhoeff("605757000209"), false);
  assert.equal(redact("ref 6057 5700 0209").counts.aadhaar, 0);
  assert.equal(redact("ಆಧಾರ್ ೨೩೪೧ ೨೩೪೧ ೨೩೪೬").counts.aadhaar, 1);
  assert.equal(redact("ಫೋನ್ 9845012345").counts.phone, 1);
});
