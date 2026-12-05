import { useState } from 'react';
import { Globe, Menu, Sparkles, X } from 'lucide-react';
import type { Lang, TissueId } from '../../types/anatomy';

interface HeaderProps {
  lang: Lang;
  onToggleLang: () => void;
  onOpenStudio: (id?: TissueId) => void;
}

const NAV_ITEMS = [
  { href: '#studio', en: 'Tissue Studio', zh: '动态工作室' },
  { href: '#mechanics-motion', en: 'Mechanics → Motion', zh: '力学到运动' },
  { href: '#learning-path', en: '4-Step Path', zh: '四步学习法' },
  { href: '#chapters', en: '15 Chapters', zh: '十五章图谱' },
  { href: '#plans', en: 'Plans', zh: '开放计划' },
];

export function Header({ lang, onToggleLang, onOpenStudio }: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLaunch = () => {
    setMobileOpen(false);
    onOpenStudio();
  };

  return (
    <header className="sticky top-0 z-50 border-b border-[#E7E1DD] bg-[#F8F7F6]/95 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* KineAtlas Geometric Anatomical Mark + Wordmark */}
        <a
          href="#top"
          className="group flex items-center gap-2.5 focus:outline-none"
          aria-label="KineAtlas Home"
        >
          <span className="relative flex h-8 w-8 items-center justify-center rounded-lg border border-[#E7E1DD] bg-white shadow-sm transition-transform duration-200 group-hover:scale-105">
            <svg
              viewBox="0 0 32 32"
              className="h-6 w-6"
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
          <div className="flex items-baseline gap-2">
            <span className="text-[17px] font-extrabold tracking-tight text-[#211D1B]">
              Kine<span className="text-[#BB4D4D]">Atlas</span>
            </span>
            <span className="hidden font-mono text-[10px] uppercase tracking-[0.14em] text-[#8E8781] sm:inline">
              {lang === 'zh' ? '动解图谱' : 'Living Anatomy'}
            </span>
          </div>
        </a>

        {/* Desktop Smooth Anchor Navigation */}
        <nav className="hidden items-center gap-6 lg:flex" aria-label="Primary">
          {NAV_ITEMS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-[13px] font-medium text-[#5E5853] transition-colors hover:text-[#211D1B]"
            >
              {lang === 'zh' ? item.zh : item.en}
            </a>
          ))}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onToggleLang}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E1DD] bg-white px-2.5 py-1 text-xs font-semibold text-[#211D1B] transition-colors hover:border-[#BB4D4D]/40 hover:text-[#BB4D4D]"
            aria-label={lang === 'zh' ? 'Switch to English' : '切换至中文'}
          >
            <Globe className="h-3.5 w-3.5 text-[#8E8781]" />
            <span className={lang === 'en' ? 'text-[#BB4D4D]' : 'text-[#8E8781]'}>EN</span>
            <span className="text-[#D2CBC6]">/</span>
            <span className={lang === 'zh' ? 'text-[#BB4D4D]' : 'text-[#8E8781]'}>中文</span>
          </button>

          <button
            type="button"
            onClick={handleLaunch}
            className="hidden items-center gap-1.5 rounded-full bg-[#BB4D4D] px-4 py-1.5 text-xs font-semibold text-white shadow-sm transition-all hover:bg-[#A33D3D] active:scale-[0.98] sm:inline-flex"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>{lang === 'zh' ? '启动工作室' : 'Launch Studio'}</span>
          </button>

          {/* Mobile Drawer Button */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E7E1DD] bg-white text-[#211D1B] lg:hidden"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile Menu Drawer */}
      {mobileOpen && (
        <div className="border-t border-[#E7E1DD] bg-[#F8F7F6] px-4 pb-5 pt-3 lg:hidden">
          <nav className="flex flex-col gap-1" aria-label="Mobile Navigation">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-[#211D1B] transition-colors hover:bg-white"
              >
                {lang === 'zh' ? item.zh : item.en}
              </a>
            ))}
          </nav>
          <div className="mt-3 flex items-center gap-2 border-t border-[#E7E1DD] pt-3">
            <button
              type="button"
              onClick={handleLaunch}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#BB4D4D] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#A33D3D]"
            >
              <Sparkles className="h-4 w-4" />
              <span>{lang === 'zh' ? '立即进入动态工作室' : 'Launch Studio'}</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
