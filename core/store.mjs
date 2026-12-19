// Durable case store: an append-only SQLite event log (Node 22's built-in node:sqlite, no dependency).
// Each row carries the SHA-256 of the previous row, so an edited or deleted row breaks the chain and verify() says
// where. Rows are never updated or deleted by this code. Server-side only; the browser keeps its own IndexedDB copy.
//
// Erasure without breaking the chain (DPDP Act 2023 s.8(7): erase when consent is withdrawn): every event body of a
// case is encrypted (AES-256-GCM) with that case's own key, and the chain hashes the ciphertext. erase() deletes
// the key (secure_delete on, so SQLite overwrites the freed page): the rows stay, verify() still passes, and no one
// can read them again. What remains is only what erase() keeps on purpose: when, by whom, why, how many events.
// Rows written before this change (plain JSON) still read, but erase() cannot make those unreadable; every row
// written from now on is encrypted.
import { DatabaseSync } from "node:sqlite";
import { randomBytes, createCipheriv, createDecipheriv } from "node:crypto";
import { sha256, canonicalJson } from "./attest.mjs";

const seal = (key, text) => { const iv = randomBytes(12); const c = createCipheriv("aes-256-gcm", key, iv); const ct = Buffer.concat([c.update(text, "utf8"), c.final()]);
  return "enc1:" + Buffer.concat([iv, c.getAuthTag(), ct]).toString("base64"); };
const open = (key, body) => { const b = Buffer.from(body.slice(5), "base64"); const d = createDecipheriv("aes-256-gcm", key, b.subarray(0, 12)); d.setAuthTag(b.subarray(12, 28));
  return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString("utf8"); };

export function openStore(file = process.env.VAMSHA_DB || "vamsha.db") {
  const db = new DatabaseSync(file);
  db.exec("PRAGMA secure_delete = ON");
  db.exec(`CREATE TABLE IF NOT EXISTS events (
    case_id TEXT NOT NULL, seq INTEGER NOT NULL, at TEXT, by TEXT, type TEXT NOT NULL,
    body TEXT NOT NULL, prev_hash TEXT NOT NULL, hash TEXT NOT NULL, stored_at TEXT NOT NULL,
    PRIMARY KEY (case_id, seq))`);
  db.exec(`CREATE TRIGGER IF NOT EXISTS events_no_update BEFORE UPDATE ON events BEGIN SELECT RAISE(ABORT, 'append-only'); END`);
  db.exec(`CREATE TRIGGER IF NOT EXISTS events_no_delete BEFORE DELETE ON events BEGIN SELECT RAISE(ABORT, 'append-only'); END`);
  db.exec(`CREATE TABLE IF NOT EXISTS case_keys (case_id TEXT PRIMARY KEY, k BLOB NOT NULL, made_at TEXT NOT NULL)`);
  db.exec(`CREATE TABLE IF NOT EXISTS erasures (case_id TEXT PRIMARY KEY, at TEXT NOT NULL, by TEXT, reason TEXT, events INTEGER NOT NULL, head TEXT)`);
  const tail = db.prepare("SELECT seq, hash FROM events WHERE case_id = ? ORDER BY seq DESC LIMIT 1");
  const ins = db.prepare("INSERT INTO events (case_id, seq, at, by, type, body, prev_hash, hash, stored_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)");
  const all = db.prepare("SELECT * FROM events WHERE case_id = ? ORDER BY seq");
  const ids = db.prepare("SELECT case_id, COUNT(*) AS n, MAX(at) AS last FROM events GROUP BY case_id ORDER BY last DESC");
  const getKey = db.prepare("SELECT k FROM case_keys WHERE case_id = ?");
  const putKey = db.prepare("INSERT INTO case_keys (case_id, k, made_at) VALUES (?, ?, ?)");
  const delKey = db.prepare("DELETE FROM case_keys WHERE case_id = ?");
  const getErased = db.prepare("SELECT * FROM erasures WHERE case_id = ?");
  const putErased = db.prepare("INSERT INTO erasures (case_id, at, by, reason, events, head) VALUES (?, ?, ?, ?, ?, ?)");
  const keyOf = (caseId, make = false) => { const r = getKey.get(caseId); if (r) return Buffer.from(r.k);
    if (!make) return null; const k = randomBytes(32); putKey.run(caseId, k, new Date().toISOString()); return k; };

  const verify = (caseId) => {
    let prev = "0".repeat(64);
    for (const r of all.all(caseId)) {
      if (r.prev_hash !== prev || sha256(prev + r.body) !== r.hash) return { ok: false, brokenAt: r.seq };
      prev = r.hash;
    }
    return { ok: true, head: prev };
  };
  return {
    // Appends events in order. `expectSeq` (optional) guards against two desks writing the same case at once.
    append(caseId, events, expectSeq = null) {
      if (getErased.get(caseId)) return { ok: false, reason: "this case was erased; open a new case" };
      const t = tail.get(caseId); let seq = t ? t.seq + 1 : 0, prev = t ? t.hash : "0".repeat(64);
      if (expectSeq != null && expectSeq !== seq) return { ok: false, reason: `the store has ${seq} events for this case, the desk expected ${expectSeq}`, seq };
      db.exec("BEGIN");
      try {
        const key = keyOf(caseId, true);
        for (const e of events) {
          const body = seal(key, canonicalJson(e)); const hash = sha256(prev + body);
          ins.run(caseId, seq, e.at || null, e.by || null, e.type, body, prev, hash, new Date().toISOString());
          prev = hash; seq++;
        }
        db.exec("COMMIT");
      } catch (err) { db.exec("ROLLBACK"); return { ok: false, reason: String(err.message || err) }; }
      return { ok: true, seq, head: prev };
    },
    // The case's events, decrypted. An erased case reads as no events (see erased()).
    log(caseId) {
      const key = keyOf(caseId); const out = [];
      for (const r of all.all(caseId)) {
        if (!r.body.startsWith("enc1:")) { out.push(JSON.parse(r.body)); continue; }
        if (!key) return [];
        out.push(JSON.parse(open(key, r.body)));
      }
      return out;
    },
    rows(caseId) { return all.all(caseId); },
    cases() { return ids.all(); },
    verify,
    // Delete the case's key. Keeps only the time, the person, the reason and the chain head as proof it was done.
    erase(caseId, { by = null, reason = null, at = new Date().toISOString() } = {}) {
      if (getErased.get(caseId)) return { ok: true, already: true, ...getErased.get(caseId) };
      const n = all.all(caseId).length; const v = verify(caseId);
      db.exec("BEGIN");
      try { delKey.run(caseId); putErased.run(caseId, at, by, reason, n, v.ok ? v.head : null); db.exec("COMMIT"); }
      catch (err) { db.exec("ROLLBACK"); return { ok: false, reason: String(err.message || err) }; }
      return { ok: true, caseId, at, events: n, chainStillVerifies: verify(caseId).ok };
    },
    erased(caseId) { return getErased.get(caseId) || null; },
    close() { db.close(); },
    db,
  };
}
