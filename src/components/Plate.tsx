// Printed pictures for stories. The backend has no photographs, so each story
// gets a drawn plate for its subject, in the paper's own inks.

import { useId } from 'react';
import type { EventSummary } from '../api';
import { deskOf, type Desk } from '../lib/edition';
import { plateOf } from '../lib/plates';
import { MORE_SCENES, range, type Draw, type Inks } from './scenes';

const INKS: Inks[] = [
  { sky: '#f0cbc2', far: '#e3a195', mid: '#b8463b', near: '#3b1e1a', lit: '#fbf8f1' },
  { sky: '#b8463b', far: '#cf6f62', mid: '#7a2a23', near: '#3b1e1a', lit: '#f8e4de' },
  { sky: '#f1e6da', far: '#edb3a8', mid: '#b8463b', near: '#4a2b26', lit: '#fbf8f1' },
  { sky: '#5e2f28', far: '#8a4a40', mid: '#b8463b', near: '#2c1410', lit: '#f5d9d2' },
];

/** One tapering band of cloud, winding out from the eye of a storm. */
const SPIRAL_ARM = (() => {
  const at = (r: number, a: number) => `${(r * Math.cos(a)).toFixed(1)} ${(r * Math.sin(a)).toFixed(1)}`;
  const steps = range(25).map((i) => i / 24);
  const outer = steps.map((t) => at(13 * Math.exp(2.25 * t), t * 3.4));
  const inner = steps.map((t) => at(13 * Math.exp(2.25 * t), t * 3.4 + 0.62 * (1 - t))).reverse();
  return `M${[...outer, ...inner].join('L')}Z`;
})();

