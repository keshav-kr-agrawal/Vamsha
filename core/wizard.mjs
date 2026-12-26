// Rules behind the café worker's step-by-step desk (web/cafe.html). Pure functions, shared by the browser and tests.
//
// shares(): what the law says each heir gets when there is NO will, in words ("1 of 5 equal shares"), the same way
// core/heirs.mjs states HSA s.10. Nothing is calculated or filed (rule R4): the revenue office records the shares.
// Only a Hindu man's or woman's self-held land is described; ancestral land (s.6) and other personal laws are referred.
//
// PROBLEMS / ROUTE_QS: the land problem the family walks in with (a death is only one of them).
// verdict(): one plain-language result for the case, worst problem first, each with what to do next.
// nextAction() / journey(): the one thing to do next, and the whole road from today to the new RTC.
// The Kannada for every finding, and where each one gets done, live in core/wizard-kn.mjs.
import { inKannada, PLACES } from "./wizard-kn.mjs";
export { PLACES, knShares, KN_CHECKED } from "./wizard-kn.mjs";
export const REL = {
  spouse: { en: "Wife / Husband", kn: "ಹೆಂಡತಿ / ಗಂಡ" },
  son: { en: "Son", kn: "ಮಗ" },
  daughter: { en: "Daughter", kn: "ಮಗಳು" },
  mother: { en: "Mother", kn: "ತಾಯಿ" },
  father: { en: "Father", kn: "ತಂದೆ" },
  grandchild: { en: "Grandchild (child of a son/daughter who died)", kn: "ಮೊಮ್ಮಗು" },
  childSpouse: { en: "Widow of a son who died", kn: "ಸೊಸೆ (ವಿಧವೆ)" },
};

const alive = (m) => m.alive !== false;
const isChild = (m) => m.rel === "son" || m.rel === "daughter";

// The branch that stands in for a child who died before the deceased.
function branchOf(child, members) {
  return members.filter((m) => m.parentId === child.id && alive(m) &&
    (m.rel === "grandchild" || (m.rel === "childSpouse" && child.rel === "son")));
}

// Groups that take one equal share each; inside a group the share is split equally.
function firstGroup(sex, members) {
  const units = [];
  const spouses = members.filter((m) => m.rel === "spouse" && alive(m));
  if (spouses.length) units.push({ who: spouses, why: sex === "male" ? "widow" : "husband" });
  for (const c of members.filter(isChild)) {
    if (alive(c)) units.push({ who: [c], why: c.rel });
    else { const b = branchOf(c, members); if (b.length) units.push({ who: b, why: `branch of ${c.name || "a child"} who died` }); }
  }
  if (sex === "male") { const mo = members.filter((m) => m.rel === "mother" && alive(m)); if (mo.length) units.push({ who: mo, why: "mother" }); }
  return units;
}

const words = (n) => ["", "one", "two", "three", "four", "five", "six"][n] || String(n);
export function shares({ law, sex, landType, members = [] }) {
  if (law && law !== "hindu") return { refer: "This family follows a different personal law (Muslim, Christian, Parsi or other). Vamsha does not list shares for it: refer to the DLSA legal-aid desk or a lawyer. The office records the shares." };
  if (!law) return { refer: "Ask which succession law applies (religion of the person who died) first." };
  if (!sex) return { refer: "Say whether the person who died was a man or a woman first." };
  if (sex === "male" && landType === "ancestral") return { refer: "Ancestral (joint family) land: HSA s.6 applies first, so sons and daughters hold a part by birth and the shares differ. The revenue office works them out." };
  const units = firstGroup(sex, members);
  if (!units.length) return { refer: sex === "female" ? "No husband, child or grandchild is listed. Her land then goes to her husband's or her parents' heirs (HSA s.15). A person who knows the law must list them." : "No wife, child, grandchild or mother is listed. The land then goes to Class II heirs (father, brothers, sisters…). A person who knows the law must list them." };
  const n = units.length; const rows = [];
  units.forEach((u, i) => { for (const m of u.who) rows.push({ id: m.id, name: m.name, rel: m.rel, unit: i, of: n, with: u.who.length,
    text: u.who.length === 1 ? `1 of ${n} equal shares` : `shares 1 of ${n} with ${words(u.who.length - 1)} other${u.who.length > 2 ? "s" : ""}`, why: u.why }); });
  const basis = sex === "female" ? "Hindu Succession Act s.15(1)(a): husband, sons and daughters (and the family of a child who died) take equal shares."
    : "Hindu Succession Act s.8 and s.10: wife, each son, each daughter and his mother take equal shares; a child who died earlier is replaced by their own family.";
  return { basis, rows, units: n, unsure: sex === "male" && landType !== "self" ? "Not known yet whether he bought the land or it came from his family. This assumes he bought it." : null };
}

// Who must agree and sign: everyone who gets a share (no will), or everyone the law names (will).
export function heirsOf(c) {
  const ms = c.family?.members || [];
  const r = shares({ law: c.deceased?.law, sex: c.deceased?.sex, landType: c.family?.landType, members: ms });
  if (r.rows) { const ids = new Set(r.rows.map((x) => x.id)); return ms.filter((m) => ids.has(m.id)); }
  return ms.filter(alive);
}


