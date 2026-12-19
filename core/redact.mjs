// Personal identifiers are taken out of every message before it leaves for Lyzr (a Data Processor under the
// DPDP Act). Lyzr's own Responsible AI policies are set in Agent Studio's screens, have no Aadhaar type, and its
// "Names" redaction would blank the heir names the agents work on; so the cut is made here, in code, and tested.
// Removed: Aadhaar numbers (12 digits passing the Verhoeff check UIDAI uses, so a 12-digit Bhoomi Land ID rarely
// matches), Indian mobile numbers, email addresses, PAN. Names, relations, survey numbers and dates stay: the
// agents need them, and the consent notice tells the family that Lyzr sees them.
import { toAsciiDigits } from "./text.mjs";

const D = [[0,1,2,3,4,5,6,7,8,9],[1,2,3,4,0,6,7,8,9,5],[2,3,4,0,1,7,8,9,5,6],[3,4,0,1,2,8,9,5,6,7],[4,0,1,2,3,9,5,6,7,8],[5,9,8,7,6,0,4,3,2,1],[6,5,9,8,7,1,0,4,3,2],[7,6,5,9,8,2,1,0,4,3],[8,7,6,5,9,3,2,1,0,4],[9,8,7,6,5,4,3,2,1,0]];
const P = [[0,1,2,3,4,5,6,7,8,9],[1,5,7,6,2,8,3,0,9,4],[5,8,0,3,7,9,6,1,4,2],[8,9,1,6,0,4,3,5,2,7],[9,4,5,3,1,2,6,8,7,0],[4,2,8,6,5,7,3,9,0,1],[2,7,9,3,8,0,6,4,1,5],[7,0,4,6,9,1,3,2,5,8]];
export const verhoeff = (num) => { let c = 0; const d = String(num).split("").reverse().map(Number); for (let i = 0; i < d.length; i++) c = D[c][P[i % 8][d[i]]]; return c === 0; };

export function redact(text) {
  const counts = { aadhaar: 0, phone: 0, email: 0, pan: 0 };
  let s = toAsciiDigits(String(text));
  s = s.replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, () => (counts.email++, "[email removed]"));
  s = s.replace(/\b[A-Z]{5}\d{4}[A-Z]\b/g, () => (counts.pan++, "[PAN removed]"));
  s = s.replace(/(Land\s*ID\s*:?\s*)?\b([2-9]\d{3})[ -]?(\d{4})[ -]?(\d{4})\b/gi, (m, landId, a, b, c) =>
    landId || !verhoeff(a + b + c) ? m : (counts.aadhaar++, "[Aadhaar removed]"));
  s = s.replace(/(?<![\d/])(?:\+91[ -]?|0)?([6-9]\d{4})[ -]?(\d{5})(?![\d/])/g, () => (counts.phone++, "[phone removed]"));
  return { text: s, counts, removed: counts.aadhaar + counts.phone + counts.email + counts.pan };
}
