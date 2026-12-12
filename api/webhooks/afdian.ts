import { createHash } from 'node:crypto';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
  AFDIAN_PLAN_IDS,
  AMBASSADOR_COMMISSION_RATE,
  EXAM_SPRINT_PRICING,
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
  custom_order_id?: string;
  plan_id?: string;
  status?: number | string;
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
  custom_order_id?: string;
  plan_id?: string;
  status?: number | string;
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

async function verifyWithAfdianOpenApi(outTradeNo: string): Promise<boolean> {
  const userId = process.env.AFDIAN_USER_ID?.trim();
  const apiToken = process.env.AFDIAN_API_TOKEN?.trim();
  if (!userId || !apiToken || !outTradeNo) {
    return true;
  }

  const ts = Math.floor(Date.now() / 1000);
  const paramsStr = JSON.stringify({ out_trade_no: outTradeNo });
  const sign = createHash('md5')
    .update(`${apiToken}params${paramsStr}ts${ts}user_id${userId}`)
    .digest('hex');

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch('https://afdian.com/api/open/query-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: userId, params: paramsStr, ts, sign }),
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return false;
    const json = (await res.json()) as {
      ec?: number;
      data?: { list?: Array<{ out_trade_no?: string; status?: number | string }> };
    };
    const match = json?.data?.list?.find(
      (item) => item.out_trade_no === outTradeNo && Number(item.status) === 2,
    );
    return Boolean(json?.ec === 200 && match);
  } catch {
    return false;
  }
}

function computeNextEntitlement(
  buyer: Pick<DbUserRow, 'plan' | 'plan_expires_at'> | null,
  orderPlan: Exclude<PlanTier, 'free'>,
  isSprint14: boolean,
): { plan: PlanTier; planExpiresAt: string | null } {
  const alreadyLifetime =
    buyer &&
    (buyer.plan === 'pro' || buyer.plan === 'creator') &&
    !buyer.plan_expires_at;

  const nextPlan: PlanTier =
    buyer?.plan === 'creator' || orderPlan === 'creator' ? 'creator' : 'pro';

  if (alreadyLifetime || !isSprint14) {
    return { plan: nextPlan, planExpiresAt: null };
  }

  const existingMs = buyer?.plan_expires_at
    ? new Date(buyer.plan_expires_at).getTime()
    : 0;
  const baseMs = Math.max(Date.now(), Number.isFinite(existingMs) ? existingMs : 0);
  const nextExpiresAt = new Date(
    baseMs + EXAM_SPRINT_PRICING.durationDays * 86_400_000,
  ).toISOString();

  return {
    plan: buyer?.plan === 'creator' ? 'creator' : 'pro',
    planExpiresAt: nextExpiresAt,
  };
}

