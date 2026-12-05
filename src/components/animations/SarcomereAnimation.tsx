import React from 'react';
import type { TissueAnimationProps } from '../../types/anatomy';
import { getContractionLevel, getTensionIntensity, lerp, rotatePoint, tensionColor } from '../../utils/kinematics';

const MYOSIN_YS = [160, 234, 308];
const ACTIN_YS = [123, 197, 271, 345];

// Helper to draw a zig-zag Z-disc path at xCenter from yTop to yBot
function buildZDiscPath(xCenter: number, yTop: number, yBot: number, teeth = 10, amp = 7): string {
  const step = (yBot - yTop) / teeth;
  const pts: string[] = [`M ${(xCenter - amp).toFixed(1)} ${yTop.toFixed(1)}`];
  for (let i = 1; i <= teeth; i++) {
    const x = i % 2 === 1 ? xCenter + amp : xCenter - amp;
    const y = yTop + i * step;
    pts.push(`L ${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  return pts.join(' ');
}

// Helper to draw a coiled Titin elastic spring between x1 and x2 at y
function buildTitinSpringPath(x1: number, x2: number, y: number, coils = 8, amp = 6): string {
  const pts: string[] = [`M ${x1.toFixed(1)} ${y.toFixed(1)}`];
  const len = x2 - x1;
  const segments = coils * 2;
  for (let i = 1; i < segments; i++) {
    const t = i / segments;
    const x = x1 + len * t;
    const dy = i % 2 === 1 ? -amp : amp;
    pts.push(`L ${x.toFixed(1)} ${(y + dy).toFixed(1)}`);
  }
  pts.push(`L ${x2.toFixed(1)} ${y.toFixed(1)}`);
  return pts.join(' ');
}

export const SarcomereAnimation = React.forwardRef<SVGSVGElement, TissueAnimationProps>(
  ({ phase, mode, layers, lang, compact = false }, ref) => {
    const level = getContractionLevel(phase, mode);
    const tension = getTensionIntensity(phase, mode);
    const activeMyoCol = tensionColor(tension);

    // Sarcomere geometry (centered at x = 300, leaving generous side gutters for bilingual labels)
    const halfWidthRelaxed = 180;
    const halfWidth = lerp(halfWidthRelaxed, 126, level);
    const leftZ = 300 - halfWidth;
    const rightZ = 300 + halfWidth;

    // Thick myosin A-band (constant width = 208px, x = 196..404)
    const aLeft = 196;
    const aRight = 404;

    // Thin actin filaments (constant length = 122px from each Z-disc)
    const actinLen = 122;
    const leftActinTip = leftZ + actinLen;
    const rightActinTip = rightZ - actinLen;

    // Live Zone widths (in SVG px and physiological μm)
    const iBandPx = aLeft - leftZ; // shortens from 76 -> 22
    const hZoneActualPx = Math.max(4, rightActinTip - leftActinTip);
    const sarcomereUm = lerp(2.85, 1.9, level);
    const aBandUm = 1.6;
    const iBandUm = (sarcomereUm - aBandUm) * 0.5;
    const hZoneUm = Math.max(0.05, lerp(0.96, 0.06, level));

    // Cross-bridge head positions along each myosin shaft (avoiding bare central H-zone center around M-line)
    const leftHeadOffsets = [-92, -74, -56, -38, -20];
    const rightHeadOffsets = [20, 38, 56, 74, 92];

    const showLabels = layers.labels && !compact;

    // Helper to render one cycling cross-bridge myosin head
    const renderMyosinHead = (
      xBase: number,
      yBase: number,
      side: 'left' | 'right',
      dirY: -1 | 1,
      headIdx: number,
    ) => {
      // Phase-staggered cycle [0, 1)
      const subT = ((phase * 5 + headIdx * 0.27) % 1 + 1) % 1;
      const pullDir = side === 'left' ? 1 : -1; // pulls toward M-line (x = 300)
      const engagement = 0.45 + 0.55 * tension;

      // 0..0.25: reach up toward actin; 0.25..0.65: power stroke tilt toward M-line; 0.65..1: detach & return
      let reach = 0.5;
      let tiltDeg = -20 * pullDir;
      let isAttached = false;

      if (subT < 0.25) {
        const k = subT / 0.25;
        reach = lerp(0.45, 1, k) * engagement;
        tiltDeg = -22 * pullDir;
      } else if (subT < 0.65) {
        const k = (subT - 0.25) / 0.4;
        reach = 1 * engagement;
        tiltDeg = lerp(-22, 26, k) * pullDir;
        isAttached = tension > 0.25;
      } else {
        const k = (subT - 0.65) / 0.35;
        reach = lerp(1, 0.45, k) * engagement;
        tiltDeg = lerp(26, -22, k) * pullDir;
      }

      const neckLen = lerp(12, 24, reach);
      const rawTipX = xBase;
      const rawTipY = yBase + dirY * neckLen;
      // Rotate neck around base (positive deg clockwise in SVG: when dirY = -1, clockwise tilts right (+x))
      const rotAngle = dirY === -1 ? tiltDeg : -tiltDeg;
      const tip = rotatePoint(xBase, yBase, rawTipX, rawTipY, rotAngle);

      return (
        <g key={`${xBase}-${yBase}-${dirY}`}>
          <line
            x1={xBase}
            y1={yBase}
            x2={tip.x}
            y2={tip.y}
            stroke={isAttached ? '#BB4D4D' : '#964040'}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <ellipse
            cx={tip.x}
            cy={tip.y}
            rx="4.2"
            ry="3.1"
            transform={`rotate(${rotAngle} ${tip.x} ${tip.y})`}
            fill={isAttached ? '#D95D5D' : '#B55B5B'}
            stroke="#591C1C"
            strokeWidth="0.9"
          />
          {layers.vectors && isAttached && headIdx % 2 === 0 && (
            <path
              d={`M ${(tip.x - pullDir * 7).toFixed(1)} ${(tip.y + dirY * 6).toFixed(1)} Q ${tip.x.toFixed(1)} ${(tip.y + dirY * 11).toFixed(1)} ${(tip.x + pullDir * 8).toFixed(1)} ${(tip.y + dirY * 6).toFixed(1)}`}
              fill="none"
              stroke="#C99A49"
              strokeWidth="1.3"
              markerEnd="url(#sarc-arrow-gold)"
            />
          )}
        </g>
      );
    };

    return (
      <svg
        ref={ref}
        viewBox="0 0 600 480"
        className="w-full h-full select-none"
        role="img"
        aria-label={lang === 'zh' ? '肌节滑行肌丝理论显微动画' : 'Sarcomere sliding filament theory microscopic animation'}
      >
        <defs>
          <linearGradient id="sarc-myosin-grad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#D87878" />
            <stop offset="50%" stopColor={activeMyoCol} />
            <stop offset="100%" stopColor="#7E2B2B" />
          </linearGradient>
          <linearGradient id="sarc-actin-grad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#2B7A78" />
            <stop offset="65%" stopColor="#3B9B96" />
            <stop offset="100%" stopColor="#A64B58" />
          </linearGradient>
          <linearGradient id="sarc-zdisc-grad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#5E5853" />
            <stop offset="50%" stopColor="#211D1B" />
            <stop offset="100%" stopColor="#5E5853" />
          </linearGradient>
          <filter id="sarc-glow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="2" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <marker id="sarc-arrow-crimson" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse">
            <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#BB4D4D" />
          </marker>
          <marker id="sarc-arrow-blue" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
            <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#2E66B8" />
          </marker>
          <marker id="sarc-arrow-gold" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4.2" markerHeight="4.2" orient="auto-start-reverse">
            <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#C99A49" />
          </marker>
        </defs>

        {/* Subtle Band Shading Columns */}
        {/* A-band background column (constant) */}
        <rect x={aLeft} y="102" width={aRight - aLeft} height="264" rx="4" fill="#BB4D4D" fillOpacity="0.045" />
        {/* H-zone background column (narrows) */}
        <rect
          x={leftActinTip}
          y="108"
          width={Math.max(2, hZoneActualPx)}
          height="252"
          fill="#F7F2EF"
          fillOpacity="0.85"
          stroke="#E7E1DD"
          strokeWidth="0.8"
          strokeDasharray="3 3"
        />

        {/* Onion-skin relaxed resting Z-disc and actin tip markers */}
        {layers.onionSkin && (
          <g fill="none" strokeDasharray="5 4" opacity="0.52" pointerEvents="none">
            <path d={buildZDiscPath(300 - halfWidthRelaxed, 108, 360)} stroke="#8E8781" strokeWidth="2.5" />
            <path d={buildZDiscPath(300 + halfWidthRelaxed, 108, 360)} stroke="#8E8781" strokeWidth="2.5" />
            <line
              x1={300 - halfWidthRelaxed + actinLen}
              y1="114"
              x2={300 - halfWidthRelaxed + actinLen}
              y2="354"
              stroke="#3B9B96"
              strokeWidth="1.2"
            />
            <line
              x1={300 + halfWidthRelaxed - actinLen}
              y1="114"
              x2={300 + halfWidthRelaxed - actinLen}
              y2="354"
              stroke="#3B9B96"
              strokeWidth="1.2"
            />
          </g>
        )}

        {/* Deep Layer: Titin Elastic Spring Filaments connecting Z-discs to Thick Myosin ends */}
        {layers.deepLayer && (
          <g fill="none" stroke="#C99A49" strokeWidth="2" strokeLinecap="round">
            {MYOSIN_YS.map((my) => (
              <React.Fragment key={`titin-${my}`}>
                <path d={buildTitinSpringPath(leftZ + 4, aLeft, my, 7, 5.5)} />
                <path d={buildTitinSpringPath(aRight, rightZ - 4, my, 7, 5.5)} />
              </React.Fragment>
            ))}
          </g>
        )}

        {/* Stationary Central M-Line */}
        <g>
          <rect x="296" y="106" width="8" height="256" rx="3" fill="#2E8B57" fillOpacity="0.18" stroke="#2E8B57" strokeWidth="1.4" />
          {/* Myomesin vertical struts */}
          <line x1="300" y1="112" x2="300" y2="356" stroke="#2E8B57" strokeWidth="2.2" strokeDasharray="6 4" />
        </g>

        {/* Thick Myosin Filaments (A-band) + Cycling Cross-Bridge Myosin Heads */}
        <g>
          {MYOSIN_YS.map((my, rowIdx) => (
            <g key={`myo-${my}`}>
              {/* Myosin heads projecting UP and DOWN toward neighboring actin filaments */}
              {leftHeadOffsets.map((dx, i) => (
                <React.Fragment key={`lh-${i}`}>
                  {renderMyosinHead(300 + dx, my - 5, 'left', -1, i + rowIdx)}
                  {renderMyosinHead(300 + dx, my + 5, 'left', 1, i + rowIdx + 1)}
                </React.Fragment>
              ))}
              {rightHeadOffsets.map((dx, i) => (
                <React.Fragment key={`rh-${i}`}>
                  {renderMyosinHead(300 + dx, my - 5, 'right', -1, i + rowIdx + 2)}
                  {renderMyosinHead(300 + dx, my + 5, 'right', 1, i + rowIdx + 3)}
                </React.Fragment>
              ))}

              {/* Thick myosin rod backbone */}
              <rect
                x={aLeft}
                y={my - 5.5}
                width={aRight - aLeft}
                height="11"
                rx="5.5"
                fill="url(#sarc-myosin-grad)"
                stroke="#6E2222"
                strokeWidth="1.2"
              />
              {/* Bare central H-zone collar at M-line */}
              <rect x="288" y={my - 6.5} width="24" height="13" rx="3" fill="#E6EFEA" stroke="#2E8B57" strokeWidth="1" />
            </g>
          ))}
        </g>

        {/* Thin Actin Filaments (sliding with Z-discs) + Troponin-Tropomyosin & Ca2+ */}
        <g>
          {ACTIN_YS.map((ay, rowIdx) => {
            const dotCount = 6;
            return (
              <g key={`actin-${ay}`}>
                {/* Left Actin Filament */}
                <line
                  x1={leftZ + 3}
                  y1={ay - 1.5}
                  x2={leftActinTip}
                  y2={ay - 1.5}
                  stroke="#2B7A78"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                />
                <line
                  x1={leftZ + 3}
                  y1={ay + 1.8}
                  x2={leftActinTip}
                  y2={ay + 1.8}
                  stroke="#BA5C68"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeDasharray="7 4"
                />
                {/* Right Actin Filament */}
                <line
                  x1={rightZ - 3}
                  y1={ay - 1.5}
                  x2={rightActinTip}
                  y2={ay - 1.5}
                  stroke="#2B7A78"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                />
                <line
                  x1={rightZ - 3}
                  y1={ay + 1.8}
                  x2={rightActinTip}
                  y2={ay + 1.8}
                  stroke="#BA5C68"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeDasharray="7 4"
                />

                {/* Troponin-Tropomyosin complex dots + optional Ca2+ glow */}
                {Array.from({ length: dotCount }).map((_, dIdx) => {
                  const offset = 16 + dIdx * 20;
                  const lx = leftZ + offset;
                  const rx = rightZ - offset;
                  const caActive = layers.deepLayer && tension > 0.25;
                  return (
                    <React.Fragment key={`trop-${rowIdx}-${dIdx}`}>
                      <circle cx={lx} cy={ay} r="2.6" fill="#F2E9DF" stroke="#2B7A78" strokeWidth="1" />
                      <circle cx={rx} cy={ay} r="2.6" fill="#F2E9DF" stroke="#2B7A78" strokeWidth="1" />
                      {caActive && dIdx >= 2 && (
                        <>
                          <circle
                            cx={lx}
                            cy={ay - 6.5}
                            r="3"
                            fill="#F5C451"
                            stroke="#B57B14"
                            strokeWidth="0.9"
                            filter="url(#sarc-glow)"
                          />
                          <circle
                            cx={rx}
                            cy={ay - 6.5}
                            r="3"
                            fill="#F5C451"
                            stroke="#B57B14"
                            strokeWidth="0.9"
                            filter="url(#sarc-glow)"
                          />
                        </>
                      )}
                    </React.Fragment>
                  );
                })}
              </g>
            );
          })}
        </g>

        {/* Two Zig-Zag Z-Discs */}
        <g>
          <path
            d={buildZDiscPath(leftZ, 108, 360)}
            fill="none"
            stroke="url(#sarc-zdisc-grad)"
            strokeWidth="5.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d={buildZDiscPath(rightZ, 108, 360)}
            fill="none"
            stroke="url(#sarc-zdisc-grad)"
            strokeWidth="5.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>

        {/* Origin & Insertion: Z-disc anchors (Blue #2E66B8) & M-line anchors (Green #2E8B57) */}
        {layers.originInsertion && (
          <g>
            {ACTIN_YS.map((ay) => (
              <React.Fragment key={`oi-${ay}`}>
                <circle cx={leftZ} cy={ay} r="5.5" fill="#2E66B8" fillOpacity="0.22" />
                <circle cx={leftZ} cy={ay} r="3.2" fill="#2E66B8" stroke="#FFFFFF" strokeWidth="1" />
                <circle cx={rightZ} cy={ay} r="5.5" fill="#2E66B8" fillOpacity="0.22" />
                <circle cx={rightZ} cy={ay} r="3.2" fill="#2E66B8" stroke="#FFFFFF" strokeWidth="1" />
              </React.Fragment>
            ))}
            {MYOSIN_YS.map((my) => (
              <React.Fragment key={`m-anchor-${my}`}>
                <circle cx={300} cy={my} r="6" fill="#2E8B57" fillOpacity="0.24" />
                <circle cx={300} cy={my} r="3.4" fill="#2E8B57" stroke="#FFFFFF" strokeWidth="1" />
              </React.Fragment>
            ))}
          </g>
        )}

        {/* Force Vectors: Inward sliding forces on Actin + Z-disc inward pull */}
        {layers.vectors && (
          <g>
            {/* Z-disc inward pull arrows */}
            <line
              x1={leftZ - 26}
              y1="234"
              x2={leftZ - 4}
              y2="234"
              stroke="#BB4D4D"
              strokeWidth="2.8"
              markerEnd="url(#sarc-arrow-crimson)"
            />
            <line
              x1={rightZ + 26}
              y1="234"
              x2={rightZ + 4}
              y2="234"
              stroke="#BB4D4D"
              strokeWidth="2.8"
              markerEnd="url(#sarc-arrow-crimson)"
            />
            {/* Sliding actin force arrows */}
            {[123, 345].map((ay) => (
              <React.Fragment key={`fv-${ay}`}>
                <line
                  x1={leftActinTip - 36}
                  y1={ay - 12}
                  x2={leftActinTip - 4}
                  y2={ay - 12}
                  stroke="#2E66B8"
                  strokeWidth="2.1"
                  markerEnd="url(#sarc-arrow-blue)"
                />
                <line
                  x1={rightActinTip + 36}
                  y1={ay - 12}
                  x2={rightActinTip + 4}
                  y2={ay - 12}
                  stroke="#2E66B8"
                  strokeWidth="2.1"
                  markerEnd="url(#sarc-arrow-blue)"
                />
              </React.Fragment>
            ))}
          </g>
        )}

        {/* Live Animated Measurement Brackets (Above & Below) */}
        <g fontFamily="JetBrains Mono, monospace">
          {/* A-band (constant) bracket above */}
          <g>
            <path
              d={`M ${aLeft} 60 L ${aLeft} 52 L ${aRight} 52 L ${aRight} 60`}
              fill="none"
              stroke="#BB4D4D"
              strokeWidth="1.6"
            />
            <rect x="234" y="34" width="132" height="17" rx="8.5" fill="#FBF0F0" stroke="#E5B8B8" strokeWidth="1" />
            <text x="300" y="46" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#BB4D4D">
              {lang === 'zh' ? `A带 (恒定 ${aBandUm.toFixed(1)}μm)` : `A-band (const ${aBandUm.toFixed(1)}μm)`}
            </text>
          </g>

          {/* Left I-band (shortens) bracket above */}
          <g>
            <path
              d={`M ${leftZ.toFixed(1)} 92 L ${leftZ.toFixed(1)} 84 L ${aLeft} 84 L ${aLeft} 92`}
              fill="none"
              stroke="#2E66B8"
              strokeWidth="1.5"
            />
            <text
              x={((leftZ + aLeft) * 0.5).toFixed(1)}
              y="78"
              textAnchor="middle"
              fontSize="9"
              fontWeight="700"
              fill="#2E66B8"
            >
              {iBandPx > 46
                ? lang === 'zh'
                  ? `I带 ${iBandUm.toFixed(2)}μm`
                  : `I-band ${iBandUm.toFixed(2)}μm`
                : `I: ${iBandUm.toFixed(2)}`}
            </text>
          </g>

          {/* Right I-band (shortens) bracket above */}
          <g>
            <path
              d={`M ${aRight} 92 L ${aRight} 84 L ${rightZ.toFixed(1)} 84 L ${rightZ.toFixed(1)} 92`}
              fill="none"
              stroke="#2E66B8"
              strokeWidth="1.5"
            />
            <text
              x={((aRight + rightZ) * 0.5).toFixed(1)}
              y="78"
              textAnchor="middle"
              fontSize="9"
              fontWeight="700"
              fill="#2E66B8"
            >
              {iBandPx > 46
                ? lang === 'zh'
                  ? `I带 (缩短)`
                  : `I-band (shortens)`
                : `I: ${iBandUm.toFixed(2)}`}
            </text>
          </g>

          {/* H-zone (narrows) bracket below */}
          <g>
            <path
              d={`M ${leftActinTip.toFixed(1)} 366 L ${leftActinTip.toFixed(1)} 374 L ${rightActinTip.toFixed(1)} 374 L ${rightActinTip.toFixed(1)} 366`}
              fill="none"
              stroke="#2E8B57"
              strokeWidth="1.5"
            />
            <rect x="234" y="379" width="132" height="17" rx="8.5" fill="#EFF7F2" stroke="#B7DBC6" strokeWidth="1" />
            <text x="300" y="391" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#2E8B57">
              {hZoneActualPx > 28
                ? lang === 'zh'
                  ? `H区 (变窄 ${hZoneUm.toFixed(2)}μm)`
                  : `H-zone (narrows ${hZoneUm.toFixed(2)}μm)`
                : lang === 'zh'
                  ? `H区 (接近消失)`
                  : `H-zone (minimal)`}
            </text>
          </g>

          {/* Overall Sarcomere Z-to-Z Length bracket */}
          <g>
            <path
              d={`M ${leftZ.toFixed(1)} 406 L ${leftZ.toFixed(1)} 414 L ${rightZ.toFixed(1)} 414 L ${rightZ.toFixed(1)} 406`}
              fill="none"
              stroke="#5E5853"
              strokeWidth="1.4"
            />
            <text x="300" y="430" textAnchor="middle" fontSize="10" fontWeight="700" fill="#211D1B">
              {lang === 'zh'
                ? `肌节长度 (Z盘→Z盘): ${sarcomereUm.toFixed(2)} μm`
                : `Sarcomere Length (Z-to-Z): ${sarcomereUm.toFixed(2)} μm`}
            </text>
          </g>
        </g>

        {/* Simplified Form: Mechanical Ratchet / Tug-of-War Schematic */}
        {layers.simplifiedForm && (
          <g transform="translate(156, 438)">
            <rect x="0" y="0" width="288" height="34" rx="8" fill="#FFFFFF" fillOpacity="0.95" stroke="#D8D0C8" strokeWidth="1.1" />
            {/* Left rope & ratchet */}
            <line x1="16" y1="17" x2="124" y2="17" stroke="#2B7A78" strokeWidth="3" strokeLinecap="round" />
            <line x1="268" y1="17" x2="164" y2="17" stroke="#2B7A78" strokeWidth="3" strokeLinecap="round" />
            {/* Central capstan */}
            <circle cx="144" cy="17" r="9" fill="#BB4D4D" fillOpacity="0.18" stroke="#BB4D4D" strokeWidth="1.6" />
            <line x1="108" y1="17" x2="128" y2="17" stroke="#BB4D4D" strokeWidth="2.2" markerEnd="url(#sarc-arrow-crimson)" />
            <line x1="180" y1="17" x2="160" y2="17" stroke="#BB4D4D" strokeWidth="2.2" markerEnd="url(#sarc-arrow-crimson)" />
            <text x="144" y="30" textAnchor="middle" fontSize="8" fontWeight="700" fill="#5E5853">
              {lang === 'zh' ? '棘轮拔河模型 (肌球横桥牵拉肌动蛋白)' : 'RATCHET TUG-OF-WAR ANALOGY'}
            </text>
          </g>
        )}

        {/* Bilingual + Latin / Micro Anatomical Labels */}
        {showLabels && (
          <g fontSize="9.8" fontWeight="600" fill="#211D1B">
            {/* Z-disc */}
            <line x1={leftZ - 2} y1="128" x2={Math.max(96, leftZ - 20)} y2="108" stroke="#2E66B8" strokeWidth="1" />
            <text x={Math.max(92, leftZ - 24)} y="104" textAnchor="end" fill="#2E66B8">
              {lang === 'zh' ? 'Z盘 (Z线)' : 'Z-disc'}
            </text>
            <text x={Math.max(92, leftZ - 24)} y="115" textAnchor="end" fontSize="8.6" fontStyle="italic" fill="#5E5853">
              Linea Z
            </text>

            {/* M-line */}
            <line x1="304" y1="112" x2="364" y2="96" stroke="#2E8B57" strokeWidth="1" />
            <text x="368" y="95" textAnchor="start" fill="#2E8B57">
              {lang === 'zh' ? 'M线 (中央锚点)' : 'M-line'}
            </text>

            {/* Thin Actin filament */}
            <line x1={leftZ + 28} y1="186" x2={Math.max(96, leftZ - 20)} y2="174" stroke="#2B7A78" strokeWidth="1" />
            <text x={Math.max(92, leftZ - 24)} y="172" textAnchor="end" fill="#2B7A78">
              {lang === 'zh' ? '细肌丝 (肌动蛋白)' : 'Actin (Thin)'}
            </text>
            <text x={Math.max(92, leftZ - 24)} y="183" textAnchor="end" fontSize="8.6" fontStyle="italic" fill="#5E5853">
              Actinum
            </text>

            {/* Thick Myosin filament */}
            <line x1={aRight - 14} y1="160" x2={Math.max(496, rightZ + 18)} y2="144" stroke="#BB4D4D" strokeWidth="1" />
            <text x={Math.max(500, rightZ + 22)} y="142" textAnchor="start" fill="#BB4D4D">
              {lang === 'zh' ? '粗肌丝 (肌球蛋白)' : 'Myosin (Thick)'}
            </text>
            <text x={Math.max(500, rightZ + 22)} y="153" textAnchor="start" fontSize="8.6" fontStyle="italic" fill="#5E5853">
              Myosinum
            </text>

            {/* Cycling Cross-bridge */}
            <line x1="372" y1="216" x2={Math.max(496, rightZ + 18)} y2="210" stroke="#964040" strokeWidth="1" />
            <text x={Math.max(500, rightZ + 22)} y="208" textAnchor="start" fill="#964040">
              {lang === 'zh' ? '横桥周期摆动' : 'Cross-bridge'}
            </text>
            <text x={Math.max(500, rightZ + 22)} y="219" textAnchor="start" fontSize="8.6" fill="#5E5853">
              {lang === 'zh' ? 'ATP驱动划动' : 'ATP Power-stroke'}
            </text>

            {/* Deep layer extra labels: Titin & Ca2+ */}
            {layers.deepLayer && (
              <>
                <line x1={(rightZ + aRight) * 0.5} y1="308" x2={Math.max(496, rightZ + 18)} y2="322" stroke="#C99A49" strokeWidth="1" />
                <text x={Math.max(500, rightZ + 22)} y="320" textAnchor="start" fill="#9E6E12">
                  {lang === 'zh' ? '肌联蛋白 (弹性弹簧)' : 'Titin Spring'}
                </text>
                <text x={Math.max(500, rightZ + 22)} y="331" textAnchor="start" fontSize="8.6" fill="#5E5853">
                  {lang === 'zh' ? 'Ca²⁺ 结合肌钙蛋白' : 'Ca²⁺-Troponin'}
                </text>
              </>
            )}
          </g>
        )}
      </svg>
    );
  },
);

SarcomereAnimation.displayName = 'SarcomereAnimation';
export default SarcomereAnimation;
