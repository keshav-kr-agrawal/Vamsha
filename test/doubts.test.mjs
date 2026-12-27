// An old paper that cannot be what it says: the desk points at it, a person decides.
import { test } from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs"; import { doubts } from "../core/doubts.mjs";
const web = new URL("../web/papers/", import.meta.url); const photos = JSON.parse(fs.readFileSync(new URL("photos.json", web)));
test("the two photographed demo papers: each has its picture, both languages, and the doubt it should raise", () => {
  for (const p of photos) { assert.ok(fs.existsSync(new URL(p.file, web))); assert.ok(p.en && p.kn && p.lines.length); }
  const d = (y) => doubts(photos.find((p) => p.file.includes(y)).lines); assert.match(d("1935")[0].title, /1935.*Karnataka/); assert.equal(d("1935").length, 1); assert.match(d("1977")[0].title, /50 guntas/); assert.equal(d("1977").length, 1);
  for (const x of [...d("1935"), ...d("1977")]) assert.ok(x.titleKn && x.whyKn);
});
test("papers with nothing impossible raise no doubt", () => {
  assert.deepEqual(doubts(["ಕರ್ನಾಟಕ ಸರ್ಕಾರ", "ದಿನಾಂಕ : 12-06-1977", "ಎಕರೆ 2.17 ಗುಂಟೆ"]), []); assert.deepEqual(doubts(["ಮೈಸೂರು ಸರ್ಕಾರ", "ದಿನಾಂಕ : 1935"]), []); assert.deepEqual(doubts([]), []);
});
