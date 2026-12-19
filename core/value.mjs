// A value range for the land, never a price. Inputs are typed by the operator from official sources:
//   - the guidance value (Kaveri), which is the floor, and
//   - comparable registered sales read from the EC (date, extent, consideration).
// Method: per-gunta prices of the sales; centre = their median; a leave-one-out split-conformal half-width q at
// level 1 - alpha (the k-th smallest of |p_i - median of the others|, k = ceil((n + 1)(1 - alpha))). The range is
// [max(floor, centre - q), centre + q] per gunta, times the extent. It leans low: the lender file leads with the low
// end. The coverage property holds only if the sales are exchangeable with this parcel; it is a property of the
// method, not a measured accuracy. Too few sales: no range at all, only the guidance floor. Expires in 72 hours.
import { parseExtent, parseDate } from "./text.mjs";
import { TTL_HOURS } from "./case.mjs";

export const ALPHA = 0.2;
const median = (a) => { const s = [...a].sort((x, y) => x - y); const n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
const round = (x) => Math.round(x / 1000) * 1000;
export const inr = (x) => x == null ? "—" : "Rs " + Math.round(x).toString().replace(/(\d)(?=(\d\d)+\d$)/g, "$1,");

export function minSales(alpha = ALPHA) { let n = 1; while (Math.ceil((n + 1) * (1 - alpha)) > n) n++; return n; }

export function valueRange({ extent, guidancePerAcre, sales = [], alpha = ALPHA, asOf = new Date() }) {
  const g = parseExtent(String(extent || "")); if (!g?.total) return { ok: false, reason: "extent missing or not like 4-00" };
  const floorPerGunta = +guidancePerAcre > 0 ? +guidancePerAcre / 40 : null;
  const rows = sales.map((s) => ({ ...s, g: parseExtent(String(s.extent || ""))?.total || 0, c: +String(s.consideration || "").replace(/[^\d.]/g, "") }))
    .filter((s) => s.g > 0 && s.c > 0 && parseDate(s.date || ""));
  const dropped = sales.length - rows.length;
  const n = rows.length, need = minSales(alpha);
  const base = { extent: g.total, n, need, alpha, dropped, floor: floorPerGunta ? round(floorPerGunta * g.total) : null, asOf: new Date(asOf).toISOString(), expires: new Date(new Date(asOf).getTime() + TTL_HOURS * 3600e3).toISOString(),
    method: `median of ${n} EC sale(s) per gunta, leave-one-out conformal at ${Math.round((1 - alpha) * 100)}%, floored at the guidance value` };
  if (!floorPerGunta) return { ...base, ok: false, reason: "guidance value missing: enter it from Kaveri" };
  if (n < need) return { ...base, ok: false, reason: `${n} usable sale(s); at least ${need} are needed for a ${Math.round((1 - alpha) * 100)}% range. Only the guidance floor is shown.` };
  const p = rows.map((s) => s.c / s.g);
  const centre = median(p);
  const R = p.map((x, i) => Math.abs(x - median(p.filter((_, j) => j !== i)))).sort((a, b) => a - b);
  const q = R[Math.ceil((n + 1) * (1 - alpha)) - 1];
  const lowPG = Math.max(floorPerGunta, centre - q), highPG = Math.max(lowPG, centre + q);
  return { ...base, ok: true, low: round(lowPG * g.total), high: round(highPG * g.total), centre: round(centre * g.total), flooredAtGuidance: lowPG === floorPerGunta,
    label: "A range, not a price. Leans low: a lender should read the low end." };
}
