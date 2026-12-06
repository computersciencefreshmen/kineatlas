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
    118,
    Math.max(title.length, (sub?.length ?? 0) * 0.88) * (lang === 'zh' ? 12 : 6.4) + 16,
  );
  const height = sub ? 32 : 22;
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
      <circle cx={target.x} cy={target.y} r={3} fill={accent} stroke="#FFFFFF" strokeWidth={1.2} />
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
      <text x={rectX + 7} y={box.y + (sub ? 13 : 14.5)} fontSize={9.8} fontWeight={700} fill="#211D1B">
        {title}
      </text>
      {sub && (
        <text x={rectX + 7} y={box.y + 25.5} fontSize={8.5} fill="#5E5853">
          {sub}
        </text>
      )}
    </g>
  );
}

const SAG_HIP: Point2D = { x: 186, y: 244 };
const COR_STANCE_HIP: Point2D = { x: 408, y: 246 };

function buildSagittalPose(contraction: number) {
  // 4° near-standing -> 105° deep hip hinge
  const hipFlexDeg = lerp(4, 105, contraction);
  // Anterior is left (-X), posterior is right (+X)
  // Pelvis/trunk leans forward (counterclockwise = negative deg) 76%, femur tilts 24% (clockwise = positive deg)
  const trunkRotDeg = -hipFlexDeg * 0.76;
  const femurRotDeg = hipFlexDeg * 0.24;

  const rotTrunk = (dx: number, dy: number) =>
    rotatePoint(SAG_HIP.x, SAG_HIP.y, SAG_HIP.x + dx, SAG_HIP.y + dy, trunkRotDeg);
  const rotFemur = (dx: number, dy: number) =>
    rotatePoint(SAG_HIP.x, SAG_HIP.y, SAG_HIP.x + dx, SAG_HIP.y + dy, femurRotDeg);

  // Pelvis & lumbar spine landmarks (in trunk frame)
  const l3Top = rotTrunk(-2, -138);
  const l5Base = rotTrunk(6, -74);
  const iliacCrestPost = rotTrunk(26, -54);
  const iliacCrestAnt = rotTrunk(-22, -44);
  const asis = rotTrunk(-30, -24);
  const pubicCrest = rotTrunk(-26, 8);
  const ischium = rotTrunk(18, 22);
  const sacrumPost = rotTrunk(34, -22);
  const pelvicBrim = rotTrunk(-18, -12);
  const piriformisOrigin = rotTrunk(28, -10);

  // Femur landmarks (in femur frame)
  const greaterTrochanter = rotFemur(16, 10);
  const lesserTrochanter = rotFemur(-12, 34);
  const glutealTuberosity = rotFemur(10, 56);
  const femurKnee = rotFemur(-2, 134);
  const tibiaAnkle = { x: femurKnee.x + 12, y: femurKnee.y + 54 };

  return {
    hipFlexDeg,
    trunkRotDeg,
    femurRotDeg,
    l3Top,
    l5Base,
    iliacCrestPost,
    iliacCrestAnt,
    asis,
    pubicCrest,
    ischium,
    sacrumPost,
    pelvicBrim,
    piriformisOrigin,
    greaterTrochanter,
    lesserTrochanter,
    glutealTuberosity,
    femurKnee,
    tibiaAnkle,
  };
}

function buildCoronalPelvis(tiltDeg: number) {
  const rot = (dx: number, dy: number) =>
    rotatePoint(COR_STANCE_HIP.x, COR_STANCE_HIP.y, COR_STANCE_HIP.x + dx, COR_STANCE_HIP.y + dy, tiltDeg);

  const stanceIliacTop = rot(-16, -64);
  const stanceIliacMid = rot(-26, -34);
  const stanceAsis = rot(-20, -14);
  const swingHip = rot(94, 0);
  const swingIliacTop = rot(110, -64);
  const swingIliacMid = rot(120, -34);
  const swingAsis = rot(114, -14);
  const symphysis = rot(47, 16);
  const sacrumTop = rot(47, -44);

  return {
    stanceIliacTop,
    stanceIliacMid,
    stanceAsis,
    swingHip,
    swingIliacTop,
    swingIliacMid,
    swingAsis,
    symphysis,
    sacrumTop,
  };
}

