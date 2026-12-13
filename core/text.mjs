// Text helpers shared by the reader and the verifier: Kannada digits, name keys, extents, dates.
const KN_DIGITS = "೦೧೨೩೪೫೬೭೮೯";
export const toAsciiDigits = (s) => String(s).replace(/[೦-೯]/g, (c) => String(KN_DIGITS.indexOf(c)));
export const toKannadaDigits = (s) => String(s).replace(/[0-9]/g, (c) => KN_DIGITS[+c]);

// A phonetic key for Kannada names written in Latin script. Spellings of one name collapse to one key
// (Ramaiah, Ramayya, RAMAIAH -> "ramaya"); different names stay different (Ramappa -> "ramapa").
export function nameKey(name) {
  let s = String(name).toLowerCase()
    .replace(/\b(bin|binti|w\/o|s\/o|d\/o|late|sri|smt|shri)\b\.?/g, " ")
    .replace(/[^a-z\s]/g, " ");
  const tokens = s.split(/\s+/).filter((t) => t.length > 1); // initials (K., M) dropped
  return tokens.map((t) => t
    .replace(/aiah$/, "aya").replace(/iah$/, "iya")
    .replace(/ai/g, "ay").replace(/aa/g, "a").replace(/ee/g, "i").replace(/oo/g, "u")
    .replace(/th/g, "t").replace(/dh/g, "d").replace(/sh/g, "s").replace(/w/g, "v").replace(/z/g, "j")
    .replace(/(.)\1+/g, "$1").replace(/h$/, "").replace(/(.)\1+/g, "$1")).join(" ");
}
// The given name is the first token that is not the father's name after "bin"/"s/o".
export function givenName(name) {
  const head = String(name).split(/\b(?:bin|s\/o|d\/o|w\/o)\b/i)[0];
  return nameKey(head);
}
export const sameName = (a, b) => givenName(a) === givenName(b);

// Extents in Karnataka records are written acres-guntas ("3-16"); 1 acre = 40 guntas.
export function parseExtent(s) {
  const m = toAsciiDigits(s).match(/(\d+)\s*[-.]\s*(\d+)/);
  if (!m) return null;
  const acres = +m[1], guntas = +m[2];
  return { acres, guntas, total: acres * 40 + guntas, valid: guntas < 40 };
}
export const fmtExtent = (g) => `${Math.floor(g / 40)}-${String(g % 40).padStart(2, "0")}`;

export function parseDate(s) {
  const m = toAsciiDigits(s).match(/(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})/);
  if (!m) return null;
  const d = new Date(Date.UTC(+m[3], +m[2] - 1, +m[1]));
  return isNaN(d) ? null : d;
}
export const fmtDate = (d) => d ? `${String(d.getUTCDate()).padStart(2, "0")}/${String(d.getUTCMonth() + 1).padStart(2, "0")}/${d.getUTCFullYear()}` : "";

// Aadhaar-style 12-digit numbers are masked before anything leaves the case.
export const maskIds = (s) => String(s).replace(/\b(\d{4})[\s-]?(\d{4})[\s-]?(\d{4})\b/g, "XXXX XXXX $3");

export function normSurvey(s) {
  return toAsciiDigits(s).replace(/\s+/g, "").replace(/[*]/g, "").toUpperCase();
}