async function sendPaidNotification(summary: Record<string, unknown>): Promise<void> {
  const hookUrl = process.env.NOTIFY_WEBHOOK_URL?.trim();
  if (!hookUrl) return;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    await fetch(hookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event: 'anatoflow.order.paid', ...summary }),
      signal: controller.signal,
    });
    clearTimeout(timer);
  } catch {
    // Non-blocking notification
  }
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

  if (payload.status !== undefined && Number(payload.status) !== 2) {
    res.status(200).json({ ec: 200, em: '' });
    return;
  }

  const rawOutTradeNo =
    typeof payload.out_trade_no === 'string' ? payload.out_trade_no.trim() : '';
  if (rawOutTradeNo) {
    const verified = await verifyWithAfdianOpenApi(rawOutTradeNo);
    if (!verified) {
      res.status(401).json({ ec: 401, em: 'Order verification failed' });
      return;
    }
  }

  const customOrderId =
    typeof payload.custom_order_id === 'string'
      ? payload.custom_order_id.trim().toUpperCase()
      : '';
  const planId = typeof payload.plan_id === 'string' ? payload.plan_id.trim() : '';
  const remark = typeof payload.remark === 'string' ? payload.remark.trim() : '';
  const amountNum = Number(payload.total_amount ?? 0);
  const amountRmb = Number.isFinite(amountNum) && amountNum > 0 ? Math.round(amountNum) : 0;

  const supabase = getSupabase();
  const nowIso = new Date().toISOString();

  // 1. Match existing local pending order via custom_order_id -> out_trade_no -> KA-... in remark
  const lookupTradeNo =
    customOrderId || rawOutTradeNo || extractOutTradeNoFromText(remark) || '';
  if (lookupTradeNo) {
    const { data: existingOrder } = await supabase
      .from('kine_orders')
      .select('*')
      .eq('out_trade_no', lookupTradeNo)
      .maybeSingle<DbOrderRow>();

    if (existingOrder) {
      if (existingOrder.status === 'paid') {
        res.status(200).json({ ec: 200, em: '' });
        return;
      }

      const { data: updatedOrder } = await supabase
        .from('kine_orders')
        .update({
          status: 'paid',
          paid_at: nowIso,
          note: rawOutTradeNo
            ? `${existingOrder.note ? `${existingOrder.note} | ` : ''}afdian:${rawOutTradeNo}`
            : existingOrder.note,
        })
        .eq('id', existingOrder.id)
        .eq('status', existingOrder.status)
        .select('*')
        .maybeSingle<DbOrderRow>();

      if (updatedOrder) {
        const { data: buyer } = await supabase
          .from('kine_users')
          .select('id, plan, plan_expires_at')
          .eq('id', updatedOrder.user_id)
          .maybeSingle<Pick<DbUserRow, 'id' | 'plan' | 'plan_expires_at'>>();

        const isSprintOrder =
          updatedOrder.note.includes('Sprint14d') ||
          planId === AFDIAN_PLAN_IDS.sprint14 ||
          (amountRmb > 0 && amountRmb < 59 && updatedOrder.amount_rmb < 59);

        const resolvedPlan: Exclude<PlanTier, 'free'> =
          planId === AFDIAN_PLAN_IDS.creator || updatedOrder.plan === 'creator'
            ? 'creator'
            : 'pro';

        const nextEntitlement = computeNextEntitlement(buyer, resolvedPlan, isSprintOrder);

        await supabase
          .from('kine_users')
          .update({
            plan: nextEntitlement.plan,
            plan_expires_at: nextEntitlement.planExpiresAt,
          })
          .eq('id', updatedOrder.user_id);

        await sendPaidNotification({
          outTradeNo: updatedOrder.out_trade_no,
          email: updatedOrder.user_email,
          amountRmb: updatedOrder.amount_rmb,
          plan: nextEntitlement.plan,
          referralCode: updatedOrder.referral_code,
        });
      }

      res.status(200).json({ ec: 200, em: '' });
      return;
    }
  }

  // 2. Direct Afdian homepage fallback: match user by user_email or email inside remark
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
        planId === AFDIAN_PLAN_IDS.creator || amountRmb >= 200 ? 'creator' : 'pro';
      const isSprint14 =
        planId === AFDIAN_PLAN_IDS.sprint14 ||
        (amountRmb > 0 && amountRmb < 59);
      const effectiveAmount =
        amountRmb > 0
          ? amountRmb
          : isSprint14
            ? EXAM_SPRINT_PRICING.rmb
            : PLAN_PRICING[targetPlan].rmb;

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
        note: `${isSprint14 ? 'Sprint14d | ' : ''}${remark || 'Afdian webhook payment'}`,
        paid_at: nowIso,
      });

      if (!insertErr) {
        const nextEntitlement = computeNextEntitlement(userRow, targetPlan, isSprint14);

        await supabase
          .from('kine_users')
          .update({
            plan: nextEntitlement.plan,
            plan_expires_at: nextEntitlement.planExpiresAt,
          })
          .eq('id', userRow.id);

        await sendPaidNotification({
          outTradeNo,
          email: userRow.email,
          amountRmb: effectiveAmount,
          plan: nextEntitlement.plan,
          referralCode: userRow.referred_by,
        });
      }
    }
  }

  res.status(200).json({ ec: 200, em: '' });
}
