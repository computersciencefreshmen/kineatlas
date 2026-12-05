import React from 'react';
import type { TissueAnimationProps } from '../../types/anatomy';
import { getContractionLevel, getTensionIntensity, lerp, tensionColor } from '../../utils/kinematics';

interface RibSpec {
  id: number;
  yStart: number;
  yMid: number;
  yEnd: number;
  xOuter: number;
  xEnd: number;
  cartilageEnd: number;
  expansionX: number;
  liftY: number;
}

const RIB_SPECS: RibSpec[] = [
  { id: 4, yStart: 120, yMid: 138, yEnd: 146, xOuter: 186, xEnd: 266, cartilageEnd: 290, expansionX: 7, liftY: 5 },
  { id: 5, yStart: 144, yMid: 165, yEnd: 175, xOuter: 170, xEnd: 264, cartilageEnd: 290, expansionX: 10, liftY: 6.5 },
  { id: 6, yStart: 168, yMid: 192, yEnd: 204, xOuter: 158, xEnd: 262, cartilageEnd: 290, expansionX: 12, liftY: 8 },
  { id: 7, yStart: 192, yMid: 218, yEnd: 232, xOuter: 150, xEnd: 256, cartilageEnd: 290, expansionX: 13.5, liftY: 9 },
  { id: 8, yStart: 216, yMid: 244, yEnd: 258, xOuter: 148, xEnd: 244, cartilageEnd: 268, expansionX: 14, liftY: 9.5 },
  { id: 9, yStart: 240, yMid: 268, yEnd: 282, xOuter: 152, xEnd: 230, cartilageEnd: 250, expansionX: 13, liftY: 8.5 },
  { id: 10, yStart: 264, yMid: 292, yEnd: 304, xOuter: 162, xEnd: 218, cartilageEnd: 234, expansionX: 11, liftY: 7 },
];

