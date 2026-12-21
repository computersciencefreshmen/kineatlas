import React, { useMemo } from 'react';
import { ArrowRight, BookOpen, Lock, RotateCcw, Search, Sparkles, X } from 'lucide-react';
import { UI_TEXT } from '../../data/i18n';
import { TISSUES } from '../../data/tissues';
import type { JointRegion, Lang, TissueId, TissueSpec } from '../../types/anatomy';
import { FREE_TISSUE_IDS } from '../../types/auth';

export const REGION_FILTER_IDS: Array<'all' | JointRegion> = [
  'all',
  'neck-shoulder',
  'elbow-wrist',
  'spine-core',
  'hip-pelvis',
  'knee',
  'ankle-foot',
];

function buildSearchHaystack(tissue: TissueSpec): string {
  const parts: string[] = [
    tissue.name.en,
    tissue.name.zh,
    tissue.latinName,
    tissue.tagline.en,
    tissue.tagline.zh,
    tissue.tissueTypeLabel.en,
    tissue.tissueTypeLabel.zh,
    ...tissue.searchKeywords.en,
    ...tissue.searchKeywords.zh,
    ...tissue.origin.flatMap((o) => [o.en, o.zh]),
    ...tissue.insertion.flatMap((i) => [i.en, i.zh]),
    ...tissue.actions.flatMap((a) => [a.en, a.zh]),
    tissue.innervation.en,
    tissue.innervation.zh,
    tissue.fieldCard.palpation.en,
    tissue.fieldCard.palpation.zh,
    ...tissue.fieldCard.painSignals.flatMap((p) => [p.en, p.zh]),
    tissue.fieldCard.screeningTest.name.en,
    tissue.fieldCard.screeningTest.name.zh,
    tissue.fieldCard.screeningTest.procedure.en,
    tissue.fieldCard.screeningTest.procedure.zh,
    tissue.fieldCard.screeningTest.positiveSign.en,
    tissue.fieldCard.screeningTest.positiveSign.zh,
    ...tissue.fieldCard.prescriptions.flatMap((rx) => [
      rx.title.en,
      rx.title.zh,
      rx.cue.en,
      rx.cue.zh,
    ]),
  ];

  return parts.join(' ').toLowerCase();
}

const TISSUE_SEARCH_INDEX: Record<TissueId, string> = TISSUES.reduce(
  (acc, tissue) => {
    acc[tissue.id] = buildSearchHaystack(tissue);
    return acc;
  },
  {} as Record<TissueId, string>,
);

export function matchesTissueSearch(tissue: TissueSpec, rawQuery: string): boolean {
  const normalized = rawQuery.trim().toLowerCase();
  if (!normalized) return true;

  const haystack = TISSUE_SEARCH_INDEX[tissue.id] ?? buildSearchHaystack(tissue);
  if (haystack.includes(normalized)) return true;

  const tokens = normalized.split(/\s+/).filter(Boolean);
  if (tokens.length <= 1) return false;
  return tokens.every((token) => haystack.includes(token));
}

export interface FieldManualDirectoryProps {
  lang: Lang;
  searchQuery: string;
  onSearchQueryChange: (q: string) => void;
  regionFilter: 'all' | JointRegion;
  onRegionFilterChange: (region: 'all' | JointRegion) => void;
  selectedTissueId?: TissueId;
  onSelectModule: (id: TissueId) => void;
  isPro?: boolean;
}

