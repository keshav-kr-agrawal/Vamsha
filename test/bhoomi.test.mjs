// The Bhoomi dropdown walk: names are matched to the portal's own options, never guessed; each choice is one full
// postback carrying the page's view state and cookie. No network: a fake portal answers.
import test from "node:test"; import assert from "node:assert/strict";
import fs from "node:fs";
import { pick, optionsOf, hiddenOf, walk, rowsOf, rowsForSurvey, parseRtc, rtcToOcr } from "../core/bhoomi.mjs";
import { addPaperEvent, reduce, flags } from "../core/case.mjs";

test("bhoomi: a real RTC result page (government gomala land, fetched live) parses by its header row", () => {
  const r = parseRtc(fs.readFileSync(new URL("./fixtures/bhoomi-rtc-gomala.html", import.meta.url), "utf8"));
  assert.equal(r.owners.length, 5); assert.equal(r.landId, "6057 5700 0209");
  assert.deepEqual([r.village, r.survey, r.surnoc, r.hissa, r.year], ["BASAVAPURA", "6", "*", "*", "2026-2027"]);
  assert.equal(r.ongoingMutation, false); assert.equal(r.pyki, false);
  assert.deepEqual(r.owners[0], { name: "ಸರ್ಕಾರಿ ಗೋಮಾಳ", extent: { acres: 85, guntas: 5, annas: 0, text: "85.5.0" }, category: "Govt", govRestriction: true, courtStay: false, alienated: false });
  assert.equal(r.owners[3].extent.text, "98.21.0", "the 98 acres 21 guntas the High Court order names");
  assert.equal(parseRtc("<html>no table</html>"), null);
});
test("bhoomi: a live RTC becomes an official paper whose fields still wait for a person", () => {
  const r = parseRtc(fs.readFileSync(new URL("./fixtures/bhoomi-rtc-gomala.html", import.meta.url), "utf8"));
  const ocr = rtcToOcr(r, { taluk: "HOLALKERE", fetchedAt: "2026-12-19T09:00:00Z" });
  const e = addPaperEvent({ paperId: "live1", kind: "official_rtc", title: "t", role: "official", file: null, ocr, by: "Meena", at: "2026-12-19T09:00:00Z" });
  const f = Object.fromEntries(e.suggestions.map((s) => [s.key, s]));
  assert.ok(e.gate.readable); assert.match(ocr.source, /not OCR/);
  assert.equal(f.survey.value, "6"); assert.equal(f.extent.value, "197-02", "85.5 + 3.2 + 9.20 + 98.21 + 0.34 = 197 acres 2 guntas");
  assert.equal(f.ownerExtent.value, "85-05"); assert.equal(f.generated.value, "19/12/2026 14:30", "IST");
  assert.equal(f.owner.status, "needs_human", "a Kannada owner name is typed by a person, never transliterated by code");
  assert.ok(e.suggestions.every((s) => s.status !== "approved"), "nothing is approved by the machine (R2)");
  const st = reduce([{ type: "open", caseId: "k", at: "2026-12-19T09:00:00Z", by: "Meena" }, e]);
  assert.ok(!flags(st, new Date("2026-12-19T09:05:00Z")).some((x) => x.id === "official:none"), "the case now has an official copy");
});

const sel = (name, opts, chosen) => `<select name="${name}" class="form-control"><option value="0">Select</option>${opts.map(([v, t]) => `<option ${v === chosen ? 'selected="selected" ' : ""}value="${v}">${t}</option>`).join("")}</select>`;
const page = (state, lists) => `<form><input type="hidden" name="__VIEWSTATE" id="__VIEWSTATE" value="vs${state}" /><input type="hidden" name="__EVENTVALIDATION" value="ev${state}" />${lists}</form>`;

