// Every Kannada line the café desk shows for a finding, in one table, so one Kannada speaker can check it in one sitting.
// STATUS: drafted by software, NOT yet checked by a Kannada speaker (KN_CHECKED). The English in core/wizard.mjs is the source.
// Key: the English title from verdict(). `{}` stands for a person's name. kn = title, todo = what to do, at = where it
// gets done (PLACES), q = the question on that step to open.
export const KN_CHECKED = false;

// Where a thing gets done, in the order a family meets them.
export const PLACES = {
  desk: { en: "Here, now", kn: "ಇಲ್ಲೇ, ಈಗಲೇ", who: "You finish these at this desk.", whoKn: "ಇವನ್ನು ನೀವು ಇಲ್ಲೇ ಮುಗಿಸಿ." },
  family: { en: "The family does this", kn: "ಕುಟುಂಬದವರು ಮಾಡಬೇಕು", who: "Call the person, or bring them and the paper.", whoKn: "ಆ ವ್ಯಕ್ತಿಗೆ ಕರೆ ಮಾಡಿ, ಅಥವಾ ದಾಖಲೆಯೊಂದಿಗೆ ಕರೆತನ್ನಿ." },
  nada: { en: "Nadakacheri", kn: "ನಾಡಕಚೇರಿ", who: "Or Grama One.", whoKn: "ಅಥವಾ ಗ್ರಾಮ ಒನ್." },
  subreg: { en: "Sub-Registrar office", kn: "ಉಪನೋಂದಣಿ ಕಚೇರಿ", who: "Deeds, wills and the EC (Kaveri).", whoKn: "ಪತ್ರ, ಉಯಿಲು ಮತ್ತು ಋಣಭಾರ ಪ್ರಮಾಣಪತ್ರ (ಕಾವೇರಿ)." },
  taluk: { en: "Taluk office", kn: "ತಾಲ್ಲೂಕು ಕಚೇರಿ", who: "Village Accountant or Tahsildar.", whoKn: "ಗ್ರಾಮ ಲೆಕ್ಕಾಧಿಕಾರಿ ಅಥವಾ ತಹಶೀಲ್ದಾರ್." },
  survey: { en: "Survey office", kn: "ಭೂಮಾಪನ ಕಚೇರಿ", who: "Measuring and sketches (ADLR).", whoKn: "ಅಳತೆ ಮತ್ತು ನಕ್ಷೆ (ADLR)." },
  bank: { en: "Bank", kn: "ಬ್ಯಾಂಕ್", who: "", whoKn: "" },
  court: { en: "Officer or court", kn: "ಅಧಿಕಾರಿ ಅಥವಾ ನ್ಯಾಯಾಲಯ", who: "Free lawyer: DLSA legal aid.", whoKn: "ಉಚಿತ ವಕೀಲರು: DLSA ಕಾನೂನು ನೆರವು." },
};

