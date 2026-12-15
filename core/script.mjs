// Historical Kannada script normalisation, Kannada digit conversion, and pre-decimal currency parsing.
// Obsolete letters (ಱ -> ರ, ೞ -> ಳ) are normalised while preserving the original span so the UI can show both side by side.
import { toAsciiDigits } from "./text.mjs";

export const ARCHAIC_LETTERS = [
  { from: "ಱ", to: "ರ", name: "Kannada letter rra (U+0CB1) -> ra (U+0CB0)" },
  { from: "ೞ", to: "ಳ", name: "Kannada letter lla (U+0CDE) -> lla (U+0CB3)" },
];

export function normaliseScript(text) {
  const raw = String(text ?? "");
  const spans = [];
  let normalised = "";
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    const rule = ARCHAIC_LETTERS.find((r) => r.from === ch);
    if (rule) {
      spans.push({ index: i, from: rule.from, to: rule.to, rule: rule.name });
      normalised += rule.to;
    } else {
      normalised += ch;
    }
  }
  const withDigits = toAsciiDigits(normalised);
  const digitConverted = withDigits !== normalised;
  return {
    raw,
    normalised: withDigits,
    scriptNormalised: normalised,
    spans,
    digitConverted,
  };
}

export function normaliseDigitsWithOriginal(text) {
  const raw = String(text ?? "");
  const ascii = toAsciiDigits(raw);
  return { raw, ascii, converted: raw !== ascii };
}

// Parses pre-decimal currency: rupees (ರೂ), annas (ಆಣೆ), cash/pies (ಕಾಸು).
// Never converts to modern decimal rupees silently.
export function parseLegacyCurrency(text) {
  const raw = String(text ?? "").trim();
  const ascii = toAsciiDigits(raw);
  const ruM = ascii.match(/(?:ರೂ\.?|Rs\.?)\s*(\d+)/i);
  const anM = ascii.match(/(\d+)\s*(?:ಆಣೆ|anna[s]?)/i);
  const caM = ascii.match(/(\d+)\s*(?:ಕಾಸು|cash|pie[s]?)/i);
  if (!ruM && !anM && !caM) return null;
  return {
    rupees: ruM ? +ruM[1] : 0,
    annas: anM ? +anM[1] : 0,
    cash: caM ? +caM[1] : 0,
    system: "pre-decimal",
    raw,
    note: "Pre-decimal currency (rupees, annas, cash); not converted to modern rupees without a dated conversion rate.",
  };
}
