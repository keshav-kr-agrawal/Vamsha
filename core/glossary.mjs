// Historical and revenue Kannada glossary as auditable data (not prompt text).
// Any term with more than one plausible meaning has needs_human: true and returns alternatives rather than guessing.
import { normaliseScript } from "./script.mjs";
import { sha256, canonicalJson } from "./attest.mjs";

export const GLOSSARY = [
  {
    term: "ಹಿಸ್ಸಾ",
    variants: ["ಹಿಸ್ಸೆ", "hissa"],
    archaic: ["ಹಿಸ್ಸಾ"],
    gloss_en: "Sub-division / share of a survey number",
    gloss_kn: "ಸರ್ವೆ ನಂಬರಿನ ಉಪ-ವಿಭಾಗ",
    meanings: ["Sub-division of a survey number (e.g. 42/1)"],
    needs_human: false,
  },
  {
    term: "ಪೋಟ್ ಖರಾಬ್",
    variants: ["ಪೋಟ್ ಖರಾಬು", "ಖರಾಬು", "pot kharab", "kharab"],
    archaic: ["ಪೋಟ್ ಖರಾಬ್"],
    gloss_en: "Uncultivable portion within a survey number (Type A or Type B)",
    gloss_kn: "ಸಾಗುವಳಿಗೆ ಯೋಗ್ಯವಲ್ಲದ ಭೂಮಿ (ಎ ಅಥವಾ ಬಿ ಖರಾಬ್)",
    meanings: [
      "Type A kharab: uncultivable land in private holding (part of extent)",
      "Type B kharab: public/common land vested in the State (not alienable)",
    ],
    needs_human: true,
  },
  {
    term: "ಖಾತೆ",
    variants: ["ಖಾತಾ", "khata", "khate"],
    archaic: ["ಖಾತೆ"],
    gloss_en: "Revenue account / ledger entry of the holder",
    gloss_kn: "ಭೂಕಂದಾಯ ಲೆಕ್ಕದ ಖಾತೆ",
    meanings: [
      "Khata account number on the RTC",
      "Mutation/assessment account for tax or transfer",
    ],
    needs_human: true,
  },
  {
    term: "ಪಹಣಿ",
    variants: ["ಆರ್.ಟಿ.ಸಿ", "RTC", "pahani"],
    archaic: ["ಪಹಣಿ"],
    gloss_en: "Record of Rights, Tenancy and Crops (RTC / Form 16)",
    gloss_kn: "ಹಕ್ಕು, ಗೇಣಿ ಮತ್ತು ಬೆಳೆಗಳ ದಾಖಲೆ (ನಮೂನೆ 16)",
    meanings: ["Record of Rights, Tenancy and Crops (RTC)"],
    needs_human: false,
  },
  {
    term: "ಇನಾಮ್",
    variants: ["ಇನಾಂ", "inam"],
    archaic: ["ಇನಾಮ್"],
    gloss_en: "Inam tenure land (subject to abolition & re-grant rules)",
    gloss_kn: "ಇನಾಮ್ ಜಮೀನು (ಮರು-ಮಂಜೂರಾತಿಗೆ ಒಳಪಟ್ಟಿದ್ದು)",
    meanings: [
      "Personal/hereditary inam (requires re-grant verification)",
      "Religious/service inam (restricted alienation)",
    ],
    needs_human: true,
  },
  {
    term: "ಸನ್ನಡ್",
    variants: ["ಸನ್ನದು", "sanad", "sannad"],
    archaic: ["ಸನ್ನಡ್"],
    gloss_en: "Official grant deed or warrant of authority",
    gloss_kn: "ಸರ್ಕಾರಿ ಮಂಜೂರಾತಿ ಪತ್ರ ಅಥವಾ ಸನ್ನದು",
    meanings: [
      "Revenue land grant / title sanad",
      "Official appointment or service warrant",
    ],
    needs_human: true,
  },
  {
    term: "ಪಾಲುಪಟ್ಟಿ",
    variants: ["ಪಾಲು ಪಟ್ಟಿ", "palupatti"],
    archaic: ["ಪಾಲುಪಟ್ಟಿ"],
    gloss_en: "Partition / share-division schedule among family members",
    gloss_kn: "ಕುಟುಂಬದ ಆಸ್ತಿ ವಿಭಾಗದ ಪಟ್ಟಿ",
    meanings: [
      "Unregistered family partition memorandum (evidentiary/possession)",
      "Registered partition schedule (creates/extinguishes title)",
    ],
    needs_human: true,
  },
  {
    term: "ಫೋಡಿ",
    variants: ["ಪೋಡಿ", "phodi", "durasth"],
    archaic: ["ಫೋಡಿ"],
    gloss_en: "Survey sub-division and boundary demarcation (phodi / durasth)",
    gloss_kn: "ಸರ್ವೆ ನಂಬರ್ ವಿಭಜನೆ ಮತ್ತು ಗಡಿ ಗುರುತಿಸುವಿಕೆ",
    meanings: ["Survey sub-division (phodi) to carve out separate hissa"],
    needs_human: false,
  },
  {
    term: "ಪೌತಿ",
    variants: ["ಪೌತಿ ಖಾತೆ", "pauti"],
    archaic: ["ಪೌತಿ"],
    gloss_en: "Inheritance mutation after the death of the khatedar",
    gloss_kn: "ಖಾತೆದಾರರ ಮರಣದ ನಂತರದ ವಾರಸುದಾರಿಕೆ ಖಾತೆ",
    meanings: ["Inheritance mutation (pauti khata)"],
    needs_human: false,
  },
  {
    term: "ವಂಶವೃಕ್ಷ",
    variants: ["vamshavruksha"],
    archaic: ["ವಂಶವೃಕ್ಷ"],
    gloss_en: "Family tree certificate issued by the revenue office",
    gloss_kn: "ಕಂದಾಯ ಇಲಾಖೆಯಿಂದ ನೀಡುವ ಕುಟುಂಬ ವಂಶವೃಕ್ಷ",
    meanings: ["Official family tree (vamshavruksha) certificate"],
    needs_human: false,
  },
  {
    term: "ದರಖಾಸ್ತು",
    variants: ["ಮಂಜೂರು", "darkhast", "granted"],
    archaic: ["ದರಖಾಸ್ತು"],
    gloss_en: "Government land grant on application (may carry PTCL/non-alienation)",
    gloss_kn: "ಸರ್ಕಾರಿ ಜಮೀನು ಮಂಜೂರಾತಿ",
    meanings: [
      "SC/ST granted land under PTCL Act (alienation restricted)",
      "General darkhast grant with time-bound non-alienation condition",
    ],
    needs_human: true,
  },
];

