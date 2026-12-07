import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Lock, RotateCcw, Search, X } from 'lucide-react';
import { UI_TEXT } from '../../data/i18n';
import { TISSUES, TISSUE_MAP } from '../../data/tissues';
import {
  DEFAULT_LAYERS,
  type ContractionMode,
  type JointRegion,
  type Lang,
  type LayerState,
  type StageViewMode,
  type TissueCategory,
  type TissueId,
} from '../../types/anatomy';
import { FREE_TISSUE_IDS, PRO_ONLY_LAYERS } from '../../types/auth';
import { exportPngFile, exportSvgFile } from '../../utils/exportSvg';
import { TissueStageRenderer } from '../animations/TissueStageRenderer';
import { REGION_FILTER_IDS, matchesTissueSearch } from '../sections/FieldManualDirectory';
import { AnatomyInspector } from './AnatomyInspector';
import { StudioControls } from './StudioControls';

export interface TissueStudioProps {
  selectedTissueId: TissueId;
  onSelectTissue: (id: TissueId) => void;
  lang: Lang;
  isPro?: boolean;
  onRequireUpgrade?: (reason: string) => void;
  onOpenFieldManual?: () => void;
  searchQuery?: string;
  onSearchQueryChange?: (q: string) => void;
  regionFilter?: 'all' | JointRegion;
  onRegionFilterChange?: (region: 'all' | JointRegion) => void;
}

type CategoryFilter = 'all' | TissueCategory;

const CATEGORY_FILTERS: Array<{
  id: CategoryFilter;
  en: string;
  zh: string;
  dotColor?: string;
}> = [
  { id: 'all', en: 'All', zh: '全部' },
  { id: 'skeletal', en: 'Skeletal', zh: '骨骼肌', dotColor: '#BB4D4D' },
  { id: 'joint', en: 'Joints', zh: '关节运动', dotColor: '#2E66B8' },
  { id: 'tendon', en: 'Tendon', zh: '肌腱筋膜', dotColor: '#C99A49' },
  { id: 'organ', en: 'Organ', zh: '内脏器官', dotColor: '#2E8B57' },
  { id: 'micro', en: 'Micro', zh: '微观肌节', dotColor: '#7C5CBA' },
];

const CATEGORY_DOT_COLORS: Record<TissueCategory, string> = {
  skeletal: '#BB4D4D',
  joint: '#2E66B8',
  tendon: '#C99A49',
  organ: '#2E8B57',
  micro: '#7C5CBA',
};

const MODE_LABELS: Record<ContractionMode, { en: string; zh: string }> = {
  concentric: { en: 'Concentric', zh: '向心收缩' },
  eccentric: { en: 'Eccentric', zh: '离心控制' },
  isometric: { en: 'Isometric', zh: '等长张力' },
};

function createInitialLayers(isPro: boolean): LayerState {
  if (isPro) return { ...DEFAULT_LAYERS };
  const next = { ...DEFAULT_LAYERS };
  for (const key of PRO_ONLY_LAYERS) {
    next[key] = false;
  }
  return next;
}

