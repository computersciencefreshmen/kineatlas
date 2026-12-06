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
    126,
    Math.max(title.length, (sub?.length ?? 0) * 0.88) * (lang === 'zh' ? 12.2 : 6.5) + 18,
  );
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
      <text x={rectX + 8} y={box.y + (sub ? 13.5 : 15)} fontSize={10.2} fontWeight={700} fill="#211D1B">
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

const HUMERUS_LEN = 166;
const GLENOID_CENTER: Point2D = { x: 274, y: 192 };

function buildCuffPose(contraction: number) {
  // Glenohumeral abduction 5° -> 95°
  const abdDeg = lerp(5, 95, contraction);
  // Subtle inferior humeral head glide/depression (~3.5 px down) countering superior deltoid shear
  const headDepression = Math.sin(contraction * Math.PI) * 3.5 + contraction * 2.0;
  const humeralHead: Point2D = {
    x: GLENOID_CENTER.x + 18,
    y: GLENOID_CENTER.y + headDepression,
  };

  // Screen rotation of humerus: 90° = hanging down (0° abd), 0° = horizontal (90° abd), -5° = 95° abd
  const humerusScreenDeg = 90 - abdDeg;
  const rotHum = (dx: number, dy: number) =>
    rotatePoint(humeralHead.x, humeralHead.y, humeralHead.x + dx, humeralHead.y + dy, humerusScreenDeg);

  const elbow = rotHum(HUMERUS_LEN, 0);
  const forearmEnd = rotHum(HUMERUS_LEN + 52, -16);
  // Greater tubercle (superior-lateral) & Lesser tubercle (anterior-medial)
  const gtSuperior = rotHum(5, -20);
  const gtMiddle = rotHum(13, -17);
  const gtInferior = rotHum(21, -13);
  const lesserTubercle = rotHum(12, 16);
  const deltoidTub = rotHum(82, -9);

  // Scapular landmarks (slight scapular upward tilt above 30°)
  const scapTilt = contraction > 0.25 ? -(contraction - 0.25) * 18 : 0;
  const rotScap = (p: Point2D) => rotatePoint(220, 200, p.x, p.y, scapTilt);

  const acromionTip = rotScap({ x: 298, y: 146 });
  const acromionArch = rotScap({ x: 274, y: 148 });
  const coracoidTip = rotScap({ x: 266, y: 162 });
  const supraOrigin = rotScap({ x: 186, y: 150 });
  const infraOrigin = rotScap({ x: 180, y: 222 });
  const teresMinorOrigin = rotScap({ x: 222, y: 254 });
  const subscapOrigin = rotScap({ x: 204, y: 202 });
  const subacromialCenter = {
    x: lerp(acromionArch.x, humeralHead.x, 0.52),
    y: lerp(acromionArch.y, humeralHead.y - 16, 0.5),
  };

  return {
    abdDeg,
    headDepression,
    humeralHead,
    humerusScreenDeg,
    elbow,
    forearmEnd,
    gtSuperior,
    gtMiddle,
    gtInferior,
    lesserTubercle,
    deltoidTub,
    acromionTip,
    acromionArch,
    coracoidTip,
    supraOrigin,
    infraOrigin,
    teresMinorOrigin,
    subscapOrigin,
    subacromialCenter,
  };
}