export function lookupTerm(token) {
  const norm = normaliseScript(token).normalised.trim().toLowerCase();
  return GLOSSARY.find(
    (row) =>
      row.term.toLowerCase() === norm ||
      row.variants.some((v) => v.toLowerCase() === norm) ||
      row.archaic.some((a) => a.toLowerCase() === norm)
  ) || null;
}

export function scanGlossary(text) {
  const { raw, normalised } = normaliseScript(text);
  const matches = [];
  for (const row of GLOSSARY) {
    const candidates = [row.term, ...row.variants, ...row.archaic];
    const hit = candidates.find((c) => normalised.toLowerCase().includes(c.toLowerCase()) || raw.toLowerCase().includes(c.toLowerCase()));
    if (hit) {
      matches.push({
        term: row.term,
        matched: hit,
        gloss_en: row.gloss_en,
        gloss_kn: row.gloss_kn,
        alternatives: row.meanings,
        needs_human: row.needs_human,
      });
    }
  }
  return matches;
}

export function buildAttestationSheet(kase, extraction = {}, attestation = null) {
  const fields = [];
  const collect = (key, f) => {
    if (!f || typeof f !== "object" || !("state" in f)) return;
    if (f.state !== "CONFIRMED") {
      fields.push({
        field: key,
        doc: f.doc || null,
        line: f.line || null,
        span: f.span || f.raw || "",
        normalised: f.normalised || [],
        state: f.state,
        alternatives: f.alternatives || [],
      });
    }
  };
  for (const [k, v] of Object.entries(extraction)) {
    if (Array.isArray(v)) {
      v.forEach((item, idx) => {
        if (item && typeof item === "object") {
          if ("state" in item) collect(`${k}[${idx}]`, item);
          else for (const [subK, subV] of Object.entries(item)) collect(`${k}[${idx}].${subK}`, subV);
        }
      });
    } else {
      collect(k, v);
    }
  }

  const sheetBody = {
    caseId: kase.id,
    title: kase.title,
    disclaimer_en: "Vamsha is not a licensed deed writer, certified translator, or village accountant. This attestation sheet must be signed by one of those persons before any ambiguous or unreadable reading is relied upon.",
    disclaimer_kn: "ವಂಶಾ ಪರವಾನಗಿ ಪಡೆದ ದಸ್ತಾವೇಜು ಬರಹಗಾರರು, ಪ್ರಮಾಣೀಕೃತ ಅನುವಾದಕರು ಅಥವಾ ಗ್ರಾಮ ಲೆಕ್ಕಿಗರಲ್ಲ. ಅಸ್ಪಷ್ಟ ಅಥವಾ ಓದಲಾಗದ ಪದಗಳನ್ನು ಬಳಸುವ ಮೊದಲು ಇವರಲ್ಲಿ ಒಬ್ಬರು ಈ ಪತ್ರಕ್ಕೆ ಸಹಿ ಮಾಡಬೇಕು.",
    fields,
  };

  const docHash = kase.docHash || sha256(canonicalJson(kase.docs || {}));
  const attestation_hash = attestation
    ? sha256(canonicalJson({ sheetBody, docHash, attested_by: attestation.attested_by, role: attestation.role, attested_at: attestation.attested_at }))
    : null;

  return {
    ...sheetBody,
    docHash,
    attested_by: attestation?.attested_by || null,
    role: attestation?.role || null,
    attested_at: attestation?.attested_at || null,
    attestation_hash,
    signed: !!(attestation?.attested_by && attestation?.role && attestation?.attested_at),
  };
}
