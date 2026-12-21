import React, { useEffect, useMemo, useRef } from 'react';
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
import { FieldCardPanel } from './FieldCardPanel';

export interface FieldManualModalProps {
  open: boolean;
  onClose: () => void;
  lang: Lang;
  selectedTissueId: TissueId;
  onSelectTissue: (id: TissueId) => void;
  onOpenInStudio: (id: TissueId) => void;
  searchQuery: string;
  onSearchQueryChange: (q: string) => void;
  regionFilter: 'all' | JointRegion;
  onRegionFilterChange: (region: 'all' | JointRegion) => void;
  isPro?: boolean;
}

export const FieldManualModal: React.FC<FieldManualModalProps> = ({
  open,
  onClose,
  lang,
  selectedTissueId,
  onSelectTissue,
  onOpenInStudio,
  searchQuery,
  onSearchQueryChange,
  regionFilter,
  onRegionFilterChange,
  isPro = false,
}) => {
  const copy = UI_TEXT[lang].fieldManual;
  const regionLabels = UI_TEXT[lang].regions;

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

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

  const tissueButtonRefs = useRef<Partial<Record<TissueId, HTMLButtonElement | null>>>({});

  useEffect(() => {
    if (!open) return;
    const activeBtn = tissueButtonRefs.current[selectedTissueId];
    if (activeBtn && typeof activeBtn.scrollIntoView === 'function') {
      activeBtn.scrollIntoView({
        block: 'nearest',
        inline: 'center',
        behavior: 'smooth',
      });
    }
  }, [open, selectedTissueId, filteredTissues.length]);

  if (!open) {
    return null;
  }

  const activeTissue =
    TISSUE_MAP[selectedTissueId] ?? filteredTissues[0] ?? TISSUES[0];
  const hasActiveFilter = searchQuery.trim() !== '' || regionFilter !== 'all';
  const isSelectedInFiltered = filteredTissues.some(
    (item) => item.id === activeTissue.id,
  );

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
    if (
      e.key === 'Enter' &&
      searchQuery.trim() !== '' &&
      filteredTissues.length > 0
    ) {
      e.preventDefault();
      onSelectTissue(filteredTissues[0].id);
    }
  };

  return (
    <div
      id="field-manual-modal"
      role="dialog"
      aria-modal="true"
      aria-label={copy.title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[70] flex items-center justify-center bg-[#151210]/70 p-2.5 backdrop-blur-sm sm:p-5"
    >
      <div className="flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-[#E7E1DD] bg-[#F8F7F6] shadow-2xl">
        {/* Top Modal Header + Search & Region Filters */}
        <div className="border-b border-[#E7E1DD] bg-white px-4 py-3.5 sm:px-6 sm:py-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#BB4D4D]">
                <BookOpen className="h-3.5 w-3.5 shrink-0" />
                <span>{copy.eyebrow}</span>
              </div>
              <h2 className="mt-0.5 text-base font-extrabold tracking-tight text-[#211D1B] sm:text-xl">
                {copy.title}
              </h2>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label={lang === 'zh' ? '关闭实践手册' : 'Close Field Manual'}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#E7E1DD] bg-[#F8F7F6] text-[#5E5853] transition-colors hover:border-[#211D1B]/30 hover:bg-white hover:text-[#211D1B]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Search Row */}
          <div className="mt-3 flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E6761]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => handleSearchInputChange(e.target.value)}
                onKeyDown={handleSearchKeyDown}
                placeholder={copy.searchPlaceholder}
                aria-label={copy.searchPlaceholder}
                className="min-h-[38px] w-full rounded-xl border border-[#E7E1DD] bg-[#F8F7F6] pl-9 pr-10 text-xs text-[#211D1B] placeholder:text-[#6E6761] focus:border-[#BB4D4D] focus:bg-white focus:outline-none sm:text-[13px]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchQueryChange('')}
                  aria-label={lang === 'zh' ? '清除关键词' : 'Clear query'}
                  className="absolute right-1 top-1/2 inline-flex min-h-[36px] min-w-[36px] -translate-y-1/2 items-center justify-center rounded-full text-[#6E6761] hover:bg-[#E7E1DD]/50 hover:text-[#211D1B]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {hasActiveFilter && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-xl border border-[#E7E1DD] bg-[#F8F7F6] px-3 text-xs font-semibold text-[#5E5853] transition-colors hover:border-[#BB4D4D]/40 hover:bg-white hover:text-[#BB4D4D]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{copy.clearFilters}</span>
              </button>
            )}
          </div>

          {/* Quick Clinical Scenario Chips */}
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            <span className="mr-1 inline-flex items-center gap-1 text-[11px] font-semibold text-[#6E6761]">
              <Sparkles className="h-3 w-3 text-[#C99A49]" />
              <span>{copy.quickTagLabel}:</span>
            </span>
            {copy.quickChips.map((chip) => {
              const active =
                searchQuery.trim().toLowerCase() ===
                chip.query.trim().toLowerCase();
              return (
                <button
                  key={chip.query}
                  type="button"
                  onClick={() => handleChipClick(chip.query)}
                  className={`inline-flex min-h-[38px] items-center rounded-full border px-3 py-1 text-[11px] font-medium transition-colors ${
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

          {/* Joint Region Filter Pills */}
          <div className="no-scrollbar mt-2.5 flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {REGION_FILTER_IDS.map((regionId) => {
              const active = regionFilter === regionId;
              return (
                <button
                  key={regionId}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onRegionFilterChange(regionId)}
                  className={`inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                    active
                      ? 'border-[#211D1B] bg-[#211D1B] text-white'
                      : 'border-[#E7E1DD] bg-white text-[#5E5853] hover:border-[#211D1B]/35 hover:text-[#211D1B]'
                  }`}
                >
                  <span>{regionLabels[regionId]}</span>
                  <span
                    className={`font-mono text-[10px] ${
                      active ? 'text-white/75' : 'text-[#6E6761]'
                    }`}
                  >
                    {regionCounts[regionId]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Modal Body: Left Module Directory (4 Cols) + Right Field Card (8 Cols) */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
            {/* Left 4 Cols: Module Directory */}
            <div className="min-w-0 lg:col-span-4">
              <div className="mb-2 flex items-center justify-between px-0.5">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#6E6761]">
                  {lang === 'zh'
                    ? `匹配组织 (${filteredTissues.length})`
                    : `Matched Modules (${filteredTissues.length})`}
                </span>
                <span className="font-mono text-[10px] text-[#6E6761]">
                  {lang === 'zh' ? '点击切换速查卡' : 'Select to inspect'}
                </span>
              </div>

              {hasActiveFilter && filteredTissues.length > 0 && !isSelectedInFiltered && (
                <div
                  role="status"
                  className="mb-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#C99A49]/40 bg-white px-3 py-2 text-[11px] text-[#5E5853]"
                >
                  <span>
                    {lang === 'zh'
                      ? '当前显示筛选结果，所选模块不在列表内。'
                      : 'Showing filtered results — selection is outside filter.'}
                  </span>
                  <button
                    type="button"
                    onClick={() => onSelectTissue(filteredTissues[0].id)}
                    className="inline-flex min-h-[38px] shrink-0 items-center rounded-full border border-[#BB4D4D]/35 bg-[#F9ECEC]/60 px-3 text-[11px] font-bold text-[#BB4D4D] transition-colors hover:bg-[#F9ECEC]"
                  >
                    {lang === 'zh' ? '切换至首个匹配项' : 'Switch to first match'}
                  </button>
                </div>
              )}

              {filteredTissues.length > 0 ? (
                <div
                  role="listbox"
                  aria-label={copy.title}
                  className="no-scrollbar flex gap-2 overflow-x-auto pb-1 lg:max-h-[60vh] lg:flex-col lg:overflow-y-auto lg:overflow-x-visible lg:pr-1"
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
                        className={`group flex min-w-[205px] shrink-0 flex-col rounded-xl border px-3.5 py-2.5 text-left transition-all lg:min-w-0 ${
                          isSelected
                            ? 'border-[#BB4D4D] bg-white shadow-sm ring-1 ring-[#BB4D4D]/25'
                            : 'border-[#E7E1DD] bg-white/80 hover:border-[#211D1B]/30 hover:bg-white'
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
                          <span className="truncate text-xs font-extrabold text-[#211D1B] sm:text-[13px]">
                            {item.name[lang]}
                          </span>
                          <ArrowRight
                            className={`h-3.5 w-3.5 shrink-0 transition-transform ${
                              isSelected
                                ? 'text-[#BB4D4D] translate-x-0.5'
                                : 'text-[#6E6761] group-hover:text-[#BB4D4D]'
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
                    className="mt-2 inline-flex min-h-[38px] items-center font-semibold text-[#BB4D4D] hover:underline"
                  >
                    {copy.clearFilters}
                  </button>
                </div>
              )}
            </div>

            {/* Right 8 Cols: Selected Field Card + Studio Jump CTA */}
            <div className="min-w-0 space-y-3 lg:col-span-8">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E7E1DD] bg-white px-4 py-3">
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-[#211D1B] sm:text-sm">
                    {activeTissue.name[lang]}
                  </div>
                  <div className="truncate text-[11px] text-[#5E5853]">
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
                      ? '在动态工作室查看 60fps 动画'
                      : 'Open Live 60fps Rig in Studio'}
                  </span>
                </button>
              </div>

              <FieldCardPanel tissue={activeTissue} lang={lang} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
