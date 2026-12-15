// Vamsha — Tech4Bharat 2026 prototype deck (statement 1.2). Regenerated from docs/round1/deck/build.js.
// Run: NODE_PATH=<dir with pptxgenjs react react-dom sharp react-icons> node submission/deck/build.cjs
// Theme helper: the pptx skill's scripts/apply_theme.js; set APPLY_THEME to its path, or NOTHEME=1 to skip.
const pptxgen = require("pptxgenjs");
const React = require("react");
const RDS = require("react-dom/server");
const sharp = require("sharp");
const fa = require("react-icons/fa6");
const P = require("path");
const fs = require("fs");
const OUT = P.join(__dirname, "..", "Vamsha-Tech4Bharat-2026.pptx");
const IMG = P.join(__dirname, "..", "img");
const themeJs = [process.env.APPLY_THEME, "/mnt/skills/public/pptx/scripts/apply_theme.js"].filter(Boolean).find((p) => fs.existsSync(p));
const applyTheme = themeJs ? require(themeJs).applyTheme : null;

// Palette from the subject: a revenue register (moss ink on survey paper), ragi-field ochre,
// and an office stamp's vermilion kept for blockers only.
const HEX = {
  ink: "1B2A20", paper: "F3F7F2", moss9: "13291D", moss2: "DCE8DD",
  moss7: "24452F", moss5: "4A6F55", ochre: "B8893A", stamp: "C23B22", ochre2: "F3E7CF", muted: "5B6B5F",
};
const THEME = {
  name: "Vamsha Register",
  headFontFace: "Bookman Old Style",
  bodyFontFace: "Calibri",
  colors: {
    dk1: HEX.ink, lt1: HEX.paper, dk2: HEX.moss9, lt2: HEX.moss2,
    accent1: HEX.moss7, accent2: HEX.moss5, accent3: HEX.ochre, accent4: HEX.stamp,
    accent5: HEX.ochre2, accent6: HEX.muted, hlink: HEX.moss5, folHlink: HEX.moss7,
  },
};

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13.333 x 7.5
pres.title = "Vamsha · Tech4Bharat 2026";
pres.author = "Team Vamsha";
pres.subject = "Tech4Bharat 2026 · Statement 1.2 · Land records";
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
const C = pres.SchemeColor;
const S = pres.shapes;
const W = 13.333;

// ---------- layouts ----------
pres.defineSlideMaster({
  title: "CONTENT",
  background: { color: C.background1 },
  margin: [0.5, 0.6, 0.6, 0.6],
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: 0.6, y: 0.4, w: 12.1, h: 0.95, fontSize: 30, bold: true, color: C.text2, valign: "top", align: "left", margin: 0 }, text: "" } },
    { text: { text: "Vamsha · Tech4Bharat 2026 · Statement 1.2", options: { x: 0.6, y: 7.0, w: 6, h: 0.3, fontSize: 10, color: C.accent6, margin: 0 } } },
  ],
  slideNumber: { x: 12.2, y: 7.0, w: 0.5, h: 0.3, fontSize: 10, color: C.accent6, align: "right" },
});
pres.defineSlideMaster({ title: "DARK", background: { color: C.text2 }, objects: [] });

// ---------- helpers ----------
const iconCache = {};
async function icon(name, hex, size = 256) {
  const key = name + hex;
  if (!iconCache[key]) {
    const svg = RDS.renderToStaticMarkup(React.createElement(fa[name], { color: "#" + hex, size: String(size) }));
    const buf = await sharp(Buffer.from(svg)).png().toBuffer();
    iconCache[key] = "image/png;base64," + buf.toString("base64");
  }
  return iconCache[key];
}
async function iconCircle(slide, x, y, d, name, fill, iconHex, objectName) {
  slide.addShape(S.OVAL, { x, y, w: d, h: d, fill: { color: fill }, line: { type: "none" }, objectName: objectName + " circle" });
  const p = d * 0.25;
  slide.addImage({ data: await icon(name, iconHex), x: x + p, y: y + p, w: d - 2 * p, h: d - 2 * p, objectName: objectName + " icon" });
}
function card(slide, x, y, w, h, fill, objectName, line) {
  slide.addShape(S.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.08, fill: { color: fill }, line: line || { type: "none" }, objectName });
}
function txt(slide, text, o) { slide.addText(text, Object.assign({ isTextBox: true, margin: 0, fontSize: 14, color: C.text1, valign: "top" }, o)); }
function arrow(slide, x, y, w, h, color, name) {
  slide.addShape(S.LINE, { x, y, w, h, line: { color, width: 1.75, endArrowType: "triangle" }, objectName: name });
}
function content(section, title) {
  const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: section });
  s.addText(title, { placeholder: "title" });
  return s;
}

