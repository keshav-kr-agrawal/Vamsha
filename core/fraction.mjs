// Exact rational arithmetic on BigInt. Heir shares are never floats: 1/3 + 1/3 + 1/3 must be exactly 1.
const gcd = (a, b) => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) [a, b] = [b, a % b]; return a; };

export class Frac {
  constructor(n, d = 1n) {
    n = BigInt(n); d = BigInt(d);
    if (d === 0n) throw new Error("zero denominator");
    if (d < 0n) { n = -n; d = -d; }
    const g = gcd(n, d) || 1n;
    this.n = n / g; this.d = d / g;
  }
  static of(x) {
    if (x instanceof Frac) return x;
    if (typeof x === "string") { const [a, b] = x.split("/"); return new Frac(BigInt(a.trim()), BigInt((b ?? "1").trim())); }
    if (typeof x === "number" && Number.isInteger(x)) return new Frac(BigInt(x));
    throw new Error("Frac.of: not exact: " + x);
  }
  add(o) { o = Frac.of(o); return new Frac(this.n * o.d + o.n * this.d, this.d * o.d); }
  sub(o) { o = Frac.of(o); return new Frac(this.n * o.d - o.n * this.d, this.d * o.d); }
  mul(o) { o = Frac.of(o); return new Frac(this.n * o.n, this.d * o.d); }
  div(o) { o = Frac.of(o); return new Frac(this.n * o.d, this.d * o.n); }
  eq(o) { o = Frac.of(o); return this.n === o.n && this.d === o.d; }
  isOne() { return this.n === 1n && this.d === 1n; }
  isZero() { return this.n === 0n; }
  toString() { return this.d === 1n ? String(this.n) : `${this.n}/${this.d}`; }
  toNumber() { return Number(this.n) / Number(this.d); }
  toJSON() { return this.toString(); }
}
export const sum = (xs) => xs.reduce((a, x) => a.add(x), new Frac(0n));
