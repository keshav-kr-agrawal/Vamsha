// The café desk's rules layer: every finding has Kannada and a place, one next action, and the road to the new RTC.
import test from "node:test"; import assert from "node:assert/strict";
import { verdict, nextAction, journey, JOURNEYS, PROBLEMS, ROUTE_QS, PLACES, shares, knShares } from "../core/wizard.mjs";
import { KN } from "../core/wizard-kn.mjs";

const land = { owners: [{ name: "RAMAPPA" }], ownerIndex: 0, ownerMatch: "yes", ownerAlive: "yes", courtCase: "no", source: "live", flags: {} };
const heir = (x) => ({ id: "a", rel: "son", name: "Mahesh", age: "40", alive: true, consent: "agree", idSeen: true, ...x });
const died = (x = {}) => ({ problem: "died", consent: true, land, deceased: { name: "RAMAPPA", sex: "male", law: "hindu", deathCert: "yes" }, will: { has: "no" },
  family: { landType: "self", asked: { daughters: true, mother: true, predeceased: true }, members: [heir()] }, papers: { tree: "have", treeMatches: "yes" }, track: {}, ...x });
const combos = (qs) => qs.reduce((acc, q) => acc.flatMap((a) => [a, ...(q.opts ? q.opts.map(([v]) => ({ ...a, [q.k]: v })) : [{ ...a, [q.k]: "1/2024" }])]), [{}]);

test("every finding on every route has Kannada, what to do in Kannada, and a known place", () => {
  const cases = [{}, { problem: "died" }, { problem: "sold", land: {} }];
  for (const [p, qs] of Object.entries(ROUTE_QS)) for (const answers of combos(qs)) cases.push({ problem: p, consent: true, land, answers });
  for (const L of [{ ownerMatch: "other" }, { ownerMatch: "ancestor" }, { ownerMatch: null }, { source: "typed" }, { source: "test" }, { courtCase: null }, { courtCase: "yes" }, { flags: { govRestriction: true, ongoingMutation: true } }]) cases.push(died({ land: { ...land, ...L } }));
  for (const p of ["sold", "gift"]) for (const L of [{ ownerAlive: "no" }, { ownerAlive: null }, { ownerIndex: null }]) cases.push({ problem: p, consent: true, land: { ...land, ...L }, answers: {} });
  for (const d of [{}, { name: "R", deathCert: "no" }, { name: "R", deathCert: "lost", law: "other", sex: "male" }]) cases.push(died({ deceased: d }));
  for (const w of [{}, { has: "unknown" }, { has: "yes" }, { has: "yes", accepted: "contested", registered: "no" }]) cases.push(died({ will: w }));
  for (const m of [{ consent: "disagree" }, { missing: true }, { age: "9" }, { outside: true }, { consent: null, idSeen: false }, { name: "" , consent: null }, { name: "I", idSeen: false }]) cases.push(died({ family: { asked: {}, members: [heir(m)] } }));
  for (const t of [{}, { tree: "applied" }, { tree: "have" }, { tree: "have", treeMatches: "no" }]) cases.push(died({ papers: t }));
  cases.push(died({ family: { members: [] } }), died({ photos: [{ bad: 1 }] }), died({ track: { objection: true } }));
  const seen = new Set();
  for (const c of cases) for (const x of verdict(c).items) { seen.add(x.who ? x.title.replace(x.who, "{}") : x.title);
    assert.match(x.kn || "", /[\u0C80-\u0CFF]/, `no Kannada: ${x.title}`); assert.match(x.todoKn || "", /[\u0C80-\u0CFF]/, `no Kannada to-do: ${x.title}`); assert.ok(PLACES[x.at], `no place: ${x.title}`); }
  const unused = Object.keys(KN).filter((k) => !seen.has(k) && k !== "ID of {} not seen");
  assert.deepEqual(unused, [], "Kannada for findings that no longer exist");
});

test("a name that is part of a sentence does not break the Kannada line", () => {
  const x = verdict(died({ family: { landType: "self", asked: { daughters: 1, mother: 1, predeceased: 1 }, members: [heir({ name: "I", idSeen: false })] } })).items[0];
  assert.equal(x.title, "ID of I not seen"); assert.equal(x.kn, "I ಅವರ ಆಧಾರ್ ನೋಡಿಲ್ಲ");
});

