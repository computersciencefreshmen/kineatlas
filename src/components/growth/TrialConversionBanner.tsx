import { useState } from 'react';
import { Check, Clock, Copy, Gift, Layers, Sparkles, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import type { Lang } from '../../types/anatomy';
import { EXAM_SPRINT_PRICING, PLAN_PRICING } from '../../types/auth';
import { isAndroidNative } from '../../utils/platform';

interface TrialConversionBannerProps {
  lang: Lang;
  compact?: boolean;
}

export function TrialConversionBanner({
  lang,
  compact = false,
}: TrialConversionBannerProps) {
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
  const isExpiredTrial = user.planExpiresAt !== null && remainingMs === 0;
  const isNeverTrialFree = user.plan === 'free' && user.planExpiresAt === null;

  // In compact native studio mode, suppress banner for never-trial free users so the live SVG stage stays above the fold.
  if (compact && isNeverTrialFree) {
    return null;
  }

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

  const badgeToneClass = isActiveTrial
    ? 'bg-[#EAF6EF] text-[#1E6B4B]'
    : isExpiredTrial
      ? 'bg-[#F9ECEC] text-[#BB4D4D]'
      : 'bg-[#F3EFEA] text-[#5E5853]';

  const badgeLabel = isActiveTrial
    ? isZh
      ? `Pro 体验剩余 ${days} 天 ${hours} 小时`
      : `${days}d ${hours}h left in Pro Trial`
    : isExpiredTrial
      ? isZh
        ? '免费 Pro 体验已到期'
        : 'Pro Trial Expired'
      : isZh
        ? '免费版 · 3 组核心模型已开放'
        : 'Free Plan · 3 Core Rigs Open';

  const ctaLabel = androidNative
    ? isZh
      ? `$${EXAM_SPRINT_PRICING.usd} 冲刺 / $${PLAN_PRICING.pro.usd} 永久`
      : `$${EXAM_SPRINT_PRICING.usd} Sprint / $${PLAN_PRICING.pro.usd} Lifetime`
    : isZh
      ? `¥${EXAM_SPRINT_PRICING.rmb} 冲刺 / ¥${proDisplayRmb} 永久`
      : `$${EXAM_SPRINT_PRICING.usd} Sprint / $${PLAN_PRICING.pro.usd} Lifetime`;

  if (compact) {
    return (
      <div className="border-b border-[#E7E1DD] bg-[#FAF4F2]/90 px-3 py-1.5 text-[11px] text-[#211D1B]">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-2">
          <span
            className={`inline-flex min-w-0 items-center gap-1 truncate rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${badgeToneClass}`}
          >
            <Clock className="h-3 w-3 shrink-0" />
            <span className="truncate">{badgeLabel}</span>
          </span>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => openUpgradeModal('pro')}
              className="inline-flex min-h-[28px] items-center gap-1 rounded-full bg-[#BB4D4D] px-2.5 py-0.5 text-[10px] font-bold text-white shadow-sm transition-colors hover:bg-[#A33D3D]"
            >
              <Sparkles className="h-3 w-3 shrink-0" />
              <span>{isZh ? '解锁 16 组' : 'Upgrade'}</span>
            </button>
            <button
              type="button"
              onClick={() => setDismissed(true)}
              aria-label={isZh ? '收起提示' : 'Dismiss'}
              className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[#6E6761] hover:bg-black/5 hover:text-[#211D1B]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="border-b border-[#BB4D4D]/20 bg-gradient-to-r from-[#FAF4F2] via-[#FFFDFB] to-[#EAF6EF]/70 px-4 py-2.5 text-xs text-[#211D1B]">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold ${badgeToneClass}`}
          >
            {isNeverTrialFree ? (
              <Layers className="h-3 w-3" />
            ) : (
              <Clock className="h-3 w-3" />
            )}
            {badgeLabel}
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
              className="inline-flex min-h-[32px] items-center gap-1.5 rounded-full border border-[#2E8B57]/35 bg-white px-3 py-1 text-[11px] font-bold text-[#1E6B4B] shadow-sm transition-colors hover:bg-[#EAF6EF]"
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
            className="inline-flex min-h-[32px] items-center gap-1 rounded-full bg-[#BB4D4D] px-3 py-1 text-[11px] font-bold text-white shadow-sm transition-colors hover:bg-[#A33D3D]"
          >
            <Sparkles className="h-3 w-3" />
            <span>{ctaLabel}</span>
          </button>

          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label={isZh ? '收起提示' : 'Dismiss'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#6E6761] hover:bg-black/5 hover:text-[#211D1B]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
