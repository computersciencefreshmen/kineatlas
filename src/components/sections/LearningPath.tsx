import { useRef, useState } from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { TISSUE_MAP } from '../../data/tissues';
import { useSectionAmbientPhase } from '../../hooks/useAmbientPhase';
import type { Lang, LayerState, TissueId } from '../../types/anatomy';
import { TissueStageRenderer } from '../animations/TissueStageRenderer';

interface LearningPathProps {
  lang: Lang;
  phase?: number;
  onOpenStudio: (id?: TissueId) => void;
}

interface PathStep {
  code: string;
  titleEn: string;
  titleZh: string;
  descEn: string;
  descZh: string;
  layers: LayerState;
  activeBadgesEn: string[];
  activeBadgesZh: string[];
}

const STEPS: PathStep[] = [
  {
    code: '01',
    titleEn: 'Bone & Landmarks',
    titleZh: '骨骼与骨性标志',
    descEn:
      'Locate the bare osteology, joint pivot, and blue/green attachment tubercles before adding soft tissue.',
    descZh:
      '先剥离表层肌肉，锁定骨骼轮廓、关节枢轴以及蓝色起点/绿色止点骨性锚点。',
    layers: {
      originInsertion: true,
      vectors: false,
      onionSkin: false,
      simplifiedForm: true,
      deepLayer: true,
      labels: true,
    },
    activeBadgesEn: ['Osteology', 'Origin / Insertion', 'Deep Anchors'],
    activeBadgesZh: ['几何骨框', '起止锚点', '深层标注'],
  },
  {
    code: '02',
    titleEn: 'Muscle Belly',
    titleZh: '肌腹形态与纤维',
    descEn:
      'Drape the full multipennate or segmented muscle belly over the skeleton and watch fascicle curvature.',
    descZh:
      '在骨框之上覆盖真实肌腹形态，观察多羽状或分节肌束随收缩产生的饱满度变化。',
    layers: {
      originInsertion: true,
      vectors: false,
      onionSkin: false,
      simplifiedForm: false,
      deepLayer: false,
      labels: true,
    },
    activeBadgesEn: ['Origin / Insertion', 'Full Muscle Belly', 'Labels'],
    activeBadgesZh: ['起止锚点', '完整肌腹', '解剖标签'],
  },
  {
    code: '03',
    titleEn: 'Force Vectors',
    titleZh: '力线方向与力矩',
    descEn:
      'Overlay crimson resultant force arrows showing how each head pulls the insertion toward the fixed origin.',
    descZh:
      '点亮红色合力矢量箭头，直观理解各肌头如何将止点拉向固定起点并产生关节力矩。',
    layers: {
      originInsertion: true,
      vectors: true,
      onionSkin: false,
      simplifiedForm: false,
      deepLayer: false,
      labels: true,
    },
    activeBadgesEn: ['Origin / Insertion', 'Muscle Belly', 'Force Vectors'],
    activeBadgesZh: ['起止锚点', '完整肌腹', '矢量力线'],
  },
  {
    code: '04',
    titleEn: 'Full Tissue Motion',
    titleZh: '完整运动与残影',
    descEn:
      'Activate onion-skin excursion ghosts to compare peak flexion, neutral resting posture, and full recoil.',
    descZh:
      '开启运动残影叠影，同屏对照最大收缩位、中立位与离心舒张末端的空间位移。',
    layers: {
      originInsertion: true,
      vectors: true,
      onionSkin: true,
      simplifiedForm: false,
      deepLayer: false,
      labels: true,
    },
    activeBadgesEn: ['All Layers', 'Force Vectors', 'Onion-Skin Motion'],
    activeBadgesZh: ['全图层联动', '矢量力线', '运动残影'],
  },
];

const RIG_OPTIONS: TissueId[] = ['deltoid-shoulder', 'core-spine'];

