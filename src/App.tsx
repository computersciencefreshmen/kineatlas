import { useCallback, useEffect, useState } from 'react';
import type { Lang, TissueId } from './types/anatomy';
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

export default function App() {
  const [lang, setLang] = useState<Lang>('en');
  const [selectedTissueId, setSelectedTissueId] = useState<TissueId>('biceps-brachii');
  const [ambientPhase, setAmbientPhase] = useState(0.18);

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

  return (
    <div id="top" className="min-h-screen bg-white text-[#211D1B]">
      <Header
        lang={lang}
        onToggleLang={handleToggleLang}
        onOpenStudio={handleOpenStudio}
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
        />
      </main>

      <FooterAndStickyBar
        lang={lang}
        selectedTissueId={selectedTissueId}
        onOpenStudio={handleOpenStudio}
      />
    </div>
  );
}
