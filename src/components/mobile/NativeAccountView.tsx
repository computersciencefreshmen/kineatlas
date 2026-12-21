import { useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Crown,
  ExternalLink,
  Gift,
  Globe,
  LogIn,
  LogOut,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiVerifyGooglePlayPurchase } from '../../services/authApi';
import { openExternalUrl } from '../../services/nativeFiles';
import { acknowledgePlayPurchase, restorePlayPurchases } from '../../services/playBilling';
import type { Lang } from '../../types/anatomy';
import {
  EXAM_SPRINT_PRICING,
  GOOGLE_PLAY_PACKAGE_NAME,
  PLAN_PRICING,
} from '../../types/auth';
import { triggerHaptic } from '../../utils/platform';

interface NativeAccountViewProps {
  lang: Lang;
  onToggleLang: () => void;
  onOpenCheatSheet: () => void;
}

export function NativeAccountView({
  lang,
  onToggleLang,
  onOpenCheatSheet,
}: NativeAccountViewProps) {
  const {
    user,
    isPro,
    isCreator,
    isAdmin,
    openAuthModal,
    openUpgradeModal,
    openAdminModal,
    refreshUser,
    logout,
    deleteAccount,
  } = useAuth();

  const [restoring, setRestoring] = useState(false);
  const [restoreFeedback, setRestoreFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [showDeletePanel, setShowDeletePanel] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const isZh = lang === 'zh';

  const expiryText = user?.planExpiresAt
    ? new Date(user.planExpiresAt).toLocaleDateString(isZh ? 'zh-CN' : 'en-US')
    : null;

  const tierTitle = isCreator
    ? isZh
      ? 'Creator 创作者永久版'
      : 'Creator Commercial Lifetime'
    : isPro
      ? expiryText
        ? isZh
          ? `Pro 限时体验 · 有效期至 ${expiryText}`
          : `Pro Pass · Active until ${expiryText}`
        : isZh
          ? 'Pro 永久买断版'
          : 'Pro Lifetime'
      : isZh
        ? 'Free 永久免费版'
        : 'Free Starter';

  const handleRestorePlay = async () => {
    if (!user) {
      openAuthModal('login');
      return;
    }

    setRestoring(true);
    setRestoreFeedback(null);
    void triggerHaptic('light');
    try {
      const purchases = await restorePlayPurchases();
      if (purchases.length === 0) {
        setRestoreFeedback({
          type: 'error',
          text: isZh
            ? '当前 Google 账号下暂无可恢复的购买记录。'
            : 'No previous Google Play purchases were found for this Google account.',
        });
        return;
      }

      let verified = false;
      for (const purchase of purchases) {
        if (!purchase.purchaseToken || !purchase.productId) continue;
        await apiVerifyGooglePlayPurchase({
          productId: purchase.productId,
          purchaseToken: purchase.purchaseToken,
          orderId: purchase.orderId,
          packageName: GOOGLE_PLAY_PACKAGE_NAME,
        });
        await acknowledgePlayPurchase(purchase.purchaseToken);
        verified = true;
      }

      if (verified) {
        await refreshUser();
        setRestoreFeedback({
          type: 'success',
          text: isZh
            ? '已恢复 Google Play 购买并同步 Pro 权限。'
            : 'Google Play purchases restored cleanly!',
        });
        void triggerHaptic('medium');
      }
    } catch (err) {
      setRestoreFeedback({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : isZh
              ? '无法连接 Google Play 商店，请在安装 Google Play 服务的设备上重试。'
              : 'Google Play Billing unavailable on this device or account.',
      });
    } finally {
      setRestoring(false);
    }
  };

  const handleConfirmDelete = async (e: FormEvent) => {
    e.preventDefault();
    if (!confirmPassword) {
      setDeleteError(isZh ? '请输入登录密码确认注销' : 'Please enter your password');
      return;
    }

    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteAccount(confirmPassword);
      setShowDeletePanel(false);
      setConfirmPassword('');
    } catch (err) {
      setDeleteError(
        err instanceof Error
          ? err.message
          : isZh
            ? '注销失败，请核对密码'
            : 'Failed to delete account',
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="bg-[#F8F7F6] px-3.5 py-4 sm:px-6">
      <div className="mx-auto max-w-2xl space-y-4">
        {/* Account Identity or Sign-In Hero */}
        {!user ? (
          <div className="rounded-2xl border border-[#BB4D4D]/25 bg-white p-5 shadow-sm">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF6EF] px-3 py-1 text-[11px] font-bold text-[#1E6B4B]">
              <Gift className="h-3.5 w-3.5 text-[#2E8B57]" />
              <span>
                {isZh
                  ? '新用户注册即送 3 天全站 Pro 试用（免绑卡）'
                  : 'Free Signup Gift: Instant 3-Day Pro Trial'}
              </span>
            </div>

            <h2 className="mt-3 text-xl font-extrabold tracking-tight text-[#211D1B]">
              {isZh ? '登录或创建 AnatoFlow 档案' : 'Sign in to AnatoFlow'}
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[#5E5853]">
              {isZh
                ? '一个账号同步网页版与 Android 端权益。立即解锁全部 16 组 60fps 动态模型、6 层解剖切面、离心/等长收缩对比与无水印导出。'
                : 'Sync your Pro license across Web & Android. Unlock all 16 60 FPS tissue rigs, 6 dissection layers, eccentric/isometric modes, and clean exports.'}
            </p>

            <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={() => openAuthModal('register')}
                className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-2 rounded-full bg-[#BB4D4D] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[#A33D3D]"
              >
                <UserPlus className="h-4 w-4" />
                <span>{isZh ? '免费注册领 3 天 Pro' : 'Create Free Account (+3d Pro)'}</span>
              </button>
              <button
                type="button"
                onClick={() => openAuthModal('login')}
                className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-2 rounded-full border border-[#E7E1DD] bg-[#F8F7F6] px-5 py-2.5 text-xs font-bold text-[#211D1B] transition-colors hover:border-[#211D1B]/35 hover:bg-white"
              >
                <LogIn className="h-4 w-4" />
                <span>{isZh ? '已有账号登录' : 'Sign In'}</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-[#E7E1DD] bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F9ECEC] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#BB4D4D]">
                  <UserCheck className="h-3 w-3" />
                  <span>{isZh ? '已登录档案' : 'SIGNED IN'}</span>
                </span>
                <h2 className="mt-2 truncate text-lg font-extrabold text-[#211D1B]">
                  {user.nickname}
                </h2>
                <p className="truncate font-mono text-xs text-[#6E6761]">{user.email}</p>
              </div>

              <span
                className={`shrink-0 rounded-full px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider ${
                  isAdmin
                    ? 'bg-[#211D1B] text-white'
                    : isPro
                      ? 'bg-[#EAF6EF] text-[#1E6B4B]'
                      : 'bg-[#F8F7F6] text-[#5E5853] ring-1 ring-[#E7E1DD]'
                }`}
              >
                {isAdmin ? 'ADMIN' : isCreator ? 'CREATOR' : isPro ? 'PRO' : 'FREE'}
              </span>
            </div>

            <div className="mt-4 rounded-xl border border-[#E7E1DD] bg-[#FAF8F5] p-3.5">
              <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[#5E5853]">
                {isCreator ? (
                  <Crown className="h-4 w-4 text-[#C99A49]" />
                ) : (
                  <Award className="h-4 w-4 text-[#BB4D4D]" />
                )}
                <span>{isZh ? '当前授权等级' : 'Current License'}</span>
              </div>
              <div className="mt-1 text-sm font-extrabold text-[#211D1B]">{tierTitle}</div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {isAdmin && (
                <button
                  type="button"
                  onClick={openAdminModal}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#211D1B] px-4 py-2 text-xs font-bold text-white"
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-[#C99A49]" />
                  <span>{isZh ? 'Admin 后台' : 'Admin Dashboard'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  void logout();
                }}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#E7E1DD] bg-[#F8F7F6] px-4 py-2 text-xs font-semibold text-[#5E5853] hover:text-[#211D1B]"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>{isZh ? '退出登录' : 'Sign Out'}</span>
              </button>
            </div>
          </div>
        )}

        {/* Google Play Licensing & Restore Card */}
        <div className="rounded-2xl border border-[#E7E1DD] bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#BB4D4D]">
                  GOOGLE PLAY BILLING
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#F8F7F6] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#6E6761] ring-1 ring-[#E7E1DD]">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      restoring ? 'animate-pulse bg-[#C99A49]' : 'bg-[#2E8B57]'
                    }`}
                  />
                  <span>
                    {restoring
                      ? isZh
                        ? '正在同步 Play 商店'
                        : 'Syncing with Play'
                      : isZh
                        ? 'Play 结算就绪'
                        : 'Play Ready'}
                  </span>
                </span>
              </div>
              <h3 className="mt-1 text-base font-extrabold text-[#211D1B]">
                {isPro
                  ? isZh
                    ? '管理 Pro 授权与恢复购买'
                    : 'Manage Pro License & Restore'
                  : isZh
                    ? '升级 Pro 专业图谱 / 恢复购买'
                    : 'Upgrade to Pro / Restore Purchases'}
              </h3>
            </div>
            <Sparkles className="h-5 w-5 shrink-0 text-[#BB4D4D]" />
          </div>

          <p className="mt-1.5 text-xs leading-relaxed text-[#5E5853]">
            {isZh
              ? `支持 ${EXAM_SPRINT_PRICING.durationDays} 天冲刺（$${EXAM_SPRINT_PRICING.usd}）、Pro 永久买断（$${PLAN_PRICING.pro.usd}）及 Creator 创作者永久版（$${PLAN_PRICING.creator.usd}），或输入授权激活码开通。`
              : `Choose a ${EXAM_SPRINT_PRICING.durationDays}-Day Pass ($${EXAM_SPRINT_PRICING.usd}), Pro Lifetime ($${PLAN_PRICING.pro.usd}), or Creator Studio ($${PLAN_PRICING.creator.usd}) via Google Play, or redeem an activation key.`}
          </p>

          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={() => openUpgradeModal('pro')}
              className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-full bg-[#BB4D4D] px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#A33D3D]"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>
                {isPro
                  ? isZh
                    ? '查看方案 / 兑换激活码'
                    : 'Plans & Redeem Code'
                  : isZh
                    ? '立即升级 Pro（Google Play）'
                    : 'Unlock Pro via Google Play'}
              </span>
            </button>

            <button
              type="button"
              disabled={restoring}
              onClick={() => void handleRestorePlay()}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full border border-[#E7E1DD] bg-[#F8F7F6] px-4 py-2.5 text-xs font-bold text-[#211D1B] hover:border-[#211D1B]/30 disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${restoring ? 'animate-spin' : ''}`} />
              <span>
                {restoring
                  ? isZh
                    ? '正在恢复购买...'
                    : 'Restoring...'
                  : isZh
                    ? '恢复购买'
                    : 'Restore Purchases'}
              </span>
            </button>
          </div>

          {restoring && (
            <div
              role="status"
              aria-live="polite"
              className="mt-3 flex items-center gap-2 rounded-xl border border-[#E7E1DD] bg-[#FAF8F5] px-3 py-2 text-xs font-medium text-[#5E5853]"
            >
              <RefreshCw className="h-3.5 w-3.5 shrink-0 animate-spin text-[#BB4D4D]" />
              <span>
                {isZh
                  ? '正在查询 Google Play 购买记录并验证授权...'
                  : 'Checking Google Play purchase history and verifying license...'}
              </span>
            </div>
          )}

          {restoreFeedback && (
            <div
              role="status"
              className={`mt-3 flex items-start gap-2 rounded-xl border px-3 py-2 text-xs font-medium ${
                restoreFeedback.type === 'success'
                  ? 'border-[#2E8B57]/30 bg-[#EAF6EF] text-[#1E6B4B]'
                  : 'border-[#BB4D4D]/30 bg-[#F9ECEC] text-[#A33D3D]'
              }`}
            >
              {restoreFeedback.type === 'success' ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              ) : (
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              )}
              <span>{restoreFeedback.text}</span>
            </div>
          )}
        </div>

        {/* App Settings & Study Sheet Shortcut */}
        <div className="rounded-2xl border border-[#E7E1DD] bg-white p-5 shadow-sm">
          <h3 className="text-sm font-extrabold text-[#211D1B]">
            {isZh ? '应用设置与学习资料' : 'Preferences & Study Tools'}
          </h3>

          <div className="mt-3 divide-y divide-[#E7E1DD]">
            <div className="flex items-center justify-between gap-3 py-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#211D1B]">
                <Globe className="h-4 w-4 text-[#6E6761]" />
                <span>{isZh ? '界面与解剖术语语言' : 'App & Nomenclature Language'}</span>
              </div>
              <button
                type="button"
                onClick={onToggleLang}
                className="inline-flex min-h-[40px] shrink-0 items-center rounded-full border border-[#E7E1DD] bg-[#F8F7F6] px-3.5 text-xs font-bold text-[#211D1B] transition-colors hover:border-[#211D1B]/30"
              >
                <span className={lang === 'en' ? 'text-[#BB4D4D]' : 'text-[#6E6761]'}>EN</span>
                <span className="mx-1 text-[#D2CBC6]">/</span>
                <span className={lang === 'zh' ? 'text-[#BB4D4D]' : 'text-[#6E6761]'}>中文</span>
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 py-2.5">
              <div className="text-xs font-semibold text-[#211D1B]">
                {isZh ? '运动解剖速记手册（16 组起止点总表）' : 'Quick-Reference Anatomy Sheet'}
              </div>
              <button
                type="button"
                onClick={onOpenCheatSheet}
                className="inline-flex min-h-[40px] shrink-0 items-center rounded-full border border-[#BB4D4D]/30 bg-[#F9ECEC] px-4 text-xs font-bold text-[#BB4D4D] transition-colors hover:bg-[#F3DFDF]"
              >
                {isZh ? '打开查看' : 'Open'}
              </button>
            </div>
          </div>
        </div>

        {/* Legal & Support */}
        <div className="rounded-2xl border border-[#E7E1DD] bg-white p-5 text-xs text-[#5E5853] shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-extrabold text-[#211D1B]">
              {isZh ? '条款、隐私与客服支持' : 'Legal & Support'}
            </h3>
            <span className="font-mono text-[10px] text-[#6E6761]">v1.0.0 · Android</span>
          </div>

          <div className="mt-3 flex flex-wrap gap-2.5">
            {[
              {
                url: 'https://anatoflow.com/privacy',
                label: isZh ? '隐私政策' : 'Privacy Policy',
              },
              {
                url: 'https://anatoflow.com/terms',
                label: isZh ? '服务条款' : 'Terms of Service',
              },
              {
                url: 'https://anatoflow.com/refund',
                label: isZh ? '退款政策' : 'Refund Policy',
              },
            ].map((item) => (
              <button
                key={item.url}
                type="button"
                onClick={() => void openExternalUrl(item.url)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#E7E1DD] bg-[#F8F7F6] px-3.5 py-1.5 text-xs font-semibold text-[#211D1B] transition-colors hover:border-[#BB4D4D]/40 hover:text-[#BB4D4D]"
              >
                <span>{item.label}</span>
                <ExternalLink className="h-3 w-3 text-[#6E6761]" />
              </button>
            ))}

            <button
              type="button"
              onClick={() => void openExternalUrl('mailto:support@anatoflow.com')}
              className="inline-flex min-h-[40px] items-center gap-1 rounded-full border border-[#E7E1DD] bg-[#F8F7F6] px-3.5 py-1.5 font-mono text-xs font-bold text-[#BB4D4D] transition-colors hover:border-[#BB4D4D]/40"
            >
              support@anatoflow.com
            </button>
          </div>
        </div>

        {/* Account Deletion (Google Play Mandatory Compliance) */}
        {user && (
          <div className="rounded-2xl border border-[#BB4D4D]/25 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-[#A33D3D]">
                <ShieldAlert className="h-4 w-4 shrink-0" />
                <span>
                  {isZh ? '注销并永久删除账号' : 'Delete Account & Personal Data'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowDeletePanel((v) => !v);
                  setDeleteError(null);
                }}
                className="inline-flex min-h-[40px] items-center rounded-full px-3 text-xs font-semibold text-[#BB4D4D] hover:bg-[#F9ECEC]"
              >
                {showDeletePanel
                  ? isZh
                    ? '收起'
                    : 'Cancel'
                  : isZh
                    ? '申请注销'
                    : 'Delete Account'}
              </button>
            </div>

            {showDeletePanel && (
              <form
                onSubmit={handleConfirmDelete}
                className="mt-3 space-y-3 border-t border-[#E7E1DD] pt-3"
              >
                <div className="flex items-start gap-2 rounded-lg bg-[#F9ECEC] p-2.5 text-[11px] leading-relaxed text-[#A33D3D]">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>
                    {isZh
                      ? '警告：注销将永久删除您的账号信息、订单记录与付费授权且无法恢复。请输入当前登录密码确认。'
                      : 'Warning: This permanently deletes your profile, order history, and active Pro/Creator entitlement. Enter your password to confirm.'}
                  </span>
                </div>

                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder={isZh ? '输入登录密码确认删除' : 'Enter password to confirm'}
                  required
                  className="w-full rounded-xl border border-[#E7E1DD] bg-[#FAF8F5] px-3.5 py-2 text-xs text-[#211D1B] focus:border-[#BB4D4D] focus:outline-none"
                />

                {deleteError && (
                  <p className="text-xs font-semibold text-[#BB4D4D]">{deleteError}</p>
                )}

                <button
                  type="submit"
                  disabled={deleting}
                  className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-full bg-[#A33D3D] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#8B2F2F] disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>
                    {deleting
                      ? isZh
                        ? '正在永久注销...'
                        : 'Deleting Account...'
                      : isZh
                        ? '确认永久删除账号与数据'
                        : 'Permanently Delete My Account'}
                  </span>
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