export const HipJointComplexAnimation = React.forwardRef<SVGSVGElement, TissueAnimationProps>(
  function HipJointComplexAnimation({ phase, mode, layers, lang, compact = false }, ref) {
    const uid = React.useId().replace(/:/g, '');
    const contraction = getContractionLevel(phase, mode);
    const tension = getTensionIntensity(phase, mode);
    const showLabels = layers.labels && !compact;

    const sag = buildSagittalPose(contraction);
    const ghostUpright = buildSagittalPose(0);
    const ghostHinge = buildSagittalPose(1);

    // Coronal pelvic stabilization: Gluteus Medius holds pelvis level (~0° to -2° slight hiking)
    // vs. +14° Trendelenburg drop ghost when abductor torque fails
    const activePelvicTiltDeg = lerp(-2.5, 1.5, contraction * 0.5);
    const corLevel = buildCoronalPelvis(activePelvicTiltDeg);
    const corDrop = buildCoronalPelvis(15);

    // Coronal stance femur & swing femur
    const corTrochanter: Point2D = { x: COR_STANCE_HIP.x - 24, y: COR_STANCE_HIP.y + 12 };
    const corKnee: Point2D = { x: COR_STANCE_HIP.x + 4, y: 392 };

    // Muscle colors
    const gluteMaxColor = tensionColor(0.28 + tension * 0.72);
    const gluteMedColor = tensionColor(0.32 + tension * 0.68);
    const iliopsoasTension = 0.25 + contraction * 0.65;
    const iliopsoasColor = '#2E66B8';
    const superficialOpacity = layers.deepLayer ? 0.3 : 0.92;

    // Gluteus Maximus (Sagittal): Posterior ilium/sacrum -> gluteal tuberosity / IT tract
    const gluteMaxOrigin = lerpPoint(sag.iliacCrestPost, sag.sacrumPost, 0.52);
    const gluteMaxPath = muscleBellyPath(gluteMaxOrigin, sag.glutealTuberosity, 0.24 + (1 - contraction) * 0.55, 28, 10);
    const gluteMaxFascicles = fascicleLines(gluteMaxOrigin, sag.glutealTuberosity, 0.24 + (1 - contraction) * 0.55, 25, 5, 10);

    // Iliopsoas (Sagittal): Lumbar spine/iliac fossa -> wraps pelvic brim -> lesser trochanter
    const psoasUpperMid = lerpPoint(sag.l3Top, sag.pelvicBrim, 0.55);
    const iliopsoasPath = muscleBellyPath(sag.l5Base, sag.lesserTrochanter, 0.2 + iliopsoasTension * 0.35, 16, -6);

    // Gluteus Medius (Coronal): Iliac crest fan -> Greater trochanter
    const gluteMedOrigin = lerpPoint(corLevel.stanceIliacTop, corLevel.stanceIliacMid, 0.45);
    const gluteMedPath = muscleBellyPath(gluteMedOrigin, corTrochanter, 0.35 + tension * 0.5, 24, -4);
    const gluteMedFascicles = fascicleLines(gluteMedOrigin, corTrochanter, 0.35 + tension * 0.5, 22, 4, -4);

    // Deep layer Piriformis + Sciatic nerve (Sagittal)
    const piriformisPath = muscleBellyPath(sag.piriformisOrigin, sag.greaterTrochanter, 0.2, 11, -2);

    return (
      <svg
        ref={ref}
        viewBox="0 0 600 480"
        className="w-full h-full select-none"
        fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
        role="img"
        aria-label={
          lang === 'zh'
            ? '髋关节复合体矢状面屈伸与冠状面单腿骨盆稳定动画'
            : 'Hip joint complex sagittal hinge and coronal single-leg Trendelenburg stability animation'
        }
      >
        <defs>
          <linearGradient id={`${uid}-bone-grad`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ECE8E1" />
            <stop offset="65%" stopColor="#DFDAD3" />
            <stop offset="100%" stopColor="#CEC6BC" />
          </linearGradient>
          <linearGradient id={`${uid}-psoas-grad`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3B74CB" />
            <stop offset="100%" stopColor="#235096" />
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
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#C99A49" />
          </marker>
        </defs>

        {/* Subtle Dual-Panel Framing & Vertical Divider */}
        <line x1={322} y1={24} x2={322} y2={456} stroke="#E4DDD6" strokeWidth={1.2} strokeDasharray="4 4" />

        {/* Panel Pills */}
        <g transform="translate(16, 16)">
          <rect width={218} height={24} rx={12} fill="#FFFFFF" fillOpacity={0.92} stroke="#E4DDD6" />
          <text x={11} y={15.5} fontSize={9.8} fontWeight={700} fill="#4A433E" className="tabular-nums">
            {lang === 'zh'
              ? `矢状面屈髋 ${Math.round(sag.hipFlexDeg)}° · 臀大肌/髂腰肌`
              : `Sagittal Hinge ${Math.round(sag.hipFlexDeg)}° · Glute/Psoas`}
          </text>
        </g>
        <g transform="translate(336, 16)">
          <rect width={246} height={24} rx={12} fill="#FFFFFF" fillOpacity={0.92} stroke="#E4DDD6" />
          <text x={11} y={15.5} fontSize={9.8} fontWeight={700} fill="#4A433E">
            {lang === 'zh'
              ? '冠状面单腿站立 · 臀中肌防骨盆下坠'
              : 'Coronal Stance · Glute Med vs. Pelvic Drop'}
          </text>
        </g>

        {/* ==================== LEFT PANEL: SAGITTAL HIP HINGE ==================== */}
        <g id={`${uid}-sagittal-panel`}>
          {/* ONION SKIN: Upright vs. Deep Hinge */}
          {layers.onionSkin && (
            <g pointerEvents="none" opacity={0.18}>
              {[ghostUpright, ghostHinge].map((gp, i) => (
                <g key={i}>
                  <line x1={SAG_HIP.x} y1={SAG_HIP.y} x2={gp.l3Top.x} y2={gp.l3Top.y} stroke="#8D847B" strokeWidth={14} strokeLinecap="round" />
                  <line x1={SAG_HIP.x} y1={SAG_HIP.y} x2={gp.femurKnee.x} y2={gp.femurKnee.y} stroke="#8D847B" strokeWidth={14} strokeLinecap="round" />
                </g>
              ))}
            </g>
          )}

          {/* Sagittal Skeleton: Lumbar Spine (L3-L5), Pelvis, Femur */}
          <g>
            {/* Lumbar Vertebrae L3-L5 */}
            {[0.15, 0.45, 0.75].map((f, idx) => {
              const pt = lerpPoint(sag.l5Base, sag.l3Top, f);
              return (
                <rect
                  key={`lum-${idx}`}
                  x={pt.x - 10}
                  y={pt.y - 8}
                  width={20}
                  height={16}
                  rx={4}
                  transform={`rotate(${sag.trunkRotDeg.toFixed(1)} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)})`}
                  fill={`url(#${uid}-bone-grad)`}
                  stroke="#5E5853"
                  strokeWidth={1.3}
                />
              );
            })}

            {/* Sagittal Pelvis (Ilium, Ischium, Pubis, Sacrum) */}
            <path
              d={`M ${sag.iliacCrestAnt.x.toFixed(1)} ${sag.iliacCrestAnt.y.toFixed(1)}
                  C ${sag.iliacCrestPost.x.toFixed(1)} ${(sag.iliacCrestPost.y - 10).toFixed(1)}, ${sag.sacrumPost.x.toFixed(1)} ${sag.sacrumPost.y.toFixed(1)}, ${sag.ischium.x.toFixed(1)} ${sag.ischium.y.toFixed(1)}
                  L ${sag.pubicCrest.x.toFixed(1)} ${sag.pubicCrest.y.toFixed(1)}
                  L ${sag.asis.x.toFixed(1)} ${sag.asis.y.toFixed(1)} Z`}
              fill={`url(#${uid}-bone-grad)`}
              fillOpacity={layers.deepLayer ? 0.56 : 0.94}
              stroke="#4A433E"
              strokeWidth={1.6}
              strokeLinejoin="round"
            />

            {/* Sagittal Femur + Knee */}
            <g transform={`rotate(${sag.femurRotDeg.toFixed(2)}, ${SAG_HIP.x}, ${SAG_HIP.y})`}>
              {/* Femoral head & neck */}
              <circle cx={SAG_HIP.x} cy={SAG_HIP.y} r={14} fill={`url(#${uid}-bone-grad)`} stroke="#4A433E" strokeWidth={1.5} />
              <path
                d={`M ${SAG_HIP.x - 8} ${SAG_HIP.y + 6}
                    L ${SAG_HIP.x + 18} ${SAG_HIP.y + 10}
                    L ${SAG_HIP.x + 12} ${SAG_HIP.y + 56}
                    L ${SAG_HIP.x + 10} ${SAG_HIP.y + 132}
                    C ${SAG_HIP.x + 12} ${SAG_HIP.y + 144}, ${SAG_HIP.x - 14} ${SAG_HIP.y + 144}, ${SAG_HIP.x - 12} ${SAG_HIP.y + 132}
                    L ${SAG_HIP.x - 10} ${SAG_HIP.y + 34} Z`}
                fill={`url(#${uid}-bone-grad)`}
                stroke="#4A433E"
                strokeWidth={1.65}
                strokeLinejoin="round"
              />
            </g>
            {/* Proximal Tibia continuation */}
            <line x1={sag.femurKnee.x} y1={sag.femurKnee.y} x2={sag.tibiaAnkle.x} y2={sag.tibiaAnkle.y} stroke="#DFDAD3" strokeWidth={12} strokeLinecap="round" />
            <line x1={sag.femurKnee.x} y1={sag.femurKnee.y} x2={sag.tibiaAnkle.x} y2={sag.tibiaAnkle.y} stroke="#4A433E" strokeWidth={1.3} strokeLinecap="round" />
          </g>

          {/* DEEP LAYER (Sagittal): Acetabular Labrum, Femoral Neck Axis, Deep Psoas Lumbar Fibers, Piriformis/Sciatic */}
          {layers.deepLayer && (
            <g id={`${uid}-sag-deep`}>
              {/* Acetabular Labrum Ring */}
              <circle cx={SAG_HIP.x} cy={SAG_HIP.y} r={16} fill="none" stroke="#C99A49" strokeWidth={3.2} strokeDasharray="6 3" />
              {/* Femoral Neck Axis */}
              <line
                x1={SAG_HIP.x}
                y1={SAG_HIP.y}
                x2={sag.greaterTrochanter.x}
                y2={sag.greaterTrochanter.y}
                stroke="#2E66B8"
                strokeWidth={2}
                strokeDasharray="3 2"
              />
              {/* Deep Lumbar Psoas Major Attachment (L1-L5) */}
              <path
                d={`M ${sag.l3Top.x.toFixed(1)} ${sag.l3Top.y.toFixed(1)} Q ${psoasUpperMid.x.toFixed(1)} ${psoasUpperMid.y.toFixed(1)} ${sag.pelvicBrim.x.toFixed(1)} ${sag.pelvicBrim.y.toFixed(1)} L ${sag.lesserTrochanter.x.toFixed(1)} ${sag.lesserTrochanter.y.toFixed(1)}`}
                fill="none"
                stroke="#2E66B8"
                strokeWidth={7}
                strokeLinecap="round"
                opacity={0.78}
              />
              {/* Piriformis & Sciatic Nerve Landmark */}
              <path d={piriformisPath} fill="#BB4D4D" fillOpacity={0.78} stroke="#6E2323" strokeWidth={1.1} />
              <path
                d={`M ${(sag.piriformisOrigin.x + 2).toFixed(1)} ${(sag.piriformisOrigin.y + 8).toFixed(1)}
                    Q ${(sag.greaterTrochanter.x + 8).toFixed(1)} ${(sag.greaterTrochanter.y + 18).toFixed(1)} ${(sag.femurKnee.x + 14).toFixed(1)} ${(sag.femurKnee.y - 12).toFixed(1)}`}
                fill="none"
                stroke="#E5B83B"
                strokeWidth={3.6}
                strokeLinecap="round"
              />
            </g>
          )}

          {/* Sagittal Muscles: Iliopsoas & Gluteus Maximus */}
          <g opacity={superficialOpacity}>
            {/* Iliopsoas (#2E66B8 Antagonist / Anterior Pelvic Tilt) */}
            <path d={iliopsoasPath} fill={`url(#${uid}-psoas-grad)`} stroke="#1B3F75" strokeWidth={1.2} />
            {/* Gluteus Maximus (#BB4D4D Prime Extensor) */}
            <path d={gluteMaxPath} fill={gluteMaxColor} stroke="#6E2323" strokeWidth={1.45} />
            {gluteMaxFascicles.map((d, i) => (
              <path key={`gm-${i}`} d={d} fill="none" stroke="#F8D8D8" strokeWidth={1.05} opacity={0.62} />
            ))}
          </g>

          {/* Sagittal O/I Markers */}
          {layers.originInsertion && (
            <g pointerEvents="none">
              <circle cx={gluteMaxOrigin.x} cy={gluteMaxOrigin.y} r={4.8} fill="#2E66B8" stroke="#FFFFFF" strokeWidth={1.4} />
              <circle cx={sag.l5Base.x} cy={sag.l5Base.y} r={4.6} fill="#2E66B8" stroke="#FFFFFF" strokeWidth={1.4} />
              <circle cx={sag.glutealTuberosity.x} cy={sag.glutealTuberosity.y} r={5} fill="#2E8B57" stroke="#FFFFFF" strokeWidth={1.4} />
              <circle cx={sag.lesserTrochanter.x} cy={sag.lesserTrochanter.y} r={4.8} fill="#2E8B57" stroke="#FFFFFF" strokeWidth={1.4} />
            </g>
          )}

          {/* Sagittal Vectors */}
          {layers.vectors && (
            <g pointerEvents="none">
              {/* Gluteus Maximus posterior extension torque arc */}
              <path
                d={`M ${(sag.l5Base.x - 16).toFixed(1)} ${(sag.l5Base.y - 18).toFixed(1)} A 76 76 0 0 1 ${(sag.l5Base.x + 28).toFixed(1)} ${(sag.l5Base.y - 36).toFixed(1)}`}
                fill="none"
                stroke="#BB4D4D"
                strokeWidth={2.8}
                markerEnd={`url(#${uid}-arrow-red)`}
              />
              {/* Iliopsoas anterior pelvic tilt pull vector */}
              <line
                x1={sag.asis.x}
                y1={sag.asis.y}
                x2={sag.asis.x - 16}
                y2={sag.asis.y + 38}
                stroke="#2E66B8"
                strokeWidth={2.5}
                markerEnd={`url(#${uid}-arrow-blue)`}
              />
            </g>
          )}

          {/* Sagittal Simplified Form: Hip-Hinge Lever */}
          {layers.simplifiedForm && (
            <g pointerEvents="none">
              <line x1={SAG_HIP.x} y1={SAG_HIP.y} x2={sag.l3Top.x} y2={sag.l3Top.y} stroke="#211D1B" strokeWidth={3.6} strokeLinecap="round" />
              <line x1={SAG_HIP.x} y1={SAG_HIP.y} x2={sag.femurKnee.x} y2={sag.femurKnee.y} stroke="#211D1B" strokeWidth={3.6} strokeLinecap="round" />
              <polygon
                points={`${SAG_HIP.x},${SAG_HIP.y + 4} ${SAG_HIP.x - 10},${SAG_HIP.y + 20} ${SAG_HIP.x + 10},${SAG_HIP.y + 20}`}
                fill="#C99A49"
                stroke="#211D1B"
                strokeWidth={1.4}
              />
              <circle cx={SAG_HIP.x} cy={SAG_HIP.y} r={5.5} fill="#FFFFFF" stroke="#211D1B" strokeWidth={2} />
            </g>
          )}
        </g>

        {/* ==================== RIGHT PANEL: CORONAL SINGLE-LEG STANCE ==================== */}
        <g id={`${uid}-coronal-panel`}>
          {/* ONION SKIN + TRENDELENBURG PELVIC DROP INDICATOR (+15° drop ghost) */}
          <g pointerEvents="none">
            {/* Always show subtle dashed Trendelenburg reference when vectors or onionSkin is on */}
            {(layers.onionSkin || layers.vectors || layers.deepLayer) && (
              <g opacity={layers.onionSkin ? 0.48 : 0.36}>
                <path
                  d={`M ${corDrop.stanceIliacTop.x.toFixed(1)} ${corDrop.stanceIliacTop.y.toFixed(1)}
                      Q ${corDrop.sacrumTop.x.toFixed(1)} ${corDrop.sacrumTop.y.toFixed(1)} ${corDrop.swingIliacTop.x.toFixed(1)} ${corDrop.swingIliacTop.y.toFixed(1)}
                      L ${corDrop.swingAsis.x.toFixed(1)} ${corDrop.swingAsis.y.toFixed(1)}
                      L ${corDrop.symphysis.x.toFixed(1)} ${corDrop.symphysis.y.toFixed(1)}
                      L ${corDrop.stanceAsis.x.toFixed(1)} ${corDrop.stanceAsis.y.toFixed(1)} Z`}
                  fill="#BB4D4D"
                  fillOpacity={0.08}
                  stroke="#BB4D4D"
                  strokeWidth={1.8}
                  strokeDasharray="4 3"
                />
                {/* Drop arc indicator */}
                <path
                  d={`M ${(corLevel.swingIliacTop.x + 8).toFixed(1)} ${corLevel.swingIliacTop.y.toFixed(1)}
                      A 100 100 0 0 1 ${(corDrop.swingIliacTop.x + 8).toFixed(1)} ${corDrop.swingIliacTop.y.toFixed(1)}`}
                  fill="none"
                  stroke="#BB4D4D"
                  strokeWidth={2}
                  strokeDasharray="3 2"
                  markerEnd={`url(#${uid}-arrow-red)`}
                />
              </g>
            )}
          </g>

          {/* Coronal Pelvis (Level & Stabilized by Gluteus Medius) */}
          <path
            d={`M ${corLevel.stanceIliacTop.x.toFixed(1)} ${corLevel.stanceIliacTop.y.toFixed(1)}
                Q ${corLevel.sacrumTop.x.toFixed(1)} ${corLevel.sacrumTop.y.toFixed(1)} ${corLevel.swingIliacTop.x.toFixed(1)} ${corLevel.swingIliacTop.y.toFixed(1)}
                C ${corLevel.swingIliacMid.x.toFixed(1)} ${corLevel.swingIliacMid.y.toFixed(1)}, ${corLevel.swingAsis.x.toFixed(1)} ${corLevel.swingAsis.y.toFixed(1)}, ${corLevel.swingHip.x.toFixed(1)} ${(corLevel.swingHip.y + 8).toFixed(1)}
                L ${corLevel.symphysis.x.toFixed(1)} ${corLevel.symphysis.y.toFixed(1)}
                L ${COR_STANCE_HIP.x} ${COR_STANCE_HIP.y + 8}
                C ${corLevel.stanceAsis.x.toFixed(1)} ${corLevel.stanceAsis.y.toFixed(1)}, ${corLevel.stanceIliacMid.x.toFixed(1)} ${corLevel.stanceIliacMid.y.toFixed(1)}, ${corLevel.stanceIliacTop.x.toFixed(1)} ${corLevel.stanceIliacTop.y.toFixed(1)} Z`}
            fill={`url(#${uid}-bone-grad)`}
            fillOpacity={layers.deepLayer ? 0.56 : 0.94}
            stroke="#4A433E"
            strokeWidth={1.6}
            strokeLinejoin="round"
          />

          {/* Stance Femur (Weight-Bearing) */}
          <circle cx={COR_STANCE_HIP.x} cy={COR_STANCE_HIP.y} r={13} fill={`url(#${uid}-bone-grad)`} stroke="#4A433E" strokeWidth={1.5} />
          <path
            d={`M ${COR_STANCE_HIP.x - 6} ${COR_STANCE_HIP.y + 4}
                L ${corTrochanter.x} ${corTrochanter.y - 6}
                L ${corTrochanter.x - 4} ${corTrochanter.y + 20}
                L ${corKnee.x - 10} ${corKnee.y}
                C ${corKnee.x - 10} ${corKnee.y + 12}, ${corKnee.x + 14} ${corKnee.y + 12}, ${corKnee.x + 12} ${corKnee.y}
                L ${COR_STANCE_HIP.x + 8} ${COR_STANCE_HIP.y + 22} Z`}
            fill={`url(#${uid}-bone-grad)`}
            stroke="#4A433E"
            strokeWidth={1.65}
            strokeLinejoin="round"
          />

          {/* Swing Femur (Unloaded Contralateral Leg) */}
          <line
            x1={corLevel.swingHip.x}
            y1={corLevel.swingHip.y}
            x2={corLevel.swingHip.x - 2}
            y2={corLevel.swingHip.y + 104}
            stroke="#E2DBD2"
            strokeWidth={13}
            strokeLinecap="round"
          />
          <line
            x1={corLevel.swingHip.x}
            y1={corLevel.swingHip.y}
            x2={corLevel.swingHip.x - 2}
            y2={corLevel.swingHip.y + 104}
            stroke="#7A726B"
            strokeWidth={1.3}
            strokeLinecap="round"
          />

          {/* Deep Layer (Coronal): Acetabular Labrum & Femoral Neck Axis */}
          {layers.deepLayer && (
            <g>
              <circle cx={COR_STANCE_HIP.x} cy={COR_STANCE_HIP.y} r={15.5} fill="none" stroke="#C99A49" strokeWidth={3} strokeDasharray="5 3" />
              <line x1={COR_STANCE_HIP.x} y1={COR_STANCE_HIP.y} x2={corTrochanter.x} y2={corTrochanter.y} stroke="#2E66B8" strokeWidth={2} strokeDasharray="3 2" />
            </g>
          )}

          {/* Gluteus Medius Fan (Coronal) */}
          <g opacity={superficialOpacity}>
            <path d={gluteMedPath} fill={gluteMedColor} stroke="#6E2323" strokeWidth={1.4} />
            {gluteMedFascicles.map((d, i) => (
              <path key={`gmed-${i}`} d={d} fill="none" stroke="#F8D8D8" strokeWidth={1} opacity={0.62} />
            ))}
          </g>

          {/* Coronal O/I Markers */}
          {layers.originInsertion && (
            <g pointerEvents="none">
              <circle cx={gluteMedOrigin.x} cy={gluteMedOrigin.y} r={4.8} fill="#2E66B8" stroke="#FFFFFF" strokeWidth={1.4} />
              <circle cx={corTrochanter.x} cy={corTrochanter.y} r={5} fill="#2E8B57" stroke="#FFFFFF" strokeWidth={1.4} />
            </g>
          )}

          {/* Coronal Vectors */}
          {layers.vectors && (
            <g pointerEvents="none">
              {/* Gluteus Medius leveling pull */}
              <line
                x1={gluteMedOrigin.x}
                y1={gluteMedOrigin.y}
                x2={lerpPoint(gluteMedOrigin, corTrochanter, 0.72).x}
                y2={lerpPoint(gluteMedOrigin, corTrochanter, 0.72).y}
                stroke="#2E8B57"
                strokeWidth={2.7}
                markerEnd={`url(#${uid}-arrow-green)`}
              />
              {/* Gravity / Body Weight vector on center of pelvis */}
              <line
                x1={corLevel.sacrumTop.x}
                y1={corLevel.sacrumTop.y - 12}
                x2={corLevel.sacrumTop.x}
                y2={corLevel.sacrumTop.y + 38}
                stroke="#C99A49"
                strokeWidth={2.4}
                markerEnd={`url(#${uid}-arrow-ochre)`}
              />
            </g>
          )}

          {/* Coronal Simplified Form: Class-1 Pelvic Balance Fulcrum */}
          {layers.simplifiedForm && (
            <g pointerEvents="none">
              {/* Leveling crossbar beam */}
              <line
                x1={corTrochanter.x}
                y1={COR_STANCE_HIP.y - 4}
                x2={corLevel.swingHip.x}
                y2={corLevel.swingHip.y - 4}
                stroke="#211D1B"
                strokeWidth={3.8}
                strokeLinecap="round"
              />
              {/* Fulcrum triangle under stance femoral head */}
              <polygon
                points={`${COR_STANCE_HIP.x},${COR_STANCE_HIP.y} ${COR_STANCE_HIP.x - 10},${COR_STANCE_HIP.y + 18} ${COR_STANCE_HIP.x + 10},${COR_STANCE_HIP.y + 18}`}
                fill="#C99A49"
                stroke="#211D1B"
                strokeWidth={1.4}
              />
              {/* Effort (E) downward on short left arm & Load (L) downward on center-right */}
              <line x1={corTrochanter.x} y1={COR_STANCE_HIP.y - 4} x2={corTrochanter.x} y2={COR_STANCE_HIP.y + 34} stroke="#2E8B57" strokeWidth={2.6} markerEnd={`url(#${uid}-arrow-green)`} />
              <line x1={corLevel.sacrumTop.x} y1={COR_STANCE_HIP.y - 4} x2={corLevel.sacrumTop.x} y2={COR_STANCE_HIP.y + 34} stroke="#BB4D4D" strokeWidth={2.6} markerEnd={`url(#${uid}-arrow-red)`} />

              {showLabels && (
                <g transform="translate(16, 422)">
                  <rect width={286} height={38} rx={8} fill="#1F1B18" fillOpacity={0.9} />
                  <text x={11} y={16} fontSize={9.6} fontWeight={700} fill="#F6F1E9">
                    {lang === 'zh' ? '矢状髋铰链 + 冠状面第1类平衡杠杆' : 'HIP HINGE LEVER · CLASS-1 CORONAL FULCRUM'}
                  </text>
                  <text x={11} y={30} fontSize={8.6} fill="#C99A49">
                    {lang === 'zh'
                      ? '单腿支撑时臀中肌(E)克服体重(L)维持骨盆水平'
                      : 'Stance Glute Med (E) balances body weight (L) on head'}
                  </text>
                </g>
              )}
            </g>
          )}
        </g>

        {/* ==================== BILINGUAL ANATOMICAL CALLOUTS ==================== */}
        {showLabels && (
          <g>
            {/* Sagittal Callouts */}
            <Callout
              target={sag.asis}
              box={{ x: 14, y: 52 }}
              en="Iliopsoas (Ant. Tilt)"
              zh="髂腰肌 (屈髋/骨盆前倾力线)"
              subEn="L1–L5/Iliac Fossa → Lesser Troch."
              subZh="短缩失衡易诱发骨盆前倾腰痛"
              lang={lang}
              align="left"
              accent={iliopsoasColor}
            />
            <Callout
              target={gluteMaxOrigin}
              box={{ x: 14, y: 98 }}
              en="Gluteus Maximus"
              zh="臀大肌 (伸髋主导)"
              subEn="Hip extension torque"
              subZh="后侧链核心伸髋发力源"
              lang={lang}
              align="left"
              accent="#BB4D4D"
            />
            {layers.deepLayer && (
              <Callout
                target={sag.piriformisOrigin}
                box={{ x: 14, y: 364 }}
                en="Labrum · Piriformis · Sciatic N."
                zh="髋臼盂唇 · 梨状肌与坐骨神经"
                subEn="Femoral neck axis & deep landmarks"
                subZh="股骨颈轴线与深层坐骨神经标志"
                lang={lang}
                align="left"
                accent="#C99A49"
              />
            )}

            {/* Coronal Callouts */}
            <Callout
              target={gluteMedOrigin}
              box={{ x: 336, y: 54 }}
              en="Gluteus Medius"
              zh="臀中肌 (单腿稳定防坠)"
              subEn="Levels pelvis in stance"
              subZh="髂骨翼 → 股骨大转子"
              lang={lang}
              align="left"
              accent="#2E8B57"
            />
            <Callout
              target={corDrop.swingIliacTop}
              box={{ x: 344, y: 374 }}
              en="Trendelenburg Pelvic Drop"
              zh="特伦德伦堡骨盆下坠 (阳性)"
              subEn="Contralateral drop if glute med weak"
              subZh="臀中肌无力时对侧骨盆向下方塌坠"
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

HipJointComplexAnimation.displayName = 'HipJointComplexAnimation';
