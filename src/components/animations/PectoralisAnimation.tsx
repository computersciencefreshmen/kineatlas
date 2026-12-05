import React from 'react';
import type { Lang, TissueAnimationProps } from '../../types/anatomy';
import {
  fascicleLines,
  getContractionLevel,
  getTensionIntensity,
  lerp,
  lerpPoint,
  muscleBellyPath,
  rotatePoint,
  tensionColor,
  type Point2D,
} from '../../utils/kinematics';

interface CalloutProps {
  target: Point2D;
  box: Point2D;
  en: string;
  zh: string;
  latin?: string;
  lang: Lang;
  align?: 'left' | 'right';
  accent?: string;
}

function Callout({
  target,
  box,
  en,
  zh,
  latin,
  lang,
  align = 'left',
  accent = '#BB4D4D',
}: CalloutProps) {
  const title = lang === 'zh' ? zh : en;
  const width = Math.max(108, title.length * (lang === 'zh' ? 12.5 : 6.7) + 18);
  const height = latin ? 32 : 22;
  const rectX = align === 'right' ? box.x - width : box.x;
  const anchorX = align === 'right' ? rectX + width : rectX;
  const anchorY = box.y + height * 0.5;
  const elbowX = align === 'right' ? anchorX + 10 : anchorX - 10;

  return (
    <g pointerEvents="none">
      <polyline
        points={`${target.x.toFixed(1)},${target.y.toFixed(1)} ${elbowX.toFixed(1)},${anchorY.toFixed(1)} ${anchorX.toFixed(1)},${anchorY.toFixed(1)}`}
        fill="none"
        stroke="#8E8781"
        strokeWidth={1.1}
        strokeDasharray="2.5 2"
      />
      <circle cx={target.x} cy={target.y} r={3} fill={accent} stroke="#FFFFFF" strokeWidth={1.2} />
      <rect
        x={rectX}
        y={box.y}
        width={width}
        height={height}
        rx={6}
        fill="#FFFFFF"
        fillOpacity={0.93}
        stroke="#DDD5CE"
        strokeWidth={1}
      />
      <text
        x={rectX + 8}
        y={box.y + (latin ? 13 : 14.5)}
        fontSize={10.5}
        fontWeight={700}
        fill="#211D1B"
      >
        {title}
      </text>
      {latin && (
        <text x={rectX + 8} y={box.y + 25} fontSize={8.5} fontStyle="italic" fill="#6E6761">
          {latin}
        </text>
      )}
    </g>
  );
}

const SHOULDER_PIVOT: Point2D = { x: 314, y: 138 };

function buildHumerusPose(contraction: number) {
  // Horizontal abduction (6 deg) -> horizontal adduction + humeral flexion (74 deg) with anterior foreshortening
  const angleDeg = lerp(6, 74, contraction);
  const shaftLength = lerp(176, 138, contraction);
  const elbow = rotatePoint(
    SHOULDER_PIVOT.x,
    SHOULDER_PIVOT.y,
    SHOULDER_PIVOT.x + shaftLength,
    SHOULDER_PIVOT.y,
    angleDeg,
  );
  // Subtle proximal forearm cue flexing slightly anteriorly
  const forearmEnd = rotatePoint(
    elbow.x,
    elbow.y,
    elbow.x + 68,
    elbow.y,
    angleDeg - lerp(38, 65, contraction),
  );
  // Lateral lip of intertubercular sulcus rotating medially/anteriorly
  const sulcusUpper: Point2D = {
    x: lerp(320, 304, contraction),
    y: lerp(142, 148, contraction),
  };
  const sulcusLower: Point2D = {
    x: lerp(315, 298, contraction),
    y: lerp(172, 178, contraction),
  };

  return {
    angleDeg,
    shaftLength,
    elbow,
    forearmEnd,
    sulcusUpper,
    sulcusLower,
  };
}

const RIB_ROWS = [
  { rib: 1, yStem: 112, yLat: 116, xLat: 266 },
  { rib: 2, yStem: 144, yLat: 152, xLat: 282 },
  { rib: 3, yStem: 178, yLat: 188, xLat: 290 },
  { rib: 4, yStem: 214, yLat: 226, xLat: 292 },
  { rib: 5, yStem: 250, yLat: 264, xLat: 286 },
  { rib: 6, yStem: 284, yLat: 300, xLat: 274 },
];

