import React from 'react';
import type { Lang, TissueAnimationProps } from '../../types/anatomy';
import {
  clamp,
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
  const width = Math.max(112, title.length * (lang === 'zh' ? 12.5 : 6.7) + 18);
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

const SCAPULA_PIVOT: Point2D = { x: 164, y: 204 };
const SC_JOINT: Point2D = { x: 110, y: 122 };
const HUMERUS_LENGTH = 176;

function buildShoulderPose(contraction: number) {
  // Glenohumeral + scapulothoracic total abduction: 0 deg -> 110 deg
  const totalAbdDeg = lerp(0, 110, contraction);
  // Scapulohumeral rhythm: minimal scapular tilt in 0-15 deg, then smooth ~34 deg upward rotation
  const rhythmT = clamp((totalAbdDeg - 10) / 100, 0, 1);
  const rhythmSmooth = rhythmT * rhythmT * (3 - 2 * rhythmT);
  const scapRotDeg = -34 * rhythmSmooth;

  const rotScap = (p: Point2D) => rotatePoint(SCAPULA_PIVOT.x, SCAPULA_PIVOT.y, p.x, p.y, scapRotDeg);

  const acJoint = rotScap({ x: 248, y: 134 });
  const acromionTip = rotScap({ x: 266, y: 142 });
  const acromionMid = rotScap({ x: 254, y: 138 });
  const spineRoot = rotScap({ x: 142, y: 174 });
  const spineMid = rotScap({ x: 192, y: 156 });
  const supraspinousOrigin = rotScap({ x: 158, y: 150 });
  const subacromialCenter = rotScap({ x: 252, y: 154 });
  const glenoidCenter = rotScap({ x: 244, y: 176 });
  const humeralHead = rotScap({ x: 258, y: 176 });

  const clavOrigin = lerpPoint(SC_JOINT, acJoint, 0.72);

  // Humerus shaft angle in SVG screen coords (90 = straight down, 0 = horizontal right, -20 = 110 deg)
  const humerusScreenDeg = 90 - totalAbdDeg;
  const rotHum = (dx: number, dy: number) =>
    rotatePoint(humeralHead.x, humeralHead.y, humeralHead.x + dx, humeralHead.y + dy, humerusScreenDeg);

  const elbow = rotHum(HUMERUS_LENGTH, 0);
  const forearmEnd = rotHum(HUMERUS_LENGTH + 56, -16);
  // Greater tubercle sits superior-laterally on the humeral head (negative dy in shaft-right frame = superior/lateral)
  const greaterTubercle = rotHum(6, -18);
  const deltoidTuberosity = rotHum(86, -8);

  // Outer deltoid pulley wrap arc outside humeral head
  const pulleyAnchor = lerpPoint(acromionTip, deltoidTuberosity, 0.34);
  const wrapControl = {
    x: pulleyAnchor.x + 14 * Math.cos(((humerusScreenDeg - 70) * Math.PI) / 180),
    y: pulleyAnchor.y + 14 * Math.sin(((humerusScreenDeg - 70) * Math.PI) / 180),
  };

  return {
    totalAbdDeg,
    scapRotDeg,
    acJoint,
    acromionTip,
    acromionMid,
    spineRoot,
    spineMid,
    supraspinousOrigin,
    subacromialCenter,
    glenoidCenter,
    humeralHead,
    clavOrigin,
    humerusScreenDeg,
    elbow,
    forearmEnd,
    greaterTubercle,
    deltoidTuberosity,
    wrapControl,
  };
}

export const DeltoidShoulderAnimation = React.forwardRef<SVGSVGElement, TissueAnimationProps>(
  function DeltoidShoulderAnimation({ phase, mode, layers, lang, compact = false }, ref) {
    const contraction = getContractionLevel(phase, mode);
    const deltoidTension = getTensionIntensity(phase, mode);
    // Supraspinatus peaks during 0-20 deg initiation and remains steady for joint compression
    const isInitiation = contraction < 0.22;
    const supraTension =
      mode === 'isometric'
        ? 0.85
        : isInitiation
          ? lerp(0.78, 0.96, contraction / 0.22)
          : lerp(0.96, 0.62, (contraction - 0.22) / 0.78);

    const showLabels = layers.labels && !compact;
    const pose = buildShoulderPose(contraction);
    const ghostFrames = [0, 0.5, 1].map((t) => ({
      t,
      pose: buildShoulderPose(t),
      opacity: t === 0.5 ? 0.19 : 0.14,
    }));

    const abdDegRounded = Math.round(pose.totalAbdDeg);
    const scapDegRounded = Math.round(Math.abs(pose.scapRotDeg));
    const superficialOpacity = layers.deepLayer ? 0.25 : 0.93;

    const deltoidLatColor = tensionColor(deltoidTension);
    const deltoidAntColor = tensionColor(deltoidTension * 0.88);
    const deltoidPostColor = tensionColor(deltoidTension * 0.84);
    const supraColor = tensionColor(supraTension);

    // Muscle belly paths
    const antPath = muscleBellyPath(pose.clavOrigin, pose.deltoidTuberosity, 0.22 + contraction * 0.55, 22, -12);
    const antFascicles = fascicleLines(pose.clavOrigin, pose.deltoidTuberosity, 0.22 + contraction * 0.55, 22, 3, -12);

    const postPath = muscleBellyPath(pose.spineMid, pose.deltoidTuberosity, 0.22 + contraction * 0.5, 24, 14);
    const postFascicles = fascicleLines(pose.spineMid, pose.deltoidTuberosity, 0.22 + contraction * 0.5, 24, 3, 14);

    // Lateral acromial multipennate head wrapping over humeral head
    const latMid = lerpPoint(pose.acromionTip, pose.deltoidTuberosity, 0.48);
    const latOffsetX = pose.wrapControl.x - latMid.x;
    const latOffsetY = pose.wrapControl.y - latMid.y;
    const latBend = Math.hypot(latOffsetX, latOffsetY) * (pose.totalAbdDeg > 75 ? 0.8 : 1.15);
    const latPath = muscleBellyPath(
      pose.acromionMid,
      pose.deltoidTuberosity,
      0.34 + contraction * 0.62 + (mode === 'isometric' ? 0.15 : 0),
      28,
      -latBend * 0.55,
    );

    // Multipennate internal tendinous septa inside lateral head
    const septaPairs = [0.28, 0.52, 0.74].map((r) => {
      const topAnchor = lerpPoint(pose.acromionMid, pose.acromionTip, r);
      const midPt = lerpPoint(topAnchor, pose.deltoidTuberosity, 0.54);
      const botAnchor = lerpPoint(pose.deltoidTuberosity, pose.acromionMid, r * 0.45);
      return { topAnchor, midPt, botAnchor };
    });

    // Deep Supraspinatus muscle + tendon passing under acromion to greater tubercle
    const supraTendonStart = lerpPoint(pose.supraspinousOrigin, pose.subacromialCenter, 0.72);
    const supraPath = muscleBellyPath(pose.supraspinousOrigin, supraTendonStart, 0.25 + supraTension * 0.4, 18, -3);
    const supraFascicles = fascicleLines(pose.supraspinousOrigin, supraTendonStart, 0.25 + supraTension * 0.4, 18, 3, -3);

    // Simplified Form: Force Parallelogram at deltoid tuberosity / pulley
    const forceOrigin = pose.deltoidTuberosity;
    const pullDirX = pose.acromionTip.x - forceOrigin.x;
    const pullDirY = pose.acromionTip.y - forceOrigin.y;
    const pullLen = Math.hypot(pullDirX, pullDirY) || 1;
    const uPullX = pullDirX / pullLen;
    const uPullY = pullDirY / pullLen;
    const resultantLen = 74;
    const resultantEnd: Point2D = {
      x: forceOrigin.x + uPullX * resultantLen,
      y: forceOrigin.y + uPullY * resultantLen,
    };
    // Resolve into vertical upward shear (along world -Y / superiorly) & medial glenoid compression (world -X)
    const shearEnd: Point2D = { x: forceOrigin.x, y: resultantEnd.y };
    const compEnd: Point2D = { x: resultantEnd.x, y: forceOrigin.y };

    return (
      <svg
        ref={ref}
        viewBox="0 0 600 480"
        className="w-full h-full select-none"
        fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
      >
        <defs>
          <linearGradient id="deltoid-grad-bone" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ECE8E1" />
            <stop offset="65%" stopColor="#DFDAD3" />
            <stop offset="100%" stopColor="#CEC6BC" />
          </linearGradient>
          <linearGradient id="deltoid-grad-tendon" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#F5EFE6" />
            <stop offset="100%" stopColor="#E1D4C0" />
          </linearGradient>
          <marker
            id="deltoid-arrow-red"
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
            id="deltoid-arrow-blue"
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
            id="deltoid-arrow-green"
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
            id="deltoid-arrow-ochre"
            viewBox="0 0 10 10"
            refX="7.5"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#C99A49" />
          </marker>
        </defs>

        {/* Scapulohumeral Rhythm Status Pill */}
        <g transform="translate(22, 22)">
          <rect width={228} height={26} rx={13} fill="#FFFFFF" fillOpacity={0.88} stroke="#E4DDD6" />
          <text x={12} y={17} fontSize={10.5} fontWeight={700} fill="#4A433E">
            {lang === 'zh'
              ? `外展 ${abdDegRounded}° (肩胛上旋 ${scapDegRounded}°)`
              : `Abduction ${abdDegRounded}° (Scapula +${scapDegRounded}°)`}
          </text>
        </g>

        {/* ONION SKIN: 3 ghosted humerus + scapula poses */}
        {layers.onionSkin && (
          <g pointerEvents="none">
            <path
              d={`M ${ghostFrames[0].pose.elbow.x.toFixed(1)} ${ghostFrames[0].pose.elbow.y.toFixed(1)}
                  A ${HUMERUS_LENGTH} ${HUMERUS_LENGTH} 0 0 0 ${ghostFrames[2].pose.elbow.x.toFixed(1)} ${ghostFrames[2].pose.elbow.y.toFixed(1)}`}
              fill="none"
              stroke="#B5ADA3"
              strokeWidth={1.6}
              strokeDasharray="4 4"
              opacity={0.7}
            />
            {ghostFrames.map(({ t, pose: gp, opacity }) => (
              <g key={t} opacity={opacity}>
                <line
                  x1={gp.humeralHead.x}
                  y1={gp.humeralHead.y}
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

        {/* OSTEOLOGY: Rotating Scapula (Blade, Spine, Acromion, Glenoid) & Elevating Clavicle */}
        <g id="deltoid-scapula-clavicle">
          {/* Scapula rotated around SCAPULA_PIVOT */}
          <g transform={`rotate(${pose.scapRotDeg}, ${SCAPULA_PIVOT.x}, ${SCAPULA_PIVOT.y})`}>
            {/* Scapular body */}
            <path
              d="M 154 134 C 176 132, 220 144, 244 164 C 248 184, 240 198, 224 214 L 154 294 C 142 268, 138 176, 154 134 Z"
              fill="url(#deltoid-grad-bone)"
              stroke="#4A433E"
              strokeWidth={1.7}
              strokeLinejoin="round"
            />
            {/* Supraspinous & Infraspinous fossa shading */}
            <path
              d="M 156 144 Q 192 142 224 156"
              fill="none"
              stroke="#B5ADA3"
              strokeWidth={2.5}
              opacity={0.7}
            />
            {/* Scapular spine sweeping into Acromion */}
            <path
              d="M 142 174 C 178 160, 212 148, 236 138 C 250 132, 266 134, 270 142 C 271 148, 262 151, 248 148 C 224 152, 184 168, 146 184 Z"
              fill="#EAE6DF"
              stroke="#4A433E"
              strokeWidth={1.7}
              strokeLinejoin="round"
            />
            {/* Glenoid cavity rim */}
            <path
              d="M 241 162 C 250 170, 250 186, 240 194"
              fill="none"
              stroke="#B5ADA3"
              strokeWidth={4.5}
              strokeLinecap="round"
            />
          </g>

          {/* Clavicle bridging SC_JOINT to moving AC_JOINT */}
          <path
            d={`M ${SC_JOINT.x} ${SC_JOINT.y - 5}
                C ${lerp(SC_JOINT.x, pose.acJoint.x, 0.35).toFixed(1)} ${(SC_JOINT.y - 16).toFixed(1)}, ${lerp(SC_JOINT.x, pose.acJoint.x, 0.7).toFixed(1)} ${(pose.acJoint.y - 6).toFixed(1)}, ${pose.acJoint.x.toFixed(1)} ${(pose.acJoint.y - 4).toFixed(1)}
                L ${pose.acJoint.x.toFixed(1)} ${(pose.acJoint.y + 6).toFixed(1)}
                C ${lerp(SC_JOINT.x, pose.acJoint.x, 0.7).toFixed(1)} ${(pose.acJoint.y + 4).toFixed(1)}, ${lerp(SC_JOINT.x, pose.acJoint.x, 0.35).toFixed(1)} ${(SC_JOINT.y - 4).toFixed(1)}, ${SC_JOINT.x} ${SC_JOINT.y + 5} Z`}
            fill="url(#deltoid-grad-bone)"
            stroke="#4A433E"
            strokeWidth={1.7}
            strokeLinejoin="round"
          />
        </g>

        {/* OSTEOLOGY: Elevating Humerus */}
        <g id="deltoid-humerus">
          <g transform={`rotate(${pose.humerusScreenDeg}, ${pose.humeralHead.x}, ${pose.humeralHead.y})`}>
            <path
              d={`M ${pose.humeralHead.x - 14} ${pose.humeralHead.y - 16}
                  C ${pose.humeralHead.x - 2} ${pose.humeralHead.y - 25}, ${pose.humeralHead.x + 18} ${pose.humeralHead.y - 22}, ${pose.humeralHead.x + 22} ${pose.humeralHead.y - 9}
                  L ${pose.humeralHead.x + 80} ${pose.humeralHead.y - 9}
                  L ${pose.humeralHead.x + 90} ${pose.humeralHead.y - 12}
                  L ${pose.humeralHead.x + HUMERUS_LENGTH - 12} ${pose.humeralHead.y - 10}
                  C ${pose.humeralHead.x + HUMERUS_LENGTH + 4} ${pose.humeralHead.y - 14}, ${pose.humeralHead.x + HUMERUS_LENGTH + 12} ${pose.humeralHead.y - 4}, ${pose.humeralHead.x + HUMERUS_LENGTH + 10} ${pose.humeralHead.y + 7}
                  C ${pose.humeralHead.x + HUMERUS_LENGTH + 8} ${pose.humeralHead.y + 16}, ${pose.humeralHead.x + HUMERUS_LENGTH - 6} ${pose.humeralHead.y + 15}, ${pose.humeralHead.x + HUMERUS_LENGTH - 14} ${pose.humeralHead.y + 11}
                  L ${pose.humeralHead.x + 20} ${pose.humeralHead.y + 13}
                  C ${pose.humeralHead.x + 2} ${pose.humeralHead.y + 20}, ${pose.humeralHead.x - 16} ${pose.humeralHead.y + 10}, ${pose.humeralHead.x - 14} ${pose.humeralHead.y - 16} Z`}
              fill="url(#deltoid-grad-bone)"
              stroke="#4A433E"
              strokeWidth={1.8}
              strokeLinejoin="round"
            />
            {/* Deltoid tuberosity ridge */}
            <ellipse
              cx={pose.humeralHead.x + 86}
              cy={pose.humeralHead.y - 9}
              rx={11}
              ry={3.5}
              fill="#B5ADA3"
              stroke="#4A433E"
              strokeWidth={1}
            />
          </g>
          {/* Forearm continuation cue */}
          <line
            x1={pose.elbow.x}
            y1={pose.elbow.y}
            x2={pose.forearmEnd.x}
            y2={pose.forearmEnd.y}
            stroke="#DFDAD3"
            strokeWidth={12}
            strokeLinecap="round"
          />
          <line
            x1={pose.elbow.x}
            y1={pose.elbow.y}
            x2={pose.forearmEnd.x}
            y2={pose.forearmEnd.y}
            stroke="#4A433E"
            strokeWidth={1.4}
            strokeLinecap="round"
          />
        </g>

        {/* DEEP LAYER: Subacromial Space & Supraspinatus Tendon (0-15 deg initiation) */}
        <g opacity={layers.deepLayer ? 1 : 0.42}>
          {/* Subacromial space / bursa cushion */}
          <ellipse
            cx={pose.subacromialCenter.x}
            cy={pose.subacromialCenter.y}
            rx={14}
            ry={6}
            fill={layers.deepLayer ? '#E7F0FA' : '#EFECE6'}
            stroke={layers.deepLayer ? '#2E66B8' : '#B5ADA3'}
            strokeWidth={layers.deepLayer ? 1.5 : 1}
            strokeDasharray={layers.deepLayer ? '3 2' : undefined}
          />
          {/* Supraspinatus belly in supraspinous fossa */}
          <path d={supraPath} fill={supraColor} stroke="#6E2323" strokeWidth={layers.deepLayer ? 1.7 : 1.1} />
          {supraFascicles.map((d, i) => (
            <path
              key={i}
              d={d}
              fill="none"
              stroke="#F4D3D3"
              strokeWidth={1}
              opacity={layers.deepLayer ? 0.78 : 0.35}
            />
          ))}
          {/* Supraspinatus tendon passing under acromion to greater tubercle */}
          <path
            d={`M ${supraTendonStart.x.toFixed(1)} ${supraTendonStart.y.toFixed(1)}
                Q ${pose.subacromialCenter.x.toFixed(1)} ${(pose.subacromialCenter.y + 3).toFixed(1)} ${pose.greaterTubercle.x.toFixed(1)} ${pose.greaterTubercle.y.toFixed(1)}`}
            fill="none"
            stroke="url(#deltoid-grad-tendon)"
            strokeWidth={7}
            strokeLinecap="round"
          />
          <path
            d={`M ${supraTendonStart.x.toFixed(1)} ${supraTendonStart.y.toFixed(1)}
                Q ${pose.subacromialCenter.x.toFixed(1)} ${(pose.subacromialCenter.y + 3).toFixed(1)} ${pose.greaterTubercle.x.toFixed(1)} ${pose.greaterTubercle.y.toFixed(1)}`}
            fill="none"
            stroke="#9B8D7B"
            strokeWidth={1.3}
            strokeLinecap="round"
          />
          {layers.deepLayer && (
            <g transform="translate(22, 54)">
              <rect width={206} height={24} rx={12} fill="#EFF5FC" stroke="#2E66B8" strokeWidth={1} />
              <text x={11} y={15.5} fontSize={9.6} fontWeight={700} fill="#2E66B8">
                {lang === 'zh'
                  ? isInitiation
                    ? '0–15° 冈上肌启动外展 (高张力)'
                    : '冈上肌持续下压稳定肱骨头'
                  : isInitiation
                    ? '0–15° Supraspinatus Initiation (Peak)'
                    : 'Supraspinatus Joint Compression'}
              </text>
            </g>
          )}
        </g>

        {/* SUPERFICIAL MUSCLE: Deltoid (Posterior, Anterior, Multipennate Lateral Acromial Heads) */}
        <g id="deltoid-superficial-muscle" opacity={superficialOpacity}>
          {/* Posterior (Spinal) Head */}
          <path d={postPath} fill={deltoidPostColor} stroke="#6E2323" strokeWidth={1.5} />
          {postFascicles.map((d, i) => (
            <path key={i} d={d} fill="none" stroke="#F4D3D3" strokeWidth={1.05} opacity={0.62} />
          ))}

          {/* Anterior (Clavicular) Head */}
          <path d={antPath} fill={deltoidAntColor} stroke="#6E2323" strokeWidth={1.5} />
          {antFascicles.map((d, i) => (
            <path key={i} d={d} fill="none" stroke="#F4D3D3" strokeWidth={1.05} opacity={0.65} />
          ))}

          {/* Lateral (Acromial) Multipennate Head */}
          <path d={latPath} fill={deltoidLatColor} stroke="#5E2020" strokeWidth={1.7} />
          {/* Multipennate internal tendinous septa & oblique short bipennate fibers */}
          {septaPairs.map((s, idx) => (
            <g key={idx}>
              <line
                x1={s.topAnchor.x}
                y1={s.topAnchor.y}
                x2={s.midPt.x}
                y2={s.midPt.y}
                stroke="#EFE6D8"
                strokeWidth={1.6}
                strokeLinecap="round"
                opacity={0.85}
              />
              <line
                x1={s.botAnchor.x}
                y1={s.botAnchor.y}
                x2={lerpPoint(s.midPt, pose.deltoidTuberosity, 0.35).x}
                y2={lerpPoint(s.midPt, pose.deltoidTuberosity, 0.35).y}
                stroke="#EFE6D8"
                strokeWidth={1.4}
                strokeLinecap="round"
                opacity={0.75}
              />
              <line
                x1={s.topAnchor.x - 4}
                y1={s.topAnchor.y + 8}
                x2={s.midPt.x + 5}
                y2={s.midPt.y - 2}
                stroke="#F5D5D5"
                strokeWidth={1}
                opacity={0.65}
              />
              <line
                x1={s.topAnchor.x + 5}
                y1={s.topAnchor.y + 9}
                x2={s.midPt.x - 4}
                y2={s.midPt.y + 6}
                stroke="#F5D5D5"
                strokeWidth={1}
                opacity={0.65}
              />
            </g>
          ))}
        </g>

        {/* ORIGIN & INSERTION ZONES */}
        {layers.originInsertion && (
          <g pointerEvents="none">
            {/* Origins (#2E66B8) */}
            <circle cx={pose.clavOrigin.x} cy={pose.clavOrigin.y} r={5} fill="#2E66B8" stroke="#FFFFFF" strokeWidth={1.5} />
            <circle cx={pose.acromionMid.x} cy={pose.acromionMid.y} r={5.5} fill="#2E66B8" stroke="#FFFFFF" strokeWidth={1.5} />
            <line
              x1={pose.spineRoot.x + 12}
              y1={pose.spineRoot.y - 4}
              x2={pose.spineMid.x + 12}
              y2={pose.spineMid.y - 4}
              stroke="#2E66B8"
              strokeWidth={5.5}
              strokeLinecap="round"
            />
            {layers.deepLayer && (
              <circle
                cx={pose.supraspinousOrigin.x}
                cy={pose.supraspinousOrigin.y}
                r={5}
                fill="#2E66B8"
                stroke="#FFFFFF"
                strokeWidth={1.5}
              />
            )}

            {/* Insertions (#2E8B57) */}
            <circle
              cx={pose.deltoidTuberosity.x}
              cy={pose.deltoidTuberosity.y}
              r={6}
              fill="#2E8B57"
              stroke="#FFFFFF"
              strokeWidth={1.5}
            />
            {layers.deepLayer && (
              <circle
                cx={pose.greaterTubercle.x}
                cy={pose.greaterTubercle.y}
                r={5}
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
            {/* Prime Mover (#BB4D4D): Deltoid pull toward acromion + abduction arc at elbow */}
            <line
              x1={pose.deltoidTuberosity.x}
              y1={pose.deltoidTuberosity.y}
              x2={lerpPoint(pose.deltoidTuberosity, pose.acromionMid, 0.72).x}
              y2={lerpPoint(pose.deltoidTuberosity, pose.acromionMid, 0.72).y}
              stroke="#BB4D4D"
              strokeWidth={3}
              markerEnd="url(#deltoid-arrow-red)"
            />
            <path
              d={`M ${(pose.elbow.x + 12).toFixed(1)} ${(pose.elbow.y + 8).toFixed(1)}
                  A ${HUMERUS_LENGTH + 12} ${HUMERUS_LENGTH + 12} 0 0 0 ${(pose.elbow.x + 20).toFixed(1)} ${(pose.elbow.y - 42).toFixed(1)}`}
              fill="none"
              stroke="#BB4D4D"
              strokeWidth={2.6}
              markerEnd="url(#deltoid-arrow-red)"
            />
            {/* Synergist (#2E66B8): Supraspinatus medial compression + scapular upward tilt */}
            <line
              x1={pose.greaterTubercle.x}
              y1={pose.greaterTubercle.y}
              x2={pose.supraspinousOrigin.x + 28}
              y2={pose.supraspinousOrigin.y + 8}
              stroke="#2E66B8"
              strokeWidth={2.4}
              markerEnd="url(#deltoid-arrow-blue)"
            />
            <path
              d={`M ${(pose.spineRoot.x + 6).toFixed(1)} ${(pose.spineRoot.y + 114).toFixed(1)}
                  Q ${(pose.spineRoot.x + 36).toFixed(1)} ${(pose.spineRoot.y + 108).toFixed(1)} ${(pose.spineRoot.x + 56).toFixed(1)} ${(pose.spineRoot.y + 88).toFixed(1)}`}
              fill="none"
              stroke="#2E66B8"
              strokeWidth={2.1}
              markerEnd="url(#deltoid-arrow-blue)"
            />
            {/* Antagonist (#2E8B57): Latissimus / Teres major inferior adductor balance */}
            <line
              x1={pose.deltoidTuberosity.x - 4}
              y1={pose.deltoidTuberosity.y + 12}
              x2={pose.deltoidTuberosity.x - 28}
              y2={pose.deltoidTuberosity.y + 52}
              stroke="#2E8B57"
              strokeWidth={2.3}
              strokeDasharray="4 2"
              markerEnd="url(#deltoid-arrow-green)"
            />
          </g>
        )}

        {/* SIMPLIFIED FORM: Anatomical Pulley Wheel + Force Parallelogram (Upward Shear vs Medial Compression) */}
        {layers.simplifiedForm && (
          <g pointerEvents="none">
            {/* Anatomical Pulley Wheel centered over Humeral Head */}
            <circle
              cx={pose.humeralHead.x}
              cy={pose.humeralHead.y}
              r={24}
              fill="#FFFFFF"
              fillOpacity={0.25}
              stroke="#211D1B"
              strokeWidth={2}
              strokeDasharray="4 2"
            />
            <circle cx={pose.humeralHead.x} cy={pose.humeralHead.y} r={5} fill="#C99A49" stroke="#211D1B" strokeWidth={1.4} />
            {/* Tangent cable wrapping over pulley */}
            <polyline
              points={`${pose.acromionMid.x.toFixed(1)},${pose.acromionMid.y.toFixed(1)} ${(pose.humeralHead.x + 14).toFixed(1)},${(pose.humeralHead.y - 20).toFixed(1)} ${forceOrigin.x.toFixed(1)},${forceOrigin.y.toFixed(1)}`}
              fill="none"
              stroke="#211D1B"
              strokeWidth={1.8}
              strokeDasharray="3 2"
            />

            {/* Force Parallelogram resolving Deltoid Pull F_D */}
            <polygon
              points={`${forceOrigin.x.toFixed(1)},${forceOrigin.y.toFixed(1)} ${shearEnd.x.toFixed(1)},${shearEnd.y.toFixed(1)} ${resultantEnd.x.toFixed(1)},${resultantEnd.y.toFixed(1)} ${compEnd.x.toFixed(1)},${compEnd.y.toFixed(1)}`}
              fill="#BB4D4D"
              fillOpacity={0.08}
              stroke="#5E5853"
              strokeWidth={1.3}
              strokeDasharray="4 3"
            />
            {/* Upward Shear Vector (F_shear) */}
            <line
              x1={forceOrigin.x}
              y1={forceOrigin.y}
              x2={shearEnd.x}
              y2={shearEnd.y}
              stroke="#C99A49"
              strokeWidth={2.6}
              markerEnd="url(#deltoid-arrow-ochre)"
            />
            {/* Medial Compression / Torque Vector (F_comp) */}
            <line
              x1={forceOrigin.x}
              y1={forceOrigin.y}
              x2={compEnd.x}
              y2={compEnd.y}
              stroke="#2E66B8"
              strokeWidth={2.6}
              markerEnd="url(#deltoid-arrow-blue)"
            />
            {/* Resultant Deltoid Pull (F_D) */}
            <line
              x1={forceOrigin.x}
              y1={forceOrigin.y}
              x2={resultantEnd.x}
              y2={resultantEnd.y}
              stroke="#BB4D4D"
              strokeWidth={3}
              markerEnd="url(#deltoid-arrow-red)"
            />
            <text x={shearEnd.x + 6} y={shearEnd.y + 8} fontSize={9.5} fontWeight={700} fill="#9A6F22">
              {lang === 'zh' ? '上剪切力 F_shear' : 'Upward Shear'}
            </text>
            <text x={compEnd.x - 4} y={compEnd.y + 14} fontSize={9.5} fontWeight={700} fill="#2E66B8">
              {lang === 'zh' ? '内收/压应力' : 'Medial Comp.'}
            </text>

            {/* Summary card */}
            <rect x={22} y={422} width={272} height={36} rx={8} fill="#FFFFFF" fillOpacity={0.93} stroke="#DDD5CE" />
            <text x={32} y={438} fontSize={10} fontWeight={700} fill="#211D1B">
              {lang === 'zh' ? '肱骨头滑轮 + 矢量分解平行四边形' : 'Humeral Pulley + Force Parallelogram'}
            </text>
            <text x={32} y={451} fontSize={8.7} fill="#5E5853">
              {lang === 'zh'
                ? '低位外展时上剪切力大，需冈上肌下压抵消撞击'
                : 'Supraspinatus counters upward shear at low angles'}
            </text>
          </g>
        )}

        {/* BILINGUAL ANATOMICAL CALLOUT LABELS */}
        {showLabels && (
          <g>
            <Callout
              target={pose.clavOrigin}
              box={{ x: 16, y: 88 }}
              en="Clavicle · Ant. Head"
              zh="锁骨 · 三角肌前束"
              latin="Pars clavicularis"
              lang={lang}
              align="left"
              accent="#2E66B8"
            />
            <Callout
              target={pose.acromionMid}
              box={{ x: 374, y: 42 }}
              en="Acromion · Multipennate"
              zh="肩峰 · 多羽状中束"
              latin="Pars acromialis"
              lang={lang}
              align="left"
              accent="#BB4D4D"
            />
            <Callout
              target={pose.spineMid}
              box={{ x: 16, y: 274 }}
              en="Scapular Spine · Post. Head"
              zh="肩胛冈 · 三角肌后束"
              latin="Spina scapulae"
              lang={lang}
              align="left"
              accent="#BB4D4D"
            />
            <Callout
              target={pose.deltoidTuberosity}
              box={{ x: 392, y: 318 }}
              en="Deltoid Tuberosity"
              zh="三角肌粗隆 (总止点)"
              latin="Tuberositas deltoidea"
              lang={lang}
              align="left"
              accent="#2E8B57"
            />
            {layers.deepLayer && (
              <Callout
                target={pose.subacromialCenter}
                box={{ x: 382, y: 122 }}
                en="Supraspinatus & Subacromial Space"
                zh="冈上肌腱 & 肩峰下间隙"
                latin="Tendo m. supraspinati"
                lang={lang}
                align="left"
                accent="#C99A49"
              />
            )}
          </g>
        )}
      </svg>
    );
  },
);

DeltoidShoulderAnimation.displayName = 'DeltoidShoulderAnimation';
export default DeltoidShoulderAnimation;