export const DiaphragmAnimation = React.forwardRef<SVGSVGElement, TissueAnimationProps>(
  ({ phase, mode, layers, lang, compact = false }, ref) => {
    const level = getContractionLevel(phase, mode);
    const tension = getTensionIntensity(phase, mode);
    const muscleCol = tensionColor(tension);

    // Airflow rate: positive = inhalation (downward), negative = exhalation (upward)
    const t = ((phase % 1) + 1) % 1;
    const rawSlope = Math.sin(Math.PI * 2 * t);
    const airflow =
      mode === 'isometric'
        ? 0
        : mode === 'eccentric'
          ? -rawSlope
          : rawSlope;

    const isInhaling = airflow > 0.08;
    const isExhaling = airflow < -0.08;

    // Diaphragm crest and lateral costal attachment positions
    const rightDomeY = lerp(246, 288, level);
    const leftDomeY = lerp(255, 294, level);
    const centerTendonY = lerp(254, 294, level);
    const costalArchShiftX = 12 * level;
    const costalArchLiftY = -8 * level;

    // Helper to build rib path for either side ('L' = viewer left / anatomical right, 'R' = viewer right / anatomical left)
    const buildRibGeometry = (rib: RibSpec, side: 'L' | 'R', k: number) => {
      const sign = side === 'L' ? -1 : 1;
      const dx = rib.expansionX * k;
      const dy = -rib.liftY * k;

      const xSpine = 300 + sign * 18;
      const ySpine = rib.yStart;
      const xLat = 300 + sign * (300 - rib.xOuter + dx);
      const yLat = rib.yMid + dy;
      const xAnt = 300 + sign * (300 - rib.xEnd + dx * 0.45);
      const yAnt = rib.yEnd + dy * 1.05;
      const xCart = 300 + sign * (300 - rib.cartilageEnd + (rib.id >= 8 ? dx * 0.2 : 0));
      const yCart = rib.id >= 8 ? rib.yEnd - 10 + dy * 1.05 : rib.yEnd - 5 + dy * 0.4;

      return {
        bonePath: `M ${xSpine.toFixed(1)} ${ySpine.toFixed(1)} C ${(xSpine + sign * 75).toFixed(1)} ${(ySpine + 2).toFixed(1)}, ${xLat.toFixed(1)} ${(yLat - 18).toFixed(1)}, ${xLat.toFixed(1)} ${yLat.toFixed(1)} C ${xLat.toFixed(1)} ${(yLat + 14).toFixed(1)}, ${(xAnt + sign * 24).toFixed(1)} ${(yAnt + 2).toFixed(1)}, ${xAnt.toFixed(1)} ${yAnt.toFixed(1)}`,
        cartilagePath: `M ${xAnt.toFixed(1)} ${yAnt.toFixed(1)} Q ${((xAnt + xCart) * 0.5).toFixed(1)} ${((yAnt + yCart) * 0.5 + 3).toFixed(1)} ${xCart.toFixed(1)} ${yCart.toFixed(1)}`,
        xLat,
        yLat,
        xAnt,
        yAnt,
      };
    };

    // Helper for lung lobe paths given expansion level k in [0, 1]
    const buildLungPaths = (k: number) => {
      const latExp = 12 * k;
      const rBaseY = lerp(246, 288, k);
      const lBaseY = lerp(255, 294, k);

      // Viewer's left = Right Lung (3 lobes, slightly wider/shorter)
      const rightLung = [
        `M 282 94`,
        `C 262 84, 224 102, ${198 - latExp * 0.5} 142`,
        `C ${174 - latExp} 182, ${166 - latExp} 230, ${172 - latExp * 0.8} ${rBaseY + 12}`,
        `C ${195 - latExp * 0.3} ${rBaseY - 8}, 250 ${rBaseY - 12}, 284 ${rBaseY + 6}`,
        `C 288 ${rBaseY - 40}, 288 145, 282 94 Z`,
      ].join(' ');

      // Viewer's right = Left Lung (2 lobes, cardiac notch medially)
      const leftLung = [
        `M 318 94`,
        `C 338 84, 376 102, ${402 + latExp * 0.5} 142`,
        `C ${426 + latExp} 182, ${434 + latExp} 230, ${428 + latExp * 0.8} ${lBaseY + 14}`,
        `C ${402 + latExp * 0.3} ${lBaseY - 4}, 356 ${lBaseY - 10}, 332 ${lBaseY + 4}`,
        `C 340 ${lBaseY - 24}, 344 ${lBaseY - 46}, 324 ${lBaseY - 64}`,
        `C 314 ${lBaseY - 84}, 314 140, 318 94 Z`,
      ].join(' ');

      return { rightLung, leftLung };
    };

    // Helper for diaphragm muscle + central tendon paths
    const buildDiaphragmGeometry = (k: number) => {
      const rCrestY = lerp(246, 288, k);
      const lCrestY = lerp(255, 294, k);
      const cY = lerp(254, 294, k);
      const archX = 12 * k;
      const archY = -8 * k;

      const leftBaseX = 166 - archX;
      const rightBaseX = 434 + archX;
      const baseY = 304 + archY;
      const bandThickness = lerp(17, 23, k);

      // Outer superior contour (dome touching lung bases)
      const upperCurve = `M ${leftBaseX.toFixed(1)} ${baseY.toFixed(1)} C ${(leftBaseX + 20).toFixed(1)} ${(rCrestY - 6).toFixed(1)}, 248 ${(rCrestY - 4).toFixed(1)}, 300 ${cY.toFixed(1)} C 352 ${(lCrestY - 2).toFixed(1)}, ${(rightBaseX - 20).toFixed(1)} ${(lCrestY - 4).toFixed(1)}, ${rightBaseX.toFixed(1)} ${baseY.toFixed(1)}`;
      // Lower abdominal contour
      const lowerCurve = `L ${(rightBaseX - 6).toFixed(1)} ${(baseY + 15).toFixed(1)} C ${(rightBaseX - 30).toFixed(1)} ${(lCrestY + bandThickness).toFixed(1)}, 350 ${(lCrestY + bandThickness - 2).toFixed(1)}, 300 ${(cY + bandThickness).toFixed(1)} C 250 ${(rCrestY + bandThickness - 2).toFixed(1)}, ${(leftBaseX + 30).toFixed(1)} ${(rCrestY + bandThickness).toFixed(1)}, ${(leftBaseX + 6).toFixed(1)} ${(baseY + 15).toFixed(1)} Z`;

      const domePath = `${upperCurve} ${lowerCurve}`;

      // Trifoliate pale central tendon cap sitting atop the dome center
      const tendonPath = [
        `M 244 ${(rCrestY + 3).toFixed(1)}`,
        `C 264 ${(rCrestY - 6).toFixed(1)}, 336 ${(lCrestY - 5).toFixed(1)}, 356 ${(lCrestY + 4).toFixed(1)}`,
        `C 346 ${(cY + 11).toFixed(1)}, 316 ${(cY + 14).toFixed(1)}, 300 ${(cY + 11).toFixed(1)}`,
        `C 284 ${(cY + 14).toFixed(1)}, 254 ${(cY + 11).toFixed(1)}, 244 ${(rCrestY + 3).toFixed(1)} Z`,
      ].join(' ');

      return { domePath, tendonPath, leftBaseX, rightBaseX, baseY, rCrestY, lCrestY, cY };
    };

    const lungs = buildLungPaths(level);
    const diaph = buildDiaphragmGeometry(level);
    const exhaleDiaph = buildDiaphragmGeometry(0);
    const inhaleDiaph = buildDiaphragmGeometry(1);
    const exhaleLungs = buildLungPaths(0);
    const inhaleLungs = buildLungPaths(1);

    // Muscle fiber striations radiating from costal base to central tendon
    const fiberLines: string[] = [];
    for (let i = 0; i < 6; i++) {
      const f = i / 5;
      // Left muscular dome (anatomical right)
      const lx1 = lerp(diaph.leftBaseX + 12, 276, f);
      const ly1 = lerp(diaph.baseY + 10, diaph.cY + 14, f * 0.72);
      const lx2 = lerp(246, 286, f);
      const ly2 = lerp(diaph.rCrestY + 4, diaph.cY + 9, f);
      fiberLines.push(`M ${lx1.toFixed(1)} ${ly1.toFixed(1)} Q ${((lx1 + lx2) * 0.5 - 4).toFixed(1)} ${((ly1 + ly2) * 0.5 - 3).toFixed(1)} ${lx2.toFixed(1)} ${ly2.toFixed(1)}`);

      // Right muscular dome (anatomical left)
      const rx1 = lerp(diaph.rightBaseX - 12, 324, f);
      const ry1 = lerp(diaph.baseY + 10, diaph.cY + 14, f * 0.72);
      const rx2 = lerp(354, 314, f);
      const ry2 = lerp(diaph.lCrestY + 5, diaph.cY + 9, f);
      fiberLines.push(`M ${rx1.toFixed(1)} ${ry1.toFixed(1)} Q ${((rx1 + rx2) * 0.5 + 4).toFixed(1)} ${((ry1 + ry2) * 0.5 - 3).toFixed(1)} ${rx2.toFixed(1)} ${ry2.toFixed(1)}`);
    }

    // Boyle's law simplified piston values
    const pistonY = lerp(128, 178, level);
    const volumeRel = lerp(1.0, 1.38, level);
    const pressureRel = 1.0 / volumeRel;

    const showLabels = layers.labels && !compact;

    return (
      <svg
        ref={ref}
        viewBox="0 0 600 480"
        className="w-full h-full select-none"
        role="img"
        aria-label={lang === 'zh' ? '膈肌与胸廓呼吸运动图解' : 'Diaphragm and thoracic breathing excursion diagram'}
      >
        <defs>
          <linearGradient id="diaph-bone-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FBF8F4" />
            <stop offset="55%" stopColor="#EDE5DC" />
            <stop offset="100%" stopColor="#D8CEC3" />
          </linearGradient>
          <linearGradient id="diaph-cartilage-grad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#E6E1DA" />
            <stop offset="100%" stopColor="#D4DCD8" />
          </linearGradient>
          <linearGradient id="diaph-lung-grad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#F5D3D5" stopOpacity="0.62" />
            <stop offset="65%" stopColor="#E8A9AE" stopOpacity="0.52" />
            <stop offset="100%" stopColor="#DA8E95" stopOpacity="0.58" />
          </linearGradient>
          <linearGradient id="diaph-tendon-grad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FAF5EB" />
            <stop offset="100%" stopColor="#DFCFAF" />
          </linearGradient>
          <linearGradient id="diaph-trachea-grad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#E7D8D0" />
            <stop offset="50%" stopColor="#F7EFEA" />
            <stop offset="100%" stopColor="#DECAC0" />
          </linearGradient>
          <filter id="diaph-soft-shadow" x="-15%" y="-15%" width="130%" height="130%">
            <feDropShadow dx="0" dy="2" stdDeviation="2.5" floodColor="#211D1B" floodOpacity="0.1" />
          </filter>
          <marker id="diaph-arrow-crimson" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#BB4D4D" />
          </marker>
          <marker id="diaph-arrow-blue" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse">
            <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#2E66B8" />
          </marker>
          <marker id="diaph-arrow-air" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
            <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#2E8B57" />
          </marker>
        </defs>

        {/* Subtle posterior thoracic & abdominal contour backdrop */}
        <path
          d="M 162 72 C 134 110, 124 195, 132 280 C 138 338, 154 388, 174 426 L 426 426 C 446 388, 462 338, 468 280 C 476 195, 466 110, 438 72"
          fill="#F9F6F3"
          fillOpacity="0.65"
          stroke="#E7E1DD"
          strokeWidth="1.2"
          strokeDasharray="4 4"
        />

        {/* Vertebral spine silhouette behind */}
        <g opacity="0.72">
          {Array.from({ length: 13 }).map((_, idx) => {
            const vy = 62 + idx * 27;
            const vw = idx < 9 ? 28 + idx * 0.7 : 34 + (idx - 8) * 1.6;
            const vh = idx < 9 ? 20 : 22;
            return (
              <g key={idx}>
                <rect
                  x={300 - vw * 0.5}
                  y={vy}
                  width={vw}
                  height={vh}
                  rx="4"
                  fill="#ECE6DF"
                  stroke="#CFC6BD"
                  strokeWidth="1"
                />
                {/* Spinous process silhouette */}
                <line x1={300} y1={vy + 4} x2={300} y2={vy + vh - 3} stroke="#C7BEB4" strokeWidth="2.5" strokeLinecap="round" />
              </g>
            );
          })}
        </g>

        {/* Posterior ribs faint silhouettes */}
        <g opacity="0.28">
          {RIB_SPECS.map((rib) => {
            const left = buildRibGeometry(rib, 'L', level);
            const right = buildRibGeometry(rib, 'R', level);
            return (
              <g key={`post-${rib.id}`}>
                <path
                  d={`M 284 ${rib.yStart} Q ${220 - rib.expansionX * level * 0.4} ${rib.yStart - 6} ${left.xLat.toFixed(1)} ${left.yLat.toFixed(1)}`}
                  fill="none"
                  stroke="#B8ADA3"
                  strokeWidth="7"
                  strokeLinecap="round"
                />
                <path
                  d={`M 316 ${rib.yStart} Q ${380 + rib.expansionX * level * 0.4} ${rib.yStart - 6} ${right.xLat.toFixed(1)} ${right.yLat.toFixed(1)}`}
                  fill="none"
                  stroke="#B8ADA3"
                  strokeWidth="7"
                  strokeLinecap="round"
                />
              </g>
            );
          })}
        </g>

        {/* Trachea and primary bronchi */}
        <g>
          <path
            d="M 290 36 L 290 144 L 264 168 L 272 178 L 300 154 L 328 178 L 336 168 L 310 144 L 310 36 Z"
            fill="url(#diaph-trachea-grad)"
            stroke="#C2ADA2"
            strokeWidth="1.2"
          />
          {/* Cartilaginous tracheal C-rings */}
          {[46, 58, 70, 82, 94, 106, 118, 130, 140].map((ry) => (
            <line
              key={ry}
              x1="291"
              y1={ry}
              x2="309"
              y2={ry}
              stroke="#B59F93"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          ))}
        </g>

        {/* Onion-skin ghost outlines of max-exhale vs max-inhale */}
        {layers.onionSkin && (
          <g fill="none" strokeDasharray="5 4" pointerEvents="none">
            <path d={exhaleLungs.rightLung} stroke="#8E8781" strokeWidth="1.1" opacity="0.45" />
            <path d={exhaleLungs.leftLung} stroke="#8E8781" strokeWidth="1.1" opacity="0.45" />
            <path d={exhaleDiaph.domePath} stroke="#5E5853" strokeWidth="1.3" opacity="0.5" />
            <path d={inhaleLungs.rightLung} stroke="#BB4D4D" strokeWidth="1.1" opacity="0.38" />
            <path d={inhaleLungs.leftLung} stroke="#BB4D4D" strokeWidth="1.1" opacity="0.38" />
            <path d={inhaleDiaph.domePath} stroke="#BB4D4D" strokeWidth="1.3" opacity="0.48" />
            {/* Ghosted rib 7 excursion range */}
            <path
              d={buildRibGeometry(RIB_SPECS[3], 'L', 0).bonePath}
              stroke="#8E8781"
              strokeWidth="1.2"
              opacity="0.45"
            />
            <path
              d={buildRibGeometry(RIB_SPECS[3], 'L', 1).bonePath}
              stroke="#2E66B8"
              strokeWidth="1.2"
              opacity="0.4"
            />
            <path
              d={buildRibGeometry(RIB_SPECS[3], 'R', 0).bonePath}
              stroke="#8E8781"
              strokeWidth="1.2"
              opacity="0.45"
            />
            <path
              d={buildRibGeometry(RIB_SPECS[3], 'R', 1).bonePath}
              stroke="#2E66B8"
              strokeWidth="1.2"
              opacity="0.4"
            />
          </g>
        )}

        {/* Translucent Left & Right Lung Lobes */}
        <g filter="url(#diaph-soft-shadow)">
          <path
            d={lungs.rightLung}
            fill="url(#diaph-lung-grad)"
            stroke="#C97E86"
            strokeWidth="1.4"
            opacity={layers.deepLayer ? 0.58 : 0.88}
          />
          <path
            d={lungs.leftLung}
            fill="url(#diaph-lung-grad)"
            stroke="#C97E86"
            strokeWidth="1.4"
            opacity={layers.deepLayer ? 0.58 : 0.88}
          />
          {/* Subtle oblique / horizontal fissures */}
          <path
            d={`M 278 164 Q 235 162 ${188 - 8 * level} 170`}
            fill="none"
            stroke="#C47780"
            strokeWidth="1"
            strokeDasharray="3 3"
            opacity="0.55"
          />
          <path
            d={`M 184 218 Q 228 ${lerp(202, 224, level)} 278 ${lerp(214, 240, level)}`}
            fill="none"
            stroke="#C47780"
            strokeWidth="1"
            strokeDasharray="3 3"
            opacity="0.45"
          />
          <path
            d={`M 416 206 Q 370 ${lerp(208, 226, level)} 328 ${lerp(218, 244, level)}`}
            fill="none"
            stroke="#C47780"
            strokeWidth="1"
            strokeDasharray="3 3"
            opacity="0.45"
          />
        </g>

        {/* Bronchial Tree (subtle always, vivid + pleural space + phrenic nerve in deepLayer) */}
        <g opacity={layers.deepLayer ? 0.95 : 0.3}>
          {/* Right bronchial tree */}
          <g stroke="#B87E78" strokeLinecap="round" fill="none">
            <path d={`M 268 172 Q 244 184 ${222 - 6 * level} ${lerp(198, 212, level)}`} strokeWidth="4" />
            <path d={`M 252 178 Q 236 154 ${220 - 5 * level} 138`} strokeWidth="2.6" />
            <path d={`M 240 190 Q 222 214 ${206 - 7 * level} ${lerp(228, 254, level)}`} strokeWidth="2.4" />
            <path d={`M ${222 - 6 * level} ${lerp(198, 212, level)} Q 204 206 ${192 - 8 * level} ${lerp(214, 232, level)}`} strokeWidth="1.7" />
          </g>
          {/* Left bronchial tree */}
          <g stroke="#B87E78" strokeLinecap="round" fill="none">
            <path d={`M 332 172 Q 356 184 ${378 + 6 * level} ${lerp(202, 216, level)}`} strokeWidth="4" />
            <path d={`M 348 178 Q 366 154 ${380 + 5 * level} 138`} strokeWidth="2.6" />
            <path d={`M 360 192 Q 378 216 ${394 + 7 * level} ${lerp(232, 258, level)}`} strokeWidth="2.4" />
            <path d={`M ${378 + 6 * level} ${lerp(202, 216, level)} Q 396 208 ${408 + 8 * level} ${lerp(216, 234, level)}`} strokeWidth="1.7" />
          </g>
          {layers.deepLayer && (
            <>
              {/* Alveolar terminal clusters */}
              {[
                { x: 215 - 5 * level, y: 134 },
                { x: 192 - 8 * level, y: lerp(214, 232, level) },
                { x: 206 - 7 * level, y: lerp(230, 256, level) },
                { x: 385 + 5 * level, y: 134 },
                { x: 408 + 8 * level, y: lerp(216, 234, level) },
                { x: 394 + 7 * level, y: lerp(234, 260, level) },
              ].map((alv, i) => (
                <g key={i} fill="#E7939B" fillOpacity="0.65" stroke="#BA6770" strokeWidth="0.8">
                  <circle cx={alv.x} cy={alv.y} r="4.2" />
                  <circle cx={alv.x - 4} cy={alv.y + 4} r="3.4" />
                  <circle cx={alv.x + 4} cy={alv.y + 4} r="3.4" />
                </g>
              ))}
              {/* Pleural cavity parietal outline (negative intrathoracic space) */}
              <path
                d={lungs.rightLung}
                fill="none"
                stroke="#2E66B8"
                strokeWidth="3.2"
                strokeDasharray="2 3"
                opacity="0.45"
              />
              <path
                d={lungs.leftLung}
                fill="none"
                stroke="#2E66B8"
                strokeWidth="3.2"
                strokeDasharray="2 3"
                opacity="0.45"
              />
              {/* Bilateral Phrenic Nerves (C3-C5) descending to diaphragm dome */}
              <path
                d={`M 274 52 C 266 116, 272 184, 264 ${rightDomeY.toFixed(1)}`}
                fill="none"
                stroke="#D49A2A"
                strokeWidth="2.2"
                strokeDasharray="6 3"
              />
              <path
                d={`M 326 52 C 334 116, 336 184, 340 ${leftDomeY.toFixed(1)}`}
                fill="none"
                stroke="#D49A2A"
                strokeWidth="2.2"
                strokeDasharray="6 3"
              />
              <circle cx="264" cy={rightDomeY} r="3.5" fill="#D49A2A" />
              <circle cx="340" cy={leftDomeY} r="3.5" fill="#D49A2A" />
            </>
          )}
        </g>

        {/* Lumbar Crura descending behind central diaphragm to L1-L3 */}
        <g>
          <path
            d={`M 290 ${(centerTendonY + 10).toFixed(1)} Q 284 345 291 392 L 298 392 Q 294 348 298 ${(centerTendonY + 12).toFixed(1)} Z`}
            fill={muscleCol}
            stroke="#7A2828"
            strokeWidth="1"
            opacity="0.92"
          />
          <path
            d={`M 304 ${(centerTendonY + 12).toFixed(1)} Q 308 340 303 376 L 310 376 Q 316 340 311 ${(centerTendonY + 10).toFixed(1)} Z`}
            fill={muscleCol}
            stroke="#7A2828"
            strokeWidth="1"
            opacity="0.92"
          />
        </g>

        {/* Muscular Diaphragm Dome & Pale Central Tendon */}
        <g filter="url(#diaph-soft-shadow)">
          <path
            d={diaph.domePath}
            fill={muscleCol}
            stroke="#7A2828"
            strokeWidth="1.5"
          />
          {/* Radial fascicle striations */}
          {fiberLines.map((d, idx) => (
            <path key={idx} d={d} fill="none" stroke="#852E2E" strokeWidth="1.15" strokeLinecap="round" opacity="0.65" />
          ))}
          {/* Central tendon (Centrum tendineum) */}
          <path
            d={diaph.tendonPath}
            fill="url(#diaph-tendon-grad)"
            stroke="#BDA988"
            strokeWidth="1.3"
          />
        </g>

        {/* Anterior Articulated Ribs (Pairs 4-10) & Costal Cartilage */}
        <g filter="url(#diaph-soft-shadow)">
          {RIB_SPECS.map((rib) => {
            const left = buildRibGeometry(rib, 'L', level);
            const right = buildRibGeometry(rib, 'R', level);
            return (
              <g key={rib.id}>
                {/* Costal cartilage */}
                <path
                  d={left.cartilagePath}
                  fill="none"
                  stroke="url(#diaph-cartilage-grad)"
                  strokeWidth="6.2"
                  strokeLinecap="round"
                />
                <path
                  d={right.cartilagePath}
                  fill="none"
                  stroke="url(#diaph-cartilage-grad)"
                  strokeWidth="6.2"
                  strokeLinecap="round"
                />
                {/* Bone rib body */}
                <path
                  d={left.bonePath}
                  fill="none"
                  stroke="#B5ABA1"
                  strokeWidth="8.5"
                  strokeLinecap="round"
                />
                <path
                  d={left.bonePath}
                  fill="none"
                  stroke="url(#diaph-bone-grad)"
                  strokeWidth="6.5"
                  strokeLinecap="round"
                />
                <path
                  d={right.bonePath}
                  fill="none"
                  stroke="#B5ABA1"
                  strokeWidth="8.5"
                  strokeLinecap="round"
                />
                <path
                  d={right.bonePath}
                  fill="none"
                  stroke="url(#diaph-bone-grad)"
                  strokeWidth="6.5"
                  strokeLinecap="round"
                />
              </g>
            );
          })}
        </g>

        {/* Sternum (Manubrium, Body, Xiphoid Process) */}
        <g filter="url(#diaph-soft-shadow)">
          {/* Manubrium */}
          <path
            d="M 282 72 L 318 72 L 313 102 L 287 102 Z"
            fill="url(#diaph-bone-grad)"
            stroke="#ACA196"
            strokeWidth="1.3"
          />
          {/* Sternal Body */}
          <rect
            x="289"
            y="104"
            width="22"
            height="112"
            rx="6"
            fill="url(#diaph-bone-grad)"
            stroke="#ACA196"
            strokeWidth="1.3"
          />
          {/* Xiphoid Process */}
          <path
            d="M 294 216 L 306 216 L 302 238 L 298 238 Z"
            fill="url(#diaph-cartilage-grad)"
            stroke="#ACA196"
            strokeWidth="1.2"
          />
        </g>

        {/* Origin & Insertion Layer */}
        {layers.originInsertion && (
          <g>
            {/* Origins (#2E66B8 Blue): Costal margin (ribs 7-10), Xiphoid, Lumbar crura */}
            {[
              { x: diaph.leftBaseX + 8, y: diaph.baseY + 8 },
              { x: 204 - costalArchShiftX * 0.6, y: 292 + costalArchLiftY * 0.8 },
              { x: 244 - costalArchShiftX * 0.3, y: 266 + costalArchLiftY * 0.6 },
              { x: 300, y: 237 }, // Xiphoid origin
              { x: 356 + costalArchShiftX * 0.3, y: 266 + costalArchLiftY * 0.6 },
              { x: 396 + costalArchShiftX * 0.6, y: 292 + costalArchLiftY * 0.8 },
              { x: diaph.rightBaseX - 8, y: diaph.baseY + 8 },
              { x: 294, y: 390 }, // Right crus L1-L3
              { x: 307, y: 374 }, // Left crus L1-L2
            ].map((pt, i) => (
              <g key={`orig-${i}`}>
                <circle cx={pt.x} cy={pt.y} r="6.5" fill="#2E66B8" fillOpacity="0.2" />
                <circle cx={pt.x} cy={pt.y} r="3.6" fill="#2E66B8" stroke="#FFFFFF" strokeWidth="1.1" />
              </g>
            ))}

            {/* Insertion (#2E8B57 Green): Central tendon perimeter */}
            {[
              { x: 256, y: rightDomeY + 4 },
              { x: 300, y: centerTendonY + 5 },
              { x: 344, y: leftDomeY + 5 },
            ].map((pt, i) => (
              <g key={`ins-${i}`}>
                <circle cx={pt.x} cy={pt.y} r="7" fill="#2E8B57" fillOpacity="0.22" />
                <circle cx={pt.x} cy={pt.y} r="3.8" fill="#2E8B57" stroke="#FFFFFF" strokeWidth="1.2" />
              </g>
            ))}
          </g>
        )}

        {/* Force & Airflow Vectors */}
        {layers.vectors && (
          <g>
            {/* Crimson downward diaphragm excursion arrows */}
            <line
              x1="248"
              y1={rightDomeY - 2}
              x2="248"
              y2={rightDomeY + 36}
              stroke="#BB4D4D"
              strokeWidth="2.6"
              markerEnd="url(#diaph-arrow-crimson)"
            />
            <line
              x1="300"
              y1={centerTendonY + 2}
              x2="300"
              y2={centerTendonY + 42}
              stroke="#BB4D4D"
              strokeWidth="2.8"
              markerEnd="url(#diaph-arrow-crimson)"
            />
            <line
              x1="352"
              y1={leftDomeY - 1}
              x2="352"
              y2={leftDomeY + 36}
              stroke="#BB4D4D"
              strokeWidth="2.6"
              markerEnd="url(#diaph-arrow-crimson)"
            />

            {/* Outward bucket-handle rib expansion vectors */}
            <line
              x1={154 - costalArchShiftX}
              y1="214"
              x2={122 - costalArchShiftX}
              y2="206"
              stroke="#2E66B8"
              strokeWidth="2.3"
              markerEnd="url(#diaph-arrow-blue)"
            />
            <line
              x1={446 + costalArchShiftX}
              y1="214"
              x2={478 + costalArchShiftX}
              y2="206"
              stroke="#2E66B8"
              strokeWidth="2.3"
              markerEnd="url(#diaph-arrow-blue)"
            />

            {/* Gentle airflow arrows through trachea */}
            {isInhaling && (
              <g opacity={Math.min(1, Math.abs(airflow) * 1.4)}>
                <line
                  x1="300"
                  y1="16"
                  x2="300"
                  y2="56"
                  stroke="#2E66B8"
                  strokeWidth="2.4"
                  markerEnd="url(#diaph-arrow-blue)"
                />
                <line
                  x1="295"
                  y1="126"
                  x2="275"
                  y2="162"
                  stroke="#2E66B8"
                  strokeWidth="2"
                  markerEnd="url(#diaph-arrow-blue)"
                />
                <line
                  x1="305"
                  y1="126"
                  x2="325"
                  y2="162"
                  stroke="#2E66B8"
                  strokeWidth="2"
                  markerEnd="url(#diaph-arrow-blue)"
                />
              </g>
            )}
            {isExhaling && (
              <g opacity={Math.min(1, Math.abs(airflow) * 1.4)}>
                <line
                  x1="300"
                  y1="58"
                  x2="300"
                  y2="18"
                  stroke="#2E8B57"
                  strokeWidth="2.4"
                  markerEnd="url(#diaph-arrow-air)"
                />
                <line
                  x1="275"
                  y1="162"
                  x2="295"
                  y2="126"
                  stroke="#2E8B57"
                  strokeWidth="2"
                  markerEnd="url(#diaph-arrow-air)"
                />
                <line
                  x1="325"
                  y1="162"
                  x2="305"
                  y2="126"
                  stroke="#2E8B57"
                  strokeWidth="2"
                  markerEnd="url(#diaph-arrow-air)"
                />
              </g>
            )}
          </g>
        )}

        {/* Simplified Form: Boyle's Law Piston-Cylinder Thoracic Volume Analogy */}
        {layers.simplifiedForm && (
          <g transform="translate(468, 72)">
            <rect
              x="0"
              y="0"
              width="116"
              height="182"
              rx="10"
              fill="#FFFFFF"
              fillOpacity="0.94"
              stroke="#D8D0C8"
              strokeWidth="1.2"
            />
            <text x="58" y="18" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#211D1B">
              {lang === 'zh' ? '波义耳定律 · 活塞模型' : "BOYLE'S LAW PISTON"}
            </text>
            {/* Open top airway nozzle */}
            <rect x="49" y="26" width="18" height="14" fill="#EFF2F3" stroke="#8E8781" strokeWidth="1" />
            {/* Thoracic cylinder */}
            <rect x="24" y="40" width="68" height="106" rx="4" fill="#F7F2EF" stroke="#8E8781" strokeWidth="1.4" />
            {/* Gas chamber volume */}
            <rect
              x="25"
              y="41"
              width="66"
              height={Math.max(20, pistonY - 82)}
              fill="#2E66B8"
              fillOpacity={lerp(0.24, 0.09, level)}
            />
            {/* Moving Diaphragm Piston */}
            <rect
              x="25"
              y={pistonY - 42}
              width="66"
              height="12"
              rx="2"
              fill={muscleCol}
              stroke="#7A2828"
              strokeWidth="1"
            />
            <line x1="58" y1={pistonY - 30} x2="58" y2={pistonY - 12} stroke="#BB4D4D" strokeWidth="2.4" markerEnd="url(#diaph-arrow-crimson)" />
            {/* Live ΔV & P readouts */}
            <text x="58" y="160" textAnchor="middle" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fontWeight="600" fill="#211D1B">
              {`V: ${volumeRel.toFixed(2)}×  P: ${pressureRel.toFixed(2)}atm`}
            </text>
            <text x="58" y="173" textAnchor="middle" fontSize="8.5" fontWeight="600" fill={level > 0.5 ? '#2E66B8' : '#5E5853'}>
              {level > 0.5
                ? lang === 'zh'
                  ? 'ΔV ↑ → P ↓ (吸气)'
                  : 'ΔV ↑ → P ↓ (Inhale)'
                : lang === 'zh'
                  ? 'ΔV ↓ → P ↑ (呼气)'
                  : 'ΔV ↓ → P ↑ (Exhale)'}
            </text>
          </g>
        )}

        {/* Bilingual + Latin Anatomical Labels */}
        {showLabels && (
          <g fontSize="10.5" fontWeight="600" fill="#211D1B">
            {/* Trachea */}
            <line x1="290" y1="74" x2="230" y2="62" stroke="#8E8781" strokeWidth="1" />
            <text x="224" y="59" textAnchor="end">
              {lang === 'zh' ? '气管' : 'Trachea'}
            </text>
            <text x="224" y="71" textAnchor="end" fontSize="9" fontStyle="italic" fill="#5E5853">
              Trachea
            </text>

            {/* Sternum */}
            <line x1="312" y1="126" x2="386" y2="86" stroke="#8E8781" strokeWidth="1" />
            <text x="392" y="83" textAnchor="start">
              {lang === 'zh' ? '胸骨' : 'Sternum'}
            </text>
            <text x="392" y="95" textAnchor="start" fontSize="9" fontStyle="italic" fill="#5E5853">
              Sternum
            </text>

            {/* Bucket-handle ribs */}
            <line x1={152 - costalArchShiftX} y1="196" x2="104" y2="180" stroke="#8E8781" strokeWidth="1" />
            <text x="98" y="177" textAnchor="end">
              {lang === 'zh' ? '第4–10肋 (桶柄扩张)' : 'Ribs 4–10 (Bucket-handle)'}
            </text>
            <text x="98" y="189" textAnchor="end" fontSize="9" fontStyle="italic" fill="#5E5853">
              Costae IV–X
            </text>

            {/* Right / Left Lung */}
            <line x1={410 + 6 * level} y1="168" x2="466" y2="150" stroke="#8E8781" strokeWidth="1" />
            <text x="472" y="147" textAnchor="start">
              {lang === 'zh' ? '肺叶 (胸膜腔)' : 'Lung Lobes'}
            </text>
            <text x="472" y="159" textAnchor="start" fontSize="9" fontStyle="italic" fill="#5E5853">
              Pulmones
            </text>

            {/* Central Tendon */}
            <line x1="300" y1={centerTendonY + 4} x2="210" y2="368" stroke="#2E8B57" strokeWidth="1.1" />
            <text x="204" y="366" textAnchor="end" fill="#2E8B57">
              {lang === 'zh' ? '中心腱 (止点)' : 'Central Tendon'}
            </text>
            <text x="204" y="378" textAnchor="end" fontSize="9" fontStyle="italic" fill="#5E5853">
              Centrum tendineum
            </text>

            {/* Diaphragm Dome */}
            <line x1={386 + costalArchShiftX * 0.5} y1={diaph.lCrestY + 12} x2="466" y2="328" stroke="#BB4D4D" strokeWidth="1.1" />
            <text x="472" y="325" textAnchor="start" fill="#BB4D4D">
              {lang === 'zh' ? '膈肌穹窿' : 'Diaphragm Dome'}
            </text>
            <text x="472" y="337" textAnchor="start" fontSize="9" fontStyle="italic" fill="#5E5853">
              Diaphragma
            </text>

            {/* Lumbar Crura */}
            <line x1="308" y1="368" x2="394" y2="398" stroke="#2E66B8" strokeWidth="1.1" />
            <text x="400" y="396" textAnchor="start" fill="#2E66B8">
              {lang === 'zh' ? '膈脚 (腰椎起点)' : 'Lumbar Crura (Origin)'}
            </text>
            <text x="400" y="408" textAnchor="start" fontSize="9" fontStyle="italic" fill="#5E5853">
              Crura diaphragmatis
            </text>

            {/* Deep Layer extra labels */}
            {layers.deepLayer && (
              <>
                <line x1="270" y1="108" x2="178" y2="108" stroke="#D49A2A" strokeWidth="1.1" />
                <text x="172" y="105" textAnchor="end" fill="#9E6E12">
                  {lang === 'zh' ? '膈神经 (C3–C5)' : 'Phrenic Nerve (C3–C5)'}
                </text>
                <text x="172" y="117" textAnchor="end" fontSize="9" fontStyle="italic" fill="#5E5853">
                  N. phrenicus
                </text>
              </>
            )}
          </g>
        )}
      </svg>
    );
  },
);

DiaphragmAnimation.displayName = 'DiaphragmAnimation';
export default DiaphragmAnimation;
