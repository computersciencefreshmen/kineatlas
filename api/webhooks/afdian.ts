import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
  AMBASSADOR_COMMISSION_RATE,
  PLAN_PRICING,
  type PlanTier,
} from '../../src/types/auth.js';
import {
  getSupabase,
  isSupabaseConfigured,
  parseJsonBody,
  sendDemoFallback,
  type DbOrderRow,
  type DbUserRow,
} from '../_lib/db.js';

interface AfdianOrderPayload {
  out_trade_no?: string;
  total_amount?: string | number;
  month?: number | string;
  remark?: string;
  user_email?: string;
  user_id?: string;
}

interface AfdianWebhookBody {
  data?: {
    type?: string;
    order?: AfdianOrderPayload;
  };
  order?: AfdianOrderPayload;
  out_trade_no?: string;
  total_amount?: string | number;
  remark?: string;
  user_email?: string;
}

function extractEmailFromText(text: string): string | null {
  const match = text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
  return match ? match[0].toLowerCase() : null;
}

function extractOutTradeNoFromText(text: string): string | null {
  const match = text.match(/KA-\d+-[A-Z0-9]+/i);
  return match ? match[0].toUpperCase() : null;
}

function getHeaderToken(req: VercelRequest): string {
  const queryToken = req.query.token;
  if (typeof queryToken === 'string' && queryToken.trim()) {
    return queryToken.trim();
  }
  const headerToken = req.headers['x-afdian-token'];
  if (typeof headerToken === 'string' && headerToken.trim()) {
    return headerToken.trim();
  }
  const auth = req.headers.authorization;
  if (typeof auth === 'string' && auth.toLowerCase().startsWith('bearer ')) {
    return auth.slice(7).trim();
  }
  return '';
}

export default async function handler(
  req: VercelRequest,
  res: VercelResponse
): Promise<void> {
  if (req.method !== 'POST') {
    res.status(405).json({ ec: 405, em: 'Method not allowed' });
    return;
  }

  if (!isSupabaseConfigured()) {
    sendDemoFallback(res);
    return;
  }

  const expectedToken = process.env.AFDIAN_WEBHOOK_TOKEN?.trim();
  if (expectedToken) {
    const providedToken = getHeaderToken(req);
    if (providedToken !== expectedToken) {
      res.status(401).json({ ec: 401, em: 'Invalid webhook token' });
      return;
    }
  }

  const body = parseJsonBody<AfdianWebhookBody>(req);
  const payload: AfdianOrderPayload =
    body.data?.order ?? body.order ?? body;

  const rawOutTradeNo =
    typeof payload.out_trade_no === 'string' ? payload.out_trade_no.trim() : '';
  const remark = typeof payload.remark === 'string' ? payload.remark.trim() : '';
  const amountNum = Number(payload.total_amount ?? 0);
  const amountRmb = Number.isFinite(amountNum) && amountNum > 0 ? Math.round(amountNum) : 0;

  const supabase = getSupabase();
  const nowIso = new Date().toISOString();

  // 1. Try matching an existing order by out_trade_no or KA-... in remark
  const lookupTradeNo = rawOutTradeNo || extractOutTradeNoFromText(remark) || '';
  if (lookupTradeNo) {
    const { data: existingOrder } = await supabase
      .from('kine_orders')
      .select('*')
      .eq('out_trade_no', lookupTradeNo)
      .maybeSingle<DbOrderRow>();

    if (existingOrder) {
      // Idempotent exit if already paid
      if (existingOrder.status === 'paid') {
        res.status(200).json({ ec: 200, em: '' });
        return;
      }

      const { data: updatedOrder } = await supabase
        .from('kine_orders')
        .update({
          status: 'paid',
          paid_at: nowIso,
        })
        .eq('id', existingOrder.id)
        .eq('status', existingOrder.status)
        .select('*')
        .maybeSingle<DbOrderRow>();

      if (updatedOrder) {
        const { data: buyer } = await supabase
          .from('kine_users')
          .select('id, plan')
          .eq('id', updatedOrder.user_id)
          .maybeSingle<Pick<DbUserRow, 'id' | 'plan'>>();

        const nextPlan: PlanTier =
          buyer?.plan === 'creator' ? 'creator' : updatedOrder.plan;

        await supabase
          .from('kine_users')
          .update({
            plan: nextPlan,
            plan_expires_at: null,
          })
          .eq('id', updatedOrder.user_id);
      }

      res.status(200).json({ ec: 200, em: '' });
      return;
    }
  }

  // 2. Otherwise match user by user_email or email inside remark
  const candidateEmail =
    (typeof payload.user_email === 'string' && payload.user_email.trim().toLowerCase()) ||
    extractEmailFromText(remark);

  if (candidateEmail) {
    const { data: userRow } = await supabase
      .from('kine_users')
      .select(
        'id, email, nickname, role, plan, plan_expires_at, referred_by, referral_code, created_at'
      )
      .eq('email', candidateEmail)
      .maybeSingle<DbUserRow>();

    if (userRow) {
      const targetPlan: Exclude<PlanTier, 'free'> =
        amountRmb >= 200 ? 'creator' : 'pro';
      const isLifetimeAmount = amountRmb >= 59 || amountRmb === 0;
      const effectiveAmount = amountRmb > 0 ? amountRmb : PLAN_PRICING[targetPlan].rmb;
      const monthsPaid = Math.max(1, Math.floor(Number(payload.month ?? 1)) || 1);

      const commissionRmb = userRow.referred_by
        ? Math.round(effectiveAmount * AMBASSADOR_COMMISSION_RATE)
        : 0;
      const outTradeNo =
        rawOutTradeNo ||
        `AFD-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

      const { error: insertErr } = await supabase.from('kine_orders').insert({
        out_trade_no: outTradeNo,
        user_id: userRow.id,
        user_email: userRow.email,
        user_nickname: userRow.nickname,
        plan: targetPlan,
        amount_rmb: effectiveAmount,
        currency: 'CNY',
        payment_method: 'afdian',
        status: 'paid',
        referral_code: userRow.referred_by,
        commission_rmb: commissionRmb,
        note: remark || 'Afdian webhook payment',
        paid_at: nowIso,
      });

      // Only upgrade if order insert succeeded (prevents duplicate processing on race)
      if (!insertErr) {
        const alreadyLifetime =
          (userRow.plan === 'pro' || userRow.plan === 'creator') &&
          !userRow.plan_expires_at;
        const nextPlan: PlanTier =
          userRow.plan === 'creator' ? 'creator' : targetPlan;

        let nextExpiresAt: string | null = null;
        if (!alreadyLifetime && !isLifetimeAmount) {
          const baseMs = userRow.plan_expires_at
            ? Math.max(Date.now(), new Date(userRow.plan_expires_at).getTime())
            : Date.now();
          nextExpiresAt = new Date(
            baseMs + monthsPaid * 30 * 86_400_000
          ).toISOString();
        }

        await supabase
          .from('kine_users')
          .update({
            plan: nextPlan,
            plan_expires_at: nextExpiresAt,
          })
          .eq('id', userRow.id);
      }
    }
  }

  res.status(200).json({ ec: 200, em: '' });
}
