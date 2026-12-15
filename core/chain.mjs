// Chain of title verification from Encumbrance Certificate (EC) entries and deeds.
// Orders transfers by execution date, checks transferor continuity, reconciles extents in acres-guntas (1 acre = 40 guntas),
// and verifies the searched lookback window (default 30 years).
import { parseDate, parseExtent, fmtExtent, sameName } from "./text.mjs";
import { Frac } from "./fraction.mjs";

export function checkChain(transfers = [], opts = {}) {
  const lookbackYears = opts.lookbackYears ?? 30;
  const searchedYears = opts.searchedYears ?? opts.searchWindow?.years ?? null;
  const parcelExtentG = typeof opts.parcelExtentG === "number"
    ? opts.parcelExtentG
    : opts.parcelExtent ? parseExtent(opts.parcelExtent)?.total ?? null : null;

  const gaps = [];
  const ordered = [...transfers].sort((a, b) => {
    const da = parseDate(a.executionDate || a.date) || new Date(a.executionDate || a.date || 0);
    const db = parseDate(b.executionDate || b.date) || new Date(b.executionDate || b.date || 0);
    return da - db;
  });

  if (searchedYears != null && searchedYears < lookbackYears) {
    gaps.push({
      kind: "WINDOW_SHORT",
      evidence: `EC searched ${searchedYears} years, less than the ${lookbackYears}-year lookback required`,
    });
  }
  if (Array.isArray(opts.holes) && opts.holes.length) {
    for (const h of opts.holes) {
      gaps.push({ kind: "SEARCH_HOLE", evidence: `EC search hole: ${h}` });
    }
  }
  if (!ordered.length) {
    gaps.push({ kind: "EMPTY_CHAIN", evidence: `No transfers found in the ${searchedYears ?? 0}-year EC window` });
  }

  for (let i = 0; i < ordered.length; i++) {
    const cur = ordered[i];
    const ext = cur.extent ? parseExtent(cur.extent) : null;
    if (cur.extent && (!ext || !ext.valid)) {
      gaps.push({ kind: "EXTENT_INVALID", index: i, evidence: `Transfer ${i + 1} extent "${cur.extent}" is invalid` });
    } else if (ext && parcelExtentG != null && ext.total > parcelExtentG) {
      gaps.push({
        kind: "EXTENT_EXCEEDS",
        index: i,
        evidence: `Transfer ${i + 1} (${fmtExtent(ext.total)}) exceeds parcel extent (${fmtExtent(parcelExtentG)})`,
      });
    }

    if (i === 0) continue;
    const prev = ordered[i - 1];
    const isDirect = prev.transferee && cur.transferor && sameName(prev.transferee, cur.transferor);
    const heirEntry = Array.isArray(prev.heirs)
      ? prev.heirs.find((h) => cur.transferor && sameName(h.name || h, cur.transferor))
      : null;
    let heirCovers = !!heirEntry;
    if (heirEntry && heirEntry.share && cur.share) {
      const hShare = Frac.of(heirEntry.share);
      const cShare = Frac.of(cur.share);
      if (cShare.n * hShare.d > hShare.n * cShare.d) heirCovers = false;
    }

    if (!isDirect && !heirCovers) {
      gaps.push({
        kind: "TRANSFEROR_DISCONNECT",
        index: i,
        evidence: `Transfer ${i + 1} transferor "${cur.transferor}" does not connect to previous transferee "${prev.transferee}"`,
      });
    }
  }

  const windowLabel = searchedYears != null
    ? `${searchedYears} years searched (target ${lookbackYears} years)`
    : `${lookbackYears}-year target (searched window unspecified)`;

  return {
    ok: gaps.length === 0,
    gaps,
    lookbackYears,
    searchedYears,
    searchedWindow: opts.searchWindow || null,
    windowLabel,
    orderedTransfers: ordered,
    evidence: gaps.length
      ? `${gaps.map((g) => g.evidence).join("; ")} [${windowLabel}]`
      : `Chain of ${ordered.length} transfer(s) continuous; ${windowLabel}`,
  };
}
