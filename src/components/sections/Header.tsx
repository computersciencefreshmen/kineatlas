import { useEffect, useState } from 'react';
import { BookOpen, Crown, Globe, LogOut, Menu, ShieldCheck, Sparkles, X } from 'lucide-react';
import type { Lang, TissueId } from '../../types/anatomy';
import type { UserProfile } from '../../types/auth';
import { isAndroidNative } from '../../utils/platform';

interface HeaderProps {
  lang: Lang;
  onToggleLang: () => void;
  onOpenStudio: (id?: TissueId) => void;
  onOpenFieldManual?: () => void;
  user?: UserProfile | null;
  isPro?: boolean;
  isAdmin?: boolean;
  onOpenAuth?: (tab?: 'login' | 'register') => void;
  onOpenAccount?: () => void;
  onOpenUpgrade?: () => void;
  onOpenAdmin?: () => void;
  onLogout?: () => void;
}

const NAV_ITEMS = [
  { href: '#studio', en: 'Tissue Studio', zh: '动态工作室' },
  { href: '#mechanics-motion', en: 'Mechanics → Motion', zh: '力学到运动' },
  { href: '#learning-path', en: '4-Step Path', zh: '四步学习法' },
  { href: '#chapters', en: '15 Chapters', zh: '十五章图谱' },
  { href: '#plans', en: 'Plans', zh: '开放计划' },
];

