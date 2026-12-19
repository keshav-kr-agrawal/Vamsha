// The heir checklist: who must be on the mutation and sign, daughters included, checked against the family tree
// (vamshavruksha) certificate and against what the family said, under the law that applies.
//
// What this file never does: decide that two names are one person, drop an absent heir, or file a share.
// The "default shares" it can show are the statute's rule in words (HSA s.10), labelled "what the law gives if
// there is no will, not a ruling". They are never written to a form, a filing pack or the case log.
import { byKind, multi, val } from "./case.mjs";
import { fact } from "./facts.mjs";
import { lawRef } from "./law.mjs";

const REL = { wife: "widow", husband: "husband", son: "son", daughter: "daughter", mother: "mother", father: "father" };
const relOf = (label) => REL[String(label || "").trim().toLowerCase()] || "other";

// The first group of heirs who take, by law and by the sex of the deceased (HSA s.8 Class I / s.15(1)(a)).
const FIRST = {
  male: { law: "HSA-8", rels: ["widow", "son", "daughter", "mother"], note: "Class I heirs (HSA s.8 Schedule). The father is a Class II heir and takes only if there is no Class I heir." },
  female: { law: "HSA-15", rels: ["husband", "son", "daughter"], note: "First entry under HSA s.15(1)(a). Her mother and father come after her husband's heirs. Land she inherited from her parents follows s.15(2)." },
};

