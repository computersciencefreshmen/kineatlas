import React from 'react';
import type { TissueAnimationProps } from '../../types/anatomy';
import {
  fascicleLines,
  getContractionLevel,
  getTensionIntensity,
  lerp,
  muscleBellyPath,
  rotatePoint,
  tensionColor,
} from '../../utils/kinematics';

interface VertebraPose {
  label: string;
  isThoracic: boolean;
  cx: number;
  cy: number;
  angleDeg: number;
  topLeft: { x: number; y: number };
  topRight: { x: number; y: number };
  botLeft: { x: number; y: number };
  botRight: { x: number; y: number };
  canalPt: { x: number; y: number };
  spinousBase: { x: number; y: number };
  spinousTip: { x: number; y: number };
}

const VERTEBRA_SPECS = [
  { label: 'L5', isThoracic: false, neutralDeg: -14, flexDeg: -3 },
  { label: 'L4', isThoracic: false, neutralDeg: -5, flexDeg: -7 },
  { label: 'L3', isThoracic: false, neutralDeg: 3, flexDeg: -11 },
  { label: 'L2', isThoracic: false, neutralDeg: 9, flexDeg: -15 },
  { label: 'L1', isThoracic: false, neutralDeg: 10, flexDeg: -18 },
  { label: 'T12', isThoracic: true, neutralDeg: 4, flexDeg: -20 },
  { label: 'T11', isThoracic: true, neutralDeg: -4, flexDeg: -22 },
  { label: 'T10', isThoracic: true, neutralDeg: -10, flexDeg: -24 },
] as const;

function buildSpineChain(flexFactor: number): VertebraPose[] {
  let curX = 336;
  let curY = 366;
  const stepLen = 28;
  const list: VertebraPose[] = [];

  for (let i = 0; i < VERTEBRA_SPECS.length; i++) {
    const spec = VERTEBRA_SPECS[i];
    const angleDeg = spec.neutralDeg + spec.flexDeg * flexFactor;
    const rad = (angleDeg * Math.PI) / 180;
    curX += stepLen * Math.sin(rad);
    curY -= stepLen * Math.cos(rad);

    const halfW = spec.isThoracic ? 12 : 14;
    const halfH = spec.isThoracic ? 8.5 : 9.5;
    const localPt = (lx: number, ly: number) =>
      rotatePoint(curX, curY, curX + lx, curY + ly, angleDeg);

    list.push({
      label: spec.label,
      isThoracic: spec.isThoracic,
      cx: curX,
      cy: curY,
      angleDeg,
      topLeft: localPt(-halfW, -halfH),
      topRight: localPt(halfW, -halfH),
      botLeft: localPt(-halfW, halfH),
      botRight: localPt(halfW, halfH),
      canalPt: localPt(halfW + 7, 0),
      spinousBase: localPt(halfW + 10, -2),
      spinousTip: localPt(halfW + (spec.isThoracic ? 26 : 24), spec.isThoracic ? 7 : 3),
    });
  }
  return list;
}

function buildCoilSpring(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  coils: number,
  amp: number,
): string {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;

  const pts: string[] = [`M ${x1.toFixed(1)} ${y1.toFixed(1)}`];
  const lead = 0.12;
  pts.push(`L ${(x1 + dx * lead).toFixed(1)} ${(y1 + dy * lead).toFixed(1)}`);

  const steps = coils * 2;
  for (let i = 1; i < steps; i++) {
    const t = lead + ((1 - 2 * lead) * i) / steps;
    const side = i % 2 === 1 ? 1 : -1;
    const px = x1 + dx * t + nx * side * amp;
    const py = y1 + dy * t + ny * side * amp;
    pts.push(`L ${px.toFixed(1)} ${py.toFixed(1)}`);
  }

  pts.push(`L ${(x1 + dx * (1 - lead)).toFixed(1)} ${(y1 + dy * (1 - lead)).toFixed(1)}`);
  pts.push(`L ${x2.toFixed(1)} ${y2.toFixed(1)}`);
  return pts.join(' ');
}

