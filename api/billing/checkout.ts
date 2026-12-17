import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
  AFDIAN_PLAN_IDS,
  AMBASSADOR_COMMISSION_RATE,
  buildAfdianCheckoutUrl,
  EXAM_SPRINT_PRICING,
  PLAN_PRICING,
  type Currency,
  type PaymentMethod,
  type PlanTier,
} from '../../src/types/auth.js';
import { requireAuth } from '../_lib/auth.js';
import { applyCors } from '../_lib/cors.js';
import {
  createCreemCheckoutSession,
  deriveCreemSuccessUrl,
  getCreemConfig,
  getCreemPublicStatus,
  resolveCreemProductId,
} from '../_lib/creem.js';
import {
  getSupabase,
  isSupabaseConfigured,
  mapCodeRow,
  mapOrderRow,
  parseJsonBody,
  sendDemoFallback,
  type DbOrderRow,
  type DbRedemptionCodeRow,
} from '../_lib/db.js';

interface CheckoutBody {
  plan?: PlanTier;
  currency?: Currency;
  paymentMethod?: PaymentMethod;
  discountCode?: string;
  durationDays?: number;
  note?: string;
}

const VALID_PAID_PLANS: Array<Exclude<PlanTier, 'free'>> = ['pro', 'creator'];
const VALID_PAYMENT_METHODS: PaymentMethod[] = [
  'wechat_manual',
  'afdian',
  'ltzf',
  'stripe',
  'creem',
];

function isPaymentMethodConstraintError(
  error: { code?: string; message?: string } | null | undefined,
): boolean {
  if (!error) return false;
  return (
    error.code === '23514' ||
    Boolean(error.message?.includes('kine_orders_payment_method_check'))
  );
}

async function handleValidateDiscountCode(
  req: VercelRequest,
  res: VercelResponse,
): Promise<void> {
  const raw = req.query.validateCode;
  const codeValue = (Array.isArray(raw) ? raw[0] : raw || '').trim().toUpperCase();

  if (!codeValue) {
    res.status(400).json({ valid: false, message: 'Discount code is required' });
    return;
  }

  const supabase = getSupabase();
  const { data: row, error } = await supabase
    .from('kine_redemption_codes')
    .select('*')
    .eq('code', codeValue)
    .eq('code_type', 'discount')
    .eq('is_active', true)
    .maybeSingle<DbRedemptionCodeRow>();

  if (error) {
    res.status(500).json({ valid: false, message: error.message });
    return;
  }

  if (!row) {
    res.status(200).json({
      valid: false,
      message: 'Invalid or inactive discount code',
    });
    return;
  }

  if (row.used_count >= row.max_uses) {
    res.status(200).json({
      valid: false,
      message: 'Discount code has reached its usage limit',
    });
    return;
  }

  res.status(200).json({
    valid: true,
    code: mapCodeRow(row),
  });
}