export function heirChecklist(st) {
  const tree = byKind(st, "family_tree")[0];
  const members = tree ? multi(tree, "member").map((f) => ({ name: f.value, rel: relOf(f.label), label: f.label })) : [];
  const law = fact(st, "law"), sex = fact(st, "deceasedSex");
  const out = { tree: !!tree, deceased: tree ? val(tree, "deceased") : null, members, law, sex, rows: [], questions: [], problems: [], basis: null, defaultShares: null };
  const problem = (colour, id, title, why, laws, next, code) => out.problems.push({ colour, id, title, why, law: laws.map(lawRef), next, code });
  const ask = (key, why) => out.questions.push({ key, why });

  if (!law) ask("law", "The checklist depends on which succession law applies.");
  else if (law !== "hindu") problem("AMBER", "heirs:personal-law", "This family's succession follows its personal law",
    "Vamsha's built-in heir checklist covers the Hindu Succession Act only. A person who knows the applicable law must list the heirs.", ["PERSONAL-LAW"], "Refer to the DLSA legal-aid desk or a lawyer for the heir list; the office records the shares.", "C18");
  if (!sex) ask("deceasedSex", "Who inherits first differs for a man (s.8) and a woman (s.15).");
  if (!tree) problem("AMBER", "heirs:no-tree", "No family tree certificate yet", "The heirs can't be checked without the vamshavruksha certificate.", ["KLR-128", "MUTATION-DOCS"], "Apply for it at the Nadakacheri from this desk (affidavit draft, two witnesses, e-KYC).", "C3");
  if (law !== "hindu" || !sex || !tree) return out;

  const first = FIRST[sex]; out.basis = { law: lawRef(first.law), note: first.note };
  const has = (rel) => members.filter((m) => m.rel === rel);
  for (const m of members) {
    const isFirst = first.rels.includes(m.rel);
    out.rows.push({ name: m.name, rel: m.label, mustSign: isFirst, why: isFirst ? `${m.label}: an heir in the first group (${lawRef(first.law).cite})` : `${m.label}: not in the first group; takes only if no one in it survives` });
  }

  // Compare what the family said with the certificate. Counting only: Vamsha never matches two spellings to one person.
  const sons = fact(st, "sonsSaid"), daughters = fact(st, "daughtersSaid");
  if (daughters == null) ask("daughtersSaid", "Ask how many daughters, married or not. A daughter is an equal heir.");
  else if (+daughters > has("daughter").length) problem("RED", "heirs:daughter-missing", `${+daughters - has("daughter").length} daughter(s) the family named are not on the family tree certificate`,
    `The family said ${daughters} daughter(s); the certificate lists ${has("daughter").length}. A daughter is a Class I heir like a son, and a coparcener by birth in ancestral land. She cannot be left out; she can give up her share only by a registered release deed, never by a signature on a form.`,
    ["HSA-8", "HSA-6", "REG-17"], "Correct the certificate to include her. Explain her rights to her privately in Kannada. Any release only by registered deed.", "C7");
  if (sons == null) ask("sonsSaid", "Ask how many sons.");
  else if (+sons > has("son").length) problem("AMBER", "heirs:son-missing", `${+sons - has("son").length} son(s) the family named are not on the certificate`, `The family said ${sons}; the certificate lists ${has("son").length}.`, ["HSA-8"], "Correct the family tree certificate before filing.", "C3");

  const spouseRel = sex === "male" ? "widow" : "husband", spouse = fact(st, "spouseAlive");
  if (spouse == null) ask("spouseAlive", `Is the ${sex === "male" ? "wife" : "husband"} alive?`);
  else if (spouse === "yes" && !has(spouseRel).length) problem("AMBER", "heirs:spouse-missing", `The ${sex === "male" ? "widow" : "husband"} is alive but not on the certificate`, "The surviving spouse is an heir in the first group.", [first.law], "Correct the certificate before filing.", "C3");
  if (sex === "male") {
    const mother = fact(st, "motherAlive");
    if (mother == null) ask("motherAlive", "The mother of a man who dies is a Class I heir; certificates often leave her out.");
    else if (mother === "yes" && !has("mother").length) problem("AMBER", "heirs:mother-missing", "The mother is alive but not on the certificate", "The mother of the deceased is a Class I heir with her own share.", ["HSA-8"], "Correct the certificate before filing.", "C3");
  }
  const pre = fact(st, "predeceased");
  if (pre == null) ask("predeceased", "Children of a son or daughter who died earlier inherit that parent's place.");
  else if (pre === "yes") problem("AMBER", "heirs:predeceased", "A predeceased child's family inherits in that child's place", "Their spouse and children are heirs too and must be on the certificate and sign.", [first.law], "Add the branch to the family tree certificate; each adult signs.", "C5");
  const missing = fact(st, "heirMissing");
  if (missing === "yes") problem("RED", "heirs:missing-7y", "An heir has not been heard of for 7 years or more", "An absent heir is never dropped. Only a court can declare a person presumed dead.", ["BSA-111"], "A court declaration first, or the heir's share stays in their name.", "C6");
  const minors = fact(st, "minors");
  if (minors === "yes") problem("AMBER", "heirs:minor", "A minor is an heir", "A minor inherits like anyone else; a guardian signs for them. Selling a minor's share later needs the court's permission.", ["HMGA-8"], "Name the natural guardian on the application; flag any later sale.", "C15");

  // Default shares: the rule in words, only for a Hindu man who died without a will, and only when the checklist is
  // complete. This is what the law gives if there is no will. It is not a ruling and it is never filed.
  const willOnFile = byKind(st, "will").length > 0 || fact(st, "will") !== "none";
  if (sex === "male" && !willOnFile && !out.questions.length && !out.problems.length) {
    const units = [];
    if (has("widow").length) units.push({ who: has("widow").map((m) => m.name).join(" and "), rel: has("widow").length > 1 ? "Widows together" : "Widow" });
    for (const m of [...has("son"), ...has("daughter"), ...has("mother")]) units.push({ who: m.name, rel: m.label });
    out.defaultShares = { filed: false, label: "What the law gives if there is no will. Not a ruling: the revenue office records the shares.",
      rule: lawRef("HSA-10"), rows: units.map((u) => ({ ...u, share: `1 of ${units.length} equal shares` })),
      caveats: ["Applies to land the deceased held on his own. If the land is ancestral (joint family) land, s.6 applies first and the shares differ.",
        "A registered release, partition or a court order changes this. Vamsha never files these shares."] };
  }
  return out;
}
