import type { VercelRequest, VercelResponse } from '@vercel/node';
import type { AdminOverview, ChannelMetric } from '../../src/types/auth.js';
import { requireAdmin } from '../_lib/auth.js';
import { applyCors } from '../_lib/cors.js';
import {
  getSupabase,
  type DbOrderRow,
  type DbRedemptionCodeRow,
  type DbUserRow,
} from '../_lib/db.js';

export default async function handler(
  req: VercelRequest,
  res: VercelResponse
): Promise<void> {
  if (applyCors(req, res)) return;
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const admin = await requireAdmin(req, res);
  if (!admin) return;

  const supabase = getSupabase();

  const [usersRes, ordersRes, codesRes] = await Promise.all([
    supabase
      .from('kine_users')
      .select('id, role, plan, referred_by, referral_code'),
    supabase
      .from('kine_orders')
      .select('id, status, amount_rmb, commission_rmb, referral_code'),
    supabase.from('kine_redemption_codes').select('id, is_active'),
  ]);

  if (usersRes.error || ordersRes.error || codesRes.error) {
    res.status(500).json({
      error:
        usersRes.error?.message ||
        ordersRes.error?.message ||
        codesRes.error?.message ||
        'Failed to load overview metrics',
    });
    return;
  }

  const users = (usersRes.data || []) as Array<
    Pick<DbUserRow, 'id' | 'role' | 'plan' | 'referred_by' | 'referral_code'>
  >;
  const orders = (ordersRes.data || []) as Array<
    Pick<DbOrderRow, 'id' | 'status' | 'amount_rmb' | 'commission_rmb' | 'referral_code'>
  >;
  const codes = (codesRes.data || []) as Array<
    Pick<DbRedemptionCodeRow, 'id' | 'is_active'>
  >;

  let proUsers = 0;
  let creatorUsers = 0;
  const channelMap = new Map<string, ChannelMetric>();

  const getOrCreateChannel = (rawChannel: string): ChannelMetric => {
    const trimmed = rawChannel.trim();
    const key = trimmed.toLowerCase();
    let entry = channelMap.get(key);
    if (!entry) {
      entry = {
        channel: trimmed,
        registrations: 0,
        paidOrders: 0,
        revenueRmb: 0,
        commissionRmb: 0,
      };
      channelMap.set(key, entry);
    }
    return entry;
  };

  for (const user of users) {
    if (user.plan === 'pro') proUsers += 1;
    if (user.plan === 'creator') creatorUsers += 1;

    if (
      (user.role === 'partner' ||
        user.role === 'admin' ||
        user.role === 'super_admin') &&
      user.referral_code?.trim()
    ) {
      getOrCreateChannel(user.referral_code);
    }

    if (user.referred_by && user.referred_by.trim()) {
      const metric = getOrCreateChannel(user.referred_by);
      metric.registrations += 1;
    }
  }

  let pendingOrders = 0;
  let paidOrders = 0;
  let totalRevenueRmb = 0;
  let totalCommissionRmb = 0;

  for (const order of orders) {
    if (order.status === 'pending') {
      pendingOrders += 1;
    } else if (order.status === 'paid') {
      paidOrders += 1;
      totalRevenueRmb += order.amount_rmb || 0;
      totalCommissionRmb += order.commission_rmb || 0;

      if (order.referral_code && order.referral_code.trim()) {
        const metric = getOrCreateChannel(order.referral_code);
        metric.paidOrders += 1;
        metric.revenueRmb += order.amount_rmb || 0;
        metric.commissionRmb += order.commission_rmb || 0;
      }
    }
  }

  const activeCodes = codes.filter((c) => Boolean(c.is_active)).length;

  const channelBreakdown = Array.from(channelMap.values()).sort(
    (a, b) =>
      b.revenueRmb - a.revenueRmb ||
      b.registrations - a.registrations ||
      a.channel.localeCompare(b.channel)
  );

  const overview: AdminOverview = {
    storageMode: 'supabase',
    totalUsers: users.length,
    proUsers,
    creatorUsers,
    pendingOrders,
    paidOrders,
    totalRevenueRmb,
    totalCommissionRmb,
    activeCodes,
    channelBreakdown,
  };

  res.status(200).json(overview);
}
