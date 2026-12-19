// Durable case store: an append-only SQLite event log (Node 22's built-in node:sqlite, no dependency).
// Each row carries the SHA-256 of the previous row, so an edited or deleted row breaks the chain and verify() says
// where. Rows are never updated or deleted by this code. Server-side only; the browser keeps its own IndexedDB copy.
import { DatabaseSync } from "node:sqlite";
import { sha256, canonicalJson } from "./attest.mjs";

export function openStore(file = process.env.VAMSHA_DB || "vamsha.db") {
  const db = new DatabaseSync(file);
  db.exec(`CREATE TABLE IF NOT EXISTS events (
    case_id TEXT NOT NULL, seq INTEGER NOT NULL, at TEXT, by TEXT, type TEXT NOT NULL,
    body TEXT NOT NULL, prev_hash TEXT NOT NULL, hash TEXT NOT NULL, stored_at TEXT NOT NULL,
    PRIMARY KEY (case_id, seq))`);
  db.exec(`CREATE TRIGGER IF NOT EXISTS events_no_update BEFORE UPDATE ON events BEGIN SELECT RAISE(ABORT, 'append-only'); END`);
  db.exec(`CREATE TRIGGER IF NOT EXISTS events_no_delete BEFORE DELETE ON events BEGIN SELECT RAISE(ABORT, 'append-only'); END`);
  const tail = db.prepare("SELECT seq, hash FROM events WHERE case_id = ? ORDER BY seq DESC LIMIT 1");
  const ins = db.prepare("INSERT INTO events (case_id, seq, at, by, type, body, prev_hash, hash, stored_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)");
  const all = db.prepare("SELECT * FROM events WHERE case_id = ? ORDER BY seq");
  const ids = db.prepare("SELECT case_id, COUNT(*) AS n, MAX(at) AS last FROM events GROUP BY case_id ORDER BY last DESC");

  return {
    // Appends events in order. `expectSeq` (optional) guards against two desks writing the same case at once.
    append(caseId, events, expectSeq = null) {
      const t = tail.get(caseId); let seq = t ? t.seq + 1 : 0, prev = t ? t.hash : "0".repeat(64);
      if (expectSeq != null && expectSeq !== seq) return { ok: false, reason: `the store has ${seq} events for this case, the desk expected ${expectSeq}`, seq };
      db.exec("BEGIN");
      try {
        for (const e of events) {
          const body = canonicalJson(e); const hash = sha256(prev + body);
          ins.run(caseId, seq, e.at || null, e.by || null, e.type, body, prev, hash, new Date().toISOString());
          prev = hash; seq++;
        }
        db.exec("COMMIT");
      } catch (err) { db.exec("ROLLBACK"); return { ok: false, reason: String(err.message || err) }; }
      return { ok: true, seq, head: prev };
    },
    log(caseId) { return all.all(caseId).map((r) => JSON.parse(r.body)); },
    rows(caseId) { return all.all(caseId); },
    cases() { return ids.all(); },
    verify(caseId) {
      let prev = "0".repeat(64);
      for (const r of all.all(caseId)) {
        if (r.prev_hash !== prev || sha256(prev + r.body) !== r.hash) return { ok: false, brokenAt: r.seq };
        prev = r.hash;
      }
      return { ok: true, head: prev };
    },
    close() { db.close(); },
    db,
  };
}
