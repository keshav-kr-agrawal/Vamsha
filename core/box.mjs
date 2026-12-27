// The Vamsha Box: a small computer (Raspberry Pi) that carries a café's cases to places with no internet.
// Every case is encrypted with AES-256-GCM. The key is worked out (scrypt) from TWO people's codes, in order, and is
// only ever held in memory: lock(), ten idle minutes or a power cut and it is gone. Neither the key nor the codes are
// written to the card, so a stolen card gives scrambled text. Each case is bound to its own id, so a changed,
// swapped or cut file is refused.
// Honest limits: the codes in the demo are 6 digits, so someone holding the card could try them all with enough
// computers (scrypt only makes each try slow). A real box needs longer codes and a security chip that limits tries.
// Anyone who knows both codes can enter both; software can't prove two different people typed them.
import fs from "node:fs"; import path from "node:path";
import { randomBytes, createCipheriv, createDecipheriv, scrypt } from "node:crypto";

const CHECK = "vamsha-box-v1";
const seal = (key, id, text) => { const iv = randomBytes(12), c = createCipheriv("aes-256-gcm", key, iv); c.setAAD(Buffer.from(id));
  const ct = Buffer.concat([c.update(text, "utf8"), c.final()]); return Buffer.concat([iv, c.getAuthTag(), ct]).toString("base64"); };
const unseal = (key, id, s) => { const b = Buffer.from(s, "base64"), d = createDecipheriv("aes-256-gcm", key, b.subarray(0, 12)); d.setAAD(Buffer.from(id)); d.setAuthTag(b.subarray(12, 28));
  return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString("utf8"); };
export const deriveKey = (codes, salt, N) => new Promise((ok, no) => scrypt(JSON.stringify(codes), salt, 32, { N, r: 8, p: 1, maxmem: 256 * N * 8 }, (e, k) => (e ? no(e) : ok(k))));
export const codeProblem = (code) => (!/^\d{6,12}$/.test(code) ? "a code is 6 to 12 digits" : /^(\d)\1+$/.test(code) || "0123456789012".includes(code) || "9876543210987".includes(code) ? "that code is too easy to guess" : null);

