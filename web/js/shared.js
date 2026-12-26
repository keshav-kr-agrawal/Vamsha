// Small things the café desk, the reviewer's desk and the self-test share.

// Swap a screen for the next one with a short cross-fade where the browser can; at once where it can't, or where the
// person asked for less motion.
const still = matchMedia("(prefers-reduced-motion: reduce)");
export function smooth(draw) {
  if (still.matches || !document.startViewTransition || document.visibilityState !== "visible") { draw(); return Promise.resolve(); }
  const t = document.startViewTransition(draw); t.ready.catch(() => {}); t.finished.catch(() => {}); return t.updateCallbackDone.catch(() => {});
}

// The practice family and the practice place, in Kannada. Only these made-up names are shown in Kannada letters; a real
// name always stays exactly as it was typed or as the record prints it.
const NAMES = { "RAMAPPA BIN KARIYAPPA": "ರಾಮಪ್ಪ ಬಿನ್ ಕರಿಯಪ್ಪ", "SIDDAPPA BIN HANUMAPPA": "ಸಿದ್ದಪ್ಪ ಬಿನ್ ಹನುಮಪ್ಪ", "MAHESH BIN RAMAPPA": "ಮಹೇಶ್ ಬಿನ್ ರಾಮಪ್ಪ", "SURESH BIN RAMAPPA": "ಸುರೇಶ್ ಬಿನ್ ರಾಮಪ್ಪ", "Manjunath K.": "ಮಂಜುನಾಥ್ ಕೆ.", "Suresh R.": "ಸುರೇಶ್ ಆರ್.", "Mahesh R.": "ಮಹೇಶ್ ಆರ್.",
  Gowramma: "ಗೌರಮ್ಮ", Mahesh: "ಮಹೇಶ್", Suresh: "ಸುರೇಶ್", Lakshmi: "ಲಕ್ಷ್ಮಿ", Prakash: "ಪ್ರಕಾಶ್", Shobha: "ಶೋಭಾ", Anu: "ಅನು", Kariyamma: "ಕರಿಯಮ್ಮ", Meena: "ಮೀನಾ", Raitha: "ರೈತ" };
const PLACES = { Chitradurga: "ಚಿತ್ರದುರ್ಗ", Holalkere: "ಹೊಳಲ್ಕೆರೆ", Talya: "ತಾಳ್ಯ", Basavapura: "ಬಸವಾಪುರ" };
const rx = (o) => new RegExp(`(?<![A-Za-z])(${Object.keys(o).sort((a, b) => b.length - a.length).map((k) => k.replace(/\./g, "\\.")).join("|")})(?![A-Za-z])`, "g");
const SAMPLE = " (sample)", all = { ...NAMES, ...PLACES }, A = rx(all), P = rx(PLACES);
export function knNames(root, practice) {
  const map = practice ? all : PLACES, re = practice ? A : P; const to = (s) => s.replace(re, (m) => map[m]).replaceAll(SAMPLE, " (ಮಾದರಿ)");
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { if (/[A-Za-z]/.test(n.data)) { const t = to(n.data); if (t !== n.data) n.data = t; } }
  // A box still holds the name as saved; only what is shown changes, until someone types in it.
  if (practice) for (const i of root.querySelectorAll("input[type=text]")) if (map[i.value]) i.value = map[i.value];
}

// A page to print, opened in its own tab in the language on the screen. Returns false if the browser blocked it.
export function printPage(title, body, lang, after) {
  const w = open("", "_blank"); if (!w) return false; const css = new URL("css/tokens.css", location.href);
  w.document.write(`<!doctype html><html lang="${lang}"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="${css}"><title>${title}</title><style>body{font:15px/1.55 "Anek Kannada",system-ui;max-width:760px;margin:30px auto;padding:0 20px;color:#1c2b22;background:#fff}h1{font-size:23px;line-height:1.3;margin:0 0 12px}h2{font-size:17px;margin:20px 0 4px}table{width:100%;border-collapse:collapse;margin:14px 0}th,td{border:1px solid #999;padding:6px 8px;text-align:left;overflow-wrap:anywhere}ul.tick{list-style:none;padding:0}ul.tick li{padding:6px 0 6px 30px;position:relative}ul.tick li::before{content:"";position:absolute;left:0;top:9px;width:15px;height:15px;border:1.5px solid #333}.sigs{display:flex;flex-wrap:wrap;gap:18px;margin-top:40px}.sig{width:200px;border-top:1px solid #333;padding-top:4px;font-size:14px}.sig span{color:#666;font-size:12px}.draft{border:2px solid #b8893a;color:#7a5517;padding:8px 12px;margin-bottom:16px;font-weight:600}.foot{margin-top:30px;font-size:12px;color:#666}.go{font:600 16px "Anek Kannada",system-ui;padding:12px 22px;border:0;border-radius:8px;background:#1f1a10;color:#fff;margin-bottom:20px}@media print{.go{display:none}}</style>
    <button class="go" onclick="print()">${lang === "kn" ? "ಮುದ್ರಿಸಿ" : "Print"}</button>${body}</html>`);
  w.document.close(); after?.(w.document); return true;
}
