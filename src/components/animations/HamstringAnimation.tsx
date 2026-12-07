import React from 'react';
import type { ContractionMode, Lang, LayerState, TissueAnimationProps } from '../../types/anatomy';
import {
  fascicleLines,
  getContractionLevel,
  getTensionIntensity,
  lerp,
  muscleBellyPath,
  rotatePoint,
  tensionColor,
} from '../../utils/kinematics';

interface PosteriorViewProps {
  svgRef: React.Ref<SVGSVGElement>;
  phase: number;
  mode: ContractionMode;
  layers: LayerState;
  lang: Lang;
  compact: boolean;
}

function HamstringPosteriorView({
  svgRef,
  phase,
  mode,
  layers,
  lang,
  compact,
}: PosteriorViewProps) {
  const contraction = getContractionLevel(phase, mode);
  const tension = getTensionIntensity(phase, mode);
  const showLabels = layers.labels && !compact;
  const kneeFlexDeg = Math.round(lerp(10, 115, contraction));

  // Posterior Right Thigh Coronal Anatomy (Left side = LATERAL, Right side = MEDIAL)
  const ischialTuberosity = { x: 330, y: 112 };
  const lineaAsperaLat = { x: 284, y: 204 };
  const liftY = contraction * 18; // Lower leg & distal tendons draw upward toward ischium
  const kneeJointY = 304 - liftY * 0.45;
  const fibularHead = { x: 256, y: kneeJointY + 18 };
  const tibialMedCondylePost = { x: 334, y: kneeJointY + 6 };
  const pesAnserinus = { x: 338, y: kneeJointY + 34 };

  const muscleFill = tensionColor(tension);
  const superficialOpacity = layers.deepLayer ? 0.3 : 0.94;

  // 1. Semimembranosus (Deep medial belly: Ischial tuberosity -> Medial tibial condyle posterior)
  const smOrigin = { x: ischialTuberosity.x + 5, y: ischialTuberosity.y + 4 };
  const smBellyEnd = { x: 342, y: kneeJointY - 26 };
  const smPath = muscleBellyPath(smOrigin, smBellyEnd, contraction * 0.92, 24, 6);
  const smFascicles = fascicleLines(smOrigin, smBellyEnd, contraction * 0.92, 22, 4, 6);

  // 2. Semitendinosus (Superficial medial strap: Ischial tuberosity -> Pes anserinus cord tendon)
  const stOrigin = { x: ischialTuberosity.x - 1, y: ischialTuberosity.y + 3 };
  const stBellyEnd = { x: 326, y: 240 - liftY * 0.65 };
  const stPath = muscleBellyPath(stOrigin, stBellyEnd, contraction, 20, 4);
  const stFascicles = fascicleLines(stOrigin, stBellyEnd, contraction, 18, 4, 4);

  // 3. Biceps Femoris Long Head (Superficial lateral: Ischial tuberosity -> Fibular head)
  const bflOrigin = { x: ischialTuberosity.x - 10, y: ischialTuberosity.y + 2 };
  const bflBellyEnd = { x: 274, y: 258 - liftY * 0.7 };
  const bflPath = muscleBellyPath(bflOrigin, bflBellyEnd, contraction, 23, -6);
  const bflFascicles = fascicleLines(bflOrigin, bflBellyEnd, contraction, 21, 5, -6);

  // 4. Biceps Femoris Short Head (Lateral deep: Linea aspera -> Fibular head)
  const bfsBellyEnd = { x: 266, y: 282 - liftY * 0.55 };
  const bfsPath = muscleBellyPath(lineaAsperaLat, bfsBellyEnd, contraction * 0.88, 16, -5);
  const bfsFascicles = fascicleLines(lineaAsperaLat, bfsBellyEnd, contraction * 0.88, 14, 3, -5);

  const vecLen = 36 + tension * 22;

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 600 480"
      className="w-full h-full select-none"
      role="img"
      aria-label={
        lang === 'zh'
          ? '腘绳肌后正面直视图：股二头肌、半腱肌与半膜肌起止点'
          : 'Posterior coronal view of the hamstrings: biceps femoris, semitendinosus, and semimembranosus'
      }
    >
      <defs>
        <linearGradient id="hamc-bone-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f8f4ee" />
          <stop offset="60%" stopColor="#ede4d7" />
          <stop offset="100%" stopColor="#dcd0bf" />
        </linearGradient>
        <linearGradient id="hamc-deep-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#9d3e3e" />
          <stop offset="100%" stopColor="#7b2b2b" />
        </linearGradient>
        <marker id="hamc-arrow-crimson" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#bb4d4d" />
        </marker>
        <marker id="hamc-arrow-blue" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#2e66b8" />
        </marker>
      </defs>

      {/* Top Orientation Badges & View Status Pill */}
      <g pointerEvents="none">
        <rect x="16" y="14" width="122" height="22" rx="11" fill="#F8F7F6" stroke="#E4DDD6" />
        <text x="77" y="28.5" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#5E5853">
          {lang === 'zh' ? '外侧 · LATERAL' : 'LATERAL (RIGHT)'}
        </text>

        <rect x="206" y="14" width="188" height="22" rx="11" fill="#FFFFFF" stroke="#E4DDD6" />
        <text x="300" y="28.5" textAnchor="middle" fontSize="10" fontWeight="700" fill="#211D1B">
          {lang === 'zh' ? `后正面直视图 · 屈膝 ${kneeFlexDeg}°` : `Posterior View · Flexion ${kneeFlexDeg}°`}
        </text>

        <rect x="462" y="14" width="122" height="22" rx="11" fill="#F8F7F6" stroke="#E4DDD6" />
        <text x="523" y="28.5" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#5E5853">
          {lang === 'zh' ? '内侧 · MEDIAL' : 'MEDIAL (MIDLINE)'}
        </text>
      </g>

      {/* ONION SKIN: Unshortened lower-leg reference */}
      {layers.onionSkin && (
        <g opacity="0.18" pointerEvents="none">
          <rect x="278" y="302" width="44" height="128" rx="10" fill="none" stroke="#8e8781" strokeWidth="2" strokeDasharray="5 4" />
          <line x1="256" y1="322" x2="256" y2="432" stroke="#8e8781" strokeWidth="7" strokeLinecap="round" strokeDasharray="5 4" />
        </g>
      )}

      {/* OSTEOLOGY: Posterior Pelvis (Right Innominate), Femur, Tibia & Fibula */}
      <g id="hamc-skeleton">
        {/* Right Iliac Wing & Sacral Rim + Ischial Tuberosity */}
        <path
          d="M 244 62 C 266 44, 326 42, 356 64 C 368 78, 360 112, 342 122 C 324 128, 304 120, 294 110 C 276 122, 246 112, 244 62 Z"
          fill="url(#hamc-bone-grad)"
          stroke="#5e5853"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        {/* Femoral Neck, Greater Trochanter & Posterior Shaft + Linea Aspera */}
        <path
          d={`M 272 102 C 254 96, 238 112, 240 132 L 266 144 L 274 ${(kneeJointY - 22).toFixed(1)} C 268 ${(kneeJointY - 4).toFixed(1)}, 276 ${(kneeJointY + 6).toFixed(1)}, 292 ${(kneeJointY + 4).toFixed(1)} Q 300 ${(kneeJointY - 6).toFixed(1)} 308 ${(kneeJointY + 4).toFixed(1)} C 324 ${(kneeJointY + 6).toFixed(1)}, 332 ${(kneeJointY - 4).toFixed(1)}, 324 ${(kneeJointY - 22).toFixed(1)} L 304 130 Z`}
          fill="url(#hamc-bone-grad)"
          stroke="#5e5853"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        {/* Linea aspera posterior crest */}
        <line x1="286" y1="158" x2="294" y2={(kneeJointY - 38).toFixed(1)} stroke="#b5ada3" strokeWidth="2.4" strokeLinecap="round" />

        {/* Posterior Tibia (Medial-Central) */}
        <path
          d={`M 274 ${(kneeJointY + 8).toFixed(1)} L 332 ${(kneeJointY + 8).toFixed(1)} L 324 440 L 284 440 Z`}
          fill="url(#hamc-bone-grad)"
          stroke="#5e5853"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        {/* Lateral Fibula & Fibular Head */}
        <path
          d={`M 248 ${(fibularHead.y - 4).toFixed(1)} C 254 ${(fibularHead.y - 12).toFixed(1)}, 266 ${(fibularHead.y - 8).toFixed(1)}, 266 ${(fibularHead.y + 8).toFixed(1)} L 264 438 L 250 438 Z`}
          fill="#eae0d2"
          stroke="#5e5853"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </g>

      {/* DEEP LAYER: Semimembranosus (highlighted) + Sciatic / Tibial / Fibular Nerves */}
      <g opacity={layers.deepLayer ? 1 : 0.72}>
        <path d={smPath} fill="url(#hamc-deep-grad)" stroke="#5b1e1e" strokeWidth={layers.deepLayer ? 1.6 : 1.1} />
        {smFascicles.map((d, i) => (
          <path key={`sm-${i}`} d={d} fill="none" stroke="#ffd8d8" strokeWidth="1" strokeOpacity="0.45" />
        ))}
        {/* Semimembranosus short broad tendon to posterior medial tibial condyle */}
        <path
          d={`M ${smBellyEnd.x} ${smBellyEnd.y} L ${tibialMedCondylePost.x} ${tibialMedCondylePost.y}`}
          stroke="#efe3cf"
          strokeWidth="6.5"
          strokeLinecap="round"
        />
      </g>

      {layers.deepLayer && (
        <g id="hamc-nerves" pointerEvents="none">
          {/* Sciatic Nerve -> Tibial & Common Fibular bifurcation */}
          <path d="M 308 112 Q 302 192 298 258" fill="none" stroke="#e2b44f" strokeWidth="4.2" strokeLinecap="round" />
          <path d={`M 298 258 Q 302 316 304 426`} fill="none" stroke="#e2b44f" strokeWidth="2.8" strokeDasharray="5 3" strokeLinecap="round" />
          <path d={`M 298 258 Q ${(fibularHead.x + 12).toFixed(1)} ${(fibularHead.y - 4).toFixed(1)} 256 418`} fill="none" stroke="#e2b44f" strokeWidth="2.4" strokeDasharray="5 3" strokeLinecap="round" />
        </g>
      )}

      {/* SUPERFICIAL MUSCLES: Biceps Femoris (L+S, Lateral) & Semitendinosus (Medial) */}
      <g id="hamc-muscles" opacity={superficialOpacity}>
        {/* Semitendinosus */}
        <path d={stPath} fill={muscleFill} stroke="#6d2929" strokeWidth="1.25" />
        {stFascicles.map((d, i) => (
          <path key={`st-${i}`} d={d} fill="none" stroke="#ffd5d5" strokeWidth="1" strokeOpacity="0.52" />
        ))}
        {/* Long cord-like tendon curving around medial tibial condyle to Pes Anserinus */}
        <path
          d={`M ${stBellyEnd.x} ${stBellyEnd.y} Q 344 ${(kneeJointY + 6).toFixed(1)} ${pesAnserinus.x} ${pesAnserinus.y}`}
          fill="none"
          stroke="#f3eadb"
          strokeWidth="4.8"
          strokeLinecap="round"
        />
        <path
          d={`M ${stBellyEnd.x} ${stBellyEnd.y} Q 344 ${(kneeJointY + 6).toFixed(1)} ${pesAnserinus.x} ${pesAnserinus.y}`}
          fill="none"
          stroke="#bfaf95"
          strokeWidth="1.1"
          strokeLinecap="round"
        />

        {/* Biceps Femoris Short Head */}
        <path d={bfsPath} fill="#ad4646" stroke="#6d2929" strokeWidth="1.15" />
        {bfsFascicles.map((d, i) => (
          <path key={`bfs-${i}`} d={d} fill="none" stroke="#ffd5d5" strokeWidth="0.95" strokeOpacity="0.48" />
        ))}

        {/* Biceps Femoris Long Head */}
        <path d={bflPath} fill={muscleFill} stroke="#6d2929" strokeWidth="1.3" />
        {bflFascicles.map((d, i) => (
          <path key={`bfl-${i}`} d={d} fill="none" stroke="#ffd5d5" strokeWidth="1.05" strokeOpacity="0.56" />
        ))}
        {/* Lateral conjoint biceps tendon to Fibular Head */}
        <path
          d={`M ${bflBellyEnd.x} ${bflBellyEnd.y} L ${fibularHead.x} ${fibularHead.y}`}
          fill="none"
          stroke="#f3eadb"
          strokeWidth="5.8"
          strokeLinecap="round"
        />
        <path
          d={`M ${bflBellyEnd.x} ${bflBellyEnd.y} L ${fibularHead.x} ${fibularHead.y}`}
          fill="none"
          stroke="#bfaf95"
          strokeWidth="1.1"
          strokeLinecap="round"
        />
      </g>

      {/* ORIGIN & INSERTION MARKERS */}
      {layers.originInsertion && (
        <g pointerEvents="none">
          {/* Origins (#2E66B8) */}
          <circle cx={ischialTuberosity.x} cy={ischialTuberosity.y} r="6.5" fill="#2e66b8" stroke="#ffffff" strokeWidth="1.8" />
          <line x1={lineaAsperaLat.x - 1} y1={lineaAsperaLat.y - 10} x2={lineaAsperaLat.x + 1} y2={lineaAsperaLat.y + 12} stroke="#2e66b8" strokeWidth="5.5" strokeLinecap="round" />
          {/* Insertions (#2E8B57) */}
          <circle cx={fibularHead.x} cy={fibularHead.y} r="5.8" fill="#2e8b57" stroke="#ffffff" strokeWidth="1.8" />
          <circle cx={tibialMedCondylePost.x} cy={tibialMedCondylePost.y} r="5" fill="#2e8b57" stroke="#ffffff" strokeWidth="1.5" />
          <circle cx={pesAnserinus.x} cy={pesAnserinus.y} r="5.5" fill="#2e8b57" stroke="#ffffff" strokeWidth="1.6" />
        </g>
      )}

      {/* FORCE VECTORS */}
      {layers.vectors && (
        <g pointerEvents="none">
          {/* Lateral pull toward Ischium */}
          <line
            x1={fibularHead.x}
            y1={fibularHead.y}
            x2={fibularHead.x + 12}
            y2={fibularHead.y - vecLen}
            stroke="#bb4d4d"
            strokeWidth="2.8"
            markerEnd="url(#hamc-arrow-crimson)"
          />
          {/* Medial pull toward Ischium */}
          <line
            x1={pesAnserinus.x}
            y1={pesAnserinus.y}
            x2={pesAnserinus.x - 6}
            y2={pesAnserinus.y - vecLen}
            stroke="#2e66b8"
            strokeWidth="2.6"
            markerEnd="url(#hamc-arrow-blue)"
          />
        </g>
      )}

      {/* SIMPLIFIED FORM */}
      {layers.simplifiedForm && (
        <g pointerEvents="none">
          <polyline
            points={`${fibularHead.x},${fibularHead.y} ${ischialTuberosity.x},${ischialTuberosity.y} ${pesAnserinus.x},${pesAnserinus.y}`}
            fill="#BB4D4D"
            fillOpacity="0.08"
            stroke="#211D1B"
            strokeWidth="2"
            strokeDasharray="5 3"
          />
          <rect x="184" y="426" width="232" height="32" rx="8" fill="#1F1B18" fillOpacity="0.9" />
          <text x="300" y="446" textAnchor="middle" fontSize="10" fontWeight="700" fill="#F6F1E9">
            {lang === 'zh'
              ? '倒「V」字双缆索：外旋胫骨 vs 内旋胫骨平衡'
              : 'Inverted-V Balance: Lateral vs Medial Cables'}
          </text>
        </g>
      )}

      {/* NON-OVERLAPPING BILINGUAL LABELS */}
      {showLabels && (
        <g fontSize="10.2" fontWeight="600" fill="#211d1b" pointerEvents="none">
          {/* Left Side: Lateral Biceps Femoris + Short Head + Fibular Head */}
          <line x1="278" y1="184" x2="188" y2="112" stroke="#8e8781" strokeWidth="1" />
          <rect x="16" y="94" width="172" height="36" rx="6" fill="#ffffff" fillOpacity="0.95" stroke="#e7e1dd" />
          <text x="24" y="109" fill="#bb4d4d">
            {lang === 'zh' ? '股二头肌长头 (外侧)' : 'Biceps Femoris Long Head'}
          </text>
          <text x="24" y="123" fontSize="9.2" fill="#5e5853">
            {lang === 'zh' ? '起: 坐骨结节 → 外侧下行' : 'O: Ischial Tuberosity'}
          </text>

          <line x1={lineaAsperaLat.x - 4} y1={lineaAsperaLat.y} x2="188" y2="204" stroke="#8e8781" strokeWidth="1" />
          <rect x="16" y="186" width="172" height="36" rx="6" fill="#ffffff" fillOpacity="0.95" stroke="#e7e1dd" />
          <text x="24" y="201" fill="#bb4d4d">
            {lang === 'zh' ? '股二头肌短头 (深外侧)' : 'Biceps Femoris Short Head'}
          </text>
          <text x="24" y="215" fontSize="9.2" fill="#2e66b8">
            {lang === 'zh' ? '起: 股骨粗线外侧唇' : 'O: Linea Aspera (Lat. Lip)'}
          </text>

          <line x1={fibularHead.x - 4} y1={fibularHead.y} x2="188" y2="322" stroke="#2e8b57" strokeWidth="1" />
          <rect x="16" y="304" width="172" height="36" rx="6" fill="#ffffff" fillOpacity="0.95" stroke="#2e8b57" />
          <circle cx="26" cy="316" r="3.2" fill="#2e8b57" />
          <text x="34" y="320" fill="#211d1b">
            {lang === 'zh' ? '腓骨头 (股二头肌总止点)' : 'Fibular Head (BF Insertion)'}
          </text>
          <text x="24" y="333" fontSize="9.2" fill="#5e5853">
            {lang === 'zh' ? '止: 腓骨头外侧 · 屈膝+外旋' : 'I: Head of Fibula'}
          </text>

          {/* Right Side: Medial Ischial Tuberosity + Semitendinosus + Semimembranosus + Pes Anserinus */}
          <line x1={ischialTuberosity.x + 6} y1={ischialTuberosity.y - 2} x2="410" y2="96" stroke="#2e66b8" strokeWidth="1" />
          <rect x="410" y="78" width="174" height="36" rx="6" fill="#ffffff" fillOpacity="0.95" stroke="#2e66b8" />
          <circle cx="420" cy="90" r="3.2" fill="#2e66b8" />
          <text x="428" y="94" fill="#211d1b">
            {lang === 'zh' ? '坐骨结节 (三肌共同起点)' : 'Ischial Tuberosity (Origin)'}
          </text>
          <text x="418" y="107" fontSize="9.2" fill="#5e5853">
            {lang === 'zh' ? '股二长头 / 半腱 / 半膜起点' : 'BF Long / SemiT / SemiM'}
          </text>

          <line x1="334" y1="196" x2="410" y2="180" stroke="#8e8781" strokeWidth="1" />
          <rect x="410" y="162" width="174" height="36" rx="6" fill="#ffffff" fillOpacity="0.95" stroke="#e7e1dd" />
          <text x="418" y="177" fill="#bb4d4d">
            {lang === 'zh' ? '半腱肌 (浅层内侧)' : 'Semitendinosus'}
          </text>
          <text x="418" y="191" fontSize="9.2" fill="#5e5853">
            {lang === 'zh' ? '细长肌腱下行绕向内前' : 'Cord Tendon → Pes Anserinus'}
          </text>

          <line x1="346" y1="264" x2="410" y2="256" stroke="#8e8781" strokeWidth="1" />
          <rect x="410" y="238" width="174" height="36" rx="6" fill="#ffffff" fillOpacity="0.95" stroke="#e7e1dd" />
          <text x="418" y="253" fill="#8f2d2d">
            {lang === 'zh' ? '半膜肌 (深层宽腹)' : 'Semimembranosus (Deep)'}
          </text>
          <text x="418" y="267" fontSize="9.2" fill="#2e8b57">
            {lang === 'zh' ? '止: 胫骨内侧髁后面' : 'I: Post. Medial Tibial Condyle'}
          </text>

          <line x1={pesAnserinus.x + 4} y1={pesAnserinus.y} x2="410" y2="338" stroke="#2e8b57" strokeWidth="1" />
          <rect x="410" y="320" width="174" height="36" rx="6" fill="#ffffff" fillOpacity="0.95" stroke="#2e8b57" />
          <circle cx="420" cy="332" r="3.2" fill="#2e8b57" />
          <text x="428" y="336" fill="#211d1b">
            {lang === 'zh' ? '鹅足 · 胫骨内侧止点' : 'Pes Anserinus (SemiT I.)'}
          </text>
          <text x="418" y="349" fontSize="9.2" fill="#5e5853">
            {lang === 'zh' ? '止: 胫骨近端内侧 (屈+内旋)' : 'I: Prox. Medial Tibia'}
          </text>

          {layers.deepLayer && (
            <g>
              <line x1="298" y1="258" x2="188" y2="392" stroke="#c99a49" strokeWidth="1" />
              <rect x="16" y="374" width="172" height="36" rx="6" fill="#fffdf8" fillOpacity="0.96" stroke="#c99a49" />
              <text x="24" y="389" fill="#8f6b18">
                {lang === 'zh' ? '坐骨神经主干 → 分叉' : 'Sciatic Nerve Bifurcation'}
              </text>
              <text x="24" y="403" fontSize="9.2" fill="#5e5853">
                {lang === 'zh' ? '胫神经 & 腓总神经 (腓骨头)' : 'Tibial & Common Fibular'}
              </text>
            </g>
          )}
        </g>
      )}
    </svg>
  );
}

