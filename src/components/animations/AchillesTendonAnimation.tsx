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

function buildCrimpStrand(
  p1: { x: number; y: number },
  p2: { x: number; y: number },
  lateralOffset: number,
  crimpAmp: number,
  waves: number,
): string {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;

  const steps = waves * 4;
  const pts: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const wave = Math.sin(t * Math.PI * 2 * waves) * crimpAmp;
    const px = p1.x + dx * t + nx * (lateralOffset + wave);
    const py = p1.y + dy * t + ny * (lateralOffset + wave);
    pts.push(`${i === 0 ? 'M' : 'L'} ${px.toFixed(1)} ${py.toFixed(1)}`);
  }
  return pts.join(' ');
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
    pts.push(
      `L ${(x1 + dx * t + nx * side * amp).toFixed(1)} ${(y1 + dy * t + ny * side * amp).toFixed(1)}`,
    );
  }
  pts.push(`L ${(x1 + dx * (1 - lead)).toFixed(1)} ${(y1 + dy * (1 - lead)).toFixed(1)}`);
  pts.push(`L ${x2.toFixed(1)} ${y2.toFixed(1)}`);
  return pts.join(' ');
}

export const AchillesTendonAnimation = React.forwardRef<SVGSVGElement, TissueAnimationProps>(
  ({ phase, mode, layers, lang, compact = false }, ref) => {
    const contraction = getContractionLevel(phase, mode);
    const tension = getTensionIntensity(phase, mode);
    const showLabels = layers.labels && !compact;

    // -15° dorsiflexion -> +45° plantarflexion around talocrural pivot
    const plantarDeg = lerp(-15, 45, contraction);
    const rotDeg = -plantarDeg; // negative SVG rotation = forefoot down, heel up

    const talusPivot = { x: 315, y: 264 };
    const footPt = (lx: number, ly: number) =>
      rotatePoint(talusPivot.x, talusPivot.y, talusPivot.x + lx, talusPivot.y + ly, rotDeg);

    // Foot skeletal landmarks (relative to talocrural axis at 0° neutral)
    const calcTuberosity = footPt(64, 30); // Achilles insertion on posterior calcaneus
    const calcInferior = footPt(42, 54);
    const calcAnterior = footPt(-10, 40);
    const talusHead = footPt(-34, 20);
    const navicular = footPt(-58, 28);
    const cuneiform = footPt(-86, 38);
    const mtBase = footPt(-98, 42);
    const mtHead = footPt(-140, 56); // Ball of foot / 1st MTP fulcrum
    const toeTip = footPt(-182, 62 - contraction * 6); // slight windlass toe extension tension

    // Plantar fascia windlass arch dome tightens during plantarflexion
    const plantarCalcAnchor = footPt(40, 50);
    const archMid = footPt(-52, 46 - contraction * 6);

    // Ghost extreme pose for onion skin
    const ghostRotDeg = -(contraction > 0.5 ? -15 : 45);
    const ghostPt = (lx: number, ly: number) =>
      rotatePoint(talusPivot.x, talusPivot.y, talusPivot.x + lx, talusPivot.y + ly, ghostRotDeg);
    const ghostCalc = ghostPt(64, 30);
    const ghostMtHead = ghostPt(-140, 56);
    const ghostToe = ghostPt(-182, 62);

    // Proximal tibia & fibula landmarks
    const femurOriginMed = { x: 330, y: 40 };
    const soleusOrigin = { x: 325, y: 112 };
    const fibulaMalleolus = { x: 324, y: 266 };

    // Calf muscle shortening: aponeurosis junction rises as muscle shortens
    const gastrocEnd = { x: 360, y: 158 - contraction * 18 };
    const soleusEnd = { x: 364, y: 194 - contraction * 14 };

    const muscleFill = tensionColor(tension);
    const superficialOpacity = layers.deepLayer ? 0.34 : 0.94;

    const gastrocPath = muscleBellyPath(femurOriginMed, gastrocEnd, contraction, 34, 12);
    const gastrocFascicles = fascicleLines(femurOriginMed, gastrocEnd, contraction, 30, 5, 12);

    const soleusPath = muscleBellyPath(soleusOrigin, soleusEnd, contraction * 0.85, 28, 8);
    const soleusFascicles = fascicleLines(soleusOrigin, soleusEnd, contraction * 0.85, 24, 4, 8);

    // Achilles Tendon & Collagen Crimp Straightening
    const achillesTop = { x: 361, y: (gastrocEnd.y + soleusEnd.y) * 0.5 };
    const achillesMid = {
      x: (achillesTop.x + calcTuberosity.x) * 0.5 + 3,
      y: (achillesTop.y + calcTuberosity.y) * 0.5,
    };
    const crimpAmp = 3.2 * (1 - tension * 0.86);
    const glowOpacity = Math.max(0.08, (tension - 0.25) * 1.15);

    // Deep layer muscles & ligaments
    const tibPostOrigin = { x: 306, y: 108 };
    const tibPostBellyEnd = { x: 314, y: 214 };
    const tibPostPath = muscleBellyPath(tibPostOrigin, tibPostBellyEnd, contraction * 0.6, 16, -2);
    const fhlOrigin = { x: 334, y: 126 };
    const fhlBellyEnd = { x: 342, y: 232 };
    const fhlPath = muscleBellyPath(fhlOrigin, fhlBellyEnd, contraction * 0.55, 15, 3);

    // Vector arrow along Achilles effort upward
    const effortDirX = achillesTop.x - calcTuberosity.x;
    const effortDirY = achillesTop.y - calcTuberosity.y;
    const effortLen = Math.hypot(effortDirX, effortDirY) || 1;
    const effortScale = 44 + tension * 26;
    const effortVecEnd = {
      x: calcTuberosity.x + (effortDirX / effortLen) * effortScale,
      y: calcTuberosity.y + (effortDirY / effortLen) * effortScale,
    };

    // Talocrural angle arc
    const arcRadius = 86;
    const arcZero = rotatePoint(talusPivot.x, talusPivot.y, talusPivot.x - arcRadius, talusPivot.y, 15);
    const arcNow = rotatePoint(talusPivot.x, talusPivot.y, talusPivot.x - arcRadius, talusPivot.y, rotDeg);

    return (
      <svg
        ref={ref}
        viewBox="0 0 600 480"
        className="w-full h-full select-none"
        role="img"
        aria-label={lang === 'zh' ? '跟腱与小腿三头肌跖屈生物力学动画' : 'Achilles tendon plantarflexion and elastic recoil animation'}
      >
        <defs>
          <linearGradient id="achilles-bone-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f8f4ee" />
            <stop offset="55%" stopColor="#eee5d9" />
            <stop offset="100%" stopColor="#dcd0bf" />
          </linearGradient>
          <linearGradient id="achilles-tendon-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f9f5ee" />
            <stop offset="55%" stopColor="#efe2cb" />
            <stop offset="100%" stopColor="#c99a49" />
          </linearGradient>
          <linearGradient id="achilles-soleus-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#c95b5b" />
            <stop offset="100%" stopColor="#943939" />
          </linearGradient>
          <filter id="achilles-elastic-glow" x="-40%" y="-20%" width="180%" height="140%">
            <feGaussianBlur stdDeviation="5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <marker
            id="achilles-arrow-crimson"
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
            id="achilles-arrow-ochre"
            viewBox="0 0 10 10"
            refX="7"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#c99a49" />
          </marker>
          <marker
            id="achilles-arrow-dark"
            viewBox="0 0 10 10"
            refX="7"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#211d1b" />
          </marker>
        </defs>

        {/* Ground Reference Line */}
        <g opacity="0.35">
          <line x1="64" y1="436" x2="536" y2="436" stroke="#d9d0c7" strokeWidth="1.2" strokeDasharray="4 4" />
          <line x1={talusPivot.x} y1="36" x2={talusPivot.x} y2="436" stroke="#e4dcd4" strokeWidth="1" strokeDasharray="3 5" />
        </g>

        {/* ONION SKIN: Opposite Extreme Foot Pose */}
        {layers.onionSkin && (
          <g opacity="0.22">
            <path
              d={`M ${ghostCalc.x.toFixed(1)} ${ghostCalc.y.toFixed(1)} L ${talusPivot.x} ${talusPivot.y} L ${ghostMtHead.x.toFixed(1)} ${ghostMtHead.y.toFixed(1)} L ${ghostToe.x.toFixed(1)} ${ghostToe.y.toFixed(1)}`}
              fill="none"
              stroke="#5e5853"
              strokeWidth="15"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray="6 5"
            />
          </g>
        )}

        {/* SKELETAL LAYER: Tibia, Fibula, Talus, Calcaneus, Tarsals, Metatarsals & Toes */}
        <g id="achilles-skeleton">
          {/* Tibia */}
          <path
            d="M 294 46 L 324 46 L 322 258 C 322 268, 304 272, 294 262 Z"
            fill="url(#achilles-bone-grad)"
            stroke="#5e5853"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          {/* Fibula & Lateral Malleolus */}
          <path
            d="M 326 68 L 336 68 L 334 268 C 334 278, 322 280, 318 270 Z"
            fill="#e8ded0"
            stroke="#5e5853"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />

          {/* Talus */}
          <path
            d={`M ${(talusPivot.x - 16).toFixed(1)} ${(talusPivot.y - 4).toFixed(1)} Q ${talusPivot.x} ${(talusPivot.y - 16).toFixed(1)} ${(talusPivot.x + 18).toFixed(1)} ${(talusPivot.y + 4).toFixed(1)} L ${calcAnterior.x.toFixed(1)} ${calcAnterior.y.toFixed(1)} L ${talusHead.x.toFixed(1)} ${talusHead.y.toFixed(1)} Z`}
            fill="url(#achilles-bone-grad)"
            stroke="#5e5853"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />

          {/* Calcaneus (Heel Bone) */}
          <path
            d={`M ${(talusPivot.x + 16).toFixed(1)} ${(talusPivot.y + 8).toFixed(1)} L ${calcTuberosity.x.toFixed(1)} ${(calcTuberosity.y - 6).toFixed(1)} C ${(calcTuberosity.x + 8).toFixed(1)} ${(calcTuberosity.y + 12).toFixed(1)}, ${(calcInferior.x + 14).toFixed(1)} ${(calcInferior.y + 6).toFixed(1)}, ${calcInferior.x.toFixed(1)} ${calcInferior.y.toFixed(1)} L ${calcAnterior.x.toFixed(1)} ${calcAnterior.y.toFixed(1)} Z`}
            fill="url(#achilles-bone-grad)"
            stroke="#5e5853"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />

          {/* Tarsals (Navicular & Cuneiforms) */}
          <path
            d={`M ${talusHead.x.toFixed(1)} ${talusHead.y.toFixed(1)} L ${navicular.x.toFixed(1)} ${(navicular.y - 8).toFixed(1)} L ${cuneiform.x.toFixed(1)} ${(cuneiform.y - 6).toFixed(1)} L ${mtBase.x.toFixed(1)} ${(mtBase.y + 10).toFixed(1)} L ${calcAnterior.x.toFixed(1)} ${calcAnterior.y.toFixed(1)} Z`}
            fill="url(#achilles-bone-grad)"
            stroke="#5e5853"
            strokeWidth="1.45"
            strokeLinejoin="round"
          />

          {/* Metatarsals */}
          <path
            d={`M ${mtBase.x.toFixed(1)} ${(mtBase.y - 6).toFixed(1)} L ${mtHead.x.toFixed(1)} ${(mtHead.y - 6).toFixed(1)} C ${(mtHead.x - 8).toFixed(1)} ${mtHead.y.toFixed(1)}, ${(mtHead.x - 6).toFixed(1)} ${(mtHead.y + 12).toFixed(1)}, ${(mtHead.x + 4).toFixed(1)} ${(mtHead.y + 10).toFixed(1)} L ${mtBase.x.toFixed(1)} ${(mtBase.y + 9).toFixed(1)} Z`}
            fill="url(#achilles-bone-grad)"
            stroke="#5e5853"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />

          {/* Phalanges (Toes) */}
          <path
            d={`M ${(mtHead.x - 4).toFixed(1)} ${(mtHead.y - 3).toFixed(1)} L ${toeTip.x.toFixed(1)} ${(toeTip.y - 4).toFixed(1)} C ${(toeTip.x - 8).toFixed(1)} ${(toeTip.y + 2).toFixed(1)}, ${(toeTip.x - 4).toFixed(1)} ${(toeTip.y + 10).toFixed(1)}, ${(toeTip.x + 6).toFixed(1)} ${(toeTip.y + 8).toFixed(1)} L ${(mtHead.x - 2).toFixed(1)} ${(mtHead.y + 9).toFixed(1)} Z`}
            fill="url(#achilles-bone-grad)"
            stroke="#5e5853"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        </g>

        {/* PLANTAR FASCIA WINDLASS MECHANISM */}
        <g id="achilles-windlass">
          <path
            d={`M ${plantarCalcAnchor.x.toFixed(1)} ${plantarCalcAnchor.y.toFixed(1)} Q ${archMid.x.toFixed(1)} ${archMid.y.toFixed(1)} ${(mtHead.x + 2).toFixed(1)} ${(mtHead.y + 9).toFixed(1)}`}
            fill="none"
            stroke="#c99a49"
            strokeWidth={3.5 + tension * 2.2}
            strokeLinecap="round"
          />
          <path
            d={`M ${plantarCalcAnchor.x.toFixed(1)} ${plantarCalcAnchor.y.toFixed(1)} Q ${archMid.x.toFixed(1)} ${archMid.y.toFixed(1)} ${(mtHead.x + 2).toFixed(1)} ${(mtHead.y + 9).toFixed(1)}`}
            fill="none"
            stroke="#fff4db"
            strokeWidth="1.2"
            strokeDasharray="6 3"
          />
          {/* Windlass wrap around 1st MTP head */}
          <path
            d={`M ${(mtHead.x + 2).toFixed(1)} ${(mtHead.y + 9).toFixed(1)} Q ${(mtHead.x - 10).toFixed(1)} ${(mtHead.y + 11).toFixed(1)} ${(toeTip.x + 12).toFixed(1)} ${(toeTip.y + 6).toFixed(1)}`}
            fill="none"
            stroke="#c99a49"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </g>

        {/* DEEP LAYER: Tibialis Posterior, Flexor Hallucis Longus, Subtalar & Calcaneofibular Ligaments */}
        {layers.deepLayer && (
          <g id="achilles-deep-layer">
            {/* Subtalar (Talocalcaneal) & Calcaneofibular Ligaments */}
            <line
              x1={fibulaMalleolus.x}
              y1={fibulaMalleolus.y}
              x2={calcTuberosity.x - 14}
              y2={calcTuberosity.y + 6}
              stroke="#c99a49"
              strokeWidth="4.2"
              strokeLinecap="round"
            />
            <line
              x1={talusPivot.x - 4}
              y1={talusPivot.y + 10}
              x2={calcAnterior.x + 8}
              y2={calcAnterior.y - 4}
              stroke="#dfc089"
              strokeWidth="3.6"
              strokeLinecap="round"
            />

            {/* Tibialis Posterior */}
            <path
              d={tibPostPath}
              fill="#a84343"
              stroke="#6e2929"
              strokeWidth="1.1"
            />
            <path
              d={`M ${tibPostBellyEnd.x} ${tibPostBellyEnd.y} Q ${talusPivot.x - 6} ${talusPivot.y + 4} ${navicular.x.toFixed(1)} ${navicular.y.toFixed(1)}`}
              fill="none"
              stroke="#ece0cc"
              strokeWidth="3.2"
              strokeLinecap="round"
            />

            {/* Flexor Hallucis Longus (FHL) */}
            <path
              d={fhlPath}
              fill="#b84b4b"
              stroke="#6e2929"
              strokeWidth="1.1"
            />
            <path
              d={`M ${fhlBellyEnd.x} ${fhlBellyEnd.y} Q ${(talusPivot.x + 12).toFixed(1)} ${(talusPivot.y + 18).toFixed(1)} ${archMid.x.toFixed(1)} ${(archMid.y - 4).toFixed(1)} L ${toeTip.x.toFixed(1)} ${(toeTip.y + 4).toFixed(1)}`}
              fill="none"
              stroke="#e8d8be"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
          </g>
        )}

        {/* ACHILLES TENDON WITH #C99A49 ELASTIC GLOW & COLLAGEN CRIMP STRAIGHTENING */}
        <g id="achilles-tendon">
          {/* Elastic Peak-Load Glow */}
          <line
            x1={achillesTop.x}
            y1={achillesTop.y}
            x2={calcTuberosity.x}
            y2={calcTuberosity.y}
            stroke="#c99a49"
            strokeWidth="18"
            strokeLinecap="round"
            opacity={glowOpacity}
            filter="url(#achilles-elastic-glow)"
          />
          {/* Tendon Body */}
          <path
            d={`M ${(achillesTop.x - 9).toFixed(1)} ${achillesTop.y.toFixed(1)} Q ${(achillesMid.x - 5).toFixed(1)} ${achillesMid.y.toFixed(1)} ${(calcTuberosity.x - 5).toFixed(1)} ${calcTuberosity.y.toFixed(1)} L ${(calcTuberosity.x + 5).toFixed(1)} ${(calcTuberosity.y + 2).toFixed(1)} Q ${(achillesMid.x + 6).toFixed(1)} ${achillesMid.y.toFixed(1)} ${(achillesTop.x + 9).toFixed(1)} ${achillesTop.y.toFixed(1)} Z`}
            fill="url(#achilles-tendon-grad)"
            stroke="#b88835"
            strokeWidth="1.3"
          />
          {/* Collagen Crimp Lines (straighten as tension increases) */}
          {[-4.5, -1.5, 1.5, 4.5].map((offset, idx) => (
            <path
              key={`crimp-${idx}`}
              d={buildCrimpStrand(achillesTop, calcTuberosity, offset, crimpAmp, 6)}
              fill="none"
              stroke={tension > 0.65 ? '#9f6c19' : '#b59d78'}
              strokeWidth="1.15"
              strokeLinecap="round"
            />
          ))}
        </g>

        {/* SUPERFICIAL MUSCLES: Soleus & Gastrocnemius */}
        <g id="achilles-muscles" opacity={superficialOpacity}>
          {/* Soleus */}
          <path
            d={soleusPath}
            fill="url(#achilles-soleus-grad)"
            stroke="#6e2929"
            strokeWidth="1.2"
          />
          {soleusFascicles.map((d, idx) => (
            <path
              key={`sol-f-${idx}`}
              d={d}
              fill="none"
              stroke="#ffd4d4"
              strokeOpacity="0.42"
              strokeWidth="1.05"
            />
          ))}

          {/* Gastrocnemius */}
          <path
            d={gastrocPath}
            fill={muscleFill}
            stroke="#6e2929"
            strokeWidth="1.3"
          />
          {gastrocFascicles.map((d, idx) => (
            <path
              key={`gas-f-${idx}`}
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
          <g id="achilles-oi-markers">
            {/* Origins (Blue) */}
            <circle cx={femurOriginMed.x} cy={femurOriginMed.y} r="6" fill="#2e66b8" stroke="#ffffff" strokeWidth="1.8" />
            <circle cx={soleusOrigin.x} cy={soleusOrigin.y} r="5.2" fill="#2e66b8" stroke="#ffffff" strokeWidth="1.6" />
            {/* Insertion on Posterior Calcaneal Tuberosity (Green) */}
            <circle cx={calcTuberosity.x} cy={calcTuberosity.y} r="6.2" fill="#2e8b57" stroke="#ffffff" strokeWidth="1.8" />
          </g>
        )}

        {/* FORCE VECTORS & JOINT ARC */}
        {layers.vectors && (
          <g id="achilles-vectors">
            {/* Talocrural Plantarflexion Arc */}
            <path
              d={`M ${arcZero.x.toFixed(1)} ${arcZero.y.toFixed(1)} A ${arcRadius} ${arcRadius} 0 0 0 ${arcNow.x.toFixed(1)} ${arcNow.y.toFixed(1)}`}
              fill="none"
              stroke="#bb4d4d"
              strokeWidth="2.4"
              markerEnd="url(#achilles-arrow-crimson)"
            />
            <g transform={`translate(${(talusPivot.x - 118).toFixed(1)}, ${(talusPivot.y - 26).toFixed(1)})`}>
              <rect x="-26" y="-12" width="52" height="22" rx="6" fill="#ffffff" fillOpacity="0.94" stroke="#e7e1dd" />
              <text
                x="0"
                y="3"
                textAnchor="middle"
                fontSize="11"
                fontWeight="700"
                fill={plantarDeg < 0 ? '#2e66b8' : '#bb4d4d'}
                className="tabular-nums"
              >
                {plantarDeg > 0 ? `+${Math.round(plantarDeg)}°` : `${Math.round(plantarDeg)}°`}
              </text>
            </g>

            {/* Achilles Effort Vector */}
            <line
              x1={calcTuberosity.x + 14}
              y1={calcTuberosity.y}
              x2={effortVecEnd.x + 14}
              y2={effortVecEnd.y}
              stroke="#c99a49"
              strokeWidth="3"
              markerEnd="url(#achilles-arrow-ochre)"
            />
          </g>
        )}

        {/* SIMPLIFIED FORM: Class-2 Plantarflexion Lever + Coiled Spring Recoil Graphic */}
        {layers.simplifiedForm && (
          <g id="achilles-simplified">
            {/* Lever Beam: Ball of Foot (Fulcrum) -> Talus (Load) -> Calcaneus (Effort) */}
            <line
              x1={mtHead.x}
              y1={mtHead.y}
              x2={calcTuberosity.x}
              y2={calcTuberosity.y}
              stroke="#211d1b"
              strokeWidth="4.2"
              strokeLinecap="round"
            />
            {/* Fulcrum Triangle at Metatarsal Heads */}
            <polygon
              points={`${mtHead.x.toFixed(1)},${(mtHead.y + 4).toFixed(1)} ${(mtHead.x - 11).toFixed(1)},${(mtHead.y + 22).toFixed(1)} ${(mtHead.x + 11).toFixed(1)},${(mtHead.y + 22).toFixed(1)}`}
              fill="#2e8b57"
              stroke="#ffffff"
              strokeWidth="1.5"
            />
            {/* Downward Body Weight Load Vector (L) at Talus */}
            <line
              x1={talusPivot.x}
              y1={talusPivot.y - 54}
              x2={talusPivot.x}
              y2={talusPivot.y - 6}
              stroke="#211d1b"
              strokeWidth="3"
              markerEnd="url(#achilles-arrow-dark)"
            />
            <circle cx={talusPivot.x} cy={talusPivot.y} r="5.5" fill="#ffffff" stroke="#211d1b" strokeWidth="2.4" />

            {/* Coiled Spring Recoil Graphic parallel to Achilles */}
            <path
              d={buildCoilSpring(achillesTop.x + 26, achillesTop.y, calcTuberosity.x + 26, calcTuberosity.y, 7, 7)}
              fill="none"
              stroke="#c99a49"
              strokeWidth="2.4"
            />
            <line
              x1={calcTuberosity.x + 26}
              y1={calcTuberosity.y}
              x2={calcTuberosity.x + 26}
              y2={calcTuberosity.y - 36 - tension * 20}
              stroke="#c99a49"
              strokeWidth="2.4"
              markerEnd="url(#achilles-arrow-ochre)"
            />

            {showLabels && (
              <g transform="translate(22, 34)">
                <rect x="0" y="0" width="194" height="36" rx="8" fill="#1f1b18" fillOpacity="0.88" />
                <text x="10" y="15" fontSize="10" fontWeight="700" fill="#f6f1e9">
                  {lang === 'zh' ? '第2类跖屈杠杆 + 弹性储能弹簧' : 'CLASS-2 LEVER · ELASTIC RECOIL'}
                </text>
                <text x="10" y="29" fontSize="9.5" fill="#c99a49">
                  {lang === 'zh' ? '支点=跖骨头 · 阻力=距骨 · 动力=跟腱' : 'F=Ball · L=Talus Weight · E=Achilles'}
                </text>
              </g>
            )}
          </g>
        )}

        {/* ANATOMICAL LABELS */}
        {showLabels && (
          <g id="achilles-labels" fontSize="10.5" fontWeight="600" fill="#211d1b">
            {/* Gastrocnemius & Soleus */}
            <line x1="364" y1="108" x2="432" y2="92" stroke="#8e8781" strokeWidth="1" />
            <rect x="432" y="74" width="146" height="34" rx="6" fill="#ffffff" fillOpacity="0.94" stroke="#e7e1dd" />
            <text x="440" y="89" fill="#bb4d4d">
              {lang === 'zh' ? '腓肠肌 (双关节肌)' : 'Gastrocnemius'}
            </text>
            <text x="440" y="102" fontSize="9.5" fill="#5e5853">
              {lang === 'zh' ? '比目鱼肌 (深层单关节)' : 'Soleus (Deep Calf)'}
            </text>

            {/* Achilles Tendon & Collagen Crimp */}
            <line x1={achillesMid.x + 8} y1={achillesMid.y} x2="432" y2="196" stroke="#c99a49" strokeWidth="1.2" />
            <rect x="432" y="178" width="146" height="36" rx="6" fill="#fffdf8" fillOpacity="0.96" stroke="#c99a49" />
            <text x="440" y="193" fill="#8f6b18">
              {lang === 'zh' ? '跟腱 · 胶原波纹拉直' : 'Achilles Tendon'}
            </text>
            <text x="440" y="207" fontSize="9.5" fill="#5e5853">
              {lang === 'zh'
                ? `弹性回弹张力 ${Math.round(tension * 100)}%`
                : `Collagen Crimp · ${Math.round(tension * 100)}% Load`}
            </text>

            {/* Calcaneus Insertion */}
            <line x1={calcTuberosity.x + 6} y1={calcTuberosity.y + 4} x2="432" y2="286" stroke="#8e8781" strokeWidth="1" />
            <rect x="432" y="272" width="146" height="26" rx="6" fill="#ffffff" fillOpacity="0.94" stroke="#e7e1dd" />
            <circle cx="442" cy="285" r="3.5" fill="#2e8b57" />
            <text x="451" y="289">
              {lang === 'zh' ? '跟骨结节 (止点)' : 'Calcaneal Tuberosity (I)'}
            </text>

            {/* Plantar Fascia Windlass */}
            <line x1={archMid.x} y1={archMid.y + 4} x2="210" y2="394" stroke="#c99a49" strokeWidth="1" />
            <rect x="40" y="380" width="170" height="32" rx="6" fill="#fffdf8" fillOpacity="0.95" stroke="#c99a49" />
            <text x="48" y="395" fill="#8f6b18">
              {lang === 'zh' ? '跖腱膜绞盘机制 (足弓)' : 'Plantar Fascia Windlass'}
            </text>
            <text x="48" y="407" fontSize="9.2" fill="#5e5853">
              {lang === 'zh' ? '跖屈时足弓自动锁定抬升' : 'Stiffens Arch on Plantarflexion'}
            </text>

            {/* Deep Layer Callouts */}
            {layers.deepLayer && (
              <g>
                <line x1="304" y1="168" x2="178" y2="152" stroke="#8f6b18" strokeWidth="1" />
                <rect x="24" y="134" width="154" height="36" rx="6" fill="#fffdf8" fillOpacity="0.96" stroke="#c99a49" />
                <text x="32" y="149" fill="#8f6b18">
                  {lang === 'zh' ? '胫骨后肌 · 踇长屈肌' : 'Tibialis Post. · FHL'}
                </text>
                <text x="32" y="163" fontSize="9.5" fill="#5e5853">
                  {lang === 'zh' ? '距下韧带与跟腓韧带' : 'Subtalar & CFL Ligaments'}
                </text>
              </g>
            )}
          </g>
        )}
      </svg>
    );
  },
);

AchillesTendonAnimation.displayName = 'AchillesTendonAnimation';
