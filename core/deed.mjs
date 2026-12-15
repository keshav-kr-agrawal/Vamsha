// Anatomy of a registered deed, missing-page test, and Registration Act s.57 certified-copy application.
import { PAGE_STATES, classifyPageState } from "./capture.mjs";

export const DEED_PARTS = [
  { key: "partiesAndRecitals", label: "Parties and recitals", consequence: "Cannot establish who is transferring to whom or the root of title." },
  { key: "propertySchedule", label: "Schedule of property", consequence: "Cannot verify survey number, boundaries, or extent." },
  { key: "executantSignature", label: "Executant's signature", consequence: "Unexecuted draft; does not operate as a conveyance." },
  { key: "twoWitnesses", label: "Two witnesses", consequence: "Attestation requirement incomplete." },
  { key: "identifyingWitness", label: "Identifying witness", consequence: "Registration identity chain incomplete." },
  { key: "subRegistrarEndorsement", label: "Sub-registrar's endorsement (document no., book no., registration date, fee & stamp particulars, seal)", consequence: "Without the endorsement and seal, this is only an unverified copy, not a registered deed." },
];

export function inspectDeed(deed = {}) {
  const missingParts = [];
  const parts = deed.parts || {};

  for (const part of DEED_PARTS) {
    if (part.key === "subRegistrarEndorsement") {
      const e = parts.subRegistrarEndorsement;
      const ok = !!(e && e.docNo && e.bookNo && e.regDate && e.feeAndStamp && e.sealPresent !== false);
      if (!ok) {
        const missingSub = !e ? "entire endorsement & seal" : [
          !e.docNo && "document number",
          !e.bookNo && "book number",
          !e.regDate && "registration date",
          !e.feeAndStamp && "fee & stamp particulars",
          e.sealPresent === false && "sub-registrar seal",
        ].filter(Boolean).join(", ");
        missingParts.push({ part: part.key, label: part.label, missing: missingSub, consequence: part.consequence });
      }
    } else if (!parts[part.key]) {
      missingParts.push({ part: part.key, label: part.label, missing: part.label, consequence: part.consequence });
    }
  }

  // Page numbering & page state check: keep READABLE, UNREADABLE and ABSENT strictly apart.
  const totalPages = deed.totalPages || (deed.pages ? deed.pages.length : 0);
  const pages = deed.pages || [];
  const missingPages = [];
  const unreadablePages = [];

  for (let n = 1; n <= totalPages; n++) {
    const p = pages.find((x) => x.pageNo === n);
    if (!p) {
      missingPages.push({ pageNo: n, state: PAGE_STATES.ABSENT, reason: "page number missing from sequence" });
      continue;
    }
    const cls = classifyPageState(p);
    if (cls.state === PAGE_STATES.ABSENT) {
      missingPages.push({ pageNo: n, state: PAGE_STATES.ABSENT, reason: cls.reason });
    } else if (cls.state === PAGE_STATES.UNREADABLE) {
      unreadablePages.push({ pageNo: n, state: PAGE_STATES.UNREADABLE, reason: cls.reason });
    }
  }

  const complete = missingParts.length === 0 && missingPages.length === 0 && unreadablePages.length === 0;
  const endorsement = parts.subRegistrarEndorsement || {};
  const gapReport = {
    complete,
    missingParts,
    missingPages,
    unreadablePages,
    note: "A torn or faded page is not evidence of fraud or forgery; it prevents a conclusion until a certified copy is obtained under Registration Act s.57.",
  };

  return {
    complete,
    missingParts,
    missingPages,
    unreadablePages,
    endorsementOk: !missingParts.some((m) => m.part === "subRegistrarEndorsement"),
    endorsement,
    gapReport,
  };
}

export function certifiedCopyApplication(deed = {}, kase = {}) {
  const e = deed.parts?.subRegistrarEndorsement || deed.endorsement || {};
  const sro = e.sro || deed.sro || "Sub-Registrar Office (jurisdictional)";
  const docNo = e.docNo || deed.docNo || "[Document No. needed]";
  const bookNo = e.bookNo || deed.bookNo || "Book I";
  const regDate = e.regDate || deed.regDate || "[Registration Date needed]";
  const year = (String(regDate).match(/(\d{4})/) || [])[1] || "[Year]";
  const survey = kase.truth?.fields?.survey || deed.survey || "[Survey No.]";

  return {
    section: "Registration Act 1908, s.57",
    neverLenderFile: true,
    fields: {
      subRegistrarOffice: sro,
      bookNumber: bookNo,
      documentNumber: docNo,
      registrationDate: regDate,
      registrationYear: year,
      surveyNumber: survey,
      applicantName: kase.family?.owner?.name || "[Applicant name]",
    },
    application_en: [
      "APPLICATION FOR CERTIFIED COPY (Registration Act 1908, s.57)",
      `To: The Sub-Registrar, ${sro}`,
      `Subject: Issue of certified copy of registered instrument`,
      `Book No.: ${bookNo} | Document No.: ${docNo} | Registration Date: ${regDate} (Year: ${year})`,
      `Property: Survey No. ${survey}`,
      "Reason: Original deed has torn/unreadable or missing pages; certified copy required to complete record verification.",
      "Note: Obtained by paying the prescribed copying fee at the Sub-Registrar office. Never a lender file.",
    ],
    application_kn: [
      "ದೃಢೀಕೃತ ನಕಲು ಪ್ರತಿಗಾಗಿ ಅರ್ಜಿ (ನೋಂದಣಿ ಕಾಯ್ದೆ 1908, ಕಲಂ 57)",
      `ಗೆ: ಉಪ-ನೋಂದಣಾಧಿಕಾರಿಗಳು, ${sro}`,
      `ವಿಷಯ: ನೋಂದಾಯಿತ ದಸ್ತಾವೇಜಿನ ದೃಢೀಕೃತ ನಕಲು ಪ್ರತಿ ನೀಡುವ ಕುರಿತು`,
      `ಪುಸ್ತಕ ಸಂಖ್ಯೆ: ${bookNo} | ದಸ್ತಾವೇಜು ಸಂಖ್ಯೆ: ${docNo} | ನೋಂದಣಿ ದಿನಾಂಕ: ${regDate} (ವರ್ಷ: ${year})`,
      `ಆಸ್ತಿ ವಿವರ: ಸರ್ವೆ ನಂಬರ್ ${survey}`,
      "ಕಾರಣ: ಮೂಲ ದಸ್ತಾವೇಜಿನ ಪುಟಗಳು ಹರಿದಿರುವುದರಿಂದ / ಅಸ್ಪಷ್ಟವಾಗಿರುವುದರಿಂದ ಪರಿಶೀಲನೆಗೆ ದೃಢೀಕೃತ ನಕಲು ಅಗತ್ಯವಿದೆ.",
    ],
  };
}
