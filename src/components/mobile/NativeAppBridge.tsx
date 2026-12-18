import { useEffect, useRef, useState } from 'react';
import { App as CapApp } from '@capacitor/app';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';
import { useAuth } from '../../context/AuthContext';
import type { Lang } from '../../types/anatomy';
import { isNativeApp } from '../../utils/platform';
import type { MobileTabId } from './MobileBottomNav';

interface NativeAppBridgeProps {
  lang: Lang;
  hasAnyModalOpen: boolean;
  onCloseTopModal: () => void;
  activeNativeTab?: MobileTabId;
  onReturnToStudioTab?: () => void;
}

export function NativeAppBridge({
  lang,
  hasAnyModalOpen,
  onCloseTopModal,
  activeNativeTab = 'studio',
  onReturnToStudioTab,
}: NativeAppBridgeProps) {
  const { refreshUser } = useAuth();
  const [exitToast, setExitToast] = useState(false);
  const lastBackPressRef = useRef<number>(0);
  const hasModalRef = useRef(hasAnyModalOpen);
  const closeModalRef = useRef(onCloseTopModal);
  const activeTabRef = useRef<MobileTabId>(activeNativeTab);
  const returnToStudioRef = useRef(onReturnToStudioTab);

  hasModalRef.current = hasAnyModalOpen;
  closeModalRef.current = onCloseTopModal;
  activeTabRef.current = activeNativeTab;
  returnToStudioRef.current = onReturnToStudioTab;

  useEffect(() => {
    if (!isNativeApp()) return;

    document.body.classList.add('native-app');

    void StatusBar.setStyle({ style: Style.Light }).catch(() => {});
    void StatusBar.setBackgroundColor({ color: '#F8F7F6' }).catch(() => {});
    void SplashScreen.hide().catch(() => {});

    let backSub: { remove: () => Promise<void> } | null = null;
    let stateSub: { remove: () => Promise<void> } | null = null;

    void CapApp.addListener('backButton', ({ canGoBack }) => {
      if (hasModalRef.current) {
        closeModalRef.current();
        return;
      }

      if (returnToStudioRef.current && activeTabRef.current !== 'studio') {
        returnToStudioRef.current();
        return;
      }

      if (!returnToStudioRef.current && canGoBack && window.history.length > 1) {
        window.history.back();
        return;
      }

      const now = Date.now();
      if (now - lastBackPressRef.current < 2000) {
        void CapApp.exitApp();
      } else {
        lastBackPressRef.current = now;
        setExitToast(true);
        window.setTimeout(() => setExitToast(false), 1800);
      }
    }).then((handle) => {
      backSub = handle;
    });

    void CapApp.addListener('appStateChange', ({ isActive }) => {
      if (isActive) {
        void refreshUser();
      }
    }).then((handle) => {
      stateSub = handle;
    });

    return () => {
      document.body.classList.remove('native-app');
      void backSub?.remove();
      void stateSub?.remove();
    };
  }, [refreshUser]);

  if (!exitToast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 left-1/2 z-[90] -translate-x-1/2 rounded-full bg-[#211D1B]/95 px-4 py-2 text-xs font-semibold text-white shadow-lg"
    >
      {lang === 'zh' ? '再按一次返回退出 AnatoFlow' : 'Press back again to exit AnatoFlow'}
    </div>
  );
}
