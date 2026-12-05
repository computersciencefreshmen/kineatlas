import React from 'react';
import type { TissueAnimationProps } from '../../types/anatomy';
import { clamp, getContractionLevel, getTensionIntensity, lerp, rotatePoint, tensionColor } from '../../utils/kinematics';

function smoothstep(edge0: number, edge1: number, x: number): number {
  const u = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return u * u * (3 - 2 * u);
}

interface CardiacCycleState {
  phaseNameEn: string;
  phaseNameZh: string;
  atrialContract: number;
  ventContract: number;
  avOpen: number;
  slOpen: number;
  conductionProgress: number; // 0..1 depolarization wave from SA node -> Purkinje
}

function getCardiacCycleState(phase: number, mode: TissueAnimationProps['mode']): CardiacCycleState {
  const rawT = ((phase % 1) + 1) % 1;
  if (mode === 'isometric') {
    const pulse = getContractionLevel(phase, 'isometric');
    return {
      phaseNameEn: 'Isovolumetric Contraction',
      phaseNameZh: '等容收缩期 (高张力闭阀)',
      atrialContract: 0.15,
      ventContract: 0.78 + (pulse - 0.42) * 2.5,
      avOpen: 0,
      slOpen: 0,
      conductionProgress: 0.55,
    };
  }

  const t = mode === 'eccentric' ? (1 - rawT + 1) % 1 : rawT;

  // Atrial kick: 0.00 -> 0.16 (peak ~0.08)
  const atrialKick =
    t < 0.18
      ? Math.sin((t / 0.18) * Math.PI)
      : t > 0.94
        ? Math.sin(((t - 0.94) / 0.24) * Math.PI) * 0.4
        : 0;

  // Ventricular contraction: rises 0.16 -> 0.46, stays high briefly, relaxes 0.50 -> 0.72
  let ventContract = 0;
  if (t >= 0.14 && t < 0.46) {
    ventContract = smoothstep(0.14, 0.44, t);
  } else if (t >= 0.46 && t < 0.54) {
    ventContract = 1 - 0.12 * smoothstep(0.46, 0.54, t);
  } else if (t >= 0.54 && t < 0.76) {
    ventContract = 0.88 * (1 - smoothstep(0.54, 0.76, t));
  }

  // AV valves (Tricuspid & Mitral): open during diastole (0.60..1.00 and 0.00..0.16), closed 0.18..0.58
  let avOpen = 0;
  if (t < 0.15) {
    avOpen = 0.9 + 0.1 * atrialKick;
  } else if (t < 0.21) {
    avOpen = 1 - smoothstep(0.15, 0.21, t);
  } else if (t >= 0.58 && t < 0.68) {
    avOpen = smoothstep(0.58, 0.68, t);
  } else if (t >= 0.68) {
    avOpen = 0.88 - 0.12 * smoothstep(0.75, 0.92, t);
  }

  // Semilunar valves (Aortic & Pulmonary): open during ejection 0.24..0.50
  let slOpen = 0;
  if (t >= 0.22 && t < 0.29) {
    slOpen = smoothstep(0.22, 0.29, t);
  } else if (t >= 0.29 && t < 0.46) {
    slOpen = 1;
  } else if (t >= 0.46 && t < 0.53) {
    slOpen = 1 - smoothstep(0.46, 0.53, t);
  }

  let phaseNameEn = 'Passive Ventricular Filling';
  let phaseNameZh = '心室被动充盈期';
  if (t < 0.16) {
    phaseNameEn = 'Atrial Kick (Late Diastole)';
    phaseNameZh = '心房收缩期 (舒张末期)';
  } else if (t < 0.24) {
    phaseNameEn = 'Isovolumetric Contraction';
    phaseNameZh = '等容收缩期';
  } else if (t < 0.5) {
    phaseNameEn = 'Ventricular Systole (Ejection)';
    phaseNameZh = '心室射血期 (螺旋收缩)';
  } else if (t < 0.6) {
    phaseNameEn = 'Isovolumetric Relaxation';
    phaseNameZh = '等容舒张期';
  }

  const conductionProgress = clamp(t / 0.48, 0, 1);

  return {
    phaseNameEn,
    phaseNameZh,
    atrialContract: clamp(atrialKick, 0, 1),
    ventContract: clamp(ventContract, 0, 1),
    avOpen: clamp(avOpen, 0, 1),
    slOpen: clamp(slOpen, 0, 1),
    conductionProgress,
  };
}

