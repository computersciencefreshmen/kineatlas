import { useEffect, useMemo, useRef } from 'react';
import {
  ArrowRight,
  BookOpen,
  Lock,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { UI_TEXT } from '../../data/i18n';
import { TISSUES, TISSUE_MAP } from '../../data/tissues';
import type { JointRegion, Lang, TissueId } from '../../types/anatomy';
import { FREE_TISSUE_IDS } from '../../types/auth';
import {
  matchesTissueSearch,
  REGION_FILTER_IDS,
} from '../sections/FieldManualDirectory';
import { FieldCardPanel } from '../studio/FieldCardPanel';

interface NativeManualViewProps {
  lang: Lang;
  selectedTissueId: TissueId;
  onSelectTissue: (id: TissueId) => void;
  onOpenInStudio: (id: TissueId) => void;
  searchQuery: string;
  onSearchQueryChange: (q: string) => void;
  regionFilter: 'all' | JointRegion;
  onRegionFilterChange: (region: 'all' | JointRegion) => void;
  isPro: boolean;
}

export function NativeManualView({
  lang,
  selectedTissueId,
  onSelectTissue,
  onOpenInStudio,
  searchQuery,
  onSearchQueryChange,
  regionFilter,
  onRegionFilterChange,
  isPro,
}: NativeManualViewProps) {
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

  const activeTissue =
    TISSUE_MAP[selectedTissueId] ?? filteredTissues[0] ?? TISSUES[0];
  const hasActiveFilter = searchQuery.trim() !== '' || regionFilter !== 'all';
  const isSelectedInFiltered = filteredTissues.some(
    (item) => item.id === activeTissue.id,
  );
  const tissueButtonRefs = useRef<Partial<Record<TissueId, HTMLButtonElement | null>>>({});

  useEffect(() => {
    const activeBtn = tissueButtonRefs.current[selectedTissueId];
    if (activeBtn && typeof activeBtn.scrollIntoView === 'function') {
      activeBtn.scrollIntoView({
        block: 'nearest',
        inline: 'center',
        behavior: 'smooth',
      });
    }
  }, [selectedTissueId, filteredTissues.length]);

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

  return (
    <div className="bg-[#F8F7F6] px-3.5 py-4 sm:px-6">
      <div className="mx-auto max-w-4xl space-y-4">
        {/* Manual Intro & Search Header */}
        <div className="rounded-2xl border border-[#E7E1DD] bg-white p-4 shadow-sm">
          <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#BB4D4D]">
            <BookOpen className="h-3.5 w-3.5 shrink-0" />
            <span>{copy.eyebrow}</span>
          </div>
          <h2 className="mt-1 text-lg font-extrabold tracking-tight text-[#211D1B]">
            {copy.title}
          </h2>

          {/* Search Bar */}
          <div className="mt-3 flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E6761]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => handleSearchInputChange(e.target.value)}
                placeholder={copy.searchPlaceholder}
                aria-label={copy.searchPlaceholder}
                className="min-h-[38px] w-full rounded-xl border border-[#E7E1DD] bg-[#F8F7F6] pl-9 pr-10 text-xs text-[#211D1B] placeholder:text-[#6E6761] focus:border-[#BB4D4D] focus:bg-white focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchQueryChange('')}
                  aria-label={lang === 'zh' ? '清除关键词' : 'Clear query'}
                  className="absolute right-1 top-1/2 inline-flex min-h-[36px] min-w-[36px] -translate-y-1/2 items-center justify-center rounded-full text-[#6E6761] hover:text-[#211D1B]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {hasActiveFilter && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-xl border border-[#E7E1DD] bg-[#F8F7F6] px-3 text-xs font-semibold text-[#5E5853] hover:border-[#BB4D4D]/40 hover:text-[#BB4D4D]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{lang === 'zh' ? '重置' : 'Reset'}</span>
              </button>
            )}
          </div>

          {/* Quick Scenario Chips */}
          <div className="no-scrollbar mt-2.5 flex items-center gap-1.5 overflow-x-auto pb-0.5">
            <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-[#6E6761]">
              <Sparkles className="h-3 w-3 text-[#C99A49]" />
            </span>
            {copy.quickChips.map((chip) => {
              const active =
                searchQuery.trim().toLowerCase() === chip.query.trim().toLowerCase();
              return (
                <button
                  key={chip.query}
                  type="button"
                  onClick={() => handleChipClick(chip.query)}
                  className={`inline-flex min-h-[38px] shrink-0 items-center rounded-full border px-3 py-1 text-[11px] font-medium transition-colors ${
                    active
                      ? 'border-[#BB4D4D] bg-[#F9ECEC] text-[#BB4D4D]'
                      : 'border-[#E7E1DD] bg-[#F8F7F6] text-[#5E5853] hover:border-[#BB4D4D]/40 hover:bg-white'
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>

          {/* Region Pills */}
          <div className="no-scrollbar mt-2 flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {REGION_FILTER_IDS.map((regionId) => {
              const active = regionFilter === regionId;
              return (
                <button
                  key={regionId}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onRegionFilterChange(regionId)}
                  className={`inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors ${
                    active
                      ? 'border-[#211D1B] bg-[#211D1B] text-white'
                      : 'border-[#E7E1DD] bg-white text-[#5E5853] hover:border-[#211D1B]/35 hover:text-[#211D1B]'
                  }`}
                >
                  <span>{regionLabels[regionId]}</span>
                  <span className={`font-mono text-[10px] ${active ? 'text-white/75' : 'text-[#6E6761]'}`}>
                    {regionCounts[regionId]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Filter Exclusion Notice */}
        {hasActiveFilter && filteredTissues.length > 0 && !isSelectedInFiltered && (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#C99A49]/40 bg-[#FAF8F5] px-3.5 py-2 text-xs text-[#5E5853]"
          >
            <span>
              {lang === 'zh'
                ? '当前显示筛选结果，所选模块不在当前列表中。'
                : 'Showing filtered results — active module is outside this filter.'}
            </span>
            <button
              type="button"
              onClick={() => onSelectTissue(filteredTissues[0].id)}
              className="inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-full border border-[#BB4D4D]/35 bg-white px-3 text-[11px] font-bold text-[#BB4D4D] transition-colors hover:bg-[#F9ECEC]"
            >
              <span>{lang === 'zh' ? '切换至首个匹配项' : 'Switch to first match'}</span>
            </button>
          </div>
        )}

        {/* Horizontal Module Selector */}
        {filteredTissues.length > 0 ? (
          <div
            role="listbox"
            aria-label={copy.title}
            className="no-scrollbar flex gap-2 overflow-x-auto pb-1"
          >
            {filteredTissues.map((item) => {
              const isSelected = item.id === activeTissue.id;
              const isFree = FREE_TISSUE_IDS.includes(item.id);
              const locked = !isPro && !isFree;
              return (
                <button
                  key={item.id}
                  ref={(el) => {
                    tissueButtonRefs.current[item.id] = el;
                  }}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => onSelectTissue(item.id)}
                  className={`group flex min-w-[185px] shrink-0 flex-col rounded-xl border px-3.5 py-2.5 text-left transition-all ${
                    isSelected
                      ? 'border-[#BB4D4D] bg-white shadow-sm ring-1 ring-[#BB4D4D]/25'
                      : 'border-[#E7E1DD] bg-white/85'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] font-semibold text-[#6E6761]">
                      CH {String(item.chapterId).padStart(2, '0')}
                    </span>
                    {locked ? (
                      <span className="inline-flex items-center gap-0.5 rounded bg-[#F9ECEC] px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#BB4D4D]">
                        <Lock className="h-2.5 w-2.5" />
                        PRO
                      </span>
                    ) : (
                      <span className="rounded bg-[#EAF6EF] px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#2E8B57]">
                        {isPro ? 'PRO' : 'FREE'}
                      </span>
                    )}
                  </div>
                  <div className="mt-1 flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-extrabold text-[#211D1B]">
                      {item.name[lang]}
                    </span>
                    <ArrowRight
                      className={`h-3.5 w-3.5 shrink-0 ${
                        isSelected ? 'text-[#BB4D4D]' : 'text-[#6E6761]'
                      }`}
                    />
                  </div>
                  <span className="truncate font-serif text-[11px] italic text-[#6E6761]">
                    {item.latinName}
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-[#E7E1DD] bg-white p-4 text-center text-xs text-[#5E5853]">
            <p>{copy.emptyResults}</p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="mt-2 font-semibold text-[#BB4D4D] hover:underline"
            >
              {copy.clearFilters}
            </button>
          </div>
        )}

        {/* Active Module Studio Jump Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E7E1DD] bg-white px-4 py-3 shadow-sm">
          <div className="min-w-0 flex-1">
            <div className="text-sm font-extrabold text-[#211D1B]">
              {activeTissue.name[lang]}
            </div>
            <div className="truncate text-xs text-[#5E5853]">
              {activeTissue.tagline[lang]}
            </div>
          </div>
          <button
            type="button"
            onClick={() => onOpenInStudio(activeTissue.id)}
            className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full bg-[#BB4D4D] px-4 py-2 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[#A33D3D]"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            <span>
              {lang === 'zh'
                ? '在工作室查看 60fps 实时动画'
                : 'Open 60fps Rig in Studio'}
            </span>
          </button>
        </div>

        {/* Full Field Card Panel */}
        <FieldCardPanel tissue={activeTissue} lang={lang} />
      </div>
    </div>
  );
}
