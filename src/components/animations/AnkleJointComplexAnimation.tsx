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
}: CalloutProps) {
  const title = lang === 'zh' ? zh : en;
  const sub = lang === 'zh' ? subZh : subEn;
  const width = Math.max(
    124,
    Math.max(title.length, (sub?.length ?? 0) * 0.88) * (lang === 'zh' ? 12 : 6.4) + 18,
  );
  const height = sub ? 33 : 22;
  const rectX = align === 'right' ? box.x - width : box.x;
  const anchorX = align === 'right' ? rectX + width : rectX;
  const anchorY = box.y + height * 0.5;
  const elbowX = align === 'right' ? anchorX + 8 : anchorX - 8;

  return (
    <g pointerEvents="none">
      <polyline
        points={`${target.x.toFixed(1)},${target.y.toFixed(1)} ${elbowX.toFixed(1)},${anchorY.toFixed(1)} ${anchorX.toFixed(1)},${anchorY.toFixed(1)}`}
        fill="none"
        stroke="#8E8781"
        strokeWidth={1.05}
        strokeDasharray="2.5 2"
      />
      <circle cx={target.x} cy={target.y} r={3.1} fill={accent} stroke="#FFFFFF" strokeWidth={1.2} />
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
      <text x={rectX + 7.5} y={box.y + (sub ? 13.5 : 14.5)} fontSize={10} fontWeight={700} fill="#211D1B">
        {title}
      </text>
      {sub && (
        <text x={rectX + 7.5} y={box.y + 26} fontSize={8.6} fill="#5E5853">
          {sub}
        </text>
      )}
    </g>
  );
}

const TALUS_PIVOT: Point2D = { x: 266, y: 264 };

function buildFootPose(contraction: number, mode: TissueAnimationProps['mode']) {
  // Talocrural: -15° Dorsiflexion -> +35° Plantarflexion
  const talocruralDeg = lerp(-15, 35, contraction);
  const rotDeg = -talocruralDeg;

  // Subtalar coupling: +18° Eversion during DF shock absorption -> -18° Inversion during PF push-off
  const subtalarDeg = mode === 'isometric' ? 0 : lerp(18, -18, contraction);

  // Windlass 1st MTP extension engages as foot moves toward plantarflexion/push-off
  const windlassT = mode === 'isometric' ? 0.65 : clamp((contraction - 0.15) / 0.85, 0, 1);
  const toeExtDeg = lerp(4, 40, windlassT);
  const archLift = lerp(0, 11, windlassT);

  const footPt = (lx: number, ly: number) =>
    rotatePoint(TALUS_PIVOT.x, TALUS_PIVOT.y, TALUS_PIVOT.x + lx, TALUS_PIVOT.y + ly, rotDeg);

  const calcPost = footPt(58, 30);
  const calcInf = footPt(38, 54);
  const calcMedTubercle = footPt(34, 48);
  const calcAnt = footPt(-12, 36);
  const talusNeck = footPt(-26, 16);
  const navicular = footPt(-52, 22 - archLift * 0.7);
  const medCuneiform = footPt(-78, 28 - archLift * 0.55);
  const mt5Base = footPt(-48, 42);
  const mt1Base = footPt(-92, 34 - archLift * 0.4);
  const mtHead = footPt(-136, 48);

  // Big toe (1st proximal & distal phalanx) extending upward around mtHead for windlass
  const toeTip = rotatePoint(mtHead.x, mtHead.y, mtHead.x - 40, mtHead.y + 4, rotDeg + toeExtDeg);
  const archCableMid = footPt(-46, 48 - archLift);

  return {
    talocruralDeg,
    rotDeg,
    subtalarDeg,
    windlassT,
    toeExtDeg,
    archLift,
    calcPost,
    calcInf,
    calcMedTubercle,
    calcAnt,
    talusNeck,
    navicular,
    medCuneiform,
    mt5Base,
    mt1Base,
    mtHead,
    toeTip,
    archCableMid,
  };
}