// ---------- What brought the family in ----------
// A land record that won't change is not always a death. Each problem has its own short list of questions;
// unanswered questions stay amber, answers that block the transfer go red, and nothing is assumed.
export const PROBLEMS = {
  died: { en: "Owner died, name still on the RTC", kn: "ಮಾಲೀಕರು ತೀರಿಕೊಂಡಿದ್ದಾರೆ, ಪಹಣಿಯಲ್ಲಿ ಅವರ ಹೆಸರೇ ಇದೆ", ok: "Ready to file at the Village Accountant", icon: "died" },
  sold: { en: "Bought the land, RTC still shows the seller", kn: "ಖರೀದಿಸಿದ ಜಮೀನು, ಪಹಣಿಯಲ್ಲಿ ಮಾರಿದವರ ಹೆಸರು", ok: "Ready to ask for the mutation", icon: "sold" },
  gift: { en: "Given by a living owner (gift)", kn: "ಬದುಕಿರುವ ಮಾಲೀಕರು ದಾನ ಕೊಟ್ಟಿದ್ದಾರೆ", ok: "Ready to ask for the mutation", icon: "gift" },
  partition: { en: "Family wants to divide the land", kn: "ಕುಟುಂಬ ಜಮೀನು ಹಂಚಿಕೊಳ್ಳಬೇಕು", ok: "Ready to register the partition", icon: "partition" },
  correction: { en: "Name, size or number wrong on the RTC", kn: "ಪಹಣಿಯಲ್ಲಿ ಹೆಸರು / ವಿಸ್ತೀರ್ಣ ತಪ್ಪು", ok: "Ready to apply for the correction", icon: "correction" },
  stuck: { en: "Already applied, stuck or rejected", kn: "ಅರ್ಜಿ ಹಾಕಿದೆ, ನಿಂತಿದೆ / ತಿರಸ್ಕೃತ", ok: "Ready to follow up", icon: "stuck" },
  check: { en: "Selling or taking a loan: is it clean?", kn: "ಮಾರಾಟ / ಸಾಲ: ಜಮೀನು ಸರಿಯಾಗಿದೆಯೇ?", ok: "Nothing found against the land, as of now", icon: "check" },
  dispute: { en: "Someone else claims the land", kn: "ಬೇರೆಯವರು ಜಮೀನು ತಮ್ಮದು ಎನ್ನುತ್ತಾರೆ", ok: "", icon: "dispute" },
};
const YN = [["yes", "Yes", "ಹೌದು"], ["no", "No", "ಇಲ್ಲ"]];
// q: question · opts: [value, English, Kannada] · input: a typed reference · portal: GOV key · show(a): when to ask
export const ROUTE_QS = {
  sold: [
    { k: "deed", q: "How was it bought?", kn: "ಹೇಗೆ ಖರೀದಿಸಿದರು?", opts: [["registered", "Registered sale deed", "ನೋಂದಾಯಿತ ಕ್ರಯಪತ್ರ"], ["agreement", "Agreement on stamp paper only", "ಕರಾರು ಮಾತ್ರ"], ["oral", "By word and cash only", "ಬಾಯಿಮಾತು"]] },
    { k: "docNo", input: "Deed number and year", kn: "ಪತ್ರದ ಸಂಖ್ಯೆ ಮತ್ತು ವರ್ಷ", show: (a) => a.deed === "registered", portal: "kaveri" },
    { k: "ec", q: "Does the EC from Kaveri show this sale?", kn: "ಋಣಭಾರ ಪ್ರಮಾಣಪತ್ರದಲ್ಲಿ ಈ ಕ್ರಯ ಇದೆಯೇ?", opts: [["yes", "Yes", "ಹೌದು"], ["no", "No", "ಇಲ್ಲ"], ["notyet", "Not checked", "ನೋಡಿಲ್ಲ"]], show: (a) => a.deed === "registered" },
    { k: "nameMatch", q: "Seller on the deed is the owner on the RTC?", kn: "ಮಾರಿದವರ ಹೆಸರು ಪಹಣಿಯಲ್ಲಿದೆಯೇ?", opts: YN, show: (a) => a.deed === "registered" },
    { k: "mr", q: "Has the mutation started?", kn: "ಮ್ಯುಟೇಶನ್ ಆರಂಭವಾಗಿದೆಯೇ?", opts: [["yes", "Yes, MR number given", "ಹೌದು"], ["no", "No", "ಇಲ್ಲ"], ["rejected", "Rejected", "ತಿರಸ್ಕೃತ"]], show: (a) => a.deed === "registered", portal: "mutation" },
  ],
  gift: [
    { k: "deed", q: "How was it given?", kn: "ಹೇಗೆ ಕೊಟ್ಟರು?", opts: [["registered", "Registered gift deed", "ನೋಂದಾಯಿತ ದಾನಪತ್ರ"], ["unregistered", "Unregistered paper or by word", "ನೋಂದಾಯಿಸಿಲ್ಲ"], ["will", "It is a will, giver has died", "ಉಯಿಲು"]] },
    { k: "docNo", input: "Deed number and year", kn: "ಪತ್ರದ ಸಂಖ್ಯೆ ಮತ್ತು ವರ್ಷ", show: (a) => a.deed === "registered", portal: "kaveri" },
    { k: "ec", q: "Does the EC from Kaveri show this gift?", kn: "ಋಣಭಾರ ಪ್ರಮಾಣಪತ್ರದಲ್ಲಿ ಇದೆಯೇ?", opts: [["yes", "Yes", "ಹೌದು"], ["no", "No", "ಇಲ್ಲ"], ["notyet", "Not checked", "ನೋಡಿಲ್ಲ"]], show: (a) => a.deed === "registered" },
    { k: "mr", q: "Has the mutation started?", kn: "ಮ್ಯುಟೇಶನ್ ಆರಂಭವಾಗಿದೆಯೇ?", opts: [["yes", "Yes", "ಹೌದು"], ["no", "No", "ಇಲ್ಲ"], ["rejected", "Rejected", "ತಿರಸ್ಕೃತ"]], show: (a) => a.deed === "registered", portal: "mutation" },
  ],
  partition: [
    { k: "allAlive", q: "Are all the owners on the RTC alive?", kn: "ಪಹಣಿಯಲ್ಲಿರುವ ಎಲ್ಲರೂ ಬದುಕಿದ್ದಾರೆಯೇ?", opts: YN },
    { k: "agree", q: "Do all of them agree on the split?", kn: "ಎಲ್ಲರೂ ಹಂಚಿಕೆಗೆ ಒಪ್ಪುತ್ತಾರೆಯೇ?", opts: YN },
    { k: "how", q: "How will it be divided?", kn: "ಹೇಗೆ ಹಂಚುತ್ತಾರೆ?", opts: [["deed", "Registered partition deed", "ನೋಂದಾಯಿತ ವಿಭಾಗಪತ್ರ"], ["court", "Court decree", "ನ್ಯಾಯಾಲಯ ಆದೇಶ"], ["oral", "By word only", "ಬಾಯಿಮಾತು"], ["notyet", "Not decided", "ಇನ್ನೂ ಇಲ್ಲ"]] },
    { k: "docNo", input: "Deed or decree number", kn: "ಪತ್ರ ಅಥವಾ ಆದೇಶದ ಸಂಖ್ಯೆ", show: (a) => a.how === "deed" || a.how === "court", portal: "kaveri" },
    { k: "sketch", q: "Survey sketch for the new parts (11E)?", kn: "11ಇ ನಕ್ಷೆ ಇದೆಯೇ?", opts: [["have", "Have it", "ಇದೆ"], ["applied", "Applied", "ಅರ್ಜಿ ಹಾಕಿದೆ"], ["no", "Not yet", "ಇನ್ನೂ ಇಲ್ಲ"]], portal: "survey" },
  ],
  correction: [
    { k: "what", q: "What is wrong?", kn: "ಏನು ತಪ್ಪಾಗಿದೆ?", opts: [["name", "Name spelling", "ಹೆಸರಿನ ಕಾಗುಣಿತ"], ["extent", "Land size", "ವಿಸ್ತೀರ್ಣ"], ["survey", "Survey or hissa number", "ಸರ್ವೆ / ಹಿಸ್ಸಾ ನಂ."], ["person", "Someone else's name", "ಬೇರೆಯವರ ಹೆಸರು"]] },
    { k: "proof", q: "What proof do they have?", kn: "ಯಾವ ದಾಖಲೆ ಇದೆ?", opts: [["deed", "Old deed or old RTC", "ಹಳೆಯ ಪತ್ರ / ಪಹಣಿ"], ["id", "Only ID cards", "ಗುರುತಿನ ಚೀಟಿ ಮಾತ್ರ"], ["none", "Nothing", "ಏನೂ ಇಲ್ಲ"]] },
  ],
  stuck: [
    { k: "kind", q: "What was applied for?", kn: "ಯಾವುದಕ್ಕೆ ಅರ್ಜಿ?", opts: [["pauti", "Inheritance (pauti)", "ಪೌತಿ"], ["sale", "Sale or gift mutation", "ಕ್ರಯ / ದಾನ"], ["other", "Something else", "ಬೇರೆ"]] },
    { k: "appNo", input: "Application or MR number", kn: "ಅರ್ಜಿ ಅಥವಾ ಎಂ.ಆರ್. ಸಂಖ್ಯೆ", portal: "mutation" },
    { k: "status", q: "What happened?", kn: "ಏನಾಯಿತು?", opts: [["pending", "Waiting too long", "ತುಂಬಾ ದಿನದಿಂದ ಬಾಕಿ"], ["rejected", "Rejected", "ತಿರಸ್ಕೃತ"], ["objection", "Someone objected", "ಆಕ್ಷೇಪ ಬಂದಿದೆ"]] },
    { k: "reason", input: "Reason written on the rejection", kn: "ತಿರಸ್ಕಾರಕ್ಕೆ ಬರೆದಿರುವ ಕಾರಣ", show: (a) => a.status === "rejected" },
  ],
  check: [
    { k: "isOwner", q: "Is the person selling or borrowing the owner on the RTC?", kn: "ಮಾರುವವರು / ಸಾಲ ಪಡೆಯುವವರು ಪಹಣಿ ಮಾಲೀಕರೇ?", opts: YN },
    { k: "ec", q: "EC from Kaveri for the last 30 years?", kn: "30 ವರ್ಷದ ಋಣಭಾರ ಪ್ರಮಾಣಪತ್ರ?", opts: [["clean", "Seen, nothing against it", "ನೋಡಿದೆ, ಸರಿಯಾಗಿದೆ"], ["entries", "Seen, shows a loan or sale", "ಸಾಲ / ಕ್ರಯ ಇದೆ"], ["no", "Not seen", "ನೋಡಿಲ್ಲ"]], portal: "kaveri" },
    { k: "loan", q: "Any loan shown on the RTC?", kn: "ಪಹಣಿಯಲ್ಲಿ ಸಾಲ ಇದೆಯೇ?", opts: [["no", "No", "ಇಲ್ಲ"], ["yes", "Yes", "ಹೌದು"]] },
  ],
  dispute: [
    { k: "who", q: "Who is claiming it?", kn: "ಯಾರು ಹಕ್ಕು ಕೇಳುತ್ತಿದ್ದಾರೆ?", opts: [["family", "Someone in the family", "ಕುಟುಂಬದವರು"], ["outside", "Someone outside", "ಹೊರಗಿನವರು"], ["govt", "The government", "ಸರ್ಕಾರ"]] },
    { k: "filed", q: "Is a case already filed?", kn: "ಪ್ರಕರಣ ದಾಖಲಾಗಿದೆಯೇ?", opts: YN, portal: "ecourts" },
  ],
};
export const visibleQs = (route, a = {}) => (ROUTE_QS[route] || []).filter((q) => !q.show || q.show(a));