export const CardiacMyocardiumAnimation = React.forwardRef<SVGSVGElement, TissueAnimationProps>(
  ({ phase, mode, layers, lang, compact = false }, ref) => {
    const cycle = getCardiacCycleState(phase, mode);
    const tension = getTensionIntensity(phase, mode);
    const baseMyoColor = tensionColor(clamp(cycle.ventContract * 0.8 + tension * 0.25, 0, 1));

    // Flow animation offset (loops seamlessly over phase [0, 1))
    const flowDashOffset = -((phase % 1) * 96);

    // Helper to build epicardial & endocardial chamber paths at a given ventContract v in [0, 1] and atrialContract a in [0, 1]
    const buildHeartGeometry = (v: number, a: number) => {
      // Atrial contraction squeezes upper chambers slightly inward
      const raSqueeze = 7 * a;
      const laSqueeze = 6 * a;

      // LV free wall visibly thickens inward during systole; epicardial wall also pulls slightly inward & apex lifts
      const epiInward = 10 * v;
      const apexLift = 11 * v;
      const lvWallThick = lerp(17, 30, v);
      const rvWallThick = lerp(8, 13, v);
      const septumThick = lerp(16, 25, v);

      const apexX = lerp(352, 344, v);
      const apexY = 424 - apexLift;

      // Outer epicardial ventricular silhouette
      const outerVentricles = [
        `M 192 222`,
        `C 168 272, 184 348, 254 398`,
        `C 292 424, ${apexX - 18} ${apexY + 4}, ${apexX} ${apexY}`,
        `C ${apexX + 46} ${apexY - 12}, ${424 - epiInward} 348, ${414 - epiInward * 0.7} 266`,
        `C ${408 - epiInward * 0.5} 236, 396 218, 384 210`,
        `L 206 206 Z`,
      ].join(' ');

      // Right Ventricle (viewer's left) lumen
      const rvTopLeftX = 212 + rvWallThick * 0.6;
      const rvSeptumLeftX = 282 - septumThick * 0.25;
      const rvLumen = [
        `M ${rvTopLeftX.toFixed(1)} 234`,
        `C ${(196 + rvWallThick + 8 * v).toFixed(1)} 284, ${(216 + rvWallThick + 10 * v).toFixed(1)} 346, ${(272 - 6 * v).toFixed(1)} ${(374 - apexLift * 0.8).toFixed(1)}`,
        `C ${(286 - 4 * v).toFixed(1)} ${(378 - apexLift * 0.8).toFixed(1)}, ${rvSeptumLeftX.toFixed(1)} 338, ${(rvSeptumLeftX + 2).toFixed(1)} 232`,
        `C ${(276).toFixed(1)} 214, 240 214, ${rvTopLeftX.toFixed(1)} 234 Z`,
      ].join(' ');

      // Left Ventricle (viewer's right) lumen — narrows sharply as thick free wall & septum thicken inward!
      const lvSeptumRightX = 298 + septumThick * 0.55;
      const lvFreeInnerX = 408 - epiInward - lvWallThick;
      const lvLumen = [
        `M ${(lvSeptumRightX).toFixed(1)} 236`,
        `C ${(lvSeptumRightX + 4).toFixed(1)} 318, ${(322 + 6 * v).toFixed(1)} ${(382 - apexLift * 0.9).toFixed(1)}, ${(346 - 4 * v).toFixed(1)} ${(386 - apexLift).toFixed(1)}`,
        `C ${(374 - 14 * v).toFixed(1)} ${(380 - apexLift).toFixed(1)}, ${lvFreeInnerX.toFixed(1)} 330, ${(lvFreeInnerX - 2).toFixed(1)} 242`,
        `C ${(lvFreeInnerX - 10).toFixed(1)} 220, ${(lvSeptumRightX + 12).toFixed(1)} 218, ${lvSeptumRightX.toFixed(1)} 236 Z`,
      ].join(' ');

      // Right Atrium (viewer's left-top)
      const raOuter = [
        `M 192 214`,
        `C ${164 + raSqueeze} 194, ${166 + raSqueeze} 138, 206 124`,
        `C 234 114, 266 130, 278 158`,
        `L 276 212 Z`,
      ].join(' ');

      // Left Atrium (viewer's right-top)
      const laOuter = [
        `M 318 212`,
        `L 318 154`,
        `C 332 128, 368 122, 396 138`,
        `C ${416 - laSqueeze} 152, ${414 - laSqueeze} 194, 388 214 Z`,
      ].join(' ');

      return {
        outerVentricles,
        rvLumen,
        lvLumen,
        raOuter,
        laOuter,
        apexX,
        apexY,
        lvWallThick,
        epiInward,
        lvFreeInnerX,
        lvSeptumRightX,
      };
    };

    const heart = buildHeartGeometry(cycle.ventContract, cycle.atrialContract);
    const edvHeart = buildHeartGeometry(0, 0);
    const esvHeart = buildHeartGeometry(1, 0);

    // Valve leaflet angles driven by avOpen & slOpen
    // Tricuspid hinge points: (224, 222) and (268, 222)
    const tricLeftTip = rotatePoint(224, 222, 245, 222, 54 * cycle.avOpen);
    const tricRightTip = rotatePoint(268, 222, 247, 222, -54 * cycle.avOpen);

    // Mitral hinge points: (322, 222) and (366, 222)
    const mitLeftTip = rotatePoint(322, 222, 343, 222, 56 * cycle.avOpen);
    const mitRightTip = rotatePoint(366, 222, 345, 222, -56 * cycle.avOpen);

    // Pulmonary semilunar valve at RV outflow tract (268, 202 -> 296, 198)
    const pulmLeftTip = rotatePoint(268, 202, 282, 199, -58 * cycle.slOpen);
    const pulmRightTip = rotatePoint(296, 198, 282, 199, 58 * cycle.slOpen);

    // Aortic semilunar valve at LV outflow tract (304, 204 -> 332, 204)
    const aortLeftTip = rotatePoint(304, 204, 318, 203, -60 * cycle.slOpen);
    const aortRightTip = rotatePoint(332, 204, 318, 203, 60 * cycle.slOpen);

    // Helical myocardial fiber lines wrapping LV & septum
    const helicalLines: string[] = [];
    for (let i = 0; i < 6; i++) {
      const f = i / 5;
      const yTop = lerp(240, 355, f);
      const yBot = lerp(278, 396 - 10 * cycle.ventContract, f);
      const xStart = lerp(394 - heart.epiInward * 0.6, 355, f);
      const xEnd = lerp(310, 326, f * 0.7);
      helicalLines.push(
        `M ${xStart.toFixed(1)} ${yTop.toFixed(1)} Q ${((xStart + xEnd) * 0.5 + 14).toFixed(1)} ${((yTop + yBot) * 0.5 + 12).toFixed(1)} ${xEnd.toFixed(1)} ${yBot.toFixed(1)}`,
      );
    }

    const showLabels = layers.labels && !compact;

    return (
      <svg
        ref={ref}
        viewBox="0 0 600 480"
        className="w-full h-full select-none"
        role="img"
        aria-label={lang === 'zh' ? '心脏四腔心室收缩与瓣膜血流周期图' : 'Cardiac 4-chamber myocardium and valve cycle'}
      >
        <defs>
          <linearGradient id="cardiac-myo-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#D36B6B" />
            <stop offset="55%" stopColor={baseMyoColor} />
            <stop offset="100%" stopColor="#8E3131" />
          </linearGradient>
          <linearGradient id="cardiac-oxy-grad" x1="0%" y1="100%" x2="0%" y2="0%">
            <stop offset="0%" stopColor="#A63535" />
            <stop offset="55%" stopColor="#BB4D4D" />
            <stop offset="100%" stopColor="#D96B6B" />
          </linearGradient>
          <linearGradient id="cardiac-deoxy-grad" x1="0%" y1="100%" x2="0%" y2="0%">
            <stop offset="0%" stopColor="#1E4D91" />
            <stop offset="60%" stopColor="#2E66B8" />
            <stop offset="100%" stopColor="#4F86D4" />
          </linearGradient>
          <linearGradient id="cardiac-fibrous-grad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#F4ECE1" />
            <stop offset="100%" stopColor="#DFD2C0" />
          </linearGradient>
          <filter id="cardiac-shadow" x="-15%" y="-15%" width="130%" height="130%">
            <feDropShadow dx="0" dy="3" stdDeviation="3.5" floodColor="#211D1B" floodOpacity="0.14" />
          </filter>
          <marker id="cardiac-arrow-crimson" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse">
            <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#BB4D4D" />
          </marker>
          <marker id="cardiac-arrow-blue" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse">
            <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#2E66B8" />
          </marker>
          <marker id="cardiac-arrow-gold" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
            <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#D49A2A" />
          </marker>
        </defs>

        {/* Subtle Cycle Phase Banner */}
        <g transform="translate(18, 16)">
          <rect x="0" y="0" width="222" height="28" rx="14" fill="#F7F2EF" stroke="#E7E1DD" strokeWidth="1" />
          <circle
            cx="15"
            cy="14"
            r="4.5"
            fill={cycle.slOpen > 0.3 ? '#BB4D4D' : cycle.avOpen > 0.3 ? '#2E66B8' : '#C99A49'}
          />
          <text x="27" y="18" fontSize="10.5" fontWeight="700" fill="#211D1B">
            {lang === 'zh' ? cycle.phaseNameZh : cycle.phaseNameEn}
          </text>
        </g>

        {/* Great Vessels behind/above heart */}
        <g filter="url(#cardiac-shadow)">
          {/* Superior & Inferior Vena Cava (Deoxygenated Blue) */}
          <path
            d="M 192 54 L 222 54 L 224 134 L 194 136 Z"
            fill="url(#cardiac-deoxy-grad)"
            stroke="#1C4278"
            strokeWidth="1.4"
          />
          <ellipse cx="207" cy="54" rx="15" ry="4.5" fill="#1C4278" />
          <path
            d="M 192 318 L 220 318 L 222 212 L 194 212 Z"
            fill="url(#cardiac-deoxy-grad)"
            stroke="#1C4278"
            strokeWidth="1.4"
            opacity="0.88"
          />

          {/* Pulmonary Veins entering Left Atrium (Oxygenated Crimson) */}
          <path d="M 384 142 L 434 132 L 436 150 L 386 158 Z" fill="url(#cardiac-oxy-grad)" stroke="#8F2D2D" strokeWidth="1.2" />
          <path d="M 388 166 L 438 164 L 438 182 L 388 182 Z" fill="url(#cardiac-oxy-grad)" stroke="#8F2D2D" strokeWidth="1.2" />

          {/* Ascending Aorta & Aortic Arch (behind Pulmonary Trunk root, curving up & right/posterior) */}
          <path
            d="M 302 206 C 302 152, 290 104, 296 76 C 304 42, 358 40, 376 76 C 384 94, 384 114, 378 134 L 354 130 C 358 112, 356 96, 348 84 C 338 72, 322 76, 322 96 C 322 126, 334 168, 334 206 Z"
            fill="url(#cardiac-oxy-grad)"
            stroke="#8F2D2D"
            strokeWidth="1.5"
          />
          {/* Aortic arch supra-aortic branches (Brachiocephalic, L Common Carotid, L Subclavian) */}
          <path d="M 304 54 L 296 28 L 310 26 L 318 50 Z" fill="#BB4D4D" stroke="#8F2D2D" strokeWidth="1.1" />
          <path d="M 326 48 L 326 24 L 339 24 L 339 48 Z" fill="#BB4D4D" stroke="#8F2D2D" strokeWidth="1.1" />
          <path d="M 349 52 L 358 28 L 370 32 L 361 58 Z" fill="#BB4D4D" stroke="#8F2D2D" strokeWidth="1.1" />

          {/* Pulmonary Trunk arching over Aortic root & bifurcating */}
          <path
            d="M 264 204 C 266 154, 272 118, 294 102 C 314 88, 348 92, 390 100 L 386 122 C 352 114, 324 112, 308 124 C 296 134, 296 168, 298 202 Z"
            fill="url(#cardiac-deoxy-grad)"
            stroke="#1C4278"
            strokeWidth="1.5"
          />
          {/* Right pulmonary artery branch peeking left */}
          <path d="M 278 106 L 236 106 L 236 124 L 274 124 Z" fill="#2E66B8" stroke="#1C4278" strokeWidth="1.2" />
        </g>

        {/* Onion-skin EDV vs ESV chamber outlines */}
        {layers.onionSkin && (
          <g fill="none" strokeDasharray="5 4" pointerEvents="none">
            <path d={edvHeart.outerVentricles} stroke="#8E8781" strokeWidth="1.2" opacity="0.55" />
            <path d={edvHeart.lvLumen} stroke="#BB4D4D" strokeWidth="1.1" opacity="0.4" />
            <path d={esvHeart.outerVentricles} stroke="#BB4D4D" strokeWidth="1.2" opacity="0.55" />
            <path d={esvHeart.lvLumen} stroke="#2E66B8" strokeWidth="1.1" opacity="0.45" />
          </g>
        )}

        {/* Atria (RA & LA) */}
        <g filter="url(#cardiac-shadow)">
          {/* Right Atrium */}
          <path d={heart.raOuter} fill={baseMyoColor} stroke="#7A2828" strokeWidth="1.5" />
          <path
            d={`M 196 206 C ${176 + 5 * cycle.atrialContract} 190, ${178 + 5 * cycle.atrialContract} 148, 208 136 C 232 128, 256 142, 266 168 L 266 206 Z`}
            fill="#2E66B8"
            fillOpacity="0.82"
          />

          {/* Left Atrium */}
          <path d={heart.laOuter} fill={baseMyoColor} stroke="#7A2828" strokeWidth="1.5" />
          <path
            d={`M 328 206 L 328 162 C 338 140, 366 136, 388 148 C ${402 - 4 * cycle.atrialContract} 160, ${400 - 4 * cycle.atrialContract} 190, 382 206 Z`}
            fill="#BB4D4D"
            fillOpacity="0.85"
          />
        </g>

        {/* Thick Ventricular Myocardium Cutaway + Interventricular Septum */}
        <g filter="url(#cardiac-shadow)">
          <path d={heart.outerVentricles} fill="url(#cardiac-myo-grad)" stroke="#732323" strokeWidth="1.6" />
          {/* Helical myocardial fiber striations on LV wall & septum */}
          {helicalLines.map((d, idx) => (
            <path key={idx} d={d} fill="none" stroke="#6E1F1F" strokeWidth="1.3" strokeLinecap="round" opacity="0.48" />
          ))}

          {/* Right Ventricle blood cavity (Deoxygenated) */}
          <path d={heart.rvLumen} fill="#255499" stroke="#183A6E" strokeWidth="1.3" />
          {/* Left Ventricle blood cavity (Oxygenated) */}
          <path d={heart.lvLumen} fill="#A33333" stroke="#6E1D1D" strokeWidth="1.3" />

          {/* Papillary muscles inside RV & LV */}
          <path d="M 244 352 L 250 318 L 258 354 Z" fill={baseMyoColor} opacity="0.85" />
          <path d={`M ${(heart.lvFreeInnerX - 18).toFixed(1)} 348 L ${(heart.lvFreeInnerX - 24).toFixed(1)} 312 L ${(heart.lvFreeInnerX - 8).toFixed(1)} 344 Z`} fill={baseMyoColor} opacity="0.9" />
        </g>

        {/* Animated Oxygenated (#BB4D4D) vs Deoxygenated (#2E66B8) Blood Flow Streams */}
        <g fill="none" strokeLinecap="round">
          {/* Deoxygenated: SVC -> RA -> Tricuspid -> RV */}
          <path
            d="M 208 60 L 208 162 C 208 192, 236 206, 246 254 C 252 282, 252 308, 258 320"
            stroke="#7CB0F5"
            strokeWidth="3.5"
            strokeDasharray="10 14"
            strokeDashoffset={flowDashOffset}
            opacity={0.28 + 0.68 * cycle.avOpen}
          />
          {/* Deoxygenated: RV -> Pulmonary Valve -> Pulmonary Trunk */}
          <path
            d="M 268 310 C 274 268, 280 218, 282 178 C 284 134, 294 112, 332 108 L 384 112"
            stroke="#7CB0F5"
            strokeWidth="3.8"
            strokeDasharray="10 14"
            strokeDashoffset={flowDashOffset * 1.15}
            opacity={0.2 + 0.8 * cycle.slOpen}
          />
          {/* Oxygenated: Pulmonary Veins -> LA -> Mitral -> LV */}
          <path
            d="M 430 146 L 366 164 C 344 176, 344 214, 344 264 C 344 300, 346 328, 346 340"
            stroke="#FF9E9E"
            strokeWidth="3.5"
            strokeDasharray="10 14"
            strokeDashoffset={flowDashOffset}
            opacity={0.28 + 0.68 * cycle.avOpen}
          />
          {/* Oxygenated: LV -> Aortic Valve -> Aortic Arch */}
          <path
            d="M 334 328 C 328 272, 318 222, 316 172 C 314 114, 306 66, 336 62 C 358 60, 368 84, 366 124"
            stroke="#FF9E9E"
            strokeWidth="4"
            strokeDasharray="10 14"
            strokeDashoffset={flowDashOffset * 1.2}
            opacity={0.2 + 0.8 * cycle.slOpen}
          />
        </g>

        {/* Chordae Tendineae & 4 Animated Heart Valves */}
        <g>
          {/* Chordae tendineae */}
          <line x1={tricLeftTip.x} y1={tricLeftTip.y} x2="250" y2="318" stroke="#F4ECE1" strokeWidth="0.9" opacity="0.75" />
          <line x1={tricRightTip.x} y1={tricRightTip.y} x2="250" y2="318" stroke="#F4ECE1" strokeWidth="0.9" opacity="0.75" />
          <line x1={mitLeftTip.x} y1={mitLeftTip.y} x2={heart.lvFreeInnerX - 24} y2="312" stroke="#F4ECE1" strokeWidth="0.9" opacity="0.75" />
          <line x1={mitRightTip.x} y1={mitRightTip.y} x2={heart.lvFreeInnerX - 24} y2="312" stroke="#F4ECE1" strokeWidth="0.9" opacity="0.75" />

          {/* Tricuspid AV Valve */}
          <line x1="224" y1="222" x2={tricLeftTip.x} y2={tricLeftTip.y} stroke="#FAF5ED" strokeWidth="3.8" strokeLinecap="round" />
          <line x1="268" y1="222" x2={tricRightTip.x} y2={tricRightTip.y} stroke="#FAF5ED" strokeWidth="3.8" strokeLinecap="round" />

          {/* Mitral (Bicuspid) AV Valve */}
          <line x1="322" y1="222" x2={mitLeftTip.x} y2={mitLeftTip.y} stroke="#FAF5ED" strokeWidth="4" strokeLinecap="round" />
          <line x1="366" y1="222" x2={mitRightTip.x} y2={mitRightTip.y} stroke="#FAF5ED" strokeWidth="4" strokeLinecap="round" />

          {/* Pulmonary Semilunar Valve */}
          <line x1="268" y1="202" x2={pulmLeftTip.x} y2={pulmLeftTip.y} stroke="#FAF5ED" strokeWidth="3.6" strokeLinecap="round" />
          <line x1="296" y1="198" x2={pulmRightTip.x} y2={pulmRightTip.y} stroke="#FAF5ED" strokeWidth="3.6" strokeLinecap="round" />

          {/* Aortic Semilunar Valve */}
          <line x1="304" y1="204" x2={aortLeftTip.x} y2={aortLeftTip.y} stroke="#FAF5ED" strokeWidth="3.8" strokeLinecap="round" />
          <line x1="332" y1="204" x2={aortRightTip.x} y2={aortRightTip.y} stroke="#FAF5ED" strokeWidth="3.8" strokeLinecap="round" />
        </g>

        {/* Origin & Insertion: Fibrous Cardiac Skeleton (Annulus fibrosus rings) */}
        {layers.originInsertion && (
          <g>
            {/* Fibrous rings around Tricuspid, Mitral, Pulmonary, Aortic valves */}
            <ellipse cx="246" cy="222" rx="25" ry="5" fill="none" stroke="#2E66B8" strokeWidth="2.6" />
            <ellipse cx="344" cy="222" rx="25" ry="5" fill="none" stroke="#2E66B8" strokeWidth="2.6" />
            <ellipse cx="282" cy="200" rx="16" ry="4" fill="none" stroke="#2E8B57" strokeWidth="2.4" />
            <ellipse cx="318" cy="204" rx="16" ry="4" fill="none" stroke="#2E8B57" strokeWidth="2.4" />
            {/* Central fibrous body (trigonum fibrosum) */}
            <circle cx="296" cy="214" r="5" fill="#2E8B57" stroke="#FFFFFF" strokeWidth="1.2" />
            <circle cx="222" cy="222" r="3.5" fill="#2E66B8" stroke="#FFFFFF" strokeWidth="1" />
            <circle cx="368" cy="222" r="3.5" fill="#2E66B8" stroke="#FFFFFF" strokeWidth="1" />
          </g>
        )}

        {/* Force & Ejection Vectors */}
        {layers.vectors && (
          <g>
            {/* Helical inward squeeze vectors on LV free wall & septum */}
            <path
              d={`M ${422 - heart.epiInward * 0.6} 296 Q ${408 - heart.epiInward * 0.6} 310 ${392 - heart.epiInward * 0.8} 312`}
              fill="none"
              stroke="#BB4D4D"
              strokeWidth="2.4"
              markerEnd="url(#cardiac-arrow-crimson)"
              opacity={0.45 + 0.55 * cycle.ventContract}
            />
            <path
              d={`M ${414 - heart.epiInward * 0.6} 352 Q ${398 - heart.epiInward * 0.6} 362 ${380 - heart.epiInward * 0.8} 358`}
              fill="none"
              stroke="#BB4D4D"
              strokeWidth="2.4"
              markerEnd="url(#cardiac-arrow-crimson)"
              opacity={0.45 + 0.55 * cycle.ventContract}
            />
            {/* Apex upward torsional lift vector */}
            <line
              x1={heart.apexX}
              y1={heart.apexY + 14}
              x2={heart.apexX - 10}
              y2={heart.apexY - 12}
              stroke="#BB4D4D"
              strokeWidth="2.3"
              markerEnd="url(#cardiac-arrow-crimson)"
              opacity={0.4 + 0.6 * cycle.ventContract}
            />
            {/* Outflow ejection vectors during systole */}
            {cycle.slOpen > 0.2 && (
              <>
                <line
                  x1="316"
                  y1="146"
                  x2="318"
                  y2="108"
                  stroke="#BB4D4D"
                  strokeWidth="2.5"
                  markerEnd="url(#cardiac-arrow-crimson)"
                  opacity={cycle.slOpen}
                />
                <line
                  x1="284"
                  y1="158"
                  x2="294"
                  y2="122"
                  stroke="#2E66B8"
                  strokeWidth="2.4"
                  markerEnd="url(#cardiac-arrow-blue)"
                  opacity={cycle.slOpen}
                />
              </>
            )}
          </g>
        )}

        {/* Deep Layer: Electrical Conduction System (SA Node -> AV Node -> Bundle of His -> Purkinje) */}
        {layers.deepLayer && (
          <g>
            {/* SA Node */}
            <circle
              cx="196"
              cy="144"
              r="7"
              fill="#F5C451"
              stroke="#B57B14"
              strokeWidth="1.5"
              opacity={0.55 + 0.45 * (1 - cycle.conductionProgress)}
            />
            {/* Internodal tracts */}
            <path
              d="M 202 146 Q 238 156 270 198"
              fill="none"
              stroke="#E5A93B"
              strokeWidth="2.2"
              strokeDasharray="4 3"
            />
            {/* AV Node */}
            <circle
              cx="272"
              cy="202"
              r="5.5"
              fill="#F5C451"
              stroke="#B57B14"
              strokeWidth="1.4"
            />
            {/* Bundle of His */}
            <line x1="274" y1="206" x2="292" y2="232" stroke="#E5A93B" strokeWidth="3" strokeLinecap="round" />
            {/* Right Bundle Branch -> Purkinje */}
            <path
              d={`M 290 232 C 284 282, 276 346, 250 368 C 228 362, 206 320, 204 268`}
              fill="none"
              stroke="#F5C451"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            {/* Left Bundle Branch -> Purkinje */}
            <path
              d={`M 294 232 C 304 284, 316 352, ${heart.apexX - 6} ${heart.apexY - 22} C ${heart.lvFreeInnerX - 2} 364, ${heart.lvFreeInnerX + 6} 312, ${heart.lvFreeInnerX} 252`}
              fill="none"
              stroke="#F5C451"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
            {/* Traveling electrical depolarization spark */}
            {cycle.conductionProgress < 0.3 ? (
              <circle
                cx={lerp(196, 272, cycle.conductionProgress / 0.3)}
                cy={lerp(144, 202, cycle.conductionProgress / 0.3)}
                r="4.5"
                fill="#FFE07D"
                stroke="#B57B14"
                strokeWidth="1.2"
              />
            ) : (
              <>
                <circle
                  cx={lerp(292, heart.apexX - 8, (cycle.conductionProgress - 0.3) / 0.7)}
                  cy={lerp(232, heart.apexY - 24, (cycle.conductionProgress - 0.3) / 0.7)}
                  r="4.8"
                  fill="#FFE07D"
                  stroke="#B57B14"
                  strokeWidth="1.2"
                />
                <circle
                  cx={lerp(290, 232, (cycle.conductionProgress - 0.3) / 0.7)}
                  cy={lerp(232, 356, (cycle.conductionProgress - 0.3) / 0.7)}
                  r="4.2"
                  fill="#FFE07D"
                  stroke="#B57B14"
                  strokeWidth="1.2"
                />
              </>
            )}
          </g>
        )}

        {/* Simplified Form: 2-Pump Pressure-Chamber Schematic */}
        {layers.simplifiedForm && (
          <g transform="translate(466, 240)">
            <rect
              x="0"
              y="0"
              width="120"
              height="168"
              rx="10"
              fill="#FFFFFF"
              fillOpacity="0.94"
              stroke="#D8D0C8"
              strokeWidth="1.2"
            />
            <text x="60" y="18" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#211D1B">
              {lang === 'zh' ? '双泵压力模型' : 'DUAL-PUMP MODEL'}
            </text>

            {/* Right Pump (Blue, Low pressure 25 mmHg) */}
            <rect x="14" y="34" width="38" height="78" rx="6" fill="#EFF4FB" stroke="#2E66B8" strokeWidth="1.4" />
            <rect
              x="16"
              y={lerp(46, 68, cycle.ventContract)}
              width="34"
              height={lerp(64, 42, cycle.ventContract)}
              rx="4"
              fill="#2E66B8"
              fillOpacity="0.72"
            />
            <text x="33" y="128" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#2E66B8">
              {lang === 'zh' ? '右泵 (肺)' : 'RV Pump'}
            </text>
            <text x="33" y="140" textAnchor="middle" fontSize="8.5" fontFamily="JetBrains Mono, monospace" fill="#5E5853">
              {`${Math.round(lerp(6, 25, cycle.ventContract))} mmHg`}
            </text>

            {/* Left Pump (Crimson, High pressure 120 mmHg) */}
            <rect x="68" y="34" width="38" height="78" rx="6" fill="#FBF0F0" stroke="#BB4D4D" strokeWidth="1.8" />
            <rect
              x="70"
              y={lerp(44, 72, cycle.ventContract)}
              width="34"
              height={lerp(66, 38, cycle.ventContract)}
              rx="4"
              fill="#BB4D4D"
              fillOpacity="0.82"
            />
            <text x="87" y="128" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#BB4D4D">
              {lang === 'zh' ? '左泵 (体)' : 'LV Pump'}
            </text>
            <text x="87" y="140" textAnchor="middle" fontSize="8.5" fontFamily="JetBrains Mono, monospace" fill="#5E5853">
              {`${Math.round(lerp(12, 120, cycle.ventContract))} mmHg`}
            </text>
            <text x="60" y="156" textAnchor="middle" fontSize="8" fill="#5E5853">
              {lang === 'zh' ? '左心室壁厚 ≈ 右心室3×' : 'LV Wall ≈ 3× RV'}
            </text>
          </g>
        )}

        {/* Bilingual + Latin Anatomical Labels */}
        {showLabels && (
          <g fontSize="10.5" fontWeight="600" fill="#211D1B">
            {/* Aorta */}
            <line x1="340" y1="68" x2="432" y2="54" stroke="#BB4D4D" strokeWidth="1" />
            <text x="438" y="51" textAnchor="start" fill="#BB4D4D">
              {lang === 'zh' ? '主动脉弓' : 'Aortic Arch'}
            </text>
            <text x="438" y="63" textAnchor="start" fontSize="9" fontStyle="italic" fill="#5E5853">
              Arcus aortae
            </text>

            {/* Pulmonary Trunk */}
            <line x1="276" y1="106" x2="152" y2="90" stroke="#2E66B8" strokeWidth="1" />
            <text x="146" y="87" textAnchor="end" fill="#2E66B8">
              {lang === 'zh' ? '肺动脉干' : 'Pulmonary Trunk'}
            </text>
            <text x="146" y="99" textAnchor="end" fontSize="9" fontStyle="italic" fill="#5E5853">
              Truncus pulmonalis
            </text>

            {/* Right Atrium */}
            <line x1="184" y1="170" x2="122" y2="162" stroke="#8E8781" strokeWidth="1" />
            <text x="116" y="159" textAnchor="end">
              {lang === 'zh' ? '右心房' : 'Right Atrium'}
            </text>
            <text x="116" y="171" textAnchor="end" fontSize="9" fontStyle="italic" fill="#5E5853">
              Atrium dextrum
            </text>

            {/* Left Atrium */}
            <line x1="392" y1="174" x2="466" y2="166" stroke="#8E8781" strokeWidth="1" />
            <text x="472" y="163" textAnchor="start">
              {lang === 'zh' ? '左心房' : 'Left Atrium'}
            </text>
            <text x="472" y="175" textAnchor="start" fontSize="9" fontStyle="italic" fill="#5E5853">
              Atrium sinistrum
            </text>

            {/* Tricuspid Valve */}
            <line x1="224" y1="224" x2="132" y2="238" stroke="#8E8781" strokeWidth="1" />
            <text x="126" y="235" textAnchor="end">
              {lang === 'zh' ? '三尖瓣' : 'Tricuspid Valve'}
            </text>
            <text x="126" y="247" textAnchor="end" fontSize="9" fontStyle="italic" fill="#5E5853">
              Valva tricuspidalis
            </text>

            {/* Mitral Valve */}
            <line x1="366" y1="224" x2="466" y2="216" stroke="#8E8781" strokeWidth="1" />
            <text x="472" y="213" textAnchor="start">
              {lang === 'zh' ? '二尖瓣' : 'Mitral Valve'}
            </text>
            <text x="472" y="225" textAnchor="start" fontSize="9" fontStyle="italic" fill="#5E5853">
              Valva mitralis
            </text>

            {/* Right Ventricle */}
            <line x1="224" y1="316" x2="132" y2="322" stroke="#2E66B8" strokeWidth="1" />
            <text x="126" y="319" textAnchor="end" fill="#2E66B8">
              {lang === 'zh' ? '右心室' : 'Right Ventricle'}
            </text>
            <text x="126" y="331" textAnchor="end" fontSize="9" fontStyle="italic" fill="#5E5853">
              Ventriculus dexter
            </text>

            {/* Interventricular Septum */}
            <line x1="292" y1="358" x2="210" y2="432" stroke="#8E8781" strokeWidth="1" />
            <text x="204" y="430" textAnchor="end">
              {lang === 'zh' ? '室间隔' : 'Interventricular Septum'}
            </text>
            <text x="204" y="442" textAnchor="end" fontSize="9" fontStyle="italic" fill="#5E5853">
              Septum interventriculare
            </text>

            {/* Left Ventricle Free Wall */}
            <line x1={396 - heart.epiInward * 0.5} y1="342" x2="452" y2="424" stroke="#BB4D4D" strokeWidth="1" />
            <text x="458" y="421" textAnchor="start" fill="#BB4D4D">
              {lang === 'zh' ? '左心室壁 (螺旋心肌)' : 'LV Myocardium'}
            </text>
            <text x="458" y="433" textAnchor="start" fontSize="9" fontStyle="italic" fill="#5E5853">
              Ventriculus sinister
            </text>

            {layers.deepLayer && (
              <>
                <line x1="196" y1="144" x2="148" y2="122" stroke="#B57B14" strokeWidth="1" />
                <text x="142" y="120" textAnchor="end" fill="#9E6E12">
                  {lang === 'zh' ? '窦房结 / 浦肯野纤维' : 'SA Node / Purkinje'}
                </text>
              </>
            )}
          </g>
        )}
      </svg>
    );
  },
);

CardiacMyocardiumAnimation.displayName = 'CardiacMyocardiumAnimation';
export default CardiacMyocardiumAnimation;