export const AnkleJointComplexAnimation = React.forwardRef<SVGSVGElement, TissueAnimationProps>(
  function AnkleJointComplexAnimation({ phase, mode, layers, lang, compact = false }, ref) {
    const uid = React.useId().replace(/:/g, '');
    const contraction = getContractionLevel(phase, mode);
    const tension = getTensionIntensity(phase, mode);
    const showLabels = layers.labels && !compact;

    const pose = buildFootPose(contraction, mode);
    const ghostDF = buildFootPose(0, 'concentric');
    const ghostPF = buildFootPose(1, 'concentric');

    // Leg landmarks (Tibia & Fibula)
    const tibAntOrigin: Point2D = { x: 244, y: 82 };
    const tibAntTendonStart: Point2D = { x: 242, y: 212 };
    const retinaculumCorner: Point2D = { x: 240, y: 256 };

    const fibHeadOrigin: Point2D = { x: 282, y: 92 };
    const fibTendonStart: Point2D = { x: 284, y: 220 };
    const latMalleolusPulley: Point2D = { x: 278, y: 268 };
    const medMalleolusLandmark: Point2D = { x: 254, y: 258 };

    // Muscle activations
    const tibAntTension = mode === 'isometric' ? 0.78 : lerp(0.95, 0.25, contraction);
    const fibTension = mode === 'isometric' ? 0.85 : 0.3 + tension * 0.68;

    const tibAntColor = tensionColor(tibAntTension);
    const fibColor = tensionColor(fibTension);
    const superficialOpacity = layers.deepLayer ? 0.36 : 0.92;

    const tibAntPath = muscleBellyPath(tibAntOrigin, tibAntTendonStart, 0.2 + tibAntTension * 0.45, 22, -4);
    const tibAntFascicles = fascicleLines(tibAntOrigin, tibAntTendonStart, 0.2 + tibAntTension * 0.45, 20, 4, -4);

    const fibPath = muscleBellyPath(fibHeadOrigin, fibTendonStart, 0.2 + fibTension * 0.42, 18, 4);
    const fibFascicles = fascicleLines(fibHeadOrigin, fibTendonStart, 0.2 + fibTension * 0.42, 16, 3, 4);

    // Posterior Subtalar Inset Coordinates (top-right x: 430..582, y: 44..178)
    const subCenter: Point2D = { x: 506, y: 124 };
    const insetCalcPt = (lx: number, ly: number) =>
      rotatePoint(subCenter.x, subCenter.y, subCenter.x + lx, subCenter.y + ly, pose.subtalarDeg);
    const insetCalcTopL = insetCalcPt(-14, 0);
    const insetCalcTopR = insetCalcPt(14, 0);
    const insetCalcBotL = insetCalcPt(-16, 34);
    const insetCalcBotR = insetCalcPt(16, 34);

    return (
      <svg
        ref={ref}
        viewBox="0 0 600 480"
        className="w-full h-full select-none"
        fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
        role="img"
        aria-label={
          lang === 'zh'
            ? '踝关节复合体背屈跖屈、距下内外翻与足底绞盘动画'
            : 'Ankle joint complex talocrural, subtalar, and plantar fascia windlass animation'
        }
      >
        <defs>
          <linearGradient id={`${uid}-bone-grad`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ECE8E1" />
            <stop offset="65%" stopColor="#DFDAD3" />
            <stop offset="100%" stopColor="#CEC6BC" />
          </linearGradient>
          <linearGradient id={`${uid}-tendon-grad`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F7F1E7" />
            <stop offset="100%" stopColor="#DFC99D" />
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

        {/* Ground Reference Line */}
        <line x1="42" y1="378" x2="410" y2="378" stroke="#DDD4CA" strokeWidth={1.2} strokeDasharray="4 4" />

        {/* Status Telemetry Pill */}
        <g transform="translate(18, 18)">
          <rect width={274} height={26} rx={13} fill="#FFFFFF" fillOpacity={0.92} stroke="#E4DDD6" />
          <text x={12} y={17} fontSize={10} fontWeight={700} fill="#4A433E" className="tabular-nums">
            {lang === 'zh'
              ? `距小腿 ${pose.talocruralDeg < 0 ? `背屈 ${Math.abs(Math.round(pose.talocruralDeg))}°` : `跖屈 +${Math.round(pose.talocruralDeg)}°`} · 距下 ${pose.subtalarDeg >= 0 ? `外翻 ${Math.round(pose.subtalarDeg)}°` : `内翻 ${Math.abs(Math.round(pose.subtalarDeg))}°`}`
              : `Talocrural ${pose.talocruralDeg < 0 ? `${Math.abs(Math.round(pose.talocruralDeg))}° DF` : `+${Math.round(pose.talocruralDeg)}° PF`} · Subtalar ${pose.subtalarDeg >= 0 ? `+${Math.round(pose.subtalarDeg)}° EV` : `${Math.round(pose.subtalarDeg)}° INV`}`}
          </text>
        </g>

        {/* POSTERIOR SUBTALAR (±18° CALCANEAL TILT) INSET */}
        <g id={`${uid}-subtalar-inset`}>
          <rect x={426} y={40} width={156} height={142} rx={10} fill="#FAF8F5" fillOpacity={0.95} stroke="#DDD5CE" />
          <text x={504} y={56} textAnchor="middle" fontSize={9.4} fontWeight={700} fill="#4A433E">
            {lang === 'zh' ? '距下关节后观 (±18° 内外翻)' : 'Subtalar Rear (±18° Tilt)'}
          </text>
          {/* Posterior Tibia/Fibula + Talus Dome */}
          <rect x={492} y={66} width={24} height={28} rx={4} fill={`url(#${uid}-bone-grad)`} stroke="#5E5853" strokeWidth={1.3} />
          <path d="M 484 74 L 490 74 L 490 98 L 482 98 Z" fill="#E4DCD2" stroke="#5E5853" strokeWidth={1.2} />
          <ellipse cx={506} cy={108} rx={14} ry={10} fill={`url(#${uid}-bone-grad)`} stroke="#5E5853" strokeWidth={1.3} />

          {/* Onion Skin Calcaneus ±18° ghosts */}
          {layers.onionSkin && (
            <g opacity={0.22}>
              {[-18, 18].map((deg) => {
                const p1 = rotatePoint(subCenter.x, subCenter.y, subCenter.x - 14, subCenter.y, deg);
                const p2 = rotatePoint(subCenter.x, subCenter.y, subCenter.x + 14, subCenter.y, deg);
                const p3 = rotatePoint(subCenter.x, subCenter.y, subCenter.x + 16, subCenter.y + 34, deg);
                const p4 = rotatePoint(subCenter.x, subCenter.y, subCenter.x - 16, subCenter.y + 34, deg);
                return (
                  <polygon
                    key={deg}
                    points={`${p1.x.toFixed(1)},${p1.y.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)} ${p3.x.toFixed(1)},${p3.y.toFixed(1)} ${p4.x.toFixed(1)},${p4.y.toFixed(1)}`}
                    fill="none"
                    stroke="#6D665F"
                    strokeWidth={1.4}
                    strokeDasharray="3 2"
                  />
                );
              })}
            </g>
          )}

          {/* Active Tilting Calcaneus */}
          <polygon
            points={`${insetCalcTopL.x.toFixed(1)},${insetCalcTopL.y.toFixed(1)} ${insetCalcTopR.x.toFixed(1)},${insetCalcTopR.y.toFixed(1)} ${insetCalcBotR.x.toFixed(1)},${insetCalcBotR.y.toFixed(1)} ${insetCalcBotL.x.toFixed(1)},${insetCalcBotL.y.toFixed(1)}`}
            fill={`url(#${uid}-bone-grad)`}
            stroke="#4A433E"
            strokeWidth={1.5}
            strokeLinejoin="round"
          />
          {/* Eversion stabilizing vector (Fibularis lateral pull on left side = lateral) */}
          <line x1={476} y1={104} x2={476} y2={148} stroke="#2E8B57" strokeWidth={2.1} markerEnd={`url(#${uid}-arrow-green)`} />
          <text x={504} y={173} textAnchor="middle" fontSize={8.8} fontWeight={700} fill={pose.subtalarDeg < 0 ? '#BB4D4D' : '#2E8B57'}>
            {pose.subtalarDeg < 0
              ? lang === 'zh'
                ? `内翻 ${Math.abs(Math.round(pose.subtalarDeg))}° (崴脚倾向)`
                : `Inversion ${Math.abs(Math.round(pose.subtalarDeg))}°`
              : lang === 'zh'
                ? `外翻 ${Math.round(pose.subtalarDeg)}° (腓骨肌缓冲)`
                : `Eversion +${Math.round(pose.subtalarDeg)}°`}
          </text>
        </g>

        {/* ONION SKIN: -15° DF & +35° PF Foot Poses */}
        {layers.onionSkin && (
          <g pointerEvents="none" opacity={0.2}>
            {[ghostDF, ghostPF].map((gp, i) => (
              <path
                key={i}
                d={`M ${gp.calcPost.x.toFixed(1)} ${gp.calcPost.y.toFixed(1)} L ${TALUS_PIVOT.x} ${TALUS_PIVOT.y} L ${gp.mtHead.x.toFixed(1)} ${gp.mtHead.y.toFixed(1)} L ${gp.toeTip.x.toFixed(1)} ${gp.toeTip.y.toFixed(1)}`}
                fill="none"
                stroke="#8D847B"
                strokeWidth={14}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ))}
          </g>
        )}

        {/* OSTEOLOGY: Tibia, Fibula, Talus, Calcaneus, Tarsals, 1st/5th Metatarsals & 1st Phalanx */}
        <g id={`${uid}-skeleton`}>
          {/* Tibia */}
          <path
            d="M 242 54 L 272 54 L 270 256 C 270 266, 250 270, 244 260 Z"
            fill={`url(#${uid}-bone-grad)`}
            stroke="#4A433E"
            strokeWidth={1.6}
            strokeLinejoin="round"
          />
          {/* Fibula & Lateral Malleolus */}
          <path
            d="M 274 74 L 286 74 L 284 268 C 284 278, 272 280, 268 270 Z"
            fill="#E7DFD3"
            stroke="#4A433E"
            strokeWidth={1.45}
            strokeLinejoin="round"
          />

          {/* Talus */}
          <path
            d={`M ${(TALUS_PIVOT.x - 16).toFixed(1)} ${(TALUS_PIVOT.y - 4).toFixed(1)} Q ${TALUS_PIVOT.x} ${(TALUS_PIVOT.y - 16).toFixed(1)} ${(TALUS_PIVOT.x + 18).toFixed(1)} ${(TALUS_PIVOT.y + 4).toFixed(1)} L ${pose.calcAnt.x.toFixed(1)} ${pose.calcAnt.y.toFixed(1)} L ${pose.talusNeck.x.toFixed(1)} ${pose.talusNeck.y.toFixed(1)} Z`}
            fill={`url(#${uid}-bone-grad)`}
            stroke="#4A433E"
            strokeWidth={1.5}
            strokeLinejoin="round"
          />

          {/* Calcaneus */}
          <path
            d={`M ${(TALUS_PIVOT.x + 16).toFixed(1)} ${(TALUS_PIVOT.y + 8).toFixed(1)} L ${pose.calcPost.x.toFixed(1)} ${(pose.calcPost.y - 5).toFixed(1)} C ${(pose.calcPost.x + 8).toFixed(1)} ${(pose.calcPost.y + 12).toFixed(1)}, ${(pose.calcInf.x + 12).toFixed(1)} ${(pose.calcInf.y + 6).toFixed(1)}, ${pose.calcInf.x.toFixed(1)} ${pose.calcInf.y.toFixed(1)} L ${pose.calcAnt.x.toFixed(1)} ${pose.calcAnt.y.toFixed(1)} Z`}
            fill={`url(#${uid}-bone-grad)`}
            stroke="#4A433E"
            strokeWidth={1.6}
            strokeLinejoin="round"
          />

          {/* Navicular & Medial Cuneiform (elevating with windlass arch lift) */}
          <path
            d={`M ${pose.talusNeck.x.toFixed(1)} ${pose.talusNeck.y.toFixed(1)} L ${pose.navicular.x.toFixed(1)} ${(pose.navicular.y - 8).toFixed(1)} L ${pose.medCuneiform.x.toFixed(1)} ${(pose.medCuneiform.y - 6).toFixed(1)} L ${pose.mt1Base.x.toFixed(1)} ${(pose.mt1Base.y + 10).toFixed(1)} L ${pose.calcAnt.x.toFixed(1)} ${pose.calcAnt.y.toFixed(1)} Z`}
            fill={`url(#${uid}-bone-grad)`}
            stroke="#4A433E"
            strokeWidth={1.45}
            strokeLinejoin="round"
          />

          {/* 1st Metatarsal */}
          <path
            d={`M ${pose.mt1Base.x.toFixed(1)} ${(pose.mt1Base.y - 6).toFixed(1)} L ${pose.mtHead.x.toFixed(1)} ${(pose.mtHead.y - 6).toFixed(1)} C ${(pose.mtHead.x - 8).toFixed(1)} ${pose.mtHead.y.toFixed(1)}, ${(pose.mtHead.x - 6).toFixed(1)} ${(pose.mtHead.y + 12).toFixed(1)}, ${(pose.mtHead.x + 4).toFixed(1)} ${(pose.mtHead.y + 10).toFixed(1)} L ${pose.mt1Base.x.toFixed(1)} ${(pose.mt1Base.y + 9).toFixed(1)} Z`}
            fill={`url(#${uid}-bone-grad)`}
            stroke="#4A433E"
            strokeWidth={1.5}
            strokeLinejoin="round"
          />

          {/* 1st Phalanx (Big Toe) */}
          <path
            d={`M ${(pose.mtHead.x - 4).toFixed(1)} ${(pose.mtHead.y - 4).toFixed(1)} L ${pose.toeTip.x.toFixed(1)} ${(pose.toeTip.y - 5).toFixed(1)} C ${(pose.toeTip.x - 8).toFixed(1)} ${pose.toeTip.y.toFixed(1)}, ${(pose.toeTip.x - 4).toFixed(1)} ${(pose.toeTip.y + 9).toFixed(1)}, ${(pose.toeTip.x + 5).toFixed(1)} ${(pose.toeTip.y + 8).toFixed(1)} L ${(pose.mtHead.x - 2).toFixed(1)} ${(pose.mtHead.y + 8).toFixed(1)} Z`}
            fill={`url(#${uid}-bone-grad)`}
            stroke="#4A433E"
            strokeWidth={1.4}
            strokeLinejoin="round"
          />
        </g>

        {/* PLANTAR FASCIA WINDLASS MECHANISM */}
        <g id={`${uid}-windlass`}>
          <path
            d={`M ${pose.calcMedTubercle.x.toFixed(1)} ${pose.calcMedTubercle.y.toFixed(1)} Q ${pose.archCableMid.x.toFixed(1)} ${pose.archCableMid.y.toFixed(1)} ${(pose.mtHead.x + 2).toFixed(1)} ${(pose.mtHead.y + 10).toFixed(1)}`}
            fill="none"
            stroke="#C99A49"
            strokeWidth={3.6 + pose.windlassT * 2.4}
            strokeLinecap="round"
          />
          <path
            d={`M ${pose.calcMedTubercle.x.toFixed(1)} ${pose.calcMedTubercle.y.toFixed(1)} Q ${pose.archCableMid.x.toFixed(1)} ${pose.archCableMid.y.toFixed(1)} ${(pose.mtHead.x + 2).toFixed(1)} ${(pose.mtHead.y + 10).toFixed(1)}`}
            fill="none"
            stroke="#FFF4DB"
            strokeWidth={1.2}
            strokeDasharray="6 3"
          />
          {/* Wrap around 1st MTP drum into proximal phalanx */}
          <path
            d={`M ${(pose.mtHead.x + 2).toFixed(1)} ${(pose.mtHead.y + 10).toFixed(1)} Q ${(pose.mtHead.x - 10).toFixed(1)} ${(pose.mtHead.y + 11).toFixed(1)} ${(pose.toeTip.x + 12).toFixed(1)} ${(pose.toeTip.y + 6).toFixed(1)}`}
            fill="none"
            stroke="#C99A49"
            strokeWidth={2.5}
            strokeLinecap="round"
          />
        </g>

        {/* DEEP LAYER: ATFL & CFL (Inversion Sprain Site), Medial Deltoid & Spring Ligament */}
        {layers.deepLayer && (
          <g id={`${uid}-deep-ligaments`}>
            {/* ATFL: Lateral malleolus -> Talus neck (Primary "崴脚" sprain site) */}
            <line
              x1={latMalleolusPulley.x - 2}
              y1={latMalleolusPulley.y}
              x2={pose.talusNeck.x + 6}
              y2={pose.talusNeck.y + 2}
              stroke="#BB4D4D"
              strokeWidth={4.5}
              strokeLinecap="round"
            />
            <circle cx={(latMalleolusPulley.x + pose.talusNeck.x) * 0.5} cy={(latMalleolusPulley.y + pose.talusNeck.y) * 0.5} r={5.5} fill="#BB4D4D" fillOpacity={0.28} stroke="#BB4D4D" strokeWidth={1.4} />

            {/* CFL: Lateral malleolus tip -> Lateral calcaneus */}
            <line
              x1={latMalleolusPulley.x}
              y1={latMalleolusPulley.y + 4}
              x2={pose.calcPost.x - 12}
              y2={pose.calcPost.y + 4}
              stroke="#C99A49"
              strokeWidth={4}
              strokeLinecap="round"
            />

            {/* Medial Deltoid Ligament (translucent deep band) */}
            <polygon
              points={`${medMalleolusLandmark.x},${medMalleolusLandmark.y} ${pose.talusNeck.x.toFixed(1)},${(pose.talusNeck.y + 6).toFixed(1)} ${pose.calcAnt.x.toFixed(1)},${pose.calcAnt.y.toFixed(1)} ${(TALUS_PIVOT.x + 10).toFixed(1)},${(TALUS_PIVOT.y + 14).toFixed(1)}`}
              fill="#2E66B8"
              fillOpacity={0.22}
              stroke="#2E66B8"
              strokeWidth={1.3}
              strokeDasharray="3 2"
            />

            {/* Spring Ligament (Plantar Calcaneonavicular supporting talus head) */}
            <line
              x1={pose.calcAnt.x}
              y1={pose.calcAnt.y + 2}
              x2={pose.navicular.x}
              y2={pose.navicular.y + 6}
              stroke="#2E8B57"
              strokeWidth={3.6}
              strokeLinecap="round"
            />

            <g transform="translate(18, 50)">
              <rect width={250} height={24} rx={12} fill="#FFF3F2" stroke="#BB4D4D" strokeWidth={1.1} />
              <text x={11} y={15.5} fontSize={9.6} fontWeight={700} fill="#BB4D4D">
                {lang === 'zh'
                  ? '深层：ATFL / CFL 外侧韧带 (内翻崴脚高危区)'
                  : 'Deep: ATFL / CFL Ligaments (Inversion Sprain Site)'}
              </text>
            </g>
          </g>
        )}

        {/* SUPERFICIAL MUSCLES: Tibialis Anterior & Fibularis Longus / Brevis */}
        <g id={`${uid}-muscles`} opacity={superficialOpacity}>
          {/* Tibialis Anterior */}
          <path d={tibAntPath} fill={tibAntColor} stroke="#6E2323" strokeWidth={1.35} />
          {tibAntFascicles.map((d, i) => (
            <path key={`ta-${i}`} d={d} fill="none" stroke="#F8D8D8" strokeWidth={1} opacity={0.62} />
          ))}
          <path
            d={`M ${tibAntTendonStart.x} ${tibAntTendonStart.y} L ${retinaculumCorner.x} ${retinaculumCorner.y} L ${pose.medCuneiform.x.toFixed(1)} ${pose.medCuneiform.y.toFixed(1)}`}
            fill="none"
            stroke={`url(#${uid}-tendon-grad)`}
            strokeWidth={5.2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d={`M ${tibAntTendonStart.x} ${tibAntTendonStart.y} L ${retinaculumCorner.x} ${retinaculumCorner.y} L ${pose.medCuneiform.x.toFixed(1)} ${pose.medCuneiform.y.toFixed(1)}`}
            fill="none"
            stroke="#9B8D7B"
            strokeWidth={1.1}
            strokeLinecap="round"
          />

          {/* Fibularis Longus & Brevis (Lateral Malleolus Pulley) */}
          <path d={fibPath} fill={fibColor} stroke="#6E2323" strokeWidth={1.35} />
          {fibFascicles.map((d, i) => (
            <path key={`fib-${i}`} d={d} fill="none" stroke="#F8D8D8" strokeWidth={1} opacity={0.62} />
          ))}
          {/* Tendon wrapping posterior to lateral malleolus pulley -> 5th MT (Brevis) & plantar 1st MT (Longus) */}
          <path
            d={`M ${fibTendonStart.x} ${fibTendonStart.y} L ${latMalleolusPulley.x + 5} ${latMalleolusPulley.y + 4} L ${pose.mt5Base.x.toFixed(1)} ${pose.mt5Base.y.toFixed(1)}`}
            fill="none"
            stroke={`url(#${uid}-tendon-grad)`}
            strokeWidth={5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d={`M ${latMalleolusPulley.x + 5} ${latMalleolusPulley.y + 4} Q ${pose.calcAnt.x.toFixed(1)} ${(pose.calcAnt.y + 18).toFixed(1)} ${pose.mt1Base.x.toFixed(1)} ${(pose.mt1Base.y + 8).toFixed(1)}`}
            fill="none"
            stroke="#DFC99D"
            strokeWidth={3.4}
            strokeLinecap="round"
            strokeDasharray="4 2"
          />
        </g>

        {/* ORIGIN & INSERTION MARKERS */}
        {layers.originInsertion && (
          <g pointerEvents="none">
            <circle cx={tibAntOrigin.x} cy={tibAntOrigin.y} r={5} fill="#2E66B8" stroke="#FFFFFF" strokeWidth={1.4} />
            <circle cx={fibHeadOrigin.x} cy={fibHeadOrigin.y} r={5} fill="#2E66B8" stroke="#FFFFFF" strokeWidth={1.4} />
            <circle cx={pose.calcMedTubercle.x} cy={pose.calcMedTubercle.y} r={4.8} fill="#2E66B8" stroke="#FFFFFF" strokeWidth={1.4} />

            <circle cx={pose.medCuneiform.x} cy={pose.medCuneiform.y} r={5} fill="#2E8B57" stroke="#FFFFFF" strokeWidth={1.4} />
            <circle cx={pose.mt5Base.x} cy={pose.mt5Base.y} r={4.8} fill="#2E8B57" stroke="#FFFFFF" strokeWidth={1.4} />
            <circle cx={pose.mtHead.x} cy={pose.mtHead.y} r={4.8} fill="#2E8B57" stroke="#FFFFFF" strokeWidth={1.4} />
          </g>
        )}

        {/* FORCE VECTORS */}
        {layers.vectors && (
          <g pointerEvents="none">
            {/* Talocrural Dorsiflexion / Plantarflexion Arc */}
            <path
              d={`M ${ghostDF.mtHead.x.toFixed(1)} ${(ghostDF.mtHead.y - 12).toFixed(1)}
                  A 150 150 0 0 0 ${ghostPF.mtHead.x.toFixed(1)} ${(ghostPF.mtHead.y + 6).toFixed(1)}`}
              fill="none"
              stroke="#BB4D4D"
              strokeWidth={2}
              strokeDasharray="4 3"
              markerEnd={`url(#${uid}-arrow-red)`}
            />
            {/* Tibialis Anterior DF pull */}
            <line
              x1={pose.medCuneiform.x}
              y1={pose.medCuneiform.y}
              x2={lerpPoint(pose.medCuneiform, retinaculumCorner, 0.72).x}
              y2={lerpPoint(pose.medCuneiform, retinaculumCorner, 0.72).y}
              stroke="#2E66B8"
              strokeWidth={2.5}
              markerEnd={`url(#${uid}-arrow-blue)`}
            />
            {/* Fibularis lateral pulley pull */}
            <line
              x1={pose.mt5Base.x}
              y1={pose.mt5Base.y}
              x2={lerpPoint(pose.mt5Base, latMalleolusPulley, 0.65).x}
              y2={lerpPoint(pose.mt5Base, latMalleolusPulley, 0.65).y}
              stroke="#2E8B57"
              strokeWidth={2.5}
              markerEnd={`url(#${uid}-arrow-green)`}
            />
            {/* Windlass Arch Lift vector */}
            <line
              x1={pose.archCableMid.x}
              y1={pose.archCableMid.y + 10}
              x2={pose.archCableMid.x}
              y2={pose.archCableMid.y - 24}
              stroke="#C99A49"
              strokeWidth={2.6}
              markerEnd={`url(#${uid}-arrow-ochre)`}
            />
          </g>
        )}

        {/* SIMPLIFIED FORM: Mitered-Hinge Dual Axes + Windlass Drum-and-Cable Diagram */}
        {layers.simplifiedForm && (
          <g pointerEvents="none">
            {/* Talocrural Hinge Axis */}
            <line x1={TALUS_PIVOT.x - 26} y1={TALUS_PIVOT.y - 8} x2={TALUS_PIVOT.x + 28} y2={TALUS_PIVOT.y + 6} stroke="#211D1B" strokeWidth={2.6} />
            <circle cx={TALUS_PIVOT.x} cy={TALUS_PIVOT.y} r={6} fill="#FFFFFF" stroke="#211D1B" strokeWidth={2} />

            {/* Oblique Subtalar Axis (~42° mitered hinge) */}
            <line
              x1={pose.calcPost.x + 12}
              y1={pose.calcPost.y + 16}
              x2={pose.navicular.x - 16}
              y2={pose.navicular.y - 26}
              stroke="#2E66B8"
              strokeWidth={2.4}
              strokeDasharray="4 2"
            />

            {/* Windlass Drum at 1st MTP head + Toe Crank Lever */}
            <circle cx={pose.mtHead.x} cy={pose.mtHead.y} r={12} fill="#FFFDF8" fillOpacity={0.85} stroke="#C99A49" strokeWidth={2.4} />
            <line x1={pose.mtHead.x} y1={pose.mtHead.y} x2={pose.toeTip.x} y2={pose.toeTip.y} stroke="#211D1B" strokeWidth={3.2} strokeLinecap="round" />
            <line
              x1={pose.calcMedTubercle.x}
              y1={pose.calcMedTubercle.y}
              x2={pose.mtHead.x}
              y2={pose.mtHead.y + 11}
              stroke="#C99A49"
              strokeWidth={2.8}
            />

            {showLabels && (
              <g transform="translate(18, 422)">
                <rect width={276} height={38} rx={8} fill="#1F1B18" fillOpacity={0.9} />
                <text x={11} y={16} fontSize={9.8} fontWeight={700} fill="#F6F1E9">
                  {lang === 'zh' ? '斜交双轴铰链 + 足底绞盘卷绳机构' : 'MITERED DUAL AXES · WINDLASS DRUM'}
                </text>
                <text x={11} y={30} fontSize={8.8} fill="#C99A49">
                  {lang === 'zh'
                    ? '大脚趾背伸卷紧跖腱膜缆绳，抬升锁死足纵弓'
                    : '1st MTP extension cranks plantar cable taut to lock arch'}
                </text>
              </g>
            )}
          </g>
        )}

        {/* BILINGUAL CALLOUT LABELS */}
        {showLabels && (
          <g>
            <Callout
              target={lerpPoint(tibAntOrigin, tibAntTendonStart, 0.5)}
              box={{ x: 18, y: 92 }}
              en="Tibialis Anterior"
              zh="胫骨前肌 (背屈 + 内翻)"
              subEn="Dorsiflexion & medial arch lift"
              subZh="胫骨外侧 → 内侧楔骨/第1跖骨"
              lang={lang}
              align="left"
              accent="#BB4D4D"
            />
            <Callout
              target={pose.archCableMid}
              box={{ x: 18, y: 374 }}
              en="Plantar Fascia Windlass"
              zh="足底筋膜绞盘机制 (抬高足弓)"
              subEn="1st MTP extension tightens arch"
              subZh="趾背伸绕第1跖骨头拉紧纵弓"
              lang={lang}
              align="left"
              accent="#C99A49"
            />
            <Callout
              target={latMalleolusPulley}
              box={{ x: 584, y: 212 }}
              en="Fibularis Longus & Brevis"
              zh="腓骨长/短肌 (外踝滑轮防内翻)"
              subEn="Eversion torque resists sprain"
              subZh="绕外踝后方滑槽提供外翻保护"
              lang={lang}
              align="right"
              accent="#2E8B57"
            />
            {layers.deepLayer && (
              <Callout
                target={{
                  x: (latMalleolusPulley.x + pose.talusNeck.x) * 0.5,
                  y: (latMalleolusPulley.y + pose.talusNeck.y) * 0.5,
                }}
                box={{ x: 584, y: 296 }}
                en="ATFL · CFL · Deltoid & Spring"
                zh="ATFL/CFL 外侧韧带 (崴脚位点)"
                subEn="Lateral sprain & medial support"
                subZh="内翻崴脚首损 + 三角/弹簧韧带"
                lang={lang}
                align="right"
                accent="#BB4D4D"
              />
            )}
          </g>
        )}
      </svg>
    );
  },
);

AnkleJointComplexAnimation.displayName = 'AnkleJointComplexAnimation';
