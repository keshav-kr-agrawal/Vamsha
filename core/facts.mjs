// The questions the triage and the heir checklist need answered by a person. An unanswered question is UNKNOWN,
// and an unknown never counts as a yes: it keeps the case AMBER at best (rule R1, no assumption).
// `source` says where the operator gets the answer; `ask` is the plain question in English and Kannada.
export const QUESTIONS = [
  { key: "law", ask: "Which succession law applies to the family?", kn: "ಕುಟುಂಬಕ್ಕೆ ಯಾವ ವಾರಸು ಕಾನೂನು ಅನ್ವಯಿಸುತ್ತದೆ?", source: "family",
    options: [["hindu", "Hindu, Sikh, Jain or Buddhist (HSA 1956)"], ["muslim", "Muslim"], ["christian", "Christian"], ["parsi", "Parsi"], ["other", "Other / not sure"]] },
  { key: "deceasedSex", ask: "Was the person who died a man or a woman?", kn: "ಮೃತರು ಗಂಡಸೇ ಹೆಂಗಸೇ?", source: "death certificate / family", options: [["male", "Man"], ["female", "Woman"]] },
  { key: "will", ask: "Did the deceased leave a will?", kn: "ಮೃತರು ಉಯಿಲು ಬರೆದಿದ್ದಾರೆಯೇ?", source: "family", options: [["none", "No will"], ["exists", "Yes, there is a will"]] },
  { key: "willAccepted", ask: "Does every heir accept the will?", kn: "ಎಲ್ಲ ವಾರಸುದಾರರು ಉಯಿಲನ್ನು ಒಪ್ಪುತ್ತಾರೆಯೇ?", source: "each heir", onlyIf: (st) => st.order.some((id) => st.papers[id].kind === "will"),
    options: [["yes", "Yes, all accept it"], ["contested", "Someone contests it"]] },
  { key: "ec", ask: "What does the Encumbrance Certificate (EC) show since the owner got the land?", kn: "ಋಣಭಾರ ಪ್ರಮಾಣಪತ್ರ (EC) ಏನು ತೋರಿಸುತ್ತದೆ?", source: "EC from Kaveri (operator's login, family's OTP)",
    options: [["no_transfer", "No sale or gift by the owner"], ["sale", "A registered sale or gift by the owner"], ["fraud", "A sale the family says is forged"]] },
  { key: "court", ask: "Is there a court or revenue case on this land?", kn: "ಈ ಜಮೀನಿನ ಮೇಲೆ ನ್ಯಾಯಾಲಯ ಅಥವಾ ಕಂದಾಯ ಪ್ರಕರಣ ಇದೆಯೇ?", source: "e-Chawadi RCCMS and RTC column 11",
    options: [["none", "None found"], ["pending", "A case is pending"]] },
  { key: "deathRegistered", ask: "Is the death registered?", kn: "ಮರಣ ನೋಂದಣಿ ಆಗಿದೆಯೇ?", source: "death certificate / e-Janma", options: [["yes", "Yes"], ["no", "No, never registered"], ["lost", "Registered, certificate lost"]] },
  { key: "spouseAlive", ask: "Is the husband or wife of the deceased alive?", kn: "ಮೃತರ ಪತಿ/ಪತ್ನಿ ಬದುಕಿದ್ದಾರೆಯೇ?", source: "family", options: [["yes", "Alive"], ["no", "Died / never married"]] },
  { key: "motherAlive", ask: "Is the mother of the deceased alive?", kn: "ಮೃತರ ತಾಯಿ ಬದುಕಿದ್ದಾರೆಯೇ?", source: "family", options: [["yes", "Alive"], ["no", "Died"]] },
  { key: "sonsSaid", ask: "How many sons did the deceased have (living)?", kn: "ಮೃತರಿಗೆ ಎಷ್ಟು ಗಂಡು ಮಕ್ಕಳು (ಬದುಕಿರುವವರು)?", source: "family, each asked separately", number: true },
  { key: "daughtersSaid", ask: "How many daughters did the deceased have (living, married or not)?", kn: "ಮೃತರಿಗೆ ಎಷ್ಟು ಹೆಣ್ಣು ಮಕ್ಕಳು (ಮದುವೆ ಆದವರೂ ಸೇರಿ)?", source: "family, each asked separately; ask the daughters too", number: true },
  { key: "predeceased", ask: "Did any son or daughter die before the deceased, leaving a spouse or children?", kn: "ಯಾರಾದರೂ ಮಗ/ಮಗಳು ಮೊದಲೇ ಮೃತರಾಗಿ ಮಕ್ಕಳು ಇದ್ದಾರೆಯೇ?", source: "family", options: [["no", "No"], ["yes", "Yes"]] },
  { key: "heirMissing", ask: "Is any heir missing, not heard of for 7 years or more?", kn: "ಯಾರಾದರೂ ವಾರಸುದಾರರು 7 ವರ್ಷಕ್ಕೂ ಹೆಚ್ಚು ಕಾಲ ಕಾಣೆಯಾಗಿದ್ದಾರೆಯೇ?", source: "family", options: [["no", "No"], ["yes", "Yes"]] },
  { key: "minors", ask: "Is any heir under 18?", kn: "ಯಾರಾದರೂ ವಾರಸುದಾರರು 18 ವರ್ಷಕ್ಕಿಂತ ಕಡಿಮೆ ವಯಸ್ಸಿನವರೇ?", source: "family / ID", options: [["no", "No"], ["yes", "Yes"]] },
  { key: "objection", ask: "Has any heir or anyone else objected?", kn: "ಯಾರಾದರೂ ಆಕ್ಷೇಪಣೆ ಮಾಡಿದ್ದಾರೆಯೇ?", source: "family / notice period", options: [["none", "No objection so far"], ["yes", "Yes, an objection"]] },
];

export const fact = (st, key) => st.facts?.[key]?.value ?? null;
export const questionsFor = (st) => QUESTIONS.filter((q) => !q.onlyIf || q.onlyIf(st));