/** Each desk's first drawing, and the storm any desk may use. */
const SCENES: Record<Desk | 'Storm', Draw> = {
  Storm: (k) => (
    <>
      <g transform="translate(268 112) scale(1 .72)">
        <circle r="104" fill={k.far} opacity=".4" />
        {range(6).map((i) => (
          <path key={i} d={SPIRAL_ARM} fill={i % 2 ? k.far : k.lit} transform={`rotate(${i * 60})`} />
        ))}
      </g>
      <path d="M0 184q34-26 68 0t68 0 68 0 68 0 68 0 68 0V240H0Z" fill={k.mid} />
      <path d="M0 208q28-20 56 0t56 0 56 0 56 0 56 0 56 0 56 0 56 0V240H0Z" fill={k.near} />
      <path d="M62 208C60 168 66 130 84 98" stroke={k.near} strokeWidth="9" fill="none" />
      <g fill={k.near}>
        <path d="M84 98c24-22 58-18 76 6-28-8-52-8-76-6Z" />
        <path d="M84 98c30-6 56 10 62 38-20-22-40-32-62-38Z" />
        <path d="M84 98C76 72 92 46 120 42c-18 18-28 36-36 56Z" />
        <path d="M84 98C62 88 42 94 32 112c20-8 36-12 52-14Z" />
      </g>
    </>
  ),
  Nation: (k) => (
    <>
      <circle cx="306" cy="72" r="44" fill={k.lit} />
      <path d="M0 196h400v44H0Z" fill={k.mid} />
      <path d="M62 118h276v78H62Z" fill={k.lit} />
      <path d="M200 118h138v78H200Z" fill={k.far} opacity=".55" />
      <path d="M50 102h300v18H50ZM44 192h312v12H44ZM32 204h336v14H32Z" fill={k.near} />
      <g fill={k.near}>
        {range(12).map((i) => (
          <rect key={i} x={72 + i * 22.6} y="124" width="10" height="66" />
        ))}
      </g>
      <path d="M142 102c0-44 26-66 58-66s58 22 58 66Z" fill={k.mid} />
      <path d="M200 36c32 0 58 22 58 66h-28c0-34-10-56-30-66Z" fill={k.near} opacity=".45" />
      <path d="M198 4h4v34h-4Z" fill={k.near} />
      <path d="M202 5c14-6 20 6 36 0v17c-16 6-22-6-36 0Z" fill={k.lit} />
    </>
  ),
  World: (k) => (
    <>
      <circle cx="214" cy="152" r="118" fill={k.mid} />
      <path d="M214 34a118 118 0 0 1 0 236 170 170 0 0 0 0-236Z" fill={k.near} opacity=".5" />
      <g fill={k.lit}>
        <path d="M128 104c20-32 56-46 78-40 10 12-6 22-2 34 16 4 12 24-4 26-14 4-8 24-24 24-22-2-14-32-48-44Z" />
        <path d="M230 128c20-18 56-12 76 8 8 30-8 62-30 84-18-6-12-34-28-44-18-10-32-28-18-48Z" />
        <path d="M150 190c16-6 34 6 34 24-2 14-10 22-18 26-18-12-26-32-16-50Z" />
      </g>
      <g fill="none" stroke={k.near} strokeWidth="1.5" opacity=".45">
        <ellipse cx="214" cy="152" rx="52" ry="118" />
        <path d="M96 152h236M110 98h208M110 206h208" />
      </g>
      <path
        d="M20 176C64 64 190-10 352 44"
        fill="none"
        stroke={k.lit}
        strokeWidth="3"
        strokeDasharray="3 9"
        strokeLinecap="round"
      />
      <path d="m380 52-46-26 8 17-22 2 2 8 22 4-12 14Z" fill={k.near} />
    </>
  ),
  Polity: (k) => (
    <>
      <path d="M0 0h400v240H0Z" fill={k.far} opacity=".45" />
      <path d="M200 20 376 88H24Z" fill={k.lit} />
      <path d="M200 20 376 88H200Z" fill={k.far} />
      <path d="M200 42 306 82H94Z" fill={k.mid} />
      <path d="M24 88h352v15H24ZM16 212h368v12H16ZM0 224h400v16H0Z" fill={k.near} />
      {range(5).map((i) => (
        <g key={i} transform={`translate(${44 + i * 70} 103)`}>
          <path d="M0 0h32v109H0Z" fill={k.lit} />
          <path d="M18 8h14v93H18Z" fill={k.mid} />
          <path d="M8 8v93M14 8v93" stroke={k.far} strokeWidth="2" />
          <path d="M-5 0h42v8H-5ZM-5 101h42v8H-5Z" fill={k.near} />
        </g>
      ))}
    </>
  ),
  Economy: (k) => (
    <>
      {[58, 84, 74, 112, 138, 176].map((h, i) => (
        <g key={i}>
          <path d={`M${24 + i * 62} ${212 - h}h34v${h}h-34Z`} fill={i === 5 ? k.lit : k.far} />
          <path d={`M${46 + i * 62} ${212 - h}h12v${h}h-12Z`} fill={k.near} opacity=".22" />
        </g>
      ))}
      <path
        d="m30 138 72-32 62 14 64-44 60-18 78-42"
        fill="none"
        stroke={k.near}
        strokeWidth="6"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path d="m378 10-34 5 20 24Z" fill={k.near} />
      <path d="M0 212h400v28H0Z" fill={k.near} />
      {range(4).map((i) => (
        <g key={i} transform={`translate(112 ${204 - i * 15})`}>
          <path d="M-46 0v12a46 14 0 0 0 92 0V0Z" fill={k.mid} />
          <ellipse rx="46" ry="14" fill={k.lit} stroke={k.mid} strokeWidth="2" />
        </g>
      ))}
      <text x="112" y="166" textAnchor="middle" fontSize="20" fontWeight="700" fill={k.mid}>
        ₹
      </text>
    </>
  ),
  Science: (k) => (
    <>
      <circle cx="320" cy="60" r="62" fill={k.far} />
      <circle cx="302" cy="44" r="11" fill={k.sky} />
      <circle cx="342" cy="72" r="16" fill={k.sky} />
      <g fill={k.lit}>
        {range(14).map((i) => (
          <circle key={i} cx={(i * 83) % 250} cy={((i * 47) % 150) + 6} r={i % 3 ? 1.6 : 2.8} />
        ))}
      </g>
      <g transform="translate(176 112) rotate(24)">
        <path d="M-14 62h28l8 70H-22Z" fill={k.lit} />
        <path d="M-24 22-50 74l26-10ZM24 22l26 52-26-10Z" fill={k.near} />
        <path d="M0-104c26 28 28 76 24 170h-48c-4-94-2-142 24-170Z" fill={k.lit} />
        <path d="M0-104c26 28 28 76 24 170H4c6-80 6-126-4-170Z" fill={k.far} />
        <path d="M0-104c12 12 19 28 22 48h-44c3-20 10-36 22-48Z" fill={k.mid} />
        <circle cy="-28" r="11" fill={k.near} />
        <path d="M-24 28h48v7h-48Z" fill={k.mid} />
      </g>
      <g fill={k.lit}>
        {[
          [14, 242, 36],
          [66, 232, 38],
          [118, 226, 44],
          [176, 240, 38],
          [230, 252, 36],
        ].map(([x, y, r]) => (
          <circle key={x} cx={x} cy={y} r={r} />
        ))}
      </g>
    </>
  ),
  Environment: (k) => (
    <>
      <circle cx="270" cy="84" r="50" fill={k.lit} />
      <path d="m0 168 74-76 54 46 66-92 76 96 46-40 84 70v68H0Z" fill={k.far} />
      <path d="m194 46 76 96-34 8-22-40-28 12Z" fill={k.near} opacity=".2" />
      <path d="M0 190c70-40 122-8 182-22s120-46 218-14v86H0Z" fill={k.mid} />
      <path d="M240 168c-46 14-12 26-46 38s-74 14-84 34h120c2-18 36-20 40-38 2-14-28-18-30-34Z" fill={k.lit} />
      <path d="M0 216c44-16 78-6 108 24H0ZM400 196c-58-4-92 16-112 44h112Z" fill={k.near} />
      {[
        [42, 1.25],
        [78, 0.85],
        [352, 1.35],
        [314, 0.9],
      ].map(([x, s]) => (
        <g key={x} transform={`translate(${x} 222) scale(${s})`}>
          <path d="M-3-20h6V4h-6Z" fill={k.near} />
          <path d="m0-86 22 34H12l18 30h-60l18-30h-10Z" fill={k.near} />
        </g>
      ))}
    </>
  ),
  Society: (k) => (
    <>
      <path d="M0 110h54V74h52v36h40V56h64v54h46V82h58v28h40V64h46v176H0Z" fill={k.far} />
      {[
        [54, 1.1, 0],
        [128, 1.28, 1],
        [206, 1.12, 2],
        [282, 1.34, 0],
        [354, 1.1, 1],
      ].map(([x, s, t]) => (
        <g key={x} transform={`translate(${x} 248) scale(${s})`}>
          <path d="M-34 0c0-50 10-72 34-72S34-50 34 0Z" fill={[k.mid, k.near, k.lit][t]} />
          <path d="M6-72c20 4 28 26 28 72H14C16-30 14-54 6-72Z" fill={k.near} opacity=".28" />
          <circle cy="-94" r="21" fill={t === 2 ? k.mid : k.lit} />
          <path
            d="M-22-96c0-20 10-28 23-28s22 10 21 28c-10-2-16-8-20-14-6 8-14 12-24 14Z"
            fill={t === 1 ? k.mid : k.near}
          />
        </g>
      ))}
    </>
  ),
  Security: (k) => (
    <>
      <path d="M232 88 0 8v108ZM232 88l168-66v96Z" fill={k.lit} opacity=".6" />
      <path d="M0 196c90-34 150-16 210-18s130-20 190 2v60H0Z" fill={k.mid} />
      <path d="M192 64h80v48h-80Z" fill={k.near} />
      <path d="M202 74h26v24h-26ZM236 74h26v24h-26Z" fill={k.lit} />
      <path d="m180 64 52-30 52 30Z" fill={k.mid} />
      <path d="M184 112h96v9h-96Z" fill={k.near} />
      <path d="m200 121-16 92M264 121l16 92M196 146l76 34M268 146l-76 34" stroke={k.near} strokeWidth="6" />
      <path d="M0 210h400v30H0Z" fill={k.near} />
      {range(9).map((i) => (
        <path key={i} d={`M${i * 48 + 6} 226v-48`} stroke={k.near} strokeWidth="5" />
      ))}
      <path d="M0 186h400M0 200h400" stroke={k.near} strokeWidth="2" strokeDasharray="9 3" />
    </>
  ),
  Ethics: (k) => (
    <>
      <circle cx="200" cy="120" r="104" fill={k.far} opacity=".6" />
      <path d="M194 46h12v158h-12Z" fill={k.near} />
      <circle cx="200" cy="42" r="12" fill={k.mid} />
      <path d="M148 204h104l14 18H134Z" fill={k.near} />
      <path d="M82 82 200 58l118-16 2 9-118 18L84 91Z" fill={k.near} />
      <path d="m84 88-38 70M84 88l38 70M318 46l-38 70M318 46l38 70" stroke={k.near} strokeWidth="2.5" />
      <path
        d="M36 158h96c-4 26-24 36-48 36s-44-10-48-36ZM270 116h96c-4 26-24 36-48 36s-44-10-48-36Z"
        fill={k.mid}
      />
      <path d="M84 158h48c-4 26-24 36-48 36ZM318 116h48c-4 26-24 36-48 36Z" fill={k.near} opacity=".4" />
      <path d="M58 140h52v18H58Z" fill={k.lit} />
      <circle cx="318" cy="103" r="13" fill={k.lit} />
    </>
  ),
};

