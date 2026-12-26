import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  Check,
  Compass,
  Dumbbell,
  Link2,
  Palette,
  Stethoscope,
  Zap,
  Droplets,
  GitMerge,
} from 'lucide-react';
import type { ContractionMode, Lang, TissueSpec } from '../../types/anatomy';
import { clamp } from '../../utils/kinematics';
import { buildRoutePath } from '../../utils/routing';

export interface AnatomyInspectorProps {
  tissue: TissueSpec;
  phase: number;
  mode: ContractionMode;
  lang: Lang;
  onJumpChapter?: (chapterId: number) => void;
}

type PerspectiveTab = 'artist' | 'sports' | 'medical';
type MobileSectionTab = 'summary' | 'mechanics' | 'notes';

const MOBILE_SECTION_TABS: Array<{
  id: MobileSectionTab;
  en: string;
  zh: string;
}> = [
  { id: 'summary', en: 'Summary & O/I', zh: '起止与功能' },
  { id: 'mechanics', en: 'Mechanics & Neuro', zh: '力学与神经' },
  { id: 'notes', en: '3-Lens Notes', zh: '三重视角' },
];

const PERSPECTIVE_TABS: Array<{
  id: PerspectiveTab;
  en: string;
  zh: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'artist', en: 'For Artists', zh: '艺术造型', icon: Palette },
  { id: 'sports', en: 'Sports & Rehab', zh: '运动康复', icon: Dumbbell },
  { id: 'medical', en: 'Medical Study', zh: '医学精要', icon: Stethoscope },
];

const INSPECTOR_LENS_KEY = 'anatoflow_inspector_lens';

function loadInspectorLens(): PerspectiveTab {
  if (typeof window === 'undefined') return 'artist';
  try {
    const saved = window.localStorage.getItem(INSPECTOR_LENS_KEY);
    if (saved === 'artist' || saved === 'sports' || saved === 'medical') {
      return saved;
    }
  } catch {
    // Ignore storage errors
  }
  return 'artist';
}