function routeItems(route, a, add) {
  const W = "details";
  for (const q of visibleQs(route, a)) if (!a[q.k] && !q.input) add("amber", `Not answered: ${q.q.replace(/\?$/, "")}`, "Ask the family and tap an answer.", W, { at: "desk", q: q.k, kn: `ಉತ್ತರ ಬಾಕಿ: ${q.kn}`, todoKn: "ಕುಟುಂಬವನ್ನು ಕೇಳಿ, ಉತ್ತರ ಒತ್ತಿ." });
  const legalAid = "Give the DLSA free legal aid contact. Vamsha takes no side.";
  if (route === "sold") {
    if (a.deed === "agreement" || a.deed === "oral") add("red", "No registered sale deed: the land has not legally moved", "Only a registered sale deed transfers land (Registration Act s.17, TP Act s.54). The seller, or their heirs, must register one at the Sub-Registrar. If they refuse, it is a civil court matter. " + legalAid, W);
    if (a.deed === "registered") {
      if (!a.docNo) add("amber", "Deed number not written", "Copy the document number and year from the deed.", W);
      if (a.ec === "no") add("red", "The EC does not show this sale", "Do not go ahead. Ask the Sub-Registrar: the deed may be fake or not indexed yet.", W);
      if (a.nameMatch === "no") add("red", "The seller is not the owner on the RTC", "Check whether it is a spelling difference or a different person. Someone who is not the owner cannot sell the land.", W);
      if (a.mr === "no") add("amber", "Mutation not started", "Kaveri sends the sale to Bhoomi by itself (J-slip). If nothing has started after 30 days, apply at the Nadakacheri with the deed copy.", W);
      if (a.mr === "rejected") add("amber", "The mutation was rejected", "Get the reason in writing. Fix it and reapply, or appeal to the Assistant Commissioner (KLR s.136(2)). Confirm the time limit at the office.", W);
    }
  }
  if (route === "gift") {
    if (a.deed === "unregistered") add("red", "The gift is not registered", "A gift of land counts only by a registered gift deed (TP Act s.123). The giver must register it at the Sub-Registrar while alive.", W);
    if (a.deed === "will") add("stop", "This is a will, not a gift", "Start an \u201cOwner died\u201d case instead. The will is checked there.", W);
    if (a.deed === "registered") {
      if (!a.docNo) add("amber", "Deed number not written", "Copy the document number and year from the deed.", W);
      if (a.ec === "no") add("red", "The EC does not show this gift", "Do not go ahead. Ask the Sub-Registrar.", W);
      if (a.mr === "no") add("amber", "Mutation not started", "Apply at the Nadakacheri with the gift deed copy if it has not started within 30 days.", W);
      if (a.mr === "rejected") add("amber", "The mutation was rejected", "Get the reason in writing, fix it, or appeal to the Assistant Commissioner.", W);
    }
  }
  if (route === "partition") {
    if (a.allAlive === "no") add("amber", "An owner on the RTC has died", "Do that inheritance first (start an \u201cOwner died\u201d case), then the partition.", W);
    if (a.agree === "no") add("red", "Not everyone agrees on the split", "A partition without agreement goes to the civil court. " + legalAid, W);
    if (a.how === "oral") add("amber", "A partition by word is hard to prove", "Write it as a partition deed and register it at the Sub-Registrar. Confirm the stamp duty there.", W);
    if (a.how === "notyet") add("amber", "How to divide is not decided", "The family decides; Vamsha never divides land.", W);
    if ((a.how === "deed" || a.how === "court") && !a.docNo) add("amber", "Deed or decree number not written", "Copy it from the paper.", W);
    if (a.sketch === "no") add("amber", "No survey sketch for the new parts", "Apply for the 11E sketch at the survey office before registering.", W);
    if (a.sketch === "applied") add("amber", "Survey sketch applied, not ready", "Wait for the 11E sketch; the deed needs it.", W);
  }
  if (route === "correction") {
    if (a.what === "name") add("amber", "Name spelling to correct", "Apply to the Tahsildar with Aadhaar and an old RTC or deed showing the right spelling.", W);
    if (a.what === "extent" || a.what === "survey") add("amber", "Land size or number to correct", "Apply to the survey office (ADLR) for measurement, then the Tahsildar corrects the RTC.", W);
    if (a.what === "person") add("red", "Someone else's name is on their land", "This is a dispute: the Assistant Commissioner or the civil court decides. " + legalAid, W);
    if (a.proof === "none") add("amber", "No proof to show", "Get old RTC copies from Bhoomi or certified copies from the taluk office first.", W);
  }
  if (route === "stuck") {
    if (!a.appNo) add("amber", "Application number not written", "Copy it from the acknowledgement slip.", W);
    if (a.status === "pending") add("amber", "Waiting past the time limit", "Check the status on Bhoomi. If it is past the Sakala limit, file a Sakala complaint.", W);
    if (a.status === "rejected") add("amber", "Application rejected", "Fix the reason and reapply, or appeal to the Assistant Commissioner (KLR s.136(2)).", W);
    if (a.status === "objection") add("red", "Someone objected", "It is now a dispute heard by the officer. " + legalAid, W);
  }
  if (route === "check") {
    if (a.isOwner === "no") add("red", "The person is not the owner on the RTC", "Only the owner can sell or borrow against the land.", W);
    if (a.ec === "entries") add("amber", "The EC shows a loan or sale", "Read each entry. A loan must be closed or the bank told before a sale.", W);
    if (a.loan === "yes") add("amber", "A loan is shown on the RTC", "Get a no-dues letter from the bank before selling.", W);
  }
  if (route === "dispute") {
    add("red", "This is a dispute", (a.who === "govt" ? "If the government says it is government land, the Tahsildar and the AC hear it. " : "Revenue matters go to the Assistant Commissioner, ownership to the civil court. ") + legalAid, W);
  }
}