export const PectoralisAnimation = React.forwardRef<SVGSVGElement, TissueAnimationProps>(
  function PectoralisAnimation({ phase, mode, layers, lang, compact = false }, ref) {
    const contraction = getContractionLevel(phase, mode);
    const tension = getTensionIntensity(phase, mode);
    const showLabels = layers.labels && !compact;

    const pose = buildHumerusPose(contraction);
    const ghostFrames = [0, 0.5, 1].map((t) => ({
      t,
      pose: buildHumerusPose(t),
      opacity: t === 0.5 ? 0.19 : 0.14,
    }));

    const coracoid: Point2D = { x: 268, y: 120 };
    const clavOriginMid: Point2D = { x: 194, y: 92 };
    const sternoOriginMid: Point2D = { x: 142, y: 196 };
    const abdOriginMid: Point2D = { x: 174, y: 298 };

    // Tendon convergence hubs before bilaminar twist onto sulcus
    const antTendonHub = lerpPoint(clavOriginMid, pose.sulcusLower, 0.72);
    const postTendonHub = lerpPoint(abdOriginMid, pose.sulcusUpper, 0.76);
    const midTendonHub = lerpPoint(sternoOriginMid, lerpPoint(pose.sulcusUpper, pose.sulcusLower, 0.5), 0.76);

    const bellyBulge = 0.22 + contraction * 0.72 + (mode === 'isometric' ? 0.16 : 0);
    const clavColor = tensionColor(tension * 0.96);
    const sternoColor = tensionColor(tension);
    const abdColor = tensionColor(tension * 0.88);
    const minorColor = tensionColor(0.32 + tension * 0.55);

    const superficialOpacity = layers.deepLayer ? 0.25 : 0.93;
    const adductionDeg = Math.round(lerp(8, 76, contraction));

    // Fascicles across the three distinct heads
    const clavFascicles = fascicleLines(clavOriginMid, antTendonHub, bellyBulge * 0.8, 22, 4, -4);
    const sternoUpperFascicles = fascicleLines({ x: 140, y: 150 }, midTendonHub, bellyBulge, 26, 4, -5);
    const sternoLowerFascicles = fascicleLines({ x: 144, y: 236 }, postTendonHub, bellyBulge, 26, 4, 6);
    const abdFascicles = fascicleLines(abdOriginMid, postTendonHub, bellyBulge * 0.75, 18, 3, 5);

    // Deep Pectoralis minor slips from ribs 3-5 -> coracoid process
    const minorSlips = [
      { rib: 3, origin: { x: 204, y: 188 } },
      { rib: 4, origin: { x: 208, y: 224 } },
      { rib: 5, origin: { x: 202, y: 258 } },
    ];

    return (
      <svg
        ref={ref}
        viewBox="0 0 600 480"
        className="w-full h-full select-none"
        fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
      >
        <defs>
          <linearGradient id="pec-grad-bone" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ECE8E1" />
            <stop offset="65%" stopColor="#DFDAD3" />
            <stop offset="100%" stopColor="#CEC6BC" />
          </linearGradient>
          <linearGradient id="pec-grad-cartilage" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#D8E0DF" />
            <stop offset="100%" stopColor="#E4DFD6" />
          </linearGradient>
          <linearGradient id="pec-grad-tendon" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#E9DFD0" />
            <stop offset="100%" stopColor="#F5EFE6" />
          </linearGradient>
          <marker
            id="pec-arrow-red"
            viewBox="0 0 10 10"
            refX="7.5"
            refY="5"
            markerWidth="6.5"
            markerHeight="6.5"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#BB4D4D" />
          </marker>
          <marker
            id="pec-arrow-blue"
            viewBox="0 0 10 10"
            refX="7.5"
            refY="5"
            markerWidth="6.5"
            markerHeight="6.5"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#2E66B8" />
          </marker>
          <marker
            id="pec-arrow-green"
            viewBox="0 0 10 10"
            refX="7.5"
            refY="5"
            markerWidth="6.5"
            markerHeight="6.5"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#2E8B57" />
          </marker>
        </defs>

        {/* Status angle pill */}
        <g transform="translate(22, 22)">
          <rect width={154} height={26} rx={13} fill="#FFFFFF" fillOpacity={0.88} stroke="#E4DDD6" />
          <text x={12} y={17} fontSize={10.5} fontWeight={700} fill="#4A433E">
            {lang === 'zh' ? `水平内收 ${adductionDeg}°` : `Horiz. Adduction ${adductionDeg}°`}
          </text>
        </g>

        {/* ONION SKIN: Ghosted humeral horizontal adduction arc */}
        {layers.onionSkin && (
          <g pointerEvents="none">
            <path
              d={`M ${ghostFrames[0].pose.elbow.x.toFixed(1)} ${ghostFrames[0].pose.elbow.y.toFixed(1)} Q 478 258 ${ghostFrames[2].pose.elbow.x.toFixed(1)} ${ghostFrames[2].pose.elbow.y.toFixed(1)}`}
              fill="none"
              stroke="#B5ADA3"
              strokeWidth={1.6}
              strokeDasharray="4 4"
              opacity={0.7}
            />
            {ghostFrames.map(({ t, pose: gp, opacity }) => (
              <g key={t} opacity={opacity}>
                <line
                  x1={SHOULDER_PIVOT.x}
                  y1={SHOULDER_PIVOT.y}
                  x2={gp.elbow.x}
                  y2={gp.elbow.y}
                  stroke="#B5ADA3"
                  strokeWidth={20}
                  strokeLinecap="round"
                />
                <line
                  x1={gp.elbow.x}
                  y1={gp.elbow.y}
                  x2={gp.forearmEnd.x}
                  y2={gp.forearmEnd.y}
                  stroke="#DFDAD3"
                  strokeWidth={13}
                  strokeLinecap="round"
                />
              </g>
            ))}
          </g>
        )}

        {/* OSTEOLOGY: Ribcage, Costal Cartilages 1-6, Sternum, Clavicle, Scapula */}
        <g id="pec-thorax-skeleton">
          {/* Posterior scapula shadow behind upper ribs */}
          <path
            d="M 220 124 L 304 128 L 298 228 L 236 218 Z"
            fill="#D4CDC4"
            fillOpacity={layers.deepLayer ? 0.85 : 0.45}
            stroke="#8E8781"
            strokeWidth={1.2}
          />
          {/* Acromion & Coracoid process */}
          <path
            d="M 278 86 L 308 86 C 314 90, 312 98, 302 98 L 278 96 Z"
            fill="#DFDAD3"
            stroke="#4A433E"
            strokeWidth={1.4}
          />
          <path
            d="M 282 112 C 272 112, 260 116, 260 122 C 260 128, 272 128, 282 124 Z"
            fill="#EAE6DF"
            stroke="#4A433E"
            strokeWidth={1.5}
          />

          {/* Ribs 1–6 & Costal Cartilages */}
          {RIB_ROWS.map((r) => {
            const cartEndX = lerp(138, r.xLat, 0.36);
            const cartEndY = lerp(r.yStem, r.yLat, 0.35);
            return (
              <g key={r.rib}>
                {/* Bony rib curving laterally */}
                <path
                  d={`M ${cartEndX.toFixed(1)} ${(cartEndY - 6).toFixed(1)}
                      C ${(r.xLat * 0.86).toFixed(1)} ${(r.yLat - 10).toFixed(1)}, ${r.xLat} ${(r.yLat - 4).toFixed(1)}, ${r.xLat} ${(r.yLat + 6).toFixed(1)}
                      C ${(r.xLat * 0.85).toFixed(1)} ${(r.yLat + 8).toFixed(1)}, ${cartEndX.toFixed(1)} ${(cartEndY + 7).toFixed(1)}, ${cartEndX.toFixed(1)} ${(cartEndY + 7).toFixed(1)} Z`}
                  fill="url(#pec-grad-bone)"
                  stroke={layers.deepLayer ? '#4A433E' : '#7A726B'}
                  strokeWidth={layers.deepLayer ? 1.5 : 1.1}
                />
                {/* Costal cartilage bridging rib to sternum */}
                <path
                  d={`M 136 ${(r.yStem - 5).toFixed(1)}
                      Q ${((136 + cartEndX) * 0.5).toFixed(1)} ${(r.yStem - 4).toFixed(1)} ${cartEndX.toFixed(1)} ${(cartEndY - 6).toFixed(1)}
                      L ${cartEndX.toFixed(1)} ${(cartEndY + 7).toFixed(1)}
                      Q ${((136 + cartEndX) * 0.5).toFixed(1)} ${(r.yStem + 8).toFixed(1)} 136 ${(r.yStem + 7).toFixed(1)} Z`}
                  fill="url(#pec-grad-cartilage)"
                  stroke={layers.deepLayer ? '#4A433E' : '#8E8781'}
                  strokeWidth={layers.deepLayer ? 1.4 : 1.1}
                />
              </g>
            );
          })}

          {/* Rectus sheath / abdominal aponeurosis base */}
          <path
            d="M 126 292 L 222 296 L 214 338 L 126 334 Z"
            fill="#ECE6DC"
            fillOpacity={0.75}
            stroke="#B5ADA3"
            strokeWidth={1.1}
            strokeDasharray="3 2"
          />

          {/* Sternum (Manubrium, Body, Xiphoid) */}
          <path
            d="M 108 94 C 118 100, 134 100, 144 94 L 146 126 L 138 136 L 139 286 L 131 292 L 128 318 L 122 318 L 120 292 L 113 286 L 114 136 L 106 126 Z"
            fill="url(#pec-grad-bone)"
            stroke="#4A433E"
            strokeWidth={1.8}
            strokeLinejoin="round"
          />
          {/* Sternal angle (Angle of Louis) */}
          <line x1={114} y1={136} x2={138} y2={136} stroke="#8E8781" strokeWidth={1.4} />

          {/* Clavicle (S-curved collar bone) */}
          <path
            d="M 138 92 C 176 76, 218 78, 256 84 C 276 87, 288 83, 294 86 C 296 92, 292 98, 282 97 C 254 94, 218 92, 182 97 C 162 100, 148 105, 138 102 Z"
            fill="url(#pec-grad-bone)"
            stroke="#4A433E"
            strokeWidth={1.8}
            strokeLinejoin="round"
          />
        </g>

        {/* DEEP LAYER: Pectoralis Minor (Ribs 3-5 -> Coracoid Process) */}
        <g opacity={layers.deepLayer ? 1 : 0.35}>
          {minorSlips.map((slip) => {
            const pBelly = muscleBellyPath(slip.origin, coracoid, 0.25 + contraction * 0.25, 13, 2);
            return (
              <g key={slip.rib}>
                <path
                  d={pBelly}
                  fill={minorColor}
                  stroke={layers.deepLayer ? '#5E2020' : '#8A4848'}
                  strokeWidth={layers.deepLayer ? 1.6 : 1}
                />
                {fascicleLines(slip.origin, coracoid, 0.25, 13, 3, 2).map((d, i) => (
                  <path
                    key={i}
                    d={d}
                    fill="none"
                    stroke="#F4D3D3"
                    strokeWidth={0.95}
                    opacity={layers.deepLayer ? 0.75 : 0.3}
                  />
                ))}
              </g>
            );
          })}
        </g>

        {/* OSTEOLOGY: Moving Humerus & Proximal Forearm */}
        <g id="pec-humerus">
          {/* Glenoid cup */}
          <path
            d="M 297 124 C 306 132, 306 150, 296 158"
            fill="none"
            stroke="#B5ADA3"
            strokeWidth={4.5}
            strokeLinecap="round"
          />
          {/* Humerus shaft rotating around SHOULDER_PIVOT */}
          <g transform={`rotate(${pose.angleDeg}, ${SHOULDER_PIVOT.x}, ${SHOULDER_PIVOT.y})`}>
            <path
              d={`M ${SHOULDER_PIVOT.x - 12} ${SHOULDER_PIVOT.y - 12}
                  C ${SHOULDER_PIVOT.x - 2} ${SHOULDER_PIVOT.y - 24}, ${SHOULDER_PIVOT.x + 20} ${SHOULDER_PIVOT.y - 20}, ${SHOULDER_PIVOT.x + 24} ${SHOULDER_PIVOT.y - 6}
                  L ${SHOULDER_PIVOT.x + pose.shaftLength - 14} ${SHOULDER_PIVOT.y - 9}
                  C ${SHOULDER_PIVOT.x + pose.shaftLength} ${SHOULDER_PIVOT.y - 14}, ${SHOULDER_PIVOT.x + pose.shaftLength + 10} ${SHOULDER_PIVOT.y - 4}, ${SHOULDER_PIVOT.x + pose.shaftLength + 8} ${SHOULDER_PIVOT.y + 6}
                  C ${SHOULDER_PIVOT.x + pose.shaftLength + 6} ${SHOULDER_PIVOT.y + 15}, ${SHOULDER_PIVOT.x + pose.shaftLength - 6} ${SHOULDER_PIVOT.y + 14}, ${SHOULDER_PIVOT.x + pose.shaftLength - 16} ${SHOULDER_PIVOT.y + 10}
                  L ${SHOULDER_PIVOT.x + 18} ${SHOULDER_PIVOT.y + 13}
                  C ${SHOULDER_PIVOT.x + 4} ${SHOULDER_PIVOT.y + 20}, ${SHOULDER_PIVOT.x - 14} ${SHOULDER_PIVOT.y + 12}, ${SHOULDER_PIVOT.x - 12} ${SHOULDER_PIVOT.y - 12} Z`}
              fill="url(#pec-grad-bone)"
              stroke="#4A433E"
              strokeWidth={1.8}
              strokeLinejoin="round"
            />
            {/* Intertubercular sulcus groove */}
            <line
              x1={SHOULDER_PIVOT.x + 8}
              y1={SHOULDER_PIVOT.y - 2}
              x2={SHOULDER_PIVOT.x + 36}
              y2={SHOULDER_PIVOT.y - 2}
              stroke="#B5ADA3"
              strokeWidth={3.5}
              strokeLinecap="round"
            />
          </g>
          {/* Forearm continuation cue */}
          <line
            x1={pose.elbow.x}
            y1={pose.elbow.y}
            x2={pose.forearmEnd.x}
            y2={pose.forearmEnd.y}
            stroke="#DFDAD3"
            strokeWidth={13}
            strokeLinecap="round"
          />
          <line
            x1={pose.elbow.x}
            y1={pose.elbow.y}
            x2={pose.forearmEnd.x}
            y2={pose.forearmEnd.y}
            stroke="#4A433E"
            strokeWidth={1.5}
            strokeLinecap="round"
          />
        </g>

        {/* SUPERFICIAL MUSCLE: Pectoralis Major (3 Heads + Bilaminar Tendon Twist) */}
        <g id="pec-superficial-muscle" opacity={superficialOpacity}>
          {/* 1. Posterior Lamina (Abdominal + lower sternocostal twisting upward behind anterior lamina) */}
          <path
            d={`M ${postTendonHub.x.toFixed(1)} ${(postTendonHub.y + 10).toFixed(1)}
                Q ${((postTendonHub.x + pose.sulcusUpper.x) * 0.5).toFixed(1)} ${(postTendonHub.y - 8).toFixed(1)} ${pose.sulcusUpper.x.toFixed(1)} ${pose.sulcusUpper.y.toFixed(1)}
                L ${(pose.sulcusUpper.x + 3).toFixed(1)} ${(pose.sulcusUpper.y + 14).toFixed(1)}
                L ${postTendonHub.x.toFixed(1)} ${(postTendonHub.y + 20).toFixed(1)} Z`}
            fill="url(#pec-grad-tendon)"
            stroke="#8E8070"
            strokeWidth={1.3}
          />

          {/* 3. Abdominal Part (Pars abdominalis) */}
          <path
            d={`M 148 292
                Q 214 252 ${postTendonHub.x.toFixed(1)} ${(postTendonHub.y + 8).toFixed(1)}
                L ${(postTendonHub.x + 2).toFixed(1)} ${(postTendonHub.y + 20).toFixed(1)}
                Q 226 286 196 308 Z`}
            fill={abdColor}
            stroke="#6E2323"
            strokeWidth={1.5}
            strokeLinejoin="round"
          />
          {abdFascicles.map((d, i) => (
            <path key={i} d={d} fill="none" stroke="#F4D3D3" strokeWidth={1.05} opacity={0.62} />
          ))}

          {/* 2. Sternocostal Head (Pars sternocostalis) */}
          <path
            d={`M 136 128
                Q 206 136 ${midTendonHub.x.toFixed(1)} ${(midTendonHub.y - 14).toFixed(1)}
                L ${postTendonHub.x.toFixed(1)} ${(postTendonHub.y + 12).toFixed(1)}
                Q 208 242 142 278
                C 138 232, 136 178, 136 128 Z`}
            fill={sternoColor}
            stroke="#6E2323"
            strokeWidth={1.6}
            strokeLinejoin="round"
          />
          {sternoUpperFascicles.map((d, i) => (
            <path key={i} d={d} fill="none" stroke="#F4D3D3" strokeWidth={1.1} opacity={0.68} />
          ))}
          {sternoLowerFascicles.map((d, i) => (
            <path key={i} d={d} fill="none" stroke="#F4D3D3" strokeWidth={1.1} opacity={0.68} />
          ))}

          {/* Anterior Lamina (Clavicular + upper sternocostal sweeping downward in front of posterior lamina) */}
          <path
            d={`M ${antTendonHub.x.toFixed(1)} ${(antTendonHub.y - 10).toFixed(1)}
                L ${pose.sulcusLower.x.toFixed(1)} ${(pose.sulcusLower.y - 12).toFixed(1)}
                L ${pose.sulcusLower.x.toFixed(1)} ${(pose.sulcusLower.y + 4).toFixed(1)}
                L ${antTendonHub.x.toFixed(1)} ${(antTendonHub.y + 8).toFixed(1)} Z`}
            fill="url(#pec-grad-tendon)"
            stroke="#8E8070"
            strokeWidth={1.3}
          />

          {/* 1. Clavicular Head (Pars clavicularis) */}
          <path
            d={`M 150 96
                C 182 88, 212 88, 232 94
                Q 264 126 ${antTendonHub.x.toFixed(1)} ${(antTendonHub.y - 9).toFixed(1)}
                L ${(antTendonHub.x - 4).toFixed(1)} ${(antTendonHub.y + 8).toFixed(1)}
                Q 208 124 148 118 Z`}
            fill={clavColor}
            stroke="#6E2323"
            strokeWidth={1.6}
            strokeLinejoin="round"
          />
          {clavFascicles.map((d, i) => (
            <path key={i} d={d} fill="none" stroke="#F4D3D3" strokeWidth={1.1} opacity={0.7} />
          ))}
        </g>

        {/* ORIGIN & INSERTION ZONES */}
        {layers.originInsertion && (
          <g pointerEvents="none">
            {/* Origins (#2E66B8) */}
            <path
              d="M 152 96 Q 192 90 228 94"
              fill="none"
              stroke="#2E66B8"
              strokeWidth={6}
              strokeLinecap="round"
            />
            <path
              d="M 138 134 L 140 272"
              fill="none"
              stroke="#2E66B8"
              strokeWidth={6}
              strokeLinecap="round"
            />
            <path
              d="M 152 294 L 194 304"
              fill="none"
              stroke="#2E66B8"
              strokeWidth={5.5}
              strokeLinecap="round"
            />
            {layers.deepLayer &&
              minorSlips.map((s) => (
                <circle
                  key={s.rib}
                  cx={s.origin.x}
                  cy={s.origin.y}
                  r={4.5}
                  fill="#2E66B8"
                  stroke="#FFFFFF"
                  strokeWidth={1.4}
                />
              ))}

            {/* Insertions (#2E8B57) */}
            <line
              x1={pose.sulcusUpper.x}
              y1={pose.sulcusUpper.y}
              x2={pose.sulcusLower.x}
              y2={pose.sulcusLower.y}
              stroke="#2E8B57"
              strokeWidth={6.5}
              strokeLinecap="round"
            />
            {layers.deepLayer && (
              <circle cx={coracoid.x} cy={coracoid.y} r={5.5} fill="#2E8B57" stroke="#FFFFFF" strokeWidth={1.5} />
            )}
          </g>
        )}

        {/* DIRECTIONAL FORCE VECTORS */}
        {layers.vectors && (
          <g pointerEvents="none">
            {/* 3 Converging Prime Mover Lines of Pull (#BB4D4D) */}
            <line
              x1={232}
              y1={112}
              x2={pose.sulcusLower.x - 10}
              y2={pose.sulcusLower.y - 4}
              stroke="#BB4D4D"
              strokeWidth={2.5}
              markerEnd="url(#pec-arrow-red)"
            />
            <line
              x1={198}
              y1={192}
              x2={pose.sulcusUpper.x - 12}
              y2={(pose.sulcusUpper.y + pose.sulcusLower.y) * 0.5}
              stroke="#BB4D4D"
              strokeWidth={2.8}
              markerEnd="url(#pec-arrow-red)"
            />
            <line
              x1={212}
              y1={266}
              x2={pose.sulcusUpper.x - 12}
              y2={pose.sulcusUpper.y + 4}
              stroke="#BB4D4D"
              strokeWidth={2.4}
              markerEnd="url(#pec-arrow-red)"
            />
            {/* Horizontal adduction sweep vector at distal humerus */}
            <path
              d={`M ${(pose.elbow.x + 14).toFixed(1)} ${(pose.elbow.y + 12).toFixed(1)}
                  Q ${(pose.elbow.x - 12).toFixed(1)} ${(pose.elbow.y + 38).toFixed(1)} ${(pose.elbow.x - 42).toFixed(1)} ${(pose.elbow.y + 30).toFixed(1)}`}
              fill="none"
              stroke="#BB4D4D"
              strokeWidth={2.7}
              markerEnd="url(#pec-arrow-red)"
            />
            {/* Synergist (#2E66B8): Anterior Deltoid / Pectoralis Minor */}
            <line
              x1={layers.deepLayer ? 226 : 292}
              y1={layers.deepLayer ? 210 : 102}
              x2={layers.deepLayer ? coracoid.x - 2 : pose.sulcusUpper.x + 12}
              y2={layers.deepLayer ? coracoid.y + 8 : pose.sulcusUpper.y + 18}
              stroke="#2E66B8"
              strokeWidth={2.4}
              markerEnd="url(#pec-arrow-blue)"
            />
            {/* Antagonist (#2E8B57): Posterior Deltoid / Latissimus outward counter-pull */}
            <line
              x1={pose.elbow.x - 12}
              y1={pose.elbow.y - 16}
              x2={pose.elbow.x + 32}
              y2={pose.elbow.y - 38}
              stroke="#2E8B57"
              strokeWidth={2.3}
              strokeDasharray="4 2"
              markerEnd="url(#pec-arrow-green)"
            />
          </g>
        )}

        {/* SIMPLIFIED FORM: Geometric Converging Fan / Trapezoid Planes */}
        {layers.simplifiedForm && (
          <g pointerEvents="none">
            {/* Plane 1: Clavicular Trapezoid (flexion + adduction slope) */}
            <polygon
              points={`152,92 232,92 ${pose.sulcusLower.x.toFixed(1)},${(pose.sulcusLower.y - 2).toFixed(1)} 150,118`}
              fill="#BB4D4D"
              fillOpacity={0.14}
              stroke="#BB4D4D"
              strokeWidth={1.6}
              strokeDasharray="5 3"
            />
            {/* Plane 2: Sternocostal Fan Plane */}
            <polygon
              points={`140,130 ${pose.sulcusUpper.x.toFixed(1)},${(pose.sulcusUpper.y + 4).toFixed(1)} ${pose.sulcusLower.x.toFixed(1)},${(pose.sulcusLower.y - 4).toFixed(1)} 142,270`}
              fill="#2E66B8"
              fillOpacity={0.12}
              stroke="#2E66B8"
              strokeWidth={1.6}
              strokeDasharray="5 3"
            />
            {/* Plane 3: Abdominal Ascending Triangle (twisting upward) */}
            <polygon
              points={`152,294 202,304 ${pose.sulcusUpper.x.toFixed(1)},${(pose.sulcusUpper.y + 6).toFixed(1)}`}
              fill="#C99A49"
              fillOpacity={0.18}
              stroke="#C99A49"
              strokeWidth={1.6}
              strokeDasharray="5 3"
            />
            {/* Line-of-pull centroid axes */}
            <line
              x1={188}
              y1={104}
              x2={pose.sulcusLower.x}
              y2={pose.sulcusLower.y - 4}
              stroke="#BB4D4D"
              strokeWidth={1.8}
              markerEnd="url(#pec-arrow-red)"
            />
            <line
              x1={144}
              y1={200}
              x2={pose.sulcusUpper.x}
              y2={(pose.sulcusUpper.y + pose.sulcusLower.y) * 0.5}
              stroke="#2E66B8"
              strokeWidth={1.8}
              markerEnd="url(#pec-arrow-blue)"
            />
            <line
              x1={178}
              y1={296}
              x2={pose.sulcusUpper.x}
              y2={pose.sulcusUpper.y + 4}
              stroke="#C99A49"
              strokeWidth={1.8}
            />
            {/* Mechanical summary pill */}
            <rect x={22} y={422} width={274} height={36} rx={8} fill="#FFFFFF" fillOpacity={0.93} stroke="#DDD5CE" />
            <text x={32} y={438} fontSize={10} fontWeight={700} fill="#211D1B">
              {lang === 'zh'
                ? '三束梯形平面 · 180° 双层腱交叉'
                : '3 Converging Fan Planes · 180° Bilaminar Twist'}
            </text>
            <text x={32} y={451} fontSize={8.7} fill="#5E5853">
              {lang === 'zh'
                ? '锁骨部助屈肩，胸肋与腹部交叉上止于大结节嵴'
                : 'Clavicular assists flexion; abdominal twists superiorly'}
            </text>
          </g>
        )}

        {/* BILINGUAL ANATOMICAL CALLOUT LABELS */}
        {showLabels && (
          <g>
            <Callout
              target={{ x: 192, y: 94 }}
              box={{ x: 16, y: 56 }}
              en="Clavicular Head"
              zh="锁骨头"
              latin="Pars clavicularis"
              lang={lang}
              align="left"
              accent="#2E66B8"
            />
            <Callout
              target={{ x: 186, y: 196 }}
              box={{ x: 16, y: 176 }}
              en="Sternocostal Head"
              zh="胸肋部 (1-6 肋软骨)"
              latin="Pars sternocostalis"
              lang={lang}
              align="left"
              accent="#BB4D4D"
            />
            <Callout
              target={{ x: 176, y: 298 }}
              box={{ x: 16, y: 344 }}
              en="Abdominal Part"
              zh="腹部 (腹直肌鞘)"
              latin="Pars abdominalis"
              lang={lang}
              align="left"
              accent="#C99A49"
            />
            <Callout
              target={lerpPoint(postTendonHub, pose.sulcusUpper, 0.5)}
              box={{ x: 378, y: 56 }}
              en="Bilaminar Tendon Twist"
              zh="双层肌腱 180° 交叉"
              latin="Lamina anterior & posterior"
              lang={lang}
              align="left"
              accent="#C99A49"
            />
            <Callout
              target={pose.sulcusLower}
              box={{ x: 392, y: 112 }}
              en="Intertubercular Sulcus"
              zh="结节间沟外侧唇"
              latin="Crista tuberculi majoris"
              lang={lang}
              align="left"
              accent="#2E8B57"
            />
            {layers.deepLayer && (
              <Callout
                target={{ x: 232, y: 172 }}
                box={{ x: 382, y: 344 }}
                en="Pectoralis Minor (Deep)"
                zh="胸小肌 (第3-5肋→喙突)"
                latin="M. pectoralis minor"
                lang={lang}
                align="left"
                accent="#BB4D4D"
              />
            )}
          </g>
        )}
      </svg>
    );
  },
);

PectoralisAnimation.displayName = 'PectoralisAnimation';
export default PectoralisAnimation;
