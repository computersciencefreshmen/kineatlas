import { useMemo, useState } from 'react';
import { ArrowUpRight, Clock, Film, Layers } from 'lucide-react';
import { CHAPTERS } from '../../data/chapters';
import { TISSUE_MAP } from '../../data/tissues';
import type { Lang, TissueId } from '../../types/anatomy';

interface CurriculumGridProps {
  lang: Lang;
  nativeMode?: boolean;
  onOpenStudio: (id?: TissueId) => void;
}

type ChapterFilter = 'all' | 'live' | 'upcoming';

export function CurriculumGrid({ lang, nativeMode = false, onOpenStudio }: CurriculumGridProps) {
  const [filter, setFilter] = useState<ChapterFilter>('all');

  const liveCount = useMemo(() => CHAPTERS.filter((c) => !c.comingSoon).length, []);
  const upcomingCount = useMemo(() => CHAPTERS.filter((c) => Boolean(c.comingSoon)).length, []);

  const visibleChapters = useMemo(() => {
    if (filter === 'live') return CHAPTERS.filter((c) => !c.comingSoon);
    if (filter === 'upcoming') return CHAPTERS.filter((c) => Boolean(c.comingSoon));
    return CHAPTERS;
  }, [filter]);

  const filterTabs: Array<{ id: ChapterFilter; labelEn: string; labelZh: string }> = [
    {
      id: 'all',
      labelEn: `All ${CHAPTERS.length}`,
      labelZh: `全部 ${CHAPTERS.length} 章`,
    },
    {
      id: 'live',
      labelEn: `${liveCount} Live`,
      labelZh: `${liveCount} 章已上线`,
    },
    {
      id: 'upcoming',
      labelEn: `${upcomingCount} Upcoming`,
      labelZh: `${upcomingCount} 章开发中`,
    },
  ];

  return (
    <section
      id="chapters"
      className={`scroll-mt-16 border-b border-[#E7E1DD] bg-[#F8F7F6] ${
        nativeMode ? 'py-5 sm:py-10' : 'py-12 sm:py-20 lg:py-24'
      }`}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div className="max-w-3xl">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#BB4D4D]">
              {lang === 'zh' ? '完整图谱大纲 · 15 章规划（16 组实时模型已上线）' : 'CURRICULUM INDEX · 15 CHAPTERS (16 LIVE RIGS)'}
            </span>
            <h2 className="mt-2.5 text-3xl font-extrabold tracking-tight text-[#211D1B] sm:text-4xl">
              {lang === 'zh'
                ? '人体运动图谱 15 个系统章节'
                : 'All 15 chapters of the human movement atlas'}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#5E5853] sm:text-base">
              {lang === 'zh'
                ? '覆盖肩带、上肢、脊柱核心、髋膝踝足、膈肌、心肌与微观肌节共 16 组已上线实时交互模型（头颈/手腕/颌面 4 章模型制作中，已明确标注不跳转无关页面）。'
                : '16 interactive rigs are live across shoulder, upper/lower limbs, trunk core, diaphragm, myocardium, and sarcomere. Four cranial/distal chapters are marked as upcoming so links never mislead you.'}
            </p>
          </div>

          <div
            className="inline-flex w-fit shrink-0 flex-wrap items-center gap-1.5 rounded-full border border-[#E7E1DD] bg-white p-1 shadow-sm"
            role="group"
            aria-label={lang === 'zh' ? '章节状态筛选' : 'Filter chapters by release status'}
          >
            {filterTabs.map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFilter(tab.id)}
                  className={`inline-flex min-h-[36px] items-center rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                    active
                      ? 'bg-[#211D1B] text-white shadow-sm'
                      : 'text-[#5E5853] hover:bg-[#F8F7F6] hover:text-[#211D1B]'
                  }`}
                >
                  {lang === 'zh' ? tab.labelZh : tab.labelEn}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 sm:mt-10 md:grid-cols-2 lg:grid-cols-3">
          {visibleChapters.map((chapter) => {
            const featuredSpec = TISSUE_MAP[chapter.featuredTissueId];

            if (chapter.comingSoon) {
              return (
                <div
                  key={chapter.id}
                  aria-disabled="true"
                  className="flex flex-col justify-between rounded-2xl border border-dashed border-[#D2CBC6] bg-[#FAF8F5] p-5 text-left"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex h-7 min-w-[28px] items-center justify-center rounded-lg bg-[#5E5853] px-2 font-mono text-xs font-bold tabular-nums text-white">
                          {chapter.code}
                        </span>
                        <span className="rounded-full border border-[#E7E1DD] bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#5E5853]">
                          {chapter.region[lang]}
                        </span>
                      </div>

                      <Clock className="h-4 w-4 text-[#6E6761]" />
                    </div>

                    <h3 className="mt-3.5 text-base font-bold text-[#211D1B]">
                      {chapter.title[lang]}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#5E5853]">
                      {chapter.subtitle[lang]}
                    </p>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#E7E1DD] pt-3">
                    <span className="font-mono text-[11px] font-medium text-[#6E6761]">
                      {lang === 'zh' ? '专项模型开发中' : 'Dedicated rig in development'}
                    </span>

                    <span className="rounded-full border border-[#D2CBC6] bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#5E5853]">
                      {lang === 'zh' ? '即将上线' : 'Coming Soon'}
                    </span>
                  </div>
                </div>
              );
            }

            return (
              <button
                key={chapter.id}
                type="button"
                onClick={() => onOpenStudio(chapter.featuredTissueId)}
                className="group flex flex-col justify-between rounded-2xl border border-[#E7E1DD] bg-white p-5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[#BB4D4D]/55 hover:shadow-[0_12px_28px_rgba(33,29,27,0.08)] focus-visible:border-[#BB4D4D]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex h-7 min-w-[28px] items-center justify-center rounded-lg bg-[#211D1B] px-2 font-mono text-xs font-bold tabular-nums text-white transition-colors group-hover:bg-[#BB4D4D]">
                        {chapter.code}
                      </span>
                      <span className="rounded-full bg-[#F8F7F6] px-2.5 py-0.5 text-[11px] font-medium text-[#5E5853]">
                        {chapter.region[lang]}
                      </span>
                    </div>

                    <ArrowUpRight className="h-4 w-4 text-[#6E6761] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#BB4D4D]" />
                  </div>

                  <h3 className="mt-3.5 text-base font-bold text-[#211D1B] transition-colors group-hover:text-[#BB4D4D]">
                    {chapter.title[lang]}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#5E5853]">
                    {chapter.subtitle[lang]}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#E7E1DD] pt-3">
                  <div className="flex items-center gap-3 font-mono text-[11px] font-medium tabular-nums text-[#6E6761]">
                    <span className="inline-flex items-center gap-1">
                      <Film className="h-3 w-3" />
                      {chapter.videoCount}{' '}
                      {lang === 'zh' ? '组交互模型' : chapter.videoCount === 1 ? 'live rig' : 'live rigs'}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Layers className="h-3 w-3" />
                      {chapter.plateCount}{' '}
                      {lang === 'zh' ? '实践卡' : chapter.plateCount === 1 ? 'field card' : 'field cards'}
                    </span>
                  </div>

                  <span className="truncate rounded-full bg-[#F9ECEC] px-2.5 py-0.5 text-[11px] font-semibold text-[#BB4D4D]">
                    {featuredSpec?.name[lang] ?? chapter.featuredTissueId}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
