// Voice: the family's words become a list a person checks; Sarvam's calls match its published API; no key means "not here".
import { test } from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs";
import { voiceConfig, hear, speak } from "../core/voice.mjs"; import { localAgent } from "../core/agents.mjs";
const names = (t) => localAgent("intake", { transcript: t }).heirs.map((h) => `${h.rel} ${h.name}`);
test("Kannada words, typed or spoken without commas, become the family list", () => {
  const want = ["Wife ಗೌರಮ್ಮ", "Son ಮಹೇಶ್", "Daughter ಲಕ್ಷ್ಮಿ"];
  assert.deepEqual(names("ಹೆಂಡತಿ ಗೌರಮ್ಮ, ಮಗ ಮಹೇಶ್, ಮಗಳು ಲಕ್ಷ್ಮಿ"), want); assert.deepEqual(names("ಹೆಂಡತಿ ಗೌರಮ್ಮ ಮಗ ಮಹೇಶ್ ಮಗಳು ಲಕ್ಷ್ಮಿ"), want);
  assert.deepEqual(names("ನನ್ನ ಹೆಂಡತಿಯ ಹೆಸರು ಗೌರಮ್ಮ ಮಗನ ಹೆಸರು ಮಹೇಶ್ ಮತ್ತು ಮಗಳು ಲಕ್ಷ್ಮಿ"), want); assert.deepEqual(names("ಗೌರಮ್ಮ ಹೆಂಡತಿ ಮಹೇಶ್ ಮಗ ಲಕ್ಷ್ಮಿ ಮಗಳು"), want);
  assert.deepEqual(names("ಮಗ, ಮಗಳು ಇದ್ದಾರೆ"), [], "a relation without a name adds nobody"); assert.deepEqual(names("wife Gowramma, son Mahesh"), ["Wife Gowramma", "Son Mahesh"]);
});
test("without a key there is no Sarvam voice; with one, the calls follow its API", async () => {
  assert.equal(voiceConfig({}), null); const cfg = voiceConfig({ SARVAM_API_KEY: "k" }); let sent;
  const fake = (body) => async (url, o) => { sent = { url, ...o }; return { ok: true, json: async () => body }; }; const audio = Buffer.alloc(400).toString("base64");
  assert.equal((await hear(cfg, { audio, type: "audio/webm;codecs=opus" }, { fetchImpl: fake({ transcript: " ಮಗ ಮಹೇಶ್ " }) })).text, "ಮಗ ಮಹೇಶ್");
  assert.equal(sent.url, "https://api.sarvam.ai/speech-to-text"); assert.equal(sent.headers["api-subscription-key"], "k"); assert.equal(sent.body.get("language_code"), "kn-IN"); assert.equal(sent.body.get("model"), "saaras:v4");
  await assert.rejects(hear(cfg, { audio, type: "text/html" })); await assert.rejects(hear(cfg, { audio, type: "audio/webm" }, { fetchImpl: fake({ transcript: "" }) }), /no words/);
  assert.equal((await speak(cfg, "ನಮಸ್ಕಾರ", { fetchImpl: fake({ audios: ["QQ=="] }) })).audio, "QQ=="); assert.equal(JSON.parse(sent.body).language_code, "kn-IN"); await assert.rejects(speak(cfg, "x".repeat(1501)));
});
// A rewrite once dropped the block that reads photos, and nothing noticed. Every name the desks call must exist.
for (const f of ["wizard.js", "desk.js", "desk-paper.js", "listen.js", "speak.js"]) test(`${f}: every function and table it uses is there`, () => {
  const s = fs.readFileSync(new URL(`../web/js/${f}`, import.meta.url), "utf8").replace(/^\s*\/\/.*$/gm, "");
  const has = (n) => n in globalThis || new RegExp(`(?:function\\*?|class|const|let|var)\\s+${n}\\b|[,{(\\[]\\s*${n}\\s*[,})\\]=:]|\\bimport[^;]*\\b${n}\\b|[;,]\\s*${n}\\s*=[^=]|\\bas ${n}\\b|\\b${n}\\s*=>`).test(s);
  const used = new Set([...s.matchAll(/(?<![.\w$#-])([A-Za-z_$][\w$]*)\((?=[^)]|\))/g), ...s.matchAll(/(?<![.\w$#"'-])([A-Z][A-Z_]{3,})(?=[[.])/g)].map((m) => m[1]));
  const words = /^(if|for|while|switch|catch|return|function|typeof|await|async|import|super|new|of|in|do|else|void|delete)$/; const browser = /^(Image|FileReader|Audio|MediaRecorder|SpeechSynthesisUtterance|ImageData|confirm|alert|scrollTo|addEventListener|matchMedia|requestAnimationFrame|getComputedStyle|Tesseract|SR|HTML|JSON|MutationObserver|prompt|\$)$/;
  assert.deepEqual([...used].filter((n) => !words.test(n) && !browser.test(n) && !has(n.replace(/\$/g, "\\$"))), []);
});
