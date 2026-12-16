// Hints about where an uploaded image came from. These are HINTS, shown as normal flags: none of them can pass
// or fail a paper. A good fake can carry none of these marks and a genuine scan can carry several; what decides
// is the field-by-field comparison with the official record (core/case.mjs, rule R5).
const has = (bytes, ascii) => { const n = ascii.length; outer: for (let i = 0; i + n <= bytes.length; i++) { for (let j = 0; j < n; j++) if (bytes[i + j] !== ascii.charCodeAt(j)) continue outer; return true; } return false; };

export function imageSignals(bytes, name = "") {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const out = [];
  const jpeg = b[0] === 0xff && b[1] === 0xd8, png = b[0] === 0x89 && b[1] === 0x50;
  if (has(b, "c2pa") || has(b, "jumb")) out.push({ code: "c2pa", title: "Image carries content credentials (C2PA)", detail: "The file has a content-credentials record. Open it in a C2PA viewer: it may say the image was made or edited with an AI tool." });
  if (has(b, "trainedAlgorithmicMedia") || has(b, "compositeWithTrainedAlgorithmicMedia")) out.push({ code: "ai-iptc", title: "Image metadata says it was made with AI", detail: "The IPTC digital-source type marks this image as generated or composited by an AI model." });
  for (const sw of ["Photoshop", "GIMP", "Canva", "Snapseed", "PicsArt", "Gemini", "Midjourney", "DALL", "Stable Diffusion"]) if (has(b, sw)) { out.push({ code: "software", title: `Image metadata names editing software (${sw})`, detail: "The file was saved by an editing or generating program." }); break; }
  if (jpeg && !has(b, "Exif")) out.push({ code: "no-camera", title: "No camera information in the photo", detail: "Phone photos usually carry camera data; this one has none. It may be a screenshot, a forwarded image or a generated one. Ask how it was made." });
  if (png) out.push({ code: "png", title: "Image is a PNG (screenshot or generated file, not a camera photo)", detail: "Cameras save JPEG or HEIC. A PNG is usually a screenshot, an export or a generated image. Ask where it came from." });
  return out;
}
