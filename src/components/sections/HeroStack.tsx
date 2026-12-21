import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  FileText,
  Play,
} from 'lucide-react';
import { TISSUE_MAP } from '../../data/tissues';
import { useSectionAmbientPhase } from '../../hooks/useAmbientPhase';
import type { Lang, LayerState, TissueId } from '../../types/anatomy';
import { FREE_TISSUE_IDS } from '../../types/auth';
import { isAndroidNative } from '../../utils/platform';
import { TissueStageRenderer } from '../animations/TissueStageRenderer';

interface HeroStackProps {
  lang: Lang;
  phase?: number;
  onOpenStudio: (id?: TissueId) => void;
  onOpenQuiz?: () => void;
  onOpenCheatSheet?: () => void;
}

const STACK_IDS: TissueId[] = [
  'biceps-brachii',
  'pectoralis-major',
  'forearm-pronation',
  'hamstrings',
  'cardiac-myocardium',
];

const HERO_LAYERS: LayerState = {
  originInsertion: true,
  vectors: true,
  onionSkin: true,
  simplifiedForm: false,
  deepLayer: false,
  labels: false,
};

export function HeroStack({
  lang,
  phase: propPhase,
  onOpenStudio,
  onOpenQuiz,
  onOpenCheatSheet,
}: HeroStackProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const localPhase = useSectionAmbientPhase(sectionRef, 0.24);
  const phase = propPhase ?? localPhase;
  const androidNative = isAndroidNative();
  const [activeIndex, setActiveIndex] = useState(2);
  const [cardSpread, setCardSpread] = useState<number>(() => {
    if (typeof window === 'undefined') return 48;
    const w = window.innerWidth;
    if (w >= 1280) return 54;
    if (w >= 1024) return 40;
    if (w >= 640) return 48;
    return 32;
  });

  useEffect(() => {
    const updateSpread = () => {
      const w = window.innerWidth;
      if (w >= 1280) setCardSpread(54);
      else if (w >= 1024) setCardSpread(40);
      else if (w >= 640) setCardSpread(48);
      else setCardSpread(32);
    };
    updateSpread();
    window.addEventListener('resize', updateSpread, { passive: true });
    return () => window.removeEventListener('resize', updateSpread);
  }, []);

  const cycle = (delta: number) => {
    setActiveIndex((prev) => (prev + delta + STACK_IDS.length) % STACK_IDS.length);
  };

  const activeId = STACK_IDS[activeIndex];
  const activeSpec = TISSUE_MAP[activeId];

  return (
    <section
      ref={sectionRef}
      id="top"
      className="blueprint-grid-subtle relative overflow-hidden border-b border-[#E7E1DD] bg-white pb-10 pt-7 sm:pb-20 sm:pt-14 lg:pb-24 lg:pt-16"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-8 sm:gap-12 lg:grid-cols-12 lg:gap-10">
          {/* Editorial Copy */}
          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#E7E1DD] bg-[#F8F7F6] px-3 py-1">
              <span className="h-2 w-2 animate-pulse rounded-full bg-[#BB4D4D]" />
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#5E5853]">
                {lang === 'zh'
                  ? '16 组实时生物力学模型 · 矢量动解与实践手册引擎'
                  : '16 LIVE BIOMECHANICAL RIGS · REAL-TIME TISSUE ENGINE'}
              </span>
            </div>

            <h1 className="mt-4 text-[32px] font-extrabold leading-[1.12] tracking-[-0.025em] text-[#211D1B] sm:mt-5 sm:text-[44px] lg:text-[50px]">
              {lang === 'zh' ? (
                <>
                  肌肉起于何处、止于何点，以及
                  <em className="font-serif font-medium italic text-[#BB4D4D]">
                    组织如何实时运动
                  </em>
                </>
              ) : (
                <>
                  Where muscles start, where they attach, and{' '}
                  <em className="font-serif font-medium italic text-[#BB4D4D]">
                    how tissues move
                  </em>
                </>
              )}
            </h1>

            <p className="mt-3.5 max-w-xl text-[15px] leading-relaxed text-[#5E5853] sm:mt-5 sm:text-[17px]">
              {lang === 'zh'
                ? '告别死记硬背的静态挂图。通过 6 层可交互解剖图层、实时收缩模式切换与 60fps 矢量轨迹，一眼看清每一束肌纤维、关节枢轴与肌腱的真实力学传导。'
                : 'Leave static textbook plates behind. Inspect origin-to-insertion tension, scrub every degree of joint rotation at 60 FPS, and peel back 6 dissection layers across skeletal muscles, joints, tendons, organs, and sarcomeres.'}
            </p>

            {/* Dual CTAs */}
            <div className="mt-5 flex flex-wrap items-center gap-2.5 sm:mt-7 sm:gap-3.5">
              <button
                type="button"
                onClick={() => onOpenStudio(activeId)}
                className="inline-flex items-center gap-2 rounded-full bg-[#BB4D4D] px-6 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#A33D3D] hover:shadow-md active:scale-[0.98]"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>{lang === 'zh' ? '探索实时工作室' : 'Explore Live Studio'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => onOpenQuiz?.()}
                className="inline-flex items-center gap-2 rounded-full border border-[#E7E1DD] bg-white px-5 py-3 text-sm font-semibold text-[#211D1B] transition-colors hover:border-[#BB4D4D]/40 hover:text-[#BB4D4D]"
              >
                <ClipboardCheck className="h-4 w-4 text-[#BB4D4D]" />
                <span>{lang === 'zh' ? '50 题期末自测' : '50-Q Anatomy Quiz'}</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenCheatSheet?.()}
                className="inline-flex items-center gap-2 rounded-full border border-[#E7E1DD] bg-[#F8F7F6] px-4 py-3 text-sm font-semibold text-[#211D1B] transition-colors hover:border-[#211D1B]/30 hover:bg-white"
              >
                <FileText className="h-4 w-4 text-[#2E8B57]" />
                <span>{lang === 'zh' ? '免费 A4 期末速记 PDF' : 'Free A4 Cheat Sheet'}</span>
              </button>
            </div>

            {/* Transparent Value & Pricing Bar */}
            <div className="mt-4 inline-flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl border border-[#E7E1DD] bg-[#FAF8F5] px-3.5 py-2 text-xs font-medium text-[#5E5853]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#2E8B57]" />
              <span>
                {androidNative
                  ? lang === 'zh'
                    ? '3 组模型 + 16 张康复实践卡免费 · 注册秒送 3 天全站 Pro · 14 天冲刺 $9 / Pro 永久 $39'
                    : '3 Rigs + 16 Field Cards Free · Sign up for 3-Day Pro Trial · 14-Day Pass $9 / Pro Lifetime $39'
                  : lang === 'zh'
                    ? '3 组模型 + 16 张康复实践卡免登录免费 · 注册秒送 3 天全站 Pro · 期末 14 天冲刺 ¥19 / 校园永久 ¥69'
                    : '3 Rigs + 16 Field Cards Free · Sign up for 3-Day Pro Trial · 14-Day Pass $9 / Pro Lifetime $39'}
              </span>
            </div>

            {/* Color Semantic Key */}
            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[#E7E1DD] pt-4 text-xs text-[#5E5853] sm:mt-8 sm:pt-5">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#2E66B8]" />
                {lang === 'zh' ? '起点 Origin' : 'Origin Anchor'}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#BB4D4D]" />
                {lang === 'zh' ? '肌腹力线 Force' : 'Contractile Vector'}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#2E8B57]" />
                {lang === 'zh' ? '止点 Insertion' : 'Insertion Pull'}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#C99A49]" />
                {lang === 'zh' ? '肌腱回弹 Recoil' : 'Elastic Tendon'}
              </span>
            </div>
          </div>

          {/* Interactive Fanned 5-Card Stack */}
          <div className="lg:col-span-6">
            <div className="relative mx-auto flex h-[310px] w-full max-w-[540px] items-center justify-center px-2 sm:h-[410px] lg:h-[400px] xl:h-[430px]">
              {STACK_IDS.map((id, idx) => {
                let rel = idx - activeIndex;
                if (rel > 2) rel -= STACK_IDS.length;
                if (rel < -2) rel += STACK_IDS.length;

                const isFront = rel === 0;
                const spec = TISSUE_MAP[id];
                const translateX = rel * cardSpread;
                const translateY = Math.abs(rel) * 12;
                const rotateDeg = rel * (cardSpread <= 40 ? 5.2 : 6.5);
                const scale = 1 - Math.abs(rel) * 0.075;
                const zIndex = 30 - Math.abs(rel) * 8;
                const opacity = isFront ? 1 : Math.abs(rel) === 1 ? 0.92 : 0.78;

                return (
                  <div
                    key={id}
                    role="button"
                    tabIndex={0}
                    onClick={() => {
                      if (!isFront) {
                        setActiveIndex(idx);
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        if (isFront) {
                          onOpenStudio(id);
                        } else {
                          setActiveIndex(idx);
                        }
                      }
                    }}
                    style={{
                      transform: `translateX(${translateX}px) translateY(${translateY}px) rotate(${rotateDeg}deg) scale(${scale})`,
                      zIndex,
                      opacity,
                    }}
                    className={`absolute w-[225px] origin-bottom rounded-2xl border bg-white p-2.5 transition-all duration-300 ease-out sm:w-[260px] sm:p-3.5 lg:w-[245px] lg:p-3 xl:w-[290px] xl:p-3.5 ${
                      isFront
                        ? 'cursor-default border-[#BB4D4D]/45 shadow-[0_20px_48px_rgba(33,29,27,0.16)] ring-1 ring-[#BB4D4D]/15'
                        : 'cursor-pointer border-[#E7E1DD] shadow-[0_10px_28px_rgba(33,29,27,0.09)] hover:border-[#BB4D4D]/35'
                    }`}
                    aria-label={`${spec?.name[lang] ?? id} — ${
                      isFront
                        ? lang === 'zh'
                          ? '当前置顶卡片'
                          : 'Active card'
                        : lang === 'zh'
                          ? '点击旋转至前排'
                          : 'Click to bring to front'
                    }`}
                  >
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="rounded-full bg-[#F8F7F6] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5E5853]">
                        {spec?.tissueTypeLabel[lang] ?? id}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {isFront && (
                          <span className="font-mono text-[10px] tabular-nums text-[#6E6761]">
                            CH.{String(spec?.chapterId ?? idx + 1).padStart(2, '0')}
                          </span>
                        )}
                        <span
                          className={`rounded-full px-2 py-0.5 font-mono text-[9px] font-bold uppercase ${
                            FREE_TISSUE_IDS.includes(id)
                              ? 'bg-[#EAF6EF] text-[#2E8B57]'
                              : 'bg-[#F9ECEC] text-[#BB4D4D]'
                          }`}
                        >
                          {FREE_TISSUE_IDS.includes(id)
                            ? lang === 'zh'
                              ? '免费'
                              : 'FREE'
                            : 'PRO'}
                        </span>
                      </div>
                    </div>

                    <div className="overflow-hidden rounded-xl border border-[#E7E1DD] bg-[#F8F7F6]">
                      <TissueStageRenderer
                        tissueId={id}
                        phase={phase}
                        mode="concentric"
                        layers={HERO_LAYERS}
                        lang={lang}
                        compact
                      />
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="text-[13px] font-bold leading-snug text-[#211D1B]">
                          {spec?.name[lang] ?? id}
                        </p>
                        <p className="truncate font-serif text-xs italic text-[#6E6761]">
                          {spec?.latinName ?? ''}
                        </p>
                      </div>

                      {isFront && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpenStudio(id);
                          }}
                          className="inline-flex min-h-[34px] shrink-0 items-center justify-center rounded-full bg-[#BB4D4D] px-3 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#A33D3D]"
                        >
                          {lang === 'zh' ? '进入工作室 →' : 'Open Studio →'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Stack Controls & Active Indicator */}
            <div className="mt-3 flex flex-col items-center gap-2 sm:mt-4">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => cycle(-1)}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E7E1DD] bg-white text-[#5E5853] transition-colors hover:border-[#211D1B]/30 hover:text-[#211D1B]"
                  aria-label={lang === 'zh' ? '上一张标本' : 'Previous specimen'}
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>

                <div className="flex items-center rounded-full border border-[#E7E1DD] bg-[#F8F7F6] px-1.5">
                  {STACK_IDS.map((id, idx) => {
                    const active = idx === activeIndex;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setActiveIndex(idx)}
                        className="group inline-flex min-h-[36px] min-w-[24px] items-center justify-center rounded-full"
                        aria-label={TISSUE_MAP[id]?.name[lang] ?? id}
                        aria-pressed={active}
                      >
                        <span
                          className={`h-2 rounded-full transition-all ${
                            active
                              ? 'w-5 bg-[#BB4D4D]'
                              : 'w-2 bg-[#C8C0BA] group-hover:bg-[#6E6761]'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => cycle(1)}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E7E1DD] bg-white text-[#5E5853] transition-colors hover:border-[#211D1B]/30 hover:text-[#211D1B]"
                  aria-label={lang === 'zh' ? '下一张标本' : 'Next specimen'}
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              <p className="text-center text-xs text-[#6E6761]">
                {lang === 'zh'
                  ? `点击任意卡片切换置顶标本 · 当前：${activeSpec?.name.zh ?? activeId}`
                  : `Click any fanned plate to bring forward · Active: ${activeSpec?.name.en ?? activeId}`}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
