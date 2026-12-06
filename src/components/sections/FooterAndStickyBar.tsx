import { useEffect, useState } from 'react';
import { ArrowRight, ArrowUp, Code2, Sparkles } from 'lucide-react';
import { TISSUE_MAP } from '../../data/tissues';
import type { Lang, TissueId } from '../../types/anatomy';

interface FooterAndStickyBarProps {
  lang: Lang;
  selectedTissueId: TissueId;
  onOpenStudio: (id?: TissueId) => void;
}

const SYSTEM_LINKS: Array<{
  id: TissueId;
  labelEn: string;
  labelZh: string;
}> = [
  { id: 'biceps-brachii', labelEn: 'Skeletal · Biceps Brachii', labelZh: '骨骼肌 · 肱二头肌' },
  { id: 'forearm-pronation', labelEn: 'Joint · Forearm Pronation', labelZh: '关节 · 前臂旋前' },
  { id: 'achilles-tendon', labelEn: 'Tendon · Achilles Recoil', labelZh: '肌腱 · 跟腱弹性回弹' },
  { id: 'diaphragm', labelEn: 'Organ · Thoracic Diaphragm', labelZh: '器官 · 胸腹膈肌呼吸' },
  { id: 'cardiac-myocardium', labelEn: 'Organ · Cardiac Myocardium', labelZh: '器官 · 心肌螺旋扭转' },
  { id: 'sarcomere', labelEn: 'Micro · Sarcomere Filament', labelZh: '微观 · 肌节微丝滑行' },
];

export function FooterAndStickyBar({
  lang,
  selectedTissueId,
  onOpenStudio,
}: FooterAndStickyBarProps) {
  const [showSticky, setShowSticky] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const studioEl = document.getElementById('studio');
      let studioInView = false;
      if (studioEl) {
        const rect = studioEl.getBoundingClientRect();
        studioInView = rect.top < window.innerHeight * 0.72 && rect.bottom > 140;
      }
      const nearBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 240;
      setShowSticky(window.scrollY > 520 && !studioInView && !nearBottom);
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
              <p className="mt-4 font-mono text-[11px] text-[#8E8781]">
                EN / 中文 · 60 FPS SVG Kinematics
              </p>
            </div>

            {/* Col 2: Tissue Systems */}
            <div>
              <h4 className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#211D1B]">
                {lang === 'zh' ? '组织与力学系统' : 'Tissue Systems'}
              </h4>
              <ul className="mt-3 space-y-2 text-xs">
                {SYSTEM_LINKS.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => onOpenStudio(item.id)}
                      className="text-left text-[#5E5853] transition-colors hover:text-[#BB4D4D]"
                    >
                      {lang === 'zh' ? item.labelZh : item.labelEn}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Col 3: Resources */}
            <div>
              <h4 className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#211D1B]">
                {lang === 'zh' ? '图谱导航' : 'Resources'}
              </h4>
              <ul className="mt-3 space-y-2 text-xs">
                <li>
                  <a href="#studio" className="hover:text-[#BB4D4D]">
                    {lang === 'zh' ? '交互式动态工作室' : 'Interactive Tissue Studio'}
                  </a>
                </li>
                <li>
                  <a href="#crossroads" className="hover:text-[#BB4D4D]">
                    {lang === 'zh' ? '起止点与力学分栏' : 'Origin-to-Insertion Split'}
                  </a>
                </li>
                <li>
                  <a href="#mechanics-motion" className="hover:text-[#BB4D4D]">
                    {lang === 'zh' ? 'A → B 力学对照' : 'Mechanics → Motion Pairs'}
                  </a>
                </li>
                <li>
                  <a href="#learning-path" className="hover:text-[#BB4D4D]">
                    {lang === 'zh' ? '四步渐进解剖法' : '4-Step Dissection Path'}
                  </a>
                </li>
                <li>
                  <a href="#chapters" className="hover:text-[#BB4D4D]">
                    {lang === 'zh' ? '15 章教学大纲' : '15-Chapter Curriculum'}
                  </a>
                </li>
                <li>
                  <a href="#plans" className="hover:text-[#BB4D4D]">
                    {lang === 'zh' ? '开放计划与授权' : 'Open Access & Plans'}
                  </a>
                </li>
                <li>
                  <a
                    href="https://afdian.com/a/anatoflow"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-[#BB4D4D] hover:underline"
                  >
                    {lang === 'zh'
                      ? '爱发电官方主页 (afdian.com/a/anatoflow)'
                      : 'Support on Afdian (afdian.com/a/anatoflow)'}
                  </a>
                </li>
              </ul>
            </div>

            {/* Col 4: Open Source & Vercel */}
            <div>
              <h4 className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#211D1B]">
                {lang === 'zh' ? '开源与部署架构' : 'Open Source & Vercel'}
              </h4>
              <div className="mt-3 rounded-xl border border-[#E7E1DD] bg-white p-3.5 text-xs leading-relaxed">
                <div className="flex items-center gap-1.5 font-semibold text-[#211D1B]">
                  <Code2 className="h-3.5 w-3.5 text-[#BB4D4D]" />
                  <span>
                    {lang === 'zh'
                      ? '纯静态零后端引擎'
                      : 'Zero-Backend Static Architecture'}
                  </span>
                </div>
                <p className="mt-1.5 text-[11px] text-[#5E5853]">
                  {lang === 'zh'
                    ? '基于 React + TypeScript + SVG 参数化运动学构建，一键部署至 Vercel，无网络延迟即可实时拖拽相位。'
                    : 'Powered by deterministic TypeScript kinematics and vector SVG plates. Instant edge delivery on Vercel with zero external API latency.'}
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

          <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-[#E7E1DD] pt-6 text-[11px] text-[#8E8781] sm:flex-row sm:items-center">
            <p>
              © {new Date().getFullYear()} AnatoFlow ·{' '}
              {lang === 'zh'
                ? '肌动流 · 生物力学与人体运动解剖视觉图谱'
                : 'Living Human Anatomy & Tissue Biomechanics Atlas'}
            </p>
            <p className="font-mono">
              {lang === 'zh'
                ? '仅作解剖与生物力学教学演示之用'
                : 'Built for anatomical & biomechanical education'}
            </p>
          </div>
        </div>
      </footer>

      {/* Scroll-Aware Sticky Bottom Bar */}
      <div
        className={`fixed bottom-4 left-1/2 z-40 w-[calc(100%-1.5rem)] max-w-2xl -translate-x-1/2 transition-all duration-300 ${
          showSticky
            ? 'translate-y-0 opacity-100'
            : 'pointer-events-none translate-y-6 opacity-0'
        }`}
      >
        <div className="flex items-center justify-between gap-3 rounded-full border border-[#E7E1DD] bg-[#FFFFFF]/95 px-4 py-2 shadow-[0_14px_36px_rgba(33,29,27,0.16)] backdrop-blur-md sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-[#BB4D4D]" />
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-[#211D1B] sm:text-sm">
                {activeSpec?.name[lang] ?? selectedTissueId}
              </p>
              <p className="hidden truncate font-serif text-[11px] italic text-[#8E8781] sm:block">
                {activeSpec?.latinName ?? ''}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onOpenStudio(selectedTissueId)}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#BB4D4D] px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#A33D3D]"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>
              {lang === 'zh' ? '打开交互工作室' : 'Open Interactive Studio'}
            </span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </>
  );
}