export function LearningPath({ lang, phase: propPhase, onOpenStudio }: LearningPathProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const localPhase = useSectionAmbientPhase(sectionRef, 0.24);
  const phase = propPhase ?? localPhase;
  const [stepIdx, setStepIdx] = useState(0);
  const [selectedRig, setSelectedRig] = useState<TissueId>('deltoid-shoulder');

  const currentStep = STEPS[stepIdx];
  const rigSpec = TISSUE_MAP[selectedRig];

  return (
    <section
      ref={sectionRef}
      id="learning-path"
      className="scroll-mt-16 border-b border-[#E7E1DD] bg-white py-12 sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#BB4D4D]">
              {lang === 'zh' ? '四步渐进解剖法' : '4-STEP PROGRESSIVE DISSECTION'}
            </span>
            <h2 className="mt-2.5 text-3xl font-extrabold tracking-tight text-[#211D1B] sm:text-4xl">
              {lang === 'zh'
                ? '一个解剖区域，一堂递进课程'
                : 'One body region, one lesson'}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#5E5853] sm:text-base">
              {lang === 'zh'
                ? '点击下方 01–04 任意步骤，在同一组活体生物力学模型上逐层点亮骨骼锚点、肌腹、矢量力线与运动残影。'
                : 'Click steps 01–04 to progressively illuminate the exact same anatomical rig—from bare osteological anchors to full dynamic excursion.'}
            </p>
          </div>

          {/* Rig Switcher */}
          <div className="inline-flex w-fit items-center gap-1 rounded-full border border-[#E7E1DD] bg-[#F8F7F6] p-1">
            {RIG_OPTIONS.map((rigId) => {
              const active = selectedRig === rigId;
              const label =
                TISSUE_MAP[rigId]?.name[lang] ??
                (rigId === 'deltoid-shoulder' ? 'Deltoid' : 'Core & Spine');
              return (
                <button
                  key={rigId}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedRig(rigId)}
                  className={`inline-flex min-h-[36px] items-center rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                    active
                      ? 'bg-white text-[#211D1B] shadow-sm'
                      : 'text-[#5E5853] hover:text-[#211D1B]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 items-start gap-6 sm:mt-10 sm:gap-8 lg:grid-cols-12">
          {/* 4 Interactive Step Cards */}
          <div className="space-y-3 lg:col-span-5">
            {STEPS.map((step, idx) => {
              const active = idx === stepIdx;
              return (
                <button
                  key={step.code}
                  type="button"
                  onClick={() => setStepIdx(idx)}
                  className={`w-full rounded-2xl border p-4 text-left transition-all ${
                    active
                      ? 'border-[#BB4D4D] bg-[#F9ECEC]/55 shadow-sm'
                      : 'border-[#E7E1DD] bg-[#F8F7F6] hover:border-[#211D1B]/25 hover:bg-white'
                  }`}
                >
                  <div className="flex items-start gap-3.5">
                    <span
                      className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold ${
                        active
                          ? 'bg-[#BB4D4D] text-white'
                          : 'border border-[#E7E1DD] bg-white text-[#5E5853]'
                      }`}
                    >
                      {step.code}
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-bold text-[#211D1B] sm:text-base">
                          {lang === 'zh' ? step.titleZh : step.titleEn}
                        </h3>
                        {active && (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#BB4D4D]" />
                        )}
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[#5E5853] sm:text-[13px]">
                        {lang === 'zh' ? step.descZh : step.descEn}
                      </p>

                      {active && (
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {(lang === 'zh'
                            ? step.activeBadgesZh
                            : step.activeBadgesEn
                          ).map((badge) => (
                            <span
                              key={badge}
                              className="rounded-full bg-white px-2.5 py-0.5 font-mono text-[10px] font-medium text-[#BB4D4D] ring-1 ring-[#BB4D4D]/25"
                            >
                              {badge}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Live Synchronized Rig Stage */}
          <div className="rounded-2xl border border-[#E7E1DD] bg-[#F8F7F6] p-4 sm:p-6 lg:col-span-7">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#BB4D4D]">
                  {lang === 'zh'
                    ? `步骤 ${currentStep.code} · ${currentStep.titleZh}`
                    : `STEP ${currentStep.code} · ${currentStep.titleEn}`}
                </span>
                <h3 className="text-base font-bold text-[#211D1B] sm:text-lg">
                  {rigSpec?.name[lang] ?? selectedRig}{' '}
                  <span className="font-serif text-sm font-normal italic text-[#6E6761]">
                    {rigSpec?.latinName ?? ''}
                  </span>
                </h3>
              </div>

              <button
                type="button"
                onClick={() => onOpenStudio(selectedRig)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#211D1B] px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#BB4D4D]"
              >
                <span>
                  {lang === 'zh' ? '在工作室中实操' : 'Practice in Studio'}
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="overflow-hidden rounded-xl border border-[#E7E1DD] bg-white p-3">
              <TissueStageRenderer
                tissueId={selectedRig}
                phase={phase}
                mode="concentric"
                layers={currentStep.layers}
                lang={lang}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
