import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import type {
  Currency,
  OrderRecord,
  OrderStatus,
  PaymentMethod,
  PlanTier,
  RedemptionCodeRecord,
  UserProfile,
  UserRole,
} from '../../src/types/auth.js';

export interface DbUserRow {
  id: string;
  email: string;
  password_hash?: string;
  nickname: string;
  role: UserRole;
  plan: PlanTier;
  plan_expires_at: string | null;
  referred_by: string | null;
  referral_code: string;
  created_at: string;
}

export interface DbRedemptionCodeRow {
  id: string;
  code: string;
  code_type: 'activate' | 'discount';
  plan: PlanTier;
  duration_days: number | null;
  discount_rmb: number;
  max_uses: number;
  used_count: number;
  channel_tag: string;
  created_by: string;
  is_active: boolean;
  created_at: string;
}

export interface DbOrderRow {
  id: string;
  out_trade_no: string;
  user_id: string;
  user_email: string;
  user_nickname: string;
  plan: PlanTier;
  amount_rmb: number;
  currency: Currency;
  payment_method: PaymentMethod;
  status: OrderStatus;
  referral_code: string | null;
  commission_rmb: number;
  note: string;
  created_at: string;
  paid_at: string | null;
}

let cachedClient: SupabaseClient | null = null;

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.SUPABASE_URL?.trim() &&
      process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
  );
}

export function getSupabase(): SupabaseClient {
  if (!isSupabaseConfigured()) {
    throw new Error('Supabase environment variables are not configured.');
  }
  if (!cachedClient) {
    cachedClient = createClient(
      process.env.SUPABASE_URL!.trim(),
      process.env.SUPABASE_SERVICE_ROLE_KEY!.trim(),
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      }
    );
  }
  return cachedClient;
}

export function sendDemoFallback(res: VercelResponse): void {
  res.status(503).json({
    code: 'DEMO_MODE',
    message: 'Supabase env vars not configured',
  });
}

export function mapUserRow(row: DbUserRow): UserProfile {
  return {
    id: row.id,
    email: row.email,
    nickname: row.nickname,
    role: row.role,
    plan: row.plan,
    planExpiresAt: row.plan_expires_at ?? null,
    referredBy: row.referred_by ?? null,
    referralCode: row.referral_code,
    createdAt: row.created_at,
  };
}

export function mapCodeRow(row: DbRedemptionCodeRow): RedemptionCodeRecord {
  return {
    id: row.id,
    code: row.code,
    codeType: row.code_type,
    plan: row.plan,
    durationDays: row.duration_days ?? null,
    discountRmb: row.discount_rmb,
    maxUses: row.max_uses,
    usedCount: row.used_count,
    channelTag: row.channel_tag ?? '',
    createdBy: row.created_by ?? 'system',
    isActive: Boolean(row.is_active),
    createdAt: row.created_at,
  };
}

export function mapOrderRow(row: DbOrderRow): OrderRecord {
  return {
    id: row.id,
    outTradeNo: row.out_trade_no,
    userId: row.user_id,
    userEmail: row.user_email,
    userNickname: row.user_nickname,
    plan: row.plan,
    amountRmb: row.amount_rmb,
    currency: row.currency,
    paymentMethod: row.payment_method,
    status: row.status,
    referralCode: row.referral_code ?? null,
    commissionRmb: row.commission_rmb ?? 0,
    note: row.note ?? '',
    createdAt: row.created_at,
    paidAt: row.paid_at ?? null,
  };
}

export function parseJsonBody<T = Record<string, unknown>>(req: VercelRequest): T {
  const raw = req.body;
  if (!raw) return {} as T;
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw) as T;
    } catch {
      return {} as T;
    }
  }
  if (typeof raw === 'object') {
    return raw as T;
  }
  return {} as T;
}
