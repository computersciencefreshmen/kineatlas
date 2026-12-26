import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { TISSUE_MAP } from './data/tissues';
import type { JointRegion, Lang, TissueId } from './types/anatomy';
import { buildRoutePath, getRouteMetadata, parseRoute, type ParsedRoute } from './utils/routing';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Header } from './components/sections/Header';
import { matchesTissueSearch } from './components/sections/FieldManualDirectory';
import { HeroStack } from './components/sections/HeroStack';
import { ExamQuizSection } from './components/sections/ExamQuizSection';
import { SplitCrossroads } from './components/sections/SplitCrossroads';
import { TissueStudio } from './components/studio/TissueStudio';
import { MotionShowcase } from './components/sections/MotionShowcase';
import { MechanicsToMotion } from './components/sections/MechanicsToMotion';
import { LearningPath } from './components/sections/LearningPath';
import { MethodologyBand } from './components/sections/MethodologyBand';
import { CurriculumGrid } from './components/sections/CurriculumGrid';
import { UseCasesAndPlans } from './components/sections/UseCasesAndPlans';
import { FooterAndStickyBar } from './components/sections/FooterAndStickyBar';
import { AuthModal } from './components/auth/AuthModal';
import { TrialConversionBanner } from './components/growth/TrialConversionBanner';
import { MobileBottomNav, type MobileTabId } from './components/mobile/MobileBottomNav';
import { NativeAppBridge } from './components/mobile/NativeAppBridge';
import { NativeAppShell } from './components/mobile/NativeAppShell';
import { isNativeApp } from './utils/platform';

const FieldManualModal = lazy(() =>
  import('./components/studio/FieldManualModal').then((m) => ({ default: m.FieldManualModal })),
);
const StudyCheatSheetModal = lazy(() =>
  import('./components/study/StudyCheatSheetModal').then((m) => ({ default: m.StudyCheatSheetModal })),
);
const AccountModal = lazy(() =>
  import('./components/auth/AccountModal').then((m) => ({ default: m.AccountModal })),
);
const UpgradeModal = lazy(() =>
  import('./components/billing/UpgradeModal').then((m) => ({ default: m.UpgradeModal })),
);
const AdminDashboardModal = lazy(() =>
  import('./components/admin/AdminDashboardModal').then((m) => ({ default: m.AdminDashboardModal })),
);
const PartnerPlaybookPage = lazy(() =>
  import('./components/partner/PartnerPlaybookPage').then((m) => ({ default: m.PartnerPlaybookPage })),
);

const NATIVE_LANG_KEY = 'anatoflow_lang';

function extractPartnerSlug(pathname: string): string | null {
  const normalized = pathname.replace(/\/+$/, '');
  const match = normalized.match(/^\/partner\/([a-z0-9-]+)$/i);
  return match ? match[1].toLowerCase() : null;
}

function getInitialRoute(): ParsedRoute {
  if (typeof window === 'undefined') {
    return { tissueId: 'biceps-brachii', lang: 'en', isTissueRoute: false };
  }
  if (isNativeApp()) {
    let savedLang: string | null = null;
    try {
      savedLang = window.localStorage.getItem(NATIVE_LANG_KEY);
    } catch {
      savedLang = null;
    }
    const navLang = typeof navigator !== 'undefined' ? navigator.language : undefined;
    const lang: Lang =
      savedLang === 'zh' || savedLang === 'en'
        ? savedLang
        : navLang && navLang.toLowerCase().startsWith('zh')
          ? 'zh'
          : 'en';
    return { tissueId: 'biceps-brachii', lang, isTissueRoute: false };
  }
  return parseRoute(
    window.location.pathname,
    window.location.search,
    typeof navigator !== 'undefined' ? navigator.language : undefined,
  );
}

function buildUpdatedSearch(search: string, nextLang: Lang): string {
  if (!search) return '';
  const params = new URLSearchParams(search);
  if (params.has('lang')) {
    params.set('lang', nextLang);
    const serialized = params.toString();
    return serialized ? `?${serialized}` : '';
  }
  return search;
}

