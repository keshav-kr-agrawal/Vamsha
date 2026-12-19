// Two readers: only words both agree on count as read; everything else goes to a person.
import test from "node:test"; import assert from "node:assert/strict";
import { alignLine, agreement, normWord, readerConfig, readWithSarvam } from "../core/readers.mjs";

test("readers: identical lines agree word by word, after normalising Kannada digits", () => {
  const al = alignLine("ಸರ್ವೆ ನಂಬರ್ ೧೧೨/೩", "ಸರ್ವೆ ನಂಬರ್ 112/3"); assert.ok(al.every((w) => w.agree));
  assert.equal(normWord("೪೩೧"), "431");
});
test("readers: one differing word is a disagreement for a person, the rest still agree", () => {
  const a = agreement(["Khatedar Ramaiah bin Siddappa"], ["Khatedar Ramaiah bin Siddaiah"]);
  assert.equal(a.agreed, 3); assert.equal(a.total, 4); assert.equal(a.toPerson.length, 1); assert.equal(a.toPerson[0].b, "Siddaiah");
});
test("readers: a word only one reader saw is not agreed", () => {
  const a = agreement(["4 ಎಕರೆ ಪೌತಿ ಖಾತೆ"], ["4 ಎಕರೆ ಖಾತೆ"]);
  assert.ok(a.toPerson.some((w) => w.a === "ಪೌತಿ" && w.b == null)); assert.equal(a.agreed, 3);
});
test("readers: with reader B absent nothing is agreed and every line goes to a person", () => {
  const a = agreement(["line one", "line two"], null); assert.equal(a.status, "reader_b_absent"); assert.equal(a.rate, null); assert.equal(a.toPerson.length, 2);
});
test("readers: no keys means no reader configured; a bad answer shape throws (the caller marks the reader absent)", async () => {
  assert.deepEqual(readerConfig({}), { sarvam: null, bhashini: null });
  const cfg = readerConfig({ SARVAM_API_KEY: "x" }).sarvam; assert.equal(cfg.verified, false);
  await assert.rejects(readWithSarvam(cfg, "AAA", { fetchImpl: async () => ({ ok: true, json: async () => ({ weird: 1 }) }) }), /shape not recognised/);
});
