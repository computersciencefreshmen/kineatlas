import type { LayerState, TissueId } from './anatomy.js';

export type UserRole = 'user' | 'partner' | 'admin' | 'super_admin';

export type PlanTier = 'free' | 'pro' | 'creator';

export type Currency = 'CNY' | 'USD';

export type PaymentMethod =
  | 'redeem_code'
  | 'wechat_manual'
  | 'afdian'
  | 'ltzf'
  | 'stripe'
  | 'creem'
  | 'google_play';

export interface CreemStatusResponse {
  configured: boolean;
  mode: 'live' | 'test' | 'unconfigured';
  plans: {
    sprint14: boolean;
    pro: boolean;
    creator: boolean;
  };
}

export type OrderStatus = 'pending' | 'paid' | 'rejected' | 'refunded';

export type StorageMode = 'supabase' | 'demo';

export interface UserProfile {
  id: string;
  email: string;
  nickname: string;
  role: UserRole;
  plan: PlanTier;
  planExpiresAt: string | null;
  referredBy: string | null;
  referralCode: string;
  invitedCount?: number;
  createdAt: string;
}

export interface RedemptionCodeRecord {
  id: string;
  code: string;
  codeType: 'activate' | 'discount';
  plan: PlanTier;
  durationDays: number | null;
  discountRmb: number;
  maxUses: number;
  usedCount: number;
  channelTag: string;
  createdBy: string;
  isActive: boolean;
  createdAt: string;
}

export interface OrderRecord {
  id: string;
  outTradeNo: string;
  userId: string;
  userEmail: string;
  userNickname: string;
  plan: PlanTier;
  amountRmb: number;
  currency: Currency;
  paymentMethod: PaymentMethod;
  status: OrderStatus;
  referralCode: string | null;
  commissionRmb: number;
  note: string;
  createdAt: string;
  paidAt: string | null;
}

export interface ChannelMetric {
  channel: string;
  registrations: number;
  paidOrders: number;
  revenueRmb: number;
  commissionRmb: number;
}

export interface AdminOverview {
  storageMode: StorageMode;
  totalUsers: number;
  proUsers: number;
  creatorUsers: number;
  pendingOrders: number;
  paidOrders: number;
  totalRevenueRmb: number;
  totalCommissionRmb: number;
  activeCodes: number;
  channelBreakdown: ChannelMetric[];
}

export const FREE_TISSUE_IDS: TissueId[] = [
  'biceps-brachii',
  'pectoralis-major',
  'forearm-pronation',
];

export const PRO_ONLY_LAYERS: Array<keyof LayerState> = [
  'onionSkin',
  'simplifiedForm',
  'deepLayer',
];

export const PLAN_PRICING: Record<
  Exclude<PlanTier, 'free'>,
  { rmb: number; rmbOriginal: number; usd: number; usdOriginal: number }
> = {
  pro: { rmb: 99, rmbOriginal: 199, usd: 39, usdOriginal: 229 },
  creator: { rmb: 249, rmbOriginal: 499, usd: 99, usdOriginal: 459 },
};

export const EXAM_SPRINT_PRICING = {
  rmb: 19,
  rmbOriginal: 39,
  usd: 9,
  usdOriginal: 19,
  durationDays: 14,
} as const;

export const AFDIAN_PLAN_IDS = {
  sprint14: 'f6ce0456f15011f185b352540083324c',
  proCampus: '52946df4f15411f188d552540083324c',
  proStandard: '6db01c0af15411f19b1f52540083324c',
  creator: '82bac6f4f15411f1b4c9525400c8052f',
} as const;

export function buildAfdianCheckoutUrl(params: {
  planId: string;
  customOrderId: string;
  remark?: string;
}): string {
  const query = new URLSearchParams({
    plan_id: params.planId,
    custom_order_id: params.customOrderId,
  });
  if (params.remark?.trim()) {
    query.set('remark', params.remark.trim());
  }
  return `https://afdian.com/order/create?${query.toString()}`;
}

export const GOOGLE_PLAY_PACKAGE_NAME = 'com.anatoflow.app';

export const GOOGLE_PLAY_PRODUCT_IDS = {
  sprint14: 'anatoflow_sprint_14d',
  pro: 'anatoflow_pro_lifetime',
  creator: 'anatoflow_creator_lifetime',
} as const;

export type GooglePlayProductId =
  (typeof GOOGLE_PLAY_PRODUCT_IDS)[keyof typeof GOOGLE_PLAY_PRODUCT_IDS];

export const AMBASSADOR_COMMISSION_RATE = 0.35;

export function isAdminUser(user: UserProfile | null): boolean {
  return user?.role === 'admin' || user?.role === 'super_admin';
}

export function hasProAccess(user: UserProfile | null): boolean {
  if (!user) return false;
  if (isAdminUser(user)) return true;
  if (user.plan !== 'pro' && user.plan !== 'creator') return false;
  if (!user.planExpiresAt) return true;
  return new Date(user.planExpiresAt).getTime() > Date.now();
}

export function hasCreatorAccess(user: UserProfile | null): boolean {
  if (!user) return false;
  if (isAdminUser(user)) return true;
  if (user.plan !== 'creator') return false;
  if (!user.planExpiresAt) return true;
  return new Date(user.planExpiresAt).getTime() > Date.now();
}