export const RotatorCuffAnimation = React.forwardRef<SVGSVGElement, TissueAnimationProps>(
  function RotatorCuffAnimation({ phase, mode, layers, lang, compact = false }, ref) {
    const uid = React.useId().replace(/:/g, '');
    const contraction = getContractionLevel(phase, mode);
    const tension = getTensionIntensity(phase, mode);
    const showLabels = layers.labels && !compact;

    const pose = buildCuffPose(contraction);
    const ghostLow = buildCuffPose(0);
    const ghostHigh = buildCuffPose(1);

    // 0-15° initiation peak for Supraspinatus; steady depression & ER torque for Infra/Teres/Subscap
    const isInitiation = pose.abdDeg <= 22;
    const supraTension =
      mode === 'isometric'
        ? 0.88
        : isInitiation
          ? lerp(0.76, 0.98, clamp(contraction / 0.2, 0, 1))
          : lerp(0.95, 0.65, (contraction - 0.2) / 0.8);
    const infraTension = 0.35 + tension * 0.62;
    const teresTension = 0.32 + tension * 0.58;
    const subscapTension = 0.28 + tension * 0.65;

    const supraColor = tensionColor(supraTension);
    const infraColor = tensionColor(infraTension);
    const teresColor = tensionColor(teresTension);
    const subscapColor = tensionColor(subscapTension);

    // Muscle paths
    const supraTendonMid = lerpPoint(pose.supraOrigin, pose.gtSuperior, 0.62);
    const supraPath = muscleBellyPath(pose.supraOrigin, supraTendonMid, 0.24 + supraTension * 0.4, 17, -4);
    const supraFascicles = fascicleLines(pose.supraOrigin, supraTendonMid, 0.24 + supraTension * 0.4, 16, 3, -4);

    const infraTendonMid = lerpPoint(pose.infraOrigin, pose.gtMiddle, 0.68);
    const infraPath = muscleBellyPath(pose.infraOrigin, infraTendonMid, 0.2 + infraTension * 0.42, 24, 6);
    const infraFascicles = fascicleLines(pose.infraOrigin, infraTendonMid, 0.2 + infraTension * 0.42, 22, 4, 6);

    const teresTendonMid = lerpPoint(pose.teresMinorOrigin, pose.gtInferior, 0.66);
    const teresPath = muscleBellyPath(pose.teresMinorOrigin, teresTendonMid, 0.2 + teresTension * 0.38, 13, 4);

    const subscapTendonMid = lerpPoint(pose.subscapOrigin, pose.lesserTubercle, 0.68);
    const subscapPath = muscleBellyPath(pose.subscapOrigin, subscapTendonMid, 0.22 + subscapTension * 0.42, 22, 8);
    const subscapFascicles = fascicleLines(pose.subscapOrigin, subscapTendonMid, 0.22 + subscapTension * 0.42, 20, 4, 8);

    // Subacromial clearance metric (mm)
    const clearanceMm = lerp(10.4, 8.6, Math.sin(contraction * Math.PI) * 0.75 + contraction * 0.25);

    // Simplified Form: Force Polygon vectors from humeral head center
    const fOrigin = pose.humeralHead;
    const fDeltoidEnd = { x: fOrigin.x + 14, y: fOrigin.y - 54 }; // Upward shear
    const fCuffEnd = { x: fOrigin.x - 42, y: fOrigin.y + 38 }; // Inferior-medial depression
    const fResultantEnd = {
      x: fOrigin.x + (fDeltoidEnd.x - fOrigin.x) + (fCuffEnd.x - fOrigin.x),
      y: fOrigin.y + (fDeltoidEnd.y - fOrigin.y) + (fCuffEnd.y - fOrigin.y),
    }; // Net medial compression directly into glenoid!

    return (
      <svg
        ref={ref}
        viewBox="0 0 600 480"
        className="w-full h-full select-none"
        fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
        role="img"
        aria-label={
          lang === 'zh'
            ? '肩袖肌群四肌协同与肩峰下防撞击动画'
            : 'Rotator cuff 4-muscle synergy and humeral head depression animation'
        }
      >
        <defs>
          <linearGradient id={`${uid}-bone-grad`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ECE8E1" />
            <stop offset="65%" stopColor="#DFDAD3" />
            <stop offset="100%" stopColor="#CEC6BC" />
          </linearGradient>
          <linearGradient id={`${uid}-tendon-grad`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#F6F0E6" />
            <stop offset="100%" stopColor="#DECFA8" />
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

        {/* Status Pill */}
        <g transform="translate(18, 18)">
          <rect width={250} height={26} rx={13} fill="#FFFFFF" fillOpacity={0.92} stroke="#E4DDD6" />
          <text x={12} y={17} fontSize={10.2} fontWeight={700} fill="#4A433E" className="tabular-nums">
            {lang === 'zh'
              ? `外展 ${Math.round(pose.abdDeg)}° · 肩峰下间隙 ${clearanceMm.toFixed(1)}mm`
              : `Abduction ${Math.round(pose.abdDeg)}° · Space ${clearanceMm.toFixed(1)}mm`}
          </text>
        </g>

        {/* ONION SKIN: Low (5°) & High (95°) Humeral Poses */}
        {layers.onionSkin && (
          <g pointerEvents="none" opacity={0.18}>
            {[ghostLow, ghostHigh].map((gp, idx) => (
              <g key={idx}>
                <line
                  x1={gp.humeralHead.x}
                  y1={gp.humeralHead.y}
                  x2={gp.elbow.x}
                  y2={gp.elbow.y}
                  stroke="#9A9188"
                  strokeWidth={18}
                  strokeLinecap="round"
                />
                <line
                  x1={gp.elbow.x}
                  y1={gp.elbow.y}
                  x2={gp.forearmEnd.x}
                  y2={gp.forearmEnd.y}
                  stroke="#BEB6AC"
                  strokeWidth={11}
                  strokeLinecap="round"
                />
              </g>
            ))}
            <path
              d={`M ${ghostLow.elbow.x.toFixed(1)} ${ghostLow.elbow.y.toFixed(1)} A ${HUMERUS_LEN} ${HUMERUS_LEN} 0 0 0 ${ghostHigh.elbow.x.toFixed(1)} ${ghostHigh.elbow.y.toFixed(1)}`}
              fill="none"
              stroke="#9A9188"
              strokeWidth={1.8}
              strokeDasharray="4 4"
            />
          </g>
        )}

        {/* ANTERIOR DEEP CUFF: Subscapularis (Costal Fossa -> Lesser Tubercle) */}
        <g id={`${uid}-subscapularis`} opacity={layers.deepLayer ? 0.96 : 0.44}>
          <path d={subscapPath} fill={subscapColor} stroke="#5E2020" strokeWidth={1.3} strokeDasharray={layers.deepLayer ? undefined : '4 2'} />
          {subscapFascicles.map((d, i) => (
            <path key={`sub-${i}`} d={d} fill="none" stroke="#FFDADA" strokeWidth={1} opacity={0.62} />
          ))}
          <line
            x1={subscapTendonMid.x}
            y1={subscapTendonMid.y}
            x2={pose.lesserTubercle.x}
            y2={pose.lesserTubercle.y}
            stroke={`url(#${uid}-tendon-grad)`}
            strokeWidth={6}
            strokeLinecap="round"
          />
        </g>

        {/* OSTEOLOGY: Scapula Blade, Spine, Acromion (fades in deepLayer), Coracoid & Humerus */}
        <g id={`${uid}-skeleton`}>
          {/* Scapula Body */}
          <path
            d="M 164 134 C 194 130, 242 146, 272 174 C 276 196, 266 218, 248 238 L 178 308 C 160 278, 152 182, 164 134 Z"
            fill={`url(#${uid}-bone-grad)`}
            fillOpacity={layers.deepLayer ? 0.45 : 0.92}
            stroke="#4A433E"
            strokeWidth={1.65}
            strokeLinejoin="round"
          />
          {/* Coracoid Process */}
          <path
            d={`M 254 166 Q 262 154 ${pose.coracoidTip.x.toFixed(1)} ${pose.coracoidTip.y.toFixed(1)} Q 258 176 248 176 Z`}
            fill="#EAE4DC"
            stroke="#4A433E"
            strokeWidth={1.4}
          />
          {/* Glenoid Socket Rim */}
          <path
            d="M 271 174 C 280 184, 280 202, 268 212"
            fill="none"
            stroke="#9D9388"
            strokeWidth={4.5}
            strokeLinecap="round"
          />

          {/* Humerus & Forearm */}
          <g transform={`rotate(${pose.humerusScreenDeg.toFixed(2)}, ${pose.humeralHead.x}, ${pose.humeralHead.y})`}>
            <path
              d={`M ${pose.humeralHead.x - 14} ${pose.humeralHead.y - 16}
                  C ${pose.humeralHead.x - 2} ${pose.humeralHead.y - 24}, ${pose.humeralHead.x + 18} ${pose.humeralHead.y - 21}, ${pose.humeralHead.x + 22} ${pose.humeralHead.y - 9}
                  L ${pose.humeralHead.x + HUMERUS_LEN - 12} ${pose.humeralHead.y - 9}
                  C ${pose.humeralHead.x + HUMERUS_LEN + 4} ${pose.humeralHead.y - 14}, ${pose.humeralHead.x + HUMERUS_LEN + 10} ${pose.humeralHead.y - 2}, ${pose.humeralHead.x + HUMERUS_LEN + 8} ${pose.humeralHead.y + 8}
                  C ${pose.humeralHead.x + HUMERUS_LEN + 5} ${pose.humeralHead.y + 15}, ${pose.humeralHead.x + HUMERUS_LEN - 6} ${pose.humeralHead.y + 13}, ${pose.humeralHead.x + HUMERUS_LEN - 12} ${pose.humeralHead.y + 10}
                  L ${pose.humeralHead.x + 20} ${pose.humeralHead.y + 13}
                  C ${pose.humeralHead.x + 2} ${pose.humeralHead.y + 20}, ${pose.humeralHead.x - 16} ${pose.humeralHead.y + 10}, ${pose.humeralHead.x - 14} ${pose.humeralHead.y - 16} Z`}
              fill={`url(#${uid}-bone-grad)`}
              stroke="#4A433E"
              strokeWidth={1.75}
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

          {/* Scapular Spine & Acromion Roof (faded in deepLayer to expose subacromial space & bursa) */}
          <g opacity={layers.deepLayer ? 0.25 : 0.96}>
            <path
              d={`M 164 176 C 204 162, 246 146, ${pose.acromionArch.x.toFixed(1)} ${pose.acromionArch.y.toFixed(1)} C 292 140, 306 144, ${pose.acromionTip.x.toFixed(1)} ${(pose.acromionTip.y + 6).toFixed(1)} C 294 156, 276 156, 254 158 C 226 164, 192 178, 166 186 Z`}
              fill="#EFEAE2"
              stroke="#4A433E"
              strokeWidth={1.6}
              strokeLinejoin="round"
            />
          </g>
        </g>

        {/* SUBACROMIAL SPACE, BURSA & CORACOACROMIAL ARCH */}
        <g id={`${uid}-subacromial`}>
          {/* Coracoacromial Ligament Arch */}
          <path
            d={`M ${pose.coracoidTip.x.toFixed(1)} ${pose.coracoidTip.y.toFixed(1)} Q ${(pose.coracoidTip.x + 14).toFixed(1)} ${(pose.coracoidTip.y - 16).toFixed(1)} ${pose.acromionTip.x.toFixed(1)} ${pose.acromionTip.y.toFixed(1)}`}
            fill="none"
            stroke="#C99A49"
            strokeWidth={layers.deepLayer ? 4.2 : 2.2}
            strokeLinecap="round"
            opacity={layers.deepLayer ? 0.95 : 0.55}
          />
          {/* Subacromial Bursa Compression Cushion */}
          <ellipse
            cx={pose.subacromialCenter.x}
            cy={pose.subacromialCenter.y}
            rx={16}
            ry={6.5}
            fill={layers.deepLayer ? '#FFE8C2' : '#E7F0FA'}
            fillOpacity={layers.deepLayer ? 0.92 : 0.65}
            stroke={layers.deepLayer ? '#BB4D4D' : '#2E66B8'}
            strokeWidth={layers.deepLayer ? 1.8 : 1.1}
            strokeDasharray={layers.deepLayer ? '3 2' : undefined}
          />
          {layers.deepLayer && (
            <g transform="translate(18, 50)">
              <rect width={246} height={24} rx={12} fill="#FFF8EB" stroke="#C99A49" strokeWidth={1.1} />
              <text x={11} y={15.5} fontSize={9.6} fontWeight={700} fill="#8F6B18">
                {lang === 'zh'
                  ? '深层：肩峰下滑囊 + 喙肩弓撞击预警区'
                  : 'Deep: Subacromial Bursa & Coracoacromial Arch'}
              </text>
            </g>
          )}
        </g>

        {/* POSTERIOR/SUPERIOR ROTATOR CUFF MUSCLES: Supraspinatus, Infraspinatus, Teres Minor */}
        <g id={`${uid}-cuff-muscles`}>
          {/* Supraspinatus */}
          <path d={supraPath} fill={supraColor} stroke="#6E2323" strokeWidth={1.4} />
          {supraFascicles.map((d, i) => (
            <path key={`sup-f-${i}`} d={d} fill="none" stroke="#F8D8D8" strokeWidth={1} opacity={0.68} />
          ))}
          <path
            d={`M ${supraTendonMid.x.toFixed(1)} ${supraTendonMid.y.toFixed(1)} Q ${pose.subacromialCenter.x.toFixed(1)} ${(pose.subacromialCenter.y + 4).toFixed(1)} ${pose.gtSuperior.x.toFixed(1)} ${pose.gtSuperior.y.toFixed(1)}`}
            fill="none"
            stroke={`url(#${uid}-tendon-grad)`}
            strokeWidth={6.5}
            strokeLinecap="round"
          />
          <path
            d={`M ${supraTendonMid.x.toFixed(1)} ${supraTendonMid.y.toFixed(1)} Q ${pose.subacromialCenter.x.toFixed(1)} ${(pose.subacromialCenter.y + 4).toFixed(1)} ${pose.gtSuperior.x.toFixed(1)} ${pose.gtSuperior.y.toFixed(1)}`}
            fill="none"
            stroke="#9B8D7B"
            strokeWidth={1.2}
            strokeLinecap="round"
          />

          {/* Infraspinatus */}
          <path d={infraPath} fill={infraColor} stroke="#6E2323" strokeWidth={1.4} />
          {infraFascicles.map((d, i) => (
            <path key={`inf-f-${i}`} d={d} fill="none" stroke="#F8D8D8" strokeWidth={1} opacity={0.65} />
          ))}
          <line
            x1={infraTendonMid.x}
            y1={infraTendonMid.y}
            x2={pose.gtMiddle.x}
            y2={pose.gtMiddle.y}
            stroke={`url(#${uid}-tendon-grad)`}
            strokeWidth={6}
            strokeLinecap="round"
          />

          {/* Teres Minor */}
          <path d={teresPath} fill={teresColor} stroke="#6E2323" strokeWidth={1.3} />
          <line
            x1={teresTendonMid.x}
            y1={teresTendonMid.y}
            x2={pose.gtInferior.x}
            y2={pose.gtInferior.y}
            stroke={`url(#${uid}-tendon-grad)`}
            strokeWidth={5}
            strokeLinecap="round"
          />
        </g>

        {/* GHOSTED SUPERFICIAL DELTOID CONTEXT (fades further in deepLayer) */}
        <g id={`${uid}-deltoid-ghost`} opacity={layers.deepLayer ? 0.1 : 0.24} pointerEvents="none">
          <path
            d={`M ${pose.acromionTip.x.toFixed(1)} ${pose.acromionTip.y.toFixed(1)}
                Q ${(pose.humeralHead.x + 42).toFixed(1)} ${(pose.humeralHead.y - 12).toFixed(1)} ${pose.deltoidTub.x.toFixed(1)} ${pose.deltoidTub.y.toFixed(1)}
                Q ${(pose.humeralHead.x + 12).toFixed(1)} ${(pose.humeralHead.y + 18).toFixed(1)} ${pose.acromionArch.x.toFixed(1)} ${pose.acromionArch.y.toFixed(1)} Z`}
            fill="#BB4D4D"
            stroke="#8B3232"
            strokeWidth={1.2}
            strokeDasharray="4 3"
          />
        </g>

        {/* ORIGIN & INSERTION MARKERS */}
        {layers.originInsertion && (
          <g pointerEvents="none">
            {/* Origins (#2E66B8) */}
            <circle cx={pose.supraOrigin.x} cy={pose.supraOrigin.y} r={5} fill="#2E66B8" stroke="#FFFFFF" strokeWidth={1.5} />
            <circle cx={pose.infraOrigin.x} cy={pose.infraOrigin.y} r={5.2} fill="#2E66B8" stroke="#FFFFFF" strokeWidth={1.5} />
            <circle cx={pose.teresMinorOrigin.x} cy={pose.teresMinorOrigin.y} r={4.6} fill="#2E66B8" stroke="#FFFFFF" strokeWidth={1.4} />
            <circle cx={pose.subscapOrigin.x} cy={pose.subscapOrigin.y} r={4.8} fill="#2E66B8" stroke="#FFFFFF" strokeWidth={1.4} />

            {/* Insertions (#2E8B57) */}
            <circle cx={pose.gtSuperior.x} cy={pose.gtSuperior.y} r={4.8} fill="#2E8B57" stroke="#FFFFFF" strokeWidth={1.4} />
            <circle cx={pose.gtMiddle.x} cy={pose.gtMiddle.y} r={4.8} fill="#2E8B57" stroke="#FFFFFF" strokeWidth={1.4} />
            <circle cx={pose.gtInferior.x} cy={pose.gtInferior.y} r={4.6} fill="#2E8B57" stroke="#FFFFFF" strokeWidth={1.4} />
            <circle cx={pose.lesserTubercle.x} cy={pose.lesserTubercle.y} r={4.8} fill="#2E8B57" stroke="#FFFFFF" strokeWidth={1.4} />
          </g>
        )}

        {/* FORCE VECTORS: Deltoid Upward Shear vs. Rotator Cuff Depression & Compression */}
        {layers.vectors && (
          <g pointerEvents="none">
            {/* Deltoid upward shear (dashed ochre/crimson warning vector) */}
            <line
              x1={pose.humeralHead.x + 8}
              y1={pose.humeralHead.y}
              x2={pose.humeralHead.x + 14}
              y2={pose.humeralHead.y - 46}
              stroke="#C99A49"
              strokeWidth={2.4}
              strokeDasharray="4 2"
              markerEnd={`url(#${uid}-arrow-ochre)`}
            />
            {/* Cuff inferior-medial depression vector */}
            <line
              x1={pose.humeralHead.x + 8}
              y1={pose.humeralHead.y + 6}
              x2={pose.humeralHead.x - 24}
              y2={pose.humeralHead.y + 42}
              stroke="#2E8B57"
              strokeWidth={2.9}
              markerEnd={`url(#${uid}-arrow-green)`}
            />
            {/* Supraspinatus medial compression */}
            <line
              x1={pose.gtSuperior.x}
              y1={pose.gtSuperior.y}
              x2={pose.supraOrigin.x + 42}
              y2={pose.supraOrigin.y + 6}
              stroke="#BB4D4D"
              strokeWidth={2.5}
              markerEnd={`url(#${uid}-arrow-red)`}
            />
            {/* Infraspinatus / Teres Minor posterior-inferior glide */}
            <line
              x1={pose.gtMiddle.x}
              y1={pose.gtMiddle.y}
              x2={pose.infraOrigin.x + 44}
              y2={pose.infraOrigin.y - 4}
              stroke="#2E66B8"
              strokeWidth={2.3}
              markerEnd={`url(#${uid}-arrow-blue)`}
            />
          </g>
        )}

        {/* SIMPLIFIED FORM: Ball-in-Glenoid Centering Target + Resultant Force Polygon */}
        {layers.simplifiedForm && (
          <g pointerEvents="none">
            {/* Centering Target (Glenoid Socket Bullseye) */}
            <circle cx={GLENOID_CENTER.x} cy={GLENOID_CENTER.y} r={24} fill="none" stroke="#211D1B" strokeWidth={1.8} strokeDasharray="3 3" />
            <circle cx={GLENOID_CENTER.x} cy={GLENOID_CENTER.y} r={14} fill="#2E8B57" fillOpacity={0.14} stroke="#2E8B57" strokeWidth={1.6} />
            <circle cx={pose.humeralHead.x} cy={pose.humeralHead.y} r={6} fill="#BB4D4D" stroke="#FFFFFF" strokeWidth={1.6} />

            {/* Resultant Force Polygon */}
            <polygon
              points={`${fOrigin.x.toFixed(1)},${fOrigin.y.toFixed(1)} ${fDeltoidEnd.x.toFixed(1)},${fDeltoidEnd.y.toFixed(1)} ${fResultantEnd.x.toFixed(1)},${fResultantEnd.y.toFixed(1)} ${fCuffEnd.x.toFixed(1)},${fCuffEnd.y.toFixed(1)}`}
              fill="#2E8B57"
              fillOpacity={0.12}
              stroke="#4A433E"
              strokeWidth={1.3}
              strokeDasharray="3 2"
            />
            <line x1={fOrigin.x} y1={fOrigin.y} x2={fDeltoidEnd.x} y2={fDeltoidEnd.y} stroke="#C99A49" strokeWidth={2.4} markerEnd={`url(#${uid}-arrow-ochre)`} />
            <line x1={fOrigin.x} y1={fOrigin.y} x2={fCuffEnd.x} y2={fCuffEnd.y} stroke="#2E8B57" strokeWidth={2.5} markerEnd={`url(#${uid}-arrow-green)`} />
            <line x1={fOrigin.x} y1={fOrigin.y} x2={fResultantEnd.x} y2={fResultantEnd.y} stroke="#2E66B8" strokeWidth={3} markerEnd={`url(#${uid}-arrow-blue)`} />

            {showLabels && (
              <g transform="translate(18, 422)">
                <rect width={276} height={38} rx={8} fill="#1F1B18" fillOpacity={0.9} />
                <text x={11} y={16} fontSize={9.8} fontWeight={700} fill="#F6F1E9">
                  {lang === 'zh' ? '球窝对位靶心 + 合力平行四边形' : 'BALL-IN-GLENOID TARGET · FORCE POLYGON'}
                </text>
                <text x={11} y={30} fontSize={8.8} fill="#C99A49">
                  {lang === 'zh'
                    ? '肩袖下压向量 + 三角肌上剪力 = 合力居中压入关节盂'
                    : 'F_deltoid (up) + F_cuff (down-in) = Glenoid Centering'}
                </text>
              </g>
            )}
          </g>
        )}

        {/* BILINGUAL CALLOUT LABELS */}
        {showLabels && (
          <g>
            <Callout
              target={pose.supraOrigin}
              box={{ x: 18, y: 92 }}
              en="Supraspinatus"
              zh="冈上肌 (启动 0°–15° 外展)"
              subEn="Initiates abduction · compresses head"
              subZh="冈上窝 → 大结节上部"
              lang={lang}
              align="left"
              accent="#BB4D4D"
            />
            <Callout
              target={pose.infraOrigin}
              box={{ x: 18, y: 226 }}
              en="Infraspinatus & Teres Minor"
              zh="冈下肌 & 小圆肌 (外旋+下压)"
              subEn="External rotation & posterior glide"
              subZh="冈下窝/外缘 → 大结节中下部"
              lang={lang}
              align="left"
              accent="#2E66B8"
            />
            <Callout
              target={pose.subscapOrigin}
              box={{ x: 18, y: 312 }}
              en="Subscapularis (Anterior)"
              zh="肩胛下肌 (前侧内旋居中)"
              subEn="Internal rotation · lesser tubercle"
              subZh="肩胛下窝 → 肱骨小结节"
              lang={lang}
              align="left"
              accent="#BB4D4D"
            />
            <Callout
              target={pose.subacromialCenter}
              box={{ x: 382, y: 42 }}
              en="Subacromial Space"
              zh="肩峰下间隙 (防撞击区)"
              subEn="Preserved by cuff depression"
              subZh="下压肱骨头避免肩峰下撞击"
              lang={lang}
              align="left"
              accent="#C99A49"
            />
            <Callout
              target={{ x: pose.humeralHead.x - 6, y: pose.humeralHead.y + 24 }}
              box={{ x: 382, y: 336 }}
              en="Cuff Depression vs. Shear"
              zh="肩袖下压 vs. 三角肌上剪切"
              subEn="Counters upward humeral migration"
              subZh="合力将肱骨头稳定压入关节盂"
              lang={lang}
              align="left"
              accent="#2E8B57"
            />
            {layers.deepLayer && (
              <Callout
                target={pose.coracoidTip}
                box={{ x: 382, y: 112 }}
                en="Bursa & Coracoacromial Arch"
                zh="肩峰下滑囊 & 喙肩弓"
                subEn="Primary impingement zone"
                subZh="60°–120° 痛弧挤压高发区"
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

RotatorCuffAnimation.displayName = 'RotatorCuffAnimation';
