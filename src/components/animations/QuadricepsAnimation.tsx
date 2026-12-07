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

interface QuadsSagittalProps {
  svgRef: React.Ref<SVGSVGElement>;
  phase: number;
  mode: ContractionMode;
  layers: LayerState;
  lang: Lang;
  compact: boolean;
}

function QuadricepsSagittalView({
  svgRef,
  phase,
  mode,
  layers,
  lang,
  compact,
}: QuadsSagittalProps) {
  const contraction = getContractionLevel(phase, mode);
  const tension = getTensionIntensity(phase, mode);
  const showLabels = layers.labels && !compact;

  // Knee angle: 105° flexed -> 5° nearly full extension
  const kneeFlexDeg = lerp(105, 5, contraction);

  const aiis = { x: 244, y: 84 };
  const hipCenter = { x: 256, y: 112 };
  const kneePivot = { x: 266, y: 274 };
  const femurAxisDeg =
    (Math.atan2(kneePivot.y - hipCenter.y, kneePivot.x - hipCenter.x) * 180) / Math.PI;

  // Lower leg swings forward (clockwise in SVG = +deg) toward extension
  const tibiaAngleDeg = femurAxisDeg - kneeFlexDeg;
  const tibiaPoint = (dist: number, perp = 0) =>
    rotatePoint(kneePivot.x, kneePivot.y, kneePivot.x + dist, kneePivot.y + perp, tibiaAngleDeg);

  const tibialTuberosity = tibiaPoint(34, 16);

  // Patella sits on the ANTERIOR (left, ~176° at extension) aspect of the trochlea and glides down-left as the knee flexes backward (+right)
  const patellaAngleDeg = femurAxisDeg + 90 - kneeFlexDeg * 0.45;
  const patellaCenter = rotatePoint(
    kneePivot.x,
    kneePivot.y,
    kneePivot.x + 26,
    kneePivot.y,
    patellaAngleDeg,
  );

  // Ghost opposite pose
  const ghostFlex = contraction > 0.5 ? 105 : 5;
  const ghostAngle = femurAxisDeg - ghostFlex;
  const ghostEnd = rotatePoint(
    kneePivot.x,
    kneePivot.y,
    kneePivot.x + 168,
    kneePivot.y + 4,
    ghostAngle,
  );

  const muscleFill = tensionColor(tension);
  const quadTendonTop = { x: patellaCenter.x - 2, y: patellaCenter.y - 26 };
  const rfPath = muscleBellyPath(aiis, quadTendonTop, contraction, 26, -8);
  const rfFascicles = fascicleLines(aiis, quadTendonTop, contraction, 22, 5, -8);
  const viOrigin = { x: 254, y: 148 };
  const viPath = muscleBellyPath(viOrigin, quadTendonTop, contraction * 0.78, 17, -4);

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 600 480"
      className="w-full h-full select-none"
      role="img"
      aria-label={
        lang === 'zh'
          ? '股四头肌侧面伸膝杠杆图：髌骨滑轮增大伸膝力臂'
          : 'Sagittal quadriceps knee extension view showing patellar pulley moment arm'
      }
    >
      <defs>
        <linearGradient id="quads-bone-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f8f4ee" />
          <stop offset="60%" stopColor="#ede4d7" />
          <stop offset="100%" stopColor="#dcd0bf" />
        </linearGradient>
        <marker id="quads-arrow-crimson" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#bb4d4d" />
        </marker>
        <marker id="quads-arrow-ochre" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#c99a49" />
        </marker>
      </defs>

      <rect x="196" y="14" width="208" height="22" rx="11" fill="#FFFFFF" stroke="#E4DDD6" />
      <text x="300" y="28.5" textAnchor="middle" fontSize="10" fontWeight="700" fill="#211D1B">
        {lang === 'zh'
          ? `侧面伸膝杠杆 · 屈膝 ${Math.round(kneeFlexDeg)}°`
          : `Sagittal Extension · Flexion ${Math.round(kneeFlexDeg)}°`}
      </text>

      {layers.onionSkin && (
        <g opacity="0.2" pointerEvents="none">
          <line x1={kneePivot.x} y1={kneePivot.y} x2={ghostEnd.x} y2={ghostEnd.y} stroke="#8e8781" strokeWidth="18" strokeLinecap="round" strokeDasharray="5 4" />
        </g>
      )}

      {/* Pelvis + Femur */}
      <path d="M 218 68 C 232 50, 272 54, 286 76 C 292 94, 280 118, 256 122 C 232 120, 212 92, 218 68 Z" fill="url(#quads-bone-grad)" stroke="#5e5853" strokeWidth="1.6" />
      <path d="M 244 114 L 274 114 L 284 268 C 284 282, 252 284, 248 268 Z" fill="url(#quads-bone-grad)" stroke="#5e5853" strokeWidth="1.6" strokeLinejoin="round" />

      {/* Rotating Tibia */}
      <g transform={`rotate(${tibiaAngleDeg - 90}, ${kneePivot.x}, ${kneePivot.y})`}>
        <path
          d={`M ${kneePivot.x - 16} ${kneePivot.y + 8} L ${kneePivot.x + 18} ${kneePivot.y + 8} L ${kneePivot.x + 12} ${kneePivot.y + 174} L ${kneePivot.x - 10} ${kneePivot.y + 174} Z`}
          fill="url(#quads-bone-grad)"
          stroke="#5e5853"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      </g>

      {/* Deep Vastus Intermedius */}
      <g opacity={layers.deepLayer ? 1 : 0.45}>
        <path d={viPath} fill="#9c3c3c" stroke="#5e1f1f" strokeWidth="1.2" />
      </g>

      {/* Rectus Femoris + Quadriceps Tendon + Patella + Patellar Ligament */}
      <g opacity={layers.deepLayer ? 0.35 : 0.94}>
        <path d={rfPath} fill={muscleFill} stroke="#6d2929" strokeWidth="1.3" />
        {rfFascicles.map((d, i) => (
          <path key={`qs-${i}`} d={d} fill="none" stroke="#ffd5d5" strokeWidth="1" strokeOpacity="0.52" />
        ))}
      </g>

      <line x1={quadTendonTop.x} y1={quadTendonTop.y} x2={patellaCenter.x} y2={patellaCenter.y} stroke="#f3eadb" strokeWidth="8" strokeLinecap="round" />
      <line x1={patellaCenter.x} y1={patellaCenter.y} x2={tibialTuberosity.x} y2={tibialTuberosity.y} stroke="#c99a49" strokeWidth="6.5" strokeLinecap="round" />
      <ellipse cx={patellaCenter.x} cy={patellaCenter.y} rx="10" ry="12" fill="url(#quads-bone-grad)" stroke="#5e5853" strokeWidth="1.6" />

      {layers.originInsertion && (
        <g pointerEvents="none">
          <circle cx={aiis.x} cy={aiis.y} r="6" fill="#2e66b8" stroke="#ffffff" strokeWidth="1.8" />
          <circle cx={viOrigin.x} cy={viOrigin.y} r="5" fill="#2e66b8" stroke="#ffffff" strokeWidth="1.5" />
          <circle cx={tibialTuberosity.x} cy={tibialTuberosity.y} r="6" fill="#2e8b57" stroke="#ffffff" strokeWidth="1.8" />
        </g>
      )}

      {layers.vectors && (
        <g pointerEvents="none">
          <line x1={patellaCenter.x} y1={patellaCenter.y} x2={aiis.x + 8} y2={aiis.y + 42} stroke="#bb4d4d" strokeWidth="3" markerEnd="url(#quads-arrow-crimson)" />
          <line x1={tibialTuberosity.x} y1={tibialTuberosity.y} x2={patellaCenter.x} y2={patellaCenter.y} stroke="#c99a49" strokeWidth="2.6" markerEnd="url(#quads-arrow-ochre)" />
        </g>
      )}

      {layers.simplifiedForm && (
        <g pointerEvents="none">
          <circle cx={patellaCenter.x} cy={patellaCenter.y} r="15" fill="none" stroke="#211D1B" strokeWidth="1.8" strokeDasharray="3 2" />
          <line x1={kneePivot.x} y1={kneePivot.y} x2={patellaCenter.x} y2={patellaCenter.y} stroke="#C99A49" strokeWidth="2.4" />
          <rect x="28" y="424" width="248" height="36" rx="8" fill="#1F1B18" fillOpacity="0.9" />
          <text x="38" y="440" fontSize="10" fontWeight="700" fill="#F6F1E9">
            {lang === 'zh' ? '髌骨力学滑轮：力臂增大约30%' : 'Patellar Pulley: +30% Moment Arm'}
          </text>
          <text x="38" y="453" fontSize="9.2" fill="#C99A49">
            {lang === 'zh' ? '股直肌+髌韧带牵拉胫骨粗隆伸膝' : 'Pulls Tibial Tuberosity into Extension'}
          </text>
        </g>
      )}

      {showLabels && (
        <g fontSize="10.2" fontWeight="600" fill="#211d1b" pointerEvents="none">
          <line x1={aiis.x - 6} y1={aiis.y} x2="188" y2="86" stroke="#2e66b8" strokeWidth="1" />
          <rect x="16" y="70" width="172" height="32" rx="6" fill="#ffffff" fillOpacity="0.95" stroke="#2e66b8" />
          <text x="24" y="85">{lang === 'zh' ? '髂前下棘 (股直肌起点)' : 'AIIS (Rectus Femoris O.)'}</text>
          <text x="24" y="97" fontSize="9.2" fill="#5e5853">{lang === 'zh' ? '跨髋+膝双关节束' : 'Bi-articular Hip+Knee Head'}</text>

          <line x1={patellaCenter.x - 10} y1={patellaCenter.y} x2="188" y2="278" stroke="#c99a49" strokeWidth="1" />
          <rect x="16" y="260" width="172" height="34" rx="6" fill="#fffdf8" fillOpacity="0.96" stroke="#c99a49" />
          <text x="24" y="275" fill="#8f6b18">{lang === 'zh' ? '髌骨滑轮 · 髌韧带' : 'Patella & Patellar Tendon'}</text>
          <text x="24" y="288" fontSize="9.2" fill="#5e5853">{lang === 'zh' ? '增大股四头肌伸膝力臂' : 'Increases Quadriceps Leverage'}</text>

          <line x1={tibialTuberosity.x + 6} y1={tibialTuberosity.y} x2="412" y2="338" stroke="#2e8b57" strokeWidth="1" />
          <rect x="412" y="322" width="172" height="32" rx="6" fill="#ffffff" fillOpacity="0.95" stroke="#2e8b57" />
          <text x="420" y="337">{lang === 'zh' ? '胫骨粗隆 (总止点)' : 'Tibial Tuberosity (I)'}</text>
          <text x="420" y="349" fontSize="9.2" fill="#5e5853">{lang === 'zh' ? '四头肌力经髌韧带止于此' : 'Final Distal Insertion'}</text>
        </g>
      )}
    </svg>
  );
}

