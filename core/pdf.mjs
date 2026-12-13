// A tiny dependency-free PDF writer (Helvetica, lines, filled boxes). Runs in Node and in the browser, so the
// lender file is the same bytes wherever it is made. Text is limited to Latin-1; Kannada names appear in their
// Latin spelling in the PDF and in Kannada in the app.
const enc = (s) => new TextEncoder().encode(s);
const latin = (s) => String(s).replace(/₹/g, "Rs ").replace(/[−–—]/g, "-").replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/→/g, "->").replace(/·/g, "-").replace(/[^\x20-\x7E\xA0-\xFF]/g, "");
const esc = (s) => latin(s).replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
const rgb = (hex) => { const n = parseInt(hex.replace("#", ""), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255].map((x) => x.toFixed(3)).join(" "); };

export class Pdf {
  constructor() { this.pages = []; this.page(); }
  page() { this.ops = []; this.pages.push(this.ops); this.y = 800; return this; }
  text(x, y, s, { size = 10, bold = false, color = "#1b2a20" } = {}) { this.ops.push(`BT /${bold ? "F2" : "F1"} ${size} Tf ${rgb(color)} rg ${x} ${y} Td (${esc(s)}) Tj ET`); return this; }
  rect(x, y, w, h, fill) { this.ops.push(`${rgb(fill)} rg ${x} ${y} ${w} ${h} re f`); return this; }
  line(x1, y1, x2, y2, color = "#9aa79c", w = 0.6) { this.ops.push(`${rgb(color)} RG ${w} w ${x1} ${y1} m ${x2} ${y2} l S`); return this; }
  // Wraps text to a width (Helvetica average glyph ~0.5em) and moves the cursor down.
  para(x, s, { size = 10, width = 480, gap = 4, ...o } = {}) {
    const max = Math.floor(width / (size * 0.5)); const words = latin(s).split(/\s+/); let line = "";
    const flush = () => { if (this.y < 60) this.page(); this.text(x, this.y, line, { size, ...o }); this.y -= size + gap; line = ""; };
    for (const w of words) { if ((line + " " + w).trim().length > max) flush(); line = (line + " " + w).trim(); }
    if (line) flush(); return this;
  }
  bytes() {
    const objs = []; const add = (s) => { objs.push(s); return objs.length; };
    const catalog = add(null), pagesObj = add(null);
    const f1 = add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
    const f2 = add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");
    const kids = this.pages.map((ops) => { const body = ops.join("\n"); const c = add(`<< /Length ${enc(body).length} >>\nstream\n${body}\nendstream`);
      return add(`<< /Type /Page /Parent ${pagesObj} 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 ${f1} 0 R /F2 ${f2} 0 R >> >> /Contents ${c} 0 R >>`); });
    objs[catalog - 1] = `<< /Type /Catalog /Pages ${pagesObj} 0 R >>`;
    objs[pagesObj - 1] = `<< /Type /Pages /Kids [${kids.map((k) => k + " 0 R").join(" ")}] /Count ${kids.length} >>`;
    let out = "%PDF-1.4\n"; const offs = [];
    objs.forEach((o, i) => { offs.push(enc(out).length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
    const xref = enc(out).length;
    out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + offs.map((o) => String(o).padStart(10, "0") + " 00000 n \n").join("");
    out += `trailer\n<< /Size ${objs.length + 1} /Root ${catalog} 0 R >>\nstartxref\n${xref}\n%%EOF`;
    return new Uint8Array([...out].map((c) => c.charCodeAt(0) & 255));
  }
}
