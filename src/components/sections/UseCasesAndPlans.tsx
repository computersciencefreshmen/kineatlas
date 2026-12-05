import {
  Activity,
  ArrowRight,
  Building2,
  Check,
  GraduationCap,
  Palette,
  Sparkles,
} from 'lucide-react';
import type { Lang, TissueId } from '../../types/anatomy';

interface UseCasesAndPlansProps {
  lang: Lang;
  onOpenStudio: (id?: TissueId) => void;
}

const AUDIENCES: Array<{
  icon: typeof Palette;
  titleEn: string;
  titleZh: string;
  roleEn: string;
  roleZh: string;
  descEn: string;
  descZh: string;
  tissueId: TissueId;
  ctaEn: string;
  ctaZh: string;
}> = [
  {
    icon: Palette,
    titleEn: 'Figure & Anatomy Artists',
    titleZh: '人体造型与艺用解剖创作者',
    roleEn: 'VOLUME, SURFACE LANDMARKS & SILHOUETTE',
    roleZh: '体块穿插 · 表面起伏 · 动态轮廓',
    descEn:
      'Switch between simplified geometric volumes and bulging fusiform muscle bellies to see how clavicular vs. sternal fibers reshape surface silhouettes in dynamic poses.',
    descZh:
      '在几何简化体块与真实肌腹隆起之间一键切换，观察锁骨部与胸肋部肌纤维如何随抬臂角度重塑人体表面轮廓。',
    tissueId: 'pectoralis-major',
    ctaEn: 'Explore Pectoralis Form →',
    ctaZh: '查看胸大肌体块 →',
  },
  {
    icon: Activity,
    titleEn: 'Sports & Rehab Specialists',
    titleZh: '运动康复与体能训练专家',
    roleEn: 'ECCENTRIC LOAD, TENDON STRAIN & TORQUE',
    roleZh: '离心负荷 · 肌腱应变 · 关节力矩',
    descEn:
      'Compare concentric vs. eccentric vs. isometric modes, inspect tendon stretch hysteresis, and explain joint loading mechanics directly to patients and athletes.',
    descZh:
      '切换向心、离心与等长收缩模式，直观展示肌腱储能滞后与关节剪切力，让康复宣教与发力指导一目了然。',
    tissueId: 'achilles-tendon',
    ctaEn: 'Explore Achilles Recoil →',
    ctaZh: '查看跟腱回弹力学 →',
  },
  {
    icon: GraduationCap,
    titleEn: 'Medical & Kinesiology Students',
    titleZh: '医学生与运动人体科学学习者',
    roleEn: 'ORIGINS, INNERVATION & MULTI-SYSTEM RIGS',
    roleZh: '起止神经 · 血供支配 · 跨尺度系统',
    descEn:
      'Master origin, insertion, innervation, blood supply, and synergist/antagonist pairings alongside visceral diaphragm & helical cardiac contraction plates.',
    descZh:
      '将起点、止点、神经支配、血供与拮抗协同关系融入动态动画，同时贯通膈肌呼吸泵与心肌螺旋扭转。',
    tissueId: 'cardiac-myocardium',
    ctaEn: 'Explore Cardiac Torsion →',
    ctaZh: '查看心肌螺旋扭转 →',
  },
];

