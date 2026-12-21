import { useRef } from 'react';
import { ArrowDown, ArrowRight } from 'lucide-react';
import { useSectionAmbientPhase } from '../../hooks/useAmbientPhase';
import type { Lang, LayerState, TissueId } from '../../types/anatomy';
import { TissueStageRenderer } from '../animations/TissueStageRenderer';

interface MechanicsToMotionProps {
  lang: Lang;
  phase?: number;
  onOpenStudio: (id?: TissueId) => void;
}

interface ComparisonCardSpec {
  id: TissueId;
  badgeEn: string;
  badgeZh: string;
  titleEn: string;
  titleZh: string;
  descEn: string;
  descZh: string;
  layers: LayerState;
  tone: 'slate' | 'warm';
}

interface ComparisonPair {
  pairLabelEn: string;
  pairLabelZh: string;
  left: ComparisonCardSpec;
  right: ComparisonCardSpec;
}

const PAIRS: ComparisonPair[] = [
  {
    pairLabelEn: 'PAIR 01 · ROTATIONAL PIVOT AXIS',
    pairLabelZh: '对照 01 · 旋转枢轴几何到旋前肌肉牵拉',
    left: {
      id: 'forearm-pronation',
      badgeEn: 'A · SIMPLIFIED GEOMETRY',
      badgeZh: 'A · 简化几何枢轴',
      titleEn: 'Forearm Pivot Geometry',
      titleZh: '前臂枢轴几何模型',
      descEn:
        'Strips away soft-tissue bulk to reveal how the distal radius swings across the fixed ulna axis.',
      descZh:
        '剥离软组织体积，仅保留尺骨固定轴与桡骨远端绕轴跨越的旋转轨迹。',
      layers: {
        originInsertion: false,
        vectors: false,
        onionSkin: true,
        simplifiedForm: true,
        deepLayer: false,
        labels: false,
      },
      tone: 'slate',
    },
    right: {
      id: 'forearm-pronation',
      badgeEn: 'B · ANATOMICAL ACTION',
      badgeZh: 'B · 真实肌群驱动',
      titleEn: 'Pronator & Supinator Action',
      titleZh: '旋前圆肌与旋前方肌作用',
      descEn:
        'Restores pronator teres, pronator quadratus, and supinator pull vectors driving the bone rotation.',
      descZh:
        '叠加旋前圆肌、旋前方肌起止点与红色牵拉矢量，看清旋转扭矩如何产生。',
      layers: {
        originInsertion: true,
        vectors: true,
        onionSkin: false,
        simplifiedForm: false,
        deepLayer: false,
        labels: true,
      },
      tone: 'warm',
    },
  },
  {
    pairLabelEn: 'PAIR 02 · ELASTIC ENERGY & PROPULSION',
    pairLabelZh: '对照 02 · 跟腱弹簧储能到后表链推进',
    left: {
      id: 'achilles-tendon',
      badgeEn: 'A · SPRING & LEVER',
      badgeZh: 'A · 弹簧储能与杠杆',
      titleEn: 'Achilles Spring & Lever',
      titleZh: '跟腱弹性储能与杠杆',
      descEn:
        'Visualizes tendon stretch-recoil hysteresis and calcaneal lever arm torque across dorsiflexion.',
      descZh:
        '聚焦跟腱在背屈离心蓄能与跖屈释放中的形变滞后与跟骨杠杆臂力矩。',
      layers: {
        originInsertion: false,
        vectors: false,
        onionSkin: true,
        simplifiedForm: true,
        deepLayer: false,
        labels: false,
      },
      tone: 'slate',
    },
    right: {
      id: 'hamstrings',
      badgeEn: 'B · KINETIC CHAIN',
      badgeZh: 'B · 动力链协同推进',
      titleEn: 'Posterior Chain Propulsion',
      titleZh: '后表链推进与跨关节协同',
      descEn:
        'Connects biarticular hamstring hip extension & knee flexion vectors across the full posterior stride.',
      descZh:
        '呈现双关节腘绳肌在髋伸展与膝屈曲中的协同力线，完成完整步态推进。',
      layers: {
        originInsertion: true,
        vectors: true,
        onionSkin: false,
        simplifiedForm: false,
        deepLayer: false,
        labels: true,
      },
      tone: 'warm',
    },
  },
];