export const HamstringAnimation = React.forwardRef<SVGSVGElement, TissueAnimationProps>(
  ({ phase, mode, layers, lang, compact = false, viewMode = 'primary' }, ref) => {
    if (viewMode === 'coronal') {
      return (
        <HamstringPosteriorView
          svgRef={ref}
          phase={phase}
          mode={mode}
          layers={layers}
          lang={lang}
          compact={compact}
        />
      );
    }

    const contraction = getContractionLevel(phase, mode);
    const tension = getTensionIntensity(phase, mode);
    const showLabels = layers.labels && !compact;

    // Knee flexion angle: 10° (near extension) to 115° (deep flexion)
    const kneeFlexDeg = lerp(10, 115, contraction);

    // Fixed proximal landmarks (anterior = left, posterior = right)
    const hipCenter = { x: 214, y: 96 };
    const ischialTuberosity = { x: 252, y: 112 };
    const lineaAsperaOrigin = { x: 240, y: 184 };
    const kneePivot = { x: 256, y: 266 };

    // Femur axis angle in SVG coordinates (~76.1° from +x)
    const femurAxisDeg =
      (Math.atan2(kneePivot.y - hipCenter.y, kneePivot.x - hipCenter.x) * 180) / Math.PI;

    // Helper: place point along lower leg rotated by knee flexion angle
    // Positive knee flexion swings lower leg posteriorly (counterclockwise in SVG = negative deg)
    const tibiaAngleDeg = femurAxisDeg - kneeFlexDeg;
    const tibiaPoint = (dist: number, perpOffset = 0) => {
      const p = rotatePoint(
        kneePivot.x,
        kneePivot.y,
        kneePivot.x + dist,
        kneePivot.y + perpOffset,
        tibiaAngleDeg,
      );
      return p;
    };

    // Lower leg landmarks (move with tibia/fibula)
    const fibularHead = tibiaPoint(26, -15); // posterior-lateral proximal fibula
    const fibulaDistal = tibiaPoint(158, -12);
    const tibiaPlateauPost = tibiaPoint(14, -10);
    const tibiaPlateauAnt = tibiaPoint(14, 12);
    const tibiaDistal = tibiaPoint(168, 4);
    const pesAnserinus = tibiaPoint(44, 10); // anteromedial proximal tibia insertion
    const popliteusInsertion = tibiaPoint(42, -6);

    // Patella glides slightly inferiorly into trochlear groove as knee flexes
    const patellaAngle = femurAxisDeg - kneeFlexDeg * 0.38;
    const patellaCenter = rotatePoint(
      kneePivot.x,
      kneePivot.y,
      kneePivot.x - 4,
      kneePivot.y + 26,
      patellaAngle - 90,
    );
    const tibialTuberosity = tibiaPoint(30, 14);

    // Ghost pose for onion skin (opposite extreme)
    const ghostFlexDeg = contraction > 0.5 ? 10 : 115;
    const ghostTibiaAngle = femurAxisDeg - ghostFlexDeg;
    const ghostPoint = (dist: number, perpOffset = 0) =>
      rotatePoint(
        kneePivot.x,
        kneePivot.y,
        kneePivot.x + dist,
        kneePivot.y + perpOffset,
        ghostTibiaAngle,
      );
    const ghostTibiaDistal = ghostPoint(168, 4);
    const ghostFibulaDistal = ghostPoint(158, -12);
    const ghostFibularHead = ghostPoint(26, -15);

    // Muscle belly paths
    const muscleFill = tensionColor(tension);
    const superficialOpacity = layers.deepLayer ? 0.34 : 0.94;

    // Biceps femoris long head: Ischial tuberosity -> distal tendon junction -> Fibular head
    const bfLongOrigin = { x: ischialTuberosity.x + 2, y: ischialTuberosity.y + 3 };
    const bfDistalJunction = {
      x: lerp(ischialTuberosity.x, fibularHead.x, 0.72) + 8,
      y: lerp(ischialTuberosity.y, fibularHead.y, 0.72),
    };
    const bfLongPath = muscleBellyPath(bfLongOrigin, bfDistalJunction, contraction, 26, -6);
    const bfLongFascicles = fascicleLines(bfLongOrigin, bfDistalJunction, contraction, 24, 5, -6);

    // Biceps femoris short head: Linea aspera -> joins distal tendon
    const bfShortEnd = {
      x: lerp(bfDistalJunction.x, fibularHead.x, 0.35),
      y: lerp(bfDistalJunction.y, fibularHead.y, 0.35),
    };
    const bfShortPath = muscleBellyPath(lineaAsperaOrigin, bfShortEnd, contraction * 0.85, 18, -4);
    const bfShortFascicles = fascicleLines(lineaAsperaOrigin, bfShortEnd, contraction * 0.85, 16, 3, -4);

    // Semitendinosus / Semimembranosus (medial hamstring silhouette)
    const semiOrigin = { x: ischialTuberosity.x - 5, y: ischialTuberosity.y + 5 };
    const semiJunction = {
      x: lerp(semiOrigin.x, pesAnserinus.x, 0.62) + 2,
      y: lerp(semiOrigin.y, pesAnserinus.y, 0.62),
    };
    const semiPath = muscleBellyPath(semiOrigin, semiJunction, contraction * 0.92, 22, 4);
    const semiFascicles = fascicleLines(semiOrigin, semiJunction, contraction * 0.92, 20, 4, 4);

    // Deep layer: Popliteus & Sciatic Nerve
    const popliteusOrigin = { x: kneePivot.x + 8, y: kneePivot.y - 10 };
    const popliteusPath = muscleBellyPath(popliteusOrigin, popliteusInsertion, contraction * 0.5, 12, -2);

    // Sciatic nerve curve splitting near popliteal fossa
    const sciaticTrunk = `M 236 96 Q 246 168 258 232`;
    const tibialNerveEnd = tibiaPoint(142, -5);
    const tibialNerve = `M 258 232 Q ${tibiaPoint(18, -14).x.toFixed(1)} ${tibiaPoint(18, -14).y.toFixed(1)} ${tibialNerveEnd.x.toFixed(1)} ${tibialNerveEnd.y.toFixed(1)}`;
    const fibularNerve = `M 258 232 Q ${(fibularHead.x + 12).toFixed(1)} ${(fibularHead.y - 4).toFixed(1)} ${tibiaPoint(95, -18).x.toFixed(1)} ${tibiaPoint(95, -18).y.toFixed(1)}`;

    // Force vector along biceps femoris line of pull
    const pullDirX = bfLongOrigin.x - fibularHead.x;
    const pullDirY = bfLongOrigin.y - fibularHead.y;
    const pullLen = Math.hypot(pullDirX, pullDirY) || 1;
    const vectorScale = 44 + tension * 26;
    const pullVecEnd = {
      x: fibularHead.x + (pullDirX / pullLen) * vectorScale,
      y: fibularHead.y + (pullDirY / pullLen) * vectorScale,
    };

    // Flexion arc indicator
    const arcRadius = 74;
    const arcStart = rotatePoint(kneePivot.x, kneePivot.y, kneePivot.x + arcRadius, kneePivot.y, femurAxisDeg - 10);
    const arcCurrent = rotatePoint(kneePivot.x, kneePivot.y, kneePivot.x + arcRadius, kneePivot.y, tibiaAngleDeg);

    // Simplified lever perpendicular moment arm from knee pivot to hamstring line of action
    const abX = bfLongOrigin.x - fibularHead.x;
    const abY = bfLongOrigin.y - fibularHead.y;
    const abLenSq = abX * abX + abY * abY || 1;
    const projT = ((kneePivot.x - fibularHead.x) * abX + (kneePivot.y - fibularHead.y) * abY) / abLenSq;
    const momentFoot = {
      x: fibularHead.x + projT * abX,
      y: fibularHead.y + projT * abY,
    };

    return (
      <svg
        ref={ref}
        viewBox="0 0 600 480"
        className="w-full h-full select-none"
        role="img"
        aria-label={lang === 'zh' ? '腘绳肌屈膝生物力学动画' : 'Hamstrings knee flexion biomechanics animation'}
      >
        <defs>
          <linearGradient id="ham-bone-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f8f4ee" />
            <stop offset="55%" stopColor="#efe7dc" />
            <stop offset="100%" stopColor="#dfd3c3" />
          </linearGradient>
          <linearGradient id="ham-tendon-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f6f1e9" />
            <stop offset="100%" stopColor="#dfc28f" />
          </linearGradient>
          <linearGradient id="ham-muscle-semi" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#c95d5d" />
            <stop offset="100%" stopColor="#993b3b" />
          </linearGradient>
          <marker
            id="ham-arrow-crimson"
            viewBox="0 0 10 10"
            refX="7"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#bb4d4d" />
          </marker>
          <marker
            id="ham-arrow-blue"
            viewBox="0 0 10 10"
            refX="7"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#2e66b8" />
          </marker>
          <marker
            id="ham-arrow-green"
            viewBox="0 0 10 10"
            refX="7"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#2e8b57" />
          </marker>
        </defs>

        {/* Subtle Anatomical Reference Axes */}
        <g opacity="0.35">
          <line x1="60" y1="432" x2="540" y2="432" stroke="#d9d0c7" strokeWidth="1" strokeDasharray="4 4" />
          <line x1={kneePivot.x} y1="42" x2={kneePivot.x} y2="438" stroke="#e4dcd4" strokeWidth="1" strokeDasharray="3 5" />
        </g>

        {/* ONION SKIN: Opposite Extreme Pose */}
        {layers.onionSkin && (
          <g opacity="0.24">
            <line
              x1={kneePivot.x}
              y1={kneePivot.y}
              x2={ghostTibiaDistal.x}
              y2={ghostTibiaDistal.y}
              stroke="#5e5853"
              strokeWidth="14"
              strokeLinecap="round"
              strokeDasharray="6 5"
            />
            <line
              x1={ghostFibularHead.x}
              y1={ghostFibularHead.y}
              x2={ghostFibulaDistal.x}
              y2={ghostFibulaDistal.y}
              stroke="#8e8781"
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray="5 5"
            />
            <path
              d={`M ${arcStart.x.toFixed(1)} ${arcStart.y.toFixed(1)} A ${arcRadius} ${arcRadius} 0 0 0 ${rotatePoint(kneePivot.x, kneePivot.y, kneePivot.x + arcRadius, kneePivot.y, femurAxisDeg - 115).x.toFixed(1)} ${rotatePoint(kneePivot.x, kneePivot.y, kneePivot.x + arcRadius, kneePivot.y, femurAxisDeg - 115).y.toFixed(1)}`}
              fill="none"
              stroke="#8e8781"
              strokeWidth="1.5"
              strokeDasharray="4 4"
            />
          </g>
        )}

        {/* SKELETAL LAYER: Pelvis, Femur, Patella, Tibia & Fibula */}
        <g id="ham-skeleton">
          {/* Pelvis (Ilium, Acetabulum, Ischium) */}
          <path
            d="M 176 62 C 194 40, 242 42, 258 64 C 266 76, 268 102, 258 118 C 251 128, 236 124, 234 110 C 232 98, 224 94, 212 104 C 198 116, 178 102, 176 62 Z"
            fill="url(#ham-bone-grad)"
            stroke="#5e5853"
            strokeWidth="1.6"
          />
          {/* Obturator foramen subtle recess */}
          <ellipse cx="238" cy="100" rx="8" ry="6" fill="#ebe3d8" stroke="#b5aba0" strokeWidth="1" />

          {/* Femur */}
          <path
            d="M 192 88 C 186 98, 194 114, 206 116 L 238 256 C 236 266, 242 276, 256 276 C 269 276, 274 265, 270 252 L 228 108 C 232 95, 226 84, 214 84 C 204 84, 196 84, 192 88 Z"
            fill="url(#ham-bone-grad)"
            stroke="#5e5853"
            strokeWidth="1.6"
          />
          {/* Posterior linea aspera ridge */}
          <line x1="226" y1="128" x2="254" y2="238" stroke="#c8bdb0" strokeWidth="1.4" strokeDasharray="3 2" />

          {/* Patella + Quadriceps/Patellar Tendon */}
          <path
            d={`M ${patellaCenter.x - 4} ${patellaCenter.y - 38} Q ${patellaCenter.x - 8} ${patellaCenter.y - 16} ${patellaCenter.x} ${patellaCenter.y}`}
            fill="none"
            stroke="#d8ccb8"
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          <line
            x1={patellaCenter.x}
            y1={patellaCenter.y}
            x2={tibialTuberosity.x}
            y2={tibialTuberosity.y}
            stroke="#dfc8a2"
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          <ellipse
            cx={patellaCenter.x}
            cy={patellaCenter.y}
            rx="8.5"
            ry="11"
            transform={`rotate(${(patellaAngle - 90).toFixed(1)} ${patellaCenter.x.toFixed(1)} ${patellaCenter.y.toFixed(1)})`}
            fill="url(#ham-bone-grad)"
            stroke="#5e5853"
            strokeWidth="1.5"
          />

          {/* Tibia */}
          <path
            d={`M ${tibiaPlateauAnt.x.toFixed(1)} ${tibiaPlateauAnt.y.toFixed(1)} L ${tibiaPlateauPost.x.toFixed(1)} ${tibiaPlateauPost.y.toFixed(1)} L ${(tibiaDistal.x - 7).toFixed(1)} ${(tibiaDistal.y - 3).toFixed(1)} L ${(tibiaDistal.x + 8).toFixed(1)} ${(tibiaDistal.y + 4).toFixed(1)} Z`}
            fill="url(#ham-bone-grad)"
            stroke="#5e5853"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          {/* Tibial Plateau Condyle Cap */}
          <line
            x1={tibiaPlateauAnt.x}
            y1={tibiaPlateauAnt.y}
            x2={tibiaPlateauPost.x}
            y2={tibiaPlateauPost.y}
            stroke="#7f766d"
            strokeWidth="3"
            strokeLinecap="round"
          />

          {/* Fibula & Fibular Head */}
          <line
            x1={fibularHead.x}
            y1={fibularHead.y}
            x2={fibulaDistal.x}
            y2={fibulaDistal.y}
            stroke="#d6cabd"
            strokeWidth="5.5"
            strokeLinecap="round"
          />
          <line
            x1={fibularHead.x}
            y1={fibularHead.y}
            x2={fibulaDistal.x}
            y2={fibulaDistal.y}
            stroke="#5e5853"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          <circle
            cx={fibularHead.x}
            cy={fibularHead.y}
            r="7"
            fill="url(#ham-bone-grad)"
            stroke="#5e5853"
            strokeWidth="1.4"
          />
        </g>

        {/* DEEP LAYER: Popliteus, Sciatic Nerve, PCL & Capsule Ligaments */}
        {layers.deepLayer && (
          <g id="ham-deep-layer">
            {/* Posterior Joint Capsule & PCL */}
            <ellipse
              cx={kneePivot.x}
              cy={kneePivot.y}
              rx="22"
              ry="18"
              fill="#e4edf2"
              fillOpacity="0.45"
              stroke="#6c8ea3"
              strokeWidth="1.2"
              strokeDasharray="4 3"
            />
            {/* PCL (Posterior Cruciate Ligament) */}
            <line
              x1={kneePivot.x - 4}
              y1={kneePivot.y - 6}
              x2={tibiaPlateauPost.x}
              y2={tibiaPlateauPost.y}
              stroke="#c99a49"
              strokeWidth="4"
              strokeLinecap="round"
            />
            {/* Lateral Collateral Ligament (FCL) */}
            <line
              x1={kneePivot.x + 6}
              y1={kneePivot.y - 4}
              x2={fibularHead.x}
              y2={fibularHead.y}
              stroke="#dfc089"
              strokeWidth="3.2"
              strokeLinecap="round"
            />

            {/* Popliteus Muscle */}
            <path
              d={popliteusPath}
              fill="#a84343"
              fillOpacity="0.88"
              stroke="#6f2828"
              strokeWidth="1.2"
            />

            {/* Sciatic Nerve & Bifurcation (Tibial + Common Fibular) */}
            <path d={sciaticTrunk} fill="none" stroke="#8f6b18" strokeWidth="5.2" strokeLinecap="round" />
            <path d={sciaticTrunk} fill="none" stroke="#f0c74b" strokeWidth="3.2" strokeLinecap="round" />
            <path d={tibialNerve} fill="none" stroke="#f0c74b" strokeWidth="2.4" strokeLinecap="round" strokeDasharray="5 2" />
            <path d={fibularNerve} fill="none" stroke="#f0c74b" strokeWidth="2.2" strokeLinecap="round" strokeDasharray="4 2" />
            <circle cx="258" cy="232" r="3" fill="#f0c74b" stroke="#8f6b18" strokeWidth="1" />
          </g>
        )}

        {/* SUPERFICIAL MUSCLES: Semitendinosus/Semimembranosus & Biceps Femoris */}
        <g id="ham-muscles" opacity={superficialOpacity}>
          {/* Semitendinosus / Semimembranosus (medial/deeper hamstring profile) */}
          <path
            d={`M ${semiJunction.x.toFixed(1)} ${semiJunction.y.toFixed(1)} Q ${((semiJunction.x + pesAnserinus.x) * 0.5 + 8).toFixed(1)} ${((semiJunction.y + pesAnserinus.y) * 0.5).toFixed(1)} ${pesAnserinus.x.toFixed(1)} ${pesAnserinus.y.toFixed(1)}`}
            fill="none"
            stroke="url(#ham-tendon-grad)"
            strokeWidth="4.2"
            strokeLinecap="round"
          />
          <path
            d={semiPath}
            fill="url(#ham-muscle-semi)"
            stroke="#6e2929"
            strokeWidth="1.2"
          />
          {semiFascicles.map((d, idx) => (
            <path
              key={`semi-f-${idx}`}
              d={d}
              fill="none"
              stroke="#f5c6c6"
              strokeOpacity="0.4"
              strokeWidth="1"
            />
          ))}

          {/* Biceps Femoris - Short Head */}
          <path
            d={bfShortPath}
            fill={muscleFill}
            stroke="#6e2929"
            strokeWidth="1.15"
          />
          {bfShortFascicles.map((d, idx) => (
            <path
              key={`bfs-f-${idx}`}
              d={d}
              fill="none"
              stroke="#ffd4d4"
              strokeOpacity="0.45"
              strokeWidth="1"
            />
          ))}

          {/* Biceps Femoris - Common Distal Tendon to Fibular Head */}
          <path
            d={`M ${bfDistalJunction.x.toFixed(1)} ${bfDistalJunction.y.toFixed(1)} Q ${((bfDistalJunction.x + fibularHead.x) * 0.5 + 6).toFixed(1)} ${((bfDistalJunction.y + fibularHead.y) * 0.5).toFixed(1)} ${fibularHead.x.toFixed(1)} ${fibularHead.y.toFixed(1)}`}
            fill="none"
            stroke="url(#ham-tendon-grad)"
            strokeWidth="6.5"
            strokeLinecap="round"
          />

          {/* Biceps Femoris - Long Head */}
          <path
            d={bfLongPath}
            fill={muscleFill}
            stroke="#6e2929"
            strokeWidth="1.3"
          />
          {bfLongFascicles.map((d, idx) => (
            <path
              key={`bfl-f-${idx}`}
              d={d}
              fill="none"
              stroke="#ffd4d4"
              strokeOpacity="0.52"
              strokeWidth="1.1"
            />
          ))}
        </g>

        {/* ORIGIN & INSERTION MARKERS */}
        {layers.originInsertion && (
          <g id="ham-oi-markers">
            {/* Origins (Blue #2e66b8) */}
            <circle cx={ischialTuberosity.x} cy={ischialTuberosity.y} r="6.5" fill="#2e66b8" stroke="#ffffff" strokeWidth="2" />
            <circle cx={lineaAsperaOrigin.x} cy={lineaAsperaOrigin.y} r="5" fill="#2e66b8" stroke="#ffffff" strokeWidth="1.6" />

            {/* Insertions (Green #2e8b57) */}
            <circle cx={fibularHead.x} cy={fibularHead.y} r="6" fill="#2e8b57" stroke="#ffffff" strokeWidth="1.8" />
            <circle cx={pesAnserinus.x} cy={pesAnserinus.y} r="5.5" fill="#2e8b57" stroke="#ffffff" strokeWidth="1.8" />
          </g>
        )}

        {/* FORCE VECTORS & JOINT ARC */}
        {layers.vectors && (
          <g id="ham-vectors">
            {/* Knee Flexion Angle Sector */}
            <path
              d={`M ${arcStart.x.toFixed(1)} ${arcStart.y.toFixed(1)} A ${arcRadius} ${arcRadius} 0 0 0 ${arcCurrent.x.toFixed(1)} ${arcCurrent.y.toFixed(1)}`}
              fill="none"
              stroke="#bb4d4d"
              strokeWidth="2.4"
              markerEnd="url(#ham-arrow-crimson)"
            />
            {/* Angle readout badge near arc */}
            <g transform={`translate(${(kneePivot.x + 84).toFixed(1)}, ${(kneePivot.y + 38).toFixed(1)})`}>
              <rect x="-24" y="-12" width="48" height="22" rx="6" fill="#ffffff" fillOpacity="0.92" stroke="#e7e1dd" />
              <text
                x="0"
                y="3"
                textAnchor="middle"
                fontSize="11"
                fontWeight="700"
                fill="#bb4d4d"
                className="tabular-nums"
              >
                {Math.round(kneeFlexDeg)}°
              </text>
            </g>

            {/* Hamstring Line-of-Pull Force Vector */}
            <line
              x1={fibularHead.x}
              y1={fibularHead.y}
              x2={pullVecEnd.x}
              y2={pullVecEnd.y}
              stroke="#bb4d4d"
              strokeWidth="3"
              markerEnd="url(#ham-arrow-crimson)"
            />
          </g>
        )}

        {/* SIMPLIFIED FORM: Pliers / Class-3 Mechanical Lever Arm Overlay */}
        {layers.simplifiedForm && (
          <g id="ham-simplified">
            {/* Fixed proximal frame beam (Femur) */}
            <line
              x1={hipCenter.x}
              y1={hipCenter.y}
              x2={kneePivot.x}
              y2={kneePivot.y}
              stroke="#211d1b"
              strokeWidth="4.5"
              strokeLinecap="round"
            />
            {/* Swinging distal lever beam (Tibia) */}
            <line
              x1={kneePivot.x}
              y1={kneePivot.y}
              x2={tibiaDistal.x}
              y2={tibiaDistal.y}
              stroke="#211d1b"
              strokeWidth="4.5"
              strokeLinecap="round"
            />
            {/* Effort cable (Hamstring pull) */}
            <line
              x1={ischialTuberosity.x}
              y1={ischialTuberosity.y}
              x2={fibularHead.x}
              y2={fibularHead.y}
              stroke="#2e66b8"
              strokeWidth="2.5"
              strokeDasharray="6 3"
              markerEnd="url(#ham-arrow-blue)"
            />
            {/* Moment arm perpendicular line d⊥ */}
            <line
              x1={kneePivot.x}
              y1={kneePivot.y}
              x2={momentFoot.x}
              y2={momentFoot.y}
              stroke="#c99a49"
              strokeWidth="2.2"
              strokeDasharray="3 2"
            />
            {/* Fulcrum Pin at Knee */}
            <circle cx={kneePivot.x} cy={kneePivot.y} r="8" fill="#ffffff" stroke="#211d1b" strokeWidth="2.8" />
            <circle cx={kneePivot.x} cy={kneePivot.y} r="3" fill="#bb4d4d" />
            {/* Load Resistance Arrow at Distal Tibia */}
            <line
              x1={tibiaDistal.x}
              y1={tibiaDistal.y}
              x2={tibiaDistal.x + 28}
              y2={tibiaDistal.y + 24}
              stroke="#2e8b57"
              strokeWidth="2.5"
              markerEnd="url(#ham-arrow-green)"
            />
            {showLabels && (
              <g transform="translate(86, 42)">
                <rect x="0" y="0" width="166" height="36" rx="8" fill="#1f1b18" fillOpacity="0.88" />
                <text x="10" y="15" fontSize="10" fontWeight="700" fill="#f6f1e9">
                  {lang === 'zh' ? '杠杆模型：第3类屈膝杠杆' : 'CLASS-3 LEVER · TORQUE ARM'}
                </text>
                <text x="10" y="29" fontSize="9.5" fill="#c99a49">
                  {lang === 'zh' ? '支点=膝关节 · 力臂=d⊥' : `Fulcrum=Knee · Flexion ${Math.round(kneeFlexDeg)}°`}
                </text>
              </g>
            )}
          </g>
        )}

        {/* ANATOMICAL LABELS */}
        {showLabels && (
          <g id="ham-labels" fontSize="10.5" fontWeight="600" fill="#211d1b">
            {/* Ischial Tuberosity Origin */}
            <line x1={ischialTuberosity.x + 6} y1={ischialTuberosity.y - 4} x2="342" y2="86" stroke="#8e8781" strokeWidth="1" />
            <rect x="342" y="72" width="154" height="24" rx="6" fill="#ffffff" fillOpacity="0.94" stroke="#e7e1dd" />
            <circle cx="352" cy="84" r="3.5" fill="#2e66b8" />
            <text x="361" y="88">
              {lang === 'zh' ? '坐骨结节 (起点)' : 'Ischial Tuberosity (O)'}
            </text>

            {/* Biceps Femoris Long & Short */}
            <line x1="262" y1="162" x2="365" y2="144" stroke="#8e8781" strokeWidth="1" />
            <rect x="365" y="128" width="174" height="32" rx="6" fill="#ffffff" fillOpacity="0.94" stroke="#e7e1dd" />
            <text x="375" y="142" fill="#bb4d4d">
              {lang === 'zh' ? '股二头肌（长头/短头）' : 'Biceps Femoris (L & S)'}
            </text>
            <text x="375" y="155" fontSize="9.5" fill="#5e5853">
              {lang === 'zh' ? '半腱肌 / 半膜肌（内侧）' : 'Semitendinosus / Semimembranosus'}
            </text>

            {/* Patella */}
            <line x1={patellaCenter.x - 9} y1={patellaCenter.y} x2="150" y2="256" stroke="#8e8781" strokeWidth="1" />
            <rect x="44" y="244" width="106" height="22" rx="6" fill="#ffffff" fillOpacity="0.94" stroke="#e7e1dd" />
            <text x="54" y="259">
              {lang === 'zh' ? '髌骨 · 髌韧带' : 'Patella'}
            </text>

            {/* Fibular Head & Pes Anserinus Insertions */}
            <line x1={fibularHead.x + 6} y1={fibularHead.y} x2="424" y2="278" stroke="#8e8781" strokeWidth="1" />
            <rect x="424" y="262" width="152" height="34" rx="6" fill="#ffffff" fillOpacity="0.94" stroke="#e7e1dd" />
            <circle cx="434" cy="274" r="3.5" fill="#2e8b57" />
            <text x="443" y="278">
              {lang === 'zh' ? '腓骨头 (外侧止点)' : 'Fibular Head (I)'}
            </text>
            <text x="434" y="291" fontSize="9.5" fill="#2e8b57">
              {lang === 'zh' ? '鹅足 (胫骨内侧止点)' : 'Pes Anserinus (Medial)'}
            </text>

            {/* Deep Layer Callouts */}
            {layers.deepLayer && (
              <g>
                <line x1="258" y1="232" x2="152" y2="196" stroke="#c99a49" strokeWidth="1" />
                <rect x="28" y="178" width="124" height="36" rx="6" fill="#fffdf8" fillOpacity="0.96" stroke="#c99a49" />
                <text x="36" y="193" fill="#8f6b18">
                  {lang === 'zh' ? '坐骨神经分支' : 'Sciatic Nerve'}
                </text>
                <text x="36" y="207" fontSize="9.5" fill="#5e5853">
                  {lang === 'zh' ? '腘肌 · 后交叉韧带' : 'Popliteus · PCL Capsule'}
                </text>
              </g>
            )}
          </g>
        )}
      </svg>
    );
  },
);

HamstringAnimation.displayName = 'HamstringAnimation';
