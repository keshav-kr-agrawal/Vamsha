import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { sha256, freezeDocument, requestTimestamp, HASH_DISCLAIMER } from "../core/attest.mjs";

test("pure-JS sha256 matches Node crypto sha256", () => {
  for (const s of ["", "abc", "ಪಹಣಿ (RTC) · ನಮೂನೆ 16", "0".repeat(128)]) {
    const expected = createHash("sha256").update(s, "utf8").digest("hex");
    assert.equal(sha256(s), expected);
  }
});

test("no TSA configured means label says no timestamp and never verified", async () => {
  const orig = process.env.TSA_URL;
  delete process.env.TSA_URL;
  try {
    const frozen = freezeDocument({ rtc: ["line 1", "line 2"] });
    assert.equal(frozen.label, "hash: yes, licensed timestamp: no");
    assert.equal(frozen.timestamp.timestamp, null);
    assert.equal(frozen.timestamp.verified, false);
    assert.equal(frozen.timestamp.reason, "no licensed TSA configured");
    assert.equal(frozen.disclaimer, HASH_DISCLAIMER);

    const ts = await requestTimestamp(frozen.documentHash);
    assert.equal(ts.timestamp, null);
    assert.equal(ts.verified, false);
    assert.equal(ts.label, "hash: yes, licensed timestamp: no");
  } finally {
    if (orig !== undefined) process.env.TSA_URL = orig;
  }
});