export const CoreSpineAnimation = React.forwardRef<SVGSVGElement, TissueAnimationProps>(
  ({ phase, mode, layers, lang, compact = false }, ref) => {
    const contraction = getContractionLevel(phase, mode);
    const tension = getTensionIntensity(phase, mode);
    const showLabels = layers.labels && !compact;

    // flexFactor: -1 (extension limit) -> +1 (flexion & bracing)
    const flexFactor = lerp(-1, 1, contraction);
    const spine = buildSpineChain(flexFactor);
    const ghostSpine = buildSpineChain(contraction > 0.5 ? -1 : 1);

    const t10 = spine[7];
    const t12 = spine[5];
    const l5 = spine[0];

    // Sacral S1 top plate
    const s1Left = { x: 322, y: 365 };
    const s1Right = { x: 350, y: 374 };

    // Ribcage / sternum moves with upper thoracolumbar anchor (T10-T12)
    const ribPivot = { x: t12.cx, y: t12.cy };
    const ribRotDeg = t10.angleDeg + 10;
    const ribPt = (lx: number, ly: number) =>
      rotatePoint(ribPivot.x, ribPivot.y, ribPivot.x + lx, ribPivot.y + ly, ribRotDeg);

    const sternumTop = ribPt(-122, -78);
    const xiphoidTip = ribPt(-114, -22);
    const costalMid = ribPt(-88, -10);
    const costalPost = ribPt(-36, -4);
    const rib10Ant = ribPt(-106, -46);
    const rib11Ant = ribPt(-94, -28);
    const rib12Ant = ribPt(-68, -12);

    // Pelvis landmarks (fixed lower anchor)
    const pubicCrest = { x: 204, y: 406 };
    const asis = { x: 228, y: 348 };
    const iliacCrestTop = { x: 298, y: 332 };
    const iliacCrestPost = { x: 356, y: 360 };

    // Ghost ribcage for onion skin
    const ghostT12 = ghostSpine[5];
    const ghostT10 = ghostSpine[7];
    const ghostRibRot = ghostT10.angleDeg + 10;
    const ghostRibPt = (lx: number, ly: number) =>
      rotatePoint(ghostT12.cx, ghostT12.cy, ghostT12.cx + lx, ghostT12.cy + ly, ghostRibRot);
    const ghostXiphoid = ghostRibPt(-114, -22);
    const ghostSternumTop = ghostRibPt(-122, -78);

    // Rectus Abdominis (4 muscle bellies separated by 3 tendinous intersections)
    const rectusTop = { x: xiphoidTip.x + 6, y: xiphoidTip.y + 4 };
    const rectusBot = { x: pubicCrest.x + 2, y: pubicCrest.y - 6 };
    const intersectionFracs = [0.22, 0.45, 0.68];
    const rectusNodes = [
      rectusTop,
      ...intersectionFracs.map((f) => ({
        x: lerp(rectusTop.x, rectusBot.x, f) - contraction * 4,
        y: lerp(rectusTop.y, rectusBot.y, f),
      })),
      rectusBot,
    ];

    const muscleFill = tensionColor(tension);
    const superficialOpacity = layers.deepLayer ? 0.3 : 0.92;

    // External Oblique (#2E66B8 synergist)
    const extObliqueOrigin = { x: costalMid.x + 12, y: costalMid.y + 6 };
    const extObliqueIns = { x: asis.x + 16, y: asis.y - 4 };
    const extObliquePath = muscleBellyPath(extObliqueOrigin, extObliqueIns, contraction * 0.8, 30, 8);
    const extObliqueFascicles = fascicleLines(extObliqueOrigin, extObliqueIns, contraction * 0.8, 28, 5, 8);

    // Erector Spinae (#2E8B57 antagonist) running along posterior spinous groove
    const erectorPts = [
      { x: iliacCrestPost.x + 8, y: iliacCrestPost.y + 12 },
      ...spine.map((v) => ({ x: v.spinousBase.x + 8, y: v.spinousBase.y })),
    ];
    const erectorPath = erectorPts
      .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ');

    // Bony contact limit indicator in extension (contraction < 0.14)
    const isExtensionLimit = contraction < 0.14;
    const contactPairA = spine[1].spinousTip; // L4
    const contactPairB = spine[0].spinousTip; // L5
    const contactMid = {
      x: (contactPairA.x + contactPairB.x) * 0.5,
      y: (contactPairA.y + contactPairB.y) * 0.5,
    };

    // Transversus abdominis horizontal corset lines (deep layer)
    const tvaYOffsets = [0.28, 0.44, 0.6, 0.76];
    const braceInward = 4 + tension * 8;

    // Net sagittal flexion angle readout (-14° extension to +26° flexion)
    const sagittalAngleDeg = Math.round(lerp(-14, 26, contraction));

    return (
      <svg
        ref={ref}
        viewBox="0 0 600 480"
        className="w-full h-full select-none"
        role="img"
        aria-label={lang === 'zh' ? '脊柱屈伸与核心稳定生物力学动画' : 'Core and lumbar spine flexion/extension animation'}
      >
        <defs>
          <linearGradient id="spine-bone-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f8f4ee" />
            <stop offset="60%" stopColor="#eee5d9" />
            <stop offset="100%" stopColor="#dcd0bf" />
          </linearGradient>
          <linearGradient id="spine-disc-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#cfdce3" />
            <stop offset="100%" stopColor="#9eb8c7" />
          </linearGradient>
          <linearGradient id="spine-oblique-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#3c77ce" />
            <stop offset="100%" stopColor="#245299" />
          </linearGradient>
          <linearGradient id="spine-erector-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#38a169" />
            <stop offset="100%" stopColor="#236e45" />
          </linearGradient>
          <marker
            id="spine-arrow-crimson"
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
            id="spine-arrow-blue"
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
            id="spine-arrow-green"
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

        {/* Subtle Sagittal Plumb Line */}
        <g opacity="0.35">
          <line x1="336" y1="48" x2="336" y2="438" stroke="#d9d0c7" strokeWidth="1" strokeDasharray="4 4" />
          <line x1="120" y1="428" x2="460" y2="428" stroke="#e4dcd4" strokeWidth="1" strokeDasharray="4 4" />
        </g>

        {/* ONION SKIN: Opposite Extreme Pose */}
        {layers.onionSkin && (
          <g opacity="0.22">
            <path
              d={ghostSpine
                .map((v, i) => `${i === 0 ? 'M' : 'L'} ${v.cx.toFixed(1)} ${v.cy.toFixed(1)}`)
                .join(' ')}
              fill="none"
              stroke="#5e5853"
              strokeWidth="22"
              strokeLinecap="round"
              strokeDasharray="6 5"
            />
            <line
              x1={ghostSternumTop.x}
              y1={ghostSternumTop.y}
              x2={ghostXiphoid.x}
              y2={ghostXiphoid.y}
              stroke="#5e5853"
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray="5 4"
            />
          </g>
        )}

        {/* SKELETAL LAYER: Sacrum/Pelvis, Intervertebral Discs, Vertebrae T10-L5, Lower Ribcage/Sternum */}
        <g id="spine-skeleton">
          {/* Sacrum & Coccyx */}
          <path
            d={`M ${s1Left.x} ${s1Left.y} L ${s1Right.x} ${s1Right.y} C 368 386, 372 414, 358 434 C 348 446, 336 440, 334 426 C 330 404, 326 382, ${s1Left.x} ${s1Left.y} Z`}
            fill="url(#spine-bone-grad)"
            stroke="#5e5853"
            strokeWidth="1.6"
          />

          {/* Pelvis / Iliac Crest / Pubic Symphysis */}
          <path
            d={`M ${iliacCrestPost.x} ${iliacCrestPost.y} C 338 334, ${iliacCrestTop.x} ${iliacCrestTop.y}, ${asis.x} ${asis.y} C 218 358, 214 382, ${pubicCrest.x} ${pubicCrest.y} C 194 416, 204 432, 224 430 C 254 426, 294 406, 326 392 L ${s1Left.x} ${s1Left.y} Z`}
            fill="url(#spine-bone-grad)"
            fillOpacity="0.88"
            stroke="#5e5853"
            strokeWidth="1.6"
          />

          {/* Intervertebral Discs (L5-S1 through T10-T11) */}
          <path
            d={`M ${s1Left.x} ${s1Left.y} L ${s1Right.x} ${s1Right.y} L ${l5.botRight.x.toFixed(1)} ${l5.botRight.y.toFixed(1)} L ${l5.botLeft.x.toFixed(1)} ${l5.botLeft.y.toFixed(1)} Z`}
            fill="url(#spine-disc-grad)"
            stroke="#5e7685"
            strokeWidth="1.1"
          />
          {spine.slice(0, -1).map((v, idx) => {
            const nextV = spine[idx + 1];
            return (
              <path
                key={`disc-${v.label}`}
                d={`M ${v.topLeft.x.toFixed(1)} ${v.topLeft.y.toFixed(1)} L ${v.topRight.x.toFixed(1)} ${v.topRight.y.toFixed(1)} L ${nextV.botRight.x.toFixed(1)} ${nextV.botRight.y.toFixed(1)} L ${nextV.botLeft.x.toFixed(1)} ${nextV.botLeft.y.toFixed(1)} Z`}
                fill="url(#spine-disc-grad)"
                stroke="#5e7685"
                strokeWidth="1.1"
              />
            );
          })}

          {/* Lower Ribcage & Sternum (moves with T10-T12) */}
          <g id="spine-ribcage">
            {/* Ribs T10, T11, T12 */}
            <path
              d={`M ${t10.cx.toFixed(1)} ${t10.cy.toFixed(1)} Q ${((t10.cx + rib10Ant.x) * 0.5 - 12).toFixed(1)} ${(t10.cy + 14).toFixed(1)} ${rib10Ant.x.toFixed(1)} ${rib10Ant.y.toFixed(1)} L ${xiphoidTip.x.toFixed(1)} ${xiphoidTip.y.toFixed(1)}`}
              fill="none"
              stroke="#ddd2c4"
              strokeWidth="7"
              strokeLinecap="round"
            />
            <path
              d={`M ${t10.cx.toFixed(1)} ${t10.cy.toFixed(1)} Q ${((t10.cx + rib10Ant.x) * 0.5 - 12).toFixed(1)} ${(t10.cy + 14).toFixed(1)} ${rib10Ant.x.toFixed(1)} ${rib10Ant.y.toFixed(1)}`}
              fill="none"
              stroke="#756d65"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
            <path
              d={`M ${spine[6].cx.toFixed(1)} ${spine[6].cy.toFixed(1)} Q ${((spine[6].cx + rib11Ant.x) * 0.5 - 8).toFixed(1)} ${(spine[6].cy + 16).toFixed(1)} ${rib11Ant.x.toFixed(1)} ${rib11Ant.y.toFixed(1)}`}
              fill="none"
              stroke="#e5dccf"
              strokeWidth="6.5"
              strokeLinecap="round"
            />
            <path
              d={`M ${spine[6].cx.toFixed(1)} ${spine[6].cy.toFixed(1)} Q ${((spine[6].cx + rib11Ant.x) * 0.5 - 8).toFixed(1)} ${(spine[6].cy + 16).toFixed(1)} ${rib11Ant.x.toFixed(1)} ${rib11Ant.y.toFixed(1)}`}
              fill="none"
              stroke="#756d65"
              strokeWidth="1.3"
              strokeLinecap="round"
            />
            <path
              d={`M ${t12.cx.toFixed(1)} ${t12.cy.toFixed(1)} Q ${costalPost.x.toFixed(1)} ${(costalPost.y + 10).toFixed(1)} ${rib12Ant.x.toFixed(1)} ${rib12Ant.y.toFixed(1)}`}
              fill="none"
              stroke="#e5dccf"
              strokeWidth="5.5"
              strokeLinecap="round"
            />
            <path
              d={`M ${t12.cx.toFixed(1)} ${t12.cy.toFixed(1)} Q ${costalPost.x.toFixed(1)} ${(costalPost.y + 10).toFixed(1)} ${rib12Ant.x.toFixed(1)} ${rib12Ant.y.toFixed(1)}`}
              fill="none"
              stroke="#756d65"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
            {/* Costal margin arch */}
            <path
              d={`M ${xiphoidTip.x.toFixed(1)} ${xiphoidTip.y.toFixed(1)} Q ${rib10Ant.x.toFixed(1)} ${(rib10Ant.y + 22).toFixed(1)} ${costalMid.x.toFixed(1)} ${costalMid.y.toFixed(1)}`}
              fill="none"
              stroke="#d6cab9"
              strokeWidth="5.5"
              strokeLinecap="round"
            />
            {/* Sternum & Xiphoid Process */}
            <line
              x1={sternumTop.x}
              y1={sternumTop.y}
              x2={xiphoidTip.x}
              y2={xiphoidTip.y}
              stroke="#f1e9de"
              strokeWidth="10"
              strokeLinecap="round"
            />
            <line
              x1={sternumTop.x}
              y1={sternumTop.y}
              x2={xiphoidTip.x}
              y2={xiphoidTip.y}
              stroke="#5e5853"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </g>

          {/* Vertebral Bodies + Spinous Processes (L5 to T10) */}
          {spine.map((v) => (
            <g key={v.label}>
              {/* Spinous Process & Neural Arch */}
              <path
                d={`M ${v.topRight.x.toFixed(1)} ${v.topRight.y.toFixed(1)} L ${v.spinousBase.x.toFixed(1)} ${(v.spinousBase.y - 4).toFixed(1)} L ${v.spinousTip.x.toFixed(1)} ${(v.spinousTip.y - 2).toFixed(1)} L ${v.spinousTip.x.toFixed(1)} ${(v.spinousTip.y + 4).toFixed(1)} L ${v.spinousBase.x.toFixed(1)} ${(v.spinousBase.y + 6).toFixed(1)} L ${v.botRight.x.toFixed(1)} ${v.botRight.y.toFixed(1)} Z`}
                fill="#ebe2d5"
                stroke="#5e5853"
                strokeWidth="1.25"
                strokeLinejoin="round"
              />
              {/* Vertebral Body */}
              <path
                d={`M ${v.topLeft.x.toFixed(1)} ${v.topLeft.y.toFixed(1)} L ${v.topRight.x.toFixed(1)} ${v.topRight.y.toFixed(1)} L ${v.botRight.x.toFixed(1)} ${v.botRight.y.toFixed(1)} L ${v.botLeft.x.toFixed(1)} ${v.botLeft.y.toFixed(1)} Z`}
                fill="url(#spine-bone-grad)"
                stroke="#5e5853"
                strokeWidth="1.45"
                strokeLinejoin="round"
              />
              {showLabels && (
                <text
                  x={v.cx}
                  y={v.cy + 3}
                  textAnchor="middle"
                  fontSize="7.5"
                  fontWeight="700"
                  fill="#5e5853"
                >
                  {v.label}
                </text>
              )}
            </g>
          ))}

          {/* Bony Contact Limit Highlight in Extension */}
          {isExtensionLimit && (
            <g>
              <circle
                cx={contactMid.x}
                cy={contactMid.y}
                r="10"
                fill="#bb4d4d"
                fillOpacity="0.22"
                stroke="#bb4d4d"
                strokeWidth="1.5"
                strokeDasharray="2 2"
              />
              <circle cx={contactMid.x} cy={contactMid.y} r="3" fill="#bb4d4d" />
            </g>
          )}
        </g>

        {/* DEEP LAYER: Transversus Abdominis Corset Fibers, Disc Nucleus Cutaway, Spinal Canal */}
        {layers.deepLayer && (
          <g id="spine-deep-layer">
            {/* Spinal Canal & Neural Tract Alignment */}
            <path
              d={[
                `M ${(s1Right.x + 5).toFixed(1)} ${(s1Right.y + 4).toFixed(1)}`,
                ...spine.map((v) => `L ${v.canalPt.x.toFixed(1)} ${v.canalPt.y.toFixed(1)}`),
              ].join(' ')}
              fill="none"
              stroke="#e5b83b"
              strokeWidth="4.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.88"
            />
            <path
              d={[
                `M ${(s1Right.x + 5).toFixed(1)} ${(s1Right.y + 4).toFixed(1)}`,
                ...spine.map((v) => `L ${v.canalPt.x.toFixed(1)} ${v.canalPt.y.toFixed(1)}`),
              ].join(' ')}
              fill="none"
              stroke="#fff6d1"
              strokeWidth="1.8"
              strokeDasharray="4 3"
            />

            {/* Intervertebral Disc Nucleus Pulposus Cutaways */}
            {spine.slice(0, -1).map((v, idx) => {
              const nextV = spine[idx + 1];
              const discCenter = {
                x: (v.topLeft.x + v.topRight.x + nextV.botLeft.x + nextV.botRight.x) * 0.25 + flexFactor * 2.5,
                y: (v.topLeft.y + v.topRight.y + nextV.botLeft.y + nextV.botRight.y) * 0.25,
              };
              return (
                <ellipse
                  key={`nuc-${v.label}`}
                  cx={discCenter.x}
                  cy={discCenter.y}
                  rx="5.5"
                  ry="2.6"
                  transform={`rotate(${v.angleDeg.toFixed(1)} ${discCenter.x.toFixed(1)} ${discCenter.y.toFixed(1)})`}
                  fill="#4d85a8"
                  stroke="#ffffff"
                  strokeWidth="0.9"
                />
              );
            })}

            {/* Transversus Abdominis Horizontal Corset Fibers */}
            {tvaYOffsets.map((f, idx) => {
              const antPt = {
                x: lerp(rectusTop.x, rectusBot.x, f) + 6,
                y: lerp(rectusTop.y, rectusBot.y, f),
              };
              const postPt = {
                x: lerp(t12.cx - 18, l5.cx - 18, f),
                y: lerp(t12.cy, l5.cy, f) + 6,
              };
              const midY = (antPt.y + postPt.y) * 0.5 + braceInward * 0.35;
              const midX = (antPt.x + postPt.x) * 0.5;
              return (
                <g key={`tva-${idx}`}>
                  <path
                    d={`M ${antPt.x.toFixed(1)} ${antPt.y.toFixed(1)} Q ${midX.toFixed(1)} ${midY.toFixed(1)} ${postPt.x.toFixed(1)} ${postPt.y.toFixed(1)}`}
                    fill="none"
                    stroke="#bb4d4d"
                    strokeWidth="6.5"
                    strokeOpacity="0.65"
                    strokeLinecap="round"
                  />
                  <path
                    d={`M ${antPt.x.toFixed(1)} ${antPt.y.toFixed(1)} Q ${midX.toFixed(1)} ${midY.toFixed(1)} ${postPt.x.toFixed(1)} ${postPt.y.toFixed(1)}`}
                    fill="none"
                    stroke="#ffe1e1"
                    strokeWidth="1.2"
                    strokeDasharray="6 3"
                  />
                </g>
              );
            })}
          </g>
        )}

        {/* SUPERFICIAL MUSCLES: Rectus Abdominis (3 Tendinous Intersections), External Oblique, Erector Spinae */}
        <g id="spine-muscles">
          {/* Erector Spinae (#2E8B57 Antagonist) */}
          <g opacity={layers.deepLayer ? 0.45 : 0.92}>
            <path
              d={erectorPath}
              fill="none"
              stroke="url(#spine-erector-grad)"
              strokeWidth="15"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d={erectorPath}
              fill="none"
              stroke="#c5ebd4"
              strokeWidth="1.2"
              strokeDasharray="7 4"
              strokeOpacity="0.6"
            />
          </g>

          {/* External Oblique (#2E66B8 Synergist) */}
          <g opacity={superficialOpacity}>
            <path
              d={extObliquePath}
              fill="url(#spine-oblique-grad)"
              stroke="#1b3f75"
              strokeWidth="1.2"
            />
            {extObliqueFascicles.map((d, idx) => (
              <path
                key={`obq-f-${idx}`}
                d={d}
                fill="none"
                stroke="#cde0ff"
                strokeOpacity="0.55"
                strokeWidth="1.1"
              />
            ))}
          </g>

          {/* Rectus Abdominis (4 segment bellies + 3 tendinous intersections) */}
          <g opacity={superficialOpacity}>
            {rectusNodes.slice(0, -1).map((pStart, idx) => {
              const pEnd = rectusNodes[idx + 1];
              const segPath = muscleBellyPath(pStart, pEnd, contraction * 0.95, 22, -2);
              const segFibers = fascicleLines(pStart, pEnd, contraction * 0.95, 19, 3, -2);
              return (
                <g key={`rectus-seg-${idx}`}>
                  <path
                    d={segPath}
                    fill={muscleFill}
                    stroke="#6e2929"
                    strokeWidth="1.15"
                  />
                  {segFibers.map((d, fIdx) => (
                    <path
                      key={`rf-${idx}-${fIdx}`}
                      d={d}
                      fill="none"
                      stroke="#ffd4d4"
                      strokeOpacity="0.48"
                      strokeWidth="1"
                    />
                  ))}
                </g>
              );
            })}

            {/* 3 Tendinous Intersections */}
            {rectusNodes.slice(1, 4).map((node, idx) => (
              <line
                key={`ti-${idx}`}
                x1={node.x - 12}
                y1={node.y}
                x2={node.x + 12}
                y2={node.y}
                stroke="#f5efe6"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
            ))}
          </g>
        </g>

        {/* ORIGIN & INSERTION MARKERS */}
        {layers.originInsertion && (
          <g id="spine-oi-markers">
            {/* Rectus Origin (Pubic crest - Blue) & Insertion (Xiphoid/Costal - Green) */}
            <circle cx={pubicCrest.x} cy={pubicCrest.y} r="6" fill="#2e66b8" stroke="#ffffff" strokeWidth="1.8" />
            <circle cx={xiphoidTip.x} cy={xiphoidTip.y} r="6" fill="#2e8b57" stroke="#ffffff" strokeWidth="1.8" />
            {/* External Oblique Origin (Ribs - Blue) & Insertion (Iliac crest - Green) */}
            <circle cx={extObliqueOrigin.x} cy={extObliqueOrigin.y} r="5" fill="#2e66b8" stroke="#ffffff" strokeWidth="1.5" />
            <circle cx={extObliqueIns.x} cy={extObliqueIns.y} r="5" fill="#2e8b57" stroke="#ffffff" strokeWidth="1.5" />
          </g>
        )}

        {/* FORCE VECTORS */}
        {layers.vectors && (
          <g id="spine-vectors">
            {/* Anterior Flexion Pull (Rectus Abdominis) */}
            <line
              x1={rectusTop.x - 24}
              y1={rectusTop.y + 8}
              x2={rectusTop.x - 24}
              y2={rectusTop.y + 52 + tension * 22}
              stroke="#bb4d4d"
              strokeWidth="2.8"
              markerEnd="url(#spine-arrow-crimson)"
            />
            {/* External Oblique Synergist Vector */}
            <line
              x1={extObliqueOrigin.x}
              y1={extObliqueOrigin.y}
              x2={lerp(extObliqueOrigin.x, extObliqueIns.x, 0.48)}
              y2={lerp(extObliqueOrigin.y, extObliqueIns.y, 0.48)}
              stroke="#2e66b8"
              strokeWidth="2.4"
              markerEnd="url(#spine-arrow-blue)"
            />
            {/* Erector Spinae Antagonist Counter-Vector */}
            <line
              x1={spine[4].spinousBase.x + 22}
              y1={spine[4].spinousBase.y}
              x2={spine[1].spinousBase.x + 22}
              y2={spine[1].spinousBase.y}
              stroke="#2e8b57"
              strokeWidth="2.5"
              markerEnd="url(#spine-arrow-green)"
            />
            {/* Sagittal Angle Readout Pill */}
            <g transform="translate(336, 66)">
              <rect x="-36" y="-12" width="72" height="22" rx="6" fill="#ffffff" fillOpacity="0.94" stroke="#e7e1dd" />
              <text
                x="0"
                y="3"
                textAnchor="middle"
                fontSize="11"
                fontWeight="700"
                fill={sagittalAngleDeg < 0 ? '#2e8b57' : '#bb4d4d'}
                className="tabular-nums"
              >
                {sagittalAngleDeg > 0 ? `+${sagittalAngleDeg}°` : `${sagittalAngleDeg}°`}
              </text>
            </g>
          </g>
        )}

        {/* SIMPLIFIED FORM: Articulated Segmented Block Column + Opposing Spring-Damper Tension Lines */}
        {layers.simplifiedForm && (
          <g id="spine-simplified">
            {/* Segmented Block Column */}
            {spine.map((v) => (
              <path
                key={`blk-${v.label}`}
                d={`M ${v.topLeft.x.toFixed(1)} ${v.topLeft.y.toFixed(1)} L ${v.topRight.x.toFixed(1)} ${v.topRight.y.toFixed(1)} L ${v.botRight.x.toFixed(1)} ${v.botRight.y.toFixed(1)} L ${v.botLeft.x.toFixed(1)} ${v.botLeft.y.toFixed(1)} Z`}
                fill="none"
                stroke="#211d1b"
                strokeWidth="2.4"
              />
            ))}
            {/* Anterior Flexor Spring */}
            <path
              d={buildCoilSpring(rectusTop.x - 16, rectusTop.y, rectusBot.x - 16, rectusBot.y, 8, 7)}
              fill="none"
              stroke="#bb4d4d"
              strokeWidth="2.2"
            />
            {/* Posterior Antagonist Spring + Damper Line */}
            <path
              d={buildCoilSpring(t10.spinousTip.x + 18, t10.spinousTip.y, l5.spinousTip.x + 18, l5.spinousTip.y, 8, 6)}
              fill="none"
              stroke="#2e8b57"
              strokeWidth="2.2"
            />
            {showLabels && (
              <g transform="translate(24, 34)">
                <rect x="0" y="0" width="184" height="36" rx="8" fill="#1f1b18" fillOpacity="0.88" />
                <text x="10" y="15" fontSize="10" fontWeight="700" fill="#f6f1e9">
                  {lang === 'zh' ? '分段关节柱 + 对抗弹簧阻尼' : 'SEGMENTED COLUMN · SPRING-DAMPER'}
                </text>
                <text x="10" y="29" fontSize="9.5" fill="#c99a49">
                  {lang === 'zh' ? '前侧屈肌弹簧 ↔ 后侧拮抗肌弹簧' : 'Anterior Flexor ↔ Posterior Extensor'}
                </text>
              </g>
            )}
          </g>
        )}

        {/* ANATOMICAL LABELS */}
        {showLabels && (
          <g id="spine-labels" fontSize="10.5" fontWeight="600" fill="#211d1b">
            {/* Rectus Abdominis & Tendinous Intersections */}
            <line x1={rectusNodes[1].x - 12} y1={rectusNodes[1].y} x2="146" y2="232" stroke="#8e8781" strokeWidth="1" />
            <rect x="18" y="214" width="128" height="34" rx="6" fill="#ffffff" fillOpacity="0.94" stroke="#e7e1dd" />
            <text x="26" y="229" fill="#bb4d4d">
              {lang === 'zh' ? '腹直肌 (3道腱划)' : 'Rectus Abdominis'}
            </text>
            <text x="26" y="242" fontSize="9.5" fill="#5e5853">
              {lang === 'zh' ? '腱划协同分段收缩' : '3 Tendinous Intersections'}
            </text>

            {/* External Oblique */}
            <line x1={extObliqueIns.x - 4} y1={extObliqueIns.y - 16} x2="152" y2="306" stroke="#2e66b8" strokeWidth="1" />
            <rect x="18" y="292" width="134" height="28" rx="6" fill="#ffffff" fillOpacity="0.94" stroke="#2e66b8" />
            <text x="26" y="310" fill="#2e66b8">
              {lang === 'zh' ? '腹外斜肌 (协同肌)' : 'External Oblique (Syn)'}
            </text>

            {/* Erector Spinae */}
            <line x1={spine[3].spinousBase.x + 14} y1={spine[3].spinousBase.y} x2="438" y2="246" stroke="#2e8b57" strokeWidth="1" />
            <rect x="438" y="232" width="144" height="28" rx="6" fill="#ffffff" fillOpacity="0.94" stroke="#2e8b57" />
            <text x="446" y="250" fill="#2e8b57">
              {lang === 'zh' ? '竖脊肌 (拮抗肌)' : 'Erector Spinae (Ant)'}
            </text>

            {/* Vertebrae & Spinous Contact Limit */}
            <line x1={t10.cx + 12} y1={t10.cy} x2="438" y2="128" stroke="#8e8781" strokeWidth="1" />
            <rect x="438" y="112" width="144" height="34" rx="6" fill="#ffffff" fillOpacity="0.94" stroke="#e7e1dd" />
            <text x="446" y="127">
              {lang === 'zh' ? 'T10–L5 椎体与椎间盘' : 'T10–L5 & Intervertebral Discs'}
            </text>
            <text x="446" y="140" fontSize="9.5" fill={isExtensionLimit ? '#bb4d4d' : '#5e5853'}>
              {isExtensionLimit
                ? lang === 'zh'
                  ? '棘突骨性阻挡极限!'
                  : 'Spinous Bony Contact Limit!'
                : lang === 'zh'
                  ? '棘突后伸限位轨迹'
                  : 'Spinous Process Excursion'}
            </text>

            {/* Deep Layer Callouts */}
            {layers.deepLayer && (
              <g>
                <line x1="274" y1="304" x2="438" y2="338" stroke="#c99a49" strokeWidth="1" />
                <rect x="438" y="320" width="144" height="36" rx="6" fill="#fffdf8" fillOpacity="0.96" stroke="#c99a49" />
                <text x="446" y="335" fill="#8f6b18">
                  {lang === 'zh' ? '腹横肌（深层束腰）' : 'Transversus Abdominis'}
                </text>
                <text x="446" y="349" fontSize="9.5" fill="#5e5853">
                  {lang === 'zh' ? '椎管与髓核矢状剖面' : 'Spinal Canal · Disc Nucleus'}
                </text>
              </g>
            )}
          </g>
        )}
      </svg>
    );
  },
);

CoreSpineAnimation.displayName = 'CoreSpineAnimation';
