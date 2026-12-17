import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
  AMBASSADOR_COMMISSION_RATE,
  EXAM_SPRINT_PRICING,
  PLAN_PRICING,
  type PlanTier,
} from '../../src/types/auth.js';
import {
  mapCreemProductToTier,
  verifyCreemSignature,
} from '../_lib/creem.js';
import {
  getSupabase,
  isSupabaseConfigured,
  sendDemoFallback,
  type DbOrderRow,
  type DbUserRow,
} from '../_lib/db.js';
import {
  computeNextEntitlement,
  sendPaidNotification,
} from '../_lib/entitlements.js';

export const config = {
  api: {
    bodyParser: false,
  },
};

const MAX_RAW_BODY_BYTES = 1024 * 1024; // 1 MiB

interface CreemCheckoutObject {
  id?: string;
  request_id?: string;
  status?: string;
  product?: string | { id?: string };
  order?: {
    id?: string;
    amount?: number;
    amount_paid?: number;
    currency?: string;
    status?: string;
  };
  customer?: string | { id?: string; email?: string; name?: string };
  metadata?: Record<string, unknown>;
}

interface CreemWebhookEvent {
  id?: string;
  eventType?: string;
  object?: CreemCheckoutObject;
}

function isPaymentMethodConstraintError(
  error: { code?: string; message?: string } | null | undefined,
): boolean {
  if (!error) return false;
  return (
    error.code === '23514' ||
    Boolean(error.message?.includes('kine_orders_payment_method_check'))
  );
}

export async function readRawBody(req: VercelRequest): Promise<Buffer | null> {
  const existingBody = (req as { body?: unknown }).body;
  if (Buffer.isBuffer(existingBody)) {
    return existingBody;
  }
  if (typeof existingBody === 'string') {
    return Buffer.from(existingBody, 'utf8');
  }
  // Never JSON.stringify a pre-parsed object — raw bytes are required for HMAC verification
  if (existingBody !== undefined && existingBody !== null) {
    return null;
  }

  if (req.readableEnded) {
    return null;
  }

  return new Promise<Buffer | null>((resolve) => {
    const chunks: Buffer[] = [];
    let totalBytes = 0;
    let settled = false;

    const finish = (value: Buffer | null) => {
      if (settled) return;
      settled = true;
      resolve(value);
    };

    req.on('data', (chunk: Buffer | string) => {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, 'utf8');
      totalBytes += buf.length;
      if (totalBytes > MAX_RAW_BODY_BYTES) {
        finish(null);
        return;
      }
      chunks.push(buf);
    });

    req.on('end', () => {
      finish(chunks.length > 0 ? Buffer.concat(chunks) : null);
    });

    req.on('error', () => {
      finish(null);
    });
  });
}

