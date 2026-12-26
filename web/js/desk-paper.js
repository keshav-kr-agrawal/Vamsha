// What the reviewer's desk does to a picture of a paper: read it (Tesseract, in this browser, offline), straighten a
// photo, make a faded page easier to see, and cut out one line so a person can compare it with what was read.
import { normalise } from "../core/ocr.mjs";
import { toGrey, findPage, warp, estimateSkew } from "../core/dewarp.mjs";

export const loadImg = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error("image not found")); i.src = src; });

let worker = null;
export async function ocr(img) {
  if (!worker) {
    const abs = (p) => new URL(p, location.href).href;
    if (!window.Tesseract) await new Promise((res, rej) => { const s = document.createElement("script"); s.src = abs("vendor/tesseract/tesseract.min.js"); s.onload = res; s.onerror = () => rej(new Error("Tesseract did not load")); document.head.appendChild(s); });
    worker = await Tesseract.createWorker(["kan", "eng"], 1, { workerPath: abs("vendor/tesseract/worker.min.js"), corePath: abs("vendor/tesseract/core"), langPath: abs("vendor/tesseract/lang"), gzip: true });
  }
  const r = await worker.recognize(img, {}, { blocks: true });
  return normalise(r.data, { w: img.naturalWidth, h: img.naturalHeight });
}

// Page corners → perspective, then text tilt. Returns file: null when nothing needed doing; the photo as taken is kept.
export async function straighten(dataUrl) {
  const img = await loadImg(dataUrl); const k = Math.min(1, 3000 / Math.max(img.naturalWidth, img.naturalHeight));
  let c = document.createElement("canvas"); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
  let x = c.getContext("2d"); x.drawImage(img, 0, 0, c.width, c.height);
  let px = x.getImageData(0, 0, c.width, c.height); const did = [];
  const page = findPage(toGrey(px.data, c.width, c.height), c.width, c.height);
  if (page?.ok) { const out = warp(px.data, c.width, c.height, page.quad); if (out) { c = document.createElement("canvas"); c.width = out.w; c.height = out.h; x = c.getContext("2d"); px = new ImageData(out.rgba, out.w, out.h); x.putImageData(px, 0, 0); did.push("page corners found, perspective undone"); } }
  const sk = estimateSkew(toGrey(px.data, c.width, c.height), c.width, c.height);
  if (sk.confident && Math.abs(sk.angle) >= 0.5) {
    const r = (-sk.angle * Math.PI) / 180, W = c.width, H = c.height; const R = document.createElement("canvas");
    R.width = Math.round(Math.abs(W * Math.cos(r)) + Math.abs(H * Math.sin(r))); R.height = Math.round(Math.abs(W * Math.sin(r)) + Math.abs(H * Math.cos(r)));
    const y = R.getContext("2d"); y.fillStyle = "#fff"; y.fillRect(0, 0, R.width, R.height); y.translate(R.width / 2, R.height / 2); y.rotate(r); y.drawImage(c, -W / 2, -H / 2); c = R;
    did.push(`text turned ${-sk.angle}° level`);
  }
  if (!did.length) return { file: null, note: page?.why ? `not straightened: ${page.why}` : "already straight" };
  return { file: c.toDataURL("image/jpeg", 0.92), note: did.join("; ") };
}

// A reading aid for a person: grey, contrast stretched between the 2nd and 98th percentile, at twice the size.
export function enhanced(img) {
  const c = document.createElement("canvas"); c.width = img.naturalWidth * 2; c.height = img.naturalHeight * 2;
  const x = c.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(img, 0, 0, c.width, c.height);
  const d = x.getImageData(0, 0, c.width, c.height); const px = d.data; const hist = new Array(256).fill(0);
  for (let i = 0; i < px.length; i += 4) { const g = (px[i] * .3 + px[i + 1] * .59 + px[i + 2] * .11) | 0; px[i] = g; hist[g]++; }
  const n = px.length / 4; let lo = 0, hi = 255, acc = 0; for (; lo < 255 && (acc += hist[lo]) < n * .02; lo++); acc = 0; for (; hi > 0 && (acc += hist[hi]) < n * .02; hi--);
  for (let i = 0; i < px.length; i += 4) { const g = Math.max(0, Math.min(255, ((px[i] - lo) * 255) / Math.max(1, hi - lo))); px[i] = px[i + 1] = px[i + 2] = g; }
  x.putImageData(d, 0, 0); return c;
}

export function crop(canvas, img, b, pad = 8) {
  const x = Math.max(0, b.x0 - pad), y = Math.max(0, b.y0 - pad), w = Math.min(img.naturalWidth - x, b.x1 - b.x0 + pad * 2), h = Math.min(img.naturalHeight - y, b.y1 - b.y0 + pad * 2);
  canvas.width = w; canvas.height = h; canvas.getContext("2d").drawImage(img, x, y, w, h, 0, 0, w, h);
}
// Where the signature is: to the right of the printed word "Signature".
export function signatureBox(paper) {
  const l = paper.ocr.lines.find((x) => /^Signature/i.test(x.text)); if (!l) return null;
  const x0 = Math.max(...l.words.filter((w) => /Signature|testator|:/.test(w.text)).map((w) => w.bbox.x1), l.bbox.x0) + 8;
  return { x0, y0: l.bbox.y0 - 30, x1: x0 + 300, y1: l.bbox.y0 + 60 };
}
