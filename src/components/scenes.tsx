// More drawn scenes for story plates, on a 400 x 240 sheet. Plates are cropped
// to wide strips and near-squares, so each keeps its subject near the middle.

import type { ReactNode } from 'react';
import type { SceneName } from '../lib/plates';

export interface Inks {
  sky: string;
  far: string;
  mid: string;
  near: string;
  lit: string;
}

export type Draw = (k: Inks) => ReactNode;

export const range = (n: number) => Array.from({ length: n }, (_, i) => i);

export const MORE_SCENES: Record<Exclude<SceneName, 'base' | 'storm'>, Draw> = {
  // --- Nation ------------------------------------------------------------------
  ballot: (k) => (
    <>
      <circle cx="200" cy="120" r="112" fill={k.far} opacity=".55" />
      <path d="M0 206h400v34H0Z" fill={k.near} />
      <path d="M160 22h84v92h-84Z" fill={k.lit} transform="rotate(-6 200 70)" />
      <path d="m180 64 14 16 30-34" fill="none" stroke={k.mid} strokeWidth="10" transform="rotate(-6 200 70)" />
      <path d="M96 104h208v104H96Z" fill={k.mid} />
      <path d="M248 104h56v104h-56Z" fill={k.near} opacity=".3" />
      <path d="M84 90h232v20H84Z" fill={k.near} />
      <path d="M146 96h108v7H146Z" fill={k.sky} />
      <circle cx="172" cy="160" r="26" fill={k.lit} />
      <path d="m160 160 9 10 16-19" fill="none" stroke={k.mid} strokeWidth="6" />
    </>
  ),
  gate: (k) => (
    <>
      <circle cx="200" cy="108" r="118" fill={k.lit} opacity=".3" />
      <path d="M0 206h400v34H0Z" fill={k.mid} />
      <path d="M118 46h164v162h-40v-74a42 42 0 0 0-84 0v74h-40Z" fill={k.far} />
      <path d="M242 46h40v162h-40Z" fill={k.near} opacity=".35" />
      <path d="M106 38h188v14H106ZM124 26h152v12H124ZM144 16h112v10H144ZM112 88h46v8h-46ZM242 88h46v8h-46Z" fill={k.near} />
      <path d="M106 198h64v12h-64ZM230 198h64v12h-64Z" fill={k.near} />
      <path d="M200 176c9 11 10 18 0 26-10-8-9-15 0-26Z" fill={k.mid} />
      <path d="M180 202h40v8h-40Z" fill={k.near} />
      {[26, 62, 338, 374].map((x) => (
        <path key={x} d={`M${x} 208v-30M${x - 18} 178a18 22 0 0 1 36 0Z`} fill={k.near} stroke={k.near} strokeWidth="5" />
      ))}
    </>
  ),
  train: (k) => (
    <>
      <circle cx="92" cy="72" r="38" fill={k.lit} />
      <path d="M0 150 70 96l58 40 72-62 86 66 54-34 60 44v90H0Z" fill={k.far} />
      <path d="M0 176h400v14H0Z" fill={k.near} />
      {range(5).map((i) => (
        <path key={i} d={`M${i * 100 - 50} 190h100v50h-12a38 38 0 0 0-76 0h-12Z`} fill={k.mid} />
      ))}
      <path d="M-10 110h288c48 0 82 28 96 62H-10Z" fill={k.lit} />
      <path d="M-10 150h372l12 22H-10Z" fill={k.mid} />
      <path d="M286 120c26 2 46 12 58 28h-58Z" fill={k.near} />
      {range(5).map((i) => (
        <path key={i} d={`M${i * 54 + 4} 120h38v22H${i * 54 + 4}Z`} fill={k.near} />
      ))}
    </>
  ),

  // --- World --------------------------------------------------------------------
  ship: (k) => (
    <>
      <circle cx="314" cy="66" r="36" fill={k.lit} />
      <path d="M0 168h400v72H0Z" fill={k.far} />
      {range(3).map((r) =>
        range(6 - r).map((c) => (
          <path
            key={`${r}-${c}`}
            d={`M${112 + c * 31} ${128 - r * 22}h29v20h-29Z`}
            fill={[k.mid, k.lit, k.near][(r * 2 + c) % 3]}
          />
        )),
      )}
      <path d="M58 76h42v72H58ZM50 66h58v12H50Z" fill={k.lit} />
      <path d="M64 86h30v9H64ZM64 104h30v9H64Z" fill={k.near} />
      <path d="M70 42h18v24H70Z" fill={k.mid} />
      <path d="M36 148h316l-34 52H58Z" fill={k.near} />
      <path d="M48 180h283l-13 20H58Z" fill={k.mid} />
      <path d="M0 200q25-14 50 0t50 0 50 0 50 0 50 0 50 0 50 0 50 0v40H0Z" fill={k.lit} opacity=".75" />
    </>
  ),
  flags: (k) => (
    <>
      <path d="M0 176h400v64H0Z" fill={k.mid} />
      {range(5).map((i) => (
        <g key={i} transform={`translate(${42 + i * 74} 34)`}>
          <path d="M-3-6h6v160h-6Z" fill={k.near} />
          <circle cy="-8" r="6" fill={k.lit} />
          <path d="M3 2c18-10 34 8 54-2v54c-20 10-36-8-54 2Z" fill={[k.mid, k.lit, k.near, k.lit, k.mid][i]} />
          {/* Plain folds only: any emblem or stripes would name a real country. */}
          <path d="M30-3c10 2 18 4 27 3v54c-9 1-17-1-27-3Z" fill={k.near} opacity=".2" />
        </g>
      ))}
      <path d="M40 188c0-22 320-22 320 0v14H40Z" fill={k.near} />
      <ellipse cx="200" cy="186" rx="160" ry="15" fill={k.lit} />
      <path d="M58 202h284l-14 38H72Z" fill={k.near} />
    </>
  ),
  plane: (k) => (
    <>
      <circle cx="96" cy="70" r="42" fill={k.lit} />
      <g transform="translate(204 112) rotate(-12)">
        <path d="M-150-2-178-52h28l38 46Z" fill={k.mid} />
        <path d="M-168-8c60-22 240-26 300-12 34 8 46 20 46 26 0 8-18 18-60 20-92 4-220 2-286-34Z" fill={k.lit} />
        <path d="M-166-6c66 24 200 30 342 14-6 8-24 16-58 18-92 4-218 2-284-32Z" fill={k.far} />
        <path d="M30 8-58 92h-34L-30 8Z" fill={k.near} />
        <path d="M26-20-20-70h-24l20 50Z" fill={k.near} />
        <path d="M138-14c14 2 24 8 30 14h-32Z" fill={k.near} />
        {range(9).map((i) => (
          <circle key={i} cx={-96 + i * 24} cy="-8" r="4.5" fill={k.near} />
        ))}
      </g>
      <g fill={k.lit}>
        <path d="M0 240v-34c20-22 52-18 62 0 22-18 56-8 60 14 20-6 34 4 36 20ZM236 240c2-22 24-34 44-24 10-28 56-32 68-4 20-12 44-4 52 10v18Z" />
      </g>
    </>
  ),

  // --- Polity ----------------------------------------------------------------------
  gavel: (k) => (
    <>
      <circle cx="200" cy="112" r="106" fill={k.far} opacity=".6" />
      <path d="M0 204h400v36H0Z" fill={k.near} />
      <path d="M72 182h150v24H72ZM88 166h118v18H88Z" fill={k.mid} />
      <path d="M160 166h46v18h-46Z" fill={k.near} opacity=".3" />
      <g transform="translate(184 92) rotate(-32)">
        <path d="M20-9h176c8 0 8 18 0 18H20Z" fill={k.near} />
        <path d="M-32-56h64V56h-64Z" fill={k.mid} />
        <path d="M6-56h26V56H6Z" fill={k.near} opacity=".35" />
        <path d="M-40-70h80v18h-80ZM-40 52h80v18h-80ZM-34-12h68v24h-68Z" fill={k.lit} />
      </g>
    </>
  ),
  statute: (k) => (
    <>
      <path d="M0 190h400v50H0Z" fill={k.mid} />
      <path d="M200 70C160 42 98 40 48 56v134c50-16 112-14 152 14 40-28 102-30 152-14V56c-50-16-112-14-152 14Z" fill={k.near} />
      <path d="M200 62C162 36 104 34 58 48v128c46-14 104-12 142 14Z" fill={k.lit} />
      <path d="M200 62c38-26 96-28 142-14v128c-46-14-104-12-142 14Z" fill={k.lit} />
      <path d="M200 62c10-7 20-12 32-15v128c-12 4-22 8-32 15Z" fill={k.far} />
      <g fill="none" stroke={k.far} strokeWidth="6" strokeLinecap="round">
        {range(5).map((i) => (
          <path key={i} d={`M78 ${74 + i * 20}c34-8 70-4 100 8M248 ${80 + i * 20}c24-10 50-12 74-6`} />
        ))}
      </g>
      <path d="M296 40h24v76l-12-13-12 13Z" fill={k.mid} />
    </>
  ),
  podium: (k) => (
    <>
      <path d="M44 0h74v240H44ZM282 0h74v240h-74Z" fill={k.far} />
      <path d="M94 0h24v240H94ZM282 0h24v240h-24Z" fill={k.near} opacity=".25" />
      <path d="M0 218h400v22H0Z" fill={k.near} />
      <path d="M124 116h152l-18 106H142Z" fill={k.mid} />
      <path d="M220 116h56l-18 106h-38Z" fill={k.near} opacity=".3" />
      <path d="M108 98h184v20H108Z" fill={k.near} />
      <circle cx="200" cy="164" r="23" fill={k.lit} />
      <circle cx="200" cy="164" r="14" fill="none" stroke={k.mid} strokeWidth="4" />
      {[-42, 0, 42].map((x) => (
        <g key={x} transform={`translate(${200 + x} 98) rotate(${x / 3})`}>
          <path d="M-2.5 0v-34h5V0Z" fill={k.near} />
          <rect x="-11" y="-68" width="22" height="38" rx="11" fill={x ? k.near : k.lit} />
          <path d="M-11-50h22" stroke={k.mid} strokeWidth="5" />
        </g>
      ))}
    </>
  ),

  // --- Economy ------------------------------------------------------------------------
  factory: (k) => (
    <>
      <g fill={k.lit}>
        <circle cx="92" cy="44" r="18" />
        <circle cx="118" cy="30" r="24" />
        <circle cx="152" cy="22" r="28" />
        <circle cx="162" cy="62" r="14" />
        <circle cx="184" cy="52" r="20" />
      </g>
      <path d="M74 62h30l6 148H68ZM140 80h28l6 130h-40Z" fill={k.mid} />
      <path d="M74 80h31v12H73ZM140 96h29v11h-30Z" fill={k.lit} />
      <path d="M48 210V128l62 34v-34l62 34v-34l62 34v-34l62 34h62v48Z" fill={k.near} />
      <path d="M236 108h122v102H236Z" fill={k.far} />
      <path d="M226 98h142v13H226Z" fill={k.near} />
      {range(4).map((i) => (
        <path key={i} d={`M${250 + i * 26} 126h16v22h-16Z`} fill={k.lit} />
      ))}
      {range(5).map((i) => (
        <path key={i} d={`M${64 + i * 34} 178h20v16H${64 + i * 34}Z`} fill={k.mid} />
      ))}
      <path d="M278 168h38v42h-38Z" fill={k.near} />
      <path d="M0 208h400v32H0Z" fill={k.mid} />
    </>
  ),
  market: (k) => (
    <>
      <path d="M0 214h400v26H0Z" fill={k.near} />
      <path d="M76 88h10v128H76ZM314 88h10v128h-10Z" fill={k.near} />
      <path d="M86 92h228v60H86Z" fill={k.near} opacity=".45" />
      {range(6).map((i) => (
        <path
          key={i}
          d={`M${80 + i * 40} 34h40l${(i - 2) * 6} 58a20 16 0 0 1-${40 + 6} 0Z`}
          fill={i % 2 ? k.lit : k.mid}
        />
      ))}
      <path d="M58 152h284v64H58Z" fill={k.far} />
      <path d="M58 152h284v12H58ZM150 164h6v52h-6ZM244 164h6v52h-6Z" fill={k.near} />
      {[k.mid, k.lit, k.mid].map((c, b) =>
        range(5).map((i) => (
          <circle key={`${b}-${i}`} cx={(i < 3 ? 80 + i * 24 : 92 + (i - 3) * 24) + b * 96} cy={i < 3 ? 142 : 124} r="13" fill={c} />
        )),
      )}
    </>
  ),
  harvest: (k) => (
    <>
      <circle cx="200" cy="112" r="70" fill={k.lit} />
      <path d="M0 152c90-26 170-18 240-4s110 8 160-6v98H0Z" fill={k.mid} />
      <path d="M0 196c110-22 260-22 400 0v44H0Z" fill={k.near} />
      {[60, 106, 152, 200, 248, 294, 340].map((x, i) => (
        <g key={x} transform={`translate(${x} 234) scale(${i % 2 ? 1.15 : 0.95}) rotate(${(i - 3) * 3})`}>
          <path d="M-2 0v-118h4V0Z" fill={k.near} />
          {range(5).map((j) => (
            <g key={j} transform={`translate(0 ${-82 - j * 15})`} fill={i % 2 ? k.far : k.sky} stroke={k.near} strokeWidth="1.5">
              <path d="M0 8C-18 4-18-10-12-16-4-12 0-4 0 8ZM0 8C18 4 18-10 12-16 4-12 0-4 0 8Z" />
            </g>
          ))}
        </g>
      ))}
    </>
  ),

  // --- Science --------------------------------------------------------------------------
  microscope: (k) => (
    <>
      <circle cx="200" cy="116" r="110" fill={k.far} opacity=".6" />
      <path d="M0 214h400v26H0Z" fill={k.near} />
      <path d="M128 196h150v20H128Z" fill={k.mid} />
      <path d="M226 60c56 14 66 100 14 138h-34c62-28 56-92 8-112Z" fill={k.near} />
      <path d="M134 158h92v13h-92Z" fill={k.near} />
      <path d="M150 150h44v8h-44Z" fill={k.lit} />
      <g transform="translate(192 92) rotate(18)">
        <path d="M-17-62h34v88h-34Z" fill={k.lit} />
        <path d="M3-62h14v88H3Z" fill={k.far} />
        <path d="M-12-84h24v22h-24ZM-22-26h44v14h-44Z" fill={k.near} />
        <path d="M-10 26h20v24h-20Z" fill={k.mid} />
      </g>
      <circle cx="246" cy="132" r="13" fill={k.mid} />
      {[
        [66, 70, 18],
        [94, 106, 10],
        [52, 124, 8],
        [336, 74, 14],
        [320, 112, 8],
      ].map(([x, y, r]) => (
        <g key={x}>
          <circle cx={x} cy={y} r={r} fill={k.lit} />
          <circle cx={x} cy={y} r={r / 3} fill={k.mid} />
        </g>
      ))}
    </>
  ),
  chip: (k) => (
    <>
      <g fill="none" stroke={k.far} strokeWidth="7">
        {range(5).map((i) => (
          <path
            key={i}
            d={`M${148 + i * 26} 60V${30 - (i % 2) * 14}H${i < 2 ? 40 : i > 2 ? 360 : 200}V-10M${148 + i * 26} 180v${30 - (i % 2) * 14}H${i < 2 ? 60 : i > 2 ? 340 : 200}v60M140 ${68 + i * 26}H${70 - (i % 2) * 34}V${i < 2 ? 40 : 200}H-10M260 ${68 + i * 26}h${70 + (i % 2) * 34}V${i < 2 ? 40 : 200}h90`}
          />
        ))}
      </g>
      <g fill={k.lit}>
        {range(5).map((i) => (
          <path
            key={i}
            d={`M${142 + i * 26} 40h12v160h-12ZM120 ${62 + i * 26}h160v12H120Z`}
          />
        ))}
      </g>
      <rect x="134" y="54" width="132" height="132" rx="8" fill={k.near} />
      <rect x="158" y="78" width="84" height="84" fill={k.mid} />
      <path d="M200 78h42v84h-42Z" fill={k.near} opacity=".3" />
      <path d="M176 104h48M176 120h32M176 136h40" stroke={k.lit} strokeWidth="6" />
      <circle cx="148" cy="68" r="5" fill={k.lit} />
    </>
  ),
  satellite: (k) => (
    <>
      <g fill={k.lit}>
        {range(16).map((i) => (
          <circle key={i} cx={(i * 97) % 400} cy={(i * 53) % 150} r={i % 4 ? 1.6 : 3} />
        ))}
      </g>
      <circle cx="200" cy="420" r="240" fill={k.mid} />
      <path d="M60 225c40-26 100-40 150-42 10 12-30 22-18 34 20 8 60-12 84 0 10 8-6 18-20 24H50Z" fill={k.far} />
      <g transform="translate(200 96) rotate(-16)">
        <path d="M-150-5h300V5h-300Z" fill={k.near} />
        {[-150, 60].map((x) => (
          <g key={x}>
            <path d={`M${x}-32h90v64h-90Z`} fill={k.far} />
            <path
              d={`M${x}-32h90v64h-90ZM${x + 30}-32v64M${x + 60}-32v64M${x} 0h90`}
              fill="none"
              stroke={k.near}
              strokeWidth="4"
            />
          </g>
        ))}
        <path d="M-32-40h64v80h-64Z" fill={k.lit} />
        <path d="M8-40h24v80H8Z" fill={k.far} />
        <path d="M-32-10h64v14h-64Z" fill={k.mid} />
        <path d="M-30 46a30 26 0 0 0 60 0Z" fill={k.near} />
        <path d="M-2 60h4v22h-4Z" fill={k.near} />
        <circle cy="84" r="6" fill={k.lit} />
      </g>
    </>
  ),

  // --- Environment -----------------------------------------------------------------------
  turbines: (k) => (
    <>
      <circle cx="104" cy="90" r="40" fill={k.lit} />
      <path d="M0 180c80-40 160-30 230-12s120 0 170-22v94H0Z" fill={k.far} />
      {[
        [200, 92, 1.1, 10],
        [308, 108, 0.8, 50],
        [72, 128, 0.62, 80],
      ].map(([x, y, s, a]) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
          <path d="M-4 0h8l5 124H-9Z" fill={k.near} />
          {range(3).map((i) => (
            <path key={i} d="M-5 0C-12-30-6-64 0-82 8-60 8-28 5 0Z" fill={k.lit} stroke={k.near} strokeWidth="2" transform={`rotate(${a + i * 120})`} />
          ))}
          <circle r="8" fill={k.mid} />
        </g>
      ))}
      <path d="M0 210c120-24 280-24 400 0v30H0Z" fill={k.mid} />
      {range(4).map((i) => (
        <g key={i} transform={`translate(${34 + i * 88} 190)`}>
          <path d="M14 0h62L62 36H0Z" fill={k.near} />
          <path d="M34 0 21 36M55 0 42 36M7 18h62" stroke={k.lit} strokeWidth="2" />
        </g>
      ))}
    </>
  ),
  wetland: (k) => (
    <>
      <circle cx="286" cy="92" r="46" fill={k.lit} />
      <path d="M0 142c60-20 120-16 180-6s140 8 220-8v112H0Z" fill={k.far} />
      <path d="M0 164h400v76H0Z" fill={k.mid} />
      <path d="M230 178h116v5H230ZM252 194h76v5h-76ZM40 204h90v5H40Z" fill={k.lit} />
      <path d="M176 152v56M196 152l2 56M170 208h16M192 208h16" stroke={k.near} strokeWidth="5" />
      <path d="M116 138c22-34 66-40 100-22 4 26-12 44-44 44-24 0-42-8-56-22Z" fill={k.lit} />
      <path d="M116 138c30-16 62-12 78 4-6 12-14 18-24 18-24 0-40-8-54-22Z" fill={k.near} />
      <path d="M204 130c26-16 6-38 10-58 2-18 22-24 34-14" fill="none" stroke={k.lit} strokeWidth="13" strokeLinecap="round" />
      <path d="m246 50 48 16-44 6Z" fill={k.near} />
      <circle cx="244" cy="58" r="3.5" fill={k.near} />
      {[24, 46, 70, 344, 366, 388].map((x, i) => (
        <g key={x}>
          <path d={`M${x} 240C${x - 4} 190 ${x} 150 ${x + (i % 2 ? 8 : -6)} ${96 + (i % 3) * 18}`} fill="none" stroke={k.near} strokeWidth="5" />
          <ellipse cx={x + (i % 2 ? 8 : -6)} cy={96 + (i % 3) * 18} rx="6" ry="20" fill={k.near} />
        </g>
      ))}
    </>
  ),
  sapling: (k) => (
    <>
      <circle cx="200" cy="104" r="98" fill={k.lit} opacity=".85" />
      <path d="M0 194c60-20 120-28 200-28s140 8 200 28v46H0Z" fill={k.mid} />
      <path d="M130 188c20-26 120-26 140 0 8 14-148 14-140 0Z" fill={k.near} />
      <path d="M200 186c-4-40 4-80-2-128" fill="none" stroke={k.near} strokeWidth="8" strokeLinecap="round" />
      <path d="M200 128c-18-48-62-58-104-46 14 42 60 62 104 46Z" fill={k.mid} />
      <path d="M200 128c-30-24-64-38-104-46 34-2 80 8 104 46Z" fill={k.near} opacity=".4" />
      <path d="M200 106c14-50 56-64 104-54-10 44-56 70-104 54Z" fill={k.far} />
      <path d="M200 106c30-26 64-42 104-54-10 44-56 70-104 54Z" fill={k.near} opacity=".35" />
      <path d="M198 64c-18-14-20-36-6-54 18 12 22 36 6 54Z" fill={k.mid} />
      <path d="M40 216h60M300 212h70M150 222h80" stroke={k.near} strokeWidth="5" strokeLinecap="round" />
    </>
  ),

  // --- Society -----------------------------------------------------------------------------
  school: (k) => (
    <>
      <circle cx="72" cy="66" r="32" fill={k.lit} />
      <path d="M0 208h400v32H0Z" fill={k.near} />
      <path d="M50 112h300v98H50Z" fill={k.far} />
      <path d="M40 100h320v14H40Z" fill={k.near} />
      <path d="M148 88h104v122H148Z" fill={k.lit} />
      <path d="m134 90 66-48 66 48Z" fill={k.mid} />
      <path d="M198 8h4v38h-4Z" fill={k.near} />
      <path d="M202 9h34l-8 9 8 9h-34Z" fill={k.mid} />
      <circle cx="200" cy="112" r="15" fill={k.near} />
      <path d="M200 103v9h8" fill="none" stroke={k.lit} strokeWidth="3" />
      <path d="M178 210v-46a22 22 0 0 1 44 0v46Z" fill={k.mid} />
      {[66, 106, 264, 304].map((x) => (
        <g key={x}>
          <path d={`M${x} 136h30v36h-30Z`} fill={k.lit} />
          <path d={`M${x + 15} 136v36M${x} 154h30`} stroke={k.near} strokeWidth="3" />
        </g>
      ))}
    </>
  ),
  clinic: (k) => (
    <>
      <path d="M0 204h400v36H0Z" fill={k.near} />
      <path d="M70 60h150v146H70Z" fill={k.far} />
      <path d="M62 50h166v13H62Z" fill={k.near} />
      <circle cx="145" cy="96" r="24" fill={k.lit} />
      <path d="M140 80h10v11h11v10h-11v11h-10v-11h-11V91h11Z" fill={k.near} />
      {[84, 122, 160, 190].map((x) => (
        <path key={x} d={`M${x} 134h20v22h-20ZM${x} 170h20v22h-20Z`} fill={k.lit} />
      ))}
      <path d="M196 118h104c26 0 34 22 52 34 16 4 20 12 20 24v22H196Z" fill={k.lit} />
      <path d="M196 170h176v14H196Z" fill={k.mid} />
      <path d="M304 128c14 2 20 14 30 26h-30Z" fill={k.near} />
      <path d="M240 128h12v11h11v12h-11v11h-12v-11h-11v-12h11Z" fill={k.near} />
      <path d="M272 106h22v12h-22Z" fill={k.mid} />
      {[232, 334].map((x) => (
        <g key={x}>
          <circle cx={x} cy="200" r="20" fill={k.near} />
          <circle cx={x} cy="200" r="9" fill={k.far} />
        </g>
      ))}
    </>
  ),
  village: (k) => (
    <>
      <circle cx="206" cy="76" r="44" fill={k.lit} />
      <path d="M0 160c110-34 280-32 400 0v80H0Z" fill={k.far} />
      <path d="M0 204c110-18 280-18 400 0v36H0Z" fill={k.mid} />
      {[
        [94, 1, k.lit],
        [300, 1.12, k.lit],
        [196, 0.78, k.sky],
      ].map(([x, s, wall]) => (
        <g key={x} transform={`translate(${x} 208) scale(${s})`}>
          <path d="M-50-62H50V0H-50Z" fill={String(wall)} />
          <path d="M18-62h32V0H18Z" fill={k.near} opacity=".25" />
          <path d="M-72-54-34-112h68L72-54Z" fill={k.near} />
          <path d="M-40-100h80M-50-84H50M-60-68H60" stroke={k.mid} strokeWidth="3" />
          <path d="M-14 0v-40h28V0ZM-42-44h16v16h-16Z" fill={k.mid} />
        </g>
      ))}
      <path d="M366 214c2-50-2-90 4-124" fill="none" stroke={k.near} strokeWidth="9" />
      <circle cx="372" cy="84" r="34" fill={k.near} />
      <circle cx="344" cy="104" r="22" fill={k.near} />
    </>
  ),

  // --- Security -------------------------------------------------------------------------------
  radar: (k) => (
    <>
      <g fill="none" stroke={k.lit} strokeWidth="7" strokeLinecap="round">
        {[46, 74, 102].map((r) => (
          <path key={r} d={`M${246 + r * 0.2} ${84 - r}a${r} ${r} 0 0 1 ${r * 0.8} ${r * 0.8}`} />
        ))}
      </g>
      <path d="M0 188c90-24 290-24 400 0v52H0Z" fill={k.mid} />
      <path d="M164 128h44l26 82h-96Z" fill={k.near} />
      <path d="M152 176h68M160 150h52" stroke={k.far} strokeWidth="5" />
      <g transform="translate(196 96) rotate(-42)">
        <path d="M-84 0a84 70 0 0 0 168 0Z" fill={k.lit} />
        <path d="M10 0h74a84 70 0 0 1-62 66Z" fill={k.far} />
        <ellipse rx="84" ry="17" fill={k.mid} />
        <path d="M-50 4 0-58 50 4" fill="none" stroke={k.near} strokeWidth="5" />
        <circle cy="-60" r="10" fill={k.near} />
      </g>
      <path d="M0 214h400v26H0Z" fill={k.near} />
    </>
  ),
  jet: (k) => (
    <>
      <circle cx="310" cy="70" r="40" fill={k.lit} opacity=".9" />
      {[0, 1].map((i) => (
        <path key={i} d={`M${-20 + i * 40} ${250}L${150 + i * 22} ${152 + i * 10}`} stroke={k.lit} strokeWidth="13" strokeLinecap="round" opacity=".7" />
      ))}
      <g transform="translate(206 112) rotate(58)">
        <path d="M0-126c12 26 18 60 18 104L82 40v22L18 46v30l28 26v14L0 104l-46 12v-14l28-26V46l-64 16V40l64-62c0-44 6-78 18-104Z" fill={k.near} />
        <path d="M0-126c12 26 18 60 18 104L82 40v22L18 46v30l28 26v14L0 104Z" fill={k.mid} />
        <path d="M0-82c8 12 9 30 8 46H-8c-1-16 0-34 8-46Z" fill={k.lit} />
        <circle cx="50" cy="38" r="8" fill={k.lit} />
        <circle cx="-50" cy="38" r="8" fill={k.lit} />
      </g>
      <path d="M0 240v-20c30-20 64-12 74 4 22-14 46-6 52 16ZM270 240c8-24 40-30 56-12 18-18 54-14 74 2v10Z" fill={k.far} />
    </>
  ),
  patrol: (k) => (
    <>
      <path d="M0 160h400v80H0Z" fill={k.far} />
      <path d="m214 60 190-46v76Z" fill={k.lit} opacity=".55" />
      <path d="M196 22h6v64h-6ZM172 38h54v6h-54Z" fill={k.near} />
      <circle cx="206" cy="60" r="9" fill={k.lit} />
      <path d="M150 84h96l14 42H140Z" fill={k.lit} />
      <path d="M160 94h80l5 14h-90Z" fill={k.near} />
      <path d="M100 124h186v30H100Z" fill={k.mid} />
      <path d="M282 118h26v8h52v7h-52v21h-26Z" fill={k.near} />
      <path d="M36 152h340c-16 30-32 44-50 54H70c-18-12-30-30-34-54Z" fill={k.near} />
      <path d="m262 152 24 54h22l-22-54ZM296 152l22 54h8l8-6-18-48Z" fill={k.mid} />
      <path d="M0 202q25-15 50 0t50 0 50 0 50 0 50 0 50 0 50 0 50 0v38H0Z" fill={k.lit} opacity=".8" />
      <path d="M0 222q25-13 50 0t50 0 50 0 50 0 50 0 50 0 50 0 50 0v18H0Z" fill={k.mid} />
    </>
  ),

  // --- Ethics ---------------------------------------------------------------------------------
  compass: (k) => (
    <>
      <circle cx="200" cy="124" r="108" fill={k.near} />
      <circle cx="200" cy="124" r="94" fill={k.lit} />
      <path d="M200 30a94 94 0 0 1 0 188Z" fill={k.far} opacity=".5" />
      {range(12).map((i) => (
        <path key={i} d={i % 3 ? 'M-2-88h4v10h-4Z' : 'M-4-88h8v18h-8Z'} fill={k.near} transform={`translate(200 124) rotate(${i * 30})`} />
      ))}
      <g transform="translate(200 124) rotate(34)">
        <path d="M0-76 17 0h-34Z" fill={k.mid} />
        <path d="M0-76 17 0H0Z" fill={k.near} opacity=".35" />
        <path d="M0 76 17 0h-34Z" fill={k.near} />
      </g>
      <circle cx="200" cy="124" r="10" fill={k.lit} stroke={k.near} strokeWidth="4" />
    </>
  ),
  crossroads: (k) => (
    <>
      <circle cx="96" cy="76" r="36" fill={k.lit} />
      <path d="M0 148c130-22 270-22 400 0v92H0Z" fill={k.far} />
      <path d="M150 240c20-40 10-66-70-100h22c70 26 92 44 98 60 8-18 30-36 98-60h22c-80 34-90 60-70 100Z" fill={k.lit} />
      <path d="M194 26h14v190h-14Z" fill={k.near} />
      <path d="M204 38h104l24 20-24 20H204Z" fill={k.mid} />
      <path d="M198 86H98L74 106l24 20h100Z" fill={k.near} />
      <path d="M222 54h70v7h-70ZM114 102h68v7h-68Z" fill={k.lit} />
      <path d="M172 220c8-14 50-14 58 0Z" fill={k.near} />
    </>
  ),
  lamp: (k) => (
    <>
      <circle cx="200" cy="96" r="104" fill={k.far} opacity=".5" />
      <circle cx="200" cy="96" r="66" fill={k.lit} opacity=".75" />
      <path d="M200 22c34 42 40 76 0 104-40-28-34-62 0-104Z" fill={k.mid} />
      <path d="M200 66c16 22 18 42 0 58-18-16-16-36 0-58Z" fill={k.lit} />
      <path d="M88 124c60 20 164 20 224 0-8 50-52 76-112 76S96 174 88 124Z" fill={k.near} />
      <path d="M200 140c44 0 84-6 112-16-8 50-52 76-112 76Z" fill={k.mid} />
      <path d="M0 208h400v32H0Z" fill={k.near} />
      <path d="M162 196h76l12 16H150Z" fill={k.near} />
      {range(5).map((i) => (
        <circle key={i} cx={136 + i * 32} cy={158 + (i === 2 ? 8 : i % 2 ? 5 : 0)} r="6" fill={k.lit} />
      ))}
    </>
  ),
};