const L = { stop: 0, red: 1, amber: 2, ok: 3 };
export function verdict(c) {
  const out = [];
  const add = (level, title, todo, where = null, more = {}) => out.push(inKannada({ level, title, todo, where, ...more }));
  const land = c.land || {}, d = c.deceased || {}, w = c.will || {}, f = c.family || {}, p = c.papers || {};
  const ms = f.members || [];

  const route = c.problem || "died";
  if (!c.problem) add("amber", "The land problem is not picked", "Ask what brought them in and pick it.", "start");
  if (!c.consent) add("amber", "Family consent not taken", "Read the consent text to the family and tick it.", "start");
  const live = route !== "died";

  // Land
  if (!land.owners?.length) add("amber", "Land record (RTC) not checked yet", "Fetch the RTC from Bhoomi with the survey number, or type the owner name from the family's copy.", "land");
  else if (live) {
    if (land.ownerIndex == null && route !== "check") add("amber", "Not confirmed which RTC owner this is about", "Tap the owner's name on the Land step.", "land");
    if (land.ownerAlive === "no" && route !== "sold" && route !== "dispute") add("amber", "That owner has died", "Their name moves only by inheritance first. Start an \u201cOwner died\u201d case for it.", "land");
    if (land.ownerAlive === "no" && route === "sold") add("amber", "The seller has died since", "A registered deed still stands. The office may ask the seller's heirs for no objection.", "land");
    if (!land.ownerAlive && route !== "check") add("amber", "Not asked whether that owner is alive", "Ask. Never assume.", "land");
  }
  else if (land.ownerMatch === "other") add("stop", "The person who died is not the owner on the RTC", "Inheritance cannot pass land he/she did not own. Tell the family plainly. If they think the record is wrong, the Tahsildar office decides. No fee.", "land");
  else if (land.ownerMatch === "ancestor") add("amber", "An older ancestor's name is still on the RTC", "Do the inheritance for each death in order: first the grandparent's, then the parent's. Open one case per death.", "land");
  else if (!land.ownerMatch) add("amber", "Not confirmed who on the RTC died", "Pick the owner who died on the Land step.", "land");
  if (land.owners?.length && land.source === "typed") add("amber", "Only the family's own RTC copy was used", "A family copy is not proof. Fetch the official RTC from Bhoomi before filing.", "land");
  if (land.owners?.length && land.source === "test") add("amber", "Test RTC in use", "This is sample data for practice. Fetch the real RTC from Bhoomi for a real family.", "land");
  if (land.owners?.length && !land.courtCase) add("amber", "Court cases not checked", "Check e-Chawadi / RCCMS for this survey number and answer the court question.", "land");
  if (land.flags?.courtStay || land.courtCase === "yes") add("red", "A court case or court stay is on this land", "The change waits for the court. Give the family the DLSA free legal aid contact. Nothing can be filed until it ends.", "land");
  if (land.flags?.govRestriction) add("amber", "A government restriction is shown on the RTC", "Inheritance is usually allowed, but sale may need permission. Confirm at the Tahsildar office.", "land");
  if (land.flags?.ongoingMutation) add("amber", "Another change (mutation) is already pending on this land", "Ask the Village Accountant what it is before filing.", "land");

  // A photographed paper that differs from Bhoomi must reach the result, not only the Papers step. `bad` is set by the
  // desk's comparison; a person can clear a name that differs only in spelling or script, never a number or a village.
  if ((c.photos || []).some((p) => p.bad)) add("amber", "A paper does not match the government record", "Trust the government copy. Ask the family where this paper came from.", "photos");

  if (c.track?.objection) add("red", "Someone objected", "It is now a dispute heard by the officer. Give the DLSA free legal aid contact. Vamsha takes no side.", "result");
  if (live) routeItems(route, c.answers || {}, add);
  else {
  // Death
  if (!d.name) add("amber", "Name of the person who died is missing", "Fill it on the Death step.", "death");
  if (d.deathCert === "no") add("amber", "Death not registered", "Register the death late at the taluk office (RBD Act s.13 order). Bring proof such as hospital papers or a panchayat letter.", "death");
  else if (d.deathCert === "lost") add("amber", "Death certificate lost", "Download it again on e-Janma / Seva Sindhu with the family's phone OTP, or ask the registrar for a copy.", "death");
  else if (!d.deathCert) add("amber", "Death certificate not checked", "Ask for the death certificate.", "death");
  if (d.law && d.law !== "hindu") add("amber", "Different personal law", "Vamsha's share rules cover Hindu families only. Send the family to the DLSA legal-aid desk or a lawyer for the list of heirs.", "death");
  if (!d.law || !d.sex) add("amber", "Religion or man/woman not filled", "Fill both on the Death step; the heirs depend on them.", "death");

  // Will
  if (!w.has) add("amber", "Will not asked", "Ask: did the person leave a will?", "will");
  else if (w.has === "unknown") add("amber", "Family is not sure about a will", "If a will was registered, the Sub-Registrar office has it: ask the family to check. Otherwise each heir declares 'no will' in the family statement.", "will");
  else if (w.has === "yes") {
    if (w.accepted === "contested") add("red", "Someone does not accept the will", "A disputed will goes to the civil court (probate). Vamsha takes no side. Refer to the DLSA legal-aid desk.", "will");
    else if (w.accepted !== "all") add("amber", "Not confirmed that every heir accepts the will", "Ask each heir. If all accept, the will is filed with Form-1. If anyone objects, it goes to court.", "will");
    if (w.registered === "no") add("amber", "The will is not registered", "An unregistered will is valid but the officer may ask for its two witnesses or for probate. Keep the original safe.", "will");
    if (!(w.beneficiaries || []).length) add("amber", "Who the will gives the land to is not written down", "Type each person and what the will gives them, exactly as written.", "will");
  }

  // Family
  if (!ms.length) add("amber", "No family members added", "Add every family member on the Family step.", "family");
  const asked = f.asked || {};
  const missingQ = [["daughters", "all daughters, married or not", "ಎಲ್ಲ ಹೆಣ್ಣುಮಕ್ಕಳು (ಮದುವೆಯಾದವರೂ)"], ["mother", "whether his/her mother is alive", "ತಾಯಿ ಬದುಕಿದ್ದಾರೆಯೇ"], ["predeceased", "children who died earlier and their families", "ಮೊದಲೇ ತೀರಿಕೊಂಡ ಮಕ್ಕಳು ಮತ್ತು ಅವರ ಕುಟುಂಬ"]].filter(([k]) => !asked[k]);
  if (ms.length && missingQ.length) add("amber", "Some family questions not asked", `Ask about ${missingQ.map((x) => x[1]).join("; ")}.`, "family", { todoKn: `ಕೇಳಿ: ${missingQ.map((x) => x[2]).join("; ")}.` });
  if (d.sex === "male" && f.landType !== "self" && f.landType !== "ancestral" && w.has !== "yes") add("amber", "Not known if the land was bought or came from the family", "Ask. It changes the shares (daughters and sons hold ancestral land by birth).", "family");

  // Heirs: identity and agreement
  const heirs = heirsOf(c);
  const name = (m) => m.name || REL[m.rel]?.en || "an heir";
  for (const m of heirs) {
    const who = { who: name(m), q: `h-${m.id}` };
    if (m.consent === "disagree") add("red", `${name(m)} does not agree`, "This is a dispute. It goes to the Assistant Commissioner (KLR s.136) or the civil court. Give the DLSA free legal aid contact.", "papers", who);
    if (m.missing) add("red", `${name(m)} is missing`, "A person missing 7+ years needs a court declaration first. Never leave them off the list.", "papers", who);
    if (m.age && +m.age < 18 && !m.guardian) add("amber", `${name(m)} is a minor`, "Name a guardian (usually the mother). Selling a minor's share later needs court permission.", "papers", who);
    if (m.outside && !m.outsideHow) add("amber", `${name(m)} lives outside Karnataka`, "They can do Aadhaar e-KYC remotely in e-Pauti, or give a registered power of attorney.", "papers", who);
    if (!m.consent || m.consent === "pending") if (!m.missing) add("amber", `${name(m)} has not given a statement yet`, "Call or meet them. Record their statement and whether they agree.", "papers", who);
    if (!m.idSeen && !m.missing) add("amber", `ID of ${name(m)} not seen`, "See their Aadhaar card. Write only the last 4 digits.", "papers", who);
  }

  // Family tree certificate
  if (p.tree === "no" || !p.tree) add("amber", "No family tree certificate (vamshavruksha)", "Print the family statement, get it notarised on Rs 100 stamp paper with 2 witnesses, and apply at the Nadakacheri / Grama One with the applicant's Aadhaar e-KYC.", "papers");
  else if (p.tree === "applied") add("amber", "Family tree certificate applied, not issued yet", "Usually 14 working days (Sakala). Note the application number and check its status.", "papers");
  else if (p.tree === "have" && p.treeMatches === "no") add("red", "The family tree certificate does not list everyone", "Get it corrected before filing. A daughter can give up her share only by a registered release deed, never by being left off.", "papers");
  else if (p.tree === "have" && !p.treeMatches) add("amber", "Family tree certificate not compared with the family list", "Check every name on the certificate against the family list.", "papers");
  }

  out.sort((a, b) => L[a.level] - L[b.level]);
  const level = out.length ? out[0].level : "ok";
  const left = out.filter((x) => x.title !== "Test RTC in use").length || out.length; // the practice notice is not work
  const headline = {
    stop: "Stop: this can't go ahead as asked",
    red: "Needs an officer or the court first",
    amber: `${left} ${left === 1 ? "thing" : "things"} left to do`,
    ok: PROBLEMS[route]?.ok || "Ready",
  }[level];
  const kn = { stop: "ನಿಲ್ಲಿಸಿ: ಹೀಗೆ ಮುಂದುವರಿಯಲು ಆಗದು", red: "ಮೊದಲು ನ್ಯಾಯಾಲಯ ಅಥವಾ ಅಧಿಕಾರಿ ಬೇಕು", amber: `ಇನ್ನೂ ${left} ಕೆಲಸ ಬಾಕಿ ಇದೆ`, ok: "ಎಲ್ಲ ಸರಿ, ಮುಂದಿನ ಹಂತಕ್ಕೆ ಸಿದ್ಧ" }[level];
  return { level, headline, kn, items: out };
}