export const QuadricepsAnimation = React.forwardRef<SVGSVGElement, TissueAnimationProps>(
  ({ phase, mode, layers, lang, compact = false, viewMode = 'primary' }, ref) => {
    if (viewMode === 'coronal') {
      return (
        <QuadricepsSagittalView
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
    const kneeFlexDeg = Math.round(lerp(105, 5, contraction));

    // Anterior Right Thigh Coronal View (Left = LATERAL, Right = MEDIAL)
    const asis = { x: 230, y: 74 };
    const aiis = { x: 266, y: 98 };
    const vlOrigin = { x: 256, y: 152 };
    const viOrigin = { x: 294, y: 146 };
    const vmoOrigin = { x: 318, y: 176 };

    const glideUp = contraction * 16; // Patella glides superiorly during active quadriceps lock
    const patellaCenter = { x: 298, y: 294 - glideUp };
    const tibialTuberosity = { x: 300, y: 356 - glideUp * 0.72 };

    const patellaSupLat = { x: patellaCenter.x - 14, y: patellaCenter.y - 12 };
    const patellaSupMid = { x: patellaCenter.x, y: patellaCenter.y - 16 };
    const patellaSupMed = { x: patellaCenter.x + 15, y: patellaCenter.y - 8 };

    const muscleFill = tensionColor(tension);
    const rfOpacity = layers.deepLayer ? 0.24 : 0.94;

    const vlPath = muscleBellyPath(vlOrigin, patellaSupLat, contraction * 0.92, 26, -18);
    const vlFascicles = fascicleLines(vlOrigin, patellaSupLat, contraction * 0.92, 22, 4, -18);

    const vmoPath = muscleBellyPath(vmoOrigin, patellaSupMed, contraction, 26, 18);
    const vmoFascicles = fascicleLines(vmoOrigin, patellaSupMed, contraction, 22, 4, 18);

    const rfPath = muscleBellyPath(aiis, patellaSupMid, contraction, 24, 0);
    const rfFascicles = fascicleLines(aiis, patellaSupMid, contraction, 20, 5, 0);

    const viPath = muscleBellyPath(viOrigin, patellaSupMid, contraction * 0.85, 22, 0);

    return (
      <svg
        ref={ref}
        viewBox="0 0 600 480"
        className="w-full h-full select-none"
        role="img"
        aria-label={
          lang === 'zh'
            ? '股四头肌正面直视图：股直肌、股外侧肌、股内侧肌斜头(VMO)与股中间肌'
            : 'Anterior coronal view of quadriceps femoris: rectus femoris, vastus lateralis, VMO, and vastus intermedius'
        }
      >
        <defs>
          <linearGradient id="quad-bone-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f8f4ee" />
            <stop offset="60%" stopColor="#ede4d7" />
            <stop offset="100%" stopColor="#dcd0bf" />
          </linearGradient>
          <linearGradient id="quad-deep-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#a44040" />
            <stop offset="100%" stopColor="#7a2a2a" />
          </linearGradient>
          <marker id="quad-arrow-crimson" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#bb4d4d" />
          </marker>
          <marker id="quad-arrow-blue" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#2e66b8" />
          </marker>
          <marker id="quad-arrow-green" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#2e8b57" />
          </marker>
        </defs>

        {/* Top Orientation Badges & View Status Pill */}
        <g pointerEvents="none">
          <rect x="16" y="14" width="122" height="22" rx="11" fill="#F8F7F6" stroke="#E4DDD6" />
          <text x="77" y="28.5" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#5E5853">
            {lang === 'zh' ? '外侧 · LATERAL' : 'LATERAL (RIGHT)'}
          </text>

          <rect x="200" y="14" width="200" height="22" rx="11" fill="#FFFFFF" stroke="#E4DDD6" />
          <text x="300" y="28.5" textAnchor="middle" fontSize="10" fontWeight="700" fill="#211D1B">
            {lang === 'zh'
              ? `正面直视图 · 伸膝角度 ${kneeFlexDeg}°`
              : `Anterior View · Knee ${kneeFlexDeg}°`}
          </text>

          <rect x="462" y="14" width="122" height="22" rx="11" fill="#F8F7F6" stroke="#E4DDD6" />
          <text x="523" y="28.5" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#5E5853">
            {lang === 'zh' ? '内侧 · MEDIAL' : 'MEDIAL (MIDLINE)'}
          </text>
        </g>

        {/* ONION SKIN: Flexed Patella Resting Ghost */}
        {layers.onionSkin && (
          <g opacity="0.22" pointerEvents="none">
            <ellipse cx="298" cy="296" rx="15" ry="17" fill="none" stroke="#8e8781" strokeWidth="2" strokeDasharray="4 3" />
          </g>
        )}

        {/* OSTEOLOGY: Anterior Right Pelvis, Femur, Tibia, Fibula */}
        <g id="quad-skeleton">
          {/* Anterior Right Pelvis */}
          <path
            d="M 224 68 C 254 46, 306 52, 330 78 C 344 96, 368 114, 368 134 C 368 150, 342 150, 326 136 C 306 118, 286 112, 268 118 C 246 118, 224 94, 224 68 Z"
            fill="url(#quad-bone-grad)"
            stroke="#5e5853"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          {/* Femoral Neck, Greater Trochanter & Shaft */}
          <path
            d="M 268 106 C 248 106, 232 122, 238 142 L 264 150 L 274 294 C 266 310, 276 320, 294 316 Q 300 308 308 316 C 324 320, 334 310, 324 294 L 306 136 Z"
            fill="url(#quad-bone-grad)"
            stroke="#5e5853"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          {/* Anterior Tibia */}
          <path
            d={`M 272 ${(322 - glideUp * 0.45).toFixed(1)} L 328 ${(322 - glideUp * 0.45).toFixed(1)} L 320 442 L 284 442 Z`}
            fill="url(#quad-bone-grad)"
            stroke="#5e5853"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          {/* Lateral Fibula */}
          <path
            d={`M 250 ${(336 - glideUp * 0.45).toFixed(1)} C 254 ${(326 - glideUp * 0.45).toFixed(1)}, 266 ${(328 - glideUp * 0.45).toFixed(1)}, 266 ${(340 - glideUp * 0.45).toFixed(1)} L 264 440 L 250 440 Z`}
            fill="#eae0d2"
            stroke="#5e5853"
            strokeWidth="1.45"
            strokeLinejoin="round"
          />
        </g>

        {/* DEEP LAYER: Vastus Intermedius & Femoral Nerve (L2-L4) */}
        <g opacity={layers.deepLayer ? 1 : 0.48}>
          <path d={viPath} fill="url(#quad-deep-grad)" stroke="#5b1e1e" strokeWidth={layers.deepLayer ? 1.5 : 1} />
          {layers.deepLayer && (
            <path d="M 284 106 Q 294 176 296 254" fill="none" stroke="#e2b44f" strokeWidth="3.6" strokeDasharray="5 3" strokeLinecap="round" />
          )}
        </g>

        {/* MEDIAL & LATERAL VASTI */}
        <g id="quad-vasti" opacity={layers.deepLayer ? 0.85 : 0.94}>
          {/* Vastus Lateralis (Outer thigh teardrop sweep) */}
          <path d={vlPath} fill="#c05050" stroke="#6d2929" strokeWidth="1.25" />
          {vlFascicles.map((d, i) => (
            <path key={`vl-${i}`} d={d} fill="none" stroke="#ffd5d5" strokeWidth="1" strokeOpacity="0.48" />
          ))}

          {/* Vastus Medialis Obliquus (VMO - Teardrop medial pull) */}
          <path d={vmoPath} fill="#c65353" stroke="#6d2929" strokeWidth="1.25" />
          {vmoFascicles.map((d, i) => (
            <path key={`vmo-${i}`} d={d} fill="none" stroke="#ffd5d5" strokeWidth="1" strokeOpacity="0.5" />
          ))}
        </g>

        {/* CENTRAL SUPERFICIAL: Rectus Femoris */}
        <g id="quad-rf" opacity={rfOpacity}>
          <path d={rfPath} fill={muscleFill} stroke="#6d2929" strokeWidth="1.35" />
          {rfFascicles.map((d, i) => (
            <path key={`rf-${i}`} d={d} fill="none" stroke="#ffd5d5" strokeWidth="1.05" strokeOpacity="0.56" />
          ))}
        </g>

        {/* PATELLA & PATELLAR TENDON TO TIBIAL TUBEROSITY */}
        <g id="quad-patella">
          <path
            d={`M ${(patellaCenter.x - 16).toFixed(1)} ${(patellaCenter.y - 12).toFixed(1)} L ${(patellaCenter.x + 16).toFixed(1)} ${(patellaCenter.y - 12).toFixed(1)} L ${(patellaCenter.x + 8).toFixed(1)} ${(tibialTuberosity.y + 4).toFixed(1)} L ${(patellaCenter.x - 8).toFixed(1)} ${(tibialTuberosity.y + 4).toFixed(1)} Z`}
            fill="#f4ebdc"
            stroke="#c99a49"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d={`M ${patellaCenter.x - 15} ${patellaCenter.y - 10} C ${patellaCenter.x - 10} ${patellaCenter.y - 20}, ${patellaCenter.x + 10} ${patellaCenter.y - 20}, ${patellaCenter.x + 15} ${patellaCenter.y - 10} C ${patellaCenter.x + 16} ${patellaCenter.y + 4}, ${patellaCenter.x + 6} ${patellaCenter.y + 15}, ${patellaCenter.x} ${patellaCenter.y + 16} C ${patellaCenter.x - 6} ${patellaCenter.y + 15}, ${patellaCenter.x - 16} ${patellaCenter.y + 4}, ${patellaCenter.x - 15} ${patellaCenter.y - 10} Z`}
            fill="url(#quad-bone-grad)"
            stroke="#5e5853"
            strokeWidth="1.7"
          />
        </g>

        {/* ORIGIN & INSERTION MARKERS */}
        {layers.originInsertion && (
          <g pointerEvents="none">
            <circle cx={aiis.x} cy={aiis.y} r="5.6" fill="#2e66b8" stroke="#ffffff" strokeWidth="1.7" />
            <circle cx={vlOrigin.x} cy={vlOrigin.y} r="5" fill="#2e66b8" stroke="#ffffff" strokeWidth="1.5" />
            <circle cx={vmoOrigin.x} cy={vmoOrigin.y} r="5" fill="#2e66b8" stroke="#ffffff" strokeWidth="1.5" />
            {layers.deepLayer && (
              <circle cx={viOrigin.x} cy={viOrigin.y} r="5" fill="#2e66b8" stroke="#ffffff" strokeWidth="1.5" />
            )}
            <circle cx={tibialTuberosity.x} cy={tibialTuberosity.y} r="6.2" fill="#2e8b57" stroke="#ffffff" strokeWidth="1.8" />
          </g>
        )}

        {/* FORCE VECTORS */}
        {layers.vectors && (
          <g pointerEvents="none">
            {/* Superior central pull */}
            <line x1={patellaCenter.x} y1={patellaCenter.y - 14} x2={patellaCenter.x - 6} y2={patellaCenter.y - 64} stroke="#bb4d4d" strokeWidth="3" markerEnd="url(#quad-arrow-crimson)" />
            {/* VMO medial stabilization vector */}
            <line x1={patellaSupMed.x} y1={patellaSupMed.y} x2={patellaSupMed.x + 28} y2={patellaSupMed.y - 26} stroke="#2e8b57" strokeWidth="2.4" markerEnd="url(#quad-arrow-green)" />
            {/* VL superolateral pull vector */}
            <line x1={patellaSupLat.x} y1={patellaSupLat.y} x2={patellaSupLat.x - 24} y2={patellaSupLat.y - 34} stroke="#2e66b8" strokeWidth="2.4" markerEnd="url(#quad-arrow-blue)" />
          </g>
        )}

        {/* SIMPLIFIED FORM: Q-Angle Tracking */}
        {layers.simplifiedForm && (
          <g pointerEvents="none">
            <line x1={asis.x} y1={asis.y} x2={patellaCenter.x} y2={patellaCenter.y} stroke="#211D1B" strokeWidth="2" strokeDasharray="5 3" />
            <line x1={patellaCenter.x} y1={patellaCenter.y} x2={tibialTuberosity.x} y2={tibialTuberosity.y} stroke="#211D1B" strokeWidth="2" />
            <line x1={patellaCenter.x} y1={patellaCenter.y - 54} x2={patellaCenter.x} y2={patellaCenter.y} stroke="#C99A49" strokeWidth="1.6" strokeDasharray="3 2" />
            <rect x="172" y="428" width="256" height="32" rx="8" fill="#1F1B18" fillOpacity="0.9" />
            <text x="300" y="448" textAnchor="middle" fontSize="9.8" fontWeight="700" fill="#F6F1E9">
              {lang === 'zh'
                ? 'Q角力学追踪：VMO内拉对抗外侧牵拉'
                : 'Q-Angle Patellar Tracking Balance'}
            </text>
          </g>
        )}

        {/* NON-OVERLAPPING BILINGUAL LABELS */}
        {showLabels && (
          <g fontSize="10.2" fontWeight="600" fill="#211d1b" pointerEvents="none">
            {/* Left Side */}
            <line x1={aiis.x - 4} y1={aiis.y} x2="188" y2="86" stroke="#2e66b8" strokeWidth="1" />
            <rect x="16" y="68" width="172" height="36" rx="6" fill="#ffffff" fillOpacity="0.95" stroke="#2e66b8" />
            <circle cx="26" cy="80" r="3.2" fill="#2e66b8" />
            <text x="34" y="84">{lang === 'zh' ? '股直肌 · 髂前下棘(起点)' : 'Rectus Femoris · AIIS (O)'}</text>
            <text x="24" y="97" fontSize="9.2" fill="#5e5853">{lang === 'zh' ? '跨髋膝双关节 · 居中羽状肌' : 'Bi-articular Hip Flexor + Knee Ext.'}</text>

            <line x1="256" y1="216" x2="188" y2="210" stroke="#8e8781" strokeWidth="1" />
            <rect x="16" y="192" width="172" height="36" rx="6" fill="#ffffff" fillOpacity="0.95" stroke="#e7e1dd" />
            <text x="24" y="207" fill="#bb4d4d">{lang === 'zh' ? '股外侧肌 (外侧大容量)' : 'Vastus Lateralis'}</text>
            <text x="24" y="221" fontSize="9.2" fill="#5e5853">{lang === 'zh' ? '起: 大转子与粗线外侧唇' : 'O: Greater Troch. & Linea Aspera'}</text>

            <line x1={patellaCenter.x - 15} y1={patellaCenter.y} x2="188" y2="306" stroke="#c99a49" strokeWidth="1" />
            <rect x="16" y="288" width="172" height="36" rx="6" fill="#fffdf8" fillOpacity="0.96" stroke="#c99a49" />
            <text x="24" y="303" fill="#8f6b18">{lang === 'zh' ? '髌骨 · 股四头肌共腱' : 'Patella · Common Tendon'}</text>
            <text x="24" y="317" fontSize="9.2" fill="#5e5853">{lang === 'zh' ? '伸膝锁定髌骨向上滑移' : 'Glides Superiorly on Extension'}</text>

            {/* Right Side */}
            <line x1="296" y1="184" x2="412" y2="112" stroke="#8e8781" strokeWidth="1" />
            <rect x="412" y="94" width="172" height="36" rx="6" fill="#ffffff" fillOpacity="0.95" stroke="#e7e1dd" />
            <text x="420" y="109" fill="#8f2d2d">{lang === 'zh' ? '股中间肌 (深层居股骨前)' : 'Vastus Intermedius (Deep)'}</text>
            <text x="420" y="123" fontSize="9.2" fill="#2e66b8">{lang === 'zh' ? '起: 股骨干前外侧面 · 开关深层可见' : 'O: Ant. Femoral Shaft (Deep Layer)'}</text>

            <line x1="334" y1="244" x2="412" y2="232" stroke="#8e8781" strokeWidth="1" />
            <rect x="412" y="214" width="172" height="36" rx="6" fill="#ffffff" fillOpacity="0.95" stroke="#e7e1dd" />
            <text x="420" y="229" fill="#bb4d4d">{lang === 'zh' ? '股内侧肌斜头 (VMO)' : 'Vastus Medialis (VMO)'}</text>
            <text x="420" y="243" fontSize="9.2" fill="#5e5853">{lang === 'zh' ? '内侧拉稳髌骨防外移疼痛' : 'Medial Patellar Tracking Stabilizer'}</text>

            <line x1={tibialTuberosity.x + 6} y1={tibialTuberosity.y} x2="412" y2="354" stroke="#2e8b57" strokeWidth="1" />
            <rect x="412" y="336" width="172" height="36" rx="6" fill="#ffffff" fillOpacity="0.95" stroke="#2e8b57" />
            <circle cx="422" cy="348" r="3.2" fill="#2e8b57" />
            <text x="430" y="352">{lang === 'zh' ? '胫骨粗隆 (四头肌总止点)' : 'Tibial Tuberosity (Insertion)'}</text>
            <text x="420" y="365" fontSize="9.2" fill="#5e5853">{lang === 'zh' ? '经髌骨与髌韧带止于此' : 'I: Via Patellar Ligament'}</text>

            {layers.deepLayer && (
              <g>
                <line x1="292" y1="186" x2="188" y2="394" stroke="#c99a49" strokeWidth="1" />
                <rect x="16" y="376" width="172" height="36" rx="6" fill="#fffdf8" fillOpacity="0.96" stroke="#c99a49" />
                <text x="24" y="391" fill="#8f6b18">{lang === 'zh' ? '股神经支配 (L2–L4)' : 'Femoral Nerve (L2–L4)'}</text>
                <text x="24" y="405" fontSize="9.2" fill="#5e5853">{lang === 'zh' ? '股中间肌直接贴附股骨前' : 'Direct Anterior Femoral Belly'}</text>
              </g>
            )}
          </g>
        )}
      </svg>
    );
  },
);

QuadricepsAnimation.displayName = 'QuadricepsAnimation';
