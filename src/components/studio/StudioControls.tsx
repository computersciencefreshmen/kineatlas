import React from 'react';
import {
  Play,
  Pause,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Download,
  Lock,
} from 'lucide-react';
import type { ContractionMode, Lang, LayerState } from '../../types/anatomy';
import { PRO_ONLY_LAYERS } from '../../types/auth';
import { triggerHaptic } from '../../utils/platform';

export interface StudioControlsProps {
  isPlaying: boolean;
  onTogglePlay: () => void;
  phase: number;
  onPhaseChange: (p: number) => void;
  onStepFrame: (delta: number) => void;
  speed: number;
  onSpeedChange: (s: number) => void;
  mode: ContractionMode;
  onModeChange: (m: ContractionMode) => void;
  supportsContractionModes: boolean;
  layers: LayerState;
  onToggleLayer: (key: keyof LayerState) => void;
  onResetLayers: () => void;
  onExportSvg: () => void;
  onExportPng: () => void;
  lang: Lang;
  isPro?: boolean;
  onRequireUpgrade?: (reason: string) => void;
}

const SPEED_OPTIONS = [0.25, 0.5, 1, 2] as const;

const MODE_OPTIONS: Array<{
  id: ContractionMode;
  en: string;
  zh: string;
}> = [
  { id: 'concentric', en: 'Concentric', zh: '向心收缩' },
  { id: 'eccentric', en: 'Eccentric', zh: '离心控制' },
  { id: 'isometric', en: 'Isometric', zh: '等长张力' },
];

interface LayerChipDef {
  key: keyof LayerState;
  en: string;
  zh: string;
  dotColors: [string] | [string, string];
}

const LAYER_CHIPS: LayerChipDef[] = [
  {
    key: 'originInsertion',
    en: 'Origin & Insertion',
    zh: '起止点',
    dotColors: ['#2E66B8', '#2E8B57'],
  },
  {
    key: 'vectors',
    en: 'Force Vectors',
    zh: '力矢量',
    dotColors: ['#BB4D4D'],
  },
  {
    key: 'onionSkin',
    en: 'Onion-Skin',
    zh: '运动残影',
    dotColors: ['#64748B'],
  },
  {
    key: 'simplifiedForm',
    en: 'Simplified Form',
    zh: '简明几何体',
    dotColors: ['#C99A49'],
  },
  {
    key: 'deepLayer',
    en: 'Deep Layer',
    zh: '深层结构',
    dotColors: ['#7C5CBA'],
  },
  {
    key: 'labels',
    en: 'Labels',
    zh: '解剖标注',
    dotColors: ['#211D1B'],
  },
];