function AppShell() {
  const initialRouteRef = useRef<ParsedRoute | null>(null);
  if (initialRouteRef.current === null) {
    initialRouteRef.current = getInitialRoute();
  }

  const [lang, setLang] = useState<Lang>(() => initialRouteRef.current!.lang);
  const [selectedTissueId, setSelectedTissueId] = useState<TissueId>(
    () => initialRouteRef.current!.tissueId,
  );
  const [isTissueRoute, setIsTissueRoute] = useState<boolean>(
    () => initialRouteRef.current!.isTissueRoute,
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [regionFilter, setRegionFilter] = useState<'all' | JointRegion>('all');
  const [fieldManualOpen, setFieldManualOpen] = useState(false);
  const [cheatSheetOpen, setCheatSheetOpen] = useState(false);
  const [nativeTab, setNativeTab] = useState<MobileTabId>('studio');
  const nativeApp = isNativeApp();
  const lastRouteKeyRef = useRef<string>(
    typeof window !== 'undefined' ? `${window.location.pathname}${window.location.search}` : '/',
  );

  const {
    user,
    isPro,
    isAdmin,
    authModalOpen,
    upgradeModalOpen,
    adminModalOpen,
    accountModalOpen,
    sessionKickedMessage,
    clearSessionKickedMessage,
    openAuthModal,
    closeAuthModal,
    openUpgradeModal,
    closeUpgradeModal,
    openAdminModal,
    closeAdminModal,
    openAccountModal,
    closeAccountModal,
    logout,
  } = useAuth();

  // Scroll #studio into view when landing directly on /anatomy/<id> or /zh/anatomy/<id>
  useEffect(() => {
    if (nativeApp || typeof window === 'undefined') return;
    if (initialRouteRef.current?.isTissueRoute && !window.location.hash) {
      const studioEl = document.getElementById('studio');
      if (studioEl) {
        studioEl.scrollIntoView({ behavior: 'auto', block: 'start' });
      }
    }
  }, [nativeApp]);

  // Synchronize document metadata on state changes
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const meta = getRouteMetadata(selectedTissueId, lang, isTissueRoute);
    document.documentElement.lang = meta.htmlLang;
    document.title = meta.title;

    const descEl = document.querySelector('meta[name="description"]');
    if (descEl) {
      descEl.setAttribute('content', meta.description);
    }

    const canonicalEl = document.querySelector('link[rel="canonical"]');
    if (canonicalEl) {
      canonicalEl.setAttribute('href', meta.canonicalUrl);
    }
  }, [isTissueRoute, lang, selectedTissueId]);

  // Handle browser Back/Forward navigation (ignore same-route #anchor hash jumps)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onPopState = (event: PopStateEvent) => {
      const currentRouteKey = `${window.location.pathname}${window.location.search}`;
      if (currentRouteKey === lastRouteKeyRef.current) {
        return;
      }
      lastRouteKeyRef.current = currentRouteKey;

      const state = event.state as Partial<ParsedRoute> | null;
      if (
        state &&
        (state.lang === 'en' || state.lang === 'zh') &&
        state.tissueId &&
        typeof state.isTissueRoute === 'boolean'
      ) {
        setLang(state.lang);
        setSelectedTissueId(state.tissueId);
        setIsTissueRoute(state.isTissueRoute);
        return;
      }

      const parsed = parseRoute(
        window.location.pathname,
        window.location.search,
        typeof navigator !== 'undefined' ? navigator.language : undefined,
      );
      setLang(parsed.lang);
      setSelectedTissueId(parsed.tissueId);
      setIsTissueRoute(parsed.isTissueRoute);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const handleSelectTissue = useCallback(
    (id: TissueId) => {
      setSelectedTissueId(id);
      if (!nativeApp && typeof window !== 'undefined' && isTissueRoute) {
        const targetPath = buildRoutePath(id, lang, true);
        if (window.location.pathname !== targetPath) {
          const nextRouteKey = `${targetPath}${window.location.search}`;
          lastRouteKeyRef.current = nextRouteKey;
          window.history.pushState(
            { tissueId: id, lang, isTissueRoute: true },
            '',
            nextRouteKey,
          );
        }
      }
    },
    [isTissueRoute, lang, nativeApp],
  );

  const handleToggleLang = useCallback(() => {
    const nextLang: Lang = lang === 'en' ? 'zh' : 'en';
    setLang(nextLang);
    if (typeof window === 'undefined') return;
    if (nativeApp) {
      try {
        window.localStorage.setItem(NATIVE_LANG_KEY, nextLang);
      } catch {
        // Ignore storage write errors
      }
      return;
    }

    const targetPath = buildRoutePath(selectedTissueId, nextLang, isTissueRoute);
    let nextSearch = buildUpdatedSearch(window.location.search, nextLang);
    const navLang = typeof navigator !== 'undefined' ? navigator.language : undefined;
    if (!isTissueRoute && parseRoute(targetPath, nextSearch, navLang).lang !== nextLang) {
      const params = new URLSearchParams(nextSearch);
      params.set('lang', nextLang);
      nextSearch = `?${params.toString()}`;
    }
    const nextRouteKey = `${targetPath}${nextSearch}`;
    const nextUrl = `${nextRouteKey}${window.location.hash}`;
    if (`${window.location.pathname}${window.location.search}${window.location.hash}` !== nextUrl) {
      lastRouteKeyRef.current = nextRouteKey;
      window.history.pushState(
        { tissueId: selectedTissueId, lang: nextLang, isTissueRoute },
        '',
        nextUrl,
      );
    }
  }, [isTissueRoute, lang, nativeApp, selectedTissueId]);

  const handleOpenStudio = useCallback(
    (id?: TissueId) => {
      if (id) {
        handleSelectTissue(id);
        const target = TISSUE_MAP[id];
        if (target) {
          if (searchQuery.trim() !== '' && !matchesTissueSearch(target, searchQuery)) {
            setSearchQuery('');
          }
          if (regionFilter !== 'all' && !target.regions.includes(regionFilter)) {
            setRegionFilter('all');
          }
        }
      }
      if (nativeApp) {
        setNativeTab('studio');
        if (typeof window !== 'undefined') {
          window.scrollTo({ top: 0, behavior: 'auto' });
        }
        return;
      }
      const studioEl = document.getElementById('studio');
      if (studioEl) {
        studioEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    },
    [handleSelectTissue, nativeApp, regionFilter, searchQuery],
  );

  const handleRequireUpgrade = useCallback(
    (reason: string) => {
      openUpgradeModal('pro', reason);
    },
    [openUpgradeModal],
  );

  const handleJumpSection = useCallback((sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const hasAnyModalOpen =
    fieldManualOpen ||
    cheatSheetOpen ||
    authModalOpen ||
    upgradeModalOpen ||
    adminModalOpen ||
    accountModalOpen;

  const handleCloseTopModal = useCallback(() => {
    if (accountModalOpen) return closeAccountModal();
    if (upgradeModalOpen) return closeUpgradeModal();
    if (authModalOpen) return closeAuthModal();
    if (adminModalOpen) return closeAdminModal();
    if (cheatSheetOpen) return setCheatSheetOpen(false);
    if (fieldManualOpen) return setFieldManualOpen(false);
  }, [
    accountModalOpen,
    adminModalOpen,
    authModalOpen,
    cheatSheetOpen,
    closeAccountModal,
    closeAdminModal,
    closeAuthModal,
    closeUpgradeModal,
    fieldManualOpen,
    upgradeModalOpen,
  ]);

  if (nativeApp) {
    return (
      <>
        <NativeAppBridge
          lang={lang}
          hasAnyModalOpen={hasAnyModalOpen}
          onCloseTopModal={handleCloseTopModal}
          activeNativeTab={nativeTab}
          onReturnToStudioTab={() => setNativeTab('studio')}
        />
        <NativeAppShell
          lang={lang}
          onToggleLang={handleToggleLang}
          activeTab={nativeTab}
          onSelectTab={setNativeTab}
          selectedTissueId={selectedTissueId}
          onSelectTissue={handleSelectTissue}
          onJumpToStudioRig={handleOpenStudio}
          searchQuery={searchQuery}
          onSearchQueryChange={setSearchQuery}
          regionFilter={regionFilter}
          onRegionFilterChange={setRegionFilter}
          onOpenCheatSheet={() => setCheatSheetOpen(true)}
        />
        <AuthModal lang={lang} />
        <Suspense fallback={null}>
          {cheatSheetOpen && (
            <StudyCheatSheetModal
              open={cheatSheetOpen}
              onClose={() => setCheatSheetOpen(false)}
              lang={lang}
            />
          )}
          {accountModalOpen && <AccountModal lang={lang} />}
          {upgradeModalOpen && <UpgradeModal lang={lang} />}
          {adminModalOpen && <AdminDashboardModal lang={lang} />}
        </Suspense>
      </>
    );
  }

  return (
    <div id="top" className="min-h-screen bg-white pb-20 text-[#211D1B] lg:pb-0">
      <NativeAppBridge
        lang={lang}
        hasAnyModalOpen={hasAnyModalOpen}
        onCloseTopModal={handleCloseTopModal}
      />

      <Header
        lang={lang}
        onToggleLang={handleToggleLang}
        onOpenStudio={handleOpenStudio}
        onOpenFieldManual={() => setFieldManualOpen(true)}
        user={user}
        isPro={isPro}
        isAdmin={isAdmin}
        onOpenAuth={openAuthModal}
        onOpenAccount={openAccountModal}
        onOpenUpgrade={() => openUpgradeModal('pro')}
        onOpenAdmin={openAdminModal}
        onLogout={() => {
          void logout();
        }}
      />

      {sessionKickedMessage && (
        <div
          role="alert"
          className="border-b border-[#BB4D4D]/30 bg-[#F9ECEC] px-4 py-2.5 text-xs text-[#211D1B]"
        >
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 sm:px-2 lg:px-4">
            <p className="font-medium text-[#A33D3D]">
              {lang === 'zh'
                ? sessionKickedMessage
                : 'Your account signed in on another device, so this session was logged out (1 active device on Personal plans).'}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  clearSessionKickedMessage();
                  openAuthModal('login');
                }}
                className="rounded-full bg-[#BB4D4D] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#A33D3D]"
              >
                {lang === 'zh' ? '重新登录' : 'Sign In Again'}
              </button>
              <button
                type="button"
                onClick={() => {
                  clearSessionKickedMessage();
                  openUpgradeModal('creator');
                }}
                className="rounded-full border border-[#BB4D4D]/30 bg-white px-3 py-1 text-[11px] font-semibold text-[#211D1B] hover:border-[#BB4D4D]"
              >
                {lang === 'zh' ? '双设备课件版 / 5人拼团' : '2-Device Creator Plan'}
              </button>
              <button
                type="button"
                onClick={clearSessionKickedMessage}
                aria-label={lang === 'zh' ? '关闭提示' : 'Dismiss'}
                className="inline-flex min-h-[32px] min-w-[32px] items-center justify-center rounded-full px-1.5 text-xs font-bold text-[#6E6761] hover:text-[#211D1B]"
              >
                ×
              </button>
            </div>
          </div>
        </div>
      )}

      <TrialConversionBanner lang={lang} />

      <main>
        <HeroStack
          lang={lang}
          onOpenStudio={handleOpenStudio}
          onOpenQuiz={() => {
            const quizEl = document.getElementById('exam-quiz');
            if (quizEl) {
              quizEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
          }}
          onOpenCheatSheet={() => setCheatSheetOpen(true)}
        />

        <ExamQuizSection
          lang={lang}
          onOpenStudio={handleOpenStudio}
          onOpenCheatSheet={() => setCheatSheetOpen(true)}
        />

        <SplitCrossroads
          lang={lang}
          onOpenStudio={handleOpenStudio}
        />

        <TissueStudio
          selectedTissueId={selectedTissueId}
          onSelectTissue={handleSelectTissue}
          lang={lang}
          isPro={isPro}
          onRequireUpgrade={handleRequireUpgrade}
          onOpenFieldManual={() => setFieldManualOpen(true)}
          searchQuery={searchQuery}
          onSearchQueryChange={setSearchQuery}
          regionFilter={regionFilter}
          onRegionFilterChange={setRegionFilter}
        />

        <MotionShowcase
          lang={lang}
          onOpenStudio={handleOpenStudio}
        />

        <MechanicsToMotion
          lang={lang}
          onOpenStudio={handleOpenStudio}
        />

        <LearningPath
          lang={lang}
          onOpenStudio={handleOpenStudio}
        />

        <MethodologyBand lang={lang} />

        <CurriculumGrid
          lang={lang}
          onOpenStudio={handleOpenStudio}
        />

        <UseCasesAndPlans
          lang={lang}
          onOpenStudio={handleOpenStudio}
          isPro={isPro}
          onOpenUpgrade={(plan) => openUpgradeModal(plan)}
        />
      </main>

      <FooterAndStickyBar
        lang={lang}
        selectedTissueId={selectedTissueId}
        onOpenStudio={handleOpenStudio}
      />

      <AuthModal lang={lang} />
      <Suspense fallback={null}>
        {fieldManualOpen && (
          <FieldManualModal
            open={fieldManualOpen}
            onClose={() => setFieldManualOpen(false)}
            lang={lang}
            selectedTissueId={selectedTissueId}
            onSelectTissue={handleSelectTissue}
            onOpenInStudio={(id) => {
              setFieldManualOpen(false);
              handleOpenStudio(id);
            }}
            searchQuery={searchQuery}
            onSearchQueryChange={setSearchQuery}
            regionFilter={regionFilter}
            onRegionFilterChange={setRegionFilter}
            isPro={isPro}
          />
        )}

        {cheatSheetOpen && (
          <StudyCheatSheetModal
            open={cheatSheetOpen}
            onClose={() => setCheatSheetOpen(false)}
            lang={lang}
          />
        )}
        {accountModalOpen && <AccountModal lang={lang} />}
        {upgradeModalOpen && <UpgradeModal lang={lang} />}
        {adminModalOpen && <AdminDashboardModal lang={lang} />}
      </Suspense>
      <MobileBottomNav
        lang={lang}
        onJumpSection={handleJumpSection}
        onOpenFieldManual={() => setFieldManualOpen(true)}
      />
    </div>
  );
}

function PartnerRouteShell({
  slug,
  onExitPartner,
}: {
  slug: string;
  onExitPartner: () => void;
}) {
  const { upgradeModalOpen, adminModalOpen } = useAuth();
  const [cheatSheetOpen, setCheatSheetOpen] = useState(false);
  const [cheatSheetRefCode, setCheatSheetRefCode] = useState(slug);
  return (
    <>
      <Suspense fallback={null}>
        <PartnerPlaybookPage
          slug={slug}
          onExitPartner={onExitPartner}
          onOpenCheatSheet={(channelRef) => {
            setCheatSheetRefCode(channelRef || slug);
            setCheatSheetOpen(true);
          }}
        />
      </Suspense>
      <AuthModal lang="zh" />
      <Suspense fallback={null}>
        {cheatSheetOpen && (
          <StudyCheatSheetModal
            open={cheatSheetOpen}
            onClose={() => setCheatSheetOpen(false)}
            lang="zh"
            overrideRefCode={cheatSheetRefCode}
          />
        )}
        {upgradeModalOpen && <UpgradeModal lang="zh" />}
        {adminModalOpen && <AdminDashboardModal lang="zh" />}
      </Suspense>
    </>
  );
}

function RootRouter() {
  const [partnerSlug, setPartnerSlug] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    return extractPartnerSlug(window.location.pathname);
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const syncPartnerRoute = () => {
      setPartnerSlug(extractPartnerSlug(window.location.pathname));
    };
    window.addEventListener('popstate', syncPartnerRoute);
    return () => window.removeEventListener('popstate', syncPartnerRoute);
  }, []);

  if (partnerSlug) {
    return (
      <PartnerRouteShell
        slug={partnerSlug}
        onExitPartner={() => {
          if (typeof window !== 'undefined') {
            const target = `/zh${window.location.search}`;
            window.history.pushState({ tissueId: 'biceps-brachii', lang: 'zh', isTissueRoute: false }, '', target);
            setPartnerSlug(null);
          }
        }}
      />
    );
  }

  return <AppShell />;
}

export default function App() {
  return (
    <AuthProvider>
      <RootRouter />
    </AuthProvider>
  );
}
