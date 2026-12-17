import type {
  AdminOverview,
  CreemStatusResponse,
  Currency,
  OrderRecord,
  OrderStatus,
  PaymentMethod,
  PlanTier,
  RedemptionCodeRecord,
  StorageMode,
  UserProfile,
  UserRole,
} from '../types/auth';
import {
  clearNativeAuthToken,
  getApiBaseUrl,
  getNativeAuthToken,
  isNativeApp,
  setNativeAuthToken,
} from '../utils/platform';

const DEFAULT_CREEM_STATUS: CreemStatusResponse = {
  configured: false,
  mode: 'unconfigured',
  plans: {
    sprint14: false,
    pro: false,
    creator: false,
  },
};
export async function detectStorageMode(): Promise<StorageMode> {
  if (import.meta.env.PROD) {
    return 'supabase';
  }

  if (storageModePromise) {
    return storageModePromise;
  }

  storageModePromise = (async () => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 4000);
    try {
      const res = await fetch(`${getApiBaseUrl()}/api/health`, {
        method: 'GET',
        credentials: 'include',
        signal: controller.signal,
      });
      if (!res.ok) return 'demo';
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) return 'demo';
      const data = (await res.json()) as { mode?: string };
      return data?.mode === 'supabase' ? 'supabase' : 'demo';
    } catch {
      return 'demo';
    } finally {
      window.clearTimeout(timer);
    }
  })();

  return storageModePromise;
}

let storageModePromise: Promise<StorageMode> | null = null;

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const token = getNativeAuthToken();
  const fullUrl = url.startsWith('http') ? url : `${getApiBaseUrl()}${url}`;
  const res = await fetch(fullUrl, {
    credentials: 'include',
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers || {}),
    },
  });

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json')
    ? ((await res.json()) as Record<string, unknown>)
    : null;

  if (!res.ok) {
    const message =
      (typeof data?.error === 'string' && data.error) ||
      (typeof data?.message === 'string' && data.message) ||
      `请求失败 (${res.status})`;
    throw new Error(message);
  }

  return data as T;
}

export async function apiLogin(
  email: string,
  password: string,
): Promise<{ user: UserProfile; token?: string }> {
  if (import.meta.env.DEV && (await detectStorageMode()) === 'demo') {
    const { demoLogin } = await import('./demoStore');
    return demoLogin(email, password);
  }
  const result = await requestJson<{ user: UserProfile; token?: string }>(
    '/api/auth/login',
    {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    },
  );
  if (isNativeApp() && result.token) {
    setNativeAuthToken(result.token);
  }
  return result;
}

export async function apiRegister(params: {
  email: string;
  password: string;
  nickname: string;
  referralCode?: string | null;
  adminInviteCode?: string;
}): Promise<{ user: UserProfile; token?: string }> {
  if (import.meta.env.DEV && (await detectStorageMode()) === 'demo') {
    const { demoRegister } = await import('./demoStore');
    return demoRegister(params);
  }
  const result = await requestJson<{ user: UserProfile; token?: string }>(
    '/api/auth/register',
    {
      method: 'POST',
      body: JSON.stringify(params),
    },
  );
  if (isNativeApp() && result.token) {
    setNativeAuthToken(result.token);
  }
  return result;
}

export async function apiLogout(): Promise<void> {
  try {
    if (import.meta.env.DEV && (await detectStorageMode()) === 'demo') {
      const { demoLogout } = await import('./demoStore');
      return demoLogout();
    }
    await requestJson<{ ok: boolean }>('/api/auth/logout', {
      method: 'POST',
    });
  } finally {
    clearNativeAuthToken();
  }
}

export async function apiDeleteAccount(password: string): Promise<void> {
  if (import.meta.env.DEV && (await detectStorageMode()) === 'demo') {
    const { demoDeleteAccount } = await import('./demoStore');
    await demoDeleteAccount(password);
    clearNativeAuthToken();
    return;
  }
  await requestJson<{ ok: boolean }>('/api/auth/delete-account', {
    method: 'POST',
    body: JSON.stringify({ password }),
  });
  clearNativeAuthToken();
}