(async () => {
  // ================= 1. TITLE =================
  pres.addSection({ title: "Opening" });
  let s = pres.addSlide({ masterName: "DARK", sectionTitle: "Opening" });
  txt(s, "TECH4BHARAT 2026  ·  THEME 1: REAL ESTATE & LAND  ·  STATEMENT 1.2  ·  AGENTIC AI", { x: 0.7, y: 0.6, w: 12, h: 0.35, fontSize: 12, color: C.accent3, charSpacing: 2, objectName: "kicker" });
  txt(s, "Vamsha", { x: 0.7, y: 1.35, w: 6.4, h: 1.4, fontSize: 72, bold: true, fontFace: THEME.headFontFace, color: C.background1, objectName: "project name" });
  txt(s, "An AI case worker that makes a family's land record clear, inheritable and bankable", { x: 0.7, y: 2.9, w: 6.2, h: 1.3, fontSize: 24, fontFace: THEME.headFontFace, color: C.background2, objectName: "tagline" });
  txt(s, "Voice-first in Kannada  ·  The family approves every step  ·  Built on Lyzr AI agents", { x: 0.7, y: 6.45, w: 8, h: 0.4, fontSize: 14, color: C.background2, objectName: "proof line" });
  // visual: record -> tree -> lender file
  card(s, 7.35, 2.0, 1.55, 2.3, C.accent1, "record sheet", { color: C.accent2, width: 1 });
  txt(s, "RTC · PAHANI", { x: 7.5, y: 2.12, w: 1.3, h: 0.3, fontSize: 10, bold: true, color: C.background2, objectName: "record label" });
  [2.6, 2.85, 3.1, 3.35, 3.6].forEach((yy, i) => s.addShape(S.RECTANGLE, { x: 7.5, y: yy, w: [1.2, 0.9, 1.1, 0.7, 1.0][i], h: 0.05, fill: { color: C.accent2 }, line: { type: "none" }, objectName: "record line " + i }));
  s.addShape(S.OVAL, { x: 8.55, y: 2.79, w: 0.18, h: 0.18, fill: { color: C.accent4 }, line: { type: "none" }, objectName: "blocker 1" });
  s.addShape(S.OVAL, { x: 8.15, y: 3.29, w: 0.18, h: 0.18, fill: { color: C.accent4 }, line: { type: "none" }, objectName: "blocker 2" });
  txt(s, "owner died 2009", { x: 7.5, y: 3.85, w: 1.3, h: 0.3, fontSize: 10, color: C.background2, objectName: "record note" });
  arrow(s, 9.05, 3.15, 0.55, 0, C.background2, "arrow to tree");
  s.addShape(S.OVAL, { x: 10.15, y: 1.85, w: 0.7, h: 0.7, fill: { color: C.accent1 }, line: { color: C.background2, width: 1.5 }, objectName: "root" });
  txt(s, "1", { x: 10.15, y: 1.85, w: 0.7, h: 0.7, fontSize: 16, bold: true, color: C.background1, align: "center", valign: "middle", objectName: "root label" });
  s.addShape(S.LINE, { x: 10.5, y: 2.55, w: 0, h: 0.45, line: { color: C.background2, width: 1.25 }, objectName: "trunk" });
  s.addShape(S.LINE, { x: 9.8, y: 3.0, w: 1.4, h: 0, line: { color: C.background2, width: 1.25 }, objectName: "branch" });
  [9.8, 10.5, 11.2].forEach((cx, i) => {
    s.addShape(S.LINE, { x: cx, y: 3.0, w: 0, h: 0.3, line: { color: C.background2, width: 1.25 }, objectName: "twig " + i });
    s.addShape(S.OVAL, { x: cx - 0.3, y: 3.3, w: 0.6, h: 0.6, fill: { color: C.accent2 }, line: { type: "none" }, objectName: "heir " + i });
    txt(s, "1/3", { x: cx - 0.3, y: 3.3, w: 0.6, h: 0.6, fontSize: 12, bold: true, color: C.background1, align: "center", valign: "middle", objectName: "share " + i });
  });
  txt(s, "HEIRS · SHARES CHECKED BY CODE", { x: 9.2, y: 4.05, w: 2.6, h: 0.3, fontSize: 10, color: C.background2, align: "center", objectName: "tree caption" });
  s.addShape(S.ROUNDED_RECTANGLE, { x: 9.3, y: 4.5, w: 2.4, h: 0.42, rectRadius: 0.2, fill: { type: "none" }, line: { color: C.accent3, width: 1.25 }, objectName: "consent pill" });
  txt(s, "Co-heir consent by voice  ✓ ✓ ✓", { x: 9.3, y: 4.5, w: 2.4, h: 0.42, fontSize: 11, color: C.accent3, align: "center", valign: "middle", objectName: "consent text" });
  arrow(s, 11.65, 3.15, 0.4, 0, C.background2, "arrow to file");
  card(s, 12.1, 2.4, 0.95, 1.5, C.background1, "lender file");
  s.addShape(S.RECTANGLE, { x: 12.22, y: 2.6, w: 0.7, h: 0.07, fill: { color: C.accent2 }, line: { type: "none" }, objectName: "file line" });
  s.addShape(S.ROUNDED_RECTANGLE, { x: 12.22, y: 3.0, w: 0.7, h: 0.12, rectRadius: 0.06, fill: { color: C.background2 }, line: { type: "none" }, objectName: "range track" });
  s.addShape(S.ROUNDED_RECTANGLE, { x: 12.35, y: 3.0, w: 0.35, h: 0.12, rectRadius: 0.06, fill: { color: C.accent2 }, line: { type: "none" }, objectName: "range band" });
  txt(s, "READY", { x: 12.1, y: 3.4, w: 0.95, h: 0.3, fontSize: 10, bold: true, color: C.accent1, align: "center", objectName: "file status" });
  txt(s, "LENDER FILE", { x: 11.8, y: 4.05, w: 1.5, h: 0.3, fontSize: 10, color: C.background2, align: "center", objectName: "file caption" });
  s.addNotes("Vamsha: an AI case worker for statement 1.2. It takes a family's unclear land record and turns it into land they can inherit, sell or borrow against. The picture: the record becomes a family tree of heirs, and the tree becomes a lender-ready file.");

  // ================= 2. PROBLEM =================
  pres.addSection({ title: "Problem" });
  s = content("Problem", "The land is theirs in practice, but not on paper");
  txt(s, "For most farming families, land is the biggest asset they own. Yet the record often still shows a parent or grandparent who died years ago, because the land was never formally partitioned.", { x: 0.6, y: 1.6, w: 5.6, h: 1.9, fontSize: 20, fontFace: THEME.headFontFace, color: C.text2, objectName: "problem statement" });
  txt(s, [{ text: "About 48 lakh ", options: { bold: true, color: C.accent4 } }, { text: "owners named on Karnataka's land records have died, and the land never moved to their heirs.", options: {} }], { x: 0.6, y: 3.55, w: 5.6, h: 0.9, fontSize: 16, color: C.text2, objectName: "problem consequence" });
  txt(s, "Village officers' reports, IIHS, Evaluation of Quality of Land Records: Karnataka (draft, 2025)", { x: 0.6, y: 4.45, w: 5.6, h: 0.5, fontSize: 10, italic: true, color: C.accent6, objectName: "problem source" });
  const pains = [
    ["FaHouseChimney", "Can't inherit it cleanly", "Mutations stall on missing papers and co-heirs who moved away."],
    ["FaHandshakeSlash", "Can't sell it fairly", "No clean title and no credible value, so buyers discount it."],
    ["FaBuildingColumns", "Can't borrow against it", "Banks turn the land away, and the family goes to a moneylender."],
  ];
  for (let i = 0; i < 3; i++) {
    const y = 1.6 + i * 1.2;
    card(s, 6.8, y, 5.9, 1.05, C.background2, "pain card " + i);
    await iconCircle(s, 7.0, y + 0.2, 0.65, pains[i][0], C.accent4, HEX.paper, "pain " + i);
    txt(s, pains[i][1], { x: 7.85, y: y + 0.15, w: 4.7, h: 0.35, fontSize: 16, bold: true, color: C.text2, objectName: "pain title " + i });
    txt(s, pains[i][2], { x: 7.85, y: y + 0.52, w: 4.7, h: 0.45, fontSize: 14, color: C.text1, objectName: "pain text " + i });
  }
  txt(s, "THE PICTURE IS SPLIT ACROSS", { x: 0.6, y: 5.45, w: 6, h: 0.3, fontSize: 11, bold: true, color: C.accent6, charSpacing: 2, objectName: "split label" });
  ["Village accountant", "Taluk office", "Document writer", "Lawyer"].forEach((t, i) => {
    s.addShape(S.ROUNDED_RECTANGLE, { x: 0.6 + i * 2.35, y: 5.85, w: 2.15, h: 0.5, rectRadius: 0.25, fill: { color: C.background2 }, line: { type: "none" }, objectName: "holder " + i });
    txt(s, t, { x: 0.6 + i * 2.35, y: 5.85, w: 2.15, h: 0.5, fontSize: 14, color: C.text2, align: "center", valign: "middle", objectName: "holder text " + i });
  });
  txt(s, "…and families pay people to read their own records.", { x: 10.0, y: 5.85, w: 2.7, h: 0.5, fontSize: 14, italic: true, color: C.accent4, valign: "middle", objectName: "split punchline" });
  s.addNotes("The problem in one sentence: the land is theirs in practice but not on paper. Three things follow: they cannot inherit, sell or borrow. And the information is split across four people, each holding one piece.");

  // ================= 3. TODAY'S PATH =================
  s = content("Problem", "Today the file stalls, and the moneylender wins");
  const path = ["Hears about the process from an agent", "Collects papers over months", "Application bounces on a mismatch", "A co-heir can't be reached", "The bank says no", "Borrows from a moneylender"];
  const stall = [false, false, true, true, true, false];
  for (let i = 0; i < 6; i++) {
    const x = 0.6 + i * 2.05;
    s.addShape(S.OVAL, { x: x + 0.55, y: 1.75, w: 0.7, h: 0.7, fill: { color: stall[i] ? C.accent4 : (i === 5 ? C.text2 : C.accent2) }, line: { type: "none" }, objectName: "path node " + i });
    txt(s, stall[i] ? "✕" : String(i + 1), { x: x + 0.55, y: 1.75, w: 0.7, h: 0.7, fontSize: 18, bold: true, color: C.background1, align: "center", valign: "middle", objectName: "path mark " + i });
    if (i < 5) s.addShape(S.LINE, { x: x + 1.3, y: 2.1, w: 1.3, h: 0, line: { color: C.accent6, width: 1.25, dashType: "dash" }, objectName: "path link " + i });
    txt(s, path[i], { x: x, y: 2.6, w: 1.8, h: 0.95, fontSize: 14, color: C.text1, align: "center", objectName: "path text " + i });
  }
  const costs = [["FaHourglassHalf", "Months of delay", "Office visits, lost wages and a process that can run for years."], ["FaIndianRupeeSign", "Paying to be read to", "Agents and document writers take a cut to interpret the family's own records."], ["FaScaleUnbalanced", "Disputes that last", "Unclear shares turn into family disagreements that end up in court."]];
  for (let i = 0; i < 3; i++) {
    const x = 0.6 + i * 4.1;
    card(s, x, 4.1, 3.9, 2.4, C.background2, "cost card " + i);
    await iconCircle(s, x + 0.3, 4.35, 0.7, costs[i][0], C.accent1, HEX.paper, "cost " + i);
    txt(s, costs[i][1], { x: x + 0.3, y: 5.2, w: 3.3, h: 0.4, fontSize: 18, bold: true, fontFace: THEME.headFontFace, color: C.text2, objectName: "cost title " + i });
    txt(s, costs[i][2], { x: x + 0.3, y: 5.65, w: 3.3, h: 0.75, fontSize: 14, objectName: "cost text " + i });
  }
  s.addNotes("This is the path a family takes today. The red crosses are where files stall: the mismatch found too late, the co-heir nobody can reach, and the bank that turns the land away. The family ends at the moneylender.");

  // ================= 4. WHO =================
  s = content("Problem", "Three people need the same record to be clear");
  const who = [
    ["FaPeopleRoof", "The farming family", "Owns the land in practice but not on paper. Often limited literacy, Kannada or mixed speech, an entry-level Android phone.", "Needs: to know what's wrong, what to do next, and to be able to use the land."],
    ["FaPeopleArrows", "Co-heirs who left", "Siblings and cousins now in towns and cities, each holding a share that must be agreed.", "Needs: to understand their share and consent without travelling back."],
    ["FaBuildingColumns", "The lender", "A bank branch, NBFC or cooperative that would lend against land if the file were complete.", "Needs: a clean title chain, open issues listed, and an honest value range."],
  ];
  for (let i = 0; i < 3; i++) {
    const x = 0.6 + i * 4.1;
    card(s, x, 1.6, 3.9, 4.9, C.background2, "persona card " + i);
    await iconCircle(s, x + 0.35, 1.9, 0.95, who[i][0], C.accent1, HEX.paper, "persona " + i);
    txt(s, who[i][1], { x: x + 0.35, y: 3.05, w: 3.2, h: 0.45, fontSize: 20, bold: true, fontFace: THEME.headFontFace, color: C.text2, objectName: "persona title " + i });
    txt(s, who[i][2], { x: x + 0.35, y: 3.6, w: 3.2, h: 1.35, fontSize: 14, objectName: "persona text " + i });
    s.addShape(S.LINE, { x: x + 0.35, y: 5.05, w: 3.2, h: 0, line: { color: C.accent6, width: 0.75 }, objectName: "persona rule " + i });
    txt(s, who[i][3], { x: x + 0.35, y: 5.2, w: 3.2, h: 1.1, fontSize: 14, italic: true, color: C.accent1, objectName: "persona need " + i });
  }
  s.addNotes("The family is the main user. Co-heirs and lenders are the two outside parties the case depends on, and Vamsha serves both.");

  // ================= 5. SOLUTION =================
  pres.addSection({ title: "Solution" });
  s = content("Solution", "Vamsha turns an unclear record into land that works");
  txt(s, "The family speaks the survey number or photographs the record. Vamsha does the case work, step by step, and asks before every action.", { x: 0.6, y: 1.5, w: 12.1, h: 0.8, fontSize: 18, color: C.text1, objectName: "solution line" });
  const stages = [["FaMicrophone", "Speak or photograph", "Survey number, RTC, deeds, death certificates"], ["FaMagnifyingGlass", "Read and find blockers", "Every claim cites its line in the record"], ["FaSitemap", "Verified heir tree", "Shares computed and checked by code"], ["FaFileSignature", "Case and consents", "Application ready; co-heirs agree by voice"], ["FaBuildingColumns", "Lender-ready file", "Title chain, issues, value range"]];
  for (let i = 0; i < 5; i++) {
    const x = 0.6 + i * 2.5;
    await iconCircle(s, x + 0.55, 2.7, 1.1, stages[i][0], i === 4 ? C.text2 : C.accent1, HEX.paper, "stage " + i);
    if (i < 4) arrow(s, x + 1.8, 3.25, 0.9, 0, C.accent6, "stage arrow " + i);
    txt(s, stages[i][1], { x: x, y: 4.0, w: 2.2, h: 0.4, fontSize: 16, bold: true, color: C.text2, align: "center", objectName: "stage title " + i });
    txt(s, stages[i][2], { x: x, y: 4.45, w: 2.2, h: 0.9, fontSize: 14, color: C.accent6, align: "center", objectName: "stage text " + i });
  }
  card(s, 0.6, 5.85, 12.1, 0.8, C.accent5, "boundary band");
  txt(s, "Ownership decisions stay with the revenue authorities and courts. Vamsha prepares the case; it never decides it.", { x: 0.9, y: 5.85, w: 11.5, h: 0.8, fontSize: 15, color: C.text2, valign: "middle", objectName: "boundary text" });
  s.addNotes("The solution in five stages. The family speaks or photographs, Vamsha reads and finds the blockers, builds a verified heir tree, prepares the case and the consents, and ends with a lender-ready file. It prepares; the authorities decide.");

  // ================= 6. NINE STEPS =================
  s = content("Solution", "Nine steps, one goal: a clean, bankable title");
  const steps = [
    ["Gather", "Voice or photo in; a JanAI Café operator helps with logins and OTPs."],
    ["Read", "The Kannada record, field by field, citing the exact line."],
    ["Find blockers", "Names, extents and dates compared across every document."],
    ["Build the family tree", "A voice interview maps heirs; code checks the shares."],
    ["Prepare the case", "The right application, checklist, fees, office and time."],
    ["Reach the co-heirs", "Voice notes in their language; stops if anyone disagrees."],
    ["Follow for months", "Remembers the case, reads rejections and re-plans."],
    ["Value carefully", "A range with confidence, leaning low for borrowing."],
    ["Make it bankable", "A lender file, shared only with the lender the family picks."],
  ];
  for (let i = 0; i < 9; i++) {
    const col = i % 3, row = Math.floor(i / 3);
    const x = 0.6 + col * 4.1, y = 1.55 + row * 1.75;
    card(s, x, y, 3.9, 1.55, i === 3 ? C.accent1 : C.background2, "step card " + i);
    s.addShape(S.OVAL, { x: x + 0.25, y: y + 0.25, w: 0.55, h: 0.55, fill: { color: i === 3 ? C.background1 : C.accent1 }, line: { type: "none" }, objectName: "step num bg " + i });
    txt(s, String(i + 1), { x: x + 0.25, y: y + 0.25, w: 0.55, h: 0.55, fontSize: 16, bold: true, color: i === 3 ? C.accent1 : C.background1, align: "center", valign: "middle", objectName: "step num " + i });
    txt(s, steps[i][0], { x: x + 1.0, y: y + 0.22, w: 2.7, h: 0.4, fontSize: 16, bold: true, color: i === 3 ? C.background1 : C.text2, objectName: "step title " + i });
    txt(s, steps[i][1], { x: x + 1.0, y: y + 0.65, w: 2.7, h: 0.8, fontSize: 14, color: i === 3 ? C.background2 : C.text1, objectName: "step text " + i });
  }
  s.addNotes("The nine steps of the agent. Step four, the family tree, is highlighted because it is where the code verifier sits: the model proposes heirs and shares, and code checks them before the family ever hears them.");

  // ================= 7. WHAT THE FAMILY SEES =================
  s = content("Solution", "What the family sees on their phone");
  const screens = [
    { cap: "\"Three things are blocking your land.\"", sub: "The record, with each problem marked" },
    { cap: "\"These are the legal heirs and their shares.\"", sub: "A family tree built from a voice interview" },
    { cap: "\"Two of three co-heirs have agreed.\"", sub: "Consent tracked by voice note" },
    { cap: "\"Your file is ready for the bank.\"", sub: "Title chain, issues and a value range" },
  ];
  for (let i = 0; i < 4; i++) {
    const x = 0.75 + i * 3.1;
    card(s, x, 1.55, 2.5, 3.85, C.text2, "phone " + i);
    card(s, x + 0.15, 1.75, 2.2, 3.45, C.background1, "screen " + i);
    if (i === 0) {
      [2.05, 2.4, 2.75, 3.1, 3.45, 3.8].forEach((yy, k) => s.addShape(S.RECTANGLE, { x: x + 0.35, y: yy, w: [1.7, 1.2, 1.5, 1.0, 1.6, 1.3][k], h: 0.08, fill: { color: C.background2 }, line: { type: "none" }, objectName: "rec line " + k }));
      [[1.85, 2.35], [1.35, 2.7], [1.75, 3.75]].forEach((p, k) => s.addShape(S.OVAL, { x: x + p[0], y: p[1], w: 0.2, h: 0.2, fill: { color: C.accent4 }, line: { type: "none" }, objectName: "rec knot " + k }));
      card(s, x + 0.35, 4.3, 1.8, 0.55, C.accent5, "rec chip");
      txt(s, "3 problems found", { x: x + 0.35, y: 4.3, w: 1.8, h: 0.55, fontSize: 12, bold: true, color: C.accent4, align: "center", valign: "middle", objectName: "rec chip text" });
    } else if (i === 1) {
      s.addShape(S.OVAL, { x: x + 0.95, y: 2.0, w: 0.6, h: 0.6, fill: { color: C.accent1 }, line: { type: "none" }, objectName: "t root" });
      s.addShape(S.LINE, { x: x + 1.25, y: 2.6, w: 0, h: 0.35, line: { color: C.accent6, width: 1 }, objectName: "t trunk" });
      s.addShape(S.LINE, { x: x + 0.55, y: 2.95, w: 1.4, h: 0, line: { color: C.accent6, width: 1 }, objectName: "t branch" });
      [0.55, 1.25, 1.95].forEach((cx, k) => {
        s.addShape(S.LINE, { x: x + cx, y: 2.95, w: 0, h: 0.25, line: { color: C.accent6, width: 1 }, objectName: "t twig " + k });
        s.addShape(S.OVAL, { x: x + cx - 0.27, y: 3.2, w: 0.54, h: 0.54, fill: { color: C.accent2 }, line: { type: "none" }, objectName: "t heir " + k });
        txt(s, "1/3", { x: x + cx - 0.27, y: 3.2, w: 0.54, h: 0.54, fontSize: 11, bold: true, color: C.background1, align: "center", valign: "middle", objectName: "t share " + k });
      });
      card(s, x + 0.35, 4.3, 1.8, 0.55, C.background2, "tree chip");
      txt(s, "Shares add up ✓", { x: x + 0.35, y: 4.3, w: 1.8, h: 0.55, fontSize: 12, bold: true, color: C.accent1, align: "center", valign: "middle", objectName: "tree chip text" });
    } else if (i === 2) {
      ["Ravi (Mysuru)", "Lakshmi (Pune)", "Suresh (village)"].forEach((n, k) => {
        card(s, x + 0.3, 2.0 + k * 0.7, 1.9, 0.55, C.background2, "heir row " + k);
        txt(s, n, { x: x + 0.45, y: 2.0 + k * 0.7, w: 1.3, h: 0.55, fontSize: 11, color: C.text1, valign: "middle", objectName: "heir name " + k });
        txt(s, k < 2 ? "✓" : "…", { x: x + 1.75, y: 2.0 + k * 0.7, w: 0.35, h: 0.55, fontSize: 14, bold: true, color: k < 2 ? C.accent1 : C.accent3, align: "center", valign: "middle", objectName: "heir mark " + k });
      });
      card(s, x + 0.35, 4.3, 1.8, 0.55, C.accent5, "consent chip");
      txt(s, "2 of 3 agreed", { x: x + 0.35, y: 4.3, w: 1.8, h: 0.55, fontSize: 12, bold: true, color: C.text2, align: "center", valign: "middle", objectName: "consent chip text" });
    } else {
      s.addShape(S.RECTANGLE, { x: x + 0.35, y: 2.05, w: 1.6, h: 0.1, fill: { color: C.accent2 }, line: { type: "none" }, objectName: "f line 1" });
      s.addShape(S.RECTANGLE, { x: x + 0.35, y: 2.3, w: 1.1, h: 0.1, fill: { color: C.background2 }, line: { type: "none" }, objectName: "f line 2" });
      txt(s, "VALUE RANGE", { x: x + 0.35, y: 2.75, w: 1.8, h: 0.3, fontSize: 10, color: C.accent6, objectName: "f range label" });
      s.addShape(S.ROUNDED_RECTANGLE, { x: x + 0.35, y: 3.1, w: 1.8, h: 0.2, rectRadius: 0.1, fill: { color: C.background2 }, line: { type: "none" }, objectName: "f track" });
      s.addShape(S.ROUNDED_RECTANGLE, { x: x + 0.65, y: 3.1, w: 0.8, h: 0.2, rectRadius: 0.1, fill: { color: C.accent2 }, line: { type: "none" }, objectName: "f band" });
      txt(s, "low · likely · high", { x: x + 0.35, y: 3.4, w: 1.8, h: 0.3, fontSize: 10, color: C.accent6, align: "center", objectName: "f range ticks" });
      card(s, x + 0.35, 4.3, 1.8, 0.55, C.accent1, "file chip");
      txt(s, "Ready for the bank", { x: x + 0.35, y: 4.3, w: 1.8, h: 0.55, fontSize: 12, bold: true, color: C.background1, align: "center", valign: "middle", objectName: "file chip text" });
    }
    txt(s, screens[i].cap, { x: x - 0.15, y: 5.55, w: 2.8, h: 0.75, fontSize: 14, bold: true, italic: true, color: C.text2, align: "center", objectName: "screen caption " + i });
    txt(s, screens[i].sub, { x: x - 0.15, y: 6.3, w: 2.8, h: 0.55, fontSize: 12, color: C.accent6, align: "center", objectName: "screen sub " + i });
  }
  s.addNotes("Every screen is spoken aloud in Kannada. The family hears what is wrong, who the heirs are, who has agreed, and when the file is ready. The names shown are sample data.");

  // ================= 8. AGENTIC + VERIFIER =================
  pres.addSection({ title: "Technology" });
  s = content("Technology", "An agent that acts, and code that checks it");
  const loop = ["Plan", "Act", "Check", "Ask", "Remember", "Recover"];
  const cx = 3.35, cy = 3.7, r = 1.75;
  s.addShape(S.OVAL, { x: cx - r, y: cy - r, w: 2 * r, h: 2 * r, fill: { type: "none" }, line: { color: C.background2, width: 2 }, objectName: "loop ring" });
  card(s, cx - 1.05, cy - 0.55, 2.1, 1.1, C.accent1, "goal card");
  txt(s, "Goal: a clean, bankable title", { x: cx - 1.0, y: cy - 0.55, w: 2.0, h: 1.1, fontSize: 14, bold: true, color: C.background1, align: "center", valign: "middle", objectName: "goal text" });
  loop.forEach((t, i) => {
    const a = -Math.PI / 2 + i * (2 * Math.PI / 6);
    const nx = cx + r * Math.cos(a), ny = cy + r * Math.sin(a);
    s.addShape(S.ROUNDED_RECTANGLE, { x: nx - 0.65, y: ny - 0.27, w: 1.3, h: 0.54, rectRadius: 0.27, fill: { color: i === 2 ? C.accent4 : C.background2 }, line: { type: "none" }, objectName: "loop node " + i });
    txt(s, t, { x: nx - 0.65, y: ny - 0.27, w: 1.3, h: 0.54, fontSize: 14, bold: true, color: i === 2 ? C.background1 : C.text2, align: "center", valign: "middle", objectName: "loop label " + i });
  });
  txt(s, "Pursues one goal over months, acts in outside systems, keeps a memory of each case, recovers when an application bounces, and asks before anything involving legal commitment, money or personal data.", { x: 0.6, y: 6.2, w: 5.6, h: 0.7, fontSize: 12, color: C.accent6, objectName: "agentic def" });
  card(s, 6.8, 1.55, 5.9, 5.2, C.background2, "verifier card");
  txt(s, "The model proposes, code proves", { x: 7.15, y: 1.8, w: 5.3, h: 0.5, fontSize: 20, bold: true, fontFace: THEME.headFontFace, color: C.text2, objectName: "verifier title" });
  const checks = ["Names matched across Kannada and English spellings", "Land extent reconciled across the record and the sketch", "Date logic: no transfer after an owner's death", "Heir shares computed by rules and checked to sum to one"];
  for (let i = 0; i < 4; i++) {
    await iconCircle(s, 7.15, 2.5 + i * 0.62, 0.42, "FaCheck", C.accent1, HEX.paper, "check " + i);
    txt(s, checks[i], { x: 7.75, y: 2.5 + i * 0.62, w: 4.7, h: 0.45, fontSize: 14, valign: "middle", objectName: "check text " + i });
  }
  card(s, 7.15, 5.15, 5.2, 1.35, C.background1, "example card", { color: C.accent4, width: 1 });
  txt(s, [
    { text: "Example: ", options: { bold: true, color: C.accent4 } },
    { text: "the model hears four heirs and gives each 1/3. The shares add up to 4/3, so the check rejects it and Vamsha asks the family again. A wrong share never reaches them.", options: { color: C.text1 } },
  ], { x: 7.35, y: 5.25, w: 4.85, h: 1.15, fontSize: 14, valign: "middle", objectName: "example text" });
  s.addNotes("Two halves of the technology. Left: the agent loop around a single goal; Check is red because it is the step the model cannot skip. Right: the deterministic checks the agent cannot override, with an example of a rejected answer.");

  // ================= 9. ARCHITECTURE =================
  s = content("Technology", "Architecture: Lyzr agents, checked by code");
  const chans = ["Kannada voice web app (works offline)", "Voice notes to co-heirs", "JanAI Café operator mode"];
  txt(s, "CHANNELS", { x: 0.6, y: 1.5, w: 2, h: 0.3, fontSize: 11, bold: true, color: C.accent6, charSpacing: 2, objectName: "chan label" });
  chans.forEach((t, i) => { card(s, 0.6 + i * 3.25, 1.85, 3.05, 0.65, C.background2, "chan " + i); txt(s, t, { x: 0.75 + i * 3.25, y: 1.85, w: 2.75, h: 0.65, fontSize: 14, color: C.text2, valign: "middle", align: "center", objectName: "chan text " + i }); });
  arrow(s, 5.15, 2.55, 0, 0.4, C.accent6, "chan arrow");
  card(s, 0.6, 3.0, 9.4, 0.7, C.accent1, "manager");
  txt(s, "Lyzr manager agent · holds the case goal, plans the next step, asks for approval", { x: 0.8, y: 3.0, w: 9.0, h: 0.7, fontSize: 15, bold: true, color: C.background1, valign: "middle", objectName: "manager text" });
  const workers = [["Record reader", "Vision-language model reads Kannada records with line citations"], ["Case worker", "Application, checklist, office, timeline; tracks the case"], ["Co-heir outreach", "Voice notes, consent tracking, stops on disagreement"], ["Lender file", "Title chain, issues, value range; consented sharing"]];
  workers.forEach((w, i) => {
    const x = 0.6 + i * 2.4;
    s.addShape(S.LINE, { x: x + 1.1, y: 3.7, w: 0, h: 0.3, line: { color: C.accent6, width: 1.25 }, objectName: "worker link " + i });
    card(s, x, 4.0, 2.2, 1.8, C.background2, "worker " + i);
    txt(s, w[0], { x: x + 0.15, y: 4.12, w: 1.9, h: 0.4, fontSize: 15, bold: true, color: C.text2, objectName: "worker title " + i });
    txt(s, w[1], { x: x + 0.15, y: 4.55, w: 1.9, h: 1.15, fontSize: 12, color: C.text1, objectName: "worker text " + i });
  });
  card(s, 10.25, 3.0, 2.45, 2.8, C.accent4, "verifier box");
  txt(s, [{ text: "Verifier (code)", options: { bold: true, fontSize: 16, breakLine: true } }, { text: "Names · extents · dates · heir shares. Every output passes here before the family hears it.", options: { fontSize: 13 } }], { x: 10.4, y: 3.15, w: 2.15, h: 2.5, color: C.background1, objectName: "verifier text" });
  txt(s, "DATA AND TOOLS", { x: 0.6, y: 6.0, w: 3, h: 0.3, fontSize: 11, bold: true, color: C.accent6, charSpacing: 2, objectName: "data label" });
  txt(s, "Case memory  ·  Knowledge base of succession rules and procedures  ·  Published guidance values  ·  Indian-language speech  ·  Office and lender systems mocked and labelled", { x: 0.6, y: 6.3, w: 12.1, h: 0.55, fontSize: 13, color: C.text1, objectName: "data text" });
  s.addNotes("Channels on top, the Lyzr manager agent in the middle with four worker agents, and the verifier on the right that every output must pass. Data and tools along the bottom. Government and bank systems without open interfaces are mocked and labelled in the prototype.");

  // ================= 10. BUILT FOR BHARAT + BOUNDARIES =================
  s = content("Technology", "Built for rural conditions, honest by design");
  const cond = [["FaMicrophoneLines", "Voice-first, vernacular", "Kannada first, then Hindi, Telugu and Tamil, including mixed speech; every finding read aloud."], ["FaMobileScreenButton", "Entry-level Android, patchy signal", "Cases save offline and sync when the signal returns."], ["FaStore", "Assisted path", "JanAI Café operators help with record fetching, OTP logins and office visits."]];
  const bound = [["FaLandmark", "Authorities decide", "Ownership decisions stay with revenue authorities and courts."], ["FaChartSimple", "Ranges, not numbers", "Every valuation carries a range and a stated confidence."], ["FaUserShield", "Consent and minimum data", "Used only with explicit consent, limited to the case."], ["FaTag", "Mocks are labelled", "Systems without open interfaces are simulated and marked."]];
  txt(s, "CONDITIONS IT IS BUILT FOR", { x: 0.6, y: 1.5, w: 5.8, h: 0.3, fontSize: 11, bold: true, color: C.accent6, charSpacing: 2, objectName: "cond label" });
  for (let i = 0; i < 3; i++) {
    const y = 1.95 + i * 1.6;
    await iconCircle(s, 0.6, y, 0.75, cond[i][0], C.accent1, HEX.paper, "cond " + i);
    txt(s, cond[i][1], { x: 1.6, y: y, w: 4.6, h: 0.4, fontSize: 16, bold: true, color: C.text2, objectName: "cond title " + i });
    txt(s, cond[i][2], { x: 1.6, y: y + 0.45, w: 4.6, h: 0.9, fontSize: 14, objectName: "cond text " + i });
  }
  card(s, 6.8, 1.45, 5.9, 5.3, C.background2, "boundary card");
  txt(s, "BOUNDARIES WE RESPECT", { x: 7.15, y: 1.7, w: 5, h: 0.3, fontSize: 11, bold: true, color: C.accent6, charSpacing: 2, objectName: "bound label" });
  for (let i = 0; i < 4; i++) {
    const y = 2.15 + i * 1.12;
    await iconCircle(s, 7.15, y, 0.6, bound[i][0], C.background1, HEX.moss7, "bound " + i);
    txt(s, bound[i][1], { x: 7.95, y: y - 0.02, w: 4.5, h: 0.38, fontSize: 16, bold: true, color: C.text2, objectName: "bound title " + i });
    txt(s, bound[i][2], { x: 7.95, y: y + 0.38, w: 4.5, h: 0.6, fontSize: 14, objectName: "bound text " + i });
  }
  s.addNotes("Left: the conditions from the brochure that every solution must hold up in. Right: the boundaries statement 1.2 sets, which Vamsha keeps by design.");

  // ================= 11. MEASURED =================
  s = content("Technology", "What we measured on 240 synthetic cases");
  const meas = [["FaShieldHalved", "0 of 140", "flawed files reached a lender: wrong shares, missing heir, mismatched name, survey, extent or dates, missing papers, a co-heir who said no"], ["FaCircleCheck", "100 of 100", "clean files went through, 54 of them with real-world spelling variants of the same names"], ["FaMagnifyingGlass", "100 of 100", "reading mistakes we planted in the extracted fields were caught before the family heard them"], ["FaBolt", "0 lost", "cases when we killed the worker 6 times mid-case (kill -9), with no file sent twice"]];
  for (let i = 0; i < 4; i++) {
    const x = 0.6 + i * 3.08;
    card(s, x, 1.6, 2.85, 3.75, C.background2, "measure card " + i);
    await iconCircle(s, x + 0.3, 1.9, 0.85, meas[i][0], C.accent1, HEX.paper, "measure " + i);
    txt(s, meas[i][1], { x: x + 0.3, y: 2.9, w: 2.3, h: 0.7, fontSize: 30, bold: true, fontFace: THEME.headFontFace, color: C.text2, objectName: "measure title " + i });
    txt(s, meas[i][2], { x: x + 0.3, y: 3.65, w: 2.3, h: 1.6, fontSize: 13, objectName: "measure text " + i });
  }
  card(s, 0.6, 5.6, 12.1, 1.1, C.accent5, "failure band");
  txt(s, [{ text: "Honest limits: ", options: { bold: true, color: C.accent4 } }, { text: "the records are synthetic and made by us, so these numbers prove the checks, not the reading of real paper. Real Kannada records, measured field by field, are the next test. Run it yourself: npm run bench, npm run chaos.", options: { color: C.text2 } }], { x: 0.9, y: 5.6, w: 11.5, h: 1.1, fontSize: 14, valign: "middle", objectName: "failure text" });
  s.addNotes("Every number here comes from bench/results.json and bench/chaos.json in the repository, and a judge can rerun both in seconds. The records are synthetic, which is said on the slide.");

  // ================= 11b. THE PROTOTYPE =================
  s = content("Technology", "The prototype, running");
  s.addImage({ path: P.join(IMG, "app-refused.png"), x: 0.6, y: 1.5, w: 7.6, h: 4.275, objectName: "app screenshot" });
  s.addShape(S.RECTANGLE, { x: 0.6, y: 1.5, w: 7.6, h: 4.275, fill: { type: "none" }, line: { color: HEX.moss2, width: 1 }, objectName: "app frame" });
  txt(s, "A draft gives five heirs 1/4 each. The shares add up to 5/4, so the verifier refuses the file and shows what the law gives instead: 1/5 each.", { x: 0.6, y: 5.95, w: 7.6, h: 0.8, fontSize: 13, color: C.text1, objectName: "app caption" });
  const proto = [["Every finding cites its line", "Click a check and the record line it rests on lights up."], ["Kannada interview", "Questions are spoken in Kannada; answers can be spoken back."], ["Six Lyzr agents", "Reader, interviewer, case worker, co-heir, follow-up and valuer; the trace names which ran."], ["Self-test button", "A good and a bad case through every stage, in about a second."]];
  proto.forEach((p, i) => {
    txt(s, p[0], { x: 8.6, y: 1.55 + i * 1.3, w: 4.1, h: 0.4, fontSize: 16, bold: true, color: C.text2, objectName: "proto title " + i });
    txt(s, p[1], { x: 8.6, y: 1.95 + i * 1.3, w: 4.1, h: 0.8, fontSize: 13, objectName: "proto text " + i });
  });
  s.addNotes("The case desk. This case is the refusal: the draft shares add to five quarters, so the file never reaches a lender. The records are synthetic and marked so.");

  // ================= 12. TODAY VS VAMSHA =================
  pres.addSection({ title: "Business" });
  s = content("Business", "Today versus with Vamsha");
  const hdr = (t) => ({ text: t, options: { bold: true, color: C.background1, fill: { color: C.accent1 }, fontSize: 14 } });
  const rows = [
    ["Reading the record", "Pay an agent or document writer to explain it", "Read aloud in Kannada, every claim cited"],
    ["Finding what blocks it", "Discovered when the application bounces", "Found up front, across every document"],
    ["Heirs and shares", "Argued from memory, often disputed", "Mapped by voice, shares verified by code"],
    ["Reaching co-heirs", "Travel, calls, months of waiting", "Voice notes with consent tracked"],
    ["Following the case", "The family chases offices", "Vamsha remembers, reminds and re-plans"],
    ["Getting a loan", "Land refused; moneylender at high interest", "A lender-ready file with an honest value range"],
  ];
  const tbl = [[hdr("Step"), hdr("Today"), hdr("With Vamsha")]].concat(rows.map((r, i) => [
    { text: r[0], options: { bold: true, color: C.text2, fill: { color: i % 2 ? C.background1 : C.background2 } } },
    { text: r[1], options: { color: C.accent4, fill: { color: i % 2 ? C.background1 : C.background2 } } },
    { text: r[2], options: { color: C.accent1, bold: true, fill: { color: i % 2 ? C.background1 : C.background2 } } },
  ]));
  s.addTable(tbl, { x: 0.6, y: 1.6, w: 12.1, colW: [3.0, 4.55, 4.55], fontSize: 14, fontFace: THEME.bodyFontFace, border: { type: "solid", color: HEX.moss2, pt: 1 }, rowH: 0.62, valign: "middle", margin: [0.06, 0.15, 0.06, 0.15], objectName: "comparison table" });
  s.addNotes("The same six steps, today and with Vamsha. Today the family pays to be read to and finds problems late; with Vamsha the problems are found up front and the case is followed for them.");

  // ================= 13. BUSINESS MODEL =================
  s = content("Business", "Lenders pay for files that are finally complete");
  card(s, 0.6, 1.7, 2.9, 1.4, C.accent1, "lender box");
  txt(s, [{ text: "Lenders", options: { bold: true, fontSize: 18, breakLine: true } }, { text: "Banks, NBFCs, cooperatives", options: { fontSize: 13 } }], { x: 0.8, y: 1.8, w: 2.5, h: 1.2, color: C.background1, valign: "middle", objectName: "lender text" });
  card(s, 5.2, 2.8, 2.9, 1.6, C.text2, "vamsha box");
  txt(s, [{ text: "Vamsha", options: { bold: true, fontSize: 22, fontFace: THEME.headFontFace, breakLine: true } }, { text: "the case worker", options: { fontSize: 13 } }], { x: 5.2, y: 2.8, w: 2.9, h: 1.6, color: C.background1, align: "center", valign: "middle", objectName: "vamsha text" });
  card(s, 0.6, 4.4, 2.9, 1.4, C.background2, "family box");
  txt(s, [{ text: "Families", options: { bold: true, fontSize: 18, breakLine: true, color: C.text2 } }, { text: "small fee, or none", options: { fontSize: 13, color: C.text1 } }], { x: 0.8, y: 4.5, w: 2.5, h: 1.2, valign: "middle", objectName: "family text" });
  card(s, 9.8, 2.8, 2.9, 1.6, C.accent5, "operator box");
  txt(s, [{ text: "Operators", options: { bold: true, fontSize: 18, breakLine: true, color: C.text2 } }, { text: "document writers, JanAI Café staff", options: { fontSize: 13, color: C.text1 } }], { x: 10.0, y: 2.9, w: 2.5, h: 1.4, valign: "middle", objectName: "operator text" });
  arrow(s, 3.5, 2.4, 1.7, 0.7, C.accent1, "lender pays");
  txt(s, "pays per complete file", { x: 3.75, y: 2.0, w: 2.0, h: 0.35, fontSize: 12, italic: true, color: C.accent1, objectName: "lender pays label" });
  s.addShape(S.LINE, { x: 3.5, y: 4.35, w: 1.7, h: 0.75, flipV: true, line: { color: C.accent6, width: 1.75, endArrowType: "triangle" }, objectName: "family pays" });
  txt(s, "assisted-service fee", { x: 3.75, y: 5.05, w: 2.0, h: 0.35, fontSize: 12, italic: true, color: C.accent6, objectName: "family pays label" });
  arrow(s, 8.1, 3.6, 1.7, 0, C.accent3, "operators earn");
  txt(s, "earn per case", { x: 8.3, y: 3.2, w: 1.5, h: 0.35, fontSize: 12, italic: true, color: C.accent3, objectName: "operators earn label" });
  txt(s, "WHY EACH SIDE PAYS", { x: 0.6, y: 6.05, w: 4, h: 0.3, fontSize: 11, bold: true, color: C.accent6, charSpacing: 2, objectName: "why label" });
  txt(s, "Every incomplete file costs a lender staff time; a verified one is worth paying for. The family pays far less than an agent's cut today. Operators earn steady casework.", { x: 0.6, y: 6.35, w: 12.1, h: 0.55, fontSize: 14, objectName: "why text" });
  s.addNotes("The money flows from the party that benefits most: the lender, who gets a complete file. Families pay little or nothing. Operators, many of them today's document writers, earn per case. Prices will be tested with branch managers in the field.");

  // ================= 14. SCALE + JOBS =================
  s = content("Business", "One agent, every state's records, local jobs");
  card(s, 0.6, 1.6, 5.9, 5.1, C.background2, "scale card");
  txt(s, "How it scales", { x: 0.95, y: 1.85, w: 5.2, h: 0.5, fontSize: 20, bold: true, fontFace: THEME.headFontFace, color: C.text2, objectName: "scale title" });
  const layers = [["Same agent, verifier and app", C.accent1, C.background1], ["Succession and procedure rules per state", C.accent2, C.background1], ["Record-reading adapter per state", C.background1, C.text2]];
  layers.forEach((l, i) => { card(s, 0.95, 2.5 + i * 0.8, 5.2, 0.65, l[1], "layer " + i); txt(s, l[0], { x: 1.15, y: 2.5 + i * 0.8, w: 4.9, h: 0.65, fontSize: 14, bold: true, color: l[2], valign: "middle", objectName: "layer text " + i }); });
  txt(s, "Start with Karnataka's records. Each new state adds a reading adapter and its rules; the agent, the verifier and the app stay the same.", { x: 0.95, y: 5.0, w: 5.2, h: 1.0, fontSize: 14, objectName: "scale text" });
  txt(s, "Records are already largely digitised and parcels are getting unique IDs; families still can't use them.", { x: 0.95, y: 5.95, w: 5.2, h: 0.65, fontSize: 12, italic: true, color: C.accent6, objectName: "scale note" });
  const jobs = [["FaUserTie", "Document writers become operators", "Their local knowledge, now paid per completed case."], ["FaStore", "JanAI Café staff earn", "Assisted fetching, logins and visits for families nearby."], ["FaSeedling", "Formal credit reaches farms", "Pledgeable land funds farms and small businesses instead of moneylenders."], ["FaScaleBalanced", "Fewer disputes reach court", "Shares are agreed early, with mediation when needed."]];
  for (let i = 0; i < 4; i++) {
    const y = 1.6 + i * 1.3;
    await iconCircle(s, 6.95, y + 0.05, 0.7, jobs[i][0], C.accent1, HEX.paper, "job " + i);
    txt(s, jobs[i][1], { x: 7.85, y: y, w: 4.85, h: 0.4, fontSize: 16, bold: true, color: C.text2, objectName: "job title " + i });
    txt(s, jobs[i][2], { x: 7.85, y: y + 0.42, w: 4.85, h: 0.7, fontSize: 14, objectName: "job text " + i });
  }
  s.addNotes("Scale is a stack: the agent, verifier and app are shared; each state adds its own reading adapter and rules. On the right, the jobs and impact: operators, café staff, formal credit and fewer court disputes.");

  // ================= 15. ROADMAP =================
  pres.addSection({ title: "Plan" });
  s = content("Plan", "What is built, and what comes next");
  const ms = [["Done", "Core path", "Record → blockers → verified heir tree → case plan → lender file, in Kannada"], ["Done", "Proof", "240-case benchmark, kill -9 chaos test, self-test button, 14 tests"], ["Done", "Agent depth", "Case memory, co-heir consent, rejection read and re-planned, value range"], ["Before finale", "Field", "Consented real records measured; branch managers judge the file"], ["15 Dec", "Prototype in", "Working prototype submitted"], ["27 Dec", "Grand Finale", "Live demo and pitch at Bangalore Palace"]];
  s.addShape(S.LINE, { x: 0.9, y: 2.15, w: 11.5, h: 0, line: { color: C.accent2, width: 2 }, objectName: "timeline" });
  for (let i = 0; i < 6; i++) {
    const x = 0.6 + i * 2.05;
    s.addShape(S.OVAL, { x: x + 0.15, y: 1.95, w: 0.4, h: 0.4, fill: { color: i >= 4 ? C.accent3 : C.accent1 }, line: { color: C.background1, width: 2 }, objectName: "milestone dot " + i });
    txt(s, ms[i][0], { x: x, y: 2.55, w: 1.9, h: 0.35, fontSize: 14, bold: true, color: i >= 4 ? C.accent3 : C.accent1, objectName: "milestone date " + i });
    txt(s, ms[i][1], { x: x, y: 2.95, w: 1.9, h: 0.4, fontSize: 16, bold: true, fontFace: THEME.headFontFace, color: C.text2, objectName: "milestone name " + i });
    txt(s, ms[i][2], { x: x, y: 3.4, w: 1.9, h: 1.5, fontSize: 13, objectName: "milestone text " + i });
  }
  card(s, 0.6, 5.15, 12.1, 1.55, C.background2, "field card");
  await iconCircle(s, 0.9, 5.45, 0.9, "FaPersonWalking", C.accent1, HEX.paper, "field");
  txt(s, [{ text: "Next, the field. ", options: { bold: true, color: C.text2 } }, { text: "Before the finale we will sit with families whose land is still in a dead owner's name, and with the village accountant, document writers and branch managers, and measure the reader on real records collected with consent.", options: {} }], { x: 2.05, y: 5.25, w: 10.4, h: 1.35, fontSize: 14, valign: "middle", objectName: "field text" });
  s.addNotes("What is built, and what comes next: real records and branch managers before the finale on 27 December.");

  // ================= 16. RISKS =================
  s = content("Plan", "Risks we have planned for");
  const risks = [
    ["Personal data in land records", "Consent first, ID numbers masked in every output, anonymised demo data"],
    ["Official portals need OTP logins", "Assisted fetching through JanAI Café operators; photos are the default input; no scraping"],
    ["Kannada reading accuracy", "Measured from week one; every field is read back for the family to confirm"],
    ["Succession rules differ", "One clearly labelled rule set first, each share citing its rule; more added with legal review"],
    ["Overstepping into legal advice", "Vamsha prepares and explains; authorities decide; wording reviewed with document writers"],
  ];
  const rt = [[hdr("Risk"), hdr("How we handle it")]].concat(risks.map((r, i) => [
    { text: r[0], options: { bold: true, color: C.text2, fill: { color: i % 2 ? C.background1 : C.background2 } } },
    { text: r[1], options: { color: C.text1, fill: { color: i % 2 ? C.background1 : C.background2 } } },
  ]));
  s.addTable(rt, { x: 0.6, y: 1.6, w: 12.1, colW: [4.0, 8.1], fontSize: 14, fontFace: THEME.bodyFontFace, border: { type: "solid", color: HEX.moss2, pt: 1 }, rowH: 0.75, valign: "middle", margin: [0.06, 0.15, 0.06, 0.15], objectName: "risk table" });
  s.addNotes("The five risks a judge will ask about, each with the way we handle it.");

  // ================= 17. CLOSING =================
  pres.addSection({ title: "Close" });
  s = pres.addSlide({ masterName: "DARK", sectionTitle: "Close" });
  txt(s, "Land that finally works for the family that farms it", { x: 0.7, y: 1.6, w: 8.5, h: 2.2, fontSize: 40, bold: true, fontFace: THEME.headFontFace, color: C.background1, objectName: "closing line" });
  txt(s, "Vamsha reads the record, finds what blocks it, maps the heirs with checked shares, prepares the case and the consents, follows it for months, and hands the family a file a bank can say yes to.", { x: 0.7, y: 4.0, w: 8.0, h: 1.3, fontSize: 18, color: C.background2, objectName: "closing summary" });
  txt(s, "VAMSHA  ·  TECH4BHARAT 2026  ·  THEME 1: REAL ESTATE & LAND  ·  STATEMENT 1.2", { x: 0.7, y: 6.3, w: 9, h: 0.35, fontSize: 12, color: C.accent3, charSpacing: 2, objectName: "closing tag" });
  for (let i = 0; i < 3; i++) {
    s.addShape(S.OVAL, { x: 10.1 + i * 0.85, y: 3.1, w: 0.65, h: 0.65, fill: { color: C.accent2 }, line: { type: "none" }, objectName: "closing heir " + i });
    txt(s, "1/3", { x: 10.1 + i * 0.85, y: 3.1, w: 0.65, h: 0.65, fontSize: 12, bold: true, color: C.background1, align: "center", valign: "middle", objectName: "closing share " + i });
  }
  s.addShape(S.OVAL, { x: 10.95, y: 1.75, w: 0.65, h: 0.65, fill: { color: C.accent1 }, line: { color: C.background2, width: 1.5 }, objectName: "closing root" });
  s.addShape(S.LINE, { x: 11.27, y: 2.4, w: 0, h: 0.35, line: { color: C.background2, width: 1.25 }, objectName: "closing trunk" });
  s.addShape(S.LINE, { x: 10.42, y: 2.75, w: 1.7, h: 0, line: { color: C.background2, width: 1.25 }, objectName: "closing branch" });
  [10.42, 11.27, 12.12].forEach((x, i) => s.addShape(S.LINE, { x, y: 2.75, w: 0, h: 0.35, line: { color: C.background2, width: 1.25 }, objectName: "closing twig " + i }));
  txt(s, "Sources: IIHS, Evaluation of Quality of Land Records: Karnataka (draft, 2025). Benchmark and chaos numbers: bench/results.json, bench/chaos.json in the repository. All records in the prototype are synthetic.", { x: 0.7, y: 6.75, w: 12, h: 0.35, fontSize: 10, color: C.background2, objectName: "sources" });
  s.addNotes("Close on the outcome: land that works for the family that farms it. Thank the jury.");

  await pres.writeFile({ fileName: OUT });
  if (!process.env.NOTHEME && applyTheme) await applyTheme(OUT, THEME);
  else console.warn("theme not applied: set APPLY_THEME to the pptx skill's apply_theme.js");
  console.log("written");
})().catch((e) => { console.error(e); process.exit(1); });

