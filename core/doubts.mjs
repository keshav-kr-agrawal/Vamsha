// What an old paper says that cannot be true. Plain checks on the words, no model. A doubt is a reason for a person to
// look; it never says a paper is false.
//   The State of Mysore was renamed Karnataka on 1 Nov 1973 (Mysore State (Alteration of Name) Act, 1973).
//   An acre has 40 guntas, so the gunta part of "acres.guntas" is 0 to 39.
export function doubts(lines) {
  const text = lines.join("\n"), out = [];
  const years = [...text.matchAll(/ದಿನಾಂಕ\s*:?[^\n]*?\b(1[89]\d\d|20\d\d)\b/g)].map((m) => +m[1]); const year = years.length ? Math.max(...years) : null;
  if (year && year < 1973 && /ಕರ್ನಾಟಕ\s+ಸರ್ಕಾರ|Government of Karnataka/i.test(text)) out.push({
    title: `It is dated ${year}, but it says "Government of Karnataka"`, why: "The state was called Mysore until 1 November 1973. Ask when and where this paper was really made.",
    titleKn: `ದಿನಾಂಕ ${year} ಎಂದಿದೆ, ಆದರೆ "ಕರ್ನಾಟಕ ಸರ್ಕಾರ" ಎಂದು ಬರೆದಿದೆ`, whyKn: "1973ರ ನವೆಂಬರ್ 1 ರವರೆಗೆ ರಾಜ್ಯದ ಹೆಸರು ಮೈಸೂರು. ಈ ದಾಖಲೆ ನಿಜವಾಗಿ ಯಾವಾಗ, ಎಲ್ಲಿ ಮಾಡಿದ್ದು ಎಂದು ಕೇಳಿ." });
  const g = text.match(/ಎಕರೆ\s*(\d+)\.(\d\d)\s*ಗುಂಟೆ/); if (g && +g[2] >= 40) out.push({
    title: `It says ${+g[2]} guntas, but an acre has only 40`, why: `"${g[1]}.${g[2]}" cannot be acres and guntas. Ask for the survey sketch and use the government's area.`,
    titleKn: `${+g[2]} ಗುಂಟೆ ಎಂದಿದೆ, ಆದರೆ ಒಂದು ಎಕರೆಗೆ 40 ಗುಂಟೆ ಮಾತ್ರ`, whyKn: `"${g[1]}.${g[2]}" ಎಕರೆ ಮತ್ತು ಗುಂಟೆ ಆಗಿರಲು ಸಾಧ್ಯವಿಲ್ಲ. ಸರ್ವೆ ನಕ್ಷೆ ಕೇಳಿ, ಸರ್ಕಾರಿ ವಿಸ್ತೀರ್ಣವನ್ನೇ ಬಳಸಿ.` });
  return out;
}