export const FieldManualDirectory: React.FC<FieldManualDirectoryProps> = ({
  lang,
  searchQuery,
  onSearchQueryChange,
  regionFilter,
  onRegionFilterChange,
  selectedTissueId,
  onSelectModule,
  isPro = false,
}) => {
  const copy = UI_TEXT[lang].fieldManual;
  const regionLabels = UI_TEXT[lang].regions;

  const regionCounts = useMemo(() => {
    const counts: Record<'all' | JointRegion, number> = {
      all: TISSUES.length,
      'neck-shoulder': 0,
      'elbow-wrist': 0,
      'spine-core': 0,
      'hip-pelvis': 0,
      knee: 0,
      'ankle-foot': 0,
    };

    for (const tissue of TISSUES) {
      for (const region of tissue.regions) {
        counts[region] += 1;
      }
    }
    return counts;
  }, []);

  const filteredTissues = useMemo(() => {
    return TISSUES.filter((tissue) => {
      if (regionFilter !== 'all' && !tissue.regions.includes(regionFilter)) {
        return false;
      }
      return matchesTissueSearch(tissue, searchQuery);
    });
  }, [regionFilter, searchQuery]);

  const hasActiveFilter = searchQuery.trim() !== '' || regionFilter !== 'all';

  const handleResetFilters = () => {
    onSearchQueryChange('');
    onRegionFilterChange('all');
  };

  const handleSearchInputChange = (value: string) => {
    onSearchQueryChange(value);
    if (value.trim() !== '' && regionFilter !== 'all') {
      onRegionFilterChange('all');
    }
  };

  const handleChipClick = (chipQuery: string) => {
    const isAlreadyActive =
      searchQuery.trim().toLowerCase() === chipQuery.trim().toLowerCase() &&
      regionFilter === 'all';
    if (isAlreadyActive) {
      onSearchQueryChange('');
      return;
    }
    onSearchQueryChange(chipQuery);
    onRegionFilterChange('all');
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && searchQuery.trim() !== '' && filteredTissues.length > 0) {
      e.preventDefault();
      onSelectModule(filteredTissues[0].id);
    }
  };

  return (
    <section
      id="field-manual"
      aria-label={copy.title}
      className="border-b border-[#E7E1DD] bg-[#F8F7F6] py-4 sm:py-5"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-[#E7E1DD] bg-white p-3.5 shadow-[0_6px_20px_rgba(33,29,27,0.03)] sm:p-4">
          {/* Header Row + Quick Search */}
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#BB4D4D]">
                <BookOpen className="h-3 w-3 shrink-0" />
                <span>{copy.eyebrow}</span>
              </div>
              <h2 className="mt-0.5 text-sm font-extrabold tracking-tight text-[#211D1B] sm:text-base">
                {copy.title}
              </h2>
            </div>

            <div className="flex flex-1 items-center gap-2 lg:max-w-xl">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E6761]" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => handleSearchInputChange(e.target.value)}
                  onKeyDown={handleSearchKeyDown}
                  placeholder={copy.searchPlaceholder}
                  aria-label={copy.title}
                  className="h-10 w-full rounded-xl border border-[#E7E1DD] bg-[#F8F7F6] pl-9 pr-9 text-xs text-[#211D1B] placeholder:text-[#6E6761] transition-colors focus:border-[#BB4D4D] focus:bg-white focus:outline-none sm:text-[13px]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => onSearchQueryChange('')}
                    aria-label={lang === 'zh' ? '清除关键词' : 'Clear query'}
                    className="absolute right-1.5 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-[#6E6761] hover:bg-[#E7E1DD]/50 hover:text-[#211D1B]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl border border-[#E7E1DD] bg-[#F8F7F6] px-3 text-xs font-semibold text-[#5E5853] transition-colors hover:border-[#BB4D4D]/40 hover:bg-white hover:text-[#BB4D4D]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{copy.clearFilters}</span>
                </button>
              )}
            </div>
          </div>

          {/* Quick Clinical Scenario Chips */}
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <span className="mr-1 inline-flex items-center gap-1 text-[11px] font-semibold text-[#6E6761]">
              <Sparkles className="h-3 w-3 text-[#9A7127]" />
              <span>{copy.quickTagLabel}:</span>
            </span>
            {copy.quickChips.map((chip) => {
              const active =
                searchQuery.trim().toLowerCase() === chip.query.trim().toLowerCase() &&
                regionFilter === 'all';
              return (
                <button
                  key={chip.query}
                  type="button"
                  onClick={() => handleChipClick(chip.query)}
                  className={`inline-flex min-h-[36px] items-center rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors ${
                    active
                      ? 'border-[#BB4D4D] bg-[#F9ECEC] text-[#BB4D4D]'
                      : 'border-[#E7E1DD] bg-[#F8F7F6] text-[#5E5853] hover:border-[#BB4D4D]/40 hover:bg-white hover:text-[#211D1B]'
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>

          {/* 7 Joint-Region Directory Pills */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E7E1DD]/80 pt-3">
            <div
              className="no-scrollbar flex w-full items-center gap-1.5 overflow-x-auto pb-0.5 lg:w-auto lg:flex-wrap"
              role="group"
              aria-label={lang === 'zh' ? '关节分区目录' : 'Joint region directory'}
            >
              {REGION_FILTER_IDS.map((regionId) => {
                const active = regionFilter === regionId;
                const label = regionLabels[regionId];
                const count = regionCounts[regionId];
                return (
                  <button
                    key={regionId}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onRegionFilterChange(regionId)}
                    className={`inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                      active
                        ? 'border-[#211D1B] bg-[#211D1B] text-white shadow-sm'
                        : 'border-[#E7E1DD] bg-[#F8F7F6] text-[#5E5853] hover:border-[#211D1B]/30 hover:bg-white hover:text-[#211D1B]'
                    }`}
                  >
                    <span>{label}</span>
                    {regionId !== 'all' && (
                      <span
                        className={`font-mono text-[10px] ${
                          active ? 'text-white/85' : 'text-[#6E6761]'
                        }`}
                      >
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <span className="shrink-0 font-mono text-[11px] font-medium text-[#6E6761] tabular-nums">
              {filteredTissues.length} {copy.matchesCount}
            </span>
          </div>

          {/* Compact Live Results Strip */}
          <div className="mt-3">
            {filteredTissues.length > 0 ? (
              <div
                className="no-scrollbar flex gap-2 overflow-x-auto pb-1"
                role="list"
                aria-label={lang === 'zh' ? '匹配的解剖与关节模型' : 'Matching anatomical rigs'}
              >
                {filteredTissues.map((tissue) => {
                  const isFree = FREE_TISSUE_IDS.includes(tissue.id);
                  const isSelected = selectedTissueId === tissue.id;
                  const primaryRegion = tissue.regions[0];
                  const regionBadge = primaryRegion
                    ? regionLabels[primaryRegion]
                    : lang === 'zh'
                      ? '全身 / 微观'
                      : 'Systemic / Micro';
                  const chapterCode = `CH ${String(tissue.chapterId).padStart(2, '0')}`;

                  return (
                    <button
                      key={tissue.id}
                      type="button"
                      role="listitem"
                      onClick={() => onSelectModule(tissue.id)}
                      className={`group flex min-w-[205px] max-w-[240px] shrink-0 flex-col justify-between rounded-xl border p-2.5 text-left transition-all hover:border-[#BB4D4D]/55 hover:bg-[#F7F2EF]/65 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#BB4D4D]/40 ${
                        isSelected
                          ? 'border-[#BB4D4D] bg-[#F7F2EF] shadow-sm'
                          : 'border-[#E7E1DD] bg-[#F8F7F6]/60'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="font-mono text-[10px] font-semibold text-[#6E6761]">
                          {chapterCode}
                        </span>
                        <div className="flex items-center gap-1">
                          <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-medium text-[#5E5853] ring-1 ring-[#E7E1DD]">
                            {regionBadge}
                          </span>
                          {isFree ? (
                            <span className="rounded bg-[#EAF6EF] px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-[#2E8B57]">
                              {copy.freeBadge}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-0.5 rounded bg-[#F9ECEC] px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-[#BB4D4D]">
                              {!isPro && <Lock className="h-2.5 w-2.5" />}
                              {copy.proBadge}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="mt-1.5 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-[#211D1B]">
                            {tissue.name[lang]}
                          </p>
                          <p className="truncate text-[11px] text-[#5E5853]">
                            {tissue.tagline[lang]}
                          </p>
                        </div>
                        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#6E6761] transition-transform group-hover:translate-x-0.5 group-hover:text-[#BB4D4D]" />
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-[#E7E1DD] bg-[#F8F7F6] px-3.5 py-2.5 text-xs text-[#5E5853]">
                <span>{copy.emptyResults}</span>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="font-semibold text-[#BB4D4D] hover:underline"
                >
                  {copy.clearFilters}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
