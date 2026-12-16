// Capture quality heuristic and page-state classification.
// Runs on canvas scores in the browser; in Node it accepts scores computed in the browser and says so.
// Heuristic only — never a measurement of legibility, and never evidence of fraud or forgery.

export const PAGE_STATES = {
  READABLE: "READABLE",
  UNREADABLE: "UNREADABLE",
  ABSENT: "ABSENT",
};

export const CAPTURE_LABEL = "Heuristic quality score (variance of Laplacian, contrast, glare fraction, ink coverage); not a measurement of legibility.";
export const CAPTURE_NOTE = "A torn page is not evidence of fraud and a faded one is not evidence of forgery. Both stop a conclusion; neither becomes a finding about the document's truth.";

function scoreRegion(r) {
  const sharp = r.sharpness ?? 0;       // variance of Laplacian
  const contrast = r.contrast ?? 0;     // 0..1
  const glare = r.glareFraction ?? 0;   // 0..1 (lower is better)
  const ink = r.inkCoverage ?? 0;       // 0..1
  return sharp * 0.5 + contrast * 30 + ink * 20 - glare * 50;
}

export function chooseBestFrames(frames = []) {
  // Three frames per page at different exposures; pick best frame per region.
  if (!frames.length) return { chosen: [], regions: {} };
  const regionIds = new Set();
  for (const f of frames) {
    for (const r of f.regions || []) regionIds.add(r.id);
  }
  const regions = {};
  for (const id of regionIds) {
    let best = null;
    for (const f of frames) {
      const reg = (f.regions || []).find((r) => r.id === id);
      if (!reg) continue;
      const s = scoreRegion(reg);
      if (!best || s > best.score) best = { exposure: f.exposure, score: +s.toFixed(2), ...reg };
    }
    if (best) regions[id] = best;
  }
  return { chosen: Object.values(regions), regions, exposuresEvaluated: frames.length };
}

export function classifyPageState(page = {}) {
  if (page.absent || page.state === PAGE_STATES.ABSENT || page.present === false) {
    return { state: PAGE_STATES.ABSENT, reason: page.reason || "page never provided" };
  }
  if (page.torn || page.faded || page.cut || page.state === PAGE_STATES.UNREADABLE) {
    const why = page.torn ? "torn" : page.faded ? "faded" : page.cut ? "cut" : page.reason || "unreadable";
    return { state: PAGE_STATES.UNREADABLE, reason: `page ${why} (stops conclusion, not evidence of fraud)` };
  }
  const sharp = page.sharpness ?? 100;
  const contrast = page.contrast ?? 0.5;
  const glare = page.glareFraction ?? 0;
  const ink = page.inkCoverage ?? 0.1;
  if (sharp < 15 || contrast < 0.12 || glare > 0.45 || ink < 0.01) {
    return { state: PAGE_STATES.UNREADABLE, reason: "heuristic quality below threshold" };
  }
  return { state: PAGE_STATES.READABLE, reason: "heuristic quality acceptable" };
}

export function assessCapture(pages = [], opts = {}) {
  const source = opts.source || (typeof document !== "undefined" ? "browser-canvas" : "browser-scores-in-node");
  const assessed = pages.map((p, idx) => {
    const framePick = p.frames?.length ? chooseBestFrames(p.frames) : null;
    const cls = classifyPageState(p);
    return {
      pageNo: p.pageNo ?? idx + 1,
      state: cls.state,
      reason: cls.reason,
      scores: {
        sharpness: p.sharpness ?? null,
        contrast: p.contrast ?? null,
        glareFraction: p.glareFraction ?? null,
        inkCoverage: p.inkCoverage ?? null,
      },
      framePick,
    };
  });
  return {
    algorithm: CAPTURE_LABEL,
    note: CAPTURE_NOTE,
    source,
    pages: assessed,
    unreadable: assessed.filter((p) => p.state === PAGE_STATES.UNREADABLE),
    absent: assessed.filter((p) => p.state === PAGE_STATES.ABSENT),
  };
}
