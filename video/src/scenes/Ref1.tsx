import React from 'react';
import {AbsoluteFill, useCurrentFrame, interpolate, Easing} from 'remotion';
import {C} from '../tokens';
import {Fonts, INK, OUT, Person, Tufts, SANS, SERIF, Tag} from '../kit';

// Scene 1 hero moment (about 0:12): the camera has risen out of the ragi into the RTC; one name lights up.
export const Ref1: React.FC = () => {
  const f = useCurrentFrame();
  const t = (a: number, b: number) => interpolate(f, [a, b], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.bezier(0.16, 1, 0.3, 1)});
  const lift = t(0, 90);                 // the paper rises into frame
  const glow = t(60, 110);               // the name lights up
  const stone = t(95, 135);              // the headstone settles
  const drift = f * 0.18;                // camera never still
  return (
    <AbsoluteFill style={{background: C.ragi[50]}}>
      <Fonts />
      <svg width={1920} height={1080} viewBox="0 0 1920 1080">
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={C.stamp[100]} /><stop offset="0.55" stopColor={C.ragi[50]} /><stop offset="1" stopColor={C.ragi[100]} /></linearGradient>
          <radialGradient id="sun" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="#fffbe0" stopOpacity="0.95" /><stop offset="1" stopColor="#fffbe0" stopOpacity="0" /></radialGradient>
          <filter id="soft"><feGaussianBlur stdDeviation="6" /></filter>
          <filter id="shadow" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="22" stdDeviation="22" floodColor={C.stamp[900]} floodOpacity="0.28" /></filter>
        </defs>
        <rect width="1920" height="1080" fill="url(#sky)" />
        <circle cx={1500 - drift} cy={190} r={340} fill="url(#sun)" />
        {/* far hills, defocused */}
        <g filter="url(#soft)" transform={`translate(${-drift * 0.4} 0)`}>
          <path d="M-100 560 Q300 470 700 540 T1500 520 T2100 560 L2100 760 L-100 760Z" fill={C.ragi[200]} />
          <path d="M-100 620 Q400 540 900 610 T2100 600 L2100 800 L-100 800Z" fill={C.ragi[300]} />
        </g>
        {/* mid field bands */}
        <g transform={`translate(${-drift * 0.9} 0)`}>
          <path d="M-100 690 Q500 640 1000 690 T2100 680 L2100 1100 L-100 1100Z" fill={C.ragi[400]} />
          <Tufts seed={3} n={90} x0={-100} x1={2100} y0={700} y1={800} scale={0.8} sway={2.5} frame={f} />
          <path d="M-100 790 Q600 740 1200 800 T2100 790 L2100 1100 L-100 1100Z" fill={C.ragi[500]} />
          <Tufts seed={9} n={80} x0={-100} x1={2100} y0={810} y1={960} scale={1.2} sway={3.5} frame={f} />
        </g>
        {/* the figure, small, ploughing at the field's edge */}
        <g transform={`translate(${-drift * 1.1} 0)`}><Person x={420} y={800} s={0.62} mark={C.kumkum[500]} /></g>
        {/* foreground ragi, out of focus, frames the paper */}
        <g filter="url(#soft)" transform={`translate(${-drift * 1.8} 0)`}>
          <Tufts seed={21} n={26} x0={-100} x1={2100} y0={1010} y1={1120} scale={3.2} sway={5} frame={f} />
        </g>
        {/* the RTC, rising */}
        <g transform={`translate(960 ${700 - lift * 190}) rotate(${-2.2 + lift * 0.6})`} filter="url(#shadow)" opacity={Math.min(1, lift * 3)}>
          <rect x={-520} y={-250} width={1040} height={520} rx={18} fill={C.ink[50]} stroke={INK} strokeWidth={OUT} />
          <rect x={-520} y={-250} width={1040} height={66} rx={18} fill={C.ragi[200]} stroke={INK} strokeWidth={OUT} />
          <text x={-490} y={-206} fontFamily={SANS} fontSize={28} fontWeight={700} fill={C.ink[900]} letterSpacing={2}>ಪಹಣಿ · RTC</text>
          <text x={490} y={-206} textAnchor="end" fontFamily={SANS} fontSize={22} fontWeight={600} fill={C.ink[700]} letterSpacing={2}>SURVEY 47/2 · 3 ACRES 0 GUNTAS</text>
          {[0, 1, 2, 3].map(i => <rect key={i} x={-490} y={-150 + i * 46} width={[760, 640, 700, 520][i]} height={14} rx={7} fill={C.ink[200]} />)}
          <text x={-490} y={52} fontFamily={SANS} fontSize={20} fontWeight={600} letterSpacing={2.4} fill={C.ink[600]}>OWNER</text>
          {/* the name, lit */}
          <g>
            <rect x={-500} y={68} width={760} height={110} rx={20} fill={C.stamp[200]} opacity={glow} />
            <rect x={-500} y={68} width={760} height={110} rx={20} fill="none" stroke={C.stamp[600]} strokeWidth={OUT - 1} opacity={glow} />
            <text x={-470} y={146} fontFamily={SANS} fontSize={68} fontWeight={700} fill={C.ink[900]}>ರಾಮಯ್ಯ</text>
            <text x={-170} y={146} fontFamily={SERIF} fontStyle="italic" fontWeight={600} fontSize={68} fill={C.stamp[800]}>Ramaiah</text>
          </g>
          {/* headstone: a small mark arrives beside the name */}
          <g transform={`translate(${370} ${168 - stone * 14}) scale(${0.6 + stone * 0.4})`} opacity={stone}>
            <path d="M-38 0 L-38 -70 Q-38 -112 0 -112 Q38 -112 38 -70 L38 0 Z" fill={C.ink[300]} stroke={INK} strokeWidth={OUT} />
            <path d="M0 -92 L0 -52 M-16 -76 L16 -76" stroke={INK} strokeWidth={OUT - 1} strokeLinecap="round" />
            <path d="M-60 6 H60" stroke={INK} strokeWidth={OUT} strokeLinecap="round" />
          </g>
          <text x={-490} y={226} fontFamily={SANS} fontSize={20} fontWeight={600} letterSpacing={2.4} fill={C.ink[600]}>KHATA 112 · ENTRY LAST CHANGED 2009</text>
        </g>
        <Tag x={64} y={1030} text="SYNTHETIC FAMILY AND RECORD" fill={C.ragi[900]} />
      </svg>
    </AbsoluteFill>
  );
};