test("a family with a child or an heir outside the state can reach green once that is dealt with", () => {
  const f = (m) => verdict(died({ family: { landType: "self", asked: { daughters: true, mother: true, predeceased: true }, members: [heir(m)] } }));
  assert.equal(f({ age: "9" }).level, "amber"); assert.equal(f({ age: "9", guardian: "Shobha" }).level, "ok");
  assert.equal(f({ outside: true }).level, "amber"); assert.equal(f({ outside: true, outsideHow: "ekyc" }).level, "ok");
});

test("a photographed paper that differs from Bhoomi keeps the case from being ready", () => {
  assert.equal(verdict(died()).level, "ok"); assert.equal(verdict(died({ photos: [{ bad: 0 }] })).level, "ok"); assert.equal(verdict(died({ photos: [{ bad: 1 }] })).level, "amber");
});

test("next action: consent, then this desk, the family, the office, the signature, the road", () => {
  const now = Date.now(), signed = { by: "Meena", at: now, expires: now + 1000 };
  assert.equal(nextAction({ problem: "died" }).go, "start");
  assert.equal(nextAction(died({ land: { ...land, courtCase: null } })).kind, "desk");
  assert.equal(nextAction(died({ family: { landType: "self", asked: { daughters: true, mother: true, predeceased: true }, members: [heir({ idSeen: false })] } })).kind, "family");
  const office = nextAction(died({ papers: { tree: "no" } })); assert.equal(office.kind, "office"); assert.equal(office.place, PLACES.nada);
  assert.equal(nextAction(died()).kind, "sign");
  assert.equal(nextAction(died({ signoff: signed })).key, "filed");
  assert.equal(nextAction(died({ signoff: { ...signed, expires: now - 1 } })).kind, "stale");
  assert.equal(nextAction(died({ track: { filed: true } })).key, "ekyc", "a filed case is not sent back to sign");
  assert.equal(nextAction(died({ track: { filed: 1, ekyc: 1, notice: 1, order: 1, rtc: 1 } })).kind, "finished");
  assert.equal(nextAction(died({ land: { ...land, courtCase: "yes" } })).kind, "blocked");
});

test("the road: one stage is now, a sale never shows the inheritance form, and every problem has a road", () => {
  for (const p of Object.keys(PROBLEMS)) { const j = journey({ problem: p, consent: true, land }); assert.equal(j.filter((s) => s.state === "now").length, 1); for (const s of j) assert.match(s.kn + s.hintKn, /[\u0C80-\u0CFF]/); }
  assert.doesNotMatch(JSON.stringify(JOURNEYS.sold), /Form-1|heir/); assert.match(JSON.stringify(JOURNEYS.sold), /7 days/); assert.match(JSON.stringify(JOURNEYS.died), /15 days/);
});

test("why shares are not listed is also said in Kannada", () => {
  for (const x of [{ law: "other" }, {}, { law: "hindu" }, { law: "hindu", sex: "male", landType: "ancestral" }, { law: "hindu", sex: "male" }, { law: "hindu", sex: "female" }]) assert.match(knShares(shares(x).refer), /[\u0C80-\u0CFF]/);
  for (const sex of ["male", "female"]) assert.match(knShares(shares({ law: "hindu", sex, members: [heir()] }).basis), /[\u0C80-\u0CFF]/);
});

test("the practice notice stays on the list but is not counted, or shown first, while real work is left", () => {
  const practice = { ...land, source: "test" };
  const only = verdict(died({ land: practice })); assert.equal(only.level, "amber"); assert.equal(only.headline, "1 thing left to do");
  const c = died({ land: practice, papers: { tree: "no" } }), v = verdict(c);
  assert.ok(v.items.some((x) => x.title === "Test RTC in use")); assert.equal(v.headline, `${v.items.length - 1} ${v.items.length === 2 ? "thing" : "things"} left to do`);
  assert.equal(nextAction(c).kind, "office"); assert.notEqual(nextAction(died({ land: practice })).kind, "sign");
});
