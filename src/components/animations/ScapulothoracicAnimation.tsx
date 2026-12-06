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
  subEn?: string;
  subZh?: string;
  lang: Lang;
  align?: 'left' | 'right';
  accent?: string;
  widthOverride?: number;
}

function Callout({
  target,
  box,
  en,
  zh,
  subEn,
  subZh,
  lang,
  align = 'left',
  accent = '#BB4D4D',
  widthOverride,
}: CalloutProps) {
  const title = lang === 'zh' ? zh : en;
  const sub = lang === 'zh' ? subZh : subEn;
  const width =
    widthOverride ??
    Math.max(122, Math.max(title.length, (sub?.length ?? 0) * 0.88) * (lang === 'zh' ? 12.2 : 6.6) + 18);
  const height = sub ? 34 : 23;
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
      <circle cx={target.x} cy={target.y} r={3.2} fill={accent} stroke="#FFFFFF" strokeWidth={1.2} />
      <rect
        x={rectX}
        y={box.y}
        width={width}
        height={height}
        rx={6}
        fill="#FFFFFF"
        fillOpacity={0.94}
        stroke="#DDD5CE"
        strokeWidth={1}
      />
      <text
        x={rectX + 8}
        y={box.y + (sub ? 13.5 : 15)}
        fontSize={10.2}
        fontWeight={700}
        fill="#211D1B"
      >
        {title}
      </text>
      {sub && (
        <text x={rectX + 8} y={box.y + 27} fontSize={8.8} fill="#5E5853">
          {sub}
        </text>
      )}
    </g>
  );
}

// 2:1 Scapulohumeral Rhythm Pose Builder (0° - 180° arm elevation)
// 0-30° setting phase: GH ~27°, Scapula ~3°
// 30-180° rhythm phase: ~2° GH : 1° Scapular upward rotation -> 120° GH + 60° ST
function computeScapuloRhythm(contraction: number) {
  const totalDeg = lerp(0, 180, clamp(contraction, 0, 1));
  const scapDeg =
    totalDeg <= 30
      ? (totalDeg / 30) * 3
      : 3 + ((totalDeg - 30) / 150) * 57;
  const ghDeg = totalDeg - scapDeg;
  return { totalDeg, scapDeg, ghDeg };
}

const SCAP_PIVOT: Point2D = { x: 248, y: 248 };
const SC_JOINT: Point2D = { x: 162, y: 184 };
const HUMERUS_LEN = 112;

function buildPose(contraction: number) {
  const { totalDeg, scapDeg, ghDeg } = computeScapuloRhythm(contraction);
  // Posterior right shoulder view: upward rotation swings inferior angle laterally (+X) & upward (-Y) -> negative SVG rotation
  const scapRotDeg = -scapDeg;
  const rotScap = (p: Point2D) => rotatePoint(SCAP_PIVOT.x, SCAP_PIVOT.y, p.x, p.y, scapRotDeg);

  // Scapular landmarks at 0° neutral
  const supAngle = rotScap({ x: 212, y: 202 });
  const spineRoot = rotScap({ x: 204, y: 238 });
  const medMid = rotScap({ x: 204, y: 280 });
  const infAngle = rotScap({ x: 216, y: 330 });
  const acromion = rotScap({ x: 294, y: 210 });
  const acJoint = rotScap({ x: 282, y: 206 });
  const glenoidCenter = rotScap({ x: 284, y: 244 });
  const humeralHead = rotScap({ x: 298, y: 246 });

  // Humerus elevation: 90° screen = straight down (0° elevation); -90° screen = straight overhead (180° elevation)
  const humerusScreenDeg = 90 - totalDeg;
  const rotHum = (dx: number, dy: number) =>
    rotatePoint(humeralHead.x, humeralHead.y, humeralHead.x + dx, humeralHead.y + dy, humerusScreenDeg);

  const elbow = rotHum(HUMERUS_LEN, 0);
  const forearmEnd = rotHum(HUMERUS_LEN + 36, -10);
  const deltoidTub = rotHum(54, -6);

  return {
    totalDeg,
    scapDeg,
    ghDeg,
    scapRotDeg,
    supAngle,
    spineRoot,
    medMid,
    infAngle,
    acromion,
    acJoint,
    glenoidCenter,
    humeralHead,
    humerusScreenDeg,
    elbow,
    forearmEnd,
    deltoidTub,
  };
}

