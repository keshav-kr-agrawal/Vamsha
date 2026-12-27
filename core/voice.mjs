// Kannada voice through Sarvam, on the server so the key never reaches the browser.
//   hear():  POST /speech-to-text (saaras:v4), up to 30 seconds of audio -> Kannada text.
//   speak(): POST /text-to-speech (bulbul:v4-flash) -> an MP3 of the Kannada text.
// Both follow docs.sarvam.ai/api-reference as read on 27 Dec 2026.
// Voice only fills a box that a person reads and corrects, or reads a line aloud. It is never identity, never an
// approval (rule R7). Without a key, or if a call fails, the browser's own Kannada voice stands in.
const AUDIO = { "audio/webm": "speech.webm", "audio/mp4": "speech.m4a", "audio/ogg": "speech.ogg", "audio/wav": "speech.wav", "audio/mpeg": "speech.mp3" };
const TERMS = ["ಪಹಣಿ", "ಖಾತೆ", "ಪೌತಿ ಖಾತೆ", "ಸರ್ವೆ ನಂಬರ್", "ವಂಶವೃಕ್ಷ", "ಉಯಿಲು", "ಎಕರೆ", "ಗುಂಟೆ", "ನಾಡಕಚೇರಿ"];
const bytesOf = (b64) => Uint8Array.from(Buffer.from(String(b64 || "").replace(/^data:[^,]*,/, ""), "base64"));

export function voiceConfig(env = process.env) {
  return env.SARVAM_API_KEY ? { key: env.SARVAM_API_KEY, base: env.SARVAM_BASE || "https://api.sarvam.ai", speaker: env.SARVAM_SPEAKER || "spoorthi_kn_customer" } : null;
}

export async function hear(cfg, { audio, type }, { fetchImpl = globalThis.fetch, timeoutMs = 20000 } = {}) {
  const t = String(type || "").split(";")[0].toLowerCase(), bytes = bytesOf(audio);
  if (!AUDIO[t]) throw new Error("this kind of recording is not supported"); if (bytes.length < 200) throw new Error("the recording is empty");
  const form = new FormData(); form.append("file", new Blob([bytes], { type: t }), AUDIO[t]);
  form.append("model", "saaras:v4"); form.append("mode", "transcribe"); form.append("language_code", "kn-IN"); form.append("keyterms", JSON.stringify(TERMS));
  const r = await fetchImpl(`${cfg.base}/speech-to-text`, { method: "POST", headers: { "api-subscription-key": cfg.key }, body: form, signal: AbortSignal.timeout(timeoutMs) });
  if (!r.ok) throw new Error(`Sarvam speech-to-text HTTP ${r.status}`);
  const text = String((await r.json()).transcript || "").trim(); if (!text) throw new Error("no words were heard");
  return { text, component: "Sarvam Saaras v4" };
}

export async function speak(cfg, text, { fetchImpl = globalThis.fetch, timeoutMs = 15000 } = {}) {
  const say = String(text || "").trim(); if (!say || say.length > 1500) throw new Error("the text to read is empty or too long");
  const r = await fetchImpl(`${cfg.base}/text-to-speech`, { method: "POST", headers: { "api-subscription-key": cfg.key, "content-type": "application/json" }, signal: AbortSignal.timeout(timeoutMs),
    body: JSON.stringify({ text: say, language_code: "kn-IN", model: "bulbul:v4-flash", speaker: cfg.speaker, pace: 0.95, output_audio_codec: "mp3" }) });
  if (!r.ok) throw new Error(`Sarvam text-to-speech HTTP ${r.status}`);
  const audio = ((await r.json()).audios || []).join(""); if (!audio) throw new Error("Sarvam answer shape not recognised (no audio)");
  return { audio, type: "audio/mpeg", component: "Sarvam Bulbul v4" };
}
