// Tenure and restriction flags read from the RTC and the deed.
// Statutory restriction text is never guessed from memory; office confirmation is required where noted.

const RULES = [
  {
    flag: "PTCL_GRANTED_LAND",
    re: /\bPTCL\b|granted\s+land|ದರಖಾಸ್ತು|ಮಂಜೂರು/i,
    effect: "Alienation or mortgage of SC/ST granted land may be restricted or void without prior government permission (confirm the current restriction at the office).",
    needs: "Assistant Commissioner / Deputy Commissioner prior permission",
  },
  {
    flag: "INAM",
    re: /\binam\b|ಇನಾಮ್|ಇನಾಂ/i,
    effect: "Inam tenure requires re-grant / occupancy confirmation before sale or mortgage (confirm the current restriction at the office).",
    needs: "Tahsildar / Special Deputy Commissioner re-grant order",
  },
  {
    flag: "GOMALA",
    re: /\bgomala\b|ಗೋಮಾಳ/i,
    effect: "Gomala (grazing land) is government land and cannot be alienated or mortgaged without de-reservation (confirm the current restriction at the office).",
    needs: "Deputy Commissioner de-reservation order",
  },
  {
    flag: "KHARAB_B",
    re: /kharab\s*\(?b\)?|ಖರಾಬು?\s*\(?ಬಿ\)?|ಪೋಟ್\s*ಖರಾಬ್\s*\(?b\)?/i,
    effect: "B-kharab is uncultivable public/common land vested in the State and cannot be sold or mortgaged.",
    needs: "Exclude B-kharab from lendable extent or obtain survey clarification",
  },
  {
    flag: "PENDING_PHODI",
    re: /pending\s+phodi|ಫೋಡಿ\s*ಬಾಕಿ|ಹಿಸ್ಸಾ\s*ಬಾಕಿ|phodi\s*pending/i,
    effect: "Boundaries and hissa extent are not demarcated until phodi/durasth is completed.",
    needs: "ADLR / Survey settlement phodi and hissa sketch",
  },
  {
    flag: "NON_ALIENATION",
    re: /non-alienation|ಪರಭಾರೆ\s*ನಿಷೇಧ|no\s+alienation\s+for\s+\d+\s+years/i,
    effect: "Grant carries a non-alienation condition; transfer during the lock-in period requires authority clearance (confirm the current restriction at the office).",
    needs: "Granting authority / Tahsildar clearance",
  },
];

export function detectTenureFlags(docs = {}, opts = {}) {
  const flags = [];
  const satisfied = new Set(opts.satisfiedFlags || []);
  for (const docName of ["rtc", "mutation", "deed"]) {
    const lines = docs[docName];
    if (!Array.isArray(lines)) continue;
    lines.forEach((line, idx) => {
      for (const rule of RULES) {
        if (rule.re.test(line) && !flags.some((f) => f.flag === rule.flag)) {
          flags.push({
            flag: rule.flag,
            evidence: { doc: docName, line: idx + 1, text: line },
            effect: rule.effect,
            needs: rule.needs,
            satisfied: satisfied.has(rule.flag),
          });
        }
      }
    });
  }
  return {
    flags,
    unsatisfied: flags.filter((f) => !f.satisfied),
  };
}