export function Plate({ event }: { event: EventSummary }) {
  const id = useId();
  const { scene, ink, mirror } = plateOf(event);
  const inks = INKS[ink];
  const draw = scene === 'storm' ? SCENES.Storm : scene === 'base' ? SCENES[deskOf(event)] : MORE_SCENES[scene];
  // The rupee coin and a rising line would read wrongly the other way round.
  const flip = mirror && draw !== SCENES.Economy;
  return (
    <svg className="plate" viewBox="0 0 400 240" preserveAspectRatio={scene === 'flags' ? 'xMidYMin slice' : 'xMidYMid slice'} aria-hidden>
      <defs>
        <pattern id={id + 'd'} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(30)">
          <circle cx="3" cy="3" r="1.25" fill={inks.near} />
        </pattern>
        <linearGradient id={id + 'g'} x1="0" y1="0" x2="1" y2="1">
          <stop offset=".3" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#fff" stopOpacity=".5" />
        </linearGradient>
        <mask id={id + 'm'}>
          <path d="M0 0h400v240H0Z" fill={`url(#${id}g)`} />
        </mask>
      </defs>
      <path d="M-200-200h800v800h-800Z" fill={inks.sky} />
      <g transform={flip ? 'translate(400 0) scale(-1 1)' : undefined}>{draw(inks)}</g>
      <path d="M0 0h400v240H0Z" fill={`url(#${id}d)`} mask={`url(#${id}m)`} />
    </svg>
  );
}
