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
  apiGetMe,
  apiLogin,
  apiLogout,
  apiRedeemCode,
  apiRegister,
  detectStorageMode,
} from '../services/authApi';
import {
  hasCreatorAccess,
  hasProAccess,
  isAdminUser,
  type PlanTier,
  type RedemptionCodeRecord,
  type StorageMode,
  type UserProfile,
} from '../types/auth';

const REF_STORAGE_KEY = 'kineatlas_ref';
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
  openAuthModal: (tab?: 'login' | 'register') => void;
  closeAuthModal: () => void;
  openUpgradeModal: (
    plan?: Exclude<PlanTier, 'free'>,
    reason?: string | null,
  ) => void;
  closeUpgradeModal: () => void;
  openAdminModal: () => void;
  closeAdminModal: () => void;
  login: (email: string, password: string) => Promise<UserProfile>;
  register: (params: RegisterParams) => Promise<UserProfile>;
  logout: () => Promise<void>;
  redeemCode: (
    code: string,
  ) => Promise<{ user: UserProfile; code: RedemptionCodeRecord }>;
  refreshUser: () => Promise<UserProfile | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [storageMode, setStorageMode] = useState<StorageMode>('demo');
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

  const login = useCallback(async (email: string, password: string) => {
    const { user: signedInUser } = await apiLogin(email, password);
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
      setUser(createdUser);
      return createdUser;
    },
    [capturedRef],
  );

  const logout = useCallback(async () => {
    await apiLogout();
    setUser(null);
    setAdminModalOpen(false);
  }, []);

  const redeemCode = useCallback(async (code: string) => {
    const result = await apiRedeemCode(code);
    setUser(result.user);
    return result;
  }, []);

  const refreshUser = useCallback(async () => {
    const { user: freshUser } = await apiGetMe();
    setUser(freshUser);
    return freshUser;
  }, []);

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
      openAuthModal,
      closeAuthModal,
      openUpgradeModal,
      closeUpgradeModal,
      openAdminModal,
      closeAdminModal,
      login,
      register,
      logout,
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
      openAuthModal,
      closeAuthModal,
      openUpgradeModal,
      closeUpgradeModal,
      openAdminModal,
      closeAdminModal,
      login,
      register,
      logout,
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