const AID = " ಉಚಿತ ಕಾನೂನು ನೆರವಿನ (DLSA) ವಿಳಾಸ ಕೊಡಿ. ವಂಶ ಯಾರ ಪರವೂ ಅಲ್ಲ.";
export const KN = {
  // problem
  "The land problem is not picked": { at: "desk", q: "problem", kn: "ಸಮಸ್ಯೆ ಆರಿಸಿಲ್ಲ", todo: "ಯಾಕೆ ಬಂದಿದ್ದಾರೆ ಎಂದು ಕೇಳಿ, ಆರಿಸಿ." },
  "Family consent not taken": { at: "desk", q: "consent", kn: "ಕುಟುಂಬದ ಒಪ್ಪಿಗೆ ಪಡೆದಿಲ್ಲ", todo: "ಒಪ್ಪಿಗೆಯ ಮಾತನ್ನು ಓದಿ ಹೇಳಿ, ಒಪ್ಪಿದರೆ ಗುರುತಿಸಿ." },
  // land
  "Land record (RTC) not checked yet": { at: "desk", q: "find", kn: "ಪಹಣಿ ಇನ್ನೂ ನೋಡಿಲ್ಲ", todo: "ಸರ್ವೆ ನಂಬರ್ ಹಾಕಿ ಭೂಮಿಯಿಂದ ಪಹಣಿ ತನ್ನಿ." },
  "Not confirmed which RTC owner this is about": { at: "desk", q: "owner", kn: "ಯಾವ ಮಾಲೀಕರ ಬಗ್ಗೆ ಎಂದು ಆರಿಸಿಲ್ಲ", todo: "ಜಮೀನು ಹಂತದಲ್ಲಿ ಮಾಲೀಕರ ಹೆಸರು ಒತ್ತಿ." },
  "That owner has died": { at: "desk", q: "alive", kn: "ಆ ಮಾಲೀಕರು ತೀರಿಕೊಂಡಿದ್ದಾರೆ", todo: "ಮೊದಲು ಪೌತಿ ಆಗಬೇಕು. “ಮಾಲೀಕರು ತೀರಿಕೊಂಡಿದ್ದಾರೆ” ಪ್ರಕರಣ ಆರಂಭಿಸಿ." },
  "The seller has died since": { at: "taluk", kn: "ಮಾರಿದವರು ಈಗ ತೀರಿಕೊಂಡಿದ್ದಾರೆ", todo: "ನೋಂದಾಯಿತ ಪತ್ರ ಈಗಲೂ ಮಾನ್ಯ. ಕಚೇರಿ ಮಾರಿದವರ ವಾರಸುದಾರರ ಒಪ್ಪಿಗೆ ಕೇಳಬಹುದು." },
  "Not asked whether that owner is alive": { at: "desk", q: "alive", kn: "ಮಾಲೀಕರು ಬದುಕಿದ್ದಾರೆಯೇ ಎಂದು ಕೇಳಿಲ್ಲ", todo: "ಕೇಳಿ. ಊಹೆ ಮಾಡಬೇಡಿ." },
  "The person who died is not the owner on the RTC": { at: "taluk", kn: "ತೀರಿಕೊಂಡವರು ಪಹಣಿಯ ಮಾಲೀಕರಲ್ಲ", todo: "ಅವರದ್ದಲ್ಲದ ಜಮೀನು ಪೌತಿಯಿಂದ ಬರುವುದಿಲ್ಲ. ಇದನ್ನು ಸ್ಪಷ್ಟವಾಗಿ ಹೇಳಿ. ದಾಖಲೆ ತಪ್ಪು ಎನಿಸಿದರೆ ತಹಶೀಲ್ದಾರ್ ತೀರ್ಮಾನಿಸುತ್ತಾರೆ. ಶುಲ್ಕ ಬೇಡ." },
  "An older ancestor's name is still on the RTC": { at: "desk", q: "owner", kn: "ಪಹಣಿಯಲ್ಲಿ ಇನ್ನೂ ಹಿರಿಯರ ಹೆಸರಿದೆ", todo: "ಮೊದಲು ಅಜ್ಜ/ಅಜ್ಜಿಯ ಪೌತಿ, ನಂತರ ತಂದೆ/ತಾಯಿಯದು. ಪ್ರತಿ ಸಾವಿಗೆ ಒಂದು ಪ್ರಕರಣ ತೆರೆಯಿರಿ." },
  "Not confirmed who on the RTC died": { at: "desk", q: "owner", kn: "ಪಹಣಿಯಲ್ಲಿ ಯಾರು ತೀರಿಕೊಂಡರು ಎಂದು ಆರಿಸಿಲ್ಲ", todo: "ಜಮೀನು ಹಂತದಲ್ಲಿ ಅವರ ಹೆಸರು ಒತ್ತಿ." },
  "Only the family's own RTC copy was used": { at: "desk", q: "find", kn: "ಕುಟುಂಬದ ಪಹಣಿ ಪ್ರತಿ ಮಾತ್ರ ಬಳಸಲಾಗಿದೆ", todo: "ಅದು ಪುರಾವೆ ಅಲ್ಲ. ಸಲ್ಲಿಸುವ ಮೊದಲು ಭೂಮಿಯಿಂದ ಅಧಿಕೃತ ಪಹಣಿ ತನ್ನಿ." },
  "Test RTC in use": { at: "desk", q: "find", kn: "ಇದು ಅಭ್ಯಾಸದ ಪಹಣಿ", todo: "ನಿಜವಾದ ಕುಟುಂಬಕ್ಕೆ ಭೂಮಿಯಿಂದ ನಿಜವಾದ ಪಹಣಿ ತನ್ನಿ." },
  "Court cases not checked": { at: "desk", q: "court", kn: "ನ್ಯಾಯಾಲಯ ಪ್ರಕರಣ ನೋಡಿಲ್ಲ", todo: "ಇ-ಚಾವಡಿ / RCCMS ನಲ್ಲಿ ಈ ಸರ್ವೆ ನಂಬರ್ ನೋಡಿ ಉತ್ತರಿಸಿ." },
  "A court case or court stay is on this land": { at: "court", q: "court", kn: "ಈ ಜಮೀನಿನ ಮೇಲೆ ಪ್ರಕರಣ ಅಥವಾ ತಡೆಯಾಜ್ಞೆ ಇದೆ", todo: "ಅದು ಮುಗಿಯುವವರೆಗೆ ಏನನ್ನೂ ಸಲ್ಲಿಸಲು ಆಗದು. ಉಚಿತ ಕಾನೂನು ನೆರವಿನ (DLSA) ವಿಳಾಸ ಕೊಡಿ." },
  "A government restriction is shown on the RTC": { at: "taluk", kn: "ಪಹಣಿಯಲ್ಲಿ ಸರ್ಕಾರಿ ನಿರ್ಬಂಧ ಇದೆ", todo: "ಪೌತಿಗೆ ಸಾಮಾನ್ಯವಾಗಿ ಅಡ್ಡಿ ಇಲ್ಲ, ಮಾರಾಟಕ್ಕೆ ಅನುಮತಿ ಬೇಕಾಗಬಹುದು. ತಹಶೀಲ್ದಾರ್ ಕಚೇರಿಯಲ್ಲಿ ಖಚಿತಪಡಿಸಿ." },
  "Another change (mutation) is already pending on this land": { at: "taluk", kn: "ಈ ಜಮೀನಿಗೆ ಬೇರೊಂದು ಮ್ಯುಟೇಶನ್ ಬಾಕಿ ಇದೆ", todo: "ಸಲ್ಲಿಸುವ ಮೊದಲು ಅದು ಏನೆಂದು ಗ್ರಾಮ ಲೆಕ್ಕಾಧಿಕಾರಿಯನ್ನು ಕೇಳಿ." },
  // papers photographed
  "A paper does not match the government record": { at: "desk", kn: "ಒಂದು ದಾಖಲೆ ಸರ್ಕಾರಿ ದಾಖಲೆಗೆ ಹೊಂದುತ್ತಿಲ್ಲ", todo: "ಸರ್ಕಾರಿ ಪ್ರತಿಯನ್ನೇ ನಂಬಿ. ಈ ದಾಖಲೆ ಎಲ್ಲಿಂದ ಬಂತು ಎಂದು ಕೇಳಿ." },
  // sale, gift
  "No registered sale deed: the land has not legally moved": { at: "subreg", kn: "ನೋಂದಾಯಿತ ಕ್ರಯಪತ್ರ ಇಲ್ಲ: ಜಮೀನು ಕಾನೂನಿನಂತೆ ವರ್ಗ ಆಗಿಲ್ಲ", todo: "ನೋಂದಾಯಿತ ಕ್ರಯಪತ್ರದಿಂದ ಮಾತ್ರ ಜಮೀನು ವರ್ಗ ಆಗುತ್ತದೆ. ಮಾರಿದವರು ಅಥವಾ ಅವರ ವಾರಸುದಾರರು ಉಪನೋಂದಣಿ ಕಚೇರಿಯಲ್ಲಿ ನೋಂದಾಯಿಸಬೇಕು. ಒಪ್ಪದಿದ್ದರೆ ಸಿವಿಲ್ ನ್ಯಾಯಾಲಯ." + AID },
  "Deed number not written": { at: "desk", q: "docNo", kn: "ಪತ್ರದ ಸಂಖ್ಯೆ ಬರೆದಿಲ್ಲ", todo: "ಪತ್ರದಲ್ಲಿರುವ ದಾಖಲೆ ಸಂಖ್ಯೆ ಮತ್ತು ವರ್ಷ ಬರೆಯಿರಿ." },
  "The EC does not show this sale": { at: "subreg", kn: "ಋಣಭಾರ ಪ್ರಮಾಣಪತ್ರದಲ್ಲಿ ಈ ಕ್ರಯ ಇಲ್ಲ", todo: "ಮುಂದುವರಿಯಬೇಡಿ. ಉಪನೋಂದಣಿ ಕಚೇರಿಯಲ್ಲಿ ಕೇಳಿ: ಪತ್ರ ನಕಲಿ ಇರಬಹುದು ಅಥವಾ ಇನ್ನೂ ಸೇರಿಸಿಲ್ಲದಿರಬಹುದು." },
  "The seller is not the owner on the RTC": { at: "desk", q: "nameMatch", kn: "ಮಾರಿದವರು ಪಹಣಿಯ ಮಾಲೀಕರಲ್ಲ", todo: "ಕಾಗುಣಿತ ವ್ಯತ್ಯಾಸವೋ, ಬೇರೆ ವ್ಯಕ್ತಿಯೋ ನೋಡಿ. ಮಾಲೀಕರಲ್ಲದವರು ಜಮೀನು ಮಾರಲು ಆಗದು." },
  "Mutation not started": { at: "nada", kn: "ಮ್ಯುಟೇಶನ್ ಆರಂಭವಾಗಿಲ್ಲ", todo: "30 ದಿನಗಳಲ್ಲಿ ಆರಂಭವಾಗದಿದ್ದರೆ ಪತ್ರದ ಪ್ರತಿಯೊಂದಿಗೆ ನಾಡಕಚೇರಿಯಲ್ಲಿ ಅರ್ಜಿ ಹಾಕಿ." },
  "The mutation was rejected": { at: "taluk", kn: "ಮ್ಯುಟೇಶನ್ ತಿರಸ್ಕೃತವಾಗಿದೆ", todo: "ಕಾರಣವನ್ನು ಬರಹದಲ್ಲಿ ಪಡೆಯಿರಿ. ಸರಿಪಡಿಸಿ ಮತ್ತೆ ಅರ್ಜಿ ಹಾಕಿ, ಅಥವಾ ಸಹಾಯಕ ಆಯುಕ್ತರಿಗೆ ಮೇಲ್ಮನವಿ ಸಲ್ಲಿಸಿ. ಗಡುವನ್ನು ಕಚೇರಿಯಲ್ಲಿ ಖಚಿತಪಡಿಸಿ." },
  "The gift is not registered": { at: "subreg", kn: "ದಾನಪತ್ರ ನೋಂದಣಿ ಆಗಿಲ್ಲ", todo: "ನೋಂದಾಯಿತ ದಾನಪತ್ರ ಮಾತ್ರ ಮಾನ್ಯ. ಕೊಡುವವರು ಬದುಕಿರುವಾಗಲೇ ಉಪನೋಂದಣಿ ಕಚೇರಿಯಲ್ಲಿ ನೋಂದಾಯಿಸಬೇಕು." },
  "This is a will, not a gift": { at: "desk", q: "deed", kn: "ಇದು ದಾನವಲ್ಲ, ಉಯಿಲು", todo: "“ಮಾಲೀಕರು ತೀರಿಕೊಂಡಿದ್ದಾರೆ” ಪ್ರಕರಣ ಆರಂಭಿಸಿ. ಉಯಿಲನ್ನು ಅಲ್ಲಿ ನೋಡಲಾಗುತ್ತದೆ." },
  "The EC does not show this gift": { at: "subreg", kn: "ಋಣಭಾರ ಪ್ರಮಾಣಪತ್ರದಲ್ಲಿ ಈ ದಾನ ಇಲ್ಲ", todo: "ಮುಂದುವರಿಯಬೇಡಿ. ಉಪನೋಂದಣಿ ಕಚೇರಿಯಲ್ಲಿ ಕೇಳಿ." },
  // partition
  "An owner on the RTC has died": { at: "desk", q: "allAlive", kn: "ಪಹಣಿಯ ಒಬ್ಬ ಮಾಲೀಕರು ತೀರಿಕೊಂಡಿದ್ದಾರೆ", todo: "ಮೊದಲು ಅವರ ಪೌತಿ ಮಾಡಿ (“ಮಾಲೀಕರು ತೀರಿಕೊಂಡಿದ್ದಾರೆ” ಪ್ರಕರಣ), ನಂತರ ವಿಭಾಗ." },
  "Not everyone agrees on the split": { at: "court", kn: "ಹಂಚಿಕೆಗೆ ಎಲ್ಲರೂ ಒಪ್ಪಿಲ್ಲ", todo: "ಒಪ್ಪಿಗೆ ಇಲ್ಲದ ವಿಭಾಗ ಸಿವಿಲ್ ನ್ಯಾಯಾಲಯಕ್ಕೆ ಹೋಗುತ್ತದೆ." + AID },
  "A partition by word is hard to prove": { at: "subreg", kn: "ಬಾಯಿಮಾತಿನ ವಿಭಾಗ ಸಾಬೀತುಪಡಿಸುವುದು ಕಷ್ಟ", todo: "ವಿಭಾಗಪತ್ರ ಬರೆದು ಉಪನೋಂದಣಿ ಕಚೇರಿಯಲ್ಲಿ ನೋಂದಾಯಿಸಿ. ಮುದ್ರಾಂಕ ಶುಲ್ಕವನ್ನು ಅಲ್ಲಿ ಕೇಳಿ." },
  "How to divide is not decided": { at: "family", kn: "ಹೇಗೆ ಹಂಚಬೇಕೆಂದು ತೀರ್ಮಾನ ಆಗಿಲ್ಲ", todo: "ಕುಟುಂಬವೇ ತೀರ್ಮಾನಿಸಬೇಕು. ವಂಶ ಜಮೀನು ಹಂಚುವುದಿಲ್ಲ." },
  "Deed or decree number not written": { at: "desk", q: "docNo", kn: "ಪತ್ರ ಅಥವಾ ಆದೇಶದ ಸಂಖ್ಯೆ ಬರೆದಿಲ್ಲ", todo: "ದಾಖಲೆಯಿಂದ ನೋಡಿ ಬರೆಯಿರಿ." },
  "No survey sketch for the new parts": { at: "survey", kn: "ಹೊಸ ಭಾಗಗಳ ನಕ್ಷೆ (11ಇ) ಇಲ್ಲ", todo: "ನೋಂದಣಿಗೆ ಮೊದಲು ಭೂಮಾಪನ ಕಚೇರಿಯಲ್ಲಿ 11ಇ ನಕ್ಷೆಗೆ ಅರ್ಜಿ ಹಾಕಿ." },
  "Survey sketch applied, not ready": { at: "survey", kn: "ನಕ್ಷೆಗೆ ಅರ್ಜಿ ಹಾಕಿದೆ, ಇನ್ನೂ ಬಂದಿಲ್ಲ", todo: "11ಇ ನಕ್ಷೆ ಬರುವವರೆಗೆ ಕಾಯಿರಿ. ಪತ್ರಕ್ಕೆ ಅದು ಬೇಕು." },
  // correction
  "Name spelling to correct": { at: "taluk", kn: "ಹೆಸರಿನ ಕಾಗುಣಿತ ತಿದ್ದಬೇಕು", todo: "ಆಧಾರ್ ಮತ್ತು ಸರಿಯಾದ ಹೆಸರಿರುವ ಹಳೆಯ ಪಹಣಿ ಅಥವಾ ಪತ್ರದೊಂದಿಗೆ ತಹಶೀಲ್ದಾರ್‌ಗೆ ಅರ್ಜಿ ಹಾಕಿ." },
  "Land size or number to correct": { at: "survey", kn: "ವಿಸ್ತೀರ್ಣ ಅಥವಾ ನಂಬರ್ ತಿದ್ದಬೇಕು", todo: "ಅಳತೆಗಾಗಿ ಭೂಮಾಪನ ಕಚೇರಿಗೆ ಅರ್ಜಿ ಹಾಕಿ. ನಂತರ ತಹಶೀಲ್ದಾರ್ ಪಹಣಿ ತಿದ್ದುತ್ತಾರೆ." },
  "Someone else's name is on their land": { at: "court", kn: "ಅವರ ಜಮೀನಿನಲ್ಲಿ ಬೇರೆಯವರ ಹೆಸರಿದೆ", todo: "ಇದು ವಿವಾದ: ಸಹಾಯಕ ಆಯುಕ್ತರು ಅಥವಾ ಸಿವಿಲ್ ನ್ಯಾಯಾಲಯ ತೀರ್ಮಾನಿಸುತ್ತದೆ." + AID },
  "No proof to show": { at: "taluk", kn: "ತೋರಿಸಲು ದಾಖಲೆ ಇಲ್ಲ", todo: "ಮೊದಲು ಭೂಮಿಯಿಂದ ಹಳೆಯ ಪಹಣಿ, ಅಥವಾ ತಾಲ್ಲೂಕು ಕಚೇರಿಯಿಂದ ದೃಢೀಕೃತ ಪ್ರತಿ ಪಡೆಯಿರಿ." },
  // stuck
  "Application number not written": { at: "desk", q: "appNo", kn: "ಅರ್ಜಿ ಸಂಖ್ಯೆ ಬರೆದಿಲ್ಲ", todo: "ಸ್ವೀಕೃತಿ ಚೀಟಿಯಿಂದ ನೋಡಿ ಬರೆಯಿರಿ." },
  "Waiting past the time limit": { at: "taluk", kn: "ಗಡುವು ಮೀರಿ ಬಾಕಿ ಇದೆ", todo: "ಭೂಮಿಯಲ್ಲಿ ಸ್ಥಿತಿ ನೋಡಿ. ಸಕಾಲ ಗಡುವು ಮೀರಿದ್ದರೆ ಸಕಾಲ ದೂರು ಕೊಡಿ." },
  "Application rejected": { at: "taluk", kn: "ಅರ್ಜಿ ತಿರಸ್ಕೃತವಾಗಿದೆ", todo: "ಕಾರಣ ಸರಿಪಡಿಸಿ ಮತ್ತೆ ಅರ್ಜಿ ಹಾಕಿ, ಅಥವಾ ಸಹಾಯಕ ಆಯುಕ್ತರಿಗೆ ಮೇಲ್ಮನವಿ ಸಲ್ಲಿಸಿ." },
  "Someone objected": { at: "court", kn: "ಯಾರೋ ಆಕ್ಷೇಪಿಸಿದ್ದಾರೆ", todo: "ಈಗ ಇದು ವಿವಾದ; ಅಧಿಕಾರಿ ವಿಚಾರಣೆ ಮಾಡುತ್ತಾರೆ." + AID },
  // check
  "The person is not the owner on the RTC": { at: "desk", q: "isOwner", kn: "ಈ ವ್ಯಕ್ತಿ ಪಹಣಿಯ ಮಾಲೀಕರಲ್ಲ", todo: "ಮಾಲೀಕರು ಮಾತ್ರ ಜಮೀನು ಮಾರಬಹುದು ಅಥವಾ ಅದರ ಮೇಲೆ ಸಾಲ ಪಡೆಯಬಹುದು." },
  "The EC shows a loan or sale": { at: "bank", kn: "ಋಣಭಾರ ಪ್ರಮಾಣಪತ್ರದಲ್ಲಿ ಸಾಲ ಅಥವಾ ಕ್ರಯ ಇದೆ", todo: "ಪ್ರತಿ ನಮೂದನ್ನು ಓದಿ. ಮಾರುವ ಮೊದಲು ಸಾಲ ತೀರಿಸಬೇಕು ಅಥವಾ ಬ್ಯಾಂಕಿಗೆ ತಿಳಿಸಬೇಕು." },
  "A loan is shown on the RTC": { at: "bank", kn: "ಪಹಣಿಯಲ್ಲಿ ಸಾಲ ಇದೆ", todo: "ಮಾರುವ ಮೊದಲು ಬ್ಯಾಂಕಿನಿಂದ ಸಾಲ ಬಾಕಿ ಇಲ್ಲ ಎಂಬ ಪತ್ರ ಪಡೆಯಿರಿ." },
  // dispute
  "This is a dispute": { at: "court", kn: "ಇದು ವಿವಾದ", todo: "ಕಂದಾಯ ವಿಷಯ ಸಹಾಯಕ ಆಯುಕ್ತರಿಗೆ, ಮಾಲೀಕತ್ವ ಸಿವಿಲ್ ನ್ಯಾಯಾಲಯಕ್ಕೆ. ಸರ್ಕಾರಿ ಜಮೀನು ಎಂದರೆ ತಹಶೀಲ್ದಾರ್ ಮತ್ತು ಸಹಾಯಕ ಆಯುಕ್ತರು ಕೇಳುತ್ತಾರೆ." + AID },
  // death
  "Name of the person who died is missing": { at: "desk", q: "name", kn: "ತೀರಿಕೊಂಡವರ ಹೆಸರು ಬರೆದಿಲ್ಲ", todo: "“ಮೃತರು” ಹಂತದಲ್ಲಿ ಬರೆಯಿರಿ." },
  "Death not registered": { at: "taluk", kn: "ಮರಣ ನೋಂದಣಿ ಆಗಿಲ್ಲ", todo: "ತಾಲ್ಲೂಕು ಕಚೇರಿಯಲ್ಲಿ ತಡವಾದ ನೋಂದಣಿ ಮಾಡಿಸಿ. ಆಸ್ಪತ್ರೆ ದಾಖಲೆ ಅಥವಾ ಪಂಚಾಯಿತಿ ಪತ್ರ ತನ್ನಿ." },
  "Death certificate lost": { at: "desk", q: "cert", kn: "ಮರಣ ಪ್ರಮಾಣಪತ್ರ ಕಳೆದಿದೆ", todo: "ಕುಟುಂಬದ ಫೋನ್ OTP ಬಳಸಿ ಸೇವಾ ಸಿಂಧು / ಇ-ಜನ್ಮದಿಂದ ಮತ್ತೆ ಪಡೆಯಿರಿ, ಅಥವಾ ನೋಂದಣಾಧಿಕಾರಿಯನ್ನು ಕೇಳಿ." },
  "Death certificate not checked": { at: "desk", q: "cert", kn: "ಮರಣ ಪ್ರಮಾಣಪತ್ರ ನೋಡಿಲ್ಲ", todo: "ಮರಣ ಪ್ರಮಾಣಪತ್ರ ಕೇಳಿ." },
  "Different personal law": { at: "court", kn: "ಬೇರೆ ವೈಯಕ್ತಿಕ ಕಾನೂನು ಅನ್ವಯಿಸುತ್ತದೆ", todo: "ವಂಶ ಹಿಂದೂ ಕುಟುಂಬಗಳ ಪಾಲು ಮಾತ್ರ ತೋರಿಸುತ್ತದೆ. ವಾರಸುದಾರರ ಪಟ್ಟಿಗೆ DLSA ಕಾನೂನು ನೆರವು ಅಥವಾ ವಕೀಲರ ಬಳಿ ಕಳುಹಿಸಿ." },
  "Religion or man/woman not filled": { at: "desk", q: "sex", kn: "ಧರ್ಮ ಅಥವಾ ಗಂಡು/ಹೆಣ್ಣು ಬರೆದಿಲ್ಲ", todo: "“ಮೃತರು” ಹಂತದಲ್ಲಿ ಆರಿಸಿ. ವಾರಸುದಾರರು ಯಾರು ಎಂಬುದು ಇದರ ಮೇಲೆ ನಿಂತಿದೆ." },
  // will
  "Will not asked": { at: "desk", q: "has", kn: "ಉಯಿಲಿನ ಬಗ್ಗೆ ಕೇಳಿಲ್ಲ", todo: "ಉಯಿಲು ಬರೆದಿದ್ದರೇ ಎಂದು ಕೇಳಿ." },
  "Family is not sure about a will": { at: "subreg", kn: "ಉಯಿಲು ಇದೆಯೇ ಎಂದು ಕುಟುಂಬಕ್ಕೆ ಗೊತ್ತಿಲ್ಲ", todo: "ನೋಂದಾಯಿತ ಉಯಿಲು ಉಪನೋಂದಣಿ ಕಚೇರಿಯಲ್ಲಿ ಇರುತ್ತದೆ: ಅಲ್ಲಿ ವಿಚಾರಿಸಿ. ಇಲ್ಲದಿದ್ದರೆ ಪ್ರತಿ ವಾರಸುದಾರರು “ಉಯಿಲು ಇಲ್ಲ” ಎಂದು ಬರೆದು ಕೊಡಬೇಕು." },
  "Someone does not accept the will": { at: "court", kn: "ಉಯಿಲನ್ನು ಒಬ್ಬರು ಒಪ್ಪುತ್ತಿಲ್ಲ", todo: "ವಿವಾದಿತ ಉಯಿಲು ಸಿವಿಲ್ ನ್ಯಾಯಾಲಯಕ್ಕೆ ಹೋಗುತ್ತದೆ." + AID },
  "Not confirmed that every heir accepts the will": { at: "desk", q: "accepted", kn: "ಎಲ್ಲ ವಾರಸುದಾರರೂ ಉಯಿಲನ್ನು ಒಪ್ಪಿದ್ದಾರೆಯೇ ಗೊತ್ತಿಲ್ಲ", todo: "ಪ್ರತಿಯೊಬ್ಬರನ್ನೂ ಕೇಳಿ. ಎಲ್ಲರೂ ಒಪ್ಪಿದರೆ ಫಾರಂ-1 ಜೊತೆ ಸಲ್ಲಿಸಿ. ಯಾರಾದರೂ ಆಕ್ಷೇಪಿಸಿದರೆ ನ್ಯಾಯಾಲಯ." },
  "The will is not registered": { at: "family", kn: "ಉಯಿಲು ನೋಂದಣಿ ಆಗಿಲ್ಲ", todo: "ಅದು ಮಾನ್ಯ, ಆದರೆ ಅಧಿಕಾರಿ ಇಬ್ಬರು ಸಾಕ್ಷಿಗಳನ್ನು ಅಥವಾ ಪ್ರೊಬೇಟ್ ಕೇಳಬಹುದು. ಮೂಲ ಪ್ರತಿಯನ್ನು ಜೋಪಾನವಾಗಿಡಿ." },
  "Who the will gives the land to is not written down": { at: "desk", q: "gives", kn: "ಉಯಿಲು ಯಾರಿಗೆ ಜಮೀನು ಕೊಡುತ್ತದೆ ಎಂದು ಬರೆದಿಲ್ಲ", todo: "ಪ್ರತಿ ಹೆಸರು ಮತ್ತು ಅವರಿಗೆ ಏನು ಎಂಬುದನ್ನು ಉಯಿಲಿನಲ್ಲಿ ಇರುವಂತೆಯೇ ಬರೆಯಿರಿ." },
  // family
  "No family members added": { at: "desk", q: "list", kn: "ಕುಟುಂಬದವರನ್ನು ಸೇರಿಸಿಲ್ಲ", todo: "“ಕುಟುಂಬ” ಹಂತದಲ್ಲಿ ಪ್ರತಿಯೊಬ್ಬರನ್ನೂ ಸೇರಿಸಿ." },
  "Some family questions not asked": { at: "desk", q: "asked", kn: "ಕುಟುಂಬದ ಕೆಲವು ಪ್ರಶ್ನೆ ಕೇಳಿಲ್ಲ", todo: "" },
  "Not known if the land was bought or came from the family": { at: "desk", q: "landType", kn: "ಜಮೀನು ಸ್ವಂತ ಖರೀದಿಯೋ, ಪಿತ್ರಾರ್ಜಿತವೋ ಗೊತ್ತಿಲ್ಲ", todo: "ಕೇಳಿ. ಇದರಿಂದ ಪಾಲು ಬದಲಾಗುತ್ತದೆ (ಪಿತ್ರಾರ್ಜಿತ ಜಮೀನಿನಲ್ಲಿ ಮಕ್ಕಳಿಗೆ ಹುಟ್ಟಿನಿಂದಲೇ ಹಕ್ಕು)." },
  // heirs
  "{} does not agree": { at: "court", kn: "{} ಒಪ್ಪುತ್ತಿಲ್ಲ", todo: "ಇದು ವಿವಾದ. ಸಹಾಯಕ ಆಯುಕ್ತರು ಅಥವಾ ಸಿವಿಲ್ ನ್ಯಾಯಾಲಯಕ್ಕೆ ಹೋಗುತ್ತದೆ. ಉಚಿತ ಕಾನೂನು ನೆರವಿನ (DLSA) ವಿಳಾಸ ಕೊಡಿ." },
  "{} is missing": { at: "court", kn: "{} ಕಾಣೆಯಾಗಿದ್ದಾರೆ", todo: "7 ವರ್ಷಕ್ಕಿಂತ ಹೆಚ್ಚು ಕಾಣೆಯಾಗಿದ್ದರೆ ಮೊದಲು ನ್ಯಾಯಾಲಯದ ಘೋಷಣೆ ಬೇಕು. ಪಟ್ಟಿಯಿಂದ ಎಂದೂ ಬಿಡಬೇಡಿ." },
  "{} is a minor": { at: "desk", kn: "{} ಅಪ್ರಾಪ್ತ ವಯಸ್ಸಿನವರು", todo: "ಪೋಷಕರ ಹೆಸರು ಬರೆಯಿರಿ (ಸಾಮಾನ್ಯವಾಗಿ ತಾಯಿ). ಮುಂದೆ ಅವರ ಪಾಲು ಮಾರಲು ನ್ಯಾಯಾಲಯದ ಅನುಮತಿ ಬೇಕು." },
  "{} lives outside Karnataka": { at: "desk", kn: "{} ಕರ್ನಾಟಕದ ಹೊರಗೆ ಇದ್ದಾರೆ", todo: "ಇ-ಪೌತಿಯಲ್ಲಿ ದೂರದಿಂದಲೇ ಆಧಾರ್ ಇ-ಕೆವೈಸಿ, ಅಥವಾ ನೋಂದಾಯಿತ ಅಧಿಕಾರ ಪತ್ರ. ಯಾವುದು ಎಂದು ಆರಿಸಿ." },
  "{} has not given a statement yet": { at: "family", kn: "{} ಇನ್ನೂ ಹೇಳಿಕೆ ಕೊಟ್ಟಿಲ್ಲ", todo: "ಕರೆ ಮಾಡಿ ಅಥವಾ ಭೇಟಿಯಾಗಿ. ಅವರು ಒಪ್ಪುತ್ತಾರೆಯೇ ಎಂದು ಬರೆಯಿರಿ." },
  "ID of {} not seen": { at: "family", kn: "{} ಅವರ ಆಧಾರ್ ನೋಡಿಲ್ಲ", todo: "ಆಧಾರ್ ಕಾರ್ಡ್ ನೋಡಿ. ಕೊನೆಯ 4 ಅಂಕಿ ಮಾತ್ರ ಬರೆಯಿರಿ." },
  // family tree certificate
  "No family tree certificate (vamshavruksha)": { at: "nada", q: "tree", kn: "ವಂಶವೃಕ್ಷ ಪ್ರಮಾಣಪತ್ರ ಇಲ್ಲ", todo: "ಕುಟುಂಬದ ಹೇಳಿಕೆ ಮುದ್ರಿಸಿ. ₹100 ಮುದ್ರಾಂಕ ಕಾಗದದಲ್ಲಿ 2 ಸಾಕ್ಷಿಗಳೊಂದಿಗೆ ನೋಟರಿ ಮಾಡಿಸಿ. ಅರ್ಜಿದಾರರ ಆಧಾರ್ ಇ-ಕೆವೈಸಿಯೊಂದಿಗೆ ನಾಡಕಚೇರಿ / ಗ್ರಾಮ ಒನ್‌ನಲ್ಲಿ ಅರ್ಜಿ ಹಾಕಿ." },
  "Family tree certificate applied, not issued yet": { at: "nada", kn: "ವಂಶವೃಕ್ಷಕ್ಕೆ ಅರ್ಜಿ ಹಾಕಿದೆ, ಇನ್ನೂ ಬಂದಿಲ್ಲ", todo: "ಸಾಮಾನ್ಯವಾಗಿ 14 ಕೆಲಸದ ದಿನ (ಸಕಾಲ). ಅರ್ಜಿ ಸಂಖ್ಯೆ ಬರೆದಿಟ್ಟು ಸ್ಥಿತಿ ನೋಡುತ್ತಿರಿ." },
  "The family tree certificate does not list everyone": { at: "nada", kn: "ವಂಶವೃಕ್ಷದಲ್ಲಿ ಎಲ್ಲರ ಹೆಸರಿಲ್ಲ", todo: "ಸಲ್ಲಿಸುವ ಮೊದಲು ಸರಿಪಡಿಸಿ. ಮಗಳು ನೋಂದಾಯಿತ ಪತ್ರದಿಂದ ಮಾತ್ರ ತನ್ನ ಪಾಲು ಬಿಟ್ಟುಕೊಡಬಹುದು; ಹೆಸರು ಬಿಡುವುದರಿಂದ ಅಲ್ಲ." },
  "Family tree certificate not compared with the family list": { at: "desk", q: "tree", kn: "ವಂಶವೃಕ್ಷವನ್ನು ಕುಟುಂಬದ ಪಟ್ಟಿಗೆ ಹೋಲಿಸಿಲ್ಲ", todo: "ಪ್ರಮಾಣಪತ್ರದ ಪ್ರತಿ ಹೆಸರನ್ನೂ ಕುಟುಂಬದ ಪಟ್ಟಿಯೊಂದಿಗೆ ನೋಡಿ." },
};

