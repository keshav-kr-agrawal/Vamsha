// Heir shares under the Hindu Succession Act, 1956, sections 8 and 10 (a male Hindu's separate property,
// Class I heirs). This is the rule set Vamsha computes with; anything outside it is routed to a person.
//   Rule 1: the widow (or all widows together) take one share.
//   Rule 2: each surviving son, each surviving daughter and the mother take one share each.
//   Rule 3: the heirs in the branch of each predeceased son or daughter together take one share.
//   Rule 4: within a predeceased son's branch, his widow and his surviving children take equal portions;
//           within a predeceased daughter's branch, her surviving children take equal portions.
import { Frac, sum } from "./fraction.mjs";

export const RULESET = "Hindu Succession Act 1956, s.8 + s.10 (Class I, male intestate, separate property)";

// family: { owner:{name, died}, members:[{id,name,relation,alive,died?,parent?}] }
// relation: widow | son | daughter | mother | grandson | granddaughter | son_widow
export function computeShares(family) {
  const out = [];
  const routed = [];
  const m = family.members || [];
  const ownerDied = family.owner?.died ? new Date(family.owner.died) : null;
  const aliveAtOwnerDeath = (p) => p.alive || (p.died && ownerDied && new Date(p.died) > ownerDied);

  for (const p of m) if (p.alive === false && p.died && ownerDied && new Date(p.died) > ownerDied && ["son", "daughter", "widow", "mother"].includes(p.relation))
    routed.push({ id: p.id, why: `${p.name} died after the owner; their share passes by their own succession (outside this rule set)` });

  const widows = m.filter((p) => p.relation === "widow" && aliveAtOwnerDeath(p));
  const children = m.filter((p) => p.relation === "son" || p.relation === "daughter");
  const mother = m.filter((p) => p.relation === "mother" && aliveAtOwnerDeath(p));
  const survivingChildren = children.filter(aliveAtOwnerDeath);
  const predeceased = children.filter((p) => !aliveAtOwnerDeath(p));
  const branches = predeceased.map((c) => ({
    child: c,
    heirs: m.filter((x) => x.parent === c.id && (
      ((x.relation === "grandson" || x.relation === "granddaughter") && aliveAtOwnerDeath(x)) ||
      (x.relation === "son_widow" && c.relation === "son" && aliveAtOwnerDeath(x)))),
  })).filter((b) => b.heirs.length);

  const units = (widows.length ? 1 : 0) + survivingChildren.length + mother.length + branches.length;
  if (units === 0) return { ok: false, shares: [], routed: [...routed, { why: "No Class I heir found; outside this rule set" }], ruleset: RULESET };
  const one = new Frac(1n, BigInt(units));

  widows.forEach((w) => out.push({ id: w.id, name: w.name, relation: w.relation, share: one.div(widows.length), rule: widows.length > 1 ? "s.10 Rule 1 (widows share one portion)" : "s.10 Rule 1" }));
  survivingChildren.forEach((c) => out.push({ id: c.id, name: c.name, relation: c.relation, share: one, rule: "s.10 Rule 2" }));
  mother.forEach((x) => out.push({ id: x.id, name: x.name, relation: x.relation, share: one, rule: "s.10 Rule 2" }));
  branches.forEach((b) => b.heirs.forEach((h) => out.push({ id: h.id, name: h.name, relation: h.relation, share: one.div(b.heirs.length), rule: `s.10 Rules 3-4 (branch of ${b.child.name})` })));

  const total = sum(out.map((x) => x.share));
  return { ok: total.isOne(), total, shares: out, routed, ruleset: RULESET };
}
