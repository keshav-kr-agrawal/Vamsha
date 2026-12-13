import React from 'react';
import {AbsoluteFill, useCurrentFrame, interpolate, Easing} from 'remotion';
import {C} from '../tokens';
import {Fonts, INK, OUT, SANS, SERIF, Tag} from '../kit';

const arc = (cx: number, cy: number, r: number, a0: number, a1: number) => {
  const p = (a: number) => [cx + r * Math.sin(a), cy - r * Math.cos(a)];
  const [x0, y0] = p(a0), [x1, y1] = p(a1);
  return `M${cx} ${cy} L${x0} ${y0} A${r} ${r} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${x1} ${y1} Z`;
};
// Scene 7 hero moment (about 1:58): four heirs at a quarter each overflow the whole; REFUSED lands; the lawful five slide in.
export const Ref7: React.FC = () => {
  const f = useCurrentFrame();
  const e = Easing.bezier(0.16, 1, 0.3, 1);
  const t = (a: number, b: number) => interpolate(f, [a, b], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: e});
  const over = t(10, 60), stamp = t(70, 90), five = t(95, 140);
  const R = 190, cxL = 600, cxR = 1400, cy = 520;
  const quarter = (i: number) => arc(cxL, cy, R, (i * Math.PI) / 2, ((i + 1) * Math.PI) / 2);
  // the fifth quarter hangs out beyond the circle: the overflow
  const extra = arc(cxL + 30 * over, cy - 30 * over, R, 0, Math.PI / 2);
  const fifth = (2 * Math.PI) / 5;
  return (
    <AbsoluteFill style={{background: C.stamp[50]}}>
      <Fonts />
      <svg width={1920} height={1080} viewBox="0 0 1920 1080">
        <defs>
          <filter id="sh" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="18" stdDeviation="18" floodColor={C.stamp[900]} floodOpacity="0.22" /></filter>
          <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={C.stamp[100]} /><stop offset="1" stopColor={C.ragi[50]} /></linearGradient>
        </defs>
        <rect width="1920" height="1080" fill="url(#bg)" />
        {/* left card: the flawed draft */}
        <g filter="url(#sh)"><rect x={170} y={150} width={860} height={780} rx={26} fill={C.ink[50]} stroke={INK} strokeWidth={OUT} /></g>
        <text x={220} y={222} fontFamily={SANS} fontSize={24} fontWeight={700} letterSpacing={3} fill={C.ink[600]}>DRAFT FILE · FOUR HEIRS</text>
        {[0, 1, 2, 3].map(i => <path key={i} d={quarter(i)} fill={[C.ragi[300], C.ragi[400], C.ragi[300], C.ragi[400]][i]} stroke={INK} strokeWidth={OUT - 1} strokeLinejoin="round" />)}
        <path d={extra} fill={C.kumkum[400]} stroke={INK} strokeWidth={OUT - 1} strokeLinejoin="round" opacity={over} />
        {[0, 1, 2, 3].map(i => { const a = (i + 0.5) * Math.PI / 2; return <text key={i} x={cxL + 108 * Math.sin(a)} y={cy - 108 * Math.cos(a) + 12} textAnchor="middle" fontFamily={SANS} fontWeight={700} fontSize={40} fill={INK}>¼</text>; })}
        <text x={cxL + 70 * over} y={cy - 250} textAnchor="middle" fontFamily={SERIF} fontStyle="italic" fontWeight={700} fontSize={84} fill={C.kumkum[700]} opacity={over}>5/4</text>
        <text x={220} y={900} fontFamily={SANS} fontSize={26} fontWeight={600} fill={C.ink[700]}>Shares must add up to exactly 1.</text>
        {/* the stamp */}
        <g transform={`translate(${650} ${700}) rotate(-9) scale(${1.9 - stamp * 0.9})`} opacity={stamp}>
          <rect x={-190} y={-52} width={380} height={104} rx={14} fill="none" stroke={C.kumkum[600]} strokeWidth={9} />
          <rect x={-178} y={-40} width={356} height={80} rx={8} fill="none" stroke={C.kumkum[600]} strokeWidth={3} />
          <text x={0} y={22} textAnchor="middle" fontFamily={SANS} fontWeight={800} fontSize={66} letterSpacing={8} fill={C.kumkum[600]}>REFUSED</text>
        </g>
        {/* right card: what the law gives */}
        <g filter="url(#sh)" transform={`translate(${(1 - five) * 140} 0)`} opacity={five}>
          <rect x={1060} y={150} width={690} height={780} rx={26} fill={C.ink[50]} stroke={INK} strokeWidth={OUT} />
          <text x={1105} y={222} fontFamily={SANS} fontSize={24} fontWeight={700} letterSpacing={3} fill={C.ink[600]}>WHAT THE LAW GIVES</text>
          {[0, 1, 2, 3, 4].map(i => <path key={i} d={arc(cxR, cy, R, i * fifth, (i + 1) * fifth)} fill={[C.ragi[300], C.ragi[400], C.stamp[300], C.ragi[300], C.stamp[400]][i]} stroke={INK} strokeWidth={OUT - 1} strokeLinejoin="round" />)}
          {[0, 1, 2, 3, 4].map(i => { const a = (i + 0.5) * fifth; return <text key={i} x={cxR + 112 * Math.sin(a)} y={cy - 112 * Math.cos(a) + 12} textAnchor="middle" fontFamily={SANS} fontWeight={700} fontSize={38} fill={INK}>⅕</text>; })}
          <text x={cxR} y={cy + 290} textAnchor="middle" fontFamily={SERIF} fontStyle="italic" fontWeight={700} fontSize={76} fill={C.ragi[800]}>= 1</text>
        </g>
        {/* the lender's inbox stays empty */}
        <g transform="translate(960 975)">
          <rect x={-130} y={-34} width={260} height={64} rx={14} fill={C.ink[100]} stroke={INK} strokeWidth={OUT - 1} />
          <text x={0} y={9} textAnchor="middle" fontFamily={SANS} fontWeight={600} fontSize={26} fill={C.ink[700]} letterSpacing={2}>LENDER INBOX · 0</text>
        </g>
        <Tag x={64} y={1040} text="SYNTHETIC FILES · 240-CASE BENCHMARK" fill={C.stamp[800]} />
      </svg>
    </AbsoluteFill>
  );
};
