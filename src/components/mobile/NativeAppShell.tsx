import { useEffect } from 'react';
import { Crown, Globe, Sparkles } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import type { JointRegion, Lang, TissueId } from '../../types/anatomy';
import { TrialConversionBanner } from '../growth/TrialConversionBanner';
import { CurriculumGrid } from '../sections/CurriculumGrid';
import { ExamQuizSection } from '../sections/ExamQuizSection';
import { TissueStudio } from '../studio/TissueStudio';
import { MobileBottomNav, type MobileTabId } from './MobileBottomNav';
import { NativeAccountView } from './NativeAccountView';
import { NativeManualView } from './NativeManualView';

interface NativeAppShellProps {
  lang: Lang;
  onToggleLang: () => void;
  activeTab: MobileTabId;
  onSelectTab: (tab: MobileTabId) => void;
  selectedTissueId: TissueId;
  onSelectTissue: (id: TissueId) => void;
  onJumpToStudioRig: (id?: TissueId) => void;
  searchQuery: string;
  onSearchQueryChange: (q: string) => void;
  regionFilter: 'all' | JointRegion;
  onRegionFilterChange: (region: 'all' | JointRegion) => void;
  onOpenCheatSheet: () => void;
}

const TAB_TITLES: Record<MobileTabId, { en: string; zh: string }> = {
  studio: { en: 'Studio', zh: '工作室' },
  manual: { en: 'Field Manual', zh: '实践手册' },
  quiz: { en: '50-Q Exam Quiz', zh: '50题自测' },
  atlas: { en: '15-Ch Atlas', zh: '15章图谱' },
  account: { en: 'Account', zh: '我的档案' },
};