test("bhoomi: pick matches code, exact name, then a unique prefix; ambiguity and no match are errors with choices", () => {
  const o = [{ value: "9", text: "BASARALU - 1" }, { value: "10", text: "BASARALU - 2" }, { value: "1", text: "KASABA - 1" }];
  assert.equal(pick(o, "10").option.text, "BASARALU - 2");
  assert.equal(pick(o, "basaralu-1").option.value, "9", "case and spacing don't matter");
  assert.equal(pick(o, "kasaba").option.value, "1", "a unique prefix is enough");
  assert.match(pick(o, "Basaralu").error, /matches 2 options/);
  assert.match(pick(o, "Dudda").error, /no option matches/); assert.equal(pick(o, "").error, "not given");
});
test("bhoomi: options and hidden fields are read from the page, placeholders dropped", () => {
  const h = page(1, sel("ctl00$MainContent$ddlCDistrict", [["22", "MANDYA"], ["29", "RAMANAGARA"]], "22"));
  assert.deepEqual(optionsOf(h, "ctl00$MainContent$ddlCDistrict").options.map((x) => x.text), ["MANDYA", "RAMANAGARA"]);
  assert.equal(hiddenOf(h).__VIEWSTATE, "vs1");
});
test("bhoomi: the walk posts each choice with the latest view state and cookie, and stops where asked", async () => {
  const posts = []; let n = 0;
  const lists = [
    sel("ctl00$MainContent$ddlCDistrict", [["22", "MANDYA"]]),
    sel("ctl00$MainContent$ddlCDistrict", [["22", "MANDYA"]], "22") + sel("ctl00$MainContent$ddlCTaluk", [["5", "MANDYA"], ["6", "MADDUR"]]),
    sel("ctl00$MainContent$ddlCTaluk", [["5", "MANDYA"]], "5") + sel("ctl00$MainContent$ddlCHobli", [["9", "BASARALU - 1"]]),
    sel("ctl00$MainContent$ddlCHobli", [["9", "BASARALU - 1"]], "9") + sel("ctl00$MainContent$ddlCVillage", [["1", "BASARALU"], ["13", "ANKUSHAPURA"]]),
  ];
  const fetchImpl = async (url, o) => { if (o.body) posts.push({ body: Object.fromEntries(new URLSearchParams(o.body)), cookie: o.headers.cookie }); const body = page(n, lists[n]); n++;
    return { ok: true, status: 200, headers: { getSetCookie: () => ["ASP.NET_SessionId=abc; path=/"] }, text: async () => body }; };
  const r = await walk("rtc", { district: "mandya", taluk: "Mandya", hobli: "basaralu - 1", village: "Basaralu" }, { upto: "village", fetchImpl });
  assert.ok(r.ok); assert.deepEqual(r.codes, { district: "22", taluk: "5", hobli: "9", village: "1" });
  assert.equal(posts.length, 3, "one postback per choice before the village");
  assert.equal(posts[0].body.__EVENTTARGET, "ctl00$MainContent$ddlCDistrict"); assert.equal(posts[0].body.__VIEWSTATE, "vs0"); assert.equal(posts[2].body.__VIEWSTATE, "vs2");
  assert.equal(posts[1].cookie, "ASP.NET_SessionId=abc");
});
test("bhoomi: a village name that matches nothing stops the walk and lists the real options", async () => {
  let n = 0; const fetchImpl = async () => { const body = page(n, sel("ctl00$MainContent$ddlCDistrict", [["22", "MANDYA"]])); n++; return { ok: true, status: 200, headers: {}, text: async () => body }; };
  const r = await walk("rtc", { district: "Mysuru" }, { fetchImpl });
  assert.equal(r.ok, false); assert.match(r.reason, /district: no option matches/); assert.deepEqual(r.choices, ["MANDYA"]);
});
test("bhoomi: e-Chawadi rows are matched to the survey number as a whole number", () => {
  const rows = rowsOf("<tr><td>112/3</td></tr><tr><td>Sy.No 112</td></tr><tr><td>2112</td></tr><tr><td>11</td></tr>");
  assert.equal(rowsForSurvey(rows, "112").length, 2);
});
