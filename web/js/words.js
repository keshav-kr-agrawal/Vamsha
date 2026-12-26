// Names and wording the reviewer's desk and the self-test share, in the language on the screen.
import { kn } from "../core/desk-kn.mjs";
const lang = () => vamshaLang.get();
export const S = (en, k) => (lang() === "kn" ? k : en);
// a text from the rules, in the language on the screen (in English, a field's short code becomes its name)
export const K = (s) => (lang() === "kn" ? kn(s) ?? s : String(s ?? "").replace(/(official record: )(\w+)$/, (m, a, k) => a + (FIELD[k] || k).toLowerCase()).replace(/\b(\w+): “/g, (m, k) => (FIELD[k] ? `${FIELD[k]}: “` : m)));
export const FIELD = { village: "Village", taluk: "Taluk", survey: "Survey number", extent: "Total extent", owner: "Owner", ownerExtent: "Owner's extent", khata: "Khata number", mode: "How the owner got it", liabilities: "Loans and liabilities", generated: "Copy made on", name: "Name", father: "Father", died: "Date of death", reg: "Registration number", deceased: "Person who died", testator: "Who wrote the will", date: "Date", registration: "Registration", document: "Document", bequest: "Bequest", witness: "Witness", member: "Family member" };
export const fieldName = (key, label) => { const n = key.match(/\d+$/)?.[0] || "", b = key.replace(/\d+$/, ""); return S(`${FIELD[b] || label || key}${n ? ` ${n}` : ""}`, kn(b) ? `${kn(b)}${n ? ` ${n}` : ""}` : label || key); };
export const NAME = { rtc: ["RTC, family's copy", "ಪಹಣಿ, ಕುಟುಂಬದ ಪ್ರತಿ"], official_rtc: ["RTC, official copy", "ಪಹಣಿ, ಸರ್ಕಾರಿ ಪ್ರತಿ"], death: ["Death certificate", "ಮರಣ ಪ್ರಮಾಣಪತ್ರ"], family_tree: ["Family tree certificate", "ವಂಶವೃಕ್ಷ ಪ್ರಮಾಣಪತ್ರ"], will: ["Will", "ಉಯಿಲು"], ref_signature: ["Earlier signature", "ಹಿಂದಿನ ಸಹಿ"], old_record: ["Old record", "ಹಳೆಯ ದಾಖಲೆ"] };
export const paperTitle = (p) => (NAME[p.kind] ? S(...NAME[p.kind]) : K(p.title)) + (/re-check/.test(p.title) ? S(", fetched again", ", ಮತ್ತೆ ತಂದದ್ದು") : "");
export const nick = (n) => { const m = String(n).match(/^(Meena|Ravi) \(/); return m ? S(m[1], { Meena: "ಮೀನಾ", Ravi: "ರವಿ" }[m[1]]) : n; };
