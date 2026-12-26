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
  const titleWidth = title.length * (lang === 'zh' ? 12.5 : 6.7) + 18;
  const latinWidth = latin ? latin.length * 4.9 + 16 : 0;
  const width = Math.max(106, titleWidth, latinWidth);
  const height = latin ? 32 : 22;
  const rectX = align === 'right' ? box.x - width : box.x;

  let anchorX: number;
  let anchorY = box.y + height * 0.5;
  let elbowX: number;
  if (target.x >= rectX + width) {
    anchorX = rectX + width;
    elbowX = anchorX + 10;
  } else if (target.x <= rectX) {
    anchorX = rectX;
    elbowX = anchorX - 10;
  } else {
    anchorX = rectX + width * 0.5;
    anchorY = target.y < box.y ? box.y : box.y + height;
    elbowX = anchorX;
  }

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
        <text
          x={rectX + 8}
          y={box.y + 25}
          fontSize={8.5}
          fontStyle="italic"
          fill="#6E6761"
        >
          {latin}
        </text>
      )}
    </g>
  );
}

const ELBOW_PIVOT: Point2D = { x: 205, y: 288 };
const FOREARM_LENGTH = 162;

function getForearmAngleDeg(contraction: number): number {
  return lerp(72, -32, contraction);
}

function buildForearmGeometry(contraction: number) {
  const angleDeg = getForearmAngleDeg(contraction);
  // Radial tuberosity rotates outward/anteriorly during supination (0 -> 1)
  const supinationTwist = lerp(-4, 7, contraction);

  const wristCenter = rotatePoint(
    ELBOW_PIVOT.x,
    ELBOW_PIVOT.y,
    ELBOW_PIVOT.x + FOREARM_LENGTH,
    ELBOW_PIVOT.y,
    angleDeg,
  );

  // Ulna: olecranon projects posteriorly behind elbow; shaft runs slightly posterior/inferior
  const olecranonTip = rotatePoint(
    ELBOW_PIVOT.x,
    ELBOW_PIVOT.y,
    ELBOW_PIVOT.x - 24,
    ELBOW_PIVOT.y + 7,
    angleDeg,
  );
  const coronoidTip = rotatePoint(
    ELBOW_PIVOT.x,
    ELBOW_PIVOT.y,
    ELBOW_PIVOT.x + 15,
    ELBOW_PIVOT.y - 8,
    angleDeg,
  );
  const ulnarTuberosity = rotatePoint(
    ELBOW_PIVOT.x,
    ELBOW_PIVOT.y,
    ELBOW_PIVOT.x + 28,
    ELBOW_PIVOT.y + 2,
    angleDeg,
  );
  const ulnaWrist = rotatePoint(
    ELBOW_PIVOT.x,
    ELBOW_PIVOT.y,
    ELBOW_PIVOT.x + FOREARM_LENGTH - 6,
    ELBOW_PIVOT.y + 8,
    angleDeg,
  );

  // Radius: head near capitulum, neck -> radial tuberosity rotating into view with supination
  const radialHead = rotatePoint(
    ELBOW_PIVOT.x,
    ELBOW_PIVOT.y,
    ELBOW_PIVOT.x + 14,
    ELBOW_PIVOT.y - 10,
    angleDeg,
  );
  const radialTuberosity = rotatePoint(
    ELBOW_PIVOT.x,
    ELBOW_PIVOT.y,
    ELBOW_PIVOT.x + 36,
    ELBOW_PIVOT.y - 11 - supinationTwist * 0.45,
    angleDeg,
  );
  const radiusWrist = rotatePoint(
    ELBOW_PIVOT.x,
    ELBOW_PIVOT.y,
    ELBOW_PIVOT.x + FOREARM_LENGTH,
    ELBOW_PIVOT.y - 11 - supinationTwist * 0.25,
    angleDeg,
  );

  const aponeurosisAnchor = rotatePoint(
    ELBOW_PIVOT.x,
    ELBOW_PIVOT.y,
    ELBOW_PIVOT.x + 48,
    ELBOW_PIVOT.y + 4,
    angleDeg,
  );

  return {
    angleDeg,
    supinationTwist,
    wristCenter,
    olecranonTip,
    coronoidTip,
    ulnarTuberosity,
    ulnaWrist,
    radialHead,
    radialTuberosity,
    radiusWrist,
    aponeurosisAnchor,
  };
}

