import { test } from "node:test";
import assert from "node:assert/strict";
import { checkChain } from "../core/chain.mjs";

test("checkChain passes on continuous 30-year chain with matching extents", () => {
  const res = checkChain([
    { executionDate: "01/02/1998", transferor: "Kempaiah", transferee: "Ramaiah", extent: "2-20" },
    { executionDate: "15/06/2012", transferor: "Ramayya", transferee: "Suresh", extent: "2-20" },
  ], { lookbackYears: 30, searchedYears: 30, parcelExtent: "2-20" });
  assert.equal(res.ok, true);
  assert.match(res.windowLabel, /30 years searched/);
});

test("checkChain flags CHAIN_GAP when lookback window is short, transferor disconnects, or extent exceeds parcel", () => {
  const shortRes = checkChain([
    { executionDate: "01/02/2015", transferor: "Kempaiah", transferee: "Ramaiah", extent: "2-20" },
  ], { lookbackYears: 30, searchedYears: 12, parcelExtent: "2-20" });
  assert.equal(shortRes.ok, false);
  assert.ok(shortRes.gaps.some((g) => g.kind === "WINDOW_SHORT"));

  const discRes = checkChain([
    { executionDate: "01/02/2000", transferor: "Kempaiah", transferee: "Ramaiah", extent: "2-20" },
    { executionDate: "01/02/2015", transferor: "Nagappa", transferee: "Suresh", extent: "2-20" },
  ], { lookbackYears: 30, searchedYears: 30, parcelExtent: "2-20" });
  assert.equal(discRes.ok, false);
  assert.ok(discRes.gaps.some((g) => g.kind === "TRANSFEROR_DISCONNECT"));

  const extRes = checkChain([
    { executionDate: "01/02/2000", transferor: "Kempaiah", transferee: "Ramaiah", extent: "3-00" },
  ], { lookbackYears: 30, searchedYears: 30, parcelExtent: "2-20" });
  assert.equal(extRes.ok, false);
  assert.ok(extRes.gaps.some((g) => g.kind === "EXTENT_EXCEEDS"));
});