// ---------- The road from today to the new RTC, per problem ----------
// Each stage: who acts, and how long the office may take. `tick` stages are ticked by the worker as they happen; the
// others follow from the case. Times are Sakala limits and notice periods (docs/sources.md, S-SAKALA), never promises.
const J = {
  cafe: { en: "Here: questions, papers, agreement", kn: "ಇಲ್ಲಿ: ಪ್ರಶ್ನೆ, ದಾಖಲೆ, ಒಪ್ಪಿಗೆ", hint: "You and the family, at this desk.", hintKn: "ನೀವು ಮತ್ತು ಕುಟುಂಬ, ಈ ಮೇಜಿನಲ್ಲಿ." },
  tree: { en: "Nadakacheri gives the family tree certificate", kn: "ನಾಡಕಚೇರಿ ವಂಶವೃಕ್ಷ ಪ್ರಮಾಣಪತ್ರ ಕೊಡುತ್ತದೆ", hint: "Usually 14 working days.", hintKn: "ಸಾಮಾನ್ಯವಾಗಿ 14 ಕೆಲಸದ ದಿನ." },
  filed: { tick: 1, en: "Form-1 filed with the Village Accountant", kn: "ಗ್ರಾಮ ಲೆಕ್ಕಾಧಿಕಾರಿಗೆ ಫಾರಂ-1 ಸಲ್ಲಿಸಿ", hint: "Write the acknowledgement number.", hintKn: "ಸ್ವೀಕೃತಿ ಸಂಖ್ಯೆ ಬರೆದಿಡಿ." },
  ekyc: { tick: 1, en: "Each heir gives an Aadhaar OTP (e-Pauti)", kn: "ಪ್ರತಿ ವಾರಸುದಾರರ ಆಧಾರ್ OTP (ಇ-ಪೌತಿ)", hint: "The Village Accountant takes it. You never do.", hintKn: "ಗ್ರಾಮ ಲೆಕ್ಕಾಧಿಕಾರಿ ಪಡೆಯುತ್ತಾರೆ. ನೀವು ಪಡೆಯಬೇಡಿ." },
  notice: { tick: 1, en: "Public notice: 15 days for objections", kn: "ಸಾರ್ವಜನಿಕ ನೋಟಿಸ್: ಆಕ್ಷೇಪಕ್ಕೆ 15 ದಿನ", hint: "If anyone objects, it becomes a dispute.", hintKn: "ಯಾರಾದರೂ ಆಕ್ಷೇಪಿಸಿದರೆ ಅದು ವಿವಾದ." },
  order: { tick: 1, en: "Tahsildar passes the order", kn: "ತಹಶೀಲ್ದಾರ್ ಆದೇಶ", hint: "Sakala limit: 40 working days if nobody objects.", hintKn: "ಸಕಾಲ ಗಡುವು: ಆಕ್ಷೇಪ ಇಲ್ಲದಿದ್ದರೆ 40 ಕೆಲಸದ ದಿನ." },
  rtc: { tick: 1, en: "New RTC shows the heirs' names", kn: "ಹೊಸ ಪಹಣಿಯಲ್ಲಿ ವಾರಸುದಾರರ ಹೆಸರು", hint: "Fetch the RTC again and check.", hintKn: "ಪಹಣಿಯನ್ನು ಮತ್ತೆ ತಂದು ನೋಡಿ." },
};
const deed = { en: "Deed registered at the Sub-Registrar", kn: "ಉಪನೋಂದಣಿ ಕಚೇರಿಯಲ್ಲಿ ಪತ್ರ ನೋಂದಣಿ", hint: "Only a registered deed moves land.", hintKn: "ನೋಂದಾಯಿತ ಪತ್ರ ಮಾತ್ರ ಮಾನ್ಯ." };
const started = { tick: 1, en: "The change (mutation) starts", kn: "ಮ್ಯುಟೇಶನ್ ಆರಂಭ", hint: "Kaveri tells Bhoomi. If nothing in 30 days, apply at the Nadakacheri.", hintKn: "ಕಾವೇರಿಯಿಂದ ಭೂಮಿಗೆ ಹೋಗುತ್ತದೆ. 30 ದಿನದಲ್ಲಿ ಆಗದಿದ್ದರೆ ನಾಡಕಚೇರಿಯಲ್ಲಿ ಅರ್ಜಿ." };
const newRtc = (en, kn) => ({ ...J.rtc, en, kn });
const byDeed = [["cafe", J.cafe], ["deed", deed], ["filed", started],
  ["notice", { ...J.notice, en: "Public notice: 7 days for objections", kn: "ಸಾರ್ವಜನಿಕ ನೋಟಿಸ್: ಆಕ್ಷೇಪಕ್ಕೆ 7 ದಿನ" }],
  ["order", { ...J.order, hint: "Sakala limit: 32 working days if nobody objects.", hintKn: "ಸಕಾಲ ಗಡುವು: ಆಕ್ಷೇಪ ಇಲ್ಲದಿದ್ದರೆ 32 ಕೆಲಸದ ದಿನ." }],
  ["rtc", newRtc("New RTC shows the new owner", "ಹೊಸ ಪಹಣಿಯಲ್ಲಿ ಹೊಸ ಮಾಲೀಕರ ಹೆಸರು")]];
