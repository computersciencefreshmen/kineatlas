import type { VercelRequest, VercelResponse } from '@vercel/node';
import type { PlanTier } from '../../src/types/auth.js';
import { requireAuth } from '../_lib/auth.js';
import { applyCors } from '../_lib/cors.js';
import {
  getSupabase,
  mapCodeRow,
  mapUserRow,
  parseJsonBody,
  type DbRedemptionCodeRow,
  type DbUserRow,
} from '../_lib/db.js';

interface RedeemBody {
  code?: string;
}

const PLAN_RANK: Record<PlanTier, number> = {
  free: 0,
  pro: 1,
  creator: 2,
};

function computeNextPlanAndExpiry(
  currentPlan: PlanTier,
  currentExpiresAt: string | null,
  codePlan: PlanTier,
  durationDays: number | null
): { plan: PlanTier; planExpiresAt: string | null } {
  const now = Date.now();
  const currentRank = PLAN_RANK[currentPlan];
  const targetRank = PLAN_RANK[codePlan];
  const currentExpMs = currentExpiresAt ? new Date(currentExpiresAt).getTime() : null;
  const isCurrentActive =
    currentPlan !== 'free' && (currentExpMs === null || currentExpMs > now);

  // Never downgrade an active higher tier (e.g., active creator stays creator)
  if (isCurrentActive && currentRank > targetRank) {
    return {
      plan: currentPlan,
      planExpiresAt: currentExpiresAt,
    };
  }

  // Lifetime activation code
  if (!durationDays || durationDays <= 0) {
    return {
      plan: codePlan,
      planExpiresAt: null,
    };
  }

  // If user already has lifetime on same tier, keep lifetime
  if (isCurrentActive && currentRank === targetRank && currentExpMs === null) {
    return {
      plan: currentPlan,
      planExpiresAt: null,
    };
  }

  const baseMs =
    isCurrentActive && currentRank === targetRank && currentExpMs !== null
      ? Math.max(now, currentExpMs)
      : now;

  return {
    plan: codePlan,
    planExpiresAt: new Date(baseMs + durationDays * 86_400_000).toISOString(),
  };
}

export default async function handler(
  req: VercelRequest,
  res: VercelResponse
): Promise<void> {
  if (applyCors(req, res)) return;
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const user = await requireAuth(req, res);
  if (!user) return;

  const body = parseJsonBody<RedeemBody>(req);
  const normalizedCode =
    typeof body.code === 'string' ? body.code.trim().toUpperCase() : '';

  if (!normalizedCode) {
    res.status(400).json({ error: 'Redemption code is required' });
    return;
  }

  const supabase = getSupabase();

  // Retry CAS loop to atomically claim one use of the activation code
  let claimedCode: DbRedemptionCodeRow | null = null;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const { data: codeRow, error: codeErr } = await supabase
      .from('kine_redemption_codes')
      .select('*')
      .eq('code', normalizedCode)
      .eq('code_type', 'activate')
      .eq('is_active', true)
      .maybeSingle<DbRedemptionCodeRow>();

    if (codeErr) {
      res.status(500).json({ error: codeErr.message });
      return;
    }
    if (!codeRow) {
      res.status(404).json({ error: 'Activation code not found or inactive' });
      return;
    }
    if (codeRow.used_count >= codeRow.max_uses) {
      res.status(400).json({ error: 'Activation code has reached its maximum uses' });
      return;
    }

    const { data: existingRedemption } = await supabase
      .from('kine_code_redemptions')
      .select('id')
      .eq('code_id', codeRow.id)
      .eq('user_id', user.id)
      .maybeSingle();

    if (existingRedemption) {
      res.status(409).json({ error: 'You have already redeemed this code' });
      return;
    }

    const { data: updatedCode, error: updateErr } = await supabase
      .from('kine_redemption_codes')
      .update({ used_count: codeRow.used_count + 1 })
      .eq('id', codeRow.id)
      .eq('used_count', codeRow.used_count)
      .lt('used_count', codeRow.max_uses)
      .select('*')
      .maybeSingle<DbRedemptionCodeRow>();

    if (updateErr) {
      res.status(500).json({ error: updateErr.message });
      return;
    }
    if (updatedCode) {
      claimedCode = updatedCode;
      break;
    }
  }

  if (!claimedCode) {
    res.status(409).json({ error: 'Failed to claim activation code, please retry' });
    return;
  }

  const { error: redemptionErr } = await supabase
    .from('kine_code_redemptions')
    .insert({
      code_id: claimedCode.id,
      user_id: user.id,
    });

  if (redemptionErr) {
    // Best-effort rollback of used_count if duplicate redemption happened concurrently
    await supabase
      .from('kine_redemption_codes')
      .update({ used_count: Math.max(0, claimedCode.used_count - 1) })
      .eq('id', claimedCode.id)
      .eq('used_count', claimedCode.used_count);

    if (redemptionErr.code === '23505') {
      res.status(409).json({ error: 'You have already redeemed this code' });
      return;
    }
    res.status(500).json({ error: redemptionErr.message });
    return;
  }

  const nowIso = new Date().toISOString();
  const { plan: nextPlan, planExpiresAt } = computeNextPlanAndExpiry(
    user.plan,
    user.planExpiresAt,
    claimedCode.plan,
    claimedCode.duration_days
  );

  const { data: updatedUser, error: userUpdateErr } = await supabase
    .from('kine_users')
    .update({
      plan: nextPlan,
      plan_expires_at: planExpiresAt,
    })
    .eq('id', user.id)
    .select(
      'id, email, nickname, role, plan, plan_expires_at, referred_by, referral_code, created_at'
    )
    .single<DbUserRow>();

  if (userUpdateErr || !updatedUser) {
    res.status(500).json({
      error: userUpdateErr?.message || 'Failed to update user membership',
    });
    return;
  }

  const outTradeNo = `REDEEM-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 6)
    .toUpperCase()}`;

  await supabase.from('kine_orders').insert({
    out_trade_no: outTradeNo,
    user_id: user.id,
    user_email: user.email,
    user_nickname: user.nickname,
    plan: claimedCode.plan,
    amount_rmb: 0,
    currency: 'CNY',
    payment_method: 'redeem_code',
    status: 'paid',
    referral_code: claimedCode.channel_tag || user.referredBy || null,
    commission_rmb: 0,
    note: `Activated via code ${claimedCode.code}`,
    paid_at: nowIso,
  });

  res.status(200).json({
    user: mapUserRow(updatedUser),
    code: mapCodeRow(claimedCode),
  });
}