// Lines from shares(): why no shares are listed, and the law behind the ones that are.
export const KN_SHARES = [
  [/^This family follows a different personal law/, "ಈ ಕುಟುಂಬಕ್ಕೆ ಬೇರೆ ವೈಯಕ್ತಿಕ ಕಾನೂನು ಅನ್ವಯಿಸುತ್ತದೆ. ವಂಶ ಅವರ ಪಾಲು ತೋರಿಸುವುದಿಲ್ಲ: DLSA ಕಾನೂನು ನೆರವು ಅಥವಾ ವಕೀಲರನ್ನು ಕೇಳಿ."],
  [/^Ask which succession law/, "ಮೊದಲು ತೀರಿಕೊಂಡವರ ಧರ್ಮ ಆರಿಸಿ."],
  [/^Say whether the person/, "ಮೊದಲು ತೀರಿಕೊಂಡವರು ಗಂಡೋ ಹೆಣ್ಣೋ ಆರಿಸಿ."],
  [/^Ancestral/, "ಪಿತ್ರಾರ್ಜಿತ ಜಮೀನು: ಮಕ್ಕಳಿಗೆ ಹುಟ್ಟಿನಿಂದಲೇ ಪಾಲು ಇದೆ, ಆದ್ದರಿಂದ ಪಾಲು ಬೇರೆಯಾಗುತ್ತದೆ. ಕಂದಾಯ ಕಚೇರಿ ತೀರ್ಮಾನಿಸುತ್ತದೆ."],
  [/^No husband/, "ಗಂಡ, ಮಕ್ಕಳು, ಮೊಮ್ಮಕ್ಕಳು ಪಟ್ಟಿಯಲ್ಲಿಲ್ಲ. ವಾರಸುದಾರರನ್ನು ಕಾನೂನು ತಿಳಿದವರು ಪಟ್ಟಿ ಮಾಡಬೇಕು."],
  [/^No wife/, "ಹೆಂಡತಿ, ಮಕ್ಕಳು, ಮೊಮ್ಮಕ್ಕಳು, ತಾಯಿ ಪಟ್ಟಿಯಲ್ಲಿಲ್ಲ. ವಾರಸುದಾರರನ್ನು ಕಾನೂನು ತಿಳಿದವರು ಪಟ್ಟಿ ಮಾಡಬೇಕು."],
  [/^Hindu Succession Act s\.15/, "ಹಿಂದೂ ಉತ್ತರಾಧಿಕಾರ ಕಾಯ್ದೆ ಕಲಂ 15: ಗಂಡ, ಗಂಡುಮಕ್ಕಳು, ಹೆಣ್ಣುಮಕ್ಕಳಿಗೆ ಸಮಪಾಲು."],
  [/^Hindu Succession Act s\.8/, "ಹಿಂದೂ ಉತ್ತರಾಧಿಕಾರ ಕಾಯ್ದೆ ಕಲಂ 8, 10: ಹೆಂಡತಿ, ಪ್ರತಿ ಮಗ, ಪ್ರತಿ ಮಗಳು ಮತ್ತು ತಾಯಿಗೆ ಸಮಪಾಲು. ಮೊದಲೇ ತೀರಿಕೊಂಡ ಮಕ್ಕಳ ಪಾಲು ಅವರ ಕುಟುಂಬಕ್ಕೆ."],
  [/^Not known yet whether he bought/, "ಜಮೀನು ಅವರೇ ಖರೀದಿಸಿದ್ದೋ, ಕುಟುಂಬದಿಂದ ಬಂದದ್ದೋ ಇನ್ನೂ ಗೊತ್ತಿಲ್ಲ. ಖರೀದಿಸಿದ್ದು ಎಂದು ಭಾವಿಸಲಾಗಿದೆ."],
];
export const knShares = (en) => KN_SHARES.find(([re]) => re.test(en || ""))?.[1] || en;

// Adds the Kannada, the place and the question to a finding. `who` is the person's name, if the finding is about one.
export function inKannada(item) {
  const key = item.who ? Object.keys(KN).find((k) => k.includes("{}") && k.replace("{}", () => item.who) === item.title) : item.title;
  const t = KN[key]; if (!t) return item;
  return { ...item, kn: item.kn || t.kn.replace("{}", () => item.who), todoKn: item.todoKn || t.todo, at: item.at || t.at, q: item.q || t.q };
}