export function NativeAppShell({
  lang,
  onToggleLang,
  activeTab,
  onSelectTab,
  selectedTissueId,
  onSelectTissue,
  onJumpToStudioRig,
  searchQuery,
  onSearchQueryChange,
  regionFilter,
  onRegionFilterChange,
  onOpenCheatSheet,
}: NativeAppShellProps) {
  const {
    user,
    isPro,
    isAdmin,
    sessionKickedMessage,
    clearSessionKickedMessage,
    openAuthModal,
    openUpgradeModal,
  } = useAuth();

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [activeTab]);

  const isZh = lang === 'zh';

  return (
    <div id="top" className="flex min-h-screen flex-col overflow-x-clip bg-[#F8F7F6] pb-24 text-[#211D1B]">
      {/* Compact Sticky App Bar */}
      <header className="pt-safe sticky top-0 z-50 border-b border-[#E7E1DD] bg-[#F8F7F6]/95 backdrop-blur-md">
        <div className="mx-auto flex h-[52px] max-w-4xl items-center justify-between gap-2 px-3.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-2">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#E7E1DD] bg-white shadow-sm">
              <svg viewBox="0 0 32 32" className="h-5 w-5" fill="none" aria-hidden="true">
                <circle
                  cx="16"
                  cy="16"
                  r="11.5"
                  stroke="#E7E1DD"
                  strokeWidth="1.2"
                  strokeDasharray="3 2.5"
                />
                <line
                  x1="7"
                  y1="23"
                  x2="24"
                  y2="9"
                  stroke="#211D1B"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                />
                <path
                  d="M9 11C13.5 9.5 19 13 22 20"
                  stroke="#BB4D4D"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
                <circle cx="9" cy="11" r="2.2" fill="#2E66B8" />
                <circle cx="22" cy="20" r="2.2" fill="#2E8B57" />
                <circle cx="15.5" cy="16" r="1.8" fill="#FFFFFF" stroke="#211D1B" strokeWidth="1.3" />
              </svg>
            </span>

            <span className="text-[15px] font-extrabold tracking-tight text-[#211D1B]">
              Anato<span className="text-[#BB4D4D]">Flow</span>
            </span>

            <span className="truncate rounded-full bg-white px-2 py-0.5 font-mono text-[10px] font-semibold text-[#5E5853] ring-1 ring-[#E7E1DD]">
              {TAB_TITLES[activeTab][lang]}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleLang}
              aria-label={isZh ? 'Switch to English' : '切换至中文'}
              className="inline-flex h-9 items-center gap-1 rounded-full border border-[#E7E1DD] bg-white px-2.5 text-[11px] font-semibold text-[#211D1B] transition-colors hover:border-[#211D1B]/30"
            >
              <Globe className="h-3 w-3 text-[#6E6761]" />
              <span className={lang === 'en' ? 'text-[#BB4D4D]' : 'text-[#6E6761]'}>EN</span>
              <span className="text-[#D2CBC6]">/</span>
              <span className={lang === 'zh' ? 'text-[#BB4D4D]' : 'text-[#6E6761]'}>中文</span>
            </button>

            {isPro ? (
              <button
                type="button"
                onClick={() => onSelectTab('account')}
                className="inline-flex h-9 items-center gap-1 rounded-full bg-[#EAF6EF] px-2.5 font-mono text-[10px] font-extrabold text-[#1E6B4B] ring-1 ring-[#2E8B57]/30 transition-colors hover:bg-[#DCF0E4]"
              >
                <Sparkles className="h-3 w-3" />
                <span>{isAdmin ? 'ADMIN' : 'PRO'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => openUpgradeModal('pro')}
                className="inline-flex h-9 items-center gap-1 rounded-full bg-[#BB4D4D] px-3 text-[11px] font-bold text-white shadow-sm transition-colors hover:bg-[#A33D3D]"
              >
                <Crown className="h-3 w-3" />
                <span>{isZh ? '升级 Pro' : 'Go Pro'}</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Single-device Session Notification */}
      {sessionKickedMessage && (
        <div
          role="alert"
          className="border-b border-[#BB4D4D]/30 bg-[#F9ECEC] px-3.5 py-2 text-xs text-[#211D1B]"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-medium text-[#A33D3D]">
              {isZh
                ? sessionKickedMessage
                : 'Your account signed in on another device, so this session was logged out.'}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  clearSessionKickedMessage();
                  openAuthModal('login');
                }}
                className="rounded-full bg-[#BB4D4D] px-3 py-1 text-[11px] font-semibold text-white"
              >
                {isZh ? '重新登录' : 'Sign In'}
              </button>
              <button
                type="button"
                onClick={clearSessionKickedMessage}
                aria-label={isZh ? '关闭提示' : 'Dismiss'}
                className="inline-flex min-h-[32px] min-w-[32px] items-center justify-center rounded-full px-1 text-xs font-bold text-[#6E6761] hover:text-[#211D1B]"
              >
                ×
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Active Tab View */}
      <main className="min-w-0 flex-1">
        {activeTab === 'studio' && (
          <>
            {user && <TrialConversionBanner lang={lang} compact />}
            <TissueStudio
              selectedTissueId={selectedTissueId}
              onSelectTissue={onSelectTissue}
              lang={lang}
              isPro={isPro}
              nativeMode={true}
              onRequireUpgrade={(reason) => openUpgradeModal('pro', reason)}
              onOpenFieldManual={() => onSelectTab('manual')}
              onJumpChapter={() => onSelectTab('atlas')}
              searchQuery={searchQuery}
              onSearchQueryChange={onSearchQueryChange}
              regionFilter={regionFilter}
              onRegionFilterChange={onRegionFilterChange}
            />
          </>
        )}

        {activeTab === 'manual' && (
          <NativeManualView
            lang={lang}
            selectedTissueId={selectedTissueId}
            onSelectTissue={onSelectTissue}
            onOpenInStudio={(id) => onJumpToStudioRig(id)}
            searchQuery={searchQuery}
            onSearchQueryChange={onSearchQueryChange}
            regionFilter={regionFilter}
            onRegionFilterChange={onRegionFilterChange}
            isPro={isPro}
          />
        )}

        {activeTab === 'quiz' && (
          <ExamQuizSection
            lang={lang}
            nativeMode={true}
            onOpenStudio={(id) => onJumpToStudioRig(id)}
            onOpenCheatSheet={onOpenCheatSheet}
          />
        )}

        {activeTab === 'atlas' && (
          <CurriculumGrid
            lang={lang}
            nativeMode={true}
            onOpenStudio={(id) => onJumpToStudioRig(id)}
          />
        )}

        {activeTab === 'account' && (
          <NativeAccountView
            lang={lang}
            onToggleLang={onToggleLang}
            onOpenCheatSheet={onOpenCheatSheet}
          />
        )}
      </main>

      <MobileBottomNav
        lang={lang}
        activeTab={activeTab}
        onSelectTab={onSelectTab}
      />
    </div>
  );
}
