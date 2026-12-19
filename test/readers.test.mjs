// Two readers: only words both agree on count as read; everything else goes to a person.
import test from "node:test"; import assert from "node:assert/strict";
import { alignLine, agreement, normWord, readerConfig, readWithSarvam, readWithBhashini } from "../core/readers.mjs";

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
  const cfg = readerConfig({ SARVAM_API_KEY: "x" }).sarvam; assert.equal(cfg.verified, true); assert.equal(readerConfig({ BHASHINI_API_KEY: "k", BHASHINI_USER_ID: "u" }).bhashini.verified, false);
  await assert.rejects(readWithSarvam(cfg, "AAA"), /PNG or JPEG/, "not an image: nothing is sent");
  await assert.rejects(readWithSarvam(cfg, PNG, { fetchImpl: async () => ({ ok: true, json: async () => ({ weird: 1 }) }) }), /shape not recognised/);
});

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]).toString("base64");
const ok = (j) => ({ ok: true, status: 200, json: async () => j });
test("readers: Sarvam is a Document AI Parse job: submit the image, poll status, read blocks in reading order", async () => {
  const cfg = readerConfig({ SARVAM_API_KEY: "k" }).sarvam; const calls = []; let polls = 0;
  const fetchImpl = async (url, o = {}) => { calls.push([o.method || "GET", url.replace(cfg.base, ""), o.headers?.["api-subscription-key"]]);
    if (url.endsWith("/job/parse")) { const f = o.body; assert.equal(f.get("language"), "kn-IN"); assert.equal(f.get("output_format"), "json"); assert.equal(f.get("file").type, "image/png"); return ok({ job_id: "j1", status: "pending" }); }
    if (url.endsWith("/status")) return ok({ status: ++polls < 2 ? "running" : "completed" });
    return ok({ documents: [{ pages: [{ blocks: [{ text: "ಸರ್ವೆ ನಂ 6", reading_order: 2 }, { text: "ಪಹಣಿ\nRTC", reading_order: 1 }] }] }] }); };
  const r = await readWithSarvam(cfg, PNG, { fetchImpl, sleep: async () => {} });
  assert.deepEqual(r.lines, ["ಪಹಣಿ", "RTC", "ಸರ್ವೆ ನಂ 6"]);
  assert.deepEqual(calls.map((c) => c[0] + " " + c[1]), ["POST /doc-ai/v1/job/parse", "GET /doc-ai/v1/job/j1/status", "GET /doc-ai/v1/job/j1/status", "GET /doc-ai/v1/job/j1/results"]);
  assert.ok(calls.every((c) => c[2] === "k"));
  await assert.rejects(readWithSarvam(cfg, PNG, { fetchImpl: async (u) => (u.endsWith("/parse") ? ok({ job_id: "j2" }) : ok({ status: "failed" })), sleep: async () => {} }), /job failed/);
});
test("readers: Bhashini first asks the config call for the compute URL and key, then sends the handwriting OCR task", async () => {
  const cfg = readerConfig({ BHASHINI_API_KEY: "ulca", BHASHINI_USER_ID: "u1" }).bhashini; const sent = [];
  const fetchImpl = async (url, o) => { sent.push({ url, headers: o.headers, body: JSON.parse(o.body) });
    return url === cfg.configUrl ? ok({ pipelineInferenceAPIEndPoint: { callbackUrl: "https://dhruva.example/compute", inferenceApiKey: { name: "Authorization", value: "inf-key" } } })
      : ok({ pipelineResponse: [{ taskType: "ocr", output: [{ source: "ಖಾತೆ ನಂ\n15" }] }] }); };
  const r = await readWithBhashini(cfg, PNG, { fetchImpl });
  assert.deepEqual(r.lines, ["ಖಾತೆ ನಂ", "15"]);
  assert.equal(sent[0].headers.userID, "u1"); assert.equal(sent[0].headers.ulcaApiKey, "ulca");
  assert.equal(sent[1].url, "https://dhruva.example/compute"); assert.equal(sent[1].headers.Authorization, "inf-key");
  assert.equal(sent[1].body.pipelineTasks[0].config.serviceId, "bhashini/iiith-ocr-hw-all"); assert.equal(sent[1].body.pipelineTasks[0].config.language.sourceLanguage, "kn");
  assert.equal(sent[1].body.inputData.image[0].imageContent, PNG);
});
