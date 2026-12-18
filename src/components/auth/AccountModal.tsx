import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Check,
  Copy,
  Crown,
  ExternalLink,
  LogOut,
  ShieldAlert,
  Sparkles,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { openExternalUrl } from '../../services/nativeFiles';
import type { Lang } from '../../types/anatomy';
import { isAndroidNative, isNativeApp } from '../../utils/platform';

interface AccountModalProps {
  lang: Lang;
}

export function AccountModal({ lang }: AccountModalProps) {
  const {
    user,
    isPro,
    isCreator,
    isAdmin,
    accountModalOpen,
    closeAccountModal,
    openUpgradeModal,
    openAdminModal,
    logout,
    deleteAccount,
  } = useAuth();

  const [copiedRef, setCopiedRef] = useState(false);
  const [showDeletePanel, setShowDeletePanel] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const isZh = lang === 'zh';
  const androidNative = isAndroidNative();

  useEffect(() => {
    if (!accountModalOpen) return;
    setShowDeletePanel(false);
    setConfirmPassword('');
    setDeleteError(null);
  }, [accountModalOpen]);

  useEffect(() => {
    if (!accountModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeAccountModal();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [accountModalOpen, closeAccountModal]);

  if (!accountModalOpen || !user) {
    return null;
  }

  const expiryText = user.planExpiresAt
    ? new Date(user.planExpiresAt).toLocaleDateString(isZh ? 'zh-CN' : 'en-US')
    : null;

  const tierTitle = isCreator
    ? isZh
      ? 'Creator 创作者 / 商用永久版'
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
        : 'Free Forever';

  const handleCopyReferral = async () => {
    if (!user.referralCode) return;
    try {
      await navigator.clipboard.writeText(user.referralCode);
      setCopiedRef(true);
      window.setTimeout(() => setCopiedRef(false), 1800);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleConfirmDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmPassword) {
      setDeleteError(isZh ? '请输入登录密码确认注销' : 'Please enter your password');
      return;
    }

    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteAccount(confirmPassword);
    } catch (err) {
      setDeleteError(
        err instanceof Error
          ? err.message
          : isZh
            ? '注销失败，请检查密码'
            : 'Failed to delete account',
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[72] flex items-center justify-center bg-[#1F1B18]/60 p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeAccountModal();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={isZh ? '账号与权益管理' : 'Account & License'}
    >
      <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#E7E1DD] bg-[#FAF8F5] shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#E7E1DD] bg-white px-5 py-4 sm:px-6">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F9ECEC] px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#BB4D4D]">
              <UserCheck className="h-3 w-3" />
              {isZh ? '我的账号 · ANATOFLOW' : 'MY ACCOUNT · ANATOFLOW'}
            </span>
            <h2 className="mt-1.5 text-lg font-extrabold text-[#211D1B]">
              {user.nickname}
            </h2>
            <p className="font-mono text-xs text-[#8E8781]">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={closeAccountModal}
            aria-label={isZh ? '关闭弹窗' : 'Close'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#E7E1DD] bg-white text-[#5E5853] hover:text-[#211D1B]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5 sm:p-6">
          {/* Entitlement Card */}
          <div className="rounded-xl border border-[#E7E1DD] bg-white p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#5E5853]">
                {isCreator ? (
                  <Crown className="h-4 w-4 text-[#C99A49]" />
                ) : (
                  <Award className="h-4 w-4 text-[#BB4D4D]" />
                )}
                <span>{isZh ? '当前授权等级' : 'Current License'}</span>
              </div>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    closeAccountModal();
                    openAdminModal();
                  }}
                  className="rounded-full bg-[#211D1B] px-2.5 py-1 text-[10px] font-bold text-white"
                >
                  Admin
                </button>
              )}
            </div>

            <div className="mt-2 text-base font-extrabold text-[#211D1B]">
              {tierTitle}
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  closeAccountModal();
                  openUpgradeModal('pro');
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#BB4D4D] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#A33D3D]"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>
                  {isPro
                    ? isZh
                      ? '管理套餐 / 兑换或恢复购买'
                      : androidNative
                        ? 'Manage Plan / Restore Purchase'
                        : 'Manage Plan / Redeem'
                    : isZh
                      ? '解锁全站 16 组 Pro 动图'
                      : 'Upgrade to Pro'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  void logout();
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E1DD] bg-[#F8F7F6] px-4 py-2 text-xs font-semibold text-[#5E5853] hover:border-[#211D1B]/30 hover:text-[#211D1B]"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>{isZh ? '退出登录' : 'Sign Out'}</span>
              </button>
            </div>
          </div>

          {/* Referral / Invite Code */}
          {!androidNative && (
            <div className="rounded-xl border border-[#E7E1DD] bg-white p-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-[#211D1B]">
                    {isZh ? '专属推荐码（双方各得 +3 天 Pro）' : 'Your Referral Code'}
                  </div>
                  <div className="mt-0.5 font-mono text-sm font-extrabold text-[#BB4D4D]">
                    {user.referralCode}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleCopyReferral}
                  className="inline-flex items-center gap-1 rounded-full border border-[#E7E1DD] bg-[#FAF8F5] px-3 py-1.5 text-xs font-semibold text-[#211D1B] hover:border-[#BB4D4D]/40"
                >
                  {copiedRef ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#2E8B57]" />
                      <span>{isZh ? '已复制' : 'Copied'}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>{isZh ? '复制' : 'Copy'}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* Legal & Support Links */}
          <div className="rounded-xl border border-[#E7E1DD] bg-white p-4 text-xs text-[#5E5853]">
            <div className="font-bold text-[#211D1B]">
              {isZh ? '条款、隐私与客服支持' : 'Legal & Support'}
            </div>
            <div className="mt-2.5 flex flex-wrap gap-3">
              {[
                {
                  path: 'https://anatoflow.com/privacy',
                  label: isZh ? '隐私政策' : 'Privacy Policy',
                },
                {
                  path: 'https://anatoflow.com/terms',
                  label: isZh ? '服务条款' : 'Terms of Service',
                },
                {
                  path: 'https://anatoflow.com/refund',
                  label: isZh ? '退款政策' : 'Refund Policy',
                },
              ].map((link) => (
                <a
                  key={link.path}
                  href={link.path}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => {
                    if (isNativeApp()) {
                      e.preventDefault();
                      void openExternalUrl(link.path);
                    }
                  }}
                  className="inline-flex items-center gap-1 font-medium text-[#211D1B] hover:text-[#BB4D4D]"
                >
                  <span>{link.label}</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              ))}
              <a
                href="mailto:support@anatoflow.com"
                onClick={(e) => {
                  if (isNativeApp()) {
                    e.preventDefault();
                    void openExternalUrl('mailto:support@anatoflow.com');
                  }
                }}
                className="font-mono font-semibold text-[#BB4D4D] hover:underline"
              >
                support@anatoflow.com
              </a>
            </div>
          </div>

          {/* Account Deletion (Google Play Mandatory Compliance) */}
          <div className="rounded-xl border border-[#BB4D4D]/25 bg-white p-4">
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
                className="text-xs font-semibold text-[#BB4D4D] hover:underline"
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
              <form onSubmit={handleConfirmDelete} className="mt-3 space-y-3 border-t border-[#E7E1DD] pt-3">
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
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#A33D3D] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#8B2F2F] disabled:opacity-50"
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
        </div>
      </div>
    </div>
  );
}
