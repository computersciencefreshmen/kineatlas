import { useEffect, useState } from 'react';
import { ArrowRight, ArrowUp, Code2, Sparkles, X } from 'lucide-react';
import { TISSUES, TISSUE_MAP } from '../../data/tissues';
import { EXAM_GUIDES } from '../../data/examGuides';
import type { Lang, TissueId } from '../../types/anatomy';
import { isAndroidNative } from '../../utils/platform';
import { buildRoutePath } from '../../utils/routing';

interface FooterAndStickyBarProps {
  lang: Lang;
  selectedTissueId: TissueId;
  onOpenStudio: (id?: TissueId) => void;
}

export function FooterAndStickyBar({
  lang,
  selectedTissueId,
  onOpenStudio,
}: FooterAndStickyBarProps) {
  const [showSticky, setShowSticky] = useState(false);
  const [stickyDismissed, setStickyDismissed] = useState(false);

  useEffect(() => {
    const isElementInViewport = (id: string) => {
      const el = document.getElementById(id);
      if (!el) return false;
      const rect = el.getBoundingClientRect();
      return rect.top < window.innerHeight * 0.8 && rect.bottom > 120;
    };

    const onScroll = () => {
      const studioInView = isElementInViewport('studio');
      const chaptersInView = isElementInViewport('chapters');
      const nearBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 240;
      setShowSticky(window.scrollY > 520 && !studioInView && !chaptersInView && !nearBottom);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  const activeSpec = TISSUE_MAP[selectedTissueId];
  const androidNative = isAndroidNative();

  return (
    <>
      <footer className="bg-[#F8F7F6] pb-24 pt-14 text-[#5E5853] sm:pb-24 sm:pt-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
            {/* Col 1: AnatoFlow Brand */}
            <div>
              <div className="flex items-center gap-2">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#E7E1DD] bg-white">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#BB4D4D]" />
                </span>
                <span className="text-base font-extrabold tracking-tight text-[#211D1B]">
                  Anato<span className="text-[#BB4D4D]">Flow</span>
                </span>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-[#5E5853]">
                {lang === 'zh'
                  ? '面向艺用解剖、运动康复与医学教育的实时人体组织生物力学图谱。纯矢量渲染、60fps 相位推演、双语对照。'
                  : 'Real-time living human anatomy and tissue biomechanics atlas built for figure artists, rehab clinicians, and medical learners.'}
              </p>
              <p className="mt-4 font-mono text-[11px] text-[#6E6761]">
                EN / 中文 · 60 FPS SVG Kinematics
              </p>
              <p className="mt-2 text-xs text-[#5E5853]">
                {lang === 'zh' ? '客服支持：' : 'Support: '}
                <a
                  href="mailto:support@anatoflow.com"
                  className="font-semibold text-[#BB4D4D] hover:underline"
                >
                  support@anatoflow.com
                </a>
              </p>
            </div>

            {/* Col 2: All 16 Tissue Systems (crawlable static routes + SPA intercept) */}
            <div>
              <h4 className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#211D1B]">
                {lang === 'zh' ? '16 组组织与力学系统' : 'All 16 Tissue Systems'}
              </h4>
              <ul className="mt-3 grid grid-cols-1 gap-x-4 gap-y-1.5 text-xs sm:grid-cols-2 lg:grid-cols-1">
                {TISSUES.map((tissue) => {
                  const href = buildRoutePath(tissue.id, lang, true);
                  return (
                    <li key={tissue.id}>
                      <a
                        href={href}
                        onClick={(e) => {
                          if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
                            e.preventDefault();
                            onOpenStudio(tissue.id);
                          }
                        }}
                        className="block truncate py-0.5 text-left text-[#5E5853] transition-colors hover:text-[#BB4D4D] hover:underline focus-visible:text-[#BB4D4D]"
                      >
                        {tissue.name[lang]}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Col 3: Resources */}
            <div>
              <h4 className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#211D1B]">
                {lang === 'zh' ? '图谱导航' : 'Resources'}
              </h4>
              <ul className="mt-3 space-y-2 text-xs">
                <li>
                  <a href="#studio" className="inline-block py-0.5 transition-colors hover:text-[#BB4D4D] hover:underline">
                    {lang === 'zh' ? '交互式动态工作室' : 'Interactive Tissue Studio'}
                  </a>
                </li>
                <li>
                  <a href="#crossroads" className="inline-block py-0.5 transition-colors hover:text-[#BB4D4D] hover:underline">
                    {lang === 'zh' ? '起止点与力学分栏' : 'Origin-to-Insertion Split'}
                  </a>
                </li>
                <li>
                  <a href="#mechanics-motion" className="inline-block py-0.5 transition-colors hover:text-[#BB4D4D] hover:underline">
                    {lang === 'zh' ? 'A → B 力学对照' : 'Mechanics → Motion Pairs'}
                  </a>
                </li>
                <li>
                  <a href="#learning-path" className="inline-block py-0.5 transition-colors hover:text-[#BB4D4D] hover:underline">
                    {lang === 'zh' ? '四步渐进解剖法' : '4-Step Dissection Path'}
                  </a>
                </li>
                <li>
                  <a href="#chapters" className="inline-block py-0.5 transition-colors hover:text-[#BB4D4D] hover:underline">
                    {lang === 'zh' ? '15 章教学大纲' : '15-Chapter Curriculum'}
                  </a>
                </li>
                <li>
                  <a href="#plans" className="inline-block py-0.5 transition-colors hover:text-[#BB4D4D] hover:underline">
                    {lang === 'zh' ? '开放计划与授权' : 'Open Access & Plans'}
                  </a>
                </li>
                <li>
                  <a
                    href="/zh/guides/sports-anatomy-exam-cheatsheet"
                    className="inline-block py-0.5 transition-colors hover:text-[#BB4D4D] hover:underline"
                  >
                    {lang === 'zh' ? '动作分析考点专题' : 'Exam Biomechanics Guides (ZH)'}
                  </a>
                </li>
                {!androidNative && (
                  <li>
                    <a
                      href="https://afdian.com/a/anatoflow"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-block py-0.5 font-medium text-[#BB4D4D] hover:underline"
                    >
                      {lang === 'zh'
                        ? '爱发电官方主页 (afdian.com/a/anatoflow)'
                        : 'Support on Afdian (afdian.com/a/anatoflow)'}
                    </a>
                  </li>
                )}
              </ul>
            </div>

            {/* Col 4: Kinematics Architecture */}
            <div>
              <h4 className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#211D1B]">
                {lang === 'zh' ? '图谱计算与云端同步' : 'Kinematics & Cloud Sync'}
              </h4>
              <div className="mt-3 rounded-xl border border-[#E7E1DD] bg-white p-3.5 text-xs leading-relaxed">
                <div className="flex items-center gap-1.5 font-semibold text-[#211D1B]">
                  <Code2 className="h-3.5 w-3.5 text-[#BB4D4D]" />
                  <span>
                    {lang === 'zh'
                      ? '矢量参数化引擎'
                      : 'Parametric SVG Kinematics'}
                  </span>
                </div>
                <p className="mt-1.5 text-[11px] text-[#5E5853]">
                  {lang === 'zh'
                    ? '基于 TypeScript 参数化运动学与 SVG 矢量图层渲染，结合云端账户与授权校验，本地 60fps 无卡顿实时拖拽相位。'
                    : 'Deterministic TypeScript kinematics and vector SVG plates synced with cloud account licensing, giving smooth 60 FPS scrubbing right in your browser.'}
                </p>
                <a
                  href="#top"
                  className="mt-3 inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-[#BB4D4D] hover:underline"
                >
                  <ArrowUp className="h-3 w-3" />
                  <span>{lang === 'zh' ? '返回顶部' : 'Back to top'}</span>
                </a>
              </div>
            </div>
          </div>

          <div className="mt-8 border-t border-[#E7E1DD] pt-6">
            <h4 className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#211D1B]">
              {lang === 'zh'
                ? `运动解剖动作分析与考点专题（${EXAM_GUIDES.length} 篇）`
                : `Biomechanics & Exam Analysis Guides (ZH · ${EXAM_GUIDES.length})`}
            </h4>
            <ul className="mt-3 grid grid-cols-1 gap-x-4 gap-y-1.5 text-xs sm:grid-cols-2 lg:grid-cols-4">
              {EXAM_GUIDES.map((guide) => (
                <li key={guide.slug}>
                  <a
                    href={`/zh/guides/${guide.slug}`}
                    className="block truncate py-0.5 text-[#5E5853] transition-colors hover:text-[#BB4D4D] hover:underline focus-visible:text-[#BB4D4D]"
                    title={guide.h1}
                  >
                    {guide.title.split('（')[0]}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-8 flex flex-col items-start justify-between gap-3 border-t border-[#E7E1DD] pt-6 text-[11px] text-[#6E6761] sm:flex-row sm:items-center">
            <p>
              © {new Date().getFullYear()} AnatoFlow ·{' '}
              {lang === 'zh'
                ? '肌动流 · 生物力学与人体运动解剖视觉图谱'
                : 'Living Human Anatomy & Tissue Biomechanics Atlas'}
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
              <a href="/privacy" className="transition-colors hover:text-[#BB4D4D] hover:underline">
                {lang === 'zh' ? '隐私政策 Privacy' : 'Privacy Policy'}
              </a>
              <a href="/terms" className="transition-colors hover:text-[#BB4D4D] hover:underline">
                {lang === 'zh' ? '服务条款 Terms' : 'Terms of Service'}
              </a>
              <a href="/refund" className="transition-colors hover:text-[#BB4D4D] hover:underline">
                {lang === 'zh' ? '7天退款政策 Refund' : 'Refund Policy'}
              </a>
              <a
                href="mailto:support@anatoflow.com"
                className="font-mono text-[#5E5853] transition-colors hover:text-[#BB4D4D] hover:underline"
              >
                support@anatoflow.com
              </a>
            </div>
          </div>
        </div>
      </footer>

      {/* Scroll-Aware Compact Bottom-Right Dock (Desktop / Web only; mobile uses MobileBottomNav) */}
      {!androidNative && !stickyDismissed && (
        <div
          className={`fixed bottom-4 right-4 z-40 hidden w-auto max-w-sm transition-all duration-300 lg:block ${
            showSticky
              ? 'translate-y-0 opacity-100'
              : 'pointer-events-none translate-y-6 opacity-0'
          }`}
        >
          <div className="flex items-center justify-between gap-2.5 rounded-full border border-[#E7E1DD] bg-[#FFFFFF]/95 py-1.5 pl-3.5 pr-1.5 shadow-[0_14px_36px_rgba(33,29,27,0.16)] backdrop-blur-md">
            <div className="flex min-w-0 items-center gap-2">
              <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-[#BB4D4D]" />
              <div className="min-w-0">
                <p className="max-w-[140px] truncate text-xs font-bold text-[#211D1B] sm:max-w-[170px]">
                  {activeSpec?.name[lang] ?? selectedTissueId}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onOpenStudio(selectedTissueId)}
              className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#BB4D4D] px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#A33D3D]"
            >
              <Sparkles className="h-3 w-3" />
              <span>{lang === 'zh' ? '打开动图' : 'Open Studio'}</span>
              <ArrowRight className="h-3 w-3" />
            </button>

            <button
              type="button"
              onClick={() => setStickyDismissed(true)}
              aria-label={lang === 'zh' ? '收起悬浮条' : 'Dismiss'}
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#6E6761] transition-colors hover:bg-[#F8F7F6] hover:text-[#211D1B]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
