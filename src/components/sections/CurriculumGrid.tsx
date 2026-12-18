import { ArrowUpRight, Clock, Film, Layers } from 'lucide-react';
import { CHAPTERS } from '../../data/chapters';
import { TISSUE_MAP } from '../../data/tissues';
import type { Lang, TissueId } from '../../types/anatomy';

interface CurriculumGridProps {
  lang: Lang;
  nativeMode?: boolean;
  onOpenStudio: (id?: TissueId) => void;
}

export function CurriculumGrid({ lang, nativeMode = false, onOpenStudio }: CurriculumGridProps) {
  return (
    <section
      id="chapters"
      className={`scroll-mt-16 border-b border-[#E7E1DD] bg-[#F8F7F6] ${
        nativeMode ? 'py-5 sm:py-10' : 'py-16 sm:py-20 lg:py-24'
      }`}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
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
        </div>

        <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {CHAPTERS.map((chapter) => {
            const featuredSpec = TISSUE_MAP[chapter.featuredTissueId];

            if (chapter.comingSoon) {
              return (
                <div
                  key={chapter.id}
                  aria-disabled="true"
                  className="flex flex-col justify-between rounded-2xl border border-dashed border-[#D8D0CA] bg-white/65 p-5 text-left opacity-85"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex h-7 min-w-[28px] items-center justify-center rounded-lg bg-[#8E8781] px-2 font-mono text-xs font-bold tabular-nums text-white">
                          {chapter.code}
                        </span>
                        <span className="rounded-full bg-[#F8F7F6] px-2.5 py-0.5 text-[11px] font-medium text-[#5E5853]">
                          {chapter.region[lang]}
                        </span>
                      </div>

                      <Clock className="h-4 w-4 text-[#8E8781]" />
                    </div>

                    <h3 className="mt-3.5 text-base font-bold text-[#5E5853]">
                      {chapter.title[lang]}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#8E8781]">
                      {chapter.subtitle[lang]}
                    </p>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#E7E1DD] pt-3">
                    <span className="font-mono text-[11px] text-[#8E8781]">
                      {lang === 'zh' ? '专项模型开发中' : 'Dedicated rig in development'}
                    </span>

                    <span className="rounded-full border border-[#D8D0CA] bg-[#F8F7F6] px-2.5 py-0.5 text-[11px] font-semibold text-[#5E5853]">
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
                className="group flex flex-col justify-between rounded-2xl border border-[#E7E1DD] bg-white p-5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[#BB4D4D]/50 hover:shadow-[0_12px_28px_rgba(33,29,27,0.08)]"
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

                    <ArrowUpRight className="h-4 w-4 text-[#8E8781] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#BB4D4D]" />
                  </div>

                  <h3 className="mt-3.5 text-base font-bold text-[#211D1B] group-hover:text-[#BB4D4D]">
                    {chapter.title[lang]}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#5E5853]">
                    {chapter.subtitle[lang]}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#E7E1DD] pt-3">
                  <div className="flex items-center gap-3 font-mono text-[11px] tabular-nums text-[#8E8781]">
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
