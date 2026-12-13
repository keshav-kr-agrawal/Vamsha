import React from 'react';
import {continueRender, delayRender, staticFile} from 'remotion';
import '@fontsource-variable/fraunces/wght-italic.css';
import {C} from './tokens';

// Anek Kannada (OFL, vendored from ../web/fonts): UI + Kannada. Fraunces italic: the serif accent for hero words.
export const SANS = '"Anek Kannada", system-ui, sans-serif';
export const SERIF = '"Fraunces Variable", Georgia, serif';
const faces = [
  ['anek-kannada-kn.woff2', 'U+0C80-0CF3,U+0964-0965,U+200C-200D,U+20B9,U+25CC'],
  ['anek-kannada-latin-ext.woff2', 'U+0100-02BA,U+1E00-1E9F,U+2C60-2C7F'],
  ['anek-kannada-latin.woff2', 'U+0000-00FF,U+2000-206F,U+2212,U+2215'],
];
export const Fonts: React.FC = () => {
  const [h] = React.useState(() => delayRender('fonts'));
  React.useEffect(() => {
    Promise.all(faces.map(([f, r]) => {
      const ff = new FontFace('Anek Kannada', `url(${staticFile('fonts/' + f)})`, {weight: '100 800', unicodeRange: r});
      document.fonts.add(ff); return ff.load();
    })).then(() => document.fonts.load('italic 600 40px "Fraunces Variable"')).then(() => continueRender(h));
  }, [h]);
  return null;
};

export const INK = C.ink[900];
export const OUT = 5; // one outline weight across the film

// seeded random: render is a pure function of frame
export const rnd = (seed: number) => { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

// A flat 2D person: round head, dot eyes, one mark (a coloured towel). Origin at feet centre.
export const Person: React.FC<{x: number; y: number; s?: number; mark?: string; body?: string; flip?: boolean}> = ({x, y, s = 1, mark = C.kumkum[500], body = C.stamp[500], flip}) => (
  <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`} strokeLinejoin="round" strokeLinecap="round">
    <path d="M-16 -70 L-20 0 M16 -70 L20 0" stroke={INK} strokeWidth={OUT + 2} fill="none" />
    <rect x={-30} y={-150} width={60} height={92} rx={22} fill={body} stroke={INK} strokeWidth={OUT} />
    <circle cx={0} cy={-186} r={36} fill={C.ink[50]} stroke={INK} strokeWidth={OUT} />
    <circle cx={13} cy={-190} r={4.2} fill={INK} /><circle cx={-3} cy={-190} r={4.2} fill={INK} />
    <path d="M-34 -156 Q0 -134 34 -156 L34 -138 Q0 -118 -34 -138 Z" fill={mark} stroke={INK} strokeWidth={OUT - 1} />
  </g>
);

// Ragi tufts: dense strokes in two ragi greens, drawn per field band.
export const Tufts: React.FC<{seed: number; n: number; x0: number; x1: number; y0: number; y1: number; scale: number; sway?: number; frame?: number}> = ({seed, n, x0, x1, y0, y1, scale, sway = 0, frame = 0}) => {
  const r = rnd(seed); const out: React.ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0), h = (22 + r() * 26) * scale;
    const w = Math.sin(frame / 22 + x / 90) * sway * scale;
    const col = r() > 0.5 ? C.ragi[600] : C.ragi[700];
    out.push(<path key={i} d={`M${x} ${y} q${-5 * scale + w} ${-h * 0.6} ${-9 * scale + w * 2} ${-h} M${x} ${y} q${1 + w} ${-h * 0.7} ${3 * scale + w * 2} ${-h * 1.15} M${x} ${y} q${5 * scale + w} ${-h * 0.5} ${11 * scale + w * 2} ${-h * 0.9}`} stroke={col} strokeWidth={3 * scale + 1} fill="none" strokeLinecap="round" />);
  }
  return <>{out}</>;
};

export const Tag: React.FC<{x: number; y: number; text: string; fill?: string}> = ({x, y, text, fill = C.ink[700]}) => (
  <text x={x} y={y} fontFamily={SANS} fontSize={22} fontWeight={600} letterSpacing={2.2} fill={fill}>{text}</text>
);
