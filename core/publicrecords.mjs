// Public record reconciliation adapters.
// Karnataka does not publish an open API for Kaveri, Bhoomi, CERSAI or e-Courts.
// Two implementations share one interface:
//   - manual: an operator types EC rows, CERSAI result and e-Courts result into a form (with operator + timestamp)
//   - stub:   labelled synthetic fixture data for the demo

import { reconcile } from "./ledger.mjs";

export function manualAdapter(input = {}) {
  return {
    mode: "manual",
    label: "Manual operator entry (no open Kaveri/Bhoomi/CERSAI/e-Courts API)",
    lookup() {
      return {
        mode: "manual",
        label: "Manual operator entry (no open Kaveri/Bhoomi/CERSAI/e-Courts API)",
        operator: input.operator || "Unnamed operator",
        recordedAt: input.recordedAt || new Date().toISOString(),
        ecRows: input.ecRows || [],
        cersai: input.cersai || { status: "clear" },
        ecourts: input.ecourts || { status: "clear" },
        notice: input.notice || null,
      };
    },
  };
}

export function stubAdapter(fixture = {}) {
  return {
    mode: "stub",
    label: "Synthetic stub (demo fixture, not a live government API)",
    lookup() {
      return {
        mode: "stub",
        label: "Synthetic stub (demo fixture, not a live government API)",
        operator: "synthetic-fixture",
        recordedAt: fixture.recordedAt || "2026-12-15T00:00:00.000Z",
        ecRows: fixture.ecRows || [],
        cersai: fixture.cersai || { status: "clear" },
        ecourts: fixture.ecourts || { status: "clear" },
        notice: fixture.notice || null,
      };
    },
  };
}

export function reconcilePublicRecords(entries = [], publicData = {}) {
  const ecRows = publicData.ecRows || [];
  const reconciledEntries = entries.map((e) => reconcile(e, ecRows));

  const openEncumbrances = [];
  for (const row of ecRows) {
    if ((row.kind === "mortgage" || row.kind === "attachment" || row.kind === "charge") && !row.discharged) {
      openEncumbrances.push({
        source: "EC",
        ref: row.registeredNo || row.docRef || "EC entry",
        detail: row.detail || `${row.kind} by ${row.assertedBy || "lender"} with no discharge`,
      });
    }
  }
  if (publicData.cersai && publicData.cersai.status && !/clear|none|discharged|satisfied/i.test(publicData.cersai.status)) {
    openEncumbrances.push({
      source: "CERSAI",
      ref: publicData.cersai.ref || "CERSAI",
      detail: publicData.cersai.detail || `CERSAI security interest: ${publicData.cersai.status}`,
    });
  }

  const pendingLitigation = publicData.ecourts && publicData.ecourts.status && !/clear|none|disposed/i.test(publicData.ecourts.status)
    ? { caseNo: publicData.ecourts.caseNo || "unspecified", detail: publicData.ecourts.detail || "Pending suit (TPA s.52)" }
    : null;

  let noticeOpen = null;
  if (publicData.notice) {
    const n = publicData.notice;
    const requiredDays = n.registered ? 7 : 15; // Sakala notice periods (S-SAKALA)
    if (n.objectionOnRecord) {
      noticeOpen = { reason: "objection", detail: n.objectionDetail || "Objection on record during statutory notice period" };
    } else if (typeof n.daysElapsed === "number" && n.daysElapsed < requiredDays) {
      noticeOpen = { reason: "window_open", detail: `Statutory ${requiredDays}-day notice period still open (${n.daysElapsed} of ${requiredDays} days elapsed)` };
    }
  }

  return {
    adapterMode: publicData.mode || "stub",
    adapterLabel: publicData.label || "Synthetic stub",
    operator: publicData.operator || null,
    recordedAt: publicData.recordedAt || null,
    openEncumbrances,
    pendingLitigation,
    noticeOpen,
    reconciledEntries,
  };
}
