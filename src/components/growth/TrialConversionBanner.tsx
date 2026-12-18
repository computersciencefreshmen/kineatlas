import { useState } from 'react';
import { Check, Clock, Copy, Gift, Sparkles, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import type { Lang } from '../../types/anatomy';
import { EXAM_SPRINT_PRICING, PLAN_PRICING } from '../../types/auth';
import { isAndroidNative } from '../../utils/platform';

interface TrialConversionBannerProps {
  lang: Lang;
}

export function TrialConversionBanner({ lang }: TrialConversionBannerProps) {
  const { user, isAdmin, capturedRef, openUpgradeModal } = useAuth();
  const [dismissed, setDismissed] = useState(false);
  const [copiedInvite, setCopiedInvite] = useState(false);

  if (!user || isAdmin || dismissed) return null;

  const isLifetimePaid =
    (user.plan === 'pro' || user.plan === 'creator') &&
    user.planExpiresAt === null;
  if (isLifetimePaid) return null;

  const isZh = lang === 'zh';
  const androidNative = isAndroidNative();
  const nowMs = Date.now();
  const expiresMs = user.planExpiresAt ? new Date(user.planExpiresAt).getTime() : 0;
  const remainingMs = Math.max(0, expiresMs - nowMs);
  const isActiveTrial = (user.plan === 'pro' || user.plan === 'creator') && remainingMs > 0;

  const days = Math.floor(remainingMs / 86_400_000);
  const hours = Math.floor((remainingMs % 86_400_000) / 3_600_000);
  const invitedCount = user.invitedCount ?? 0;

  const isBsuCampusRef =
    !androidNative && isZh && Boolean(capturedRef && /^bsu/i.test(capturedRef.trim()));
  const proDisplayRmb = isBsuCampusRef ? Math.max(0, PLAN_PRICING.pro.rmb - 30) : PLAN_PRICING.pro.rmb;

  const inviteUrl = `https://anatoflow.com/${isZh ? 'zh' : ''}?ref=${encodeURIComponent(user.referralCode)}`;

  const handleCopyInvite = async () => {
    const shareText = isZh
      ? `我最近复习《运动解剖学》在用 AnatoFlow 肌动流（能直接拖拽 60fps 肌肉动图看起止点和发力矢量），走我这个链接免费注册就送 3 天全站 Pro 试用，还能免费打印 A4 期末速记 PDF：${inviteUrl}`
      : `I'm reviewing biomechanics with AnatoFlow (interactive 60 FPS origin/insertion rigs). Sign up with my link for an instant 3-day Pro trial + printable A4 study guide: ${inviteUrl}`;

    try {
      await navigator.clipboard.writeText(shareText);
      setCopiedInvite(true);
      window.setTimeout(() => setCopiedInvite(false), 3000);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  return (
    <div className="border-b border-[#BB4D4D]/20 bg-gradient-to-r from-[#FAF4F2] via-[#FFFDFB] to-[#EAF6EF]/70 px-4 py-2.5 text-xs text-[#211D1B]">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold ${
              isActiveTrial
                ? 'bg-[#EAF6EF] text-[#1E6B4B]'
                : 'bg-[#F9ECEC] text-[#BB4D4D]'
            }`}
          >
            <Clock className="h-3 w-3" />
            {isActiveTrial
              ? isZh
                ? `Pro 体验剩余 ${days} 天 ${hours} 小时`
                : `${days}d ${hours}h left in Pro Trial`
              : isZh
                ? '免费 Pro 体验已到期'
                : 'Pro Trial Expired'}
          </span>

          {!androidNative && (
            <span className="text-[11px] font-medium text-[#5E5853] sm:text-xs">
              {isZh
                ? '每邀 1 位同学免费注册，双方各得 3 天全站 Pro（最高叠加 14 天）'
                : 'Invite a classmate for +3 free days of Pro each (up to 14 days)'}
              {invitedCount > 0 && (
                <strong className="ml-1.5 font-mono text-[#2E8B57]">
                  · {isZh ? `已邀 ${invitedCount} 人` : `${invitedCount} invited`}
                </strong>
              )}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!androidNative && (
            <button
              type="button"
              onClick={() => void handleCopyInvite()}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#2E8B57]/35 bg-white px-3 py-1 text-[11px] font-bold text-[#1E6B4B] shadow-sm transition-colors hover:bg-[#EAF6EF]"
            >
              {copiedInvite ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#2E8B57]" />
                  <span>{isZh ? '已复制室友邀请文案！' : 'Invite link copied!'}</span>
                </>
              ) : (
                <>
                  <Gift className="h-3.5 w-3.5 text-[#2E8B57]" />
                  <Copy className="h-3 w-3" />
                  <span>{isZh ? '邀 1 位同学免费 +3 天 Pro' : 'Invite Classmate (+3d Pro)'}</span>
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => openUpgradeModal('pro')}
            className="inline-flex items-center gap-1 rounded-full bg-[#BB4D4D] px-3 py-1 text-[11px] font-bold text-white shadow-sm transition-colors hover:bg-[#A33D3D]"
          >
            <Sparkles className="h-3 w-3" />
            <span>
              {androidNative
                ? isZh
                  ? `$${EXAM_SPRINT_PRICING.usd} 冲刺 / $${PLAN_PRICING.pro.usd} 永久`
                  : `$${EXAM_SPRINT_PRICING.usd} Sprint / $${PLAN_PRICING.pro.usd} Lifetime`
                : isZh
                  ? `¥${EXAM_SPRINT_PRICING.rmb} 冲刺 / ¥${proDisplayRmb} 永久`
                  : `$${EXAM_SPRINT_PRICING.usd} Sprint / $${PLAN_PRICING.pro.usd} Lifetime`}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label={isZh ? '收起提示' : 'Dismiss'}
            className="rounded-full p-1 text-[#8E8781] hover:bg-black/5 hover:text-[#211D1B]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