export const AnatomyInspector: React.FC<AnatomyInspectorProps> = ({
  tissue,
  phase,
  mode,
  lang,
  onJumpChapter,
}) => {
  const [activeTab, setActiveTab] = useState<PerspectiveTab>(loadInspectorLens);
  const [mobileSection, setMobileSection] = useState<MobileSectionTab>('summary');
  const [copiedLink, setCopiedLink] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(INSPECTOR_LENS_KEY, activeTab);
    } catch {
      // Ignore storage errors
    }
  }, [activeTab]);

  useEffect(() => {
    setCopiedLink(false);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = null;
    }
  }, [tissue.id]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleCopyLink = useCallback(async () => {
    const shareUrl = `https://anatoflow.com${buildRoutePath(tissue.id, lang, true)}`;
    let copied = false;
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(shareUrl);
        copied = true;
      } catch {
        copied = false;
      }
    }
    if (!copied && typeof document !== 'undefined') {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = shareUrl;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        copied = document.execCommand('copy');
        document.body.removeChild(textarea);
      } catch {
        copied = false;
      }
    }
    if (copied) {
      setCopiedLink(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedLink(false);
        copyTimerRef.current = null;
      }, 1800);
    }
  }, [lang, tissue.id]);

  const metricValue = tissue.telemetry.metricValue(phase, mode);
  const stateLabel = tissue.telemetry.stateLabel(phase, mode)[lang];
  const rawStrain = tissue.telemetry.strainPercent(phase, mode);
  const strainPct = clamp(Math.round(rawStrain), 0, 100);
  const chapterCode = `CH ${String(tissue.chapterId).padStart(2, '0')}`;

  return (
    <aside className="flex h-full flex-col rounded-xl border border-[#E7E1DD] bg-white">
      {/* Header Monograph Title */}
      <div className="rounded-t-xl border-b border-[#E7E1DD] bg-[#F8F7F6] px-4 py-3.5 sm:px-5 sm:py-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E1DD] bg-white px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-[#5E5853]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#BB4D4D]" />
            {tissue.tissueTypeLabel[lang]}
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                void handleCopyLink();
              }}
              aria-label={
                lang === 'zh'
                  ? `复制「${tissue.name.zh}」分享链接`
                  : `Copy share link for ${tissue.name.en}`
              }
              title={
                lang === 'zh' ? '复制本标本直达链接' : 'Copy direct link to specimen'
              }
              className={`inline-flex min-h-[30px] items-center gap-1 rounded-md border px-2.5 py-0.5 text-[11px] font-semibold transition-colors ${
                copiedLink
                  ? 'border-[#2E8B57]/40 bg-[#EAF6EF] text-[#1E6B4B]'
                  : 'border-[#E7E1DD] bg-white text-[#5E5853] hover:border-[#BB4D4D]/40 hover:text-[#BB4D4D]'
              }`}
            >
              {copiedLink ? (
                <>
                  <Check className="h-3 w-3 shrink-0" />
                  <span>{lang === 'zh' ? '已复制' : 'Copied'}</span>
                </>
              ) : (
                <>
                  <Link2 className="h-3 w-3 shrink-0" />
                  <span>{lang === 'zh' ? '复制链接' : 'Copy Link'}</span>
                </>
              )}
            </button>

            {onJumpChapter ? (
              <button
                type="button"
                onClick={() => onJumpChapter(tissue.chapterId)}
                className="inline-flex min-h-[30px] items-center gap-1 rounded-md border border-[#E7E1DD] bg-white px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#5E5853] transition-colors hover:border-[#BB4D4D]/40 hover:text-[#BB4D4D]"
              >
                <span>{chapterCode}</span>
                <ArrowUpRight className="h-3 w-3" />
              </button>
            ) : (
              <span className="rounded-md border border-[#E7E1DD] bg-white px-2 py-0.5 font-mono text-[11px] font-medium text-[#5E5853]">
                {chapterCode}
              </span>
            )}
          </div>
        </div>

        <h3 className="mt-2 text-xl font-bold tracking-tight text-[#211D1B] sm:mt-2.5 sm:text-2xl">
          {tissue.name[lang]}
        </h3>
        <p className="mt-0.5 font-serif text-sm italic text-[#5E5853] sm:text-base">
          {tissue.latinName}
        </p>
        <p className="mt-1.5 text-xs leading-relaxed text-[#5E5853] sm:mt-2 sm:text-sm">
          {tissue.tagline[lang]}
        </p>
      </div>

      {/* Real-time Telemetry Strip */}
      <div className="border-b border-[#E7E1DD] bg-[#F7F2EF]/60 px-4 py-3 sm:px-5 sm:py-3.5">
        <div className="flex items-baseline justify-between gap-3">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#6E6761]">
            <Activity className="h-3.5 w-3.5 text-[#BB4D4D]" />
            <span>{tissue.telemetry.metricLabel[lang]}</span>
          </div>
          <span className="rounded bg-white px-2 py-0.5 font-mono text-[11px] font-medium text-[#211D1B] ring-1 ring-[#E7E1DD]">
            {stateLabel}
          </span>
        </div>

        <div className="mt-2 flex items-end justify-between gap-4">
          <span className="font-mono text-2xl font-semibold tracking-tight text-[#211D1B] tabular-nums">
            {metricValue}
          </span>
          <span className="font-mono text-xs font-medium text-[#5E5853] tabular-nums">
            {lang === 'zh' ? '张力 / 应变' : 'Strain'}: {strainPct}%
          </span>
        </div>

        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#E7E1DD]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#C99A49] via-[#BB4D4D] to-[#A33D3D] transition-[width] duration-75 ease-out"
            style={{ width: `${strainPct}%` }}
          />
        </div>
      </div>

      {/* Mobile Segmented Quick-View Tabs (<lg only) */}
      <div className="border-b border-[#E7E1DD] bg-[#F8F7F6] px-3 py-2 lg:hidden">
        <div
          role="tablist"
          aria-label={lang === 'zh' ? '解剖详单分页' : 'Inspector quick-view sections'}
          className="grid grid-cols-3 gap-1 rounded-lg border border-[#E7E1DD] bg-white p-1"
        >
          {MOBILE_SECTION_TABS.map((sec) => {
            const active = mobileSection === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setMobileSection(sec.id)}
                className={`inline-flex min-h-[38px] items-center justify-center rounded-md px-1.5 py-1 text-[11px] font-semibold transition-colors ${
                  active
                    ? 'bg-[#211D1B] text-white shadow-sm'
                    : 'text-[#6E6761] hover:bg-[#F8F7F6] hover:text-[#211D1B]'
                }`}
              >
                <span className="truncate">{lang === 'zh' ? sec.zh : sec.en}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Body Sections (1-tap tabbed on <lg mobile; full monograph stack on lg: desktop) */}
      <div className="flex flex-1 flex-col gap-4 p-4 sm:p-5">
        {/* Section 1: Summary & O/I */}
        <div
          className={
            mobileSection === 'summary' ? 'space-y-4' : 'hidden lg:block lg:space-y-4'
          }
        >
          {/* Origin & Insertion Color-Coded Cards */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-[#2E66B8]/20 bg-[#EAF1FB]/65 p-3">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#2E66B8]">
                <span className="h-2 w-2 rounded-full bg-[#2E66B8]" />
                <span>{lang === 'zh' ? '起点 (Origin)' : 'Origin'}</span>
              </div>
              <ul className="mt-1.5 space-y-1">
                {tissue.origin.map((item, idx) => (
                  <li
                    key={idx}
                    className="text-xs leading-relaxed text-[#211D1B]"
                  >
                    {item[lang]}
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-lg border border-[#2E8B57]/20 bg-[#EAF6EF]/65 p-3">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#1E6B4B]">
                <span className="h-2 w-2 rounded-full bg-[#2E8B57]" />
                <span>{lang === 'zh' ? '止点 (Insertion)' : 'Insertion'}</span>
              </div>
              <ul className="mt-1.5 space-y-1">
                {tissue.insertion.map((item, idx) => (
                  <li
                    key={idx}
                    className="text-xs leading-relaxed text-[#211D1B]"
                  >
                    {item[lang]}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Primary Actions */}
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#6E6761]">
              {lang === 'zh' ? '主要力学功能' : 'Primary Actions'}
            </div>
            <ul className="mt-1.5 space-y-1">
              {tissue.actions.map((act, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2 text-xs leading-relaxed text-[#211D1B]"
                >
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#BB4D4D]" />
                  <span>{act[lang]}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Section 2: Mechanics & Neuro */}
        <div
          className={
            mobileSection === 'mechanics' ? 'space-y-4' : 'hidden lg:block lg:space-y-4'
          }
        >
          {/* Anatomical Metadata Grid */}
          <div className="grid grid-cols-1 gap-2.5 rounded-lg border border-[#E7E1DD] bg-[#F8F7F6] p-3 text-xs sm:grid-cols-2">
            <div>
              <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[#6E6761]">
                <Zap className="h-3 w-3 text-[#9A7127]" />
                <span>{lang === 'zh' ? '神经支配' : 'Innervation'}</span>
              </div>
              <p className="mt-0.5 leading-snug text-[#211D1B]">
                {tissue.innervation[lang]}
              </p>
            </div>

            <div>
              <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[#6E6761]">
                <Droplets className="h-3 w-3 text-[#BB4D4D]" />
                <span>{lang === 'zh' ? '血液供应' : 'Blood Supply'}</span>
              </div>
              <p className="mt-0.5 leading-snug text-[#211D1B]">
                {tissue.bloodSupply[lang]}
              </p>
            </div>

            <div>
              <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[#6E6761]">
                <GitMerge className="h-3 w-3 text-[#2E8B57]" />
                <span>{lang === 'zh' ? '协同结构' : 'Synergists'}</span>
              </div>
              <p className="mt-0.5 leading-snug text-[#211D1B]">
                {tissue.synergists[lang]}
              </p>
            </div>

            <div>
              <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[#6E6761]">
                <GitMerge className="h-3 w-3 rotate-180 text-[#2E66B8]" />
                <span>{lang === 'zh' ? '拮抗结构' : 'Antagonists'}</span>
              </div>
              <p className="mt-0.5 leading-snug text-[#211D1B]">
                {tissue.antagonists[lang]}
              </p>
            </div>
          </div>

          {/* Mechanical Analogy Callout */}
          <div className="rounded-lg border-l-2 border-[#C99A49] bg-[#FBF4E6]/70 px-3.5 py-2.5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#9A7127]">
              <Compass className="h-3.5 w-3.5" />
              <span>{lang === 'zh' ? '力学类比' : 'Mechanical Analogy'}</span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#211D1B]">
              {tissue.mechanicalAnalogy[lang]}
            </p>
          </div>
        </div>

        {/* Section 3: 3-Tab Perspective Notes Switcher */}
        <div
          className={
            mobileSection === 'notes' ? 'block' : 'hidden lg:block'
          }
        >
          <div className="rounded-lg border border-[#E7E1DD] bg-[#F8F7F6] p-1">
            <div
              className="grid grid-cols-3 gap-1"
              role="tablist"
              aria-label={lang === 'zh' ? '学科视角笔记' : 'Perspective study notes'}
            >
              {PERSPECTIVE_TABS.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-[11px] font-semibold transition-all ${
                      active
                        ? 'bg-white text-[#211D1B] shadow-sm'
                        : 'text-[#5E5853] hover:text-[#211D1B]'
                    }`}
                  >
                    <Icon className={`h-3.5 w-3.5 shrink-0 ${active ? 'text-[#BB4D4D]' : 'text-[#6E6761]'}`} />
                    <span className="truncate">{lang === 'zh' ? tab.zh : tab.en}</span>
                  </button>
                );
              })}
            </div>

            <div
              role="tabpanel"
              className="mt-1.5 rounded-md bg-white p-3 text-xs leading-relaxed text-[#211D1B]"
            >
              {tissue.notes[activeTab][lang]}
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
};
