import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  apiDeleteAccount,
  apiGetMe,
  apiLogin,
  apiLogout,
  apiRedeemCode,
  apiRegister,
  detectStorageMode,
} from '../services/authApi';
import { clearNativeAuthToken } from '../utils/platform';
import {
  hasCreatorAccess,
  hasProAccess,
  isAdminUser,
  type PlanTier,
  type RedemptionCodeRecord,
  type StorageMode,
  type UserProfile,
} from '../types/auth';

const REF_STORAGE_KEY = 'anatoflow_ref';
const REF_TTL_MS = 30 * 24 * 60 * 60 * 1000;

interface StoredRefPayload {
  code: string;
  expiresAt: number;
}

function captureAndReadReferral(): string | null {
  if (typeof window === 'undefined') return null;

  try {
    const params = new URLSearchParams(window.location.search);
    const urlRef = params.get('ref')?.trim();
    if (urlRef) {
      const payload: StoredRefPayload = {
        code: urlRef,
        expiresAt: Date.now() + REF_TTL_MS,
      };
      window.localStorage.setItem(REF_STORAGE_KEY, JSON.stringify(payload));
      return urlRef;
    }

    const raw = window.localStorage.getItem(REF_STORAGE_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as Partial<StoredRefPayload>;
    if (
      typeof parsed?.code === 'string' &&
      parsed.code.trim() &&
      typeof parsed?.expiresAt === 'number' &&
      parsed.expiresAt > Date.now()
    ) {
      return parsed.code.trim();
    }

    window.localStorage.removeItem(REF_STORAGE_KEY);
    return null;
  } catch {
    return null;
  }
}

export interface RegisterParams {
  email: string;
  password: string;
  nickname: string;
  referralCode?: string | null;
  adminInviteCode?: string;
}

export interface AuthContextValue {
  user: UserProfile | null;
  isPro: boolean;
  isCreator: boolean;
  isAdmin: boolean;
  storageMode: StorageMode;
  loading: boolean;
  capturedRef: string | null;
  authModalOpen: boolean;
  authInitialTab: 'login' | 'register';
  upgradeModalOpen: boolean;
  upgradeInitialPlan: Exclude<PlanTier, 'free'>;
  upgradeReason: string | null;
  adminModalOpen: boolean;
  accountModalOpen: boolean;
  sessionKickedMessage: string | null;
  clearSessionKickedMessage: () => void;
  openAuthModal: (tab?: 'login' | 'register') => void;
  closeAuthModal: () => void;
  openUpgradeModal: (
    plan?: Exclude<PlanTier, 'free'>,
    reason?: string | null,
  ) => void;
  closeUpgradeModal: () => void;
  openAdminModal: () => void;
  closeAdminModal: () => void;
  openAccountModal: () => void;
  closeAccountModal: () => void;
  login: (email: string, password: string) => Promise<UserProfile>;
  register: (params: RegisterParams) => Promise<UserProfile>;
  logout: () => Promise<void>;
  deleteAccount: (password: string) => Promise<void>;
  redeemCode: (
    code: string,
  ) => Promise<{ user: UserProfile; code: RedemptionCodeRecord }>;
  refreshUser: () => Promise<UserProfile | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [storageMode, setStorageMode] = useState<StorageMode>(
    import.meta.env.PROD ? 'supabase' : 'demo',
  );
  const [loading, setLoading] = useState<boolean>(true);
  const [capturedRef, setCapturedRef] = useState<string | null>(null);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authInitialTab, setAuthInitialTab] = useState<'login' | 'register'>(
    'login',
  );
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);
  const [upgradeInitialPlan, setUpgradeInitialPlan] =
    useState<Exclude<PlanTier, 'free'>>('pro');
  const [upgradeReason, setUpgradeReason] = useState<string | null>(null);
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [sessionKickedMessage, setSessionKickedMessage] = useState<string | null>(
    null,
  );

  useEffect(() => {
    setCapturedRef(captureAndReadReferral());

    let cancelled = false;
    (async () => {
      try {
        const mode = await detectStorageMode();
        if (!cancelled) {
          setStorageMode(mode);
        }
        const { user: currentUser } = await apiGetMe();
        if (!cancelled) {
          setUser(currentUser);
        }
      } catch {
        if (!cancelled) {
          setUser(null);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const openAuthModal = useCallback((tab: 'login' | 'register' = 'login') => {
    setAuthInitialTab(tab);
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
  }, []);

  const openUpgradeModal = useCallback(
    (
      plan: Exclude<PlanTier, 'free'> = 'pro',
      reason: string | null = null,
    ) => {
      setUpgradeInitialPlan(plan);
      setUpgradeReason(reason);
      setUpgradeModalOpen(true);
    },
    [],
  );

  const closeUpgradeModal = useCallback(() => {
    setUpgradeModalOpen(false);
    setUpgradeReason(null);
  }, []);

  const openAdminModal = useCallback(() => {
    setAdminModalOpen(true);
  }, []);

  const closeAdminModal = useCallback(() => {
    setAdminModalOpen(false);
  }, []);

  const openAccountModal = useCallback(() => {
    setAccountModalOpen(true);
  }, []);

  const closeAccountModal = useCallback(() => {
    setAccountModalOpen(false);
  }, []);

  const clearSessionKickedMessage = useCallback(() => {
    setSessionKickedMessage(null);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const { user: signedInUser } = await apiLogin(email, password);
    setSessionKickedMessage(null);
    setUser(signedInUser);
    return signedInUser;
  }, []);

  const register = useCallback(
    async (params: RegisterParams) => {
      const { user: createdUser } = await apiRegister({
        ...params,
        referralCode:
          params.referralCode !== undefined ? params.referralCode : capturedRef,
      });
      setSessionKickedMessage(null);
      setUser(createdUser);
      return createdUser;
    },
    [capturedRef],
  );

  const logout = useCallback(async () => {
    await apiLogout();
    setSessionKickedMessage(null);
    setUser(null);
    setAdminModalOpen(false);
    setAccountModalOpen(false);
  }, []);

  const deleteAccount = useCallback(async (password: string) => {
    await apiDeleteAccount(password);
    setSessionKickedMessage(null);
    setUser(null);
    setAdminModalOpen(false);
    setAccountModalOpen(false);
  }, []);

  const redeemCode = useCallback(async (code: string) => {
    const result = await apiRedeemCode(code);
    setUser(result.user);
    return result;
  }, []);

  const refreshUser = useCallback(async () => {
    const res = await apiGetMe();
    if (res.kickedOut) {
      clearNativeAuthToken();
      setUser(null);
      setAdminModalOpen(false);
      setAccountModalOpen(false);
      setSessionKickedMessage(
        '您的账号已在另一台设备登录，当前设备已自动下线（个人版限单设备同时在线）。',
      );
      return null;
    }
    setUser(res.user);
    return res.user;
  }, []);

  // Periodic & focus-triggered heartbeat for single-device session enforcement
  useEffect(() => {
    if (!user || storageMode !== 'supabase') {
      return;
    }

    const checkSession = async () => {
      try {
        const res = await apiGetMe();
        if (res.kickedOut) {
          clearNativeAuthToken();
          setUser(null);
          setAdminModalOpen(false);
          setAccountModalOpen(false);
          setSessionKickedMessage(
            '您的账号已在另一台设备登录，当前设备已自动下线（个人版限单设备同时在线）。',
          );
        }
      } catch {
        // Ignore transient network hiccups
      }
    };

    const onFocus = () => {
      void checkSession();
    };
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        void checkSession();
      }
    };

    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibility);
    const intervalId = window.setInterval(() => {
      void checkSession();
    }, 45_000);

    return () => {
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibility);
      window.clearInterval(intervalId);
    };
  }, [user?.id, storageMode]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isPro: hasProAccess(user),
      isCreator: hasCreatorAccess(user),
      isAdmin: isAdminUser(user),
      storageMode,
      loading,
      capturedRef,
      authModalOpen,
      authInitialTab,
      upgradeModalOpen,
      upgradeInitialPlan,
      upgradeReason,
      adminModalOpen,
      accountModalOpen,
      sessionKickedMessage,
      clearSessionKickedMessage,
      openAuthModal,
      closeAuthModal,
      openUpgradeModal,
      closeUpgradeModal,
      openAdminModal,
      closeAdminModal,
      openAccountModal,
      closeAccountModal,
      login,
      register,
      logout,
      deleteAccount,
      redeemCode,
      refreshUser,
    }),
    [
      user,
      storageMode,
      loading,
      capturedRef,
      authModalOpen,
      authInitialTab,
      upgradeModalOpen,
      upgradeInitialPlan,
      upgradeReason,
      adminModalOpen,
      accountModalOpen,
      sessionKickedMessage,
      clearSessionKickedMessage,
      openAuthModal,
      closeAuthModal,
      openUpgradeModal,
      closeUpgradeModal,
      openAdminModal,
      closeAdminModal,
      openAccountModal,
      closeAccountModal,
      login,
      register,
      logout,
      deleteAccount,
      redeemCode,
      refreshUser,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