// seed: the cases a brand-new box starts with. now/idleMs/N can be changed for tests and for a slow board.
export function openBox({ file, seed = [], now = Date.now, idleMs = 10 * 60e3, waitMs = 2 * 60e3, N = 2 ** 15 }) {
  let key = null, allowed = new Set(), used = 0;     // open: the key, and the phones that may read
  let half = [null, null], busy = false;             // codes waiting for the other person, in memory only
  let wrong = 0, until = 0, last = null, epoch = 0;  // wrong tries slow the box down
  const read = () => { try { return JSON.parse(fs.readFileSync(file, "utf8")); } catch (e) { if (e.code === "ENOENT") return null; throw e; } };
  // Written beside, flushed, then renamed: a power cut leaves the old file or the new one, never half of one.
  const write = (b) => { fs.mkdirSync(path.dirname(file), { recursive: true }); const t = file + ".new"; const fd = fs.openSync(t, "w", 0o600);
    try { fs.writeSync(fd, JSON.stringify(b)); fs.fsyncSync(fd); } finally { fs.closeSync(fd); } fs.renameSync(t, file); };
  const lock = () => { key?.fill(0); key = null; allowed = new Set(); half = [null, null]; epoch++; };
  const tick = () => { const t = now(); if (key && t - used > idleMs) lock(); half = half.map((h) => (h && t - h.at > waitMs ? null : h)); };

  return {
    // What anyone on the network may see: no names, no codes, and the scrambled text exactly as it lies on the card.
    state(token) {
      tick(); const b = read();
      return { box: b ? (key ? "open" : "locked") : "new", keys: half.map((h) => !!h), busy, cases: b?.cases.length ?? 0, last, mine: !!key && allowed.has(token),
        waitS: Math.max(0, Math.ceil((until - now()) / 1000)), sealed: b?.cases.at(-1)?.sealed.slice(0, 2400) ?? "" };
    },
    // One person's code. who: 0 or 1. The box acts when both are in.
    async enter(who, code, token) {
      tick(); if (who !== 0 && who !== 1) return { ok: false, reason: "who" };
      if (busy) return { ok: false, reason: "busy" }; if (key) return { ok: false, reason: "open" };
      if (now() < until) return { ok: false, reason: "wait" };
      const b = read(); if (!/^\d{6,12}$/.test(String(code))) return { ok: false, reason: "format" };
      if (!b && codeProblem(String(code))) return { ok: false, reason: "weak" };
      if (!b && half[1 - who]?.code === String(code)) return { ok: false, reason: "same" };
      half[who] = { code: String(code), token, at: now() }; last = null;
      if (!half[1 - who]) return { ok: true, waiting: true };
      const both = half, codes = both.map((h) => h.code), tokens = both.map((h) => h.token), ep = epoch; busy = true;
      try {
        if (!b) { // the first two codes make the box; it starts shut, so the codes are tried once before anyone relies on them
          const salt = randomBytes(16), k = await deriveKey(codes, salt, N);
          write({ v: 1, salt: salt.toString("base64"), N, check: seal(k, "check", CHECK), cases: seed.map((c) => ({ id: c.id, sealed: seal(k, c.id, JSON.stringify(c)) })) });
          k.fill(0); last = "made"; return { ok: true, made: true };
        }
        const k = await deriveKey(codes, Buffer.from(b.salt, "base64"), b.N);
        try { if (unseal(k, "check", b.check) !== CHECK) throw 0; } catch { k.fill(0); wrong++; if (wrong > 2) until = now() + Math.min(300, 5 * 2 ** (wrong - 3)) * 1000; last = "wrong"; return { ok: false, reason: "wrong" }; }
        if (ep !== epoch) { k.fill(0); return { ok: false, reason: "locked" }; } // someone pressed Lock meanwhile
        wrong = 0; key = k; allowed = new Set(tokens); used = now(); last = null; return { ok: true, open: true };
      } finally { half = [null, null]; busy = false; }
    },
    lock() { lock(); last = null; return { ok: true }; },
    // Cases, for the two phones that opened the box. A case whose text was changed on the card is named, not shown.
    cases(token) {
      tick(); if (!key || !allowed.has(token)) return null; used = now();
      return read().cases.map((c) => { try { return { id: c.id, case: JSON.parse(unseal(key, c.id, c.sealed)) }; } catch { return { id: c.id, altered: true }; } });
    },
    put(token, c) {
      tick(); if (!key || !allowed.has(token)) return null; if (!c || typeof c.id !== "string" || !/^[\w-]{1,60}$/.test(c.id)) return { ok: false, reason: "case" };
      used = now(); const b = read(), row = { id: c.id, sealed: seal(key, c.id, JSON.stringify(c)) };
      write({ ...b, cases: [...b.cases.filter((x) => x.id !== c.id), row] }); return { ok: true, cases: b.cases.filter((x) => x.id !== c.id).length + 1 };
    },
  };
}

// The made-up family a new box starts with (the café desk's practice family; fictional names, test land record).
export const PRACTICE = { id: "V-PRACTICE-1", sample: true, problem: "died", consent: true, applicant: { name: "Mahesh R.", phone: "90000 00000", relation: "son" }, answers: {}, track: {},
  land: { district: "Chitradurga", taluk: "Holalkere", hobli: "Talya", village: "Basavapura", survey: "6", owners: [{ name: "RAMAPPA BIN KARIYAPPA", extent: "2.10.00", category: "Raitha" }, { name: "SIDDAPPA BIN HANUMAPPA", extent: "1.05.00", category: "Raitha" }],
    source: "test", ownerIndex: 0, ownerMatch: "yes", courtCase: "no", flags: {}, fetchedAt: "2026-12-27T04:00:00.000Z" },
  deceased: { name: "RAMAPPA BIN KARIYAPPA", sex: "male", law: "hindu", religion: "Hindu", dod: "2025-08-14", deathCert: "yes" }, gov: { deathCertNo: "D-2025-0000 (sample)" }, will: { has: "no" }, papers: { tree: "no" },
  family: { landType: "self", asked: { daughters: true, mother: true, predeceased: true }, members: [
    { id: "m1", rel: "spouse", name: "Gowramma", age: "62", alive: true }, { id: "m2", rel: "son", name: "Mahesh", age: "40", alive: true }, { id: "m3", rel: "son", name: "Suresh", age: "36", alive: true },
    { id: "m4", rel: "daughter", name: "Lakshmi", age: "34", alive: true, outside: true }, { id: "m5", rel: "son", name: "Prakash", age: "", alive: false }, { id: "m6", rel: "childSpouse", name: "Shobha", age: "33", alive: true, parentId: "m5" },
    { id: "m7", rel: "grandchild", name: "Anu", age: "9", alive: true, parentId: "m5" }, { id: "m8", rel: "mother", name: "Kariyamma", alive: false } ] } };
