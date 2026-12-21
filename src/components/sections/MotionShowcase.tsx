import { useRef } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { TISSUE_MAP } from '../../data/tissues';
import { useSectionAmbientPhase } from '../../hooks/useAmbientPhase';
import type { Lang, LayerState, TissueId } from '../../types/anatomy';
import { TissueStageRenderer } from '../animations/TissueStageRenderer';

interface MotionShowcaseProps {
  lang: Lang;
  phase?: number;
  onOpenStudio: (id?: TissueId) => void;
}

const SHOWCASE_ITEMS: Array<{
  id: TissueId;
  captionEn: string;
  captionZh: string;
  layers: LayerState;
}> = [
  {
    id: 'biceps-brachii',
    captionEn:
      'Short & long heads anchor to the scapula, bulging along the humerus to flex the elbow and supinate the forearm.',
    captionZh:
      '长短双头起自肩胛骨，随肘关节屈曲沿肱骨隆起，同时带动前臂产生强力旋后扭矩。',
    layers: {
      originInsertion: true,
      vectors: true,
      onionSkin: true,
      simplifiedForm: false,
      deepLayer: false,
      labels: true,
    },
  },
  {
    id: 'diaphragm',
    captionEn:
      'Dome-shaped inspiratory piston flattens downward against central tendon tension, expanding thoracic negative pressure.',
    captionZh:
      '穹顶状呼吸活塞向中心腱下沉展平，直接扩大胸腔容积并形成吸气负压梯度。',
    layers: {
      originInsertion: true,
      vectors: true,
      onionSkin: false,
      simplifiedForm: false,
      deepLayer: false,
      labels: true,
    },
  },
  {
    id: 'sarcomere',
    captionEn:
      'Myosin cross-bridges ratchet actin filaments inward toward the M-line, narrowing the H-zone without changing filament length.',
    captionZh:
      '肌球蛋白横桥牵引肌动蛋白向 M 线滑行，在不缩短蛋白丝自身长度的情况下收窄 H 带。',
    layers: {
      originInsertion: true,
      vectors: true,
      onionSkin: false,
      simplifiedForm: false,
      deepLayer: true,
      labels: true,
    },
  },
];

export function MotionShowcase({ lang, phase: propPhase, onOpenStudio }: MotionShowcaseProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const localPhase = useSectionAmbientPhase(sectionRef, 0.24);
  const phase = propPhase ?? localPhase;

  return (
    <section
      ref={sectionRef}
      id="showcase"
      className="border-b border-[#E7E1DD] bg-white py-12 sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#BB4D4D]">
            {lang === 'zh' ? '跨尺度实时运动标本' : 'MULTI-SCALE MOTION PLATES'}
          </span>
          <h2 className="mt-2.5 text-3xl font-extrabold tracking-tight text-[#211D1B] sm:text-4xl">
            {lang === 'zh' ? (
              <>
                要理解人体运动，
                <em className="font-serif font-medium italic text-[#BB4D4D]">
                  必须先看见它如何运动。
                </em>
              </>
            ) : (
              <>
                To understand movement,{' '}
                <em className="font-serif font-medium italic text-[#BB4D4D]">
                  you have to see it move.
                </em>
              </>
            )}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#5E5853] sm:text-base">
            {lang === 'zh'
              ? '从宏观骨骼肌杠杆，到胸腔内脏呼吸泵，再到微米级肌节滑行——所有动力学模型在同一相位引擎下实时联动。'
              : 'From macroscopic skeletal levers to visceral respiratory domes and micron-scale sarcomeres—every anatomical system runs live on the same phase-synchronized kinematics engine.'}
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 sm:mt-10 md:grid-cols-3">
          {SHOWCASE_ITEMS.map((item) => {
            const spec = TISSUE_MAP[item.id];
            const metricVal = spec ? spec.telemetry.metricValue(phase, 'concentric') : '—';
            const metricLbl = spec ? spec.telemetry.metricLabel[lang] : '';

            return (
              <article
                key={item.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-[#E7E1DD] bg-[#F8F7F6] transition-all duration-200 hover:border-[#BB4D4D]/45 hover:shadow-[0_14px_34px_rgba(33,29,27,0.08)]"
              >
                <div className="flex items-center justify-between gap-2 border-b border-[#E7E1DD] bg-white px-4 py-3">
                  <div className="min-w-0">
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#6E6761]">
                      {spec?.tissueTypeLabel[lang] ?? item.id}
                    </span>
                    <h3 className="truncate text-base font-bold text-[#211D1B]">
                      {spec?.name[lang] ?? item.id}
                    </h3>
                  </div>
                  <span className="shrink-0 rounded-md bg-[#F8F7F6] px-2 py-1 font-mono text-[11px] font-semibold tabular-nums text-[#BB4D4D]">
                    {metricVal}
                  </span>
                </div>

                {/* Square Live Animated Stage */}
                <div className="aspect-square w-full bg-white p-3">
                  <div className="flex h-full w-full items-center justify-center overflow-hidden rounded-xl border border-[#E7E1DD] bg-[#FFFFFF]">
                    <TissueStageRenderer
                      tissueId={item.id}
                      phase={phase}
                      mode="concentric"
                      layers={item.layers}
                      lang={lang}
                      compact
                    />
                  </div>
                </div>

                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <p className="font-serif text-xs italic text-[#6E6761]">
                      {spec?.latinName ?? ''} · {metricLbl}
                    </p>
                    <p className="mt-2 text-xs leading-relaxed text-[#5E5853] sm:text-[13px]">
                      {lang === 'zh' ? item.captionZh : item.captionEn}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenStudio(item.id)}
                    className="mt-4 inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl border border-[#E7E1DD] bg-white px-3.5 py-2 text-xs font-semibold text-[#211D1B] transition-colors group-hover:border-[#BB4D4D] group-hover:bg-[#BB4D4D] group-hover:text-white"
                  >
                    <span>
                      {lang === 'zh' ? '在工作室中精查' : 'Open in Studio'}
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