export function UseCasesAndPlans({
  lang,
  onOpenStudio,
}: UseCasesAndPlansProps) {
  return (
    <section id="use-cases" className="border-b border-[#E7E1DD] bg-white">
      {/* Audience Use Cases */}
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
        <div className="max-w-3xl">
          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#BB4D4D]">
            {lang === 'zh' ? '跨专业应用场景' : 'BUILT FOR THREE DISCIPLINES'}
          </span>
          <h2 className="mt-2.5 text-3xl font-extrabold tracking-tight text-[#211D1B] sm:text-4xl">
            {lang === 'zh'
              ? '为艺术造型、运动康复与医学教学同频打造'
              : 'One living atlas for artists, clinicians, and students'}
          </h2>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
          {AUDIENCES.map((aud) => {
            const Icon = aud.icon;
            return (
              <div
                key={aud.titleEn}
                className="flex flex-col justify-between rounded-2xl border border-[#E7E1DD] bg-[#F8F7F6] p-6 transition-colors hover:border-[#BB4D4D]/40"
              >
                <div>
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#E7E1DD] bg-white text-[#BB4D4D] shadow-sm">
                    <Icon className="h-5 w-5" />
                  </div>
                  <p className="mt-4 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#8E8781]">
                    {lang === 'zh' ? aud.roleZh : aud.roleEn}
                  </p>
                  <h3 className="mt-1.5 text-lg font-bold text-[#211D1B]">
                    {lang === 'zh' ? aud.titleZh : aud.titleEn}
                  </h3>
                  <p className="mt-2.5 text-xs leading-relaxed text-[#5E5853] sm:text-[13px]">
                    {lang === 'zh' ? aud.descZh : aud.descEn}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenStudio(aud.tissueId)}
                  className="mt-6 inline-flex w-fit items-center gap-1.5 text-xs font-semibold text-[#BB4D4D] transition-colors hover:text-[#A33D3D]"
                >
                  <span>{lang === 'zh' ? aud.ctaZh : aud.ctaEn}</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Plans Band */}
      <div
        id="plans"
        className="scroll-mt-16 border-t border-[#E7E1DD] bg-[#F7F2EF] py-16 sm:py-20 lg:py-24"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#BB4D4D]">
              {lang === 'zh' ? '开放获取与专业方案' : 'OPEN ACCESS & STUDIO PLANS'}
            </span>
            <h2 className="mt-2.5 text-3xl font-extrabold tracking-tight text-[#211D1B] sm:text-4xl">
              {lang === 'zh'
                ? '核心互动图谱永久免费，无登录门槛'
                : 'Zero-paywall interactive web atlas, transparent studio plans'}
            </h2>
            <p className="mt-3 text-sm text-[#5E5853] sm:text-base">
              {lang === 'zh'
                ? '所有 10 组实时生物力学模型与 15 章图谱均可直接在浏览器中免费交互体验。'
                : 'All 10 live biomechanical rigs and 15 curriculum chapters are open directly in your browser—no account required.'}
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
            {/* Plan 1: Open Web Atlas — Free */}
            <div className="relative flex flex-col justify-between rounded-2xl border-2 border-[#BB4D4D] bg-white p-6 shadow-[0_16px_38px_rgba(187,77,77,0.1)]">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F9ECEC] px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#BB4D4D]">
                    <Sparkles className="h-3 w-3" />
                    {lang === 'zh' ? '零门槛开放' : 'ZERO PAYWALL'}
                  </span>
                  <span className="font-mono text-xs font-semibold text-[#2E8B57]">
                    {lang === 'zh' ? '立即可用' : 'ACTIVE NOW'}
                  </span>
                </div>

                <h3 className="mt-4 text-xl font-extrabold text-[#211D1B]">
                  {lang === 'zh' ? 'Open Web Atlas 开放版' : 'Open Web Atlas'}
                </h3>
                <div className="mt-2 flex items-baseline gap-1.5">
                  <span className="font-mono text-3xl font-extrabold text-[#211D1B]">
                    {lang === 'zh' ? '¥0 / 免费' : 'Free'}
                  </span>
                  <span className="text-xs text-[#8E8781]">
                    {lang === 'zh' ? '无需注册即可使用' : 'forever on the web'}
                  </span>
                </div>

                <ul className="mt-5 space-y-2.5 text-xs text-[#5E5853] sm:text-[13px]">
                  {[
                    lang === 'zh'
                      ? '全部 10 组实时可拖拽生物力学模型'
                      : 'All 10 live scrubbable tissue rigs',
                    lang === 'zh'
                      ? '6 大解剖图层自由开关与向心/离心/等长切换'
                      : 'All 6 dissection layers & contraction modes',
                    lang === 'zh'
                      ? '完整中英双语解剖学参数与三重视角笔记'
                      : 'Full EN/中文 notes for artists, rehab & med',
                    lang === 'zh'
                      ? '实时导出当前视角 SVG 矢量图版'
                      : 'Instant single-frame SVG plate export',
                  ].map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#BB4D4D]" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <a
                href="#studio"
                onClick={(e) => {
                  e.preventDefault();
                  onOpenStudio();
                }}
                className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#BB4D4D] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#A33D3D]"
              >
                <span>
                  {lang === 'zh'
                    ? '立即免费进入工作室'
                    : 'Open Web Atlas — Free'}
                </span>
                <ArrowRight className="h-4 w-4" />
              </a>
            </div>

            {/* Plan 2: Pro Export Studio */}
            <div className="flex flex-col justify-between rounded-2xl border border-[#E7E1DD] bg-white p-6">
              <div>
                <span className="inline-flex rounded-full bg-[#F8F7F6] px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5E5853]">
                  {lang === 'zh' ? '创作者与临床讲师' : 'CREATORS & EDUCATORS'}
                </span>
                <h3 className="mt-4 text-xl font-extrabold text-[#211D1B]">
                  {lang === 'zh'
                    ? 'Pro Export Studio 专业版'
                    : 'Pro Export Studio'}
                </h3>
                <div className="mt-2 flex items-baseline gap-1.5">
                  <span className="font-mono text-3xl font-extrabold text-[#211D1B]">
                    $19
                  </span>
                  <span className="text-xs text-[#8E8781]">
                    {lang === 'zh' ? '/ 月 · 或 $149 买断' : '/mo or Lifetime $149'}
                  </span>
                </div>

                <ul className="mt-5 space-y-2.5 text-xs text-[#5E5853] sm:text-[13px]">
                  {[
                    lang === 'zh'
                      ? '包含 Open Web Atlas 全部交互功能'
                      : 'Everything in Open Web Atlas',
                    lang === 'zh'
                      ? '多帧动画序列导出（SVG / Lottie / 透明 PNG）'
                      : 'Multi-frame sequence export (SVG / PNG / Lottie)',
                    lang === 'zh'
                      ? '自定义临床患者宣教标注与配色预设'
                      : 'Custom clinical annotations & brand presets',
                    lang === 'zh'
                      ? '离线桌面打包与高分辨率讲义排版'
                      : 'Offline lecture bundle & high-DPI handouts',
                  ].map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#2E8B57]" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => onOpenStudio()}
                className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#E7E1DD] bg-[#F8F7F6] px-5 py-3 text-sm font-semibold text-[#211D1B] transition-colors hover:border-[#211D1B]/30 hover:bg-white"
              >
                <span>
                  {lang === 'zh'
                    ? '先在工作室体验导出'
                    : 'Preview Export in Studio'}
                </span>
              </button>
            </div>

            {/* Plan 3: University & Clinic License */}
            <div className="flex flex-col justify-between rounded-2xl border border-[#E7E1DD] bg-white p-6">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EFF2F3] px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#2E66B8]">
                  <Building2 className="h-3 w-3" />
                  {lang === 'zh' ? '高校与医疗机构' : 'INSTITUTIONAL'}
                </span>
                <h3 className="mt-4 text-xl font-extrabold text-[#211D1B]">
                  {lang === 'zh'
                    ? 'University & Clinic 机构授权'
                    : 'University & Clinic License'}
                </h3>
                <div className="mt-2 flex items-baseline gap-1.5">
                  <span className="font-mono text-2xl font-extrabold text-[#211D1B]">
                    {lang === 'zh' ? '按院系定制' : 'Custom Seat Pack'}
                  </span>
                </div>

                <ul className="mt-5 space-y-2.5 text-xs text-[#5E5853] sm:text-[13px]">
                  {[
                    lang === 'zh'
                      ? '全院系 / 物理治疗中心多席位统一部署'
                      : 'Campus-wide & clinic multi-seat deployment',
                    lang === 'zh'
                      ? '支持 Canvas / Moodle 课程页面内嵌'
                      : 'Direct LMS / Canvas / Moodle iframe embeds',
                    lang === 'zh'
                      ? '定制化肌骨病例与考核测验包'
                      : 'Custom pathology modules & lab assessments',
                    lang === 'zh'
                      ? '纯静态内网部署包（零外部追踪）'
                      : 'Self-hosted static intranet bundle',
                  ].map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#2E66B8]" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <a
                href="#chapters"
                className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#E7E1DD] bg-white px-5 py-3 text-sm font-semibold text-[#211D1B] transition-colors hover:border-[#2E66B8] hover:text-[#2E66B8]"
              >
                <span>
                  {lang === 'zh' ? '浏览 15 章教学大纲' : 'Browse 15-Chapter Syllabus'}
                </span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
