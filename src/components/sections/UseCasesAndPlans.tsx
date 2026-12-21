import {
  Activity,
  ArrowRight,
  Building2,
  Check,
  Crown,
  GraduationCap,
  Palette,
  Sparkles,
  Tag,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import type { Lang, TissueId } from '../../types/anatomy';
import { EXAM_SPRINT_PRICING, PLAN_PRICING, type PlanTier } from '../../types/auth';
import { isAndroidNative } from '../../utils/platform';

interface UseCasesAndPlansProps {
  lang: Lang;
  onOpenStudio: (id?: TissueId) => void;
  isPro?: boolean;
  onOpenUpgrade?: (plan?: Exclude<PlanTier, 'free'>) => void;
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
  isPro = false,
  onOpenUpgrade,
}: UseCasesAndPlansProps) {
  const { capturedRef } = useAuth();
  const androidNative = isAndroidNative();
  const currency = androidNative ? 'USD' : lang === 'zh' ? 'CNY' : 'USD';
  const isBsuCampusRef =
    !androidNative &&
    lang === 'zh' &&
    Boolean(capturedRef && /^bsu/i.test(capturedRef.trim()));

  const proPrice =
    currency === 'CNY'
      ? `¥${isBsuCampusRef ? Math.max(0, PLAN_PRICING.pro.rmb - 30) : PLAN_PRICING.pro.rmb}`
      : `$${PLAN_PRICING.pro.usd}`;
  const proOriginal =
    currency === 'CNY'
      ? `¥${PLAN_PRICING.pro.rmbOriginal}`
      : `$${PLAN_PRICING.pro.usdOriginal}`;

  const creatorPrice =
    currency === 'CNY' ? `¥${PLAN_PRICING.creator.rmb}` : `$${PLAN_PRICING.creator.usd}`;
  const creatorOriginal =
    currency === 'CNY'
      ? `¥${PLAN_PRICING.creator.rmbOriginal}`
      : `$${PLAN_PRICING.creator.usdOriginal}`;

  const proDiscountPct =
    currency === 'CNY'
      ? Math.round(
          (1 -
            (isBsuCampusRef ? Math.max(0, PLAN_PRICING.pro.rmb - 30) : PLAN_PRICING.pro.rmb) /
              PLAN_PRICING.pro.rmbOriginal) *
            100,
        )
      : Math.round((1 - PLAN_PRICING.pro.usd / PLAN_PRICING.pro.usdOriginal) * 100);
  const creatorDiscountPct =
    currency === 'CNY'
      ? Math.round((1 - PLAN_PRICING.creator.rmb / PLAN_PRICING.creator.rmbOriginal) * 100)
      : Math.round((1 - PLAN_PRICING.creator.usd / PLAN_PRICING.creator.usdOriginal) * 100);

  return (
    <section id="use-cases" className="border-b border-[#E7E1DD] bg-white">
      {/* Audience Use Cases */}
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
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

        <div className="mt-8 grid grid-cols-1 gap-5 sm:mt-10 sm:gap-6 md:grid-cols-3">
          {AUDIENCES.map((aud) => {
            const Icon = aud.icon;
            return (
              <div
                key={aud.titleEn}
                className="flex flex-col justify-between rounded-2xl border border-[#E7E1DD] bg-[#F8F7F6] p-6 transition-all hover:border-[#BB4D4D]/40 hover:shadow-[0_10px_24px_rgba(33,29,27,0.05)]"
              >
                <div>
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#E7E1DD] bg-white text-[#BB4D4D] shadow-sm">
                    <Icon className="h-5 w-5" />
                  </div>
                  <p className="mt-4 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#6E6761]">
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
                  className="mt-5 inline-flex min-h-[38px] w-fit items-center gap-1.5 text-xs font-semibold text-[#BB4D4D] transition-colors hover:text-[#A33D3D]"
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
        className="scroll-mt-16 border-t border-[#E7E1DD] bg-[#F7F2EF] py-12 sm:py-20 lg:py-24"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#BB4D4D]">
              {lang === 'zh' ? '开放体验与专业买断方案' : 'FREEMIUM ACCESS & LIFETIME PLANS'}
            </span>
            <h2 className="mt-2.5 text-3xl font-extrabold tracking-tight text-[#211D1B] sm:text-4xl">
              {lang === 'zh'
                ? '3 组核心肌肉免费体验，一次买断永久解锁全库'
                : 'Start free with 3 core muscles, unlock the full atlas for life'}
            </h2>
            <p className="mt-3 text-sm text-[#5E5853] sm:text-base">
              {lang === 'zh'
                ? androidNative
                  ? '无月费订阅绑架，支持兑换码试用与一次性买断永久解锁。'
                  : '无月费订阅绑架，支持兑换码试用、校园立减与高校 5 人团购方案。'
                : androidNative
                  ? 'No recurring subscription lock-in. Redeem trial codes or unlock lifetime access.'
                  : 'No recurring subscription lock-in. Redeem trial codes or group academic licenses.'}
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 sm:mt-10 md:grid-cols-3">
            {/* Plan 1: Free 免费体验版 */}
            <div className="flex flex-col justify-between rounded-2xl border border-[#E7E1DD] bg-white p-6 shadow-sm">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F8F7F6] px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5E5853]">
                    <Sparkles className="h-3 w-3 text-[#BB4D4D]" />
                    {lang === 'zh' ? '免登录体验' : 'ZERO LOGIN'}
                  </span>
                  <span className="font-mono text-xs font-semibold text-[#2E8B57]">
                    {lang === 'zh' ? '立即可用' : 'OPEN ACCESS'}
                  </span>
                </div>

                <h3 className="mt-4 text-xl font-extrabold text-[#211D1B]">
                  {lang === 'zh' ? 'Free 免费体验版' : 'Free Starter'}
                </h3>
                <div className="mt-2 flex flex-wrap items-baseline gap-2">
                  <span className="font-mono text-3xl font-extrabold text-[#211D1B] tabular-nums">
                    {currency === 'CNY' ? '¥0' : '$0'}
                  </span>
                  <span className="text-xs font-medium text-[#6E6761]">
                    {lang === 'zh' ? '永久免费 · 无需注册' : 'forever · no login needed'}
                  </span>
                </div>

                <ul className="mt-5 space-y-2.5 text-xs text-[#5E5853] sm:text-[13px]">
                  {[
                    lang === 'zh'
                      ? '3 组核心肌肉实时动画免登录体验（肱二头肌 / 胸大肌 / 旋前圆肌）'
                      : '3 core muscle rigs live in browser (Biceps, Pectoralis, Pronator)',
                    lang === 'zh'
                      ? '基础起止点与力矢量图层实时交互'
                      : 'Origin/Insertion anchors & Force Vector layers',
                    lang === 'zh'
                      ? '60 帧逐帧拖拽与向心收缩生物力学指标'
                      : '60-frame scrubbing & concentric telemetry',
                    lang === 'zh'
                      ? '全站 16 组标本双语解剖学参数与训练康复实践卡完整查阅'
                      : 'Full EN/中文 monograph notes & Field Cards across all 16 rigs',
                  ].map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#2E8B57]" />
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
                className="mt-7 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-[#E7E1DD] bg-[#F8F7F6] px-5 py-3 text-sm font-semibold text-[#211D1B] transition-colors hover:border-[#211D1B]/30 hover:bg-white"
              >
                <span>{lang === 'zh' ? '免费开始体验 →' : 'Start Free in Studio →'}</span>
              </a>
            </div>

            {/* Plan 2: Pro 永久买断版 (Highlighted Recommended) */}
            <div className="relative flex flex-col justify-between rounded-2xl border-2 border-[#BB4D4D] bg-white p-6 shadow-[0_16px_38px_rgba(187,77,77,0.14)]">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F9ECEC] px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#BB4D4D]">
                    <Crown className="h-3 w-3" />
                    {lang === 'zh' ? '推荐 · 永久买断' : 'RECOMMENDED · LIFETIME'}
                  </span>
                  {isPro ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF7F2] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-[#2E8B57]">
                      <Check className="h-3 w-3" />
                      {lang === 'zh' ? '已开通 Pro' : 'PRO ACTIVE'}
                    </span>
                  ) : isBsuCampusRef ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF6EF] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#2E8B57]">
                      已享北体校园价 · BSU2026
                    </span>
                  ) : null}
                </div>

                <h3 className="mt-4 text-xl font-extrabold text-[#211D1B]">
                  {lang === 'zh' ? 'Pro 永久买断版' : 'Pro Lifetime'}
                </h3>
                <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1.5">
                  <span className="font-mono text-3xl font-extrabold leading-none text-[#211D1B] tabular-nums">
                    {proPrice}
                  </span>
                  {isBsuCampusRef && (
                    <span className="font-mono text-sm text-[#6E6761] line-through tabular-nums">
                      ¥{PLAN_PRICING.pro.rmb}
                    </span>
                  )}
                  <span className="font-mono text-sm text-[#6E6761] line-through tabular-nums">
                    {proOriginal}
                  </span>
                  {proDiscountPct > 0 && (
                    <span className="inline-flex items-center rounded-full bg-[#F9ECEC] px-2 py-0.5 font-mono text-[10px] font-bold text-[#BB4D4D]">
                      {lang === 'zh' ? `立省 ${proDiscountPct}%` : `-${proDiscountPct}%`}
                    </span>
                  )}
                  <span className="text-xs font-medium text-[#6E6761]">
                    {lang === 'zh' ? '一次买断 · 永久有效' : 'one-time payment'}
                  </span>
                </div>

                <div className="mt-3 inline-flex w-full items-center gap-1.5 rounded-xl border border-[#BB4D4D]/25 bg-[#F9ECEC]/80 px-3 py-2 text-[11px] font-semibold text-[#BB4D4D]">
                  <Tag className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    {lang === 'zh'
                      ? isBsuCampusRef
                        ? `已自动套用北体校园码 BSU2026（立减 ¥30）· 期末 14 天冲刺仅 ¥${EXAM_SPRINT_PRICING.rmb}`
                        : androidNative
                          ? `Google Play 14 天冲刺 $${EXAM_SPRINT_PRICING.usd} · 永久版 $${PLAN_PRICING.pro.usd}`
                          : `期末 14 天冲刺仅 ¥${EXAM_SPRINT_PRICING.rmb} · 校园码 BSU2026 永久 ¥69`
                      : `14-Day Exam Pass $${EXAM_SPRINT_PRICING.usd} · Lifetime $${PLAN_PRICING.pro.usd}`}
                  </span>
                </div>

                <ul className="mt-5 space-y-2.5 text-xs text-[#5E5853] sm:text-[13px]">
                  {[
                    lang === 'zh'
                      ? '全部 16 组组织与关节模型（3 免费 + 13 Pro 关节复合体、股四/内收/髂胫束、跟腱与内脏）'
                      : 'All 16 live biomechanical rigs unlocked (3 Free + 13 Pro)',
                    lang === 'zh'
                      ? '6 大解剖图层全开（运动残影、简明几何体、深层结构）'
                      : 'All 6 dissection layers (Onion-Skin, Simplified Form, Deep Layer)',
                    lang === 'zh'
                      ? '向心 / 离心 / 等长三种收缩模式随时对比'
                      : 'Concentric, Eccentric & Isometric contraction modes',
                    lang === 'zh'
                      ? '无水印高清 PNG & 纯净 SVG 矢量图导出'
                      : 'Watermark-free HD PNG & clean SVG plate export',
                  ].map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#BB4D4D]" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {isPro ? (
                <div className="mt-7 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-[#2E8B57]/30 bg-[#EEF7F2] px-5 py-3 text-sm font-semibold text-[#2E8B57]">
                  <Check className="h-4 w-4" />
                  <span>{lang === 'zh' ? '已开通 Pro' : 'Pro Active'}</span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => onOpenUpgrade?.('pro')}
                  className="mt-7 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[#BB4D4D] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#A33D3D]"
                >
                  <span>{lang === 'zh' ? '立即开通 Pro' : 'Unlock Pro Lifetime'}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* Plan 3: Creator 创作者 / 高校团购 */}
            <div className="flex flex-col justify-between rounded-2xl border border-[#E7E1DD] bg-white p-6 shadow-sm">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EFF2F3] px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#2E66B8]">
                    <Building2 className="h-3 w-3" />
                    {lang === 'zh'
                      ? androidNative
                        ? '创作者与多端授权'
                        : '创作者与高校团购'
                      : androidNative
                        ? 'CREATOR EDITION'
                        : 'CREATOR & CAMPUS PACK'}
                  </span>
                </div>

                <h3 className="mt-4 text-xl font-extrabold text-[#211D1B]">
                  {lang === 'zh'
                    ? androidNative
                      ? 'Creator 创作者永久版'
                      : 'Creator 创作者 / 高校团购'
                    : androidNative
                      ? 'Creator Lifetime'
                      : 'Creator & Campus Pack'}
                </h3>
                <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1.5">
                  <span className="font-mono text-3xl font-extrabold leading-none text-[#211D1B] tabular-nums">
                    {creatorPrice}
                  </span>
                  <span className="font-mono text-sm text-[#6E6761] line-through tabular-nums">
                    {creatorOriginal}
                  </span>
                  {creatorDiscountPct > 0 && (
                    <span className="inline-flex items-center rounded-full bg-[#EFF2F3] px-2 py-0.5 font-mono text-[10px] font-bold text-[#2E66B8]">
                      {lang === 'zh' ? `立省 ${creatorDiscountPct}%` : `-${creatorDiscountPct}%`}
                    </span>
                  )}
                </div>

                <div className="mt-3 inline-flex w-full items-center gap-1.5 rounded-xl border border-[#2E66B8]/25 bg-[#EFF2F3] px-3 py-2 text-[11px] font-semibold text-[#2E66B8]">
                  <GraduationCap className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    {lang === 'zh'
                      ? androidNative
                        ? '支持 2 台设备同时在线（网页 + 平板/手机）'
                        : '5人高校团购 ¥49/人 · 支持教研室拼团'
                      : androidNative
                        ? 'Up to 2 active devices (Web + Android)'
                        : '5-Seat Lab & Classroom Pack available'}
                  </span>
                </div>

                <ul className="mt-5 space-y-2.5 text-xs text-[#5E5853] sm:text-[13px]">
                  {[
                    lang === 'zh'
                      ? '包含 Pro 永久买断版全部 16 组动效、实践卡与图层'
                      : 'Everything in Pro Lifetime (all 16 rigs & Field Cards) included',
                    lang === 'zh'
                      ? '课堂投屏教学、网课与短视频商用授权'
                      : 'Classroom projection & commercial video/course license',
                    lang === 'zh'
                      ? '新肌群与关节病例动效优先点单制作'
                      : 'Priority custom muscle & joint pathology rig requests',
                    lang === 'zh'
                      ? androidNative
                        ? '支持兑换码快速激活与跨设备同步学习进度'
                        : '支持 5 人高校团购席位开通与批量兑换码'
                      : androidNative
                        ? 'Redeem access codes & sync across Web + Android'
                        : '5-seat campus group activation & batch code support',
                  ].map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#2E66B8]" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => onOpenUpgrade?.('creator')}
                className="mt-7 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-[#211D1B] bg-[#211D1B] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#37312E]"
              >
                <span>
                  {lang === 'zh'
                    ? androidNative
                      ? '开通创作者永久版 →'
                      : '开通创作者版 / 校园团购 →'
                    : androidNative
                      ? 'Get Creator Lifetime →'
                      : 'Get Creator / Campus Pack →'}
                </span>
              </button>
            </div>
          </div>
          {/* Trust & Guarantee Strip */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 rounded-2xl border border-[#E7E1DD] bg-white px-5 py-3.5 text-xs text-[#5E5853]">
            <span>
              {lang === 'zh'
                ? '✓ 注册即送 3 天全站 Pro 试用（免绑卡）'
                : '✓ Instant 3-day full Pro trial on signup'}
            </span>
            <span>
              {lang === 'zh'
                ? '✓ 支持 7 天无理由全额退款 · 一次性买断不自动续费'
                : '✓ 7-day no-questions-asked refund · Zero auto-renewal'}
            </span>
            <span>
              {androidNative
                ? lang === 'zh'
                  ? '✓ 官方客服：support@anatoflow.com（仅作教学与评估参考，非医疗诊断）'
                  : '✓ Support: support@anatoflow.com (educational reference only)'
                : lang === 'zh'
                  ? '✓ 官方客服：afdian.com/a/anatoflow（仅作教学与评估参考，非医疗诊断）'
                  : '✓ Support: support@anatoflow.com (educational reference only)'}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
