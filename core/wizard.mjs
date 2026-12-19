// Rules behind the café worker's step-by-step desk (web/cafe.html). Pure functions, shared by the browser and tests.
//
// shares(): what the law says each heir gets when there is NO will, in words ("1 of 5 equal shares"), the same way
// core/heirs.mjs states HSA s.10. Nothing is calculated or filed (rule R4): the revenue office records the shares.
// Only a Hindu man's or woman's self-held land is described; ancestral land (s.6) and other personal laws are referred.
//
// PROBLEMS / ROUTE_QS: the land problem the family walks in with (a death is only one of them).
// verdict(): one plain-language result for the case, worst problem first, each with what to do next.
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
    { k: "docNo", input: "Deed number and year", show: (a) => a.deed === "registered", portal: "kaveri" },
    { k: "ec", q: "Does the EC from Kaveri show this sale?", kn: "ಋಣಭಾರ ಪ್ರಮಾಣಪತ್ರದಲ್ಲಿ ಈ ಕ್ರಯ ಇದೆಯೇ?", opts: [["yes", "Yes", "ಹೌದು"], ["no", "No", "ಇಲ್ಲ"], ["notyet", "Not checked", "ನೋಡಿಲ್ಲ"]], show: (a) => a.deed === "registered" },
    { k: "nameMatch", q: "Seller on the deed is the owner on the RTC?", kn: "ಮಾರಿದವರ ಹೆಸರು ಪಹಣಿಯಲ್ಲಿದೆಯೇ?", opts: YN, show: (a) => a.deed === "registered" },
    { k: "mr", q: "Has the mutation started?", kn: "ಮ್ಯುಟೇಶನ್ ಆರಂಭವಾಗಿದೆಯೇ?", opts: [["yes", "Yes, MR number given", "ಹೌದು"], ["no", "No", "ಇಲ್ಲ"], ["rejected", "Rejected", "ತಿರಸ್ಕೃತ"]], show: (a) => a.deed === "registered", portal: "mutation" },
  ],
  gift: [
    { k: "deed", q: "How was it given?", kn: "ಹೇಗೆ ಕೊಟ್ಟರು?", opts: [["registered", "Registered gift deed", "ನೋಂದಾಯಿತ ದಾನಪತ್ರ"], ["unregistered", "Unregistered paper or by word", "ನೋಂದಾಯಿಸಿಲ್ಲ"], ["will", "It is a will, giver has died", "ಉಯಿಲು"]] },
    { k: "docNo", input: "Deed number and year", show: (a) => a.deed === "registered", portal: "kaveri" },
    { k: "ec", q: "Does the EC from Kaveri show this gift?", kn: "ಋಣಭಾರ ಪ್ರಮಾಣಪತ್ರದಲ್ಲಿ ಇದೆಯೇ?", opts: [["yes", "Yes", "ಹೌದು"], ["no", "No", "ಇಲ್ಲ"], ["notyet", "Not checked", "ನೋಡಿಲ್ಲ"]], show: (a) => a.deed === "registered" },
    { k: "mr", q: "Has the mutation started?", kn: "ಮ್ಯುಟೇಶನ್ ಆರಂಭವಾಗಿದೆಯೇ?", opts: [["yes", "Yes", "ಹೌದು"], ["no", "No", "ಇಲ್ಲ"], ["rejected", "Rejected", "ತಿರಸ್ಕೃತ"]], show: (a) => a.deed === "registered", portal: "mutation" },
  ],
  partition: [
    { k: "allAlive", q: "Are all the owners on the RTC alive?", kn: "ಪಹಣಿಯಲ್ಲಿರುವ ಎಲ್ಲರೂ ಬದುಕಿದ್ದಾರೆಯೇ?", opts: YN },
    { k: "agree", q: "Do all of them agree on the split?", kn: "ಎಲ್ಲರೂ ಹಂಚಿಕೆಗೆ ಒಪ್ಪುತ್ತಾರೆಯೇ?", opts: YN },
    { k: "how", q: "How will it be divided?", kn: "ಹೇಗೆ ಹಂಚುತ್ತಾರೆ?", opts: [["deed", "Registered partition deed", "ನೋಂದಾಯಿತ ವಿಭಾಗಪತ್ರ"], ["court", "Court decree", "ನ್ಯಾಯಾಲಯ ಆದೇಶ"], ["oral", "By word only", "ಬಾಯಿಮಾತು"], ["notyet", "Not decided", "ಇನ್ನೂ ಇಲ್ಲ"]] },
    { k: "docNo", input: "Deed or decree number", show: (a) => a.how === "deed" || a.how === "court", portal: "kaveri" },
    { k: "sketch", q: "Survey sketch for the new parts (11E)?", kn: "11ಇ ನಕ್ಷೆ ಇದೆಯೇ?", opts: [["have", "Have it", "ಇದೆ"], ["applied", "Applied", "ಅರ್ಜಿ ಹಾಕಿದೆ"], ["no", "Not yet", "ಇನ್ನೂ ಇಲ್ಲ"]], portal: "survey" },
  ],
  correction: [
    { k: "what", q: "What is wrong?", kn: "ಏನು ತಪ್ಪಾಗಿದೆ?", opts: [["name", "Name spelling", "ಹೆಸರಿನ ಕಾಗುಣಿತ"], ["extent", "Land size", "ವಿಸ್ತೀರ್ಣ"], ["survey", "Survey or hissa number", "ಸರ್ವೆ / ಹಿಸ್ಸಾ ನಂ."], ["person", "Someone else's name", "ಬೇರೆಯವರ ಹೆಸರು"]] },
    { k: "proof", q: "What proof do they have?", kn: "ಯಾವ ದಾಖಲೆ ಇದೆ?", opts: [["deed", "Old deed or old RTC", "ಹಳೆಯ ಪತ್ರ / ಪಹಣಿ"], ["id", "Only ID cards", "ಗುರುತಿನ ಚೀಟಿ ಮಾತ್ರ"], ["none", "Nothing", "ಏನೂ ಇಲ್ಲ"]] },
  ],
  stuck: [
    { k: "kind", q: "What was applied for?", kn: "ಯಾವುದಕ್ಕೆ ಅರ್ಜಿ?", opts: [["pauti", "Inheritance (pauti)", "ಪೌತಿ"], ["sale", "Sale or gift mutation", "ಕ್ರಯ / ದಾನ"], ["other", "Something else", "ಬೇರೆ"]] },
    { k: "appNo", input: "Application or MR number", portal: "mutation" },
    { k: "status", q: "What happened?", kn: "ಏನಾಯಿತು?", opts: [["pending", "Waiting too long", "ತುಂಬಾ ದಿನದಿಂದ ಬಾಕಿ"], ["rejected", "Rejected", "ತಿರಸ್ಕೃತ"], ["objection", "Someone objected", "ಆಕ್ಷೇಪ ಬಂದಿದೆ"]] },
    { k: "reason", input: "Reason written on the rejection", show: (a) => a.status === "rejected" },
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
  for (const q of visibleQs(route, a)) if (!a[q.k] && !q.input) add("amber", `Not answered: ${q.q.replace(/\?$/, "")}`, "Ask the family and tap an answer.", W);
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
  const add = (level, title, todo, where = null) => out.push({ level, title, todo, where });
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
  const missingQ = [["daughters", "all daughters, married or not"], ["mother", "whether his/her mother is alive"], ["predeceased", "children who died earlier and their families"]].filter(([k]) => !asked[k]).map(([, t]) => t);
  if (ms.length && missingQ.length) add("amber", "Some family questions not asked", `Ask about ${missingQ.join("; ")}.`, "family");
  if (d.sex === "male" && f.landType !== "self" && f.landType !== "ancestral" && w.has !== "yes") add("amber", "Not known if the land was bought or came from the family", "Ask. It changes the shares (daughters and sons hold ancestral land by birth).", "family");

  // Heirs: identity and agreement
  const heirs = heirsOf(c);
  const name = (m) => m.name || REL[m.rel]?.en || "an heir";
  for (const m of heirs) {
    if (m.consent === "disagree") add("red", `${name(m)} does not agree`, "This is a dispute. It goes to the Assistant Commissioner (KLR s.136) or the civil court. Give the DLSA free legal aid contact.", "papers");
    if (m.missing) add("red", `${name(m)} is missing`, "A person missing 7+ years needs a court declaration first. Never leave them off the list.", "papers");
    if (m.age && +m.age < 18) add("amber", `${name(m)} is a minor`, "Name a guardian (usually the mother). Selling a minor's share later needs court permission.", "papers");
    if (m.outside) add("amber", `${name(m)} lives outside Karnataka`, "They can do Aadhaar e-KYC remotely in e-Pauti, or give a registered power of attorney.", "papers");
    if (!m.consent || m.consent === "pending") if (!m.missing) add("amber", `${name(m)} has not given a statement yet`, "Call or meet them. Record their statement and whether they agree.", "papers");
    if (!m.idSeen && !m.missing) add("amber", `ID of ${name(m)} not seen`, "See their Aadhaar card. Write only the last 4 digits.", "papers");
  }

  // Family tree certificate
  if (p.tree === "no" || !p.tree) add("amber", "No family tree certificate (vamshavruksha)", "Print the family statement, get it notarised on Rs 100 stamp paper with 2 witnesses, and apply at the Nadakacheri / Grama One with the applicant's Aadhaar e-KYC.", "papers");
  else if (p.tree === "applied") add("amber", "Family tree certificate applied, not issued yet", "Usually 14 working days (Sakala). Note the application number and check its status.", "papers");
  else if (p.tree === "have" && p.treeMatches === "no") add("red", "The family tree certificate does not list everyone", "Get it corrected before filing. A daughter can give up her share only by a registered release deed, never by being left off.", "papers");
  else if (p.tree === "have" && !p.treeMatches) add("amber", "Family tree certificate not compared with the family list", "Check every name on the certificate against the family list.", "papers");
  }

  out.sort((a, b) => L[a.level] - L[b.level]);
  const level = out.length ? out[0].level : "ok";
  const headline = {
    stop: "Stop: this can't go ahead as asked",
    red: "Needs an officer or the court first",
    amber: `${out.filter((x) => x.level === "amber").length} thing(s) left to do`,
    ok: PROBLEMS[route]?.ok || "Ready",
  }[level];
  const kn = { stop: "ನಿಲ್ಲಿಸಿ: ಹೀಗೆ ಮುಂದುವರಿಯಲು ಆಗದು", red: "ಮೊದಲು ನ್ಯಾಯಾಲಯ / ಅಧಿಕಾರಿ ಬೇಕು", amber: "ಇನ್ನೂ ಕೆಲವು ಕೆಲಸ ಬಾಕಿ ಇದೆ", ok: "ಮುಂದಿನ ಹಂತಕ್ಕೆ ಸಿದ್ಧ" }[level];
  return { level, headline, kn, items: out };
}

// After filing: the stages of a pauti (inheritance mutation) as the revenue office runs it.
export const TRACK = [
  { key: "filed", en: "Form-1 filed with the Village Accountant", kn: "ಫಾರಂ-1 ಸಲ್ಲಿಸಲಾಗಿದೆ", hint: "Write the acknowledgement number." },
  { key: "ekyc", en: "VA did Aadhaar e-KYC of each heir (e-Pauti)", kn: "ವಾರಸುದಾರರ ಇ-ಕೆವೈಸಿ", hint: "Every heir gives an OTP to the Village Accountant." },
  { key: "notice", en: "Public notice: 15 days for objections", kn: "15 ದಿನ ಸಾರ್ವಜನಿಕ ನೋಟಿಸ್", hint: "If anyone objects, the case becomes a dispute." },
  { key: "order", en: "Tahsildar passed the mutation order", kn: "ತಹಶೀಲ್ದಾರ್ ಆದೇಶ", hint: "Sakala limit: 40 working days for an undisputed case." },
  { key: "rtc", en: "New RTC shows the heirs' names", kn: "ಹೊಸ ಪಹಣಿಯಲ್ಲಿ ವಾರಸುದಾರರ ಹೆಸರು", hint: "Fetch the RTC again to check." },
];