export const ScapulothoracicAnimation = React.forwardRef<SVGSVGElement, TissueAnimationProps>(
  function ScapulothoracicAnimation({ phase, mode, layers, lang, compact = false }, ref) {
    const uid = React.useId().replace(/:/g, '');
    const contraction = getContractionLevel(phase, mode);
    const tension = getTensionIntensity(phase, mode);
    const showLabels = layers.labels && !compact;

    const pose = buildPose(contraction);
    const ghostPoses = [0, 0.5, 1].map((t) => ({ t, pose: buildPose(t) }));

    // Spinal landmarks (T4 to T12)
    const t4Anchor: Point2D = { x: 154, y: 218 };
    const t12Anchor: Point2D = { x: 156, y: 344 };

    // Ribcage anchors (ribs 1-8 lateral contour)
    const ribs = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => {
      const y = 172 + (n - 1) * 23;
      const w = 138 + Math.sin(((n - 1) / 7) * Math.PI * 0.85) * 44;
      const latX = 156 + w;
      return { n, y, latX };
    });

    // Muscle force couple colors
    const upperTrapColor = tensionColor(tension * 0.92);
    const lowerTrapColor = tensionColor(0.25 + tension * 0.75);
    const serratusColor = tensionColor(0.3 + tension * 0.7);
    const superficialOpacity = layers.deepLayer ? 0.24 : 0.9;

    // Upper Trapezius: C7/nuchal -> Acromion / Lateral Clavicle
    const upperTrapOrigin = { x: 152, y: 138 };
    const upperTrapIns = lerpPoint(pose.acJoint, pose.acromion, 0.45);
    const upperTrapPath = muscleBellyPath(upperTrapOrigin, upperTrapIns, 0.22 + contraction * 0.45, 22, -8);
    const upperTrapFascicles = fascicleLines(upperTrapOrigin, upperTrapIns, 0.22 + contraction * 0.45, 20, 4, -8);

    // Lower Trapezius: T6-T12 -> Medial root of scapular spine
    const lowerTrapOrigin = { x: 156, y: 332 };
    const lowerTrapPath = muscleBellyPath(lowerTrapOrigin, pose.spineRoot, 0.2 + contraction * 0.55, 24, 10);
    const lowerTrapFascicles = fascicleLines(lowerTrapOrigin, pose.spineRoot, 0.2 + contraction * 0.55, 22, 4, 10);

    // Serratus Anterior bands wrapping ribs 1-8 to inferior angle & medial border
    const serratusDigitations = [
      { rib: ribs[2], target: lerpPoint(pose.medMid, pose.supAngle, 0.35), width: 10 },
      { rib: ribs[4], target: pose.medMid, width: 11 },
      { rib: ribs[5], target: lerpPoint(pose.medMid, pose.infAngle, 0.55), width: 12 },
      { rib: ribs[6], target: pose.infAngle, width: 13 },
      { rib: ribs[7], target: { x: pose.infAngle.x + 2, y: pose.infAngle.y + 4 }, width: 11 },
    ];

    // Simplified Form: Force-Couple Wheel Center & Triangular Scapular Lever
    const wheelCenter = lerpPoint(pose.spineRoot, pose.infAngle, 0.45);

    // Winged Scapula ghost offset (deepLayer imbalance teaching cue)
    const wingedMedialX = pose.medMid.x - 20;
    const wingedInfAngle = { x: pose.infAngle.x - 24, y: pose.infAngle.y + 8 };

    return (
      <svg
        ref={ref}
        viewBox="0 0 600 480"
        className="w-full h-full select-none"
        fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
        role="img"
        aria-label={
          lang === 'zh'
            ? '肩胛胸壁复合体2:1肩肱节律与力偶动画'
            : 'Scapulothoracic complex 2:1 scapulohumeral rhythm animation'
        }
      >
        <defs>
          <linearGradient id={`${uid}-bone-grad`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ECE8E1" />
            <stop offset="65%" stopColor="#DFDAD3" />
            <stop offset="100%" stopColor="#CEC6BC" />
          </linearGradient>
          <linearGradient id={`${uid}-rib-grad`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#E6DFD6" />
            <stop offset="100%" stopColor="#D7CFC4" />
          </linearGradient>
          <marker
            id={`${uid}-arrow-red`}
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
            id={`${uid}-arrow-blue`}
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
            id={`${uid}-arrow-green`}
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
            id={`${uid}-arrow-ochre`}
            viewBox="0 0 10 10"
            refX="7.5"
            refY="5"
            markerWidth="6.5"
            markerHeight="6.5"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#C99A49" />
          </marker>
        </defs>

        {/* Live 2:1 Rhythm Telemetry Pill */}
        <g transform="translate(18, 18)">
          <rect width={256} height={26} rx={13} fill="#FFFFFF" fillOpacity={0.92} stroke="#E4DDD6" />
          <text x={12} y={17} fontSize={10.2} fontWeight={700} fill="#4A433E" className="tabular-nums">
            {lang === 'zh'
              ? `外展 ${Math.round(pose.totalDeg)}° = 盂肱 ${Math.round(pose.ghDeg)}° + 肩胛 ${Math.round(pose.scapDeg)}° (2:1)`
              : `Elev ${Math.round(pose.totalDeg)}° = ${Math.round(pose.ghDeg)}° GH + ${Math.round(pose.scapDeg)}° ST (2:1)`}
          </text>
        </g>

        {/* ONION SKIN: 0° / 90° / 180° Ghost Arcs */}
        {layers.onionSkin && (
          <g pointerEvents="none">
            <path
              d={`M ${ghostPoses[0].pose.elbow.x.toFixed(1)} ${ghostPoses[0].pose.elbow.y.toFixed(1)}
                  A ${HUMERUS_LEN} ${HUMERUS_LEN} 0 0 0 ${ghostPoses[2].pose.elbow.x.toFixed(1)} ${ghostPoses[2].pose.elbow.y.toFixed(1)}`}
              fill="none"
              stroke="#B5ADA3"
              strokeWidth={1.6}
              strokeDasharray="4 4"
              opacity={0.75}
            />
            {ghostPoses.map(({ t, pose: gp }) => (
              <g key={t} opacity={t === 0.5 ? 0.2 : 0.14}>
                <line
                  x1={gp.humeralHead.x}
                  y1={gp.humeralHead.y}
                  x2={gp.elbow.x}
                  y2={gp.elbow.y}
                  stroke="#9C948B"
                  strokeWidth={18}
                  strokeLinecap="round"
                />
                <line
                  x1={gp.elbow.x}
                  y1={gp.elbow.y}
                  x2={gp.forearmEnd.x}
                  y2={gp.forearmEnd.y}
                  stroke="#BDB5AB"
                  strokeWidth={11}
                  strokeLinecap="round"
                />
                <polygon
                  points={`${gp.supAngle.x.toFixed(1)},${gp.supAngle.y.toFixed(1)} ${gp.acromion.x.toFixed(1)},${gp.acromion.y.toFixed(1)} ${gp.infAngle.x.toFixed(1)},${gp.infAngle.y.toFixed(1)}`}
                  fill="none"
                  stroke="#7D756D"
                  strokeWidth={2}
                  strokeDasharray="3 3"
                />
              </g>
            ))}
          </g>
        )}

        {/* OSTEOLOGY: Thoracic Spine (C7-T12) & Posterior-Oblique Ribcage (Ribs 1-8) */}
        <g id={`${uid}-thorax`}>
          {/* Ribs 1-8 */}
          {ribs.map((r) => (
            <path
              key={r.n}
              d={`M 156 ${r.y} Q ${(156 + r.latX) * 0.54} ${r.y - 10} ${r.latX} ${r.y + 12} Q ${r.latX - 18} ${r.y + 24} ${r.latX - 52} ${r.y + 26}`}
              fill="none"
              stroke={`url(#${uid}-rib-grad)`}
              strokeWidth={10.5}
              strokeLinecap="round"
            />
          ))}
          {ribs.map((r) => (
            <path
              key={`rim-${r.n}`}
              d={`M 156 ${r.y} Q ${(156 + r.latX) * 0.54} ${r.y - 10} ${r.latX} ${r.y + 12}`}
              fill="none"
              stroke="#6D665F"
              strokeWidth={1.15}
              strokeLinecap="round"
              opacity={0.7}
            />
          ))}

          {/* Vertebral Column C7-T12 */}
          {Array.from({ length: 12 }).map((_, idx) => {
            const vy = 136 + idx * 18.5;
            const isC7 = idx === 0;
            return (
              <g key={`vert-${idx}`}>
                <rect
                  x={140}
                  y={vy}
                  width={26}
                  height={16}
                  rx={4}
                  fill={`url(#${uid}-bone-grad)`}
                  stroke="#5E5853"
                  strokeWidth={1.3}
                />
                {/* Spinous process */}
                <path
                  d={`M 150 ${vy + 6} L 156 ${vy + 6} L 154 ${vy + 18} L 150 ${vy + 18} Z`}
                  fill="#DFDAD3"
                  stroke="#5E5853"
                  strokeWidth={1}
                />
                {showLabels && (isC7 || idx === 4 || idx === 11) && (
                  <text x={134} y={vy + 11.5} textAnchor="end" fontSize={8.5} fontWeight={700} fill="#6E6761">
                    {isC7 ? 'C7' : idx === 4 ? 'T4' : 'T12'}
                  </text>
                )}
              </g>
            );
          })}
        </g>

        {/* SERRATUS ANTERIOR (Anterior-lateral wrap under scapula to medial border / inferior angle) */}
        <g id={`${uid}-serratus`} opacity={layers.deepLayer ? 0.98 : 0.78}>
          {serratusDigitations.map((d, i) => {
            const ribOrigin = { x: d.rib.latX - 6, y: d.rib.y + 12 };
            const belly = muscleBellyPath(ribOrigin, d.target, 0.25 + contraction * 0.45, d.width, 4);
            const lines = fascicleLines(ribOrigin, d.target, 0.25 + contraction * 0.45, d.width, 2, 4);
            return (
              <g key={`serr-${i}`}>
                <path d={belly} fill={serratusColor} stroke="#6E2323" strokeWidth={1.15} />
                {lines.map((ln, li) => (
                  <path key={li} d={ln} fill="none" stroke="#FFDADA" strokeWidth={0.9} opacity={0.55} />
                ))}
              </g>
            );
          })}
        </g>

        {/* DEEP LAYER: Full Ribs 1-8 Serratus Digitations + Long Thoracic Nerve + Winged Scapula Imbalance */}
        {layers.deepLayer && (
          <g id={`${uid}-deep-layer`}>
            {/* Extra upper digitations ribs 1-2 */}
            {[0, 1].map((idx) => {
              const r = ribs[idx];
              const p1 = { x: r.latX - 10, y: r.y + 10 };
              const p2 = idx === 0 ? pose.supAngle : lerpPoint(pose.supAngle, pose.medMid, 0.5);
              return (
                <path
                  key={`deep-serr-${idx}`}
                  d={muscleBellyPath(p1, p2, 0.3, 9.5, 3)}
                  fill="#BB4D4D"
                  fillOpacity={0.82}
                  stroke="#6E2323"
                  strokeWidth={1.1}
                />
              );
            })}
            {/* Long Thoracic Nerve (C5-C7) descending vertically over outer serratus */}
            <path
              d={`M 184 138 Q 268 176 ${ribs[2].latX - 24} ${ribs[2].y + 12} Q ${ribs[5].latX - 22} ${ribs[5].y + 12} ${ribs[7].latX - 28} ${ribs[7].y + 10}`}
              fill="none"
              stroke="#E5B83B"
              strokeWidth={4}
              strokeLinecap="round"
            />
            <path
              d={`M 184 138 Q 268 176 ${ribs[2].latX - 24} ${ribs[2].y + 12} Q ${ribs[5].latX - 22} ${ribs[5].y + 12} ${ribs[7].latX - 28} ${ribs[7].y + 10}`}
              fill="none"
              stroke="#FFF8DB"
              strokeWidth={1.5}
              strokeDasharray="4 3"
            />

            {/* Winged Scapula (翼状肩胛) Medial-Border Lift-off Imbalance Ghost */}
            <g>
              <path
                d={`M ${pose.supAngle.x.toFixed(1)} ${pose.supAngle.y.toFixed(1)}
                    L ${wingedMedialX.toFixed(1)} ${pose.medMid.y.toFixed(1)}
                    L ${wingedInfAngle.x.toFixed(1)} ${wingedInfAngle.y.toFixed(1)}
                    L ${pose.infAngle.x.toFixed(1)} ${pose.infAngle.y.toFixed(1)}`}
                fill="#BB4D4D"
                fillOpacity={0.14}
                stroke="#BB4D4D"
                strokeWidth={2}
                strokeDasharray="4 3"
              />
              <line
                x1={pose.infAngle.x}
                y1={pose.infAngle.y}
                x2={wingedInfAngle.x - 4}
                y2={wingedInfAngle.y + 2}
                stroke="#BB4D4D"
                strokeWidth={2.2}
                markerEnd={`url(#${uid}-arrow-red)`}
              />
              <g transform="translate(18, 52)">
                <rect width={226} height={24} rx={12} fill="#FFF3F2" stroke="#BB4D4D" strokeWidth={1.1} />
                <text x={11} y={15.5} fontSize={9.6} fontWeight={700} fill="#BB4D4D">
                  {lang === 'zh'
                    ? '胸长神经受损 → 翼状肩胛内侧缘翘起'
                    : 'Long Thoracic Palsy → Medial Winged Scapula'}
                </text>
              </g>
            </g>
          </g>
        )}

        {/* OSTEOLOGY: Rotating Scapula, Elevating Clavicle & Elevating Humerus */}
        <g id={`${uid}-scapula-humerus`}>
          {/* Scapula rotating around SCAP_PIVOT */}
          <g transform={`rotate(${pose.scapRotDeg.toFixed(2)}, ${SCAP_PIVOT.x}, ${SCAP_PIVOT.y})`}>
            {/* Scapular Blade */}
            <path
              d="M 212 202 C 236 199, 272 210, 286 228 C 288 246, 282 262, 266 282 L 216 330 C 204 306, 200 240, 212 202 Z"
              fill={`url(#${uid}-bone-grad)`}
              stroke="#4A433E"
              strokeWidth={1.7}
              strokeLinejoin="round"
            />
            {/* Scapular Spine & Acromion */}
            <path
              d="M 204 236 C 234 224, 264 212, 282 206 C 296 202, 304 208, 298 216 C 290 220, 274 220, 256 226 C 236 232, 216 242, 204 246 Z"
              fill="#EFEAE2"
              stroke="#4A433E"
              strokeWidth={1.6}
              strokeLinejoin="round"
            />
            {/* Glenoid Rim */}
            <path
              d="M 284 228 C 292 238, 292 254, 282 262"
              fill="none"
              stroke="#A39A8F"
              strokeWidth={4}
              strokeLinecap="round"
            />
          </g>

          {/* Clavicle bridging SC Joint to AC Joint */}
          <path
            d={`M ${SC_JOINT.x} ${SC_JOINT.y - 4.5}
                C ${lerp(SC_JOINT.x, pose.acJoint.x, 0.38).toFixed(1)} ${(SC_JOINT.y - 14).toFixed(1)}, ${lerp(SC_JOINT.x, pose.acJoint.x, 0.72).toFixed(1)} ${(pose.acJoint.y - 5).toFixed(1)}, ${pose.acJoint.x.toFixed(1)} ${(pose.acJoint.y - 4).toFixed(1)}
                L ${pose.acJoint.x.toFixed(1)} ${(pose.acJoint.y + 5).toFixed(1)}
                C ${lerp(SC_JOINT.x, pose.acJoint.x, 0.72).toFixed(1)} ${(pose.acJoint.y + 4).toFixed(1)}, ${lerp(SC_JOINT.x, pose.acJoint.x, 0.38).toFixed(1)} ${(SC_JOINT.y - 3).toFixed(1)}, ${SC_JOINT.x} ${SC_JOINT.y + 4.5} Z`}
            fill={`url(#${uid}-bone-grad)`}
            stroke="#4A433E"
            strokeWidth={1.6}
            strokeLinejoin="round"
          />

          {/* Elevating Humerus + Forearm Continuation */}
          <g transform={`rotate(${pose.humerusScreenDeg.toFixed(2)}, ${pose.humeralHead.x}, ${pose.humeralHead.y})`}>
            <path
              d={`M ${pose.humeralHead.x - 13} ${pose.humeralHead.y - 15}
                  C ${pose.humeralHead.x - 2} ${pose.humeralHead.y - 23}, ${pose.humeralHead.x + 17} ${pose.humeralHead.y - 20}, ${pose.humeralHead.x + 20} ${pose.humeralHead.y - 9}
                  L ${pose.humeralHead.x + HUMERUS_LEN - 12} ${pose.humeralHead.y - 9}
                  C ${pose.humeralHead.x + HUMERUS_LEN + 4} ${pose.humeralHead.y - 13}, ${pose.humeralHead.x + HUMERUS_LEN + 10} ${pose.humeralHead.y - 2}, ${pose.humeralHead.x + HUMERUS_LEN + 8} ${pose.humeralHead.y + 8}
                  C ${pose.humeralHead.x + HUMERUS_LEN + 5} ${pose.humeralHead.y + 15}, ${pose.humeralHead.x + HUMERUS_LEN - 6} ${pose.humeralHead.y + 13}, ${pose.humeralHead.x + HUMERUS_LEN - 12} ${pose.humeralHead.y + 10}
                  L ${pose.humeralHead.x + 18} ${pose.humeralHead.y + 11}
                  C ${pose.humeralHead.x + 2} ${pose.humeralHead.y + 18}, ${pose.humeralHead.x - 15} ${pose.humeralHead.y + 9}, ${pose.humeralHead.x - 13} ${pose.humeralHead.y - 15} Z`}
              fill={`url(#${uid}-bone-grad)`}
              stroke="#4A433E"
              strokeWidth={1.7}
              strokeLinejoin="round"
            />
          </g>
          <line
            x1={pose.elbow.x}
            y1={pose.elbow.y}
            x2={pose.forearmEnd.x}
            y2={pose.forearmEnd.y}
            stroke="#DFDAD3"
            strokeWidth={11}
            strokeLinecap="round"
          />
          <line
            x1={pose.elbow.x}
            y1={pose.elbow.y}
            x2={pose.forearmEnd.x}
            y2={pose.forearmEnd.y}
            stroke="#4A433E"
            strokeWidth={1.3}
            strokeLinecap="round"
          />
        </g>

        {/* SUPERFICIAL MUSCLES: Upper Trapezius & Lower Trapezius (Upward-Rotation Force Couple) */}
        <g id={`${uid}-trapezius`} opacity={superficialOpacity}>
          {/* Upper Trapezius */}
          <path d={upperTrapPath} fill={upperTrapColor} stroke="#6E2323" strokeWidth={1.45} />
          {upperTrapFascicles.map((d, i) => (
            <path key={`ut-${i}`} d={d} fill="none" stroke="#F6D7D7" strokeWidth={1} opacity={0.62} />
          ))}

          {/* Lower Trapezius */}
          <path d={lowerTrapPath} fill={lowerTrapColor} stroke="#6E2323" strokeWidth={1.45} />
          {lowerTrapFascicles.map((d, i) => (
            <path key={`lt-${i}`} d={d} fill="none" stroke="#F6D7D7" strokeWidth={1} opacity={0.62} />
          ))}
        </g>

        {/* ORIGIN & INSERTION MARKERS */}
        {layers.originInsertion && (
          <g pointerEvents="none">
            {/* Origins (#2E66B8) */}
            <circle cx={upperTrapOrigin.x} cy={upperTrapOrigin.y} r={5} fill="#2E66B8" stroke="#FFFFFF" strokeWidth={1.5} />
            <line
              x1={t4Anchor.x}
              y1={t4Anchor.y}
              x2={t12Anchor.x}
              y2={t12Anchor.y}
              stroke="#2E66B8"
              strokeWidth={5}
              strokeLinecap="round"
            />
            <circle cx={ribs[5].latX - 6} cy={ribs[5].y + 12} r={5} fill="#2E66B8" stroke="#FFFFFF" strokeWidth={1.5} />

            {/* Insertions (#2E8B57) */}
            <circle cx={upperTrapIns.x} cy={upperTrapIns.y} r={5.2} fill="#2E8B57" stroke="#FFFFFF" strokeWidth={1.5} />
            <circle cx={pose.spineRoot.x} cy={pose.spineRoot.y} r={5.2} fill="#2E8B57" stroke="#FFFFFF" strokeWidth={1.5} />
            <circle cx={pose.infAngle.x} cy={pose.infAngle.y} r={5.5} fill="#2E8B57" stroke="#FFFFFF" strokeWidth={1.5} />
          </g>
        )}

        {/* FORCE COUPLE VECTORS */}
        {layers.vectors && (
          <g pointerEvents="none">
            {/* Upper Trapezius: superomedial acromial pull (#BB4D4D) */}
            <line
              x1={upperTrapIns.x}
              y1={upperTrapIns.y}
              x2={lerpPoint(upperTrapIns, upperTrapOrigin, 0.45).x}
              y2={lerpPoint(upperTrapIns, upperTrapOrigin, 0.45).y}
              stroke="#BB4D4D"
              strokeWidth={2.8}
              markerEnd={`url(#${uid}-arrow-red)`}
            />
            {/* Lower Trapezius: inferomedial scapular spine pull (#2E66B8) */}
            <line
              x1={pose.spineRoot.x}
              y1={pose.spineRoot.y}
              x2={lerpPoint(pose.spineRoot, lowerTrapOrigin, 0.44).x}
              y2={lerpPoint(pose.spineRoot, lowerTrapOrigin, 0.44).y}
              stroke="#2E66B8"
              strokeWidth={2.7}
              markerEnd={`url(#${uid}-arrow-blue)`}
            />
            {/* Serratus Anterior: anterolateral inferior-angle wrap (#2E8B57) */}
            <line
              x1={pose.infAngle.x}
              y1={pose.infAngle.y}
              x2={pose.infAngle.x + 48}
              y2={pose.infAngle.y - 16}
              stroke="#2E8B57"
              strokeWidth={2.8}
              markerEnd={`url(#${uid}-arrow-green)`}
            />
            {/* Net Scapular Upward Rotation Curved Torque Arrow (#C99A49) */}
            <path
              d={`M ${(pose.infAngle.x - 10).toFixed(1)} ${(pose.infAngle.y + 20).toFixed(1)}
                  Q ${(pose.infAngle.x + 28).toFixed(1)} ${(pose.infAngle.y + 18).toFixed(1)} ${(pose.infAngle.x + 42).toFixed(1)} ${(pose.infAngle.y - 10).toFixed(1)}`}
              fill="none"
              stroke="#C99A49"
              strokeWidth={2.4}
              markerEnd={`url(#${uid}-arrow-ochre)`}
            />
          </g>
        )}

        {/* SIMPLIFIED FORM: Triangular Scapular Lever + Force-Couple Rotation Wheel */}
        {layers.simplifiedForm && (
          <g pointerEvents="none">
            {/* Triangular Scapular Rigid Body */}
            <polygon
              points={`${pose.supAngle.x.toFixed(1)},${pose.supAngle.y.toFixed(1)} ${pose.acromion.x.toFixed(1)},${pose.acromion.y.toFixed(1)} ${pose.infAngle.x.toFixed(1)},${pose.infAngle.y.toFixed(1)}`}
              fill="#FFFFFF"
              fillOpacity={0.28}
              stroke="#211D1B"
              strokeWidth={2.6}
              strokeLinejoin="round"
            />
            {/* Force-Couple Wheel inside Scapular Triangle */}
            <circle
              cx={wheelCenter.x}
              cy={wheelCenter.y}
              r={26}
              fill="#FFFDF8"
              fillOpacity={0.78}
              stroke="#211D1B"
              strokeWidth={2}
              strokeDasharray="4 2"
            />
            <circle cx={wheelCenter.x} cy={wheelCenter.y} r={4.5} fill="#C99A49" stroke="#211D1B" strokeWidth={1.3} />
            {/* Counterclockwise wheel rotation arrows */}
            <path
              d={`M ${(wheelCenter.x - 20).toFixed(1)} ${(wheelCenter.y - 6).toFixed(1)} A 21 21 0 0 0 ${(wheelCenter.x + 8).toFixed(1)} ${(wheelCenter.y + 19).toFixed(1)}`}
              fill="none"
              stroke="#2E66B8"
              strokeWidth={2.4}
              markerEnd={`url(#${uid}-arrow-blue)`}
            />
            <path
              d={`M ${(wheelCenter.x + 20).toFixed(1)} ${(wheelCenter.y + 4).toFixed(1)} A 21 21 0 0 0 ${(wheelCenter.x - 4).toFixed(1)} ${(wheelCenter.y - 20).toFixed(1)}`}
              fill="none"
              stroke="#BB4D4D"
              strokeWidth={2.4}
              markerEnd={`url(#${uid}-arrow-red)`}
            />
            {/* Humerus Rigid Lever */}
            <line
              x1={pose.humeralHead.x}
              y1={pose.humeralHead.y}
              x2={pose.elbow.x}
              y2={pose.elbow.y}
              stroke="#211D1B"
              strokeWidth={3.2}
              strokeLinecap="round"
            />
            <circle cx={pose.humeralHead.x} cy={pose.humeralHead.y} r={5} fill="#FFFFFF" stroke="#211D1B" strokeWidth={2} />

            {showLabels && (
              <g transform="translate(18, 422)">
                <rect width={254} height={38} rx={8} fill="#1F1B18" fillOpacity={0.9} />
                <text x={11} y={16} fontSize={9.8} fontWeight={700} fill="#F6F1E9">
                  {lang === 'zh' ? '三角肩胛杠杆 + 力偶旋转轮' : 'TRIANGULAR LEVER · FORCE-COUPLE WHEEL'}
                </text>
                <text x={11} y={30} fontSize={8.8} fill="#C99A49">
                  {lang === 'zh'
                    ? '上斜方 + 下斜方 + 前锯肌合力驱动上回旋'
                    : 'Upper/Lower Trap + Serratus Spin Scapula Upward'}
                </text>
              </g>
            )}
          </g>
        )}

        {/* BILINGUAL ANATOMICAL LABELS */}
        {showLabels && (
          <g>
            <Callout
              target={lerpPoint(upperTrapOrigin, upperTrapIns, 0.45)}
              box={{ x: 18, y: 92 }}
              en="Upper Trapezius"
              zh="上斜方肌 (上提外侧缘)"
              subEn="Elevates & upward-rotates"
              subZh="C7/枕部 → 锁骨外端与肩峰"
              lang={lang}
              align="left"
              accent="#BB4D4D"
            />
            <Callout
              target={lerpPoint(lowerTrapOrigin, pose.spineRoot, 0.48)}
              box={{ x: 18, y: 374 }}
              en="Lower Trapezius"
              zh="下斜方肌 (下拉内侧根)"
              subEn="T4–T12 → Scapular Spine"
              subZh="T4–T12 → 肩胛冈内侧基部"
              lang={lang}
              align="left"
              accent="#2E66B8"
            />
            <Callout
              target={pose.infAngle}
              box={{ x: 584, y: 374 }}
              en="Serratus Anterior (Ribs 1–8)"
              zh="前锯肌 (抱肋牵拉下角)"
              subEn="Hugs medial border to thorax"
              subZh="防翼状肩胛 · 协同上回旋"
              lang={lang}
              align="right"
              accent="#2E8B57"
            />
            <Callout
              target={pose.glenoidCenter}
              box={{ x: 584, y: 42 }}
              en="2:1 Scapulohumeral Rhythm"
              zh="2:1 肩肱节律 (0°–180°)"
              subEn="120° GH + 60° Scapular"
              subZh="120° 盂肱 + 60° 肩胛上回旋"
              lang={lang}
              align="right"
              accent="#C99A49"
            />
            {layers.deepLayer && (
              <Callout
                target={{ x: ribs[4].latX - 24, y: ribs[4].y + 12 }}
                box={{ x: 584, y: 296 }}
                en="Long Thoracic Nerve (C5–C7)"
                zh="胸长神经 (C5–C7)"
                subEn="Palsy causes winged scapula"
                subZh="支配前锯肌 · 损伤致翼状肩"
                lang={lang}
                align="right"
                accent="#C99A49"
              />
            )}
          </g>
        )}
      </svg>
    );
  },
);

ScapulothoracicAnimation.displayName = 'ScapulothoracicAnimation';