export default async function handler(
  req: VercelRequest,
  res: VercelResponse,
): Promise<void> {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const webhookSecret = process.env.CREEM_WEBHOOK_SECRET?.trim();
  if (!webhookSecret) {
    res.status(503).json({ error: 'Creem webhook secret not configured' });
    return;
  }

  const rawBody = await readRawBody(req);
  if (!rawBody || rawBody.length === 0) {
    res.status(400).json({ error: 'Raw request body unavailable' });
    return;
  }

  const rawSig = req.headers['creem-signature'];
  const signatureHeader = Array.isArray(rawSig) ? rawSig[0] : rawSig;
  if (!signatureHeader || !verifyCreemSignature(rawBody, signatureHeader, webhookSecret)) {
    res.status(401).json({ error: 'Invalid webhook signature' });
    return;
  }

  let event: CreemWebhookEvent;
  try {
    event = JSON.parse(rawBody.toString('utf8')) as CreemWebhookEvent;
  } catch {
    res.status(400).json({ error: 'Invalid JSON payload' });
    return;
  }

  const eventType = typeof event?.eventType === 'string' ? event.eventType.trim() : '';
  if (eventType !== 'checkout.completed') {
    res.status(200).json({ received: true, ignored: eventType || 'unknown' });
    return;
  }

  if (!isSupabaseConfigured()) {
    sendDemoFallback(res);
    return;
  }

  const obj = event.object && typeof event.object === 'object' ? event.object : null;
  if (!obj) {
    res.status(400).json({ error: 'Missing checkout object' });
    return;
  }

  const productId =
    typeof obj.product === 'string'
      ? obj.product.trim()
      : obj.product && typeof obj.product === 'object' && typeof obj.product.id === 'string'
        ? obj.product.id.trim()
        : '';

  const customerObj =
    obj.customer && typeof obj.customer === 'object' ? obj.customer : null;
  const customerEmail =
    typeof customerObj?.email === 'string'
      ? customerObj.email.trim().toLowerCase()
      : '';

  const orderObj = obj.order && typeof obj.order === 'object' ? obj.order : null;
  const creemOrderId =
    typeof orderObj?.id === 'string' ? orderObj.id.trim() : '';
  const checkoutId = typeof obj.id === 'string' ? obj.id.trim() : '';

  const metadata =
    obj.metadata && typeof obj.metadata === 'object' ? obj.metadata : {};
  const metaOutTradeNo =
    typeof metadata.outTradeNo === 'string'
      ? metadata.outTradeNo.trim().toUpperCase()
      : '';
  const requestId =
    typeof obj.request_id === 'string'
      ? obj.request_id.trim().toUpperCase()
      : '';
  const lookupTradeNo = requestId || metaOutTradeNo;

  const mappedTier = mapCreemProductToTier(productId || obj.product, metadata);
  const supabase = getSupabase();
  const nowIso = new Date().toISOString();

  // Path 1: Match existing pending local order by request_id / metadata.outTradeNo
  if (lookupTradeNo) {
    const { data: existingOrder } = await supabase
      .from('kine_orders')
      .select('*')
      .eq('out_trade_no', lookupTradeNo)
      .maybeSingle<DbOrderRow>();

    if (existingOrder) {
      if (existingOrder.status === 'paid') {
        res.status(200).json({ received: true, duplicate: true });
        return;
      }

      const refSuffix = creemOrderId || checkoutId;
      const updatedNote = refSuffix
        ? `${existingOrder.note ? `${existingOrder.note} | ` : ''}creem:${refSuffix}`
        : existingOrder.note;

      const { data: updatedOrder } = await supabase
        .from('kine_orders')
        .update({
          status: 'paid',
          paid_at: nowIso,
          note: updatedNote,
        })
        .eq('id', existingOrder.id)
        .eq('status', 'pending')
        .select('*')
        .maybeSingle<DbOrderRow>();

      if (!updatedOrder) {
        res.status(200).json({ received: true, duplicate: true });
        return;
      }

      const { data: buyer } = await supabase
        .from('kine_users')
        .select('id, plan, plan_expires_at')
        .eq('id', updatedOrder.user_id)
        .maybeSingle<Pick<DbUserRow, 'id' | 'plan' | 'plan_expires_at'>>();

      const isSprintOrder =
        mappedTier.isSprint14 || updatedOrder.note.includes('Sprint14d');
      const resolvedPlan: Exclude<PlanTier, 'free'> =
        mappedTier.plan === 'creator' || updatedOrder.plan === 'creator'
          ? 'creator'
          : 'pro';

      const nextEntitlement = computeNextEntitlement(
        buyer ?? null,
        resolvedPlan,
        isSprintOrder,
      );

      await supabase
        .from('kine_users')
        .update({
          plan: nextEntitlement.plan,
          plan_expires_at: nextEntitlement.planExpiresAt,
        })
        .eq('id', updatedOrder.user_id);

      await sendPaidNotification({
        provider: 'creem',
        outTradeNo: updatedOrder.out_trade_no,
        email: updatedOrder.user_email,
        amountRmb: updatedOrder.amount_rmb,
        plan: nextEntitlement.plan,
        referralCode: updatedOrder.referral_code,
      });

      res.status(200).json({
        received: true,
        outTradeNo: updatedOrder.out_trade_no,
      });
      return;
    }
  }

  // Path 2: Fallback when no pending local order matched — look up user by metadata.userId or customerEmail
  const metaUserId =
    typeof metadata.userId === 'string' ? metadata.userId.trim() : '';

  let userRow: DbUserRow | null = null;
  if (metaUserId) {
    const { data } = await supabase
      .from('kine_users')
      .select(
        'id, email, nickname, role, plan, plan_expires_at, referred_by, referral_code, created_at',
      )
      .eq('id', metaUserId)
      .maybeSingle<DbUserRow>();
    userRow = data ?? null;
  }

  if (!userRow && customerEmail) {
    const { data } = await supabase
      .from('kine_users')
      .select(
        'id, email, nickname, role, plan, plan_expires_at, referred_by, referral_code, created_at',
      )
      .eq('email', customerEmail)
      .maybeSingle<DbUserRow>();
    userRow = data ?? null;
  }

  if (!userRow) {
    res.status(200).json({ received: true, unmatched: true });
    return;
  }

  const refId = creemOrderId || checkoutId;
  if (!refId) {
    res.status(200).json({ received: true, ignored: 'missing_order_id' });
    return;
  }

  const outTradeNo = `CREEM-${refId.toUpperCase()}`;
  const rawCents =
    typeof orderObj?.amount_paid === 'number' && orderObj.amount_paid > 0
      ? orderObj.amount_paid
      : typeof orderObj?.amount === 'number' && orderObj.amount > 0
        ? orderObj.amount
        : 0;

  const amountUsd =
    rawCents > 0
      ? Math.round(rawCents / 100)
      : mappedTier.isSprint14
        ? EXAM_SPRINT_PRICING.usd
        : PLAN_PRICING[mappedTier.plan].usd;

  const amountRmb = Math.round(amountUsd * 7.2);
  const commissionRmb = userRow.referred_by
    ? Math.round(amountRmb * AMBASSADOR_COMMISSION_RATE)
    : 0;

  const baseNote = `${mappedTier.isSprint14 ? 'Sprint14d | ' : ''}Creem webhook payment (${refId})`;

  const primaryInsert = await supabase.from('kine_orders').insert({
    out_trade_no: outTradeNo,
    user_id: userRow.id,
    user_email: userRow.email,
    user_nickname: userRow.nickname,
    plan: mappedTier.plan,
    amount_rmb: amountRmb,
    currency: 'USD',
    payment_method: 'creem',
    status: 'paid',
    referral_code: userRow.referred_by,
    commission_rmb: commissionRmb,
    note: baseNote,
    paid_at: nowIso,
  });

  let insertErr: { code?: string; message?: string } | null = primaryInsert.error;

  if (insertErr && isPaymentMethodConstraintError(insertErr)) {
    const fallbackInsert = await supabase.from('kine_orders').insert({
      out_trade_no: outTradeNo,
      user_id: userRow.id,
      user_email: userRow.email,
      user_nickname: userRow.nickname,
      plan: mappedTier.plan,
      amount_rmb: amountRmb,
      currency: 'USD',
      payment_method: 'stripe',
      status: 'paid',
      referral_code: userRow.referred_by,
      commission_rmb: commissionRmb,
      note: `[Creem] ${baseNote}`,
      paid_at: nowIso,
    });
    insertErr = fallbackInsert.error;
  }

  if (insertErr?.code === '23505') {
    res.status(200).json({ received: true, duplicate: true });
    return;
  }

  if (insertErr) {
    console.error('[creem webhook] fallback order insert failed:', insertErr);
  }

  const nextEntitlement = computeNextEntitlement(
    userRow,
    mappedTier.plan,
    mappedTier.isSprint14,
  );

  await supabase
    .from('kine_users')
    .update({
      plan: nextEntitlement.plan,
      plan_expires_at: nextEntitlement.planExpiresAt,
    })
    .eq('id', userRow.id);

  await sendPaidNotification({
    provider: 'creem',
    outTradeNo,
    email: userRow.email,
    amountRmb,
    plan: nextEntitlement.plan,
    referralCode: userRow.referred_by,
  });

  res.status(200).json({ received: true, outTradeNo });
}
