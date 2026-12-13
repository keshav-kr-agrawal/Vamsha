// A durable case store for Node: one append-only JSONL log per case, fsynced, and a lender inbox where each case
// can be delivered once (exclusive create). This is what the chaos test kills processes against.
import fs from "node:fs"; import path from "node:path";
export class FileStore {
  constructor(dir) { this.dir = dir; fs.mkdirSync(path.join(dir, "cases"), { recursive: true }); fs.mkdirSync(path.join(dir, "inbox"), { recursive: true }); }
  async events(id) { const p = path.join(this.dir, "cases", id + ".jsonl"); if (!fs.existsSync(p)) return [];
    return fs.readFileSync(p, "utf8").split("\n").filter(Boolean).flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } }); } // a torn last line is dropped
  async append(id, ev) { const fd = fs.openSync(path.join(this.dir, "cases", id + ".jsonl"), "a"); fs.writeSync(fd, JSON.stringify(ev) + "\n"); fs.fsyncSync(fd); fs.closeSync(fd); }
  async deliver(id, bytes) { const p = path.join(this.dir, "inbox", id + ".pdf");
    try { const fd = fs.openSync(p, "wx"); fs.writeSync(fd, bytes); fs.fsyncSync(fd); fs.closeSync(fd); fs.appendFileSync(path.join(this.dir, "inbox", "deliveries.log"), id + "\n"); return true; }
    catch (e) { if (e.code === "EEXIST") return false; throw e; } }
  async delivered(id) { return fs.existsSync(path.join(this.dir, "inbox", id + ".pdf")); }
}
