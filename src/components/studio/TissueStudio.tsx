import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { TISSUES, TISSUE_MAP } from '../../data/tissues';
import {
  DEFAULT_LAYERS,
  type ContractionMode,
  type Lang,
  type LayerState,
  type TissueCategory,
  type TissueId,
} from '../../types/anatomy';
import { exportPngFile, exportSvgFile } from '../../utils/exportSvg';
import { TissueStageRenderer } from '../animations/TissueStageRenderer';
import { AnatomyInspector } from './AnatomyInspector';
import { StudioControls } from './StudioControls';

export interface TissueStudioProps {
  selectedTissueId: TissueId;
  onSelectTissue: (id: TissueId) => void;
  lang: Lang;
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

export const TissueStudio: React.FC<TissueStudioProps> = ({
  selectedTissueId,
  onSelectTissue,
  lang,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [isPlaying, setIsPlaying] = useState(true);
  const [phase, setPhase] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [mode, setMode] = useState<ContractionMode>('concentric');
  const [layers, setLayers] = useState<LayerState>(() => ({ ...DEFAULT_LAYERS }));

  const stageWrapperRef = useRef<HTMLDivElement>(null);

  const selectedTissue = TISSUE_MAP[selectedTissueId] ?? TISSUES[0];
  const effectiveMode: ContractionMode = selectedTissue.supportsContractionModes
    ? mode
    : 'concentric';

  // Smooth 60fps requestAnimationFrame loop
  useEffect(() => {
    if (!isPlaying) return;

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
  }, [isPlaying, speed]);

  const filteredTissues = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return TISSUES.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.name.en.toLowerCase().includes(q) ||
        item.name.zh.toLowerCase().includes(q) ||
        item.latinName.toLowerCase().includes(q) ||
        item.tagline.en.toLowerCase().includes(q) ||
        item.tagline.zh.toLowerCase().includes(q) ||
        item.tissueTypeLabel.en.toLowerCase().includes(q) ||
        item.tissueTypeLabel.zh.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, categoryFilter]);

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
    setLayers({ ...DEFAULT_LAYERS });
  }, []);

  const getStageSvg = useCallback((): SVGSVGElement | null => {
    return stageWrapperRef.current?.querySelector('svg') ?? null;
  }, []);

  const handleExportSvg = useCallback(() => {
    const svg = getStageSvg();
    if (!svg) return;
    exportSvgFile(svg, `kineatlas-${selectedTissue.id}`);
  }, [getStageSvg, selectedTissue.id]);

  const handleExportPng = useCallback(() => {
    const svg = getStageSvg();
    if (!svg) return;
    void exportPngFile(svg, `kineatlas-${selectedTissue.id}`, 2);
  }, [getStageSvg, selectedTissue.id]);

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

          <div className="mt-4 flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
            {/* Search Input */}
            <div className="relative w-full shrink-0 sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E8781]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  lang === 'zh'
                    ? '搜索肌肉、骨骼、器官...'
                    : 'Search muscles, organs...'
                }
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
                onClick={() => {
                  setSearchQuery('');
                  setCategoryFilter('all');
                }}
                className="font-semibold text-[#BB4D4D] hover:underline"
              >
                {lang === 'zh' ? '重置筛选' : 'Clear filters'}
              </button>
            </div>
          )}
        </div>

        {/* Main 12-Column Workbench */}
        <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* Left 7 Cols: Interactive Blueprint Stage + Controls */}
          <div className="space-y-4 lg:col-span-7">
            <div className="overflow-hidden rounded-xl border border-[#E7E1DD] bg-white shadow-[0_10px_30px_rgba(33,29,27,0.04)]">
              {/* Stage Header Strip (never overlaps SVG callout labels) */}
              <div className="flex items-center justify-between gap-2 border-b border-[#E7E1DD] bg-[#F8F7F6]/85 px-3.5 py-2">
                <div className="inline-flex items-center gap-2">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      isPlaying ? 'animate-pulse bg-[#BB4D4D]' : 'bg-[#8E8781]'
                    }`}
                  />
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#211D1B] tabular-nums">
                    {modePillLabel} · {String(phasePct).padStart(2, '0')}%
                  </span>
                </div>
                <span className="font-mono text-[10px] font-medium text-[#5E5853]">
                  PLATE {String(selectedTissue.chapterId).padStart(2, '0')} · 600×480
                </span>
              </div>

              {/* Blueprint Grid Stage */}
              <div className="blueprint-grid relative aspect-[5/4] w-full overflow-hidden bg-white">
                {/* Live Animated SVG Specimen */}
                <div
                  ref={stageWrapperRef}
                  className="flex h-full w-full items-center justify-center p-2 sm:p-4"
                >
                  <TissueStageRenderer
                    tissueId={selectedTissue.id}
                    phase={phase}
                    mode={effectiveMode}
                    layers={layers}
                    lang={lang}
                  />
                </div>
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
              layers={layers}
              onToggleLayer={handleToggleLayer}
              onResetLayers={handleResetLayers}
              onExportSvg={handleExportSvg}
              onExportPng={handleExportPng}
              lang={lang}
            />
          </div>

          {/* Right 5 Cols: Anatomical Monograph Inspector */}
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
