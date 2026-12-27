// Reads a Kannada line aloud: Sarvam's voice when the server has the key, else this device's own Kannada voice.
// Never used for identity or approval. Tapping again while it speaks stops it.
let player = null, turn = 0; const clips = new Map();
const deviceVoice = () => globalThis.speechSynthesis?.getVoices().find((x) => /^kn/i.test(x.lang));
export const speaking = () => !!player || !!globalThis.speechSynthesis?.speaking;
export function hush() { turn++; player?.pause(); player = null; globalThis.speechSynthesis?.cancel(); }
// Resolves to true once the voice has started, false when nothing here can read Kannada aloud.
export async function readAloud(text, server) {
  hush(); const mine = turn;
  if (server?.voice) try {
    if (!clips.has(text)) { const r = await fetch("api/speak", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text }) }); const j = await r.json(); if (!r.ok) throw new Error(j.error); clips.set(text, `data:${j.type};base64,${j.audio}`); }
    if (mine !== turn) return true;
    const a = player = new Audio(clips.get(text)); a.onended = () => { if (player === a) player = null; }; await a.play(); return true;
  } catch { player = null; if (mine !== turn) return true; }
  const v = deviceVoice(); if (!v) return false;
  const u = new SpeechSynthesisUtterance(text); u.voice = v; u.lang = "kn-IN"; u.rate = .9; speechSynthesis.speak(u); return true;
}
