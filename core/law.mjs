// The law sections the triage and the heir checklist rest on. Each entry names its source id in docs/sources.md.
// `confirm: true` means the section number was not re-read from the statute in this repo's sources yet: the desk
// shows "(confirm)" next to it, and the HANDOFF lists it. No rule text here is new law; it is a pointer for people.
export const LAW = {
  "HSA-6": { cite: "Hindu Succession Act 1956, s.6", says: "A daughter is a coparcener by birth, like a son (as amended in 2005). Ancestral (joint family) land goes by s.6 before s.8.", source: "S-HSA" },
  "HSA-8": { cite: "Hindu Succession Act 1956, s.8 and Schedule", says: "When a Hindu man dies without a will, his Class I heirs inherit first: widow, sons, daughters, mother, and the branch of a son or daughter who died before him.", source: "S-HSA" },
  "HSA-10": { cite: "Hindu Succession Act 1956, s.10", says: "Among Class I heirs: the widow (or all widows together) take one share; each surviving son, daughter and the mother take one share each; each predeceased child's branch takes one share.", source: "S-HSA" },
  "HSA-15": { cite: "Hindu Succession Act 1956, s.15", says: "When a Hindu woman dies without a will, her sons, daughters (and children of a predeceased child) and her husband inherit first; land she inherited from her parents goes back to her father's heirs if she left no children.", source: "S-HSA-15", confirm: true },
  "HSA-30": { cite: "Hindu Succession Act 1956, s.30", says: "A Hindu may leave property by will; the will then decides, not the intestate rules.", source: "S-HSA-15", confirm: true },
  "ISA-63": { cite: "Indian Succession Act 1925, s.63", says: "A will must be signed by the testator and attested by two or more witnesses.", source: "S-ISA63" },
  "KLR-128": { cite: "Karnataka Land Revenue Act 1964, s.128–129", says: "A person who acquires a right in land by succession must report it to the village accountant; the mutation is entered after notice to everyone interested.", source: "S-KLR128" },
  "KLR-136": { cite: "Karnataka Land Revenue Act 1964, s.136", says: "Appeals and revision against record-of-rights entries; a disputed entry goes to the Assistant Commissioner, then the Deputy Commissioner.", source: "S-KLR136", confirm: true },
  "TPA-52": { cite: "Transfer of Property Act 1882, s.52", says: "While a suit about the land is pending, any transfer is subject to the court's decree.", source: "S-TPA-52" },
  "TPA-54": { cite: "Transfer of Property Act 1882, s.54", says: "A sale of land is made by a registered instrument; land sold by registered deed is no longer the seller's to pass on.", source: "S-TPA-54" },
  "REG-17": { cite: "Registration Act 1908, s.17(1)(b)", says: "A release (relinquishment) of a share in land must be by a registered deed; a signature on a form does not do it.", source: "S-REG-17", confirm: true },
  "RBD-13": { cite: "Registration of Births and Deaths Act 1969, s.13", says: "A death reported more than a year late is registered only on an order of a magistrate (delayed registration).", source: "S-RBD13", confirm: true },
  "BSA-111": { cite: "Bharatiya Sakshya Adhiniyam 2023, s.111 (formerly Evidence Act s.108)", says: "A person not heard of for seven years is presumed dead only when a court so finds; the desk cannot drop an absent heir.", source: "S-BSA111", confirm: true },
  "HMGA-8": { cite: "Hindu Minority and Guardianship Act 1956, s.8", says: "A guardian cannot sell or mortgage a minor's land without the court's permission.", source: "S-HMGA8", confirm: true },
  "PERSONAL-LAW": { cite: "Muslim Personal Law (Shariat) Application Act 1937; Indian Succession Act 1925, Part V (Christians, Parsis)", says: "Succession follows the family's personal law; Vamsha's built-in checklist covers the Hindu Succession Act only.", source: "S-PERSONAL-LAW", confirm: true },
  "TENURE": { cite: "Grant and tenure conditions (PTCL Act 1978, Inam, Gomala, B-kharab)", says: "Inheritance of granted land is generally allowed, but sale or mortgage may need permission; government land cannot be inherited.", source: "S-TENURE", confirm: true },
  "MUTATION-DOCS": { cite: "Inheritance mutation papers, typical list", says: "Death certificate, family tree (vamshavruksha) certificate, RTC, heirs' ID; filed at the Nadakacheri / Atalji Janasnehi Kendra.", source: "S-MUTATION-DOCS", confirm: true },
};

export const lawRef = (id) => ({ id, ...LAW[id] });
export const citeText = (id) => { const l = LAW[id]; return l ? `${l.cite}${l.confirm ? " (confirm)" : ""}` : id; };
