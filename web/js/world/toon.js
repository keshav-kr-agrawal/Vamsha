// Toon look shared by the whole Vamsha world: stepped light ramp, inverted-hull ink outlines, painted canvas textures.
// Same language as the story film: flat colour, thick ink line, no gradients except the sky.
import * as THREE from "../../vendor/three/three.min.js";
export { THREE };

export const INK = "#241726";
const ramp = (() => { const d = new Uint8Array([70, 70, 70, 255, 150, 150, 150, 255, 215, 215, 215, 255, 255, 255, 255, 255]); const t = new THREE.DataTexture(d, 4, 1, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; })();
const mats = new Map();
export const toon = (color, o = {}) => { const k = color + JSON.stringify(o); let m = mats.get(k); if (!m) { m = new THREE.MeshToonMaterial({ color, gradientMap: ramp, ...o }); mats.set(k, m); } return m; };

// outline: back-face hull pushed out along the normal in view space so the line is the same width at any distance
const outlineMat = (w = 0.035) => new THREE.ShaderMaterial({
  side: THREE.BackSide, uniforms: { w: { value: w }, col: { value: new THREE.Color(INK) } },
  vertexShader: `uniform float w; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vec3 n = normalize(normalMatrix * normal); mv.xyz += n * w * (0.3 + 0.07 * -mv.z); gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `uniform vec3 col; void main(){ gl_FragColor = vec4(col,1.0); }` });
const oms = new Map(); const om = (w) => { let m = oms.get(w); if (!m) { m = outlineMat(w); oms.set(w, m); } return m; };

/** mesh + ink hull. shape: box|cyl|sph|cone|round (rounded box via scaled sphere-ish capsule) */
const geos = { box: new THREE.BoxGeometry(1, 1, 1), cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 16), sph: new THREE.SphereGeometry(0.5, 24, 16), cone: new THREE.ConeGeometry(0.5, 1, 4) };
export function part(shape, size, color, { pos = [0, 0, 0], rot = [0, 0, 0], ink = 0.03, mat } = {}) {
  const g = new THREE.Group(); const m = new THREE.Mesh(geos[shape], mat || toon(color)); m.scale.set(...size); m.castShadow = m.receiveShadow = true; g.add(m);
  if (ink > 0) { const h = new THREE.Mesh(geos[shape], om(ink)); h.scale.set(...size); g.add(h); }
  g.position.set(...pos); g.rotation.set(...rot); return g;
}
// canvas textures
export const canvasTex = (w, h, draw, rep = [1, 1]) => { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); return t; };
export const rng = (s) => { s = Math.abs(Math.round(s)) + 1; return () => ((s = (s * 16807 + 11) % 2147483647) / 2147483647); };
export const FONT = '"Anek Kannada", "Archivo Black", sans-serif';
export function sign(kn, en, bg, fg, w, h) {
  const t = canvasTex(1024, Math.round(1024 * h / w), (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); g.strokeStyle = fg; g.lineWidth = 12; g.strokeRect(14, 14, W - 28, H - 28); g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle";
    g.font = `800 ${H * (en ? 0.44 : 0.5)}px ${FONT}`; g.fillText(kn, W / 2, H * (en ? 0.38 : 0.5), W - 70); if (en) { g.font = `800 ${H * 0.22}px ${FONT}`; g.fillText(en, W / 2, H * 0.78, W - 70); } });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t })); return m;
}
