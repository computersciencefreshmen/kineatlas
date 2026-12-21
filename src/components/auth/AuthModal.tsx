import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  Tag,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import type { Lang } from '../../types/anatomy';
import { isAndroidNative } from '../../utils/platform';

interface AuthModalProps {
  lang: Lang;
}

export function AuthModal({ lang }: AuthModalProps) {
  const {
    authModalOpen,
    authInitialTab,
    closeAuthModal,
    login,
    register,
    capturedRef,
    storageMode,
  } = useAuth();

  const [tab, setTab] = useState<'login' | 'register'>(authInitialTab);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nickname, setNickname] = useState('');
  const [adminInviteCode, setAdminInviteCode] = useState('');
  const [showInviteField, setShowInviteField] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (authModalOpen) {
      setTab(authInitialTab);
      setError(null);
      setSubmitting(false);
    }
  }, [authModalOpen, authInitialTab]);

  useEffect(() => {
    if (!authModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeAuthModal();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [authModalOpen, closeAuthModal]);

  if (!authModalOpen) return null;

  const isZh = lang === 'zh';
  const androidNative = isAndroidNative();

  const handleSwitchTab = (nextTab: 'login' | 'register') => {
    setTab(nextTab);
    setError(null);
  };

  const handleQuickFill = (demoEmail: string, demoPassword: string) => {
    setTab('login');
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError(null);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (tab === 'login') {
        await login(email, password);
      } else {
        await register({
          email,
          password,
          nickname,
          referralCode: capturedRef,
          adminInviteCode: adminInviteCode.trim() || undefined,
        });
      }
      closeAuthModal();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isZh
            ? '操作失败，请稍后重试'
            : 'Operation failed, please try again',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#211D1B]/45 p-3 backdrop-blur-sm sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="kine-auth-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          closeAuthModal();
        }
      }}
    >
      <div className="relative flex max-h-[92vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-[#E7E1DD] bg-[#FFFFFF] shadow-2xl">
        {/* Top Editorial Header */}
        <div className="shrink-0 border-b border-[#E7E1DD] bg-[#F8F7F6] px-4 pb-4 pt-4 sm:px-6 sm:pt-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#BB4D4D]">
                {isZh ? 'ANATOFLOW 账户通行证' : 'ANATOFLOW ACCOUNT'}
              </span>
              <h2
                id="kine-auth-title"
                className="mt-1 text-lg font-extrabold tracking-tight text-[#211D1B] sm:text-xl"
              >
                {tab === 'login'
                  ? isZh
                    ? '登录 AnatoFlow 肌动流'
                    : 'Sign in to AnatoFlow'
                  : isZh
                    ? '创建学习档案'
                    : 'Create your AnatoFlow account'}
              </h2>
            </div>

            <button
              type="button"
              onClick={closeAuthModal}
              aria-label={isZh ? '关闭窗口' : 'Close dialog'}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#E7E1DD] bg-white text-[#6E6761] transition-colors hover:border-[#BB4D4D]/40 hover:text-[#211D1B]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Segmented Tabs */}
          <div className="mt-4 grid grid-cols-2 rounded-xl border border-[#E7E1DD] bg-white p-1">
            <button
              type="button"
              onClick={() => handleSwitchTab('login')}
              className={`min-h-[40px] rounded-lg py-1.5 text-xs font-semibold transition-all ${
                tab === 'login'
                  ? 'bg-[#211D1B] text-white shadow-sm'
                  : 'text-[#5E5853] hover:text-[#211D1B]'
              }`}
            >
              {isZh ? '账号登录' : 'Sign In'}
            </button>
            <button
              type="button"
              onClick={() => handleSwitchTab('register')}
              className={`min-h-[40px] rounded-lg py-1.5 text-xs font-semibold transition-all ${
                tab === 'register'
                  ? 'bg-[#BB4D4D] text-white shadow-sm'
                  : 'text-[#5E5853] hover:text-[#211D1B]'
              }`}
            >
              {isZh ? '新用户注册' : 'Register'}
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5">
          {/* Captured Referral Badge */}
          {capturedRef && (
            <div className="mb-4 flex items-center justify-between rounded-xl border border-[#BB4D4D]/25 bg-[#F9ECEC]/70 px-3.5 py-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#BB4D4D]">
                <Tag className="h-3.5 w-3.5 shrink-0" />
                <span>
                  {isZh
                    ? `推荐渠道: ${capturedRef}`
                    : `Referral channel: ${capturedRef}`}
                </span>
              </div>
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#6E6761]">
                30D ACTIVE
              </span>
            </div>
          )}

          {/* New User 3-Day Pro Gift Banner */}
          {tab === 'register' && (
            <div className="mb-4 rounded-xl border border-[#2E8B57]/30 bg-[#EAF6EF] px-3.5 py-2.5 text-xs text-[#1E6B4B]">
              <div className="font-bold">
                {isZh
                  ? androidNative
                    ? '🎁 新用户免费注册即送 3 天全站 Pro 体验 + 解剖速记手册'
                    : '🎁 新用户免费注册即送 3 天全站 Pro 体验 + A4 期末速记 PDF'
                  : androidNative
                    ? '🎁 Free Signup Gift: Instant 3-Day Pro Trial + Study Sheet'
                    : '🎁 Free Signup Gift: Instant 3-Day Pro Trial + Printable A4 Sheet'}
              </div>
              <p className="mt-0.5 text-[11px] text-[#1E6B4B]">
                {isZh
                  ? '无需绑卡，注册立即解锁全部 16 组实时动图，到期自动回到免费版。'
                  : 'No card required. All 16 interactive rigs unlock immediately upon signup.'}
              </p>
            </div>
          )}

          {/* Error Banner */}
          {error && (
            <div
              role="alert"
              className="mb-4 flex items-start gap-2 rounded-xl border border-[#BB4D4D]/35 bg-[#F9ECEC] px-3.5 py-2.5 text-xs font-medium leading-relaxed text-[#8F2F2F]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {tab === 'register' && (
              <div>
                <label
                  htmlFor="kine-auth-nickname"
                  className="mb-1.5 block text-xs font-semibold text-[#211D1B]"
                >
                  {isZh ? '姓名 / 学习昵称' : 'Display Name'}
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E6761]" />
                  <input
                    id="kine-auth-nickname"
                    type="text"
                    required
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    placeholder={
                      isZh
                        ? androidNative
                          ? '例：李明 · 运动康复'
                          : '例：李明 · 北体大运动康复'
                        : 'e.g. Alex Chen'
                    }
                    className="min-h-[44px] w-full rounded-xl border border-[#E7E1DD] bg-[#F8F7F6] py-2.5 pl-9 pr-3 text-sm text-[#211D1B] placeholder-[#6E6761] outline-none transition-colors focus:border-[#BB4D4D] focus:bg-white"
                  />
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="kine-auth-email"
                className="mb-1.5 block text-xs font-semibold text-[#211D1B]"
              >
                {isZh ? '电子邮箱' : 'Email Address'}
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E6761]" />
                <input
                  id="kine-auth-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={
                    androidNative || !isZh
                      ? 'name@example.com'
                      : 'name@bsu.edu.cn'
                  }
                  className="min-h-[44px] w-full rounded-xl border border-[#E7E1DD] bg-[#F8F7F6] py-2.5 pl-9 pr-3 text-sm text-[#211D1B] placeholder-[#6E6761] outline-none transition-colors focus:border-[#BB4D4D] focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="kine-auth-password"
                className="mb-1.5 block text-xs font-semibold text-[#211D1B]"
              >
                {isZh ? '登录密码' : 'Password'}
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E6761]" />
                <input
                  id="kine-auth-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  autoComplete={
                    tab === 'login' ? 'current-password' : 'new-password'
                  }
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={isZh ? '至少 6 位字符' : 'At least 6 characters'}
                  className="min-h-[44px] w-full rounded-xl border border-[#E7E1DD] bg-[#F8F7F6] py-2.5 pl-9 pr-11 text-sm text-[#211D1B] placeholder-[#6E6761] outline-none transition-colors focus:border-[#BB4D4D] focus:bg-white"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword
                      ? isZh
                        ? '隐藏密码'
                        : 'Hide password'
                      : isZh
                        ? '显示密码'
                        : 'Show password'
                  }
                  className="absolute right-1.5 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-md text-[#6E6761] hover:text-[#211D1B]"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Expandable Admin / Partner Invite Code in Register Tab */}
            {tab === 'register' && (
              <div className="rounded-xl border border-[#E7E1DD] bg-[#F8F7F6]">
                <button
                  type="button"
                  onClick={() => setShowInviteField((prev) => !prev)}
                  className="flex min-h-[42px] w-full items-center justify-between px-3.5 py-2.5 text-left text-xs font-semibold text-[#5E5853] hover:text-[#211D1B]"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#BB4D4D]" />
                    <span>
                      {isZh
                        ? '管理员 / 合伙人激活码（可选）'
                        : 'Admin / Partner Invite Code (Optional)'}
                    </span>
                  </span>
                  {showInviteField ? (
                    <ChevronUp className="h-3.5 w-3.5 text-[#6E6761]" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5 text-[#6E6761]" />
                  )}
                </button>

                {showInviteField && (
                  <div className="border-t border-[#E7E1DD] px-3.5 pb-3 pt-2.5">
                    <div className="relative">
                      <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6E6761]" />
                      <input
                        type="text"
                        value={adminInviteCode}
                        onChange={(e) => setAdminInviteCode(e.target.value)}
                        placeholder="ANATO-PARTNER-XXXX"
                        className="min-h-[42px] w-full rounded-lg border border-[#E7E1DD] bg-white py-2 pl-8 pr-3 font-mono text-xs uppercase text-[#211D1B] placeholder-[#6E6761] outline-none focus:border-[#BB4D4D]"
                      />
                    </div>
                    <p className="mt-1.5 text-[11px] leading-relaxed text-[#6E6761]">
                      {isZh
                        ? '导师或合作伙伴请输入专属激活码，普通学习者留空即可。'
                        : 'Enter your assigned partner/admin invite code; regular students can leave this blank.'}
                    </p>
                  </div>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#BB4D4D] py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#A33D3D] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4" />
              <span>
                {submitting
                  ? isZh
                    ? '正在处理…'
                    : 'Please wait…'
                  : tab === 'login'
                    ? isZh
                      ? '立即登录'
                      : 'Sign In'
                    : isZh
                      ? '完成注册并进入'
                      : 'Create Account'}
              </span>
            </button>
          </form>

          {/* Demo Mode Quick-Fill Helper (Dev-only Web, stripped in production) */}
          {import.meta.env.DEV && storageMode === 'demo' && !androidNative && (
            <div className="mt-5 rounded-xl border border-[#E7E1DD] bg-[#F8F7F6] p-3.5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#6E6761]">
                  {isZh ? '本地演示快捷填充 · DEMO' : 'DEMO MODE QUICK FILL'}
                </span>
                <span className="rounded-full border border-[#E7E1DD] bg-white px-2 py-0.5 font-mono text-[10px] text-[#5E5853]">
                  localStorage
                </span>
              </div>
              <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() =>
                    handleQuickFill('fanjunhua@bsu.edu.cn', 'bsu123456')
                  }
                  className="flex flex-col items-start rounded-lg border border-[#E7E1DD] bg-white px-3 py-2 text-left transition-colors hover:border-[#BB4D4D]/50 hover:bg-[#F9ECEC]/40"
                >
                  <span className="text-xs font-bold text-[#211D1B]">
                    {isZh ? '范俊华 Admin 演示账号' : 'Fan Junhua (Admin)'}
                  </span>
                  <span className="mt-0.5 font-mono text-[10px] text-[#6E6761]">
                    fanjunhua@bsu.edu.cn
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickFill('linyue@bsu.edu.cn', '123456')}
                  className="flex flex-col items-start rounded-lg border border-[#E7E1DD] bg-white px-3 py-2 text-left transition-colors hover:border-[#BB4D4D]/50 hover:bg-[#F9ECEC]/40"
                >
                  <span className="text-xs font-bold text-[#211D1B]">
                    {isZh ? '普通学生账号' : 'Student Account (Free)'}
                  </span>
                  <span className="mt-0.5 font-mono text-[10px] text-[#6E6761]">
                    linyue@bsu.edu.cn
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