export const BicepsAnimation = React.forwardRef<SVGSVGElement, TissueAnimationProps>(
  function BicepsAnimation({ phase, mode, layers, lang, compact = false }, ref) {
    const contraction = getContractionLevel(phase, mode);
    const tension = getTensionIntensity(phase, mode);
    const showLabels = layers.labels && !compact;

    const current = buildForearmGeometry(contraction);
    const ghostFrames = [0, 0.5, 1].map((t) => ({
      t,
      geom: buildForearmGeometry(t),
      opacity: t === 0.5 ? 0.19 : 0.14,
    }));

    // Anatomical landmarks on fixed scapula & humerus
    const supraglenoid: Point2D = { x: 185, y: 86 };
    const coracoid: Point2D = { x: 218, y: 94 };
    const humeralHead: Point2D = { x: 188, y: 108 };
    const bicipitalGrooveTop: Point2D = { x: 196, y: 112 };
    const bicipitalGrooveBottom: Point2D = { x: 199, y: 138 };

    // Muscle convergence point above elbow
    const commonTendonJunction: Point2D = lerpPoint(
      { x: 205, y: 242 },
      { x: 210, y: 232 },
      contraction,
    );

    const longHeadStart: Point2D = { x: 199, y: 136 };
    const shortHeadStart: Point2D = { x: 216, y: 116 };

    const bellyBulge = 0.24 + contraction * 0.72 + (mode === 'isometric' ? 0.18 : 0);
    const muscleFill = tensionColor(tension);
    const brachialisFill = tensionColor(tension * 0.85);

    const longBellyPath = muscleBellyPath(
      longHeadStart,
      commonTendonJunction,
      bellyBulge,
      20,
      -5 - contraction * 4,
    );
    const shortBellyPath = muscleBellyPath(
      shortHeadStart,
      commonTendonJunction,
      bellyBulge * 0.92,
      18,
      7 + contraction * 3,
    );
    const longFascicles = fascicleLines(
      longHeadStart,
      commonTendonJunction,
      bellyBulge,
      20,
      4,
      -5 - contraction * 4,
    );
    const shortFascicles = fascicleLines(
      shortHeadStart,
      commonTendonJunction,
      bellyBulge * 0.92,
      18,
      4,
      7 + contraction * 3,
    );

    // Deep brachialis belly: anterior distal humerus -> ulnar tuberosity / coronoid
    const brachialisOrigin: Point2D = { x: 196, y: 196 };
    const brachialisInsertion = current.ulnarTuberosity;
    const brachialisPath = muscleBellyPath(
      brachialisOrigin,
      lerpPoint(brachialisOrigin, brachialisInsertion, 0.84),
      0.28 + contraction * 0.55,
      21,
      4,
    );
    const brachialisFascicles = fascicleLines(
      brachialisOrigin,
      lerpPoint(brachialisOrigin, brachialisInsertion, 0.84),
      0.28 + contraction * 0.55,
      21,
      4,
      4,
    );

    const superficialOpacity = layers.deepLayer ? 0.25 : 0.94;
    const elbowFlexionDeg = Math.round(lerp(18, 122, contraction));

    // Simplified 3rd-class lever points
    const leverEffortPoint = current.radialTuberosity;
    const leverLoadPoint = current.wristCenter;
    const effortVecEnd = rotatePoint(
      leverEffortPoint.x,
      leverEffortPoint.y,
      leverEffortPoint.x + 12,
      leverEffortPoint.y - 52,
      current.angleDeg * 0.35,
    );

    return (
      <svg
        ref={ref}
        viewBox="0 0 600 480"
        className="w-full h-full select-none"
        fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
      >
        <defs>
          <linearGradient id="biceps-grad-bone" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#EAE6DF" />
            <stop offset="65%" stopColor="#DFDAD3" />
            <stop offset="100%" stopColor="#CFC7BD" />
          </linearGradient>
          <linearGradient id="biceps-grad-tendon" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F5EFE6" />
            <stop offset="100%" stopColor="#DFD2BE" />
          </linearGradient>
          <linearGradient id="biceps-grad-aponeurosis" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#F7F3EC" stopOpacity={0.9} />
            <stop offset="100%" stopColor="#DFD4C4" stopOpacity={0.45} />
          </linearGradient>
          <marker
            id="biceps-arrow-red"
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
            id="biceps-arrow-blue"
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
            id="biceps-arrow-green"
            viewBox="0 0 10 10"
            refX="7.5"
            refY="5"
            markerWidth="6.5"
            markerHeight="6.5"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#2E8B57" />
          </marker>
          <marker
            id="biceps-arrow-ink"
            viewBox="0 0 10 10"
            refX="7.5"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#4A433E" />
          </marker>
        </defs>

        {/* Subtle angle badge */}
        {(() => {
          const badgeWidth = lang === 'zh' ? 104 : 92;
          return (
            <g transform="translate(22, 22)">
              <rect
                width={badgeWidth}
                height={26}
                rx={13}
                fill="#FFFFFF"
                fillOpacity={0.88}
                stroke="#E4DDD6"
              />
              <text
                x={badgeWidth / 2}
                y={17}
                textAnchor="middle"
                fontSize={10.5}
                fontWeight={700}
                fill="#4A433E"
              >
                {lang === 'zh' ? `屈肘角度 ${elbowFlexionDeg}°` : `Flexion ${elbowFlexionDeg}°`}
              </text>
            </g>
          );
        })()}

        {/* Onion Skin: Motion arc + 3 ghosted forearm poses */}
        {layers.onionSkin && (
          <g pointerEvents="none">
            <path
              d={`M ${ghostFrames[0].geom.wristCenter.x.toFixed(1)} ${ghostFrames[0].geom.wristCenter.y.toFixed(1)} A ${FOREARM_LENGTH} ${FOREARM_LENGTH} 0 0 0 ${ghostFrames[2].geom.wristCenter.x.toFixed(1)} ${ghostFrames[2].geom.wristCenter.y.toFixed(1)}`}
              fill="none"
              stroke="#B5ADA3"
              strokeWidth={1.6}
              strokeDasharray="4 4"
              opacity={0.65}
            />
            {ghostFrames.map(({ t, geom, opacity }) => (
              <g key={t} opacity={opacity}>
                <line
                  x1={geom.olecranonTip.x}
                  y1={geom.olecranonTip.y}
                  x2={geom.ulnaWrist.x}
                  y2={geom.ulnaWrist.y}
                  stroke="#B5ADA3"
                  strokeWidth={11}
                  strokeLinecap="round"
                />
                <line
                  x1={geom.radialHead.x}
                  y1={geom.radialHead.y}
                  x2={geom.radiusWrist.x}
                  y2={geom.radiusWrist.y}
                  stroke="#DFDAD3"
                  strokeWidth={9}
                  strokeLinecap="round"
                />
                <circle cx={geom.wristCenter.x} cy={geom.wristCenter.y} r={10} fill="#DFDAD3" />
              </g>
            ))}
          </g>
        )}

        {/* OSTEOLOGY: Scapula & Humerus */}
        <g id="biceps-scapula-humerus">
          {/* Scapular blade & spine (lateral/oblique view) */}
          <path
            d="M 118 62 C 138 50, 168 54, 188 74 L 196 92 C 194 114, 178 134, 166 156 L 136 178 C 122 152, 114 102, 118 62 Z"
            fill="url(#biceps-grad-bone)"
            stroke="#4A433E"
            strokeWidth={1.7}
            strokeLinejoin="round"
          />
          {/* Acromion process arching over shoulder */}
          <path
            d="M 134 62 C 154 50, 184 54, 206 66 C 212 70, 208 79, 198 78 C 178 74, 156 72, 138 78 Z"
            fill="#DFDAD3"
            stroke="#4A433E"
            strokeWidth={1.5}
          />
          {/* Glenoid fossa rim */}
          <path
            d="M 183 84 C 194 90, 196 112, 184 122"
            fill="none"
            stroke="#B5ADA3"
            strokeWidth={4}
            strokeLinecap="round"
          />
          {/* Coracoid process projecting anteriorly/right */}
          <path
            d="M 189 84 C 202 82, 218 86, 224 94 C 226 99, 218 103, 208 100 C 198 97, 192 94, 188 94 Z"
            fill="#EAE6DF"
            stroke="#4A433E"
            strokeWidth={1.6}
          />

          {/* Humerus: head, tubercles, bicipital groove, shaft, distal condyles */}
          <path
            d="M 176 96 C 170 108, 176 124, 182 136 L 188 266 C 186 278, 182 288, 192 296 C 202 302, 216 300, 221 290 C 224 281, 216 272, 212 264 L 207 134 C 211 118, 210 104, 202 96 C 195 88, 181 89, 176 96 Z"
            fill="url(#biceps-grad-bone)"
            stroke="#4A433E"
            strokeWidth={1.8}
            strokeLinejoin="round"
          />
          {/* Bicipital groove (intertubercular sulcus) shading */}
          <path
            d={`M ${bicipitalGrooveTop.x} ${bicipitalGrooveTop.y} L ${bicipitalGrooveBottom.x} ${bicipitalGrooveBottom.y}`}
            stroke="#B5ADA3"
            strokeWidth={3.5}
            strokeLinecap="round"
          />
          {/* Distal humeral trochlea & capitulum articulation circles */}
          <circle cx={204} cy={288} r={11.5} fill="#EAE6DF" stroke="#4A433E" strokeWidth={1.4} />
          <circle cx={209} cy={286} r={5.5} fill="#DFDAD3" stroke="#8E8781" strokeWidth={1.1} />
        </g>

        {/* Deep Layer: Elbow Joint Capsule + Brachialis (always behind biceps, highlighted on deepLayer) */}
        <g opacity={layers.deepLayer ? 1 : 0.45}>
          {/* Anterior joint capsule */}
          <path
            d={`M 192 268 Q 222 276 ${current.coronoidTip.x.toFixed(1)} ${current.coronoidTip.y.toFixed(1)}`}
            fill="none"
            stroke={layers.deepLayer ? '#C99A49' : '#B5ADA3'}
            strokeWidth={layers.deepLayer ? 7 : 4.5}
            strokeLinecap="round"
            opacity={layers.deepLayer ? 0.72 : 0.45}
          />
          {/* Brachialis muscle */}
          <path
            d={brachialisPath}
            fill={brachialisFill}
            stroke={layers.deepLayer ? '#5E2020' : '#7D2B2B'}
            strokeWidth={layers.deepLayer ? 1.8 : 1.1}
          />
          {brachialisFascicles.map((d, idx) => (
            <path
              key={idx}
              d={d}
              fill="none"
              stroke="#F3CBCB"
              strokeWidth={1}
              opacity={layers.deepLayer ? 0.72 : 0.35}
            />
          ))}
          {/* Brachialis distal tendon onto ulnar tuberosity */}
          <path
            d={`M ${lerpPoint(brachialisOrigin, brachialisInsertion, 0.82).x.toFixed(1)} ${lerpPoint(brachialisOrigin, brachialisInsertion, 0.82).y.toFixed(1)} L ${brachialisInsertion.x.toFixed(1)} ${brachialisInsertion.y.toFixed(1)}`}
            stroke="url(#biceps-grad-tendon)"
            strokeWidth={6}
            strokeLinecap="round"
          />
        </g>

        {/* OSTEOLOGY: Moving Ulna & Radius */}
        <g id="biceps-forearm-bones">
          {/* Ulna (olecranon, trochlear notch, tapering shaft) */}
          <g transform={`rotate(${current.angleDeg}, ${ELBOW_PIVOT.x}, ${ELBOW_PIVOT.y})`}>
            <path
              d={`M ${ELBOW_PIVOT.x - 24} ${ELBOW_PIVOT.y + 4}
                  C ${ELBOW_PIVOT.x - 28} ${ELBOW_PIVOT.y + 15}, ${ELBOW_PIVOT.x - 8} ${ELBOW_PIVOT.y + 18}, ${ELBOW_PIVOT.x + 16} ${ELBOW_PIVOT.y + 12}
                  L ${ELBOW_PIVOT.x + FOREARM_LENGTH - 6} ${ELBOW_PIVOT.y + 11}
                  C ${ELBOW_PIVOT.x + FOREARM_LENGTH + 2} ${ELBOW_PIVOT.y + 11}, ${ELBOW_PIVOT.x + FOREARM_LENGTH + 3} ${ELBOW_PIVOT.y + 3}, ${ELBOW_PIVOT.x + FOREARM_LENGTH - 6} ${ELBOW_PIVOT.y + 3}
                  L ${ELBOW_PIVOT.x + 18} ${ELBOW_PIVOT.y - 2}
                  C ${ELBOW_PIVOT.x + 16} ${ELBOW_PIVOT.y - 10}, ${ELBOW_PIVOT.x + 10} ${ELBOW_PIVOT.y - 10}, ${ELBOW_PIVOT.x + 8} ${ELBOW_PIVOT.y - 2}
                  C ${ELBOW_PIVOT.x - 2} ${ELBOW_PIVOT.y + 4}, ${ELBOW_PIVOT.x - 10} ${ELBOW_PIVOT.y - 4}, ${ELBOW_PIVOT.x - 14} ${ELBOW_PIVOT.y - 8}
                  C ${ELBOW_PIVOT.x - 21} ${ELBOW_PIVOT.y - 8}, ${ELBOW_PIVOT.x - 25} ${ELBOW_PIVOT.y - 2}, ${ELBOW_PIVOT.x - 24} ${ELBOW_PIVOT.y + 4} Z`}
              fill="#D6CFC6"
              stroke="#4A433E"
              strokeWidth={1.6}
              strokeLinejoin="round"
            />
            {/* Radius (head, neck, rotating tuberosity, flaring distal radius) */}
            <path
              d={`M ${ELBOW_PIVOT.x + 11} ${ELBOW_PIVOT.y - 15}
                  L ${ELBOW_PIVOT.x + 19} ${ELBOW_PIVOT.y - 15}
                  L ${ELBOW_PIVOT.x + 21} ${ELBOW_PIVOT.y - 8}
                  L ${ELBOW_PIVOT.x + 31} ${ELBOW_PIVOT.y - 8}
                  C ${ELBOW_PIVOT.x + 36} ${ELBOW_PIVOT.y - 14 - current.supinationTwist * 0.45}, ${ELBOW_PIVOT.x + 41} ${ELBOW_PIVOT.y - 14 - current.supinationTwist * 0.45}, ${ELBOW_PIVOT.x + 44} ${ELBOW_PIVOT.y - 9}
                  L ${ELBOW_PIVOT.x + FOREARM_LENGTH - 8} ${ELBOW_PIVOT.y - 16 - current.supinationTwist * 0.25}
                  C ${ELBOW_PIVOT.x + FOREARM_LENGTH + 4} ${ELBOW_PIVOT.y - 18 - current.supinationTwist * 0.25}, ${ELBOW_PIVOT.x + FOREARM_LENGTH + 5} ${ELBOW_PIVOT.y - 3}, ${ELBOW_PIVOT.x + FOREARM_LENGTH - 7} ${ELBOW_PIVOT.y - 4}
                  L ${ELBOW_PIVOT.x + 22} ${ELBOW_PIVOT.y - 3}
                  L ${ELBOW_PIVOT.x + 11} ${ELBOW_PIVOT.y - 5} Z`}
              fill="url(#biceps-grad-bone)"
              stroke="#4A433E"
              strokeWidth={1.7}
              strokeLinejoin="round"
            />
            {/* Radial tuberosity ridge shading */}
            <ellipse
              cx={ELBOW_PIVOT.x + 36}
              cy={ELBOW_PIVOT.y - 10 - current.supinationTwist * 0.35}
              rx={5.5}
              ry={3.2}
              fill="#B5ADA3"
              stroke="#4A433E"
              strokeWidth={1}
            />
            {/* Stylized carpal/hand anchor silhouette at distal radius/ulna */}
            <path
              d={`M ${ELBOW_PIVOT.x + FOREARM_LENGTH - 2} ${ELBOW_PIVOT.y - 15}
                  L ${ELBOW_PIVOT.x + FOREARM_LENGTH + 26} ${ELBOW_PIVOT.y - 11}
                  C ${ELBOW_PIVOT.x + FOREARM_LENGTH + 33} ${ELBOW_PIVOT.y - 3}, ${ELBOW_PIVOT.x + FOREARM_LENGTH + 31} ${ELBOW_PIVOT.y + 11}, ${ELBOW_PIVOT.x + FOREARM_LENGTH + 20} ${ELBOW_PIVOT.y + 12}
                  L ${ELBOW_PIVOT.x + FOREARM_LENGTH - 2} ${ELBOW_PIVOT.y + 10} Z`}
              fill="#EAE6DF"
              stroke="#8E8781"
              strokeWidth={1.3}
            />
          </g>
        </g>

        {/* SUPERFICIAL MUSCLE: Biceps Brachii (Long & Short Heads + Bicipital Aponeurosis) */}
        <g id="biceps-superficial-muscle" opacity={superficialOpacity}>
          {/* Long Head proximal tendon looping over humeral head through bicipital groove */}
          <path
            d={`M ${supraglenoid.x} ${supraglenoid.y}
                C ${humeralHead.x + 12} ${humeralHead.y - 22}, ${bicipitalGrooveTop.x + 2} ${bicipitalGrooveTop.y - 2}, ${longHeadStart.x} ${longHeadStart.y}`}
            fill="none"
            stroke="#EDE6DA"
            strokeWidth={6}
            strokeLinecap="round"
          />
          <path
            d={`M ${supraglenoid.x} ${supraglenoid.y}
                C ${humeralHead.x + 12} ${humeralHead.y - 22}, ${bicipitalGrooveTop.x + 2} ${bicipitalGrooveTop.y - 2}, ${longHeadStart.x} ${longHeadStart.y}`}
            fill="none"
            stroke="#9B8D7B"
            strokeWidth={1.3}
            strokeLinecap="round"
          />

          {/* Short Head proximal tendon from coracoid process */}
          <path
            d={`M ${coracoid.x} ${coracoid.y} L ${shortHeadStart.x} ${shortHeadStart.y}`}
            fill="none"
            stroke="#EDE6DA"
            strokeWidth={6.5}
            strokeLinecap="round"
          />
          <path
            d={`M ${coracoid.x} ${coracoid.y} L ${shortHeadStart.x} ${shortHeadStart.y}`}
            fill="none"
            stroke="#9B8D7B"
            strokeWidth={1.3}
            strokeLinecap="round"
          />

          {/* Distal tendon onto radial tuberosity */}
          <path
            d={`M ${commonTendonJunction.x.toFixed(1)} ${commonTendonJunction.y.toFixed(1)}
                Q ${(commonTendonJunction.x + 10).toFixed(1)} ${((commonTendonJunction.y + current.radialTuberosity.y) * 0.5).toFixed(1)} ${current.radialTuberosity.x.toFixed(1)} ${current.radialTuberosity.y.toFixed(1)}`}
            fill="none"
            stroke="#EAE2D4"
            strokeWidth={7.5}
            strokeLinecap="round"
          />
          <path
            d={`M ${commonTendonJunction.x.toFixed(1)} ${commonTendonJunction.y.toFixed(1)}
                Q ${(commonTendonJunction.x + 10).toFixed(1)} ${((commonTendonJunction.y + current.radialTuberosity.y) * 0.5).toFixed(1)} ${current.radialTuberosity.x.toFixed(1)} ${current.radialTuberosity.y.toFixed(1)}`}
            fill="none"
            stroke="#9B8D7B"
            strokeWidth={1.4}
            strokeLinecap="round"
          />

          {/* Bicipital aponeurosis (lacertus fibrosus) fanning medially onto forearm fascia */}
          <path
            d={`M ${commonTendonJunction.x.toFixed(1)} ${(commonTendonJunction.y + 4).toFixed(1)}
                L ${current.radialTuberosity.x.toFixed(1)} ${current.radialTuberosity.y.toFixed(1)}
                L ${current.aponeurosisAnchor.x.toFixed(1)} ${current.aponeurosisAnchor.y.toFixed(1)}
                L ${(current.coronoidTip.x + 2).toFixed(1)} ${(current.coronoidTip.y + 10).toFixed(1)} Z`}
            fill="url(#biceps-grad-aponeurosis)"
            stroke="#A89A87"
            strokeWidth={1.1}
            strokeDasharray="3 2"
          />

          {/* Long Head Belly */}
          <path d={longBellyPath} fill={muscleFill} stroke="#6E2323" strokeWidth={1.6} />
          {longFascicles.map((d, idx) => (
            <path key={idx} d={d} fill="none" stroke="#F4D3D3" strokeWidth={1.1} opacity={0.68} />
          ))}

          {/* Short Head Belly */}
          <path d={shortBellyPath} fill={muscleFill} stroke="#6E2323" strokeWidth={1.6} />
          {shortFascicles.map((d, idx) => (
            <path key={idx} d={d} fill="none" stroke="#F4D3D3" strokeWidth={1.1} opacity={0.68} />
          ))}
        </g>

        {/* ORIGIN & INSERTION ZONES */}
        {layers.originInsertion && (
          <g pointerEvents="none">
            {/* Origins (#2E66B8) */}
            <circle cx={supraglenoid.x} cy={supraglenoid.y} r={5.5} fill="#2E66B8" stroke="#FFFFFF" strokeWidth={1.5} />
            <circle cx={coracoid.x} cy={coracoid.y} r={5.5} fill="#2E66B8" stroke="#FFFFFF" strokeWidth={1.5} />
            {layers.deepLayer && (
              <ellipse
                cx={brachialisOrigin.x}
                cy={brachialisOrigin.y + 8}
                rx={5}
                ry={11}
                fill="#2E66B8"
                stroke="#FFFFFF"
                strokeWidth={1.5}
              />
            )}
            {/* Insertions (#2E8B57) */}
            <circle
              cx={current.radialTuberosity.x}
              cy={current.radialTuberosity.y}
              r={6}
              fill="#2E8B57"
              stroke="#FFFFFF"
              strokeWidth={1.5}
            />
            <circle
              cx={current.aponeurosisAnchor.x}
              cy={current.aponeurosisAnchor.y}
              r={4.2}
              fill="#2E8B57"
              stroke="#FFFFFF"
              strokeWidth={1.2}
            />
            {layers.deepLayer && (
              <circle
                cx={brachialisInsertion.x}
                cy={brachialisInsertion.y}
                r={5.2}
                fill="#2E8B57"
                stroke="#FFFFFF"
                strokeWidth={1.5}
              />
            )}
          </g>
        )}

        {/* DIRECTIONAL FORCE VECTORS */}
        {layers.vectors && (
          <g pointerEvents="none">
            {/* Prime Mover (#BB4D4D): Biceps tendon line of pull */}
            <line
              x1={current.radialTuberosity.x}
              y1={current.radialTuberosity.y}
              x2={lerpPoint(current.radialTuberosity, commonTendonJunction, 0.92).x}
              y2={lerpPoint(current.radialTuberosity, commonTendonJunction, 0.92).y}
              stroke="#BB4D4D"
              strokeWidth={3}
              markerEnd="url(#biceps-arrow-red)"
            />
            {/* Tangential elbow flexion arc arrow */}
            <path
              d={`M ${(current.wristCenter.x + 12).toFixed(1)} ${(current.wristCenter.y - 10).toFixed(1)}
                  A ${FOREARM_LENGTH + 14} ${FOREARM_LENGTH + 14} 0 0 0 ${(current.wristCenter.x + 4).toFixed(1)} ${(current.wristCenter.y - 54).toFixed(1)}`}
              fill="none"
              stroke="#BB4D4D"
              strokeWidth={2.6}
              markerEnd="url(#biceps-arrow-red)"
            />
            {/* Supination twist micro-arrow around radial tuberosity */}
            <path
              d={`M ${(current.radialTuberosity.x - 10).toFixed(1)} ${(current.radialTuberosity.y + 13).toFixed(1)}
                  C ${(current.radialTuberosity.x + 6).toFixed(1)} ${(current.radialTuberosity.y + 18).toFixed(1)}, ${(current.radialTuberosity.x + 16).toFixed(1)} ${(current.radialTuberosity.y + 6).toFixed(1)}, ${(current.radialTuberosity.x + 11).toFixed(1)} ${(current.radialTuberosity.y - 8).toFixed(1)}`}
              fill="none"
              stroke="#BB4D4D"
              strokeWidth={2}
              markerEnd="url(#biceps-arrow-red)"
            />
            {/* Synergist (#2E66B8): Brachialis pull */}
            <line
              x1={brachialisInsertion.x}
              y1={brachialisInsertion.y}
              x2={lerpPoint(brachialisInsertion, brachialisOrigin, 0.55).x}
              y2={lerpPoint(brachialisInsertion, brachialisOrigin, 0.55).y}
              stroke="#2E66B8"
              strokeWidth={2.5}
              markerEnd="url(#biceps-arrow-blue)"
            />
            {/* Antagonist (#2E8B57): Triceps posterior extension balance */}
            <line
              x1={current.olecranonTip.x - 2}
              y1={current.olecranonTip.y}
              x2={current.olecranonTip.x - 8}
              y2={current.olecranonTip.y - 42}
              stroke="#2E8B57"
              strokeWidth={2.3}
              strokeDasharray="4 2"
              markerEnd="url(#biceps-arrow-green)"
            />
          </g>
        )}

        {/* SIMPLIFIED FORM: 3rd-Class Lever Diagram */}
        {layers.simplifiedForm && (
          <g pointerEvents="none">
            {/* Rigid lever bar */}
            <line
              x1={ELBOW_PIVOT.x}
              y1={ELBOW_PIVOT.y}
              x2={leverLoadPoint.x}
              y2={leverLoadPoint.y}
              stroke="#211D1B"
              strokeWidth={3.2}
              strokeDasharray="6 3"
            />
            {/* Fulcrum triangle at elbow joint */}
            <polygon
              points={`${ELBOW_PIVOT.x},${ELBOW_PIVOT.y + 2} ${ELBOW_PIVOT.x - 11},${ELBOW_PIVOT.y + 20} ${ELBOW_PIVOT.x + 11},${ELBOW_PIVOT.y + 20}`}
              fill="#C99A49"
              stroke="#211D1B"
              strokeWidth={1.6}
            />
            <text
              x={ELBOW_PIVOT.x}
              y={ELBOW_PIVOT.y + 34}
              textAnchor="middle"
              fontSize={10}
              fontWeight={700}
              fill="#211D1B"
            >
              {lang === 'zh' ? 'F 支点 (肘)' : 'F Fulcrum'}
            </text>

            {/* Effort vector at radial tuberosity */}
            <circle cx={leverEffortPoint.x} cy={leverEffortPoint.y} r={5} fill="#BB4D4D" stroke="#FFFFFF" strokeWidth={1.5} />
            <line
              x1={leverEffortPoint.x}
              y1={leverEffortPoint.y}
              x2={effortVecEnd.x}
              y2={effortVecEnd.y}
              stroke="#BB4D4D"
              strokeWidth={3}
              markerEnd="url(#biceps-arrow-red)"
            />
            <text
              x={effortVecEnd.x + 8}
              y={effortVecEnd.y + 6}
              fontSize={10}
              fontWeight={700}
              fill="#BB4D4D"
            >
              {lang === 'zh' ? 'E 动力 (短力臂)' : 'E Effort'}
            </text>

            {/* Load vector at wrist */}
            <circle cx={leverLoadPoint.x} cy={leverLoadPoint.y} r={5} fill="#4A433E" stroke="#FFFFFF" strokeWidth={1.5} />
            <line
              x1={leverLoadPoint.x}
              y1={leverLoadPoint.y}
              x2={leverLoadPoint.x}
              y2={Math.min(468, leverLoadPoint.y + 44)}
              stroke="#4A433E"
              strokeWidth={2.8}
              markerEnd="url(#biceps-arrow-ink)"
            />
            <rect
              x={leverLoadPoint.x - 10}
              y={Math.min(450, leverLoadPoint.y + 44)}
              width={20}
              height={14}
              rx={3}
              fill="#4A433E"
            />
            <text
              x={leverLoadPoint.x + 14}
              y={Math.min(460, leverLoadPoint.y + 34)}
              fontSize={10}
              fontWeight={700}
              fill="#4A433E"
            >
              {lang === 'zh' ? 'L 阻力 (长力臂)' : 'L Load'}
            </text>

            {/* Class-3 lever summary pill */}
            <rect x={22} y={426} width={220} height={32} rx={8} fill="#FFFFFF" fillOpacity={0.92} stroke="#DDD5CE" />
            <text x={32} y={441} fontSize={10} fontWeight={700} fill="#211D1B">
              {lang === 'zh' ? '第三类杠杆 · 速度型机械结构' : '3rd-Class Lever · Speed Advantage'}
            </text>
            <text x={32} y={453} fontSize={8.8} fill="#5E5853">
              {lang === 'zh' ? '支点(F) — 动力(E) — 阻力(L)' : 'Fulcrum (F) — Effort (E) — Load (L)'}
            </text>
          </g>
        )}

        {/* BILINGUAL ANATOMICAL CALLOUT LABELS */}
        {showLabels && (
          <g>
            <Callout
              target={supraglenoid}
              box={{ x: 22, y: 66 }}
              en="Long Head Origin"
              zh="长头起点 (盂上结节)"
              latin="Caput longum"
              lang={lang}
              align="left"
              accent="#2E66B8"
            />
            <Callout
              target={coracoid}
              box={{ x: 288, y: 66 }}
              en="Short Head · Coracoid"
              zh="短头 · 喙突起点"
              latin="Processus coracoideus"
              lang={lang}
              align="left"
              accent="#2E66B8"
            />
            <Callout
              target={bicipitalGrooveTop}
              box={{ x: 22, y: 124 }}
              en="Bicipital Groove"
              zh="结节间沟"
              latin="Sulcus intertubercularis"
              lang={lang}
              align="left"
              accent="#8E8781"
            />
            <Callout
              target={current.radialTuberosity}
              box={{ x: 376, y: 158 }}
              en="Radial Tuberosity"
              zh="桡骨粗隆 (止点)"
              latin="Tuberositas radii"
              lang={lang}
              align="left"
              accent="#2E8B57"
            />
            <Callout
              target={current.aponeurosisAnchor}
              box={{ x: 382, y: 392 }}
              en="Bicipital Aponeurosis"
              zh="肱二头肌腱膜"
              latin="Aponeurosis bicipitalis"
              lang={lang}
              align="left"
              accent="#C99A49"
            />
            {layers.deepLayer && (
              <Callout
                target={lerpPoint(brachialisOrigin, brachialisInsertion, 0.45)}
                box={{ x: 22, y: 214 }}
                en="Brachialis (Deep)"
                zh="肱肌 (深层屈肘主力)"
                latin="M. brachialis"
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

BicepsAnimation.displayName = 'BicepsAnimation';
export default BicepsAnimation;