export const TissueStudio: React.FC<TissueStudioProps> = ({
  selectedTissueId,
  onSelectTissue,
  lang,
  isPro = true,
  onRequireUpgrade,
  onOpenFieldManual,
  searchQuery: controlledSearchQuery,
  onSearchQueryChange,
  regionFilter: controlledRegionFilter,
  onRegionFilterChange,
}) => {
  const [internalSearchQuery, setInternalSearchQuery] = useState('');
  const [internalRegionFilter, setInternalRegionFilter] = useState<'all' | JointRegion>('all');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [isPlaying, setIsPlaying] = useState(true);
  const [phase, setPhase] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [mode, setMode] = useState<ContractionMode>('concentric');
  const [stageView, setStageView] = useState<StageViewMode>('primary');
  const [layers, setLayers] = useState<LayerState>(() => createInitialLayers(isPro));

  const searchQuery =
    controlledSearchQuery !== undefined ? controlledSearchQuery : internalSearchQuery;
  const setSearchQuery = useCallback(
    (next: string) => {
      if (onSearchQueryChange) {
        onSearchQueryChange(next);
      } else {
        setInternalSearchQuery(next);
      }
    },
    [onSearchQueryChange],
  );

  const regionFilter =
    controlledRegionFilter !== undefined ? controlledRegionFilter : internalRegionFilter;
  const setRegionFilter = useCallback(
    (next: 'all' | JointRegion) => {
      if (onRegionFilterChange) {
        onRegionFilterChange(next);
      } else {
        setInternalRegionFilter(next);
      }
    },
    [onRegionFilterChange],
  );

  const stageWrapperRef = useRef<HTMLDivElement>(null);
  const prevSelectedTissueIdRef = useRef<TissueId>(selectedTissueId);

  const selectedTissue = TISSUE_MAP[selectedTissueId] ?? TISSUES[0];
  const isTissueLocked = !isPro && !FREE_TISSUE_IDS.includes(selectedTissue.id);
  const effectiveMode: ContractionMode =
    !selectedTissue.supportsContractionModes || !isPro ? 'concentric' : mode;

  // Automatically clear conflicting categoryFilter if selectedTissueId changes externally
  useEffect(() => {
    setStageView('primary');
    if (prevSelectedTissueIdRef.current === selectedTissueId) return;
    prevSelectedTissueIdRef.current = selectedTissueId;
    const target = TISSUE_MAP[selectedTissueId];
    if (target && categoryFilter !== 'all' && target.category !== categoryFilter) {
      setCategoryFilter('all');
    }
  }, [selectedTissueId, categoryFilter]);

  const effectiveLayers = useMemo<LayerState>(() => {
    if (isPro) return layers;
    const next = { ...layers };
    for (const key of PRO_ONLY_LAYERS) {
      next[key] = false;
    }
    return next;
  }, [isPro, layers]);

  // Clear locked Pro layers/modes immediately if user logs out or downgrades
  useEffect(() => {
    if (isPro) return;
    setLayers((prev) => {
      const hasLockedOn = PRO_ONLY_LAYERS.some((k) => prev[k]);
      if (!hasLockedOn) return prev;
      const next = { ...prev };
      for (const key of PRO_ONLY_LAYERS) {
        next[key] = false;
      }
      return next;
    });
    setMode((prev) => (prev === 'concentric' ? prev : 'concentric'));
  }, [isPro]);

  // Smooth 60fps requestAnimationFrame loop
  useEffect(() => {
    if (!isPlaying || isTissueLocked) return;

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;
      setPhase((prev) => (prev + dt * 0.28 * speed) % 1);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isPlaying, isTissueLocked, speed]);

  const filteredTissues = useMemo(() => {
    return TISSUES.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) {
        return false;
      }
      if (regionFilter !== 'all' && !item.regions.includes(regionFilter)) {
        return false;
      }
      return matchesTissueSearch(item, searchQuery);
    });
  }, [searchQuery, regionFilter, categoryFilter]);

  const hasActiveFilters =
    searchQuery.trim() !== '' || regionFilter !== 'all' || categoryFilter !== 'all';

  const handleClearAllFilters = useCallback(() => {
    setSearchQuery('');
    setRegionFilter('all');
    setCategoryFilter('all');
  }, [setRegionFilter, setSearchQuery]);

  const handleTogglePlay = useCallback(() => {
    setIsPlaying((prev) => !prev);
  }, []);

  const handlePhaseChange = useCallback((nextPhase: number) => {
    const normalized = ((nextPhase % 1) + 1) % 1;
    setPhase(normalized);
  }, []);

  const handleStepFrame = useCallback((delta: number) => {
    setIsPlaying(false);
    setPhase((prev) => (((prev + delta / 60) % 1) + 1) % 1);
  }, []);

  const handleToggleLayer = useCallback((key: keyof LayerState) => {
    setLayers((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const handleResetLayers = useCallback(() => {
    setLayers(createInitialLayers(isPro));
  }, [isPro]);

  const getStageSvg = useCallback((): SVGSVGElement | null => {
    return stageWrapperRef.current?.querySelector('svg') ?? null;
  }, []);

  const handleExportSvg = useCallback(() => {
    if (isTissueLocked) {
      onRequireUpgrade?.(
        lang === 'zh'
          ? `解锁「${selectedTissue.name.zh}」后即可导出无水印矢量图`
          : `Unlock ${selectedTissue.name.en} to export clean SVG plates`,
      );
      return;
    }
    const svg = getStageSvg();
    if (!svg) return;
    exportSvgFile(
      svg,
      `anatoflow-${selectedTissue.id}`,
      isPro ? undefined : 'AnatoFlow · anatoflow.com',
    );
  }, [
    getStageSvg,
    isPro,
    isTissueLocked,
    lang,
    onRequireUpgrade,
    selectedTissue.id,
    selectedTissue.name.en,
    selectedTissue.name.zh,
  ]);

  const handleExportPng = useCallback(() => {
    if (isTissueLocked) {
      onRequireUpgrade?.(
        lang === 'zh'
          ? `解锁「${selectedTissue.name.zh}」后即可导出无水印高清 PNG`
          : `Unlock ${selectedTissue.name.en} to export HD PNG plates`,
      );
      return;
    }
    const svg = getStageSvg();
    if (!svg) return;
    void exportPngFile(
      svg,
      `anatoflow-${selectedTissue.id}`,
      2,
      isPro ? undefined : 'AnatoFlow · anatoflow.com',
    );
  }, [
    getStageSvg,
    isPro,
    isTissueLocked,
    lang,
    onRequireUpgrade,
    selectedTissue.id,
    selectedTissue.name.en,
    selectedTissue.name.zh,
  ]);

  const handleJumpChapter = useCallback(() => {
    document.getElementById('chapters')?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  const phasePct = Math.round((((phase % 1) + 1) % 1) * 100);
  const modePillLabel = selectedTissue.supportsContractionModes
    ? MODE_LABELS[effectiveMode][lang]
    : lang === 'zh'
      ? '固有节律'
      : 'Intrinsic Cycle';

  return (
    <section
      id="studio"
      className="scroll-mt-16 border-b border-[#E7E1DD] bg-[#FFFFFF] py-14 sm:py-16 lg:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Studio Header Bar: Title + Search + Category Filter Pills */}
        <div className="border-b border-[#E7E1DD] pb-5">
          <div>
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#BB4D4D]">
              {lang === 'zh' ? '交互式解剖动力学工作室' : 'INTERACTIVE TISSUE STUDIO'}
            </span>
            <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-[#211D1B] sm:text-3xl">
              {lang === 'zh'
                ? '实时起止点、力矢量与生物力学标本台'
                : 'Live Origins, Insertions & Motion Workbench'}
            </h2>
          </div>

          <div className="mt-4 space-y-2.5">
            <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
              {/* Search Input */}
              <div className="flex items-center gap-2">
                <div className="relative min-w-0 flex-1 sm:w-72 sm:flex-none">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E8781]" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={UI_TEXT[lang].studio.searchPlaceholder}
                    aria-label={
                      lang === 'zh'
                        ? '筛选解剖结构'
                        : 'Search muscles, bones, organs'
                    }
                    className="h-9 w-full rounded-lg border border-[#E7E1DD] bg-[#F8F7F6] pl-9 pr-8 text-xs text-[#211D1B] placeholder:text-[#8E8781] focus:border-[#BB4D4D] focus:bg-white focus:outline-none"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label={lang === 'zh' ? '清除搜索' : 'Clear search'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8E8781] hover:text-[#211D1B]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={handleClearAllFilters}
                    className="inline-flex h-9 shrink-0 items-center gap-1 rounded-lg border border-[#E7E1DD] bg-[#F8F7F6] px-2.5 text-xs font-semibold text-[#5E5853] transition-colors hover:border-[#BB4D4D]/40 hover:bg-white hover:text-[#BB4D4D]"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>{UI_TEXT[lang].fieldManual.clearFilters}</span>
                  </button>
                )}
              </div>

              {/* Category Pills */}
              <div className="flex flex-wrap items-center gap-1.5">
                {CATEGORY_FILTERS.map((cat) => {
                  const active = categoryFilter === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategoryFilter(cat.id)}
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                        active
                          ? 'border-[#211D1B] bg-[#211D1B] text-white'
                          : 'border-[#E7E1DD] bg-[#F8F7F6] text-[#5E5853] hover:border-[#211D1B]/30 hover:bg-white hover:text-[#211D1B]'
                      }`}
                    >
                      {cat.dotColor && (
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: cat.dotColor }}
                        />
                      )}
                      <span>{lang === 'zh' ? cat.zh : cat.en}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Joint Region Filter Pills (composes via logical AND with categoryFilter) */}
            <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
              <span className="mr-1 shrink-0 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#8E8781]">
                {lang === 'zh' ? '关节分区' : 'Region'}
              </span>
              {REGION_FILTER_IDS.map((regionId) => {
                const active = regionFilter === regionId;
                return (
                  <button
                    key={regionId}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setRegionFilter(regionId)}
                    className={`inline-flex shrink-0 items-center rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                      active
                        ? 'border-[#BB4D4D] bg-[#F9ECEC] text-[#BB4D4D]'
                        : 'border-[#E7E1DD] bg-white text-[#5E5853] hover:border-[#BB4D4D]/35 hover:text-[#211D1B]'
                    }`}
                  >
                    {UI_TEXT[lang].regions[regionId]}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Selectable Tissue Strip */}
        <div className="mt-4">
          {filteredTissues.length > 0 ? (
            <div
              className="no-scrollbar flex gap-2 overflow-x-auto pb-1.5"
              role="listbox"
              aria-label={lang === 'zh' ? '选择解剖标本' : 'Select anatomical specimen'}
            >
              {filteredTissues.map((item) => {
                const isSelected = item.id === selectedTissue.id;
                const dotColor = CATEGORY_DOT_COLORS[item.category];
                const isItemProLocked = !isPro && !FREE_TISSUE_IDS.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => onSelectTissue(item.id)}
                    className={`group flex shrink-0 items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-left transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#BB4D4D]/40 ${
                      isSelected
                        ? 'border-[#BB4D4D] bg-[#F7F2EF] shadow-sm'
                        : 'border-[#E7E1DD] bg-white hover:border-[#211D1B]/25 hover:bg-[#F8F7F6]'
                    }`}
                  >
                    <span
                      className="mt-1.5 h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: dotColor }}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-xs font-bold whitespace-nowrap ${
                            isSelected ? 'text-[#211D1B]' : 'text-[#211D1B]/90'
                          }`}
                        >
                          {item.name[lang]}
                        </span>
                        <span className="font-mono text-[10px] text-[#8E8781]">
                          {String(item.chapterId).padStart(2, '0')}
                        </span>
                        {isItemProLocked && (
                          <span className="inline-flex items-center gap-0.5 rounded bg-[#F9ECEC] px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-[#BB4D4D]">
                            <Lock className="h-2.5 w-2.5" />
                            PRO
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 truncate font-serif text-[11px] italic text-[#5E5853] max-w-[175px]">
                        {item.latinName}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="flex items-center justify-between rounded-xl border border-dashed border-[#E7E1DD] bg-[#F8F7F6] px-4 py-3 text-xs text-[#5E5853]">
              <span>
                {lang === 'zh'
                  ? '没有匹配该筛选条件的解剖标本。'
                  : 'No anatomical specimens match your current filter.'}
              </span>
              <button
                type="button"
                onClick={handleClearAllFilters}
                className="font-semibold text-[#BB4D4D] hover:underline"
              >
                {UI_TEXT[lang].fieldManual.clearFilters}
              </button>
            </div>
          )}
        </div>

        {/* Main 12-Column Workbench (Clean 2-Column Desktop / 1-Column Mobile) */}
        <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch">
          {/* Left 7 Cols: Interactive Blueprint Stage + Controls */}
          <div className="flex flex-col gap-4 lg:col-span-7">
            <div className="overflow-hidden rounded-xl border border-[#E7E1DD] bg-white shadow-[0_10px_30px_rgba(33,29,27,0.04)]">
              {/* Stage Header Strip (never overlaps SVG callout labels) */}
              <div className="flex items-center justify-between gap-2 border-b border-[#E7E1DD] bg-[#F8F7F6]/85 px-3.5 py-2">
                <div className="inline-flex items-center gap-2">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      isPlaying && !isTissueLocked ? 'animate-pulse bg-[#BB4D4D]' : 'bg-[#8E8781]'
                    }`}
                  />
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#211D1B] tabular-nums">
                    {modePillLabel} · {String(phasePct).padStart(2, '0')}%
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {selectedTissue.viewModes && (
                    <div
                      role="group"
                      aria-label={lang === 'zh' ? '切换观察视角' : 'Switch viewing angle'}
                      className="inline-flex items-center rounded-full border border-[#E7E1DD] bg-white p-0.5"
                    >
                      <button
                        type="button"
                        onClick={() => setStageView('primary')}
                        className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold transition-colors ${
                          stageView === 'primary'
                            ? 'bg-[#211D1B] text-white'
                            : 'text-[#5E5853] hover:text-[#211D1B]'
                        }`}
                      >
                        {selectedTissue.viewModes.primary[lang]}
                      </button>
                      <button
                        type="button"
                        onClick={() => setStageView('coronal')}
                        className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold transition-colors ${
                          stageView === 'coronal'
                            ? 'bg-[#BB4D4D] text-white'
                            : 'text-[#5E5853] hover:text-[#211D1B]'
                        }`}
                      >
                        {selectedTissue.viewModes.coronal[lang]}
                      </button>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => onOpenFieldManual?.()}
                    className="inline-flex items-center gap-1 rounded-full border border-[#BB4D4D]/25 bg-[#F9ECEC] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#BB4D4D] transition-colors hover:bg-[#BB4D4D] hover:text-white"
                  >
                    <BookOpen className="h-3 w-3" />
                    <span>{lang === 'zh' ? '实践速查卡' : 'Field Card'}</span>
                  </button>
                  <span className="hidden font-mono text-[10px] font-medium text-[#5E5853] sm:inline">
                    PLATE {String(selectedTissue.chapterId).padStart(2, '0')} · 600×480
                  </span>
                </div>
              </div>

              {/* Blueprint Grid Stage */}
              <div className="blueprint-grid relative aspect-[5/4] w-full overflow-hidden bg-white">
                {/* Live Animated SVG Specimen */}
                <div
                  ref={stageWrapperRef}
                  className={`flex h-full w-full items-center justify-center p-2 sm:p-4 transition-all duration-300 ${
                    isTissueLocked ? 'pointer-events-none select-none opacity-35 blur-[1.5px]' : ''
                  }`}
                >
                  <TissueStageRenderer
                    tissueId={selectedTissue.id}
                    phase={phase}
                    mode={effectiveMode}
                    layers={effectiveLayers}
                    lang={lang}
                    viewMode={stageView}
                  />
                </div>

                {isTissueLocked && (
                  <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#F8F7F6]/45 p-4 backdrop-blur-[2px]">
                    <div className="w-full max-w-md rounded-2xl border border-[#E7E1DD] bg-white/95 p-5 text-center shadow-[0_20px_50px_rgba(33,29,27,0.12)] backdrop-blur-md sm:p-6">
                      <div className="mx-auto inline-flex items-center gap-1.5 rounded-full border border-[#BB4D4D]/25 bg-[#F9ECEC] px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#BB4D4D]">
                        <Lock className="h-3 w-3" />
                        <span>{lang === 'zh' ? 'PRO 专属组织' : 'PRO SPECIMEN'}</span>
                      </div>

                      <h3 className="mt-3 text-lg font-extrabold tracking-tight text-[#211D1B] sm:text-xl">
                        {lang === 'zh' ? 'Pro 专属人体组织动效' : 'Pro Anatomical Tissue Rig'}
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#5E5853] sm:text-[13px]">
                        {lang === 'zh'
                          ? '实践卡（触诊 / 筛查 / 处方）、完整起止点与三重视角专著笔记仍可免费查阅。升级 Pro 即可实时拖拽操控当前动效：'
                          : 'Full Field Card (palpation, screening, drills), origin, insertion, and clinical notes remain open. Unlock Pro to scrub this live rig:'}
                      </p>

                      <div className="mt-3 inline-flex items-center gap-2 rounded-lg border border-[#E7E1DD] bg-[#F8F7F6] px-3 py-1.5 font-mono text-xs font-semibold text-[#211D1B]">
                        <span>
                          {lang === 'zh'
                            ? '¥99 永久买断（北体/校园码 ¥69）'
                            : '$39 Lifetime'}
                        </span>
                      </div>

                      <div className="mt-4 flex flex-col gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            onRequireUpgrade?.(
                              lang === 'zh'
                                ? `解锁「${selectedTissue.name.zh}」及全部 16 组动画`
                                : `Unlock ${selectedTissue.name.en} and all 16 tissue rigs`,
                            )
                          }
                          className="inline-flex w-full items-center justify-center rounded-full bg-[#BB4D4D] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#A33D3D] sm:text-sm"
                        >
                          {lang === 'zh'
                            ? '立即解锁全部 16 组动画 →'
                            : 'Unlock All 16 Tissue Rigs →'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onRequireUpgrade?.(
                              lang === 'zh'
                                ? '输入 7天体验码或兑换码解锁 Pro 动效'
                                : 'Enter a 7-day trial or redemption code',
                            )
                          }
                          className="inline-flex w-full items-center justify-center rounded-full border border-[#E7E1DD] bg-white px-4 py-2 text-xs font-semibold text-[#211D1B] transition-colors hover:border-[#211D1B]/30 hover:bg-[#F8F7F6]"
                        >
                          {lang === 'zh'
                            ? '输入 7天体验码 / 兑换码'
                            : 'Enter 7-Day Trial / Redeem Code'}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Bottom Stage Legend Strip */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E7E1DD] bg-[#F8F7F6] px-4 py-2.5 text-[11px] text-[#5E5853]">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#2E66B8]" />
                    <span>{lang === 'zh' ? '起点 (Origin)' : 'Origin (Fixed)'}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#2E8B57]" />
                    <span>{lang === 'zh' ? '止点 (Insertion)' : 'Insertion (Moving)'}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#BB4D4D]" />
                    <span>{lang === 'zh' ? '肌纤维 / 力矢量' : 'Contractile Force'}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#C99A49]" />
                    <span>{lang === 'zh' ? '肌腱 / 几何轴' : 'Tendon / Axis'}</span>
                  </span>
                </div>

                <span className="font-mono text-[10px] uppercase tracking-wider text-[#8E8781]">
                  {lang === 'zh' ? '矢量可导出' : 'VECTOR READY'}
                </span>
              </div>
            </div>

            {/* Studio Controls directly beneath Stage */}
            <div>
              <StudioControls
                isPlaying={isPlaying}
                onTogglePlay={handleTogglePlay}
                phase={phase}
                onPhaseChange={handlePhaseChange}
                onStepFrame={handleStepFrame}
                speed={speed}
                onSpeedChange={setSpeed}
                mode={effectiveMode}
                onModeChange={setMode}
                supportsContractionModes={selectedTissue.supportsContractionModes}
                layers={effectiveLayers}
                onToggleLayer={handleToggleLayer}
                onResetLayers={handleResetLayers}
                onExportSvg={handleExportSvg}
                onExportPng={handleExportPng}
                lang={lang}
                isPro={isPro}
                onRequireUpgrade={onRequireUpgrade}
              />
            </div>
          </div>

          {/* Right 5 Cols: Monograph Inspector */}
          <div className="lg:col-span-5">
            <AnatomyInspector
              tissue={selectedTissue}
              phase={phase}
              mode={effectiveMode}
              lang={lang}
              onJumpChapter={handleJumpChapter}
            />
          </div>
        </div>
      </div>
    </section>
  );
};
