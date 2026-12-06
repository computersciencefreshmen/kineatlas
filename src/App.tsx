import { useCallback, useEffect, useState } from 'react';
import { TISSUE_MAP } from './data/tissues';
import type { JointRegion, Lang, TissueId } from './types/anatomy';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Header } from './components/sections/Header';
import { matchesTissueSearch } from './components/sections/FieldManualDirectory';
import { HeroStack } from './components/sections/HeroStack';
import { SplitCrossroads } from './components/sections/SplitCrossroads';
import { TissueStudio } from './components/studio/TissueStudio';
import { FieldManualModal } from './components/studio/FieldManualModal';
import { MotionShowcase } from './components/sections/MotionShowcase';
import { MechanicsToMotion } from './components/sections/MechanicsToMotion';
import { LearningPath } from './components/sections/LearningPath';
import { MethodologyBand } from './components/sections/MethodologyBand';
import { CurriculumGrid } from './components/sections/CurriculumGrid';
import { UseCasesAndPlans } from './components/sections/UseCasesAndPlans';
import { FooterAndStickyBar } from './components/sections/FooterAndStickyBar';
import { AuthModal } from './components/auth/AuthModal';
import { UpgradeModal } from './components/billing/UpgradeModal';
import { AdminDashboardModal } from './components/admin/AdminDashboardModal';

function getInitialLang(): Lang {
  if (typeof window === 'undefined') return 'en';
  const params = new URLSearchParams(window.location.search);
  const langParam = params.get('lang');
  if (langParam === 'zh' || langParam === 'en') return langParam;
  const ref = params.get('ref');
  if (ref && ref.toLowerCase().startsWith('bsu')) return 'zh';
  if (typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('zh')) {
    return 'zh';
  }
  return 'en';
}

function AppShell() {
  const [lang, setLang] = useState<Lang>(getInitialLang);
  const [selectedTissueId, setSelectedTissueId] = useState<TissueId>('biceps-brachii');
  const [searchQuery, setSearchQuery] = useState('');
  const [regionFilter, setRegionFilter] = useState<'all' | JointRegion>('all');
  const [fieldManualOpen, setFieldManualOpen] = useState(false);
  const [ambientPhase, setAmbientPhase] = useState(0.18);

  const {
    user,
    isPro,
    isAdmin,
    sessionKickedMessage,
    clearSessionKickedMessage,
    openAuthModal,
    openUpgradeModal,
    openAdminModal,
    logout,
  } = useAuth();

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      setAmbientPhase((prev) => (prev + dt * 0.24) % 1);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleToggleLang = useCallback(() => {
    setLang((prev) => (prev === 'en' ? 'zh' : 'en'));
  }, []);

  const handleOpenStudio = useCallback(
    (id?: TissueId) => {
      if (id) {
        setSelectedTissueId(id);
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
      const studioEl = document.getElementById('studio');
      if (studioEl) {
        studioEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    },
    [regionFilter, searchQuery],
  );

  const handleRequireUpgrade = useCallback(
    (reason: string) => {
      openUpgradeModal('pro', reason);
    },
    [openUpgradeModal],
  );

  return (
    <div id="top" className="min-h-screen bg-white text-[#211D1B]">
      <Header
        lang={lang}
        onToggleLang={handleToggleLang}
        onOpenStudio={handleOpenStudio}
        onOpenFieldManual={() => setFieldManualOpen(true)}
        user={user}
        isPro={isPro}
        isAdmin={isAdmin}
        onOpenAuth={openAuthModal}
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
                className="px-1.5 text-xs font-bold text-[#8E8781] hover:text-[#211D1B]"
              >
                ×
              </button>
            </div>
          </div>
        </div>
      )}

      <main>
        <HeroStack
          lang={lang}
          phase={ambientPhase}
          onOpenStudio={handleOpenStudio}
        />

        <SplitCrossroads
          lang={lang}
          phase={ambientPhase}
          onOpenStudio={handleOpenStudio}
        />

        <TissueStudio
          selectedTissueId={selectedTissueId}
          onSelectTissue={setSelectedTissueId}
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
          phase={ambientPhase}
          onOpenStudio={handleOpenStudio}
        />

        <MechanicsToMotion
          lang={lang}
          phase={ambientPhase}
          onOpenStudio={handleOpenStudio}
        />

        <LearningPath
          lang={lang}
          phase={ambientPhase}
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

      <FieldManualModal
        open={fieldManualOpen}
        onClose={() => setFieldManualOpen(false)}
        lang={lang}
        selectedTissueId={selectedTissueId}
        onSelectTissue={setSelectedTissueId}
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

      <AuthModal lang={lang} />
      <UpgradeModal lang={lang} />
      <AdminDashboardModal lang={lang} />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  );
}