const plainOrder = { tick: 1, en: "The officer decides", kn: "ಅಧಿಕಾರಿ ತೀರ್ಮಾನ", hint: "Ask for the order in writing.", hintKn: "ಆದೇಶವನ್ನು ಬರಹದಲ್ಲಿ ಕೇಳಿ." };
export const JOURNEYS = {
  died: Object.entries(J), sold: byDeed, gift: byDeed,
  partition: [["cafe", J.cafe], ["sketch", { en: "Survey office gives the 11E sketch", kn: "ಭೂಮಾಪನ ಕಚೇರಿ 11ಇ ನಕ್ಷೆ ಕೊಡುತ್ತದೆ", hint: "The deed needs it.", hintKn: "ಪತ್ರಕ್ಕೆ ಅದು ಬೇಕು." }],
    ["deed", { ...deed, en: "Partition deed registered, or court decree", kn: "ವಿಭಾಗಪತ್ರ ನೋಂದಣಿ, ಅಥವಾ ನ್ಯಾಯಾಲಯ ಆದೇಶ" }], ["filed", started], ["order", { ...J.order, hint: "Ask the office for the time limit.", hintKn: "ಗಡುವನ್ನು ಕಚೇರಿಯಲ್ಲಿ ಕೇಳಿ." }],
    ["rtc", newRtc("New RTC shows each part", "ಹೊಸ ಪಹಣಿಯಲ್ಲಿ ಪ್ರತಿ ಭಾಗ")]],
  correction: [["cafe", J.cafe], ["filed", { tick: 1, en: "Applied at the taluk or survey office", kn: "ತಾಲ್ಲೂಕು ಅಥವಾ ಭೂಮಾಪನ ಕಚೇರಿಯಲ್ಲಿ ಅರ್ಜಿ", hint: "Name: Tahsildar. Size or number: survey office first.", hintKn: "ಹೆಸರು: ತಹಶೀಲ್ದಾರ್. ವಿಸ್ತೀರ್ಣ / ನಂಬರ್: ಮೊದಲು ಭೂಮಾಪನ." }], ["order", plainOrder],
    ["rtc", newRtc("New RTC is correct", "ಹೊಸ ಪಹಣಿ ಸರಿಯಾಗಿದೆ")]],
  stuck: [["cafe", J.cafe], ["filed", { tick: 1, en: "Followed up, applied again, or appealed", kn: "ವಿಚಾರಣೆ, ಮತ್ತೆ ಅರ್ಜಿ, ಅಥವಾ ಮೇಲ್ಮನವಿ", hint: "Write the new number.", hintKn: "ಹೊಸ ಸಂಖ್ಯೆ ಬರೆದಿಡಿ." }], ["order", plainOrder], ["rtc", newRtc("New RTC shows the change", "ಹೊಸ ಪಹಣಿಯಲ್ಲಿ ಬದಲಾವಣೆ")]],
  check: [["cafe", J.cafe], ["ec", { en: "EC from Kaveri is read", kn: "ಕಾವೇರಿಯ ಋಣಭಾರ ಪ್ರಮಾಣಪತ್ರ ಓದಲಾಗಿದೆ", hint: "Last 30 years.", hintKn: "ಕಳೆದ 30 ವರ್ಷ." }],
    ["again", { tick: 1, en: "Checked again on the day they sign", kn: "ಸಹಿ ಮಾಡುವ ದಿನ ಮತ್ತೆ ಪರಿಶೀಲನೆ", hint: "A result is good for 72 hours only.", hintKn: "ಫಲಿತಾಂಶ 72 ಗಂಟೆ ಮಾತ್ರ ಮಾನ್ಯ." }]],
  dispute: [["cafe", J.cafe], ["aid", { tick: 1, en: "Family meets the free lawyer (DLSA)", kn: "ಕುಟುಂಬ ಉಚಿತ ವಕೀಲರನ್ನು (DLSA) ಭೇಟಿಯಾಗುತ್ತದೆ", hint: "Give them the case summary.", hintKn: "ಪ್ರಕರಣದ ಸಾರಾಂಶ ಕೊಡಿ." }],
    ["order", { ...plainOrder, en: "The officer or the court decides", kn: "ಅಧಿಕಾರಿ ಅಥವಾ ನ್ಯಾಯಾಲಯದ ತೀರ್ಮಾನ" }], ["rtc", newRtc("RTC changes only after that", "ನಂತರವೇ ಪಹಣಿ ಬದಲಾಗುತ್ತದೆ")]],
};
// Where the case stands on its road. The first stage not yet done is "now"; nothing after it is claimed as done.
export function journey(c, v = verdict(c)) {
  const a = c.answers || {}, p = c.papers || {}, t = c.track || {};
  const auto = {
    cafe: !v.items.some((x) => x.at === "desk" || x.at === "family"),
    tree: p.tree === "have" && p.treeMatches === "yes", deed: a.deed === "registered" || ((a.how === "deed" || a.how === "court") && !!a.docNo),
    sketch: a.sketch === "have", ec: a.ec === "clean" || a.ec === "entries",
  };
  const list = (JOURNEYS[c.problem] || JOURNEYS.died).map(([key, s]) => ({ key, ...s, done: s.tick ? !!t[key] : !!auto[key] }));
  const now = list.findIndex((s) => !s.done);
  return list.map((s, i) => ({ ...s, state: s.done ? "done" : i === now ? "now" : "later" }));
}