export async function apiGetMe(): Promise<{
  user: UserProfile | null;
  kickedOut?: boolean;
}> {
  if (import.meta.env.DEV && (await detectStorageMode()) === 'demo') {
    const { demoGetMe } = await import('./demoStore');
    return demoGetMe();
  }
  try {
    return await requestJson<{ user: UserProfile | null; kickedOut?: boolean }>(
      '/api/auth/me',
      {
        method: 'GET',
      },
    );
  } catch {
    return { user: null };
  }
}

export async function apiRedeemCode(
  code: string,
): Promise<{ user: UserProfile; code: RedemptionCodeRecord }> {
  if (import.meta.env.DEV && (await detectStorageMode()) === 'demo') {
    const { demoRedeemCode } = await import('./demoStore');
    return demoRedeemCode(code);
  }
  return requestJson<{ user: UserProfile; code: RedemptionCodeRecord }>(
    '/api/billing/redeem',
    {
      method: 'POST',
      body: JSON.stringify({ code }),
    },
  );
}

export async function apiValidateDiscountCode(code: string): Promise<{
  valid: boolean;
  code?: RedemptionCodeRecord;
  message?: string;
}> {
  if (import.meta.env.DEV && (await detectStorageMode()) === 'demo') {
    const { demoValidateDiscountCode } = await import('./demoStore');
    return demoValidateDiscountCode(code);
  }
  const encoded = encodeURIComponent(code.trim());
  return requestJson<{
    valid: boolean;
    code?: RedemptionCodeRecord;
    message?: string;
  }>(`/api/billing/checkout?validateCode=${encoded}`, {
    method: 'GET',
  });
}

export async function apiGetCreemStatus(): Promise<CreemStatusResponse> {
  if (import.meta.env.DEV && (await detectStorageMode()) === 'demo') {
    const { demoGetCreemStatus } = await import('./demoStore');
    return demoGetCreemStatus();
  }
  try {
    const res = await fetch(`${getApiBaseUrl()}/api/billing/checkout?creemStatus=1`, {
      method: 'GET',
      credentials: 'include',
    });
    if (!res.ok) return DEFAULT_CREEM_STATUS;
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) return DEFAULT_CREEM_STATUS;
    const data = (await res.json()) as Partial<CreemStatusResponse>;
    return {
      configured: Boolean(data?.configured),
      mode:
        data?.mode === 'live' || data?.mode === 'test'
          ? data.mode
          : 'unconfigured',
      plans: {
        sprint14: Boolean(data?.plans?.sprint14),
        pro: Boolean(data?.plans?.pro),
        creator: Boolean(data?.plans?.creator),
      },
    };
  } catch {
    return DEFAULT_CREEM_STATUS;
  }
}

export async function apiCreateOrder(params: {
  plan: Exclude<PlanTier, 'free'>;
  currency: Currency;
  paymentMethod: PaymentMethod;
  discountCode?: string;
  durationDays?: number;
  note?: string;
}): Promise<{ order: OrderRecord; user?: UserProfile; checkoutUrl?: string }> {
  if (import.meta.env.DEV && (await detectStorageMode()) === 'demo') {
    const { demoCreateOrder } = await import('./demoStore');
    return demoCreateOrder(params);
  }
  return requestJson<{ order: OrderRecord; user?: UserProfile; checkoutUrl?: string }>(
    '/api/billing/checkout',
    {
      method: 'POST',
      body: JSON.stringify(params),
    },
  );
}

export async function apiVerifyGooglePlayPurchase(params: {
  productId: string;
  purchaseToken: string;
  orderId?: string;
  packageName?: string;
}): Promise<{ ok: boolean; user: UserProfile; order?: OrderRecord }> {
  return requestJson<{ ok: boolean; user: UserProfile; order?: OrderRecord }>(
    '/api/billing/google-play',
    {
      method: 'POST',
      body: JSON.stringify(params),
    },
  );
}

