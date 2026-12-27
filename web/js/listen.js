// The one place that listens. The browser's own Kannada speech recognition, or Sarvam's when the server has a key.
// It only hands words back to fill a box that a person reads and corrects. It keeps nothing (rule R7).
const SR = globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition;
let stop = null;
export const hearing = () => !!stop;
export const stopHearing = () => stop?.();
// say(text): the words so far. done(problem): null when it ended well, else "unsupported" | "blocked" | "nothing".
export function startHearing({ server, say, done }) {
  if (stop) return stop();
  if (server?.voice && globalThis.MediaRecorder && navigator.mediaDevices) return viaServer(say, done);
  if (!SR) return done("unsupported");
  const r = new SR(); let got = false, why = "nothing"; r.lang = "kn-IN"; r.interimResults = true; r.continuous = !/Android/i.test(navigator.userAgent);
  r.onresult = (e) => { got = true; say([...e.results].map((x) => x[0].transcript.trim()).join(" ")); };
  r.onerror = (e) => { if (/not-allowed|service-not-allowed|audio-capture/.test(e.error)) why = "blocked"; };
  r.onend = () => { stop = null; done(got ? null : why); };
  stop = () => r.stop(); try { r.start(); } catch { stop = null; done("nothing"); }
}
function viaServer(say, done) {
  let rec = null, early = false; stop = () => { if (rec) rec.stop(); else early = true; };
  navigator.mediaDevices.getUserMedia({ audio: true }).then((stream) => {
    const parts = []; rec = new MediaRecorder(stream); const cut = setTimeout(() => rec.state === "recording" && rec.stop(), 28000);
    rec.ondataavailable = (e) => parts.push(e.data);
    rec.onstop = async () => { clearTimeout(cut); stream.getTracks().forEach((t) => t.stop()); let why = "nothing";
      try { const audio = await new Promise((ok) => { const f = new FileReader(); f.onload = () => ok(f.result.split(",")[1]); f.readAsDataURL(new Blob(parts, { type: rec.mimeType })); });
        const r = await fetch("api/hear", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ audio, type: rec.mimeType }) }); if (r.ok) { say((await r.json()).text); why = null; } } catch {}
      stop = null; done(why); };
    rec.start(); if (early) rec.stop();
  }, () => { stop = null; done("blocked"); });
}
// Why it did not work, in both languages.
export const HEARD = { ok: ["Heard. Read it and correct it.", "ಕೇಳಿದೆ. ಓದಿ ಸರಿಪಡಿಸಿ."], unsupported: ["This browser cannot listen. Open the page in Chrome or Edge, or type it.", "ಈ ಬ್ರೌಸರ್‌ಗೆ ಕೇಳಲು ಆಗದು. Chrome ಅಥವಾ Edge ನಲ್ಲಿ ತೆರೆಯಿರಿ, ಅಥವಾ ಬರೆಯಿರಿ."],
  blocked: ["The microphone is not allowed. Allow it in the browser, or type it.", "ಮೈಕ್‌ಗೆ ಅನುಮತಿ ಇಲ್ಲ. ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಅನುಮತಿ ಕೊಡಿ, ಅಥವಾ ಬರೆಯಿರಿ."], nothing: ["Nothing was heard. Try again, or type it.", "ಏನೂ ಕೇಳಿಸಲಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ, ಅಥವಾ ಬರೆಯಿರಿ."] };
export const NO_VOICE = ["This browser has no Kannada voice. Microsoft Edge has one. Or read it aloud yourself.", "ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಕನ್ನಡ ಧ್ವನಿ ಇಲ್ಲ. Microsoft Edge ನಲ್ಲಿ ಇದೆ. ಅಥವಾ ನೀವೇ ಓದಿ ಹೇಳಿ."];