// The one thing to do next. Worst first: a block, then what this desk can finish, the family's part, the office, the
// signature (always a person's), then the road after filing.
export function nextAction(c, v = verdict(c), now = Date.now()) {
  // On a practice record the real work comes first; "this is a practice record" is the next step only when nothing else is.
  const rest = v.items.filter((x) => x.title !== "Test RTC in use"), list = rest.length ? rest : v.items;
  const at = (...ks) => list.filter((x) => ks.includes(x.at));
  const one = (kind, x, n = 1) => ({ kind, n, en: x.title, kn: x.kn || x.title, todo: x.todo, todoKn: x.todoKn || x.todo, go: x.where, q: x.q });
  if (!c.problem || !c.consent) return one("desk", v.items.find((x) => x.where === "start"));
  const so = c.signoff, fresh = so && now <= so.expires;
  if (v.level === "stop" || v.level === "red") return fresh ? { kind: "print", en: "Print the slip and explain it to the family", kn: "ಚೀಟಿ ಮುದ್ರಿಸಿ, ಕುಟುಂಬಕ್ಕೆ ವಿವರಿಸಿ" }
    : { ...one("blocked", v.items[0]), sign: true };
  const desk = at("desk"); if (desk.length) return one("desk", desk[0], desk.length);
  const fam = at("family"); if (fam.length) return one("family", fam[0], fam.length);
  if (list.length) return { ...one("office", list[0], list.length), place: PLACES[list[0].at] };
  const filed = Object.keys(c.track || {}).some((k) => (JOURNEYS[c.problem] || []).some(([j, x]) => j === k && x.tick) && c.track[k]);
  if (!fresh && !filed) return so ? { kind: "stale", en: "72 hours have passed: fetch the RTC again", kn: "72 ಗಂಟೆ ಕಳೆದಿದೆ: ಪಹಣಿ ಮತ್ತೆ ತನ್ನಿ", go: "land", q: "find" } : { kind: "sign", en: "Read it once more and sign", kn: "ಮತ್ತೊಮ್ಮೆ ಓದಿ ಸಹಿ ಮಾಡಿ" };
  const s = journey(c, v).find((x) => x.state === "now");
  return s ? { kind: "track", en: s.en, kn: s.kn, key: s.key } : { kind: "finished", en: "Finished", kn: "ಮುಗಿದಿದೆ" };
}
