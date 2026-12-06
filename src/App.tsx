import { useCallback, useEffect, useState } from 'react';
import type { Lang, TissueId } from './types/anatomy';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Header } from './components/sections/Header';
import { HeroStack } from './components/sections/HeroStack';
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
  const [ambientPhase, setAmbientPhase] = useState(0.18);

  const {
    user,
    isPro,
    isAdmin,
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

  const handleOpenStudio = useCallback((id?: TissueId) => {
    if (id) {
      setSelectedTissueId(id);
    }
    const studioEl = document.getElementById('studio');
    if (studioEl) {
      studioEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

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