export const StudioControls: React.FC<StudioControlsProps> = ({
  isPlaying,
  onTogglePlay,
  phase,
  onPhaseChange,
  onStepFrame,
  speed,
  onSpeedChange,
  mode,
  onModeChange,
  supportsContractionModes,
  layers,
  onToggleLayer,
  onResetLayers,
  onExportSvg,
  onExportPng,
  lang,
  isPro = true,
  onRequireUpgrade,
}) => {
  const normalizedPhase = ((phase % 1) + 1) % 1;
  const frameIndex = Math.min(59, Math.max(0, Math.floor(normalizedPhase * 60)));
  const frameDisplay = `${String(frameIndex + 1).padStart(2, '0')} / 60`;
  const scrubberValue = Math.round(normalizedPhase * 599);

  return (
    <div className="rounded-xl border border-[#E7E1DD] bg-[#F8F7F6] p-3.5 sm:p-4 space-y-3.5">
      {/* Row 1: Transport, 60-frame scrubber, and Speed */}
      <div className="flex flex-wrap items-center justify-between gap-2 sm:flex-nowrap sm:gap-3">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={
              isPlaying
                ? lang === 'zh'
                  ? '暂停动画'
                  : 'Pause motion'
                : lang === 'zh'
                  ? '播放动画'
                  : 'Play motion'
            }
            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              isPlaying
                ? 'bg-[#211D1B] text-white hover:bg-[#37312E]'
                : 'bg-[#BB4D4D] text-white hover:bg-[#A33D3D]'
            }`}
          >
            {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            <span>
              {isPlaying
                ? lang === 'zh'
                  ? '暂停'
                  : 'Pause'
                : lang === 'zh'
                  ? '播放'
                  : 'Play'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              void triggerHaptic('selection');
              onStepFrame(-1);
            }}
            title={lang === 'zh' ? '上一帧 (-1)' : 'Step back 1 frame (-1)'}
            className="inline-flex min-h-[38px] items-center gap-0.5 rounded-lg border border-[#E7E1DD] bg-white px-2.5 text-xs font-mono font-medium text-[#211D1B] transition-colors hover:border-[#211D1B]/30 hover:bg-[#F7F2EF]"
          >
            <ChevronLeft className="h-3.5 w-3.5 text-[#5E5853]" />
            <span>-1</span>
          </button>

          <button
            type="button"
            onClick={() => {
              void triggerHaptic('selection');
              onStepFrame(1);
            }}
            title={lang === 'zh' ? '下一帧 (+1)' : 'Step forward 1 frame (+1)'}
            className="inline-flex min-h-[38px] items-center gap-0.5 rounded-lg border border-[#E7E1DD] bg-white px-2.5 text-xs font-mono font-medium text-[#211D1B] transition-colors hover:border-[#211D1B]/30 hover:bg-[#F7F2EF]"
          >
            <span>+1</span>
            <ChevronRight className="h-3.5 w-3.5 text-[#5E5853]" />
          </button>
        </div>

        {/* Scrubber */}
        <div className="order-last flex min-h-[38px] w-full basis-full items-center gap-2.5 rounded-lg border border-[#E7E1DD] bg-white px-3 py-1.5 sm:order-none sm:w-auto sm:min-w-[160px] sm:flex-1 sm:basis-auto">
          <input
            type="range"
            min={0}
            max={599}
            step={1}
            value={scrubberValue}
            onChange={(e) => onPhaseChange(Number(e.target.value) / 600)}
            aria-label={lang === 'zh' ? '运动相位滑块' : 'Motion phase scrubber'}
            className="kine-scrubber w-full"
          />
          <span className="shrink-0 font-mono text-[11px] font-medium text-[#5E5853] tabular-nums">
            {frameDisplay}
          </span>
        </div>

        {/* Speed selector */}
        <div
          className="flex shrink-0 items-center rounded-lg border border-[#E7E1DD] bg-white p-0.5"
          role="group"
          aria-label={lang === 'zh' ? '播放速度' : 'Playback speed'}
        >
          {SPEED_OPTIONS.map((opt) => {
            const active = Math.abs(speed - opt) < 0.001;
            return (
              <button
                key={opt}
                type="button"
                onClick={() => onSpeedChange(opt)}
                className={`inline-flex min-h-[38px] items-center justify-center rounded-md px-2 py-1 font-mono text-[11px] font-medium transition-colors tabular-nums ${
                  active
                    ? 'bg-[#211D1B] text-white'
                    : 'text-[#5E5853] hover:bg-[#F7F2EF] hover:text-[#211D1B]'
                }`}
              >
                {opt}×
              </button>
            );
          })}
        </div>
      </div>

      {/* Row 2: Contraction Mode + Export */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[#E7E1DD]/80 pt-3">
        <div className="flex max-w-full flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6E6761]">
            {lang === 'zh' ? '力学模式' : 'Mode'}
          </span>

          <div className="flex max-w-full flex-wrap items-center rounded-lg border border-[#E7E1DD] bg-white p-0.5">
            {MODE_OPTIONS.map((item) => {
              const isModeLocked =
                !isPro &&
                supportsContractionModes &&
                (item.id === 'eccentric' || item.id === 'isometric');
              const active = supportsContractionModes && !isModeLocked && mode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={!supportsContractionModes}
                  onClick={() => {
                    if (isModeLocked) {
                      onRequireUpgrade?.(
                        lang === 'zh'
                          ? `${item.zh}模式为 Pro 专属功能`
                          : `${item.en} contraction mode is a Pro feature`,
                      );
                      return;
                    }
                    void triggerHaptic('selection');
                    onModeChange(item.id);
                  }}
                  className={`inline-flex min-h-[38px] items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                    !supportsContractionModes
                      ? 'cursor-not-allowed text-[#6E6761]/70'
                      : isModeLocked
                        ? 'text-[#6E6761] hover:bg-[#F7F2EF] hover:text-[#211D1B]'
                        : active
                          ? 'bg-[#BB4D4D] text-white shadow-sm'
                          : 'text-[#5E5853] hover:bg-[#F7F2EF] hover:text-[#211D1B]'
                  }`}
                >
                  {isModeLocked && <Lock className="h-3 w-3 text-[#6E6761]" />}
                  <span>{lang === 'zh' ? item.zh : item.en}</span>
                </button>
              );
            })}
          </div>

          {!supportsContractionModes && (
            <span className="inline-flex min-h-[38px] items-center gap-1 rounded-md bg-[#F7F2EF] px-2.5 py-1 text-[11px] text-[#5E5853]">
              <Lock className="h-3 w-3 text-[#6E6761]" />
              {lang === 'zh'
                ? '该组织采用固有生理节律周期'
                : 'Intrinsic cycle (non-voluntary / structural)'}
            </span>
          )}
        </div>

        {/* Export actions */}
        <div className="flex flex-wrap items-center gap-1.5">
          {!isPro && (
            <button
              type="button"
              onClick={() =>
                onRequireUpgrade?.(
                  lang === 'zh'
                    ? '升级 Pro 解锁无水印高清 PNG / SVG 导出'
                    : 'Upgrade to Pro for watermark-free PNG / SVG export',
                )
              }
              className="inline-flex min-h-[38px] items-center gap-1 rounded-md border border-[#BB4D4D]/25 bg-[#F9ECEC] px-2.5 py-1 text-[10px] font-semibold text-[#BB4D4D] transition-colors hover:bg-[#F5DFDF]"
            >
              <Lock className="h-2.5 w-2.5" />
              <span>{lang === 'zh' ? 'Pro 无水印' : 'Pro Clean'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onExportPng}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#E7E1DD] bg-white px-3 py-1.5 text-xs font-medium text-[#211D1B] transition-colors hover:border-[#211D1B]/30 hover:bg-[#F7F2EF]"
          >
            <Download className="h-3.5 w-3.5 text-[#5E5853]" />
            <span className="font-mono text-[11px]">PNG</span>
          </button>
          <button
            type="button"
            onClick={onExportSvg}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#E7E1DD] bg-white px-3 py-1.5 text-xs font-medium text-[#211D1B] transition-colors hover:border-[#211D1B]/30 hover:bg-[#F7F2EF]"
          >
            <Download className="h-3.5 w-3.5 text-[#5E5853]" />
            <span className="font-mono text-[11px]">SVG</span>
          </button>
        </div>
      </div>

      {/* Row 3: 6 Layer Toggles + Reset */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E7E1DD]/80 pt-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[11px] font-semibold uppercase tracking-wider text-[#6E6761]">
            {lang === 'zh' ? '图层' : 'Layers'}
          </span>
          {LAYER_CHIPS.map((chip) => {
            const isLayerLocked = !isPro && PRO_ONLY_LAYERS.includes(chip.key);
            const active = !isLayerLocked && layers[chip.key];
            return (
              <button
                key={chip.key}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  if (isLayerLocked) {
                    onRequireUpgrade?.(
                      lang === 'zh'
                        ? `「${chip.zh}」解剖图层为 Pro 专属功能`
                        : `${chip.en} dissection layer is a Pro feature`,
                    );
                    return;
                  }
                  void triggerHaptic('selection');
                  onToggleLayer(chip.key);
                }}
                className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-all ${
                  isLayerLocked
                    ? 'border-[#E7E1DD] bg-[#F8F7F6] text-[#6E6761] hover:border-[#BB4D4D]/35 hover:text-[#211D1B]'
                    : active
                      ? 'border-[#211D1B]/25 bg-white text-[#211D1B] shadow-sm'
                      : 'border-[#E7E1DD] bg-transparent text-[#6E6761] hover:bg-white/60 hover:text-[#5E5853]'
                }`}
              >
                <span className="inline-flex items-center -space-x-1">
                  {chip.dotColors.map((color, idx) => (
                    <span
                      key={idx}
                      className="h-2 w-2 rounded-full ring-1 ring-white transition-opacity"
                      style={{
                        backgroundColor: color,
                        opacity: active ? 1 : 0.4,
                      }}
                    />
                  ))}
                </span>
                <span>{lang === 'zh' ? chip.zh : chip.en}</span>
                {isLayerLocked && <Lock className="h-3 w-3 text-[#6E6761]" />}
              </button>
            );
          })}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <span className="hidden font-mono text-[10px] font-medium text-[#6E6761] lg:inline-flex">
            {lang === 'zh' ? 'Space 播放/暂停 · ← → 逐帧' : 'Space Play · ← → Step'}
          </span>
          <button
            type="button"
            onClick={onResetLayers}
            className="inline-flex min-h-[38px] items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-medium text-[#5E5853] transition-colors hover:bg-white hover:text-[#211D1B]"
          >
            <RotateCcw className="h-3 w-3" />
            <span>{lang === 'zh' ? '重置图层' : 'Reset'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