export async function apiAdminGetOverview(): Promise<AdminOverview> {
  if (import.meta.env.DEV && (await detectStorageMode()) === 'demo') {
    const { demoAdminGetOverview } = await import('./demoStore');
    return demoAdminGetOverview();
  }
  return requestJson<AdminOverview>('/api/admin/overview', {
    method: 'GET',
  });
}

export async function apiAdminGetUsers(
  query?: string,
): Promise<{ users: UserProfile[] }> {
  if (import.meta.env.DEV && (await detectStorageMode()) === 'demo') {
    const { demoAdminGetUsers } = await import('./demoStore');
    return demoAdminGetUsers(query);
  }
  const search = query?.trim()
    ? `?q=${encodeURIComponent(query.trim())}`
    : '';
  return requestJson<{ users: UserProfile[] }>(`/api/admin/users${search}`, {
    method: 'GET',
  });
}

export async function apiAdminUpdateUser(
  userId: string,
  patch: { role?: UserRole; plan?: PlanTier; planExpiresAt?: string | null },
): Promise<{ user: UserProfile }> {
  if (import.meta.env.DEV && (await detectStorageMode()) === 'demo') {
    const { demoAdminUpdateUser } = await import('./demoStore');
    return demoAdminUpdateUser(userId, patch);
  }
  return requestJson<{ user: UserProfile }>('/api/admin/users', {
    method: 'PATCH',
    body: JSON.stringify({ userId, ...patch }),
  });
}

export async function apiAdminGetCodes(): Promise<{
  codes: RedemptionCodeRecord[];
}> {
  if (import.meta.env.DEV && (await detectStorageMode()) === 'demo') {
    const { demoAdminGetCodes } = await import('./demoStore');
    return demoAdminGetCodes();
  }
  return requestJson<{ codes: RedemptionCodeRecord[] }>('/api/admin/codes', {
    method: 'GET',
  });
}

export async function apiAdminCreateCodes(params: {
  prefix: string;
  count: number;
  codeType: 'activate' | 'discount';
  plan: PlanTier;
  durationDays: number | null;
  discountRmb: number;
  maxUses: number;
  channelTag: string;
}): Promise<{ codes: RedemptionCodeRecord[] }> {
  if (import.meta.env.DEV && (await detectStorageMode()) === 'demo') {
    const { demoAdminCreateCodes } = await import('./demoStore');
    return demoAdminCreateCodes(params);
  }
  return requestJson<{ codes: RedemptionCodeRecord[] }>('/api/admin/codes', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

export async function apiAdminToggleCode(
  codeId: string,
  isActive: boolean,
): Promise<{ code: RedemptionCodeRecord }> {
  if (import.meta.env.DEV && (await detectStorageMode()) === 'demo') {
    const { demoAdminToggleCode } = await import('./demoStore');
    return demoAdminToggleCode(codeId, isActive);
  }
  return requestJson<{ code: RedemptionCodeRecord }>('/api/admin/codes', {
    method: 'PATCH',
    body: JSON.stringify({ codeId, isActive }),
  });
}

export async function apiAdminGetOrders(
  status?: OrderStatus | 'all',
): Promise<{ orders: OrderRecord[] }> {
  if (import.meta.env.DEV && (await detectStorageMode()) === 'demo') {
    const { demoAdminGetOrders } = await import('./demoStore');
    return demoAdminGetOrders(status);
  }
  const search =
    status && status !== 'all' ? `?status=${encodeURIComponent(status)}` : '';
  return requestJson<{ orders: OrderRecord[] }>(`/api/admin/orders${search}`, {
    method: 'GET',
  });
}

export async function apiAdminResolveOrder(
  orderId: string,
  action: 'approve' | 'reject',
): Promise<{ order: OrderRecord }> {
  if (import.meta.env.DEV && (await detectStorageMode()) === 'demo') {
    const { demoAdminResolveOrder } = await import('./demoStore');
    return demoAdminResolveOrder(orderId, action);
  }
  return requestJson<{ order: OrderRecord }>('/api/admin/orders', {
    method: 'PATCH',
    body: JSON.stringify({ orderId, action }),
  });
}
