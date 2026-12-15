import { test } from "node:test";
import assert from "node:assert/strict";
import { inspectDeed, certifiedCopyApplication } from "../core/deed.mjs";
import { PAGE_STATES } from "../core/capture.mjs";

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

test("an incomplete deed gets an s.57 certified-copy application, never a conclusion", () => {
  const deed = { docNo: "112/2018", bookNo: "Book I", regDate: "14/06/2018", sro: "Doddaballapura", totalPages: 3,
    pages: [{ pageNo: 1, sharpness: 90 }, { pageNo: 2, torn: true }, { pageNo: 3, sharpness: 90 }] };
  const app = certifiedCopyApplication(deed, { id: "t-1", title: "Torn deed (synthetic)" });
  assert.equal(app.section, "Registration Act 1908, s.57");
  assert.equal(app.neverLenderFile, true);
  assert.ok(app.application_kn.length > 0);
  assert.equal(app.fields.bookNumber, "Book I");
});
