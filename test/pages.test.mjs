// Every fixed page can be read fully in Kannada or fully in English: each text has both, and every page has the switch.
import { test } from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs";
const web = new URL("../web/", import.meta.url); const pages = fs.readdirSync(web).filter((f) => f.endsWith(".html"));
for (const f of pages) test(`${f}: one language at a time, with a switch`, () => {
  const s = fs.readFileSync(new URL(f, web), "utf8"), n = (re) => (s.match(re) || []).length;
  assert.ok(/js\/(lang|wizard)\.js/.test(s), "loads the code that keeps the chosen language"); assert.ok(/data-langtoggle|data-act="lang"/.test(s), "has the switch");
  assert.equal(n(/<\w+[^>]* data-kn>/g), n(/<\w+[^>]* data-en>/g), "a text is missing in one language");
  for (const k of ["alt", "label", "src"]) assert.equal(n(new RegExp(`data-${k}-kn=`, "g")), n(new RegExp(`data-${k}-en=`, "g")), `a ${k} is missing in one language`);
  for (const [, href] of s.matchAll(/(?:href|src)="((?!https?:|data:|#)[^"?#]+)/g)) if (href !== "./") assert.ok(fs.existsSync(new URL(href, web)), `${f} links to ${href}, which is not there`);
});