export function MechanicsToMotion({
  lang,
  phase: propPhase,
  onOpenStudio,
}: MechanicsToMotionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const localPhase = useSectionAmbientPhase(sectionRef, 0.24);
  const phase = propPhase ?? localPhase;

  return (
    <section
      ref={sectionRef}
      id="mechanics-motion"
      className="blueprint-grid-subtle scroll-mt-16 border-b border-[#E7E1DD] bg-[#F8F7F6] py-12 sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#BB4D4D]">
            {lang === 'zh' ? '机制映射 · A → B 对照' : 'MECHANICS TO MOTION · A → B'}
          </span>
          <h2 className="mt-2.5 text-3xl font-extrabold tracking-tight text-[#211D1B] sm:text-4xl">
            {lang === 'zh'
              ? '从抽象的运动力学，到真实的生命运动'
              : 'From the mechanics of movement to motion itself'}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#5E5853] sm:text-base">
            {lang === 'zh'
              ? '先看懂几何枢轴与弹性杠杆，再叠加起止点与肌腹矢量——用两张实时并列画板完成从“物理原理”到“解剖实体”的思维跃迁。'
              : 'Grasp the simplified mechanical axis or elastic spring first, then overlay true origins, muscle bellies, and resultant force vectors side-by-side.'}
          </p>
        </div>

        <div className="mt-8 space-y-8 sm:mt-10 sm:space-y-10">
          {PAIRS.map((pair) => (
            <div key={pair.pairLabelEn}>
              <p className="mb-3 font-mono text-[11px] font-semibold tracking-[0.12em] text-[#6E6761]">
                {lang === 'zh' ? pair.pairLabelZh : pair.pairLabelEn}
              </p>

              <div className="grid grid-cols-1 items-stretch gap-3.5 sm:gap-4 lg:grid-cols-[1fr_auto_1fr]">
                {[pair.left, pair.right].map((card, sideIdx) => {
                  const isRight = sideIdx === 1;
                  const bgClass =
                    card.tone === 'slate' ? 'bg-[#EFF2F3]' : 'bg-[#F7F2EF]';

                  return (
                    <div
                      key={`${pair.pairLabelEn}-${sideIdx}`}
                      className={`flex flex-col justify-between rounded-2xl border border-[#E7E1DD] ${bgClass} p-4 sm:p-5 transition-all hover:border-[#BB4D4D]/40 hover:shadow-[0_10px_24px_rgba(33,29,27,0.05)] ${
                        isRight ? 'order-3' : 'order-1'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider ${
                              isRight
                                ? 'bg-[#BB4D4D]/12 text-[#BB4D4D]'
                                : 'bg-[#2E66B8]/12 text-[#2E66B8]'
                            }`}
                          >
                            {lang === 'zh' ? card.badgeZh : card.badgeEn}
                          </span>
                          <button
                            type="button"
                            onClick={() => onOpenStudio(card.id)}
                            className="inline-flex min-h-[36px] items-center text-xs font-semibold text-[#5E5853] underline decoration-[#D2CBC6] underline-offset-4 transition-colors hover:text-[#BB4D4D] hover:decoration-[#BB4D4D]"
                          >
                            {lang === 'zh' ? '精查模型 →' : 'Inspect →'}
                          </button>
                        </div>

                        <h3 className="mt-2.5 text-lg font-bold text-[#211D1B]">
                          {lang === 'zh' ? card.titleZh : card.titleEn}
                        </h3>
                        <p className="mt-1.5 text-xs leading-relaxed text-[#5E5853] sm:text-[13px]">
                          {lang === 'zh' ? card.descZh : card.descEn}
                        </p>
                      </div>

                      <div
                        role="button"
                        tabIndex={0}
                        onClick={() => onOpenStudio(card.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            onOpenStudio(card.id);
                          }
                        }}
                        className="mt-4 cursor-pointer overflow-hidden rounded-xl border border-[#E7E1DD] bg-white p-2.5 transition-shadow hover:shadow-md"
                      >
                        <TissueStageRenderer
                          tissueId={card.id}
                          phase={phase}
                          mode="concentric"
                          layers={card.layers}
                          lang={lang}
                          compact
                        />
                      </div>
                    </div>
                  );
                })}

                {/* Center Connector Arrow */}
                <div className="order-2 flex items-center justify-center py-1 lg:px-1">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[#E7E1DD] bg-white text-[#BB4D4D] shadow-sm">
                    <ArrowRight className="hidden h-4 w-4 lg:block" />
                    <ArrowDown className="h-4 w-4 lg:hidden" />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
