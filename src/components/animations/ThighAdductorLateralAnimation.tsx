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

export const ThighAdductorLateralAnimation = React.forwardRef<SVGSVGElement, TissueAnimationProps>(
  ({ phase, mode, layers, lang, compact = false }, ref) => {
    const contraction = getContractionLevel(phase, mode);
    const tension = getTensionIntensity(phase, mode);
    const showLabels = layers.labels && !compact;

    // Hip Adduction sweep: +16° abducted -> -4° adducted across coronal plane around right hip center
    const abductionDeg = lerp(16, -4, contraction);
    const rotDeg = abductionDeg; // positive SVG rotation tilts distal femur leftward/laterally

    const hipPivot = { x: 266, y: 122 };
    const asis = { x: 224, y: 80 };
    const supPubicRamus = { x: 344, y: 124 };
    const pubicBody = { x: 364, y: 132 };
    const infPubicRamus = { x: 372, y: 150 };
    const ischiopubicPost = { x: 376, y: 158 };

    const legPt = (x0: number, y0: number) => rotatePoint(hipPivot.x, hipPivot.y, x0, y0, rotDeg);

    const greaterTroch = legPt(236, 134);
    const pectinealLine = legPt(286, 178);
    const adductorLongusIns = legPt(290, 232);
    const adductorTubercle = legPt(314, 300);
    const latFemEpicondyle = legPt(266, 306);
    const gerdysTubercle = legPt(268, 344);
    const pesAnserinus = legPt(314, 362);

    // Ghost extreme pose
    const ghostRot = contraction > 0.5 ? 16 : -4;
    const ghostPt = (x0: number, y0: number) => rotatePoint(hipPivot.x, hipPivot.y, x0, y0, ghostRot);
    const ghostKnee = ghostPt(290, 316);
    const ghostAnkle = ghostPt(292, 434);

    // Muscle Fill Colors
    const adductorFill = tensionColor(tension);
    const latTension = mode === 'isometric' ? 0.85 : lerp(0.88, 0.42, contraction);
    const tflFill = tensionColor(latTension);
    const superficialOpacity = layers.deepLayer ? 0.4 : 0.94;

    // Lateral Chain: TFL -> Iliotibial Band (ITB) -> Gerdy's Tubercle
    const tflEnd = {
      x: lerp(asis.x, gerdysTubercle.x, 0.44) - 10,
      y: lerp(asis.y, gerdysTubercle.y, 0.44),
    };
    const tflPath = muscleBellyPath(asis, tflEnd, latTension * 0.7, 17, -6);
    const tflFascicles = fascicleLines(asis, tflEnd, latTension * 0.7, 15, 3, -6);

    // Medial Fan: Pectineus, Adductor Longus, Gracilis, Deep Adductor Magnus
    const pectineusPath = muscleBellyPath(supPubicRamus, pectinealLine, contraction * 0.85, 13, -3);
    const addLongusPath = muscleBellyPath(pubicBody, adductorLongusIns, contraction, 17, 2);
    const addLongusFascicles = fascicleLines(pubicBody, adductorLongusIns, contraction, 15, 3, 2);

    const gracilisBellyEnd = {
      x: lerp(infPubicRamus.x, pesAnserinus.x, 0.72) + 10,
      y: lerp(infPubicRamus.y, pesAnserinus.y, 0.72),
    };
    const gracilisPath = muscleBellyPath(infPubicRamus, gracilisBellyEnd, contraction, 13, 8);
    const gracilisFascicles = fascicleLines(infPubicRamus, gracilisBellyEnd, contraction, 11, 3, 8);

    const addMagnusPath = muscleBellyPath(ischiopubicPost, adductorTubercle, contraction * 0.9, 25, 4);

    return (
      <svg
        ref={ref}
        viewBox="0 0 600 480"
        className="w-full h-full select-none"
        role="img"
        aria-label={
          lang === 'zh'
            ? '大腿内外侧平衡直视图：内侧内收肌群与外侧阔筋膜张肌/髂胫束'
            : 'Anterior coronal view of thigh adductors and lateral TFL/iliotibial band stabilizers'
        }
      >
        <defs>
          <linearGradient id="add-bone-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f8f4ee" />
            <stop offset="60%" stopColor="#ede4d7" />
            <stop offset="100%" stopColor="#dcd0bf" />
          </linearGradient>
          <linearGradient id="add-deep-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#a33f3f" />
            <stop offset="100%" stopColor="#772929" />
          </linearGradient>
          <marker id="add-arrow-crimson" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#bb4d4d" />
          </marker>
          <marker id="add-arrow-blue" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#2e66b8" />
          </marker>
          <marker id="add-arrow-ochre" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#c99a49" />
          </marker>
        </defs>

        {/* Top Orientation Badges & View Status Pill */}
        <g pointerEvents="none">
          <rect x="16" y="14" width="122" height="22" rx="11" fill="#F8F7F6" stroke="#E4DDD6" />
          <text x="77" y="28.5" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#5E5853">
            {lang === 'zh' ? '外侧 · LATERAL' : 'LATERAL (TFL/ITB)'}
          </text>

          <rect x="196" y="14" width="208" height="22" rx="11" fill="#FFFFFF" stroke="#E4DDD6" />
          <text x="300" y="28.5" textAnchor="middle" fontSize="10" fontWeight="700" fill="#211D1B">
            {lang === 'zh'
              ? `内外侧平衡 · ${abductionDeg > 0 ? `外展 ${Math.round(abductionDeg)}°` : `内收 ${Math.round(Math.abs(abductionDeg))}°`}`
              : `Coronal Balance · ${abductionDeg > 0 ? `Abd ${Math.round(abductionDeg)}°` : `Add ${Math.round(Math.abs(abductionDeg))}°`}`}
          </text>

          <rect x="462" y="14" width="122" height="22" rx="11" fill="#F8F7F6" stroke="#E4DDD6" />
          <text x="523" y="28.5" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#5E5853">
            {lang === 'zh' ? '内侧 · MEDIAL' : 'MEDIAL (ADDUCTORS)'}
          </text>
        </g>

        {/* ONION SKIN */}
        {layers.onionSkin && (
          <g opacity="0.2" pointerEvents="none">
            <line x1={hipPivot.x} y1={hipPivot.y} x2={ghostKnee.x} y2={ghostKnee.y} stroke="#8e8781" strokeWidth="18" strokeLinecap="round" strokeDasharray="5 4" />
            <line x1={ghostKnee.x} y1={ghostKnee.y} x2={ghostAnkle.x} y2={ghostAnkle.y} stroke="#8e8781" strokeWidth="15" strokeLinecap="round" strokeDasharray="5 4" />
          </g>
        )}

        {/* OSTEOLOGY: Pelvis + Rotating Right Lower Limb */}
        <g id="add-pelvis">
          <path
            d="M 218 72 C 254 46, 304 54, 330 82 C 344 102, 376 116, 382 138 C 384 158, 360 166, 338 148 C 316 128, 294 114, 274 120 C 248 124, 218 98, 218 72 Z"
            fill="url(#add-bone-grad)"
            stroke="#5e5853"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          {/* Pubic Symphysis Edge Highlight */}
          <line x1="382" y1="126" x2="380" y2="158" stroke="#cfc4b4" strokeWidth="3.5" strokeLinecap="round" />
        </g>

        <g transform={`rotate(${rotDeg}, ${hipPivot.x}, ${hipPivot.y})`}>
          {/* Femoral Head, Neck, Greater Trochanter & Shaft */}
          <circle cx={hipPivot.x} cy={hipPivot.y} r="14" fill="url(#add-bone-grad)" stroke="#5e5853" strokeWidth="1.5" />
          <path
            d="M 254 118 L 234 126 C 226 130, 228 144, 238 148 L 264 154 L 274 300 C 266 314, 276 324, 290 320 Q 296 312 302 320 C 316 324, 326 314, 316 298 L 296 144 Z"
            fill="url(#add-bone-grad)"
            stroke="#5e5853"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          {/* Tibia */}
          <path
            d="M 268 326 L 320 326 L 312 440 L 278 440 Z"
            fill="url(#add-bone-grad)"
            stroke="#5e5853"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          {/* Lateral Fibula */}
          <path
            d="M 250 342 C 254 334, 264 334, 264 344 L 262 438 L 250 438 Z"
            fill="#eae0d2"
            stroke="#5e5853"
            strokeWidth="1.45"
            strokeLinejoin="round"
          />
        </g>

        {/* DEEP LAYER: Adductor Magnus + Obturator Nerve + ITB Lateral Epicondyle Friction Zone */}
        <g opacity={layers.deepLayer ? 1 : 0.52}>
          <path d={addMagnusPath} fill="url(#add-deep-grad)" stroke="#5b1e1e" strokeWidth={layers.deepLayer ? 1.5 : 1} />
          {layers.deepLayer && (
            <g pointerEvents="none">
              <path d={`M 342 134 Q 326 196 ${(adductorLongusIns.x + 12).toFixed(1)} ${(adductorLongusIns.y + 18).toFixed(1)}`} fill="none" stroke="#e2b44f" strokeWidth="3.2" strokeDasharray="5 3" strokeLinecap="round" />
              <circle cx={latFemEpicondyle.x} cy={latFemEpicondyle.y} r="10" fill="#F6D38A" fillOpacity="0.45" stroke="#C99A49" strokeWidth="1.8" strokeDasharray="3 2" />
            </g>
          )}
        </g>

        {/* SUPERFICIAL MEDIAL ADDUCTORS: Pectineus, Adductor Longus, Gracilis */}
        <g id="add-medial" opacity={superficialOpacity}>
          <path d={pectineusPath} fill={adductorFill} stroke="#6d2929" strokeWidth="1.2" />
          <path d={addLongusPath} fill={adductorFill} stroke="#6d2929" strokeWidth="1.3" />
          {addLongusFascicles.map((d, i) => (
            <path key={`al-${i}`} d={d} fill="none" stroke="#ffd5d5" strokeWidth="0.95" strokeOpacity="0.5" />
          ))}

          {/* Gracilis Belly + Long Strap Tendon to Pes Anserinus */}
          <path d={gracilisPath} fill="#c35151" stroke="#6d2929" strokeWidth="1.2" />
          {gracilisFascicles.map((d, i) => (
            <path key={`gr-${i}`} d={d} fill="none" stroke="#ffd5d5" strokeWidth="0.95" strokeOpacity="0.48" />
          ))}
          <path
            d={`M ${gracilisBellyEnd.x.toFixed(1)} ${gracilisBellyEnd.y.toFixed(1)} Q ${(pesAnserinus.x + 12).toFixed(1)} ${(pesAnserinus.y - 26).toFixed(1)} ${pesAnserinus.x.toFixed(1)} ${pesAnserinus.y.toFixed(1)}`}
            fill="none"
            stroke="#f3eadb"
            strokeWidth="4.4"
            strokeLinecap="round"
          />
        </g>

        {/* LATERAL STABILIZER: Tensor Fasciae Latae (TFL) + Iliotibial Band (ITB) */}
        <g id="add-lateral">
          {/* ITB Fascial Band descending over greater trochanter & lateral epicondyle to Gerdy's tubercle */}
          <path
            d={`M ${tflEnd.x.toFixed(1)} ${tflEnd.y.toFixed(1)} Q ${(greaterTroch.x - 10).toFixed(1)} ${(latFemEpicondyle.y - 60).toFixed(1)} ${gerdysTubercle.x.toFixed(1)} ${gerdysTubercle.y.toFixed(1)}`}
            fill="none"
            stroke="#e9dec9"
            strokeWidth="8.5"
            strokeLinecap="round"
          />
          <path
            d={`M ${tflEnd.x.toFixed(1)} ${tflEnd.y.toFixed(1)} Q ${(greaterTroch.x - 10).toFixed(1)} ${(latFemEpicondyle.y - 60).toFixed(1)} ${gerdysTubercle.x.toFixed(1)} ${gerdysTubercle.y.toFixed(1)}`}
            fill="none"
            stroke="#c99a49"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          {/* TFL Belly */}
          <path d={tflPath} fill={tflFill} stroke="#6d2929" strokeWidth="1.25" />
          {tflFascicles.map((d, i) => (
            <path key={`tfl-${i}`} d={d} fill="none" stroke="#ffd5d5" strokeWidth="0.95" strokeOpacity="0.52" />
          ))}
        </g>

        {/* ORIGIN & INSERTION MARKERS */}
        {layers.originInsertion && (
          <g pointerEvents="none">
            {/* Lateral ASIS Origin -> Gerdy's Tubercle Insertion */}
            <circle cx={asis.x} cy={asis.y} r="5.6" fill="#2e66b8" stroke="#ffffff" strokeWidth="1.7" />
            <circle cx={gerdysTubercle.x} cy={gerdysTubercle.y} r="5.8" fill="#2e8b57" stroke="#ffffff" strokeWidth="1.7" />

            {/* Medial Pubic Origins -> Femur & Pes Anserinus Insertions */}
            <circle cx={supPubicRamus.x} cy={supPubicRamus.y} r="4.6" fill="#2e66b8" stroke="#ffffff" strokeWidth="1.4" />
            <circle cx={pubicBody.x} cy={pubicBody.y} r="5.2" fill="#2e66b8" stroke="#ffffff" strokeWidth="1.6" />
            <circle cx={infPubicRamus.x} cy={infPubicRamus.y} r="5" fill="#2e66b8" stroke="#ffffff" strokeWidth="1.5" />

            <circle cx={adductorLongusIns.x} cy={adductorLongusIns.y} r="4.8" fill="#2e8b57" stroke="#ffffff" strokeWidth="1.5" />
            <circle cx={adductorTubercle.x} cy={adductorTubercle.y} r="5" fill="#2e8b57" stroke="#ffffff" strokeWidth="1.5" />
            <circle cx={pesAnserinus.x} cy={pesAnserinus.y} r="5.6" fill="#2e8b57" stroke="#ffffff" strokeWidth="1.7" />
          </g>
        )}

        {/* FORCE VECTORS */}
        {layers.vectors && (
          <g pointerEvents="none">
            {/* Medial Adductor Pull Vector */}
            <line x1={adductorLongusIns.x} y1={adductorLongusIns.y} x2={adductorLongusIns.x + 36} y2={adductorLongusIns.y - 44} stroke="#bb4d4d" strokeWidth="2.8" markerEnd="url(#add-arrow-crimson)" />
            {/* Lateral ITB Tension Vector */}
            <line x1={gerdysTubercle.x} y1={gerdysTubercle.y} x2={gerdysTubercle.x - 10} y2={gerdysTubercle.y - 52} stroke="#c99a49" strokeWidth="2.8" markerEnd="url(#add-arrow-ochre)" />
            {/* Gracilis / Pes Anserinus Vector */}
            <line x1={pesAnserinus.x} y1={pesAnserinus.y} x2={pesAnserinus.x + 14} y2={pesAnserinus.y - 48} stroke="#2e66b8" strokeWidth="2.4" markerEnd="url(#add-arrow-blue)" />
          </g>
        )}

        {/* SIMPLIFIED FORM */}
        {layers.simplifiedForm && (
          <g pointerEvents="none">
            <polyline
              points={`${asis.x},${asis.y} ${gerdysTubercle.x},${gerdysTubercle.y} ${pesAnserinus.x},${pesAnserinus.y} ${pubicBody.x},${pubicBody.y}`}
              fill="#C99A49"
              fillOpacity="0.08"
              stroke="#211D1B"
              strokeWidth="1.8"
              strokeDasharray="4 3"
            />
            <rect x="164" y="430" width="272" height="30" rx="8" fill="#1F1B18" fillOpacity="0.9" />
            <text x="300" y="449" textAnchor="middle" fontSize="9.8" fontWeight="700" fill="#F6F1E9">
              {lang === 'zh'
                ? '内外侧「剪刀缰绳」平衡：髂胫束 vs 内收肌'
                : 'Medial-Lateral Rein Balance: ITB vs Adductors'}
            </text>
          </g>
        )}

        {/* NON-OVERLAPPING BILINGUAL LABELS */}
        {showLabels && (
          <g fontSize="10.2" fontWeight="600" fill="#211d1b" pointerEvents="none">
            {/* Left Side: Lateral Chain */}
            <line x1={asis.x - 4} y1={asis.y} x2="188" y2="86" stroke="#2e66b8" strokeWidth="1" />
            <rect x="16" y="68" width="172" height="36" rx="6" fill="#ffffff" fillOpacity="0.95" stroke="#2e66b8" />
            <circle cx="26" cy="80" r="3.2" fill="#2e66b8" />
            <text x="34" y="84">{lang === 'zh' ? '阔筋膜张肌 · 髂前上棘(起)' : 'TFL · ASIS (Origin)'}</text>
            <text x="24" y="97" fontSize="9.2" fill="#5e5853">{lang === 'zh' ? '起自髂前上棘外缘移行髂胫束' : 'Merges into Iliotibial Band'}</text>

            <line x1={greaterTroch.x - 12} y1="224" x2="188" y2="210" stroke="#c99a49" strokeWidth="1.1" />
            <rect x="16" y="192" width="172" height="36" rx="6" fill="#fffdf8" fillOpacity="0.96" stroke="#c99a49" />
            <text x="24" y="207" fill="#8f6b18">{lang === 'zh' ? '髂胫束 (ITB 外侧筋膜带)' : 'Iliotibial Band (ITB)'}</text>
            <text x="24" y="221" fontSize="9.2" fill="#5e5853">{lang === 'zh' ? '经股骨外上髁，跑步膝摩擦区' : 'Crosses Lat. Femoral Epicondyle'}</text>

            <line x1={gerdysTubercle.x - 4} y1={gerdysTubercle.y} x2="188" y2="342" stroke="#2e8b57" strokeWidth="1" />
            <rect x="16" y="324" width="172" height="36" rx="6" fill="#ffffff" fillOpacity="0.95" stroke="#2e8b57" />
            <circle cx="26" cy="336" r="3.2" fill="#2e8b57" />
            <text x="34" y="340">{lang === 'zh' ? 'Gerdy 结节 (外侧止点)' : "Gerdy's Tubercle (ITB I.)"}</text>
            <text x="24" y="353" fontSize="9.2" fill="#5e5853">{lang === 'zh' ? '止: 胫骨外侧髁前方' : 'I: Anterolateral Prox. Tibia'}</text>

            {/* Right Side: Medial Adductor Chain */}
            <line x1={pubicBody.x + 4} y1={pubicBody.y} x2="412" y2="96" stroke="#2e66b8" strokeWidth="1" />
            <rect x="412" y="78" width="172" height="36" rx="6" fill="#ffffff" fillOpacity="0.95" stroke="#2e66b8" />
            <circle cx="422" cy="90" r="3.2" fill="#2e66b8" />
            <text x="430" y="94">{lang === 'zh' ? '耻骨体与下支 (共同起点)' : 'Pubic Body & Ramus (O)'}</text>
            <text x="420" y="107" fontSize="9.2" fill="#5e5853">{lang === 'zh' ? '耻骨肌 / 长收肌 / 大收 / 股薄起点' : 'Adductor Fan & Gracilis Origins'}</text>

            <line x1="336" y1="184" x2="412" y2="180" stroke="#8e8781" strokeWidth="1" />
            <rect x="412" y="162" width="172" height="36" rx="6" fill="#ffffff" fillOpacity="0.95" stroke="#e7e1dd" />
            <text x="420" y="177" fill="#bb4d4d">{lang === 'zh' ? '耻骨肌 · 长收肌 · 大收肌' : 'Pectineus · Add. Longus/Magnus'}</text>
            <text x="420" y="191" fontSize="9.2" fill="#5e5853">{lang === 'zh' ? '止: 股骨粗线内侧唇及收肌结节' : 'I: Linea Aspera & Add. Tubercle'}</text>

            <line x1={gracilisBellyEnd.x + 2} y1={gracilisBellyEnd.y} x2="412" y2="262" stroke="#8e8781" strokeWidth="1" />
            <rect x="412" y="244" width="172" height="36" rx="6" fill="#ffffff" fillOpacity="0.95" stroke="#e7e1dd" />
            <text x="420" y="259" fill="#bb4d4d">{lang === 'zh' ? '股薄肌 (跨髋膝双关节)' : 'Gracilis (Bi-articular)'}</text>
            <text x="420" y="273" fontSize="9.2" fill="#5e5853">{lang === 'zh' ? '内侧细长表浅带状肌' : 'Slender Medial Strap'}</text>

            <line x1={pesAnserinus.x + 4} y1={pesAnserinus.y} x2="412" y2="352" stroke="#2e8b57" strokeWidth="1" />
            <rect x="412" y="334" width="172" height="36" rx="6" fill="#ffffff" fillOpacity="0.95" stroke="#2e8b57" />
            <circle cx="422" cy="346" r="3.2" fill="#2e8b57" />
            <text x="430" y="350">{lang === 'zh' ? '鹅足 (股薄肌止点)' : 'Pes Anserinus (Gracilis I.)'}</text>
            <text x="420" y="363" fontSize="9.2" fill="#5e5853">{lang === 'zh' ? '止: 胫骨近端内侧面' : 'I: Prox. Anteromedial Tibia'}</text>

            {layers.deepLayer && (
              <g>
                <line x1="336" y1="202" x2="188" y2="404" stroke="#c99a49" strokeWidth="1" />
                <rect x="16" y="386" width="172" height="36" rx="6" fill="#fffdf8" fillOpacity="0.96" stroke="#c99a49" />
                <text x="24" y="401" fill="#8f6b18">{lang === 'zh' ? '闭孔神经 · 收肌管裂孔' : 'Obturator N. & Add. Hiatus'}</text>
                <text x="24" y="415" fontSize="9.2" fill="#5e5853">{lang === 'zh' ? '外上髁高亮 = ITB摩擦痛点' : 'Gold Ring = ITB Friction Zone'}</text>
              </g>
            )}
          </g>
        )}
      </svg>
    );
  },
);

ThighAdductorLateralAnimation.displayName = 'ThighAdductorLateralAnimation';