export default async function handler(
  req: VercelRequest,
  res: VercelResponse,
): Promise<void> {
  if (applyCors(req, res)) return;
  if (
    req.method === 'GET' &&
    (req.query.creemStatus === '1' || req.query.creemStatus === 'true')
  ) {
    res.status(200).json(getCreemPublicStatus());
    return;
  }

  if (!isSupabaseConfigured()) {
    sendDemoFallback(res);
    return;
  }

  if (req.method === 'GET') {
    await handleValidateDiscountCode(req, res);
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const user = await requireAuth(req, res);
  if (!user) return;

  const body = parseJsonBody<CheckoutBody>(req);
  const plan = body.plan;
  if (!plan || !VALID_PAID_PLANS.includes(plan as Exclude<PlanTier, 'free'>)) {
    res.status(400).json({ error: 'Plan must be pro or creator' });
    return;
  }
  const paidPlan = plan as Exclude<PlanTier, 'free'>;

  const paymentMethod: PaymentMethod =
    body.paymentMethod && VALID_PAYMENT_METHODS.includes(body.paymentMethod)
      ? body.paymentMethod
      : 'wechat_manual';

  const isSprint14 =
    paidPlan === 'pro' &&
    body.durationDays === EXAM_SPRINT_PRICING.durationDays;

  const supabase = getSupabase();

  // Creem international USD checkout (pre-DB validation gate — zero DB mutation if unconfigured)
  if (paymentMethod === 'creem') {
    const creemConfig = getCreemConfig();
    const creemProductId = resolveCreemProductId(paidPlan, isSprint14);

    if (!creemConfig.apiKey || !creemProductId) {
      res.status(503).json({
        code: 'CREEM_NOT_CONFIGURED',
        error: 'Creem checkout is not configured for this plan yet.',
      });
      return;
    }

    const amountUsd = isSprint14
      ? EXAM_SPRINT_PRICING.usd
      : PLAN_PRICING[paidPlan].usd;
    const amountRmb = Math.round(amountUsd * 7.2);
    const effectiveReferralCode = user.referredBy || null;
    const commissionRmb = effectiveReferralCode
      ? Math.round(amountRmb * AMBASSADOR_COMMISSION_RATE)
      : 0;

    const outTradeNo = `KA-${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 6)
      .toUpperCase()}`;

    const noteParts: string[] = [];
    if (isSprint14) {
      noteParts.push('Sprint14d');
    }
    if (typeof body.note === 'string' && body.note.trim()) {
      noteParts.push(body.note.trim());
    }
    noteParts.push(`USD $${amountUsd}`);
    const baseNote = noteParts.join(' | ');

    let insertedOrder: DbOrderRow | null = null;
    let orderErr: { code?: string; message?: string } | null = null;

    const primaryInsert = await supabase
      .from('kine_orders')
      .insert({
        out_trade_no: outTradeNo,
        user_id: user.id,
        user_email: user.email,
        user_nickname: user.nickname,
        plan: paidPlan,
        amount_rmb: amountRmb,
        currency: 'USD',
        payment_method: 'creem',
        status: 'pending',
        referral_code: effectiveReferralCode,
        commission_rmb: commissionRmb,
        note: baseNote,
        paid_at: null,
      })
      .select('*')
      .single<DbOrderRow>();

    insertedOrder = primaryInsert.data;
    orderErr = primaryInsert.error;

    if (orderErr && isPaymentMethodConstraintError(orderErr)) {
      const fallbackNote = `[Creem] ${baseNote}`;
      const fallbackInsert = await supabase
        .from('kine_orders')
        .insert({
          out_trade_no: outTradeNo,
          user_id: user.id,
          user_email: user.email,
          user_nickname: user.nickname,
          plan: paidPlan,
          amount_rmb: amountRmb,
          currency: 'USD',
          payment_method: 'stripe',
          status: 'pending',
          referral_code: effectiveReferralCode,
          commission_rmb: commissionRmb,
          note: fallbackNote,
          paid_at: null,
        })
        .select('*')
        .single<DbOrderRow>();

      insertedOrder = fallbackInsert.data;
      orderErr = fallbackInsert.error;
    }

    if (orderErr || !insertedOrder) {
      res.status(500).json({ error: orderErr?.message || 'Failed to create order' });
      return;
    }

    try {
      const session = await createCreemCheckoutSession({
        productId: creemProductId,
        outTradeNo: insertedOrder.out_trade_no,
        customerEmail: user.email,
        customerName: user.nickname,
        successUrl: deriveCreemSuccessUrl(req),
        metadata: {
          outTradeNo: insertedOrder.out_trade_no,
          userId: user.id,
          plan: paidPlan,
          tier: isSprint14 ? 'sprint14' : paidPlan,
          durationDays: isSprint14 ? EXAM_SPRINT_PRICING.durationDays : undefined,
          referralCode: effectiveReferralCode ?? undefined,
        },
        apiKey: creemConfig.apiKey,
      });

      res.status(201).json({
        order: mapOrderRow(insertedOrder),
        checkoutUrl: session.checkoutUrl,
      });
      return;
    } catch (err) {
      await supabase
        .from('kine_orders')
        .update({ status: 'rejected' })
        .eq('id', insertedOrder.id)
        .eq('status', 'pending');

      res.status(502).json({
        error:
          err instanceof Error
            ? err.message
            : 'Failed to create Creem checkout session',
      });
      return;
    }
  }

  const currency: Currency = body.currency === 'USD' ? 'USD' : 'CNY';

  const baseRmb = isSprint14
    ? EXAM_SPRINT_PRICING.rmb
    : PLAN_PRICING[paidPlan].rmb;
  let amountRmb = baseRmb;
  let discountChannelTag = '';
  let appliedDiscountCode = '';

  const rawDiscount =
    !isSprint14 && typeof body.discountCode === 'string'
      ? body.discountCode.trim().toUpperCase()
      : '';

  if (rawDiscount) {
    let claimedCode: DbRedemptionCodeRow | null = null;

    for (let attempt = 0; attempt < 3; attempt += 1) {
      const { data: codeRow, error: codeErr } = await supabase
        .from('kine_redemption_codes')
        .select('*')
        .eq('code', rawDiscount)
        .eq('code_type', 'discount')
        .eq('is_active', true)
        .maybeSingle<DbRedemptionCodeRow>();

      if (codeErr) {
        res.status(500).json({ error: codeErr.message });
        return;
      }
      if (!codeRow) {
        res.status(400).json({ error: 'Invalid or inactive discount code' });
        return;
      }
      if (codeRow.used_count >= codeRow.max_uses) {
        res.status(400).json({ error: 'Discount code has reached its usage limit' });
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
      res.status(409).json({ error: 'Failed to apply discount code, please retry' });
      return;
    }

    amountRmb = Math.max(1, baseRmb - claimedCode.discount_rmb);
    discountChannelTag = claimedCode.channel_tag?.trim() || '';
    appliedDiscountCode = claimedCode.code;
  }

  const effectiveReferralCode = discountChannelTag || user.referredBy || null;
  const commissionRmb = effectiveReferralCode
    ? Math.round(amountRmb * AMBASSADOR_COMMISSION_RATE)
    : 0;

  const outTradeNo = `KA-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 6)
    .toUpperCase()}`;

  const noteParts: string[] = [];
  if (isSprint14) {
    noteParts.push('Sprint14d');
  }
  if (typeof body.note === 'string' && body.note.trim()) {
    noteParts.push(body.note.trim());
  }
  if (appliedDiscountCode) {
    noteParts.push(`Discount: ${appliedDiscountCode}`);
  }

  const { data: insertedOrder, error: orderErr } = await supabase
    .from('kine_orders')
    .insert({
      out_trade_no: outTradeNo,
      user_id: user.id,
      user_email: user.email,
      user_nickname: user.nickname,
      plan: paidPlan,
      amount_rmb: amountRmb,
      currency,
      payment_method: paymentMethod,
      status: 'pending',
      referral_code: effectiveReferralCode,
      commission_rmb: commissionRmb,
      note: noteParts.join(' | '),
      paid_at: null,
    })
    .select('*')
    .single<DbOrderRow>();

  if (orderErr || !insertedOrder) {
    res.status(500).json({ error: orderErr?.message || 'Failed to create order' });
    return;
  }

  let checkoutUrl: string | undefined;
  if (paymentMethod === 'afdian') {
    const planId = isSprint14
      ? AFDIAN_PLAN_IDS.sprint14
      : paidPlan === 'creator'
        ? AFDIAN_PLAN_IDS.creator
        : amountRmb <= 69
          ? AFDIAN_PLAN_IDS.proCampus
          : AFDIAN_PLAN_IDS.proStandard;
    checkoutUrl = buildAfdianCheckoutUrl({
      planId,
      customOrderId: insertedOrder.out_trade_no,
      remark: user.email,
    });
  }

  res.status(201).json({ order: mapOrderRow(insertedOrder), checkoutUrl });
}
