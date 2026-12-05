import React from 'react';
import type { Lang, TissueAnimationProps } from '../../types/anatomy';
import {
  fascicleLines,
  getContractionLevel,
  getTensionIntensity,
  lerp,
  lerpPoint,
  muscleBellyPath,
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

const RADIAL_HEAD: Point2D = { x: 320, y: 114 };
const ULNAR_HEAD: Point2D = { x: 274, y: 356 };
const ULNAR_TOP: Point2D = { x: 266, y: 108 };

function buildRadiusPose(contraction: number) {
  const twistDeg = lerp(0, 165, contraction);
  const rad = (twistDeg * Math.PI) / 180;
  // Distal radius sweeps anteriorly around the stationary ulnar head
  const distalCenter: Point2D = {
    x: 284 + 58 * Math.cos(rad),
    y: 356 + 11 * Math.sin(rad),
  };
  const neckPoint: Point2D = {
    x: lerp(318, 307, contraction),
    y: 145,
  };
  const radialTuberosity: Point2D = {
    x: lerp(314, 301, contraction),
    y: 152,
  };
  const pronatorInsertion: Point2D = {
    x: lerp(neckPoint.x, distalCenter.x, 0.43) + 6 * Math.cos(rad),
    y: lerp(neckPoint.y, distalCenter.y, 0.43) + 3 * Math.sin(rad),
  };
  const pqTop: Point2D = lerpPoint(neckPoint, distalCenter, 0.75);
  const pqBottom: Point2D = lerpPoint(neckPoint, distalCenter, 0.93);

  return {
    twistDeg,
    rad,
    distalCenter,
    neckPoint,
    radialTuberosity,
    pronatorInsertion,
    pqTop,
    pqBottom,
  };
}

export const ForearmPronationAnimation = React.forwardRef<SVGSVGElement, TissueAnimationProps>(
  function ForearmPronationAnimation({ phase, mode, layers, lang, compact = false }, ref) {
    const contraction = getContractionLevel(phase, mode);
    const pronatorTension = getTensionIntensity(phase, mode);
    // Alternating tension: Supinator peaks as forearm returns toward supination (contraction -> 0)
    const supinatorTension =
      mode === 'isometric'
        ? 0.45 + 0.3 * Math.sin(phase * Math.PI * 2)
        : 0.16 + 0.84 * (1 - contraction);

    const showLabels = layers.labels && !compact;
    const pose = buildRadiusPose(contraction);
    const ghostFrames = [0, 0.5, 1].map((t) => ({
      t,
      pose: buildRadiusPose(t),
      opacity: t === 0.5 ? 0.19 : 0.14,
    }));

    const medialEpicondyle: Point2D = { x: 226, y: 94 };
    const lateralEpicondyle: Point2D = { x: 348, y: 92 };

    // Muscle shapes
    const ptOrigin: Point2D = { x: 230, y: 98 };
    const ptBulge = 0.22 + contraction * 0.65 + (mode === 'isometric' ? 0.15 : 0);
    const ptPath = muscleBellyPath(ptOrigin, pose.pronatorInsertion, ptBulge, 20, -4);
    const ptFascicles = fascicleLines(ptOrigin, pose.pronatorInsertion, ptBulge, 20, 4, -4);

    // Pronator quadratus (transverse sheet near distal forearm)
    const pqUlnaTop: Point2D = { x: 270, y: 296 };
    const pqUlnaBottom: Point2D = { x: 274, y: 338 };
    const pqPath = [
      `M ${pqUlnaTop.x} ${pqUlnaTop.y}`,
      `Q ${((pqUlnaTop.x + pose.pqTop.x) * 0.5).toFixed(1)} ${(pqUlnaTop.y + 4).toFixed(1)} ${pose.pqTop.x.toFixed(1)} ${pose.pqTop.y.toFixed(1)}`,
      `L ${pose.pqBottom.x.toFixed(1)} ${pose.pqBottom.y.toFixed(1)}`,
      `Q ${((pqUlnaBottom.x + pose.pqBottom.x) * 0.5).toFixed(1)} ${(pqUlnaBottom.y + 5).toFixed(1)} ${pqUlnaBottom.x} ${pqUlnaBottom.y}`,
      'Z',
    ].join(' ');

    // Supinator wrapping lateral epicondyle & proximal ulna around radial neck
    const supPath = muscleBellyPath(lateralEpicondyle, pose.radialTuberosity, 0.2 + (1 - contraction) * 0.55, 19, 8);
    const supFascicles = fascicleLines(
      lateralEpicondyle,
      pose.radialTuberosity,
      0.2 + (1 - contraction) * 0.55,
      19,
      3,
      8,
    );

    const pronatorColor = tensionColor(pronatorTension);
    const supinatorColor = tensionColor(supinatorTension);
    const superficialOpacity = layers.deepLayer ? 0.25 : 0.92;

    // Interosseous membrane fibers between ulna & radius shafts
    const membraneIndices = [0.22, 0.31, 0.4, 0.49, 0.58, 0.67, 0.76, 0.85];
    const membraneFibers = membraneIndices.map((t) => {
      const rPt = lerpPoint(pose.neckPoint, pose.distalCenter, t);
      const uPt = lerpPoint(ULNAR_TOP, ULNAR_HEAD, Math.min(0.92, t + 0.09));
      return { rPt, uPt };
    });

    // Hand / palm orientation geometry
    const handLeftX = Math.min(ULNAR_HEAD.x, pose.distalCenter.x) - 8;
    const handRightX = Math.max(ULNAR_HEAD.x, pose.distalCenter.x) + 8;
    const handCenterX = (handLeftX + handRightX) * 0.5;
    const handWidth = Math.max(24, handRightX - handLeftX);
    const isPronated = contraction >= 0.5;
    const thumbX = pose.distalCenter.x + Math.cos(pose.rad) * 20;
    const thumbY = 408 + Math.sin(pose.rad) * 6;
    const pronationDeg = Math.round(pose.twistDeg);

    // Ribbon twist coordinates for Simplified Form
    const ribbonTopL: Point2D = { x: 286, y: 122 };
    const ribbonTopR: Point2D = { x: 332, y: 122 };
    const ribbonBotR: Point2D = { x: pose.distalCenter.x + 12, y: 342 };
    const ribbonBotL: Point2D = { x: pose.distalCenter.x - 16, y: 342 };
    const ribbonMid = lerpPoint(
      { x: (ribbonTopL.x + ribbonTopR.x) * 0.5, y: 122 },
      { x: (ribbonBotL.x + ribbonBotR.x) * 0.5, y: 342 },
      0.52,
    );

    return (
      <svg
        ref={ref}
        viewBox="0 0 600 480"
        className="w-full h-full select-none"
        fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
      >
        <defs>
          <linearGradient id="pronation-grad-bone" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#ECE8E1" />
            <stop offset="65%" stopColor="#DFDAD3" />
            <stop offset="100%" stopColor="#CDC5BB" />
          </linearGradient>
          <linearGradient id="pronation-grad-membrane" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#F4EFE6" stopOpacity={0.85} />
            <stop offset="100%" stopColor="#D6CCBC" stopOpacity={0.65} />
          </linearGradient>
          <marker
            id="pronation-arrow-red"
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
            id="pronation-arrow-blue"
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
            id="pronation-arrow-green"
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

        {/* Status angle & palm state pill */}
        <g transform="translate(22, 22)">
          <rect width={186} height={26} rx={13} fill="#FFFFFF" fillOpacity={0.88} stroke="#E4DDD6" />
          <text x={12} y={17} fontSize={10.5} fontWeight={700} fill="#4A433E">
            {lang === 'zh'
              ? `${isPronated ? '旋前' : '旋后'}位移 ${pronationDeg}°`
              : `${isPronated ? 'Pronation' : 'Supination'} ${pronationDeg}°`}
          </text>
        </g>

        {/* ONION SKIN: Ghosted radial sweep frames */}
        {layers.onionSkin && (
          <g pointerEvents="none">
            <path
              d={`M ${ghostFrames[0].pose.distalCenter.x.toFixed(1)} ${ghostFrames[0].pose.distalCenter.y.toFixed(1)}
                  A 58 14 0 0 1 ${ghostFrames[2].pose.distalCenter.x.toFixed(1)} ${ghostFrames[2].pose.distalCenter.y.toFixed(1)}`}
              fill="none"
              stroke="#B5ADA3"
              strokeWidth={1.6}
              strokeDasharray="4 4"
              opacity={0.7}
            />
            {ghostFrames.map(({ t, pose: gp, opacity }) => (
              <g key={t} opacity={opacity}>
                <line
                  x1={RADIAL_HEAD.x}
                  y1={RADIAL_HEAD.y}
                  x2={gp.distalCenter.x}
                  y2={gp.distalCenter.y}
                  stroke="#B5ADA3"
                  strokeWidth={13}
                  strokeLinecap="round"
                />
                <circle cx={gp.distalCenter.x} cy={gp.distalCenter.y} r={9} fill="#DFDAD3" />
              </g>
            ))}
          </g>
        )}

        {/* OSTEOLOGY: Distal Humerus */}
        <g id="pronation-humerus">
          <path
            d="M 264 34 L 318 34 L 324 72 C 336 80, 352 84, 352 93 C 352 101, 338 103, 330 107 C 318 112, 304 110, 294 106 C 280 112, 260 112, 246 105 C 234 102, 220 101, 221 92 C 222 83, 240 80, 256 72 Z"
            fill="url(#pronation-grad-bone)"
            stroke="#4A433E"
            strokeWidth={1.8}
            strokeLinejoin="round"
          />
          {/* Trochlea & Capitulum joint surfaces */}
          <ellipse cx={268} cy={104} rx={17} ry={8} fill="#D5CEC5" stroke="#4A433E" strokeWidth={1.3} />
          <circle cx={320} cy={103} r={10} fill="#EAE6DF" stroke="#4A433E" strokeWidth={1.3} />
        </g>

        {/* OSTEOLOGY: Stationary Ulna */}
        <g id="pronation-ulna">
          <path
            d={`M 250 104
                C 256 96, 280 96, 286 106
                C 292 118, 284 134, 281 154
                L 280 342
                C 282 352, 282 362, 274 364
                C 266 364, 264 352, 266 342
                L 262 152
                C 256 132, 246 116, 250 104 Z`}
            fill="#D8D1C7"
            stroke="#4A433E"
            strokeWidth={1.7}
            strokeLinejoin="round"
          />
          {/* Ulnar styloid */}
          <path d="M 266 358 L 264 369 L 270 364 Z" fill="#D8D1C7" stroke="#4A433E" strokeWidth={1.2} />
        </g>

        {/* DEEP LAYER: Interosseous Membrane & Oblique Cord */}
        <g opacity={layers.deepLayer ? 1 : 0.42}>
          {/* Oblique cord */}
          <line
            x1={282}
            y1={134}
            x2={pose.radialTuberosity.x}
            y2={pose.radialTuberosity.y + 8}
            stroke={layers.deepLayer ? '#C99A49' : '#B5ADA3'}
            strokeWidth={layers.deepLayer ? 3.2 : 2}
            strokeLinecap="round"
          />
          {/* Interosseous membrane polygon + oblique tautening fibers */}
          <polygon
            points={`${membraneFibers[0].uPt.x.toFixed(1)},${membraneFibers[0].uPt.y.toFixed(1)} ${membraneFibers[0].rPt.x.toFixed(1)},${membraneFibers[0].rPt.y.toFixed(1)} ${membraneFibers[membraneFibers.length - 1].rPt.x.toFixed(1)},${membraneFibers[membraneFibers.length - 1].rPt.y.toFixed(1)} ${membraneFibers[membraneFibers.length - 1].uPt.x.toFixed(1)},${membraneFibers[membraneFibers.length - 1].uPt.y.toFixed(1)}`}
            fill="url(#pronation-grad-membrane)"
            stroke="none"
          />
          {membraneFibers.map((f, idx) => (
            <line
              key={idx}
              x1={f.rPt.x}
              y1={f.rPt.y}
              x2={f.uPt.x}
              y2={f.uPt.y}
              stroke={layers.deepLayer ? '#A57E38' : '#A99F92'}
              strokeWidth={layers.deepLayer ? 1.8 : 1.1}
              strokeDasharray={layers.deepLayer ? undefined : '3 2'}
            />
          ))}
        </g>

        {/* OSTEOLOGY: Pivoting & Crossing Radius */}
        <g id="pronation-radius">
          <path
            d={`M ${RADIAL_HEAD.x - 13} ${RADIAL_HEAD.y - 6}
                L ${RADIAL_HEAD.x + 13} ${RADIAL_HEAD.y - 6}
                L ${RADIAL_HEAD.x + 12} ${RADIAL_HEAD.y + 6}
                L ${pose.neckPoint.x + 7} ${pose.neckPoint.y}
                Q ${(lerp(pose.neckPoint.x, pose.distalCenter.x, 0.5) + 12 * Math.cos(pose.rad)).toFixed(1)} ${lerp(pose.neckPoint.y, pose.distalCenter.y, 0.5).toFixed(1)} ${(pose.distalCenter.x + 13).toFixed(1)} ${(pose.distalCenter.y - 6).toFixed(1)}
                C ${(pose.distalCenter.x + 15).toFixed(1)} ${(pose.distalCenter.y + 8).toFixed(1)}, ${(pose.distalCenter.x - 15).toFixed(1)} ${(pose.distalCenter.y + 8).toFixed(1)}, ${(pose.distalCenter.x - 13).toFixed(1)} ${(pose.distalCenter.y - 6).toFixed(1)}
                Q ${(lerp(pose.neckPoint.x, pose.distalCenter.x, 0.5) - 6 * Math.cos(pose.rad)).toFixed(1)} ${lerp(pose.neckPoint.y, pose.distalCenter.y, 0.5).toFixed(1)} ${pose.neckPoint.x - 7} ${pose.neckPoint.y}
                L ${RADIAL_HEAD.x - 12} ${RADIAL_HEAD.y + 6} Z`}
            fill="url(#pronation-grad-bone)"
            stroke="#4A433E"
            strokeWidth={1.8}
            strokeLinejoin="round"
          />
          {/* Radial tuberosity bump */}
          <ellipse
            cx={pose.radialTuberosity.x}
            cy={pose.radialTuberosity.y}
            rx={5}
            ry={6.5}
            fill="#C7BFB4"
            stroke="#4A433E"
            strokeWidth={1.1}
          />
          {/* Radial styloid */}
          <path
            d={`M ${(pose.distalCenter.x + 8 * Math.cos(pose.rad)).toFixed(1)} ${(pose.distalCenter.y + 3).toFixed(1)}
                L ${(pose.distalCenter.x + 14 * Math.cos(pose.rad)).toFixed(1)} ${(pose.distalCenter.y + 13).toFixed(1)}
                L ${(pose.distalCenter.x + 2 * Math.cos(pose.rad)).toFixed(1)} ${(pose.distalCenter.y + 6).toFixed(1)} Z`}
            fill="#DFDAD3"
            stroke="#4A433E"
            strokeWidth={1.2}
          />
        </g>

        {/* DEEP LAYER: Annular Ligament collar around radial head */}
        <g opacity={layers.deepLayer ? 1 : 0.45}>
          <path
            d={`M ${RADIAL_HEAD.x - 17} ${RADIAL_HEAD.y - 5}
                C ${RADIAL_HEAD.x - 14} ${RADIAL_HEAD.y + 9}, ${RADIAL_HEAD.x + 16} ${RADIAL_HEAD.y + 9}, ${RADIAL_HEAD.x + 17} ${RADIAL_HEAD.y - 5}
                L ${RADIAL_HEAD.x + 16} ${RADIAL_HEAD.y + 4}
                C ${RADIAL_HEAD.x + 14} ${RADIAL_HEAD.y + 14}, ${RADIAL_HEAD.x - 14} ${RADIAL_HEAD.y + 14}, ${RADIAL_HEAD.x - 16} ${RADIAL_HEAD.y + 4} Z`}
            fill={layers.deepLayer ? '#DFB973' : '#DFD5C5'}
            stroke={layers.deepLayer ? '#8D6520' : '#8E8070'}
            strokeWidth={layers.deepLayer ? 1.6 : 1.1}
          />
        </g>

        {/* SUBTLE HAND / PALM ORIENTATION INDICATOR */}
        <g id="pronation-hand-indicator">
          {/* Carpal base + metacarpal palm silhouette */}
          <rect
            x={handCenterX - handWidth * 0.5}
            y={374}
            width={handWidth}
            height={44}
            rx={11}
            fill={isPronated ? '#D8D1C7' : '#F3EDE3'}
            stroke="#4A433E"
            strokeWidth={1.5}
          />
          {/* Fingers hint */}
          {[-0.3, -0.1, 0.1, 0.3].map((offset, idx) => (
            <line
              key={idx}
              x1={handCenterX + offset * handWidth}
              y1={418}
              x2={handCenterX + offset * handWidth}
              y2={436 + (idx === 1 || idx === 2 ? 4 : 0)}
              stroke="#4A433E"
              strokeWidth={4}
              strokeLinecap="round"
              opacity={0.7}
            />
          ))}
          {/* Thumb rotating laterally (supinated) -> anteriorly -> medially (pronated) */}
          <line
            x1={pose.distalCenter.x}
            y1={386}
            x2={thumbX}
            y2={thumbY}
            stroke="#4A433E"
            strokeWidth={5.2}
            strokeLinecap="round"
          />
          <line
            x1={pose.distalCenter.x}
            y1={386}
            x2={thumbX}
            y2={thumbY}
            stroke={isPronated ? '#D8D1C7' : '#F3EDE3'}
            strokeWidth={2.5}
            strokeLinecap="round"
          />
          {/* Palm crease (supinated) vs Dorsal metacarpal lines (pronated) */}
          {!isPronated ? (
            <path
              d={`M ${(handCenterX - handWidth * 0.25).toFixed(1)} 390 Q ${handCenterX.toFixed(1)} 397 ${(handCenterX + handWidth * 0.28).toFixed(1)} 388`}
              fill="none"
              stroke="#B5ADA3"
              strokeWidth={1.4}
            />
          ) : (
            <g stroke="#9B9288" strokeWidth={1.2}>
              <line x1={handCenterX - 6} y1={386} x2={handCenterX - 8} y2={412} />
              <line x1={handCenterX + 4} y1={386} x2={handCenterX + 6} y2={412} />
            </g>
          )}
          <text
            x={handCenterX}
            y={458}
            textAnchor="middle"
            fontSize={9.8}
            fontWeight={700}
            fill="#5E5853"
          >
            {lang === 'zh'
              ? isPronated
                ? '掌背朝前 · 桡骨交叉'
                : '掌心朝前 · 两骨平行'
              : isPronated
                ? 'Dorsum Anterior · Crossed X'
                : 'Palm Anterior · Parallel'}
          </text>
        </g>

        {/* MUSCLES: Supinator, Pronator Teres, Pronator Quadratus */}
        <g id="pronation-muscles" opacity={superficialOpacity}>
          {/* Supinator (antagonist / supinator prime mover) */}
          <path d={supPath} fill={supinatorColor} stroke="#6E2323" strokeWidth={1.5} />
          {supFascicles.map((d, i) => (
            <path key={i} d={d} fill="none" stroke="#F4D3D3" strokeWidth={1} opacity={0.68} />
          ))}

          {/* Pronator Teres (oblique from medial epicondyle -> mid-radius) */}
          <path d={ptPath} fill={pronatorColor} stroke="#6E2323" strokeWidth={1.6} />
          {ptFascicles.map((d, i) => (
            <path key={i} d={d} fill="none" stroke="#F4D3D3" strokeWidth={1.1} opacity={0.7} />
          ))}

          {/* Pronator Quadratus (transverse sheet at distal forearm) */}
          <path d={pqPath} fill={pronatorColor} stroke="#6E2323" strokeWidth={1.5} />
          {[0.25, 0.5, 0.75].map((r, idx) => {
            const ly = lerp(pqUlnaTop.y, pqUlnaBottom.y, r);
            const ry = lerp(pose.pqTop.y, pose.pqBottom.y, r);
            return (
              <line
                key={idx}
                x1={pqUlnaTop.x + 4}
                y1={ly}
                x2={lerp(pqUlnaTop.x, pose.pqTop.x, 0.88)}
                y2={lerp(ly, ry, 0.88)}
                stroke="#F4D3D3"
                strokeWidth={1.1}
                opacity={0.72}
              />
            );
          })}
        </g>

        {/* ORIGIN & INSERTION ZONES */}
        {layers.originInsertion && (
          <g pointerEvents="none">
            {/* Origins (#2E66B8) */}
            <circle cx={medialEpicondyle.x} cy={medialEpicondyle.y} r={5.5} fill="#2E66B8" stroke="#FFFFFF" strokeWidth={1.5} />
            <circle cx={lateralEpicondyle.x} cy={lateralEpicondyle.y} r={5.2} fill="#2E66B8" stroke="#FFFFFF" strokeWidth={1.5} />
            <line
              x1={pqUlnaTop.x}
              y1={pqUlnaTop.y + 4}
              x2={pqUlnaBottom.x}
              y2={pqUlnaBottom.y - 4}
              stroke="#2E66B8"
              strokeWidth={5.5}
              strokeLinecap="round"
            />
            {/* Insertions (#2E8B57) */}
            <circle
              cx={pose.pronatorInsertion.x}
              cy={pose.pronatorInsertion.y}
              r={5.5}
              fill="#2E8B57"
              stroke="#FFFFFF"
              strokeWidth={1.5}
            />
            <circle
              cx={pose.radialTuberosity.x + 4}
              cy={pose.radialTuberosity.y}
              r={4.5}
              fill="#2E8B57"
              stroke="#FFFFFF"
              strokeWidth={1.3}
            />
            <line
              x1={pose.pqTop.x}
              y1={pose.pqTop.y + 3}
              x2={pose.pqBottom.x}
              y2={pose.pqBottom.y - 3}
              stroke="#2E8B57"
              strokeWidth={5.5}
              strokeLinecap="round"
            />
          </g>
        )}

        {/* DIRECTIONAL FORCE VECTORS */}
        {layers.vectors && (
          <g pointerEvents="none">
            {/* Prime Mover (#BB4D4D): Pronator Teres oblique pull */}
            <line
              x1={pose.pronatorInsertion.x}
              y1={pose.pronatorInsertion.y}
              x2={lerpPoint(pose.pronatorInsertion, ptOrigin, 0.52).x}
              y2={lerpPoint(pose.pronatorInsertion, ptOrigin, 0.52).y}
              stroke="#BB4D4D"
              strokeWidth={2.7}
              markerEnd="url(#pronation-arrow-red)"
            />
            {/* Pronator Quadratus pull */}
            <line
              x1={pose.pqTop.x}
              y1={(pose.pqTop.y + pose.pqBottom.y) * 0.5}
              x2={pqUlnaTop.x + 8}
              y2={(pqUlnaTop.y + pqUlnaBottom.y) * 0.5}
              stroke="#BB4D4D"
              strokeWidth={2.5}
              markerEnd="url(#pronation-arrow-red)"
            />
            {/* Curved rotational sweep at distal radius */}
            <path
              d={`M 342 360 A 56 15 0 0 1 232 360`}
              fill="none"
              stroke="#BB4D4D"
              strokeWidth={2.4}
              strokeDasharray="4 2"
              markerEnd="url(#pronation-arrow-red)"
            />
            {/* Synergist (#2E66B8): Deep Pronator Quadratus / Flexor carpi radialis stabilize */}
            <line
              x1={296}
              y1={118}
              x2={276}
              y2={138}
              stroke="#2E66B8"
              strokeWidth={2.2}
              markerEnd="url(#pronation-arrow-blue)"
            />
            {/* Antagonist (#2E8B57): Supinator lateral unwind */}
            <path
              d={`M ${(pose.radialTuberosity.x - 2).toFixed(1)} ${(pose.radialTuberosity.y + 8).toFixed(1)}
                  Q ${(pose.radialTuberosity.x + 18).toFixed(1)} ${(pose.radialTuberosity.y + 2).toFixed(1)} ${(lateralEpicondyle.x - 6).toFixed(1)} ${(lateralEpicondyle.y + 18).toFixed(1)}`}
              fill="none"
              stroke="#2E8B57"
              strokeWidth={2.3}
              strokeDasharray="4 2"
              markerEnd="url(#pronation-arrow-green)"
            />
          </g>
        )}

        {/* SIMPLIFIED FORM: Cylindrical Pivot Axis + Folded Paper/Ribbon Twist */}
        {layers.simplifiedForm && (
          <g pointerEvents="none">
            {/* Mechanical cylindrical pivot axis from radial head -> ulnar head */}
            <line
              x1={RADIAL_HEAD.x}
              y1={RADIAL_HEAD.y - 14}
              x2={ULNAR_HEAD.x}
              y2={ULNAR_HEAD.y + 16}
              stroke="#211D1B"
              strokeWidth={2.2}
              strokeDasharray="6 3"
            />
            {/* Cylindrical pivot bearings */}
            <ellipse
              cx={RADIAL_HEAD.x}
              cy={RADIAL_HEAD.y}
              rx={16}
              ry={6}
              fill="none"
              stroke="#2E66B8"
              strokeWidth={2}
            />
            <ellipse
              cx={ULNAR_HEAD.x}
              cy={ULNAR_HEAD.y}
              rx={14}
              ry={5.5}
              fill="none"
              stroke="#2E66B8"
              strokeWidth={2}
            />

            {/* Folded Ribbon Twist Analogy */}
            <polygon
              points={`${ribbonTopL.x},${ribbonTopL.y} ${ribbonTopR.x},${ribbonTopR.y} ${ribbonMid.x.toFixed(1)},${ribbonMid.y.toFixed(1)}`}
              fill="#2E66B8"
              fillOpacity={0.22}
              stroke="#2E66B8"
              strokeWidth={1.5}
            />
            <polygon
              points={`${ribbonMid.x.toFixed(1)},${ribbonMid.y.toFixed(1)} ${ribbonBotL.x.toFixed(1)},${ribbonBotL.y.toFixed(1)} ${ribbonBotR.x.toFixed(1)},${ribbonBotR.y.toFixed(1)}`}
              fill="#C99A49"
              fillOpacity={0.28}
              stroke="#C99A49"
              strokeWidth={1.6}
            />

            {/* Schematic analogy card */}
            <rect x={22} y={404} width={174} height={54} rx={8} fill="#FFFFFF" fillOpacity={0.93} stroke="#DDD5CE" />
            <text x={32} y={422} fontSize={10} fontWeight={700} fill="#211D1B">
              {lang === 'zh' ? '斜向旋转轴 + 折纸扭转模型' : 'Oblique Axis + Ribbon Twist'}
            </text>
            <text x={32} y={435} fontSize={8.7} fill="#5E5853">
              {lang === 'zh' ? '桡骨头原地旋转，远端绕尺骨头翻折' : 'Proximal spin + distal wrap over ulna'}
            </text>
            <text x={32} y={448} fontSize={8.5} fontWeight={600} fill="#2E66B8">
              {lang === 'zh' ? '平行 (||)  ⇄  交叉 (X)' : 'Parallel (||)  ⇄  Crossed (X)'}
            </text>
          </g>
        )}

        {/* BILINGUAL ANATOMICAL CALLOUT LABELS */}
        {showLabels && (
          <g>
            <Callout
              target={RADIAL_HEAD}
              box={{ x: 416, y: 66 }}
              en={layers.deepLayer ? 'Annular Ligament' : 'Radial Head (Pivot)'}
              zh={layers.deepLayer ? '桡骨环状韧带 (深层)' : '桡骨头 (原地旋转)'}
              latin={layers.deepLayer ? 'Lig. anulare radii' : 'Caput radii'}
              lang={lang}
              align="left"
              accent={layers.deepLayer ? '#C99A49' : '#2E66B8'}
            />
            <Callout
              target={pose.radialTuberosity}
              box={{ x: 416, y: 124 }}
              en="Supinator"
              zh="旋后肌 (拮抗/回旋)"
              latin="M. supinator"
              lang={lang}
              align="left"
              accent="#2E8B57"
            />
            <Callout
              target={lerpPoint(ptOrigin, pose.pronatorInsertion, 0.48)}
              box={{ x: 16, y: 128 }}
              en="Pronator Teres"
              zh="旋前圆肌"
              latin="M. pronator teres"
              lang={lang}
              align="left"
              accent="#BB4D4D"
            />
            <Callout
              target={{ x: 270, y: 238 }}
              box={{ x: 16, y: 218 }}
              en="Ulna (Stationary)"
              zh="尺骨 (固定轴柱)"
              latin="Ulna"
              lang={lang}
              align="left"
              accent="#8E8781"
            />
            {layers.deepLayer && (
              <Callout
                target={lerpPoint(membraneFibers[3].uPt, membraneFibers[3].rPt, 0.5)}
                box={{ x: 416, y: 218 }}
                en="Interosseous Membrane"
                zh="前臂骨间膜 (深层绞拧)"
                latin="Membrana interossea"
                lang={lang}
                align="left"
                accent="#C99A49"
              />
            )}
            <Callout
              target={lerpPoint(pqUlnaTop, pose.pqBottom, 0.5)}
              box={{ x: 416, y: 312 }}
              en="Pronator Quadratus"
              zh="旋前方肌"
              latin="M. pronator quadratus"
              lang={lang}
              align="left"
              accent="#BB4D4D"
            />
          </g>
        )}
      </svg>
    );
  },
);

ForearmPronationAnimation.displayName = 'ForearmPronationAnimation';
export default ForearmPronationAnimation;
