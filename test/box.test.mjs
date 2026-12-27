// The box: one code never opens it, two do, and the card alone gives nothing away.
import { test } from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs"; import os from "node:os"; import path from "node:path";
import { openBox, PRACTICE, codeProblem } from "../core/box.mjs";
const A = "482913", B = "705264";
async function made(opts = {}) { const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "box-")), "box.json"); let t = 1e6; const clock = { add: (ms) => { t += ms; } };
  const o = { file, seed: [PRACTICE], N: 1024, now: () => t, ...opts }; const box = openBox(o); await box.enter(0, A, "pa"); assert.equal((await box.enter(1, B, "pb")).made, true); return { box, file, clock, o }; }
const open = async (box, a = A, b = B) => { await box.enter(0, a, "pa"); return box.enter(1, b, "pb"); };

test("a new box starts shut; one code changes nothing; two open it", async () => {
  const { box } = await made(); assert.equal(box.state().box, "locked");
  assert.deepEqual(await box.enter(0, A, "pa"), { ok: true, waiting: true }); assert.deepEqual(box.state().keys, [true, false]); assert.equal(box.state().box, "locked"); assert.equal(box.cases("pa"), null);
  assert.equal((await box.enter(1, B, "pb")).open, true); assert.equal(box.cases("pa")[0].case.family.members.length, 8); assert.equal(box.cases("pb")[0].case.id, PRACTICE.id);
});
test("a phone that gave no code reads nothing, even when the box is open", async () => { const { box } = await made(); await open(box); assert.equal(box.cases("judge"), null); assert.equal(box.cases(undefined), null); assert.equal(box.put("judge", { id: "x" }), null); assert.equal(box.state("judge").mine, false); });
test("the card and the public state hold no name, no code and no key", async () => {
  const { box, file } = await made(); await open(box); const s = fs.readFileSync(file, "utf8") + JSON.stringify(box.state("judge"));
  for (const w of ["Gowramma", "RAMAPPA", "Mahesh", "Basavapura", A, B]) { assert.ok(!s.includes(w), w); assert.ok(!s.includes(Buffer.from(w).toString("base64").replace(/=+$/, "").slice(0, -1)), w); }
  assert.ok(fs.readFileSync(file, "utf8").includes(box.state().sealed), "the big screen shows what is really on the card");
});
test("wrong or swapped codes don't open it, and tries get slower", async () => {
  const { box, clock } = await made(); assert.equal((await open(box, A, "705265")).reason, "wrong"); assert.equal((await open(box, B, A)).reason, "wrong"); assert.equal(box.state().waitS, 0);
  await open(box, "111222", "333444"); assert.ok(box.state().waitS > 0); assert.equal((await box.enter(0, A, "pa")).reason, "wait"); clock.add(6000); assert.equal((await open(box)).open, true);
});
test("lock, idle time and a restart all shut it; half a pair times out", async () => {
  const { box, clock, o } = await made(); await open(box); box.lock(); assert.equal(box.cases("pa"), null);
  await open(box); clock.add(11 * 60e3); assert.equal(box.state().box, "locked"); assert.equal(box.cases("pa"), null);
  await open(box); assert.equal(openBox(o).state().box, "locked"); box.lock();
  await box.enter(0, A, "pa"); clock.add(3 * 60e3); assert.deepEqual(box.state().keys, [false, false]);
});
test("an altered or swapped case is refused", async () => {
  const { box, file } = await made(); await open(box); assert.equal(box.put("pa", { id: "V-2", sample: true }).cases, 2); const good = fs.readFileSync(file, "utf8"); const j = JSON.parse(good);
  j.cases[0].sealed = (j.cases[0].sealed[60] === "A" ? j.cases[0].sealed.slice(0, 60) + "B" : j.cases[0].sealed.slice(0, 60) + "A") + j.cases[0].sealed.slice(61); fs.writeFileSync(file, JSON.stringify(j));
  assert.deepEqual(box.cases("pa").map((c) => !!c.altered), [true, false]);
  const k = JSON.parse(good); [k.cases[0].sealed, k.cases[1].sealed] = [k.cases[1].sealed, k.cases[0].sealed]; fs.writeFileSync(file, JSON.stringify(k)); assert.ok(box.cases("pa").every((c) => c.altered));
});
test("pressing Lock while the box is opening keeps it shut", async () => { const { box } = await made(); await box.enter(0, A, "pa"); const p = box.enter(1, B, "pb"); box.lock(); assert.equal((await p).open, undefined); assert.equal(box.state().box, "locked"); });
test("easy codes and one shared code are refused when the box is made", async () => {
  for (const c of ["123456", "000000", "12345", "abcdef", "987654"]) assert.ok(codeProblem(c), c);
  const box = openBox({ file: path.join(fs.mkdtempSync(path.join(os.tmpdir(), "box-")), "b.json"), N: 1024 }); await box.enter(0, A, "x"); assert.equal((await box.enter(1, A, "y")).reason, "same"); assert.equal(box.state().box, "new");
});
