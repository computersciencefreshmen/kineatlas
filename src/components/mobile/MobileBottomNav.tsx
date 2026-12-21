import { useEffect, useState } from 'react';
import {
  Activity,
  BookOpen,
  ClipboardCheck,
  Layers,
  User,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import type { Lang } from '../../types/anatomy';
import { triggerHaptic } from '../../utils/platform';

export type MobileTabId = 'studio' | 'manual' | 'quiz' | 'atlas' | 'account';

interface MobileBottomNavProps {
  lang: Lang;
  activeTab?: MobileTabId;
  onSelectTab?: (tab: MobileTabId) => void;
  onJumpSection?: (sectionId: string) => void;
  onOpenFieldManual?: () => void;
}

export function MobileBottomNav({
  lang,
  activeTab: controlledActiveTab,
  onSelectTab,
  onJumpSection,
  onOpenFieldManual,
}: MobileBottomNavProps) {
  const { user, isPro, openAuthModal, openAccountModal } = useAuth();
  const [internalActiveTab, setInternalActiveTab] = useState<MobileTabId>('studio');
  const activeTab = controlledActiveTab ?? internalActiveTab;
  const isZh = lang === 'zh';

  // Synchronize active bottom tab with scroll position on mobile web
  useEffect(() => {
    if (controlledActiveTab !== undefined || typeof IntersectionObserver === 'undefined') {
      return;
    }

    const mapping: Array<{ id: string; tab: MobileTabId }> = [
      { id: 'exam-quiz', tab: 'quiz' },
      { id: 'studio', tab: 'studio' },
      { id: 'chapters', tab: 'atlas' },
    ];

    const elements = mapping
      .map((item) => ({ ...item, el: document.getElementById(item.id) }))
      .filter((item): item is { id: string; tab: MobileTabId; el: HTMLElement } => Boolean(item.el));

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const matched = elements.find((item) => item.el === entry.target);
            if (matched) {
              setInternalActiveTab(matched.tab);
              break;
            }
          }
        }
      },
      { threshold: 0.25, rootMargin: '-15% 0px -45% 0px' },
    );

    for (const item of elements) {
      observer.observe(item.el);
    }

    return () => observer.disconnect();
  }, [controlledActiveTab]);

  const handleTap = (tab: MobileTabId, fallbackAction: () => void) => {
    void triggerHaptic('selection');
    if (onSelectTab) {
      onSelectTab(tab);
      return;
    }
    setInternalActiveTab(tab);
    fallbackAction();
  };

  const tabs: Array<{
    id: MobileTabId;
    label: string;
    icon: typeof Activity;
    badgeDot?: 'pro' | 'free' | null;
    action: () => void;
  }> = [
    {
      id: 'studio',
      label: isZh ? '工作室' : 'Studio',
      icon: Activity,
      action: () => onJumpSection?.('studio'),
    },
    {
      id: 'manual',
      label: isZh ? '实践卡' : 'Manual',
      icon: BookOpen,
      action: () => onOpenFieldManual?.(),
    },
    {
      id: 'quiz',
      label: isZh ? '50题测' : 'Quiz',
      icon: ClipboardCheck,
      action: () => onJumpSection?.('exam-quiz'),
    },
    {
      id: 'atlas',
      label: isZh ? '15章' : 'Atlas',
      icon: Layers,
      action: () => onJumpSection?.('chapters'),
    },
    {
      id: 'account',
      label: user ? (isZh ? '我的' : 'Account') : isZh ? '我的' : 'Account',
      icon: User,
      badgeDot: user ? (isPro ? 'pro' : 'free') : null,
      action: () => {
        if (user) {
          openAccountModal();
        } else {
          openAuthModal('login');
        }
      },
    },
  ];

  return (
    <nav
      aria-label={isZh ? '移动端底部导航' : 'Mobile Bottom Navigation'}
      className={`pb-safe fixed inset-x-0 bottom-0 z-50 border-t border-[#E7E1DD] bg-white/95 backdrop-blur-md shadow-[0_-6px_24px_rgba(33,29,27,0.06)] ${
        onSelectTab ? '' : 'lg:hidden'
      }`}
    >
      <div className="mx-auto grid max-w-lg grid-cols-5">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleTap(tab.id, tab.action)}
              aria-current={active ? 'page' : undefined}
              className={`relative flex min-h-[58px] flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#BB4D4D]/60 ${
                active
                  ? 'text-[#BB4D4D]'
                  : 'text-[#6E6761] hover:text-[#211D1B]'
              }`}
            >
              <span
                aria-hidden="true"
                className={`absolute top-0 h-[3px] w-8 rounded-b-full transition-all duration-200 ${
                  active ? 'scale-x-100 bg-[#BB4D4D] opacity-100' : 'scale-x-50 bg-transparent opacity-0'
                }`}
              />
              <span
                className={`relative flex h-7 w-12 items-center justify-center rounded-full transition-colors ${
                  active ? 'bg-[#F9ECEC] ring-1 ring-[#BB4D4D]/20' : ''
                }`}
              >
                <Icon className="h-[18px] w-[18px]" strokeWidth={active ? 2.4 : 2} />
                {tab.badgeDot && (
                  <span
                    className={`absolute right-2.5 top-0.5 h-2 w-2 rounded-full ring-2 ring-white ${
                      tab.badgeDot === 'pro' ? 'bg-[#2E8B57]' : 'bg-[#C99A49]'
                    }`}
                  />
                )}
              </span>
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