export function Header({
  lang,
  onToggleLang,
  onOpenStudio,
  onOpenFieldManual,
  user = null,
  isPro = false,
  isAdmin = false,
  onOpenAuth,
  onOpenAccount,
  onOpenUpgrade,
  onOpenAdmin,
  onLogout,
}: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeHref, setActiveHref] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.hash || '#studio' : '#studio'
  );
  const androidNative = isAndroidNative();

  useEffect(() => {
    const syncHash = () => {
      if (window.location.hash) {
        setActiveHref(window.location.hash);
      }
    };
    window.addEventListener('hashchange', syncHash);
    return () => window.removeEventListener('hashchange', syncHash);
  }, []);

  const handleLaunch = () => {
    setMobileOpen(false);
    setActiveHref('#studio');
    onOpenStudio();
  };

  const tierLabel = isAdmin ? 'ADMIN' : isPro ? 'PRO' : 'FREE';
  const tierBadgeClass = isAdmin
    ? 'bg-[#211D1B] text-white'
    : isPro
      ? 'border border-[#BB4D4D]/25 bg-[#F9ECEC] text-[#BB4D4D]'
      : 'border border-[#E7E1DD] bg-[#F7F2EF] text-[#5E5853]';

  return (
    <header className="pt-safe sticky top-0 z-50 border-b border-[#E7E1DD] bg-[#F8F7F6]/95 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-1.5 px-3 sm:gap-3 sm:px-6 lg:px-8">
        {/* AnatoFlow Geometric Anatomical Mark + Wordmark */}
        <a
          href="#top"
          className="group flex shrink-0 items-center gap-1.5 focus:outline-none sm:gap-2.5"
          aria-label="AnatoFlow Home"
        >
          <span className="relative flex h-7 w-7 items-center justify-center rounded-lg border border-[#E7E1DD] bg-white shadow-sm transition-transform duration-200 group-hover:scale-105 sm:h-8 sm:w-8">
            <svg
              viewBox="0 0 32 32"
              className="h-5 w-5 sm:h-6 sm:w-6"
              fill="none"
              aria-hidden="true"
            >
              {/* Outer anatomical compass arc */}
              <circle
                cx="16"
                cy="16"
                r="11.5"
                stroke="#E7E1DD"
                strokeWidth="1.2"
                strokeDasharray="3 2.5"
              />
              {/* Lever / bone axis */}
              <line
                x1="7"
                y1="23"
                x2="24"
                y2="9"
                stroke="#211D1B"
                strokeWidth="1.75"
                strokeLinecap="round"
              />
              {/* Crimson muscle force vector */}
              <path
                d="M9 11C13.5 9.5 19 13 22 20"
                stroke="#BB4D4D"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              {/* Origin (blue) & Insertion (green) nodes */}
              <circle cx="9" cy="11" r="2.2" fill="#2E66B8" />
              <circle cx="22" cy="20" r="2.2" fill="#2E8B57" />
              {/* Joint pivot */}
              <circle cx="15.5" cy="16" r="1.8" fill="#FFFFFF" stroke="#211D1B" strokeWidth="1.3" />
            </svg>
          </span>
          <div className="flex items-baseline gap-1.5 2xl:gap-2">
            <span className="text-[15.5px] font-extrabold tracking-tight text-[#211D1B] sm:text-[17px]">
              Anato<span className="text-[#BB4D4D]">Flow</span>
            </span>
            <span className="hidden whitespace-nowrap font-mono text-[10px] uppercase tracking-[0.11em] text-[#6E6761] xl:inline 2xl:tracking-[0.14em]">
              {lang === 'zh' ? '肌动流' : 'Living Anatomy'}
            </span>
          </div>
        </a>

        {/* Desktop Smooth Anchor Navigation (1280px+ to keep 1024px overflow at 0px) */}
        <nav className="hidden items-center gap-3.5 xl:flex 2xl:gap-6" aria-label="Primary">
          <button
            type="button"
            onClick={() => onOpenFieldManual?.()}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[#BB4D4D]/30 bg-[#F9ECEC] px-2.5 py-1 text-[11.5px] font-bold text-[#BB4D4D] transition-colors hover:bg-[#BB4D4D] hover:text-white focus-visible:ring-2 focus-visible:ring-[#BB4D4D]/40 2xl:px-3 2xl:text-[12px]"
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>{lang === 'zh' ? '实践手册' : 'Field Manual'}</span>
          </button>
          {NAV_ITEMS.map((item) => {
            const isActive = activeHref === item.href;
            return (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setActiveHref(item.href)}
                aria-current={isActive ? 'location' : undefined}
                className={`relative whitespace-nowrap py-1 text-[12px] font-medium transition-colors hover:text-[#211D1B] 2xl:text-[13px] ${
                  isActive
                    ? 'font-semibold text-[#211D1B] after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:rounded-full after:bg-[#BB4D4D]'
                    : 'text-[#5E5853] after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:scale-x-0 after:rounded-full after:bg-[#BB4D4D]/60 after:transition-transform hover:after:scale-x-100'
                }`}
              >
                {lang === 'zh' ? item.zh : item.en}
              </a>
            );
          })}
        </nav>

        {/* Actions */}
        <div className="flex shrink-0 items-center gap-1 sm:gap-1.5 2xl:gap-2">
          <button
            type="button"
            onClick={() => onOpenFieldManual?.()}
            className="inline-flex min-h-[36px] items-center gap-1 whitespace-nowrap rounded-full border border-[#BB4D4D]/30 bg-[#F9ECEC] px-2 py-1 text-[11px] font-bold text-[#BB4D4D] transition-colors hover:bg-[#BB4D4D] hover:text-white sm:px-2.5 xl:hidden"
          >
            <BookOpen className="h-3 w-3 shrink-0" />
            <span>{lang === 'zh' ? '手册' : 'Manual'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleLang}
            className="inline-flex min-h-[36px] items-center gap-0.5 whitespace-nowrap rounded-full border border-[#E7E1DD] bg-white px-2 py-1 text-[11px] font-semibold text-[#211D1B] transition-colors hover:border-[#BB4D4D]/40 hover:text-[#BB4D4D] sm:gap-1.5 sm:px-2.5 sm:text-xs xl:px-2 xl:text-[11.5px] 2xl:px-2.5 2xl:text-xs"
            aria-label={lang === 'zh' ? 'Switch to English' : '切换至中文'}
          >
            <Globe className="hidden h-3.5 w-3.5 text-[#6E6761] min-[360px]:inline-block" />
            <span className={lang === 'en' ? 'text-[#BB4D4D]' : 'text-[#6E6761]'}>EN</span>
            <span className="text-[#D2CBC6]">/</span>
            <span className={lang === 'zh' ? 'text-[#BB4D4D]' : 'text-[#6E6761]'}>中文</span>
          </button>

          {!user ? (
            <>
              <button
                type="button"
                onClick={() => onOpenAuth?.('login')}
                className="hidden min-h-[34px] items-center whitespace-nowrap rounded-full border border-[#E7E1DD] bg-white px-3 py-1.5 text-xs font-semibold text-[#211D1B] transition-colors hover:border-[#211D1B]/35 hover:bg-[#F7F2EF] sm:inline-flex"
              >
                {lang === 'zh' ? '登录 / 注册' : 'Sign in'}
              </button>

              <button
                type="button"
                onClick={handleLaunch}
                className="hidden min-h-[34px] items-center gap-1.5 whitespace-nowrap rounded-full bg-[#BB4D4D] px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition-all hover:bg-[#A33D3D] active:scale-[0.98] sm:inline-flex 2xl:px-4"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>{lang === 'zh' ? '启动工作室' : 'Launch Studio'}</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onOpenAccount?.()}
                className="hidden min-h-[34px] items-center gap-1.5 whitespace-nowrap rounded-full border border-[#E7E1DD] bg-white py-1 pl-2 pr-1 text-[11.5px] font-semibold text-[#211D1B] transition-colors hover:border-[#BB4D4D]/45 sm:inline-flex 2xl:pl-2.5 2xl:pr-1.5 2xl:text-xs"
                title={lang === 'zh' ? '账号与隐私设置' : 'Account & Settings'}
              >
                <span className="max-w-[72px] truncate 2xl:max-w-[96px]">{user.nickname}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] font-bold tracking-wider ${tierBadgeClass}`}
                >
                  {tierLabel}
                </span>
              </button>

              {isAdmin && (
                <button
                  type="button"
                  onClick={() => onOpenAdmin?.()}
                  className="hidden min-h-[34px] items-center gap-1 whitespace-nowrap rounded-full bg-[#211D1B] px-2.5 py-1.5 text-[11.5px] font-semibold text-white shadow-sm transition-colors hover:bg-[#37312E] md:inline-flex 2xl:px-3 2xl:text-xs"
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-[#C99A49]" />
                  <span>{lang === 'zh' ? 'Admin 后台' : 'Admin'}</span>
                </button>
              )}

              {!isPro && (
                <button
                  type="button"
                  onClick={() => onOpenUpgrade?.()}
                  className="hidden min-h-[34px] items-center gap-1 whitespace-nowrap rounded-full bg-[#BB4D4D] px-2.5 py-1.5 text-[11.5px] font-semibold text-white shadow-sm transition-colors hover:bg-[#A33D3D] sm:inline-flex 2xl:px-3 2xl:text-xs"
                >
                  <Crown className="h-3.5 w-3.5" />
                  <span>
                    {androidNative
                      ? lang === 'zh'
                        ? '升级 Pro'
                        : 'Upgrade Pro'
                      : lang === 'zh'
                        ? '升级 Pro ¥99'
                        : 'Upgrade Pro'}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={() => onLogout?.()}
                title={lang === 'zh' ? '退出登录' : 'Sign out'}
                aria-label={lang === 'zh' ? '退出登录' : 'Sign out'}
                className="hidden h-8 w-8 items-center justify-center rounded-full border border-[#E7E1DD] bg-white text-[#5E5853] transition-colors hover:border-[#BB4D4D]/40 hover:text-[#BB4D4D] md:inline-flex"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </>
          )}

          {/* Mobile & Compact Laptop Drawer Button */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E7E1DD] bg-white text-[#211D1B] transition-colors hover:border-[#BB4D4D]/40 xl:hidden"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile & Tablet/1024px Menu Drawer */}
      {mobileOpen && (
        <div className="border-t border-[#E7E1DD] bg-[#F8F7F6] px-4 pb-5 pt-3 xl:hidden">
          <nav className="flex flex-col gap-1" aria-label="Mobile Navigation">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenFieldManual?.();
              }}
              className="flex min-h-[42px] items-center gap-2 rounded-lg border border-[#BB4D4D]/25 bg-[#F9ECEC] px-3 py-2 text-left text-sm font-bold text-[#BB4D4D] transition-colors hover:bg-[#BB4D4D] hover:text-white"
            >
              <BookOpen className="h-4 w-4" />
              <span>{lang === 'zh' ? '实践手册 (16 组速查卡)' : 'Field Manual (16 Cards)'}</span>
            </button>
            {NAV_ITEMS.map((item) => {
              const isActive = activeHref === item.href;
              return (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => {
                    setActiveHref(item.href);
                    setMobileOpen(false);
                  }}
                  aria-current={isActive ? 'location' : undefined}
                  className={`flex min-h-[42px] items-center justify-between rounded-lg px-3 py-2 text-sm transition-colors hover:bg-white ${
                    isActive
                      ? 'bg-white font-semibold text-[#BB4D4D]'
                      : 'font-medium text-[#211D1B]'
                  }`}
                >
                  <span>{lang === 'zh' ? item.zh : item.en}</span>
                  {isActive && <span className="h-1.5 w-1.5 rounded-full bg-[#BB4D4D]" />}
                </a>
              );
            })}
          </nav>

          <div className="mt-3 space-y-2 border-t border-[#E7E1DD] pt-3">
            {!user ? (
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenAuth?.('login');
                  }}
                  className="flex min-h-[42px] w-full items-center justify-center rounded-full border border-[#E7E1DD] bg-white px-4 py-2 text-sm font-semibold text-[#211D1B] transition-colors hover:bg-[#F7F2EF]"
                >
                  {lang === 'zh' ? '登录 / 注册' : 'Sign in'}
                </button>
                <button
                  type="button"
                  onClick={handleLaunch}
                  className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-full bg-[#BB4D4D] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#A33D3D]"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>{lang === 'zh' ? '立即进入动态工作室' : 'Launch Studio'}</span>
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex min-h-[44px] items-center justify-between rounded-xl border border-[#E7E1DD] bg-white px-3.5 py-2">
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      onOpenAccount?.();
                    }}
                    className="flex min-h-[42px] min-w-0 items-center gap-2 text-left"
                  >
                    <span className="truncate text-sm font-semibold text-[#211D1B] underline decoration-[#E7E1DD] underline-offset-4">
                      {user.nickname}
                    </span>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 font-mono text-[10px] font-bold tracking-wider ${tierBadgeClass}`}
                    >
                      {tierLabel}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      onLogout?.();
                    }}
                    aria-label={lang === 'zh' ? '退出登录' : 'Sign out'}
                    className="inline-flex min-h-[42px] items-center gap-1 rounded-full border border-[#E7E1DD] px-3 py-1.5 text-xs font-medium text-[#5E5853] hover:border-[#BB4D4D]/40 hover:text-[#BB4D4D]"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>{lang === 'zh' ? '退出' : 'Sign out'}</span>
                  </button>
                </div>

                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      onOpenAdmin?.();
                    }}
                    className="flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-full bg-[#211D1B] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#37312E]"
                  >
                    <ShieldCheck className="h-4 w-4 text-[#C99A49]" />
                    <span>{lang === 'zh' ? 'Admin 后台' : 'Admin'}</span>
                  </button>
                )}

                {!isPro && (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      onOpenUpgrade?.();
                    }}
                    className="flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-full bg-[#BB4D4D] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#A33D3D]"
                  >
                    <Crown className="h-4 w-4" />
                    <span>
                      {androidNative
                        ? lang === 'zh'
                          ? '升级 Pro'
                          : 'Upgrade Pro'
                        : lang === 'zh'
                          ? '升级 Pro ¥99'
                          : 'Upgrade Pro'}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleLaunch}
                  className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-full border border-[#E7E1DD] bg-white px-4 py-2.5 text-sm font-semibold text-[#211D1B] transition-colors hover:bg-[#F7F2EF]"
                >
                  <Sparkles className="h-4 w-4 text-[#BB4D4D]" />
                  <span>{lang === 'zh' ? '进入动态工作室' : 'Launch Studio'}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
