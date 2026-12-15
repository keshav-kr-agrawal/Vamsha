import { test } from "node:test";
import assert from "node:assert/strict";
import { inspectDeed, certifiedCopyApplication } from "../core/deed.mjs";
import { PAGE_STATES } from "../core/capture.mjs";
import { showcase } from "../core/fixtures.mjs";
import { runCase } from "../core/pipeline.mjs";

test("deed missing sub-registrar endorsement or seal is incomplete", () => {
  const d = inspectDeed({
    totalPages: 2,
    pages: [{ pageNo: 1, sharpness: 90 }, { pageNo: 2, sharpness: 90 }],
    parts: {
      partiesAndRecitals: true,
      propertySchedule: true,
      executantSignature: true,
      twoWitnesses: true,
      identifyingWitness: true,
      subRegistrarEndorsement: { docNo: "112/2018", bookNo: "Book I", regDate: "14/06/2018", feeAndStamp: null, sealPresent: false },
    },
  });
  assert.equal(d.complete, false);
  assert.equal(d.endorsementOk, false);
  assert.ok(d.missingParts.some((m) => m.part === "subRegistrarEndorsement"));
});

test("torn page is classified UNREADABLE and not ABSENT", () => {
  const d = inspectDeed({
    totalPages: 3,
    pages: [
      { pageNo: 1, sharpness: 90 },
      { pageNo: 2, torn: true, sharpness: 8 },
      { pageNo: 3, sharpness: 90 },
    ],
    parts: {
      partiesAndRecitals: true,
      propertySchedule: true,
      executantSignature: true,
      twoWitnesses: true,
      identifyingWitness: true,
      subRegistrarEndorsement: { docNo: "112/2018", bookNo: "Book I", regDate: "14/06/2018", feeAndStamp: "Rs 1,240", sealPresent: true },
    },
  });
  assert.equal(d.complete, false);
  assert.equal(d.missingPages.length, 0);
  assert.equal(d.unreadablePages.length, 1);
  assert.equal(d.unreadablePages[0].state, PAGE_STATES.UNREADABLE);
  assert.equal(d.unreadablePages[0].pageNo, 2);
});

test("incomplete case produces s.57 certified-copy application and never a lender file", async () => {
  const c = showcase("torn");
  const st = await runCase(c, { lyzr: null });
  assert.equal(st.outcome, "incomplete");
  assert.equal(st.lenderFile, undefined);
  assert.ok(st.certifiedCopyApp);
  assert.equal(st.certifiedCopyApp.section, "Registration Act 1908, s.57");
  assert.equal(st.certifiedCopyApp.neverLenderFile, true);
  assert.ok(st.certifiedCopyApp.application_kn.length > 0);
  const app = certifiedCopyApplication(c.deed, c);
  assert.equal(app.fields.bookNumber, "Book I");
});
