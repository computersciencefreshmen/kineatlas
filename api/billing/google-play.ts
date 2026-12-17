import { createHash, createSign } from 'node:crypto';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
  AMBASSADOR_COMMISSION_RATE,
  EXAM_SPRINT_PRICING,
  GOOGLE_PLAY_PACKAGE_NAME,
  GOOGLE_PLAY_PRODUCT_IDS,
  PLAN_PRICING,
  type PlanTier,
} from '../../src/types/auth.js';
import { requireAuth } from '../_lib/auth.js';
import { applyCors } from '../_lib/cors.js';
import {
  getSupabase,
  mapOrderRow,
  mapUserRow,
  parseJsonBody,
  type DbOrderRow,
  type DbUserRow,
} from '../_lib/db.js';
import { computeNextEntitlement, sendPaidNotification } from '../_lib/entitlements.js';

interface VerifyPlayBody {
  productId?: string;
  purchaseToken?: string;
  orderId?: string;
  packageName?: string;
}

interface GoogleServiceAccount {
  client_email: string;
  private_key: string;
  token_uri?: string;
}

interface GoogleProductPurchaseResponse {
  kind?: string;
  purchaseTimeMillis?: string;
  purchaseState?: number; // 0 = Purchased, 1 = Canceled, 2 = Pending
  consumptionState?: number;
  acknowledgementState?: number; // 0 = Yet to be acknowledged, 1 = Acknowledged
  orderId?: string;
}

const VALID_SKUS = new Set<string>(Object.values(GOOGLE_PLAY_PRODUCT_IDS));

function parseServiceAccount(): GoogleServiceAccount | null {
  const raw = process.env.GOOGLE_PLAY_SERVICE_ACCOUNT_JSON?.trim();
  if (!raw) return null;

  try {
    const decoded = raw.startsWith('{')
      ? raw
      : Buffer.from(raw, 'base64').toString('utf8');
    const parsed = JSON.parse(decoded) as Partial<GoogleServiceAccount>;
    if (
      typeof parsed.client_email === 'string' &&
      parsed.client_email.trim() &&
      typeof parsed.private_key === 'string' &&
      parsed.private_key.includes('PRIVATE KEY')
    ) {
      return {
        client_email: parsed.client_email.trim(),
        private_key: parsed.private_key.replace(/\\n/g, '\n'),
        token_uri:
          typeof parsed.token_uri === 'string' && parsed.token_uri.trim()
            ? parsed.token_uri.trim()
            : 'https://oauth2.googleapis.com/token',
      };
    }
    return null;
  } catch {
    return null;
  }
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

async function getGoogleAndroidPublisherToken(
  sa: GoogleServiceAccount,
): Promise<string> {
  const nowSec = Math.floor(Date.now() / 1000);
  const tokenUri = sa.token_uri || 'https://oauth2.googleapis.com/token';

  const header = base64UrlEncode(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = base64UrlEncode(
    JSON.stringify({
      iss: sa.client_email,
      scope: 'https://www.googleapis.com/auth/androidpublisher',
      aud: tokenUri,
      iat: nowSec,
      exp: nowSec + 3600,
    }),
  );

  const signingInput = `${header}.${claim}`;
  const signer = createSign('RSA-SHA256');
  signer.update(signingInput);
  signer.end();
  const signature = base64UrlEncode(signer.sign(sa.private_key));
  const assertion = `${signingInput}.${signature}`;

  const tokenRes = await fetch(tokenUri, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }).toString(),
  });

  if (!tokenRes.ok) {
    const errText = await tokenRes.text();
    throw new Error(`Google OAuth failed (${tokenRes.status}): ${errText}`);
  }

  const tokenJson = (await tokenRes.json()) as { access_token?: string };
  if (!tokenJson.access_token) {
    throw new Error('Google OAuth response missing access_token');
  }
  return tokenJson.access_token;
}

function mapSkuToPlan(productId: string): {
  plan: Exclude<PlanTier, 'free'>;
  isSprint14: boolean;
  amountUsd: number;
  label: string;
} {
  if (productId === GOOGLE_PLAY_PRODUCT_IDS.creator) {
    return {
      plan: 'creator',
      isSprint14: false,
      amountUsd: PLAN_PRICING.creator.usd,
      label: 'Creator Lifetime',
    };
  }
  if (productId === GOOGLE_PLAY_PRODUCT_IDS.sprint14) {
    return {
      plan: 'pro',
      isSprint14: true,
      amountUsd: EXAM_SPRINT_PRICING.usd,
      label: 'Sprint14d',
    };
  }
  return {
    plan: 'pro',
    isSprint14: false,
    amountUsd: PLAN_PRICING.pro.usd,
    label: 'Pro Lifetime',
  };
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

export default async function handler(
  req: VercelRequest,
  res: VercelResponse,
): Promise<void> {
  if (applyCors(req, res)) return;

  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const user = await requireAuth(req, res);
  if (!user) return;

  const body = parseJsonBody<VerifyPlayBody>(req);
  const productId = typeof body.productId === 'string' ? body.productId.trim() : '';
  const purchaseToken =
    typeof body.purchaseToken === 'string' ? body.purchaseToken.trim() : '';
  const clientOrderId =
    typeof body.orderId === 'string' ? body.orderId.trim() : '';
  const expectedPackage =
    process.env.GOOGLE_PLAY_PACKAGE_NAME?.trim() || GOOGLE_PLAY_PACKAGE_NAME;

  if (!VALID_SKUS.has(productId)) {
    res.status(400).json({ error: 'Invalid Google Play productId' });
    return;
  }
  if (!purchaseToken || purchaseToken.length < 10) {
    res.status(400).json({ error: 'Valid purchaseToken is required' });
    return;
  }

  const sa = parseServiceAccount();
  if (!sa) {
    res.status(503).json({
      code: 'GOOGLE_PLAY_NOT_CONFIGURED',
      error: 'Google Play server verification is not configured yet',
    });
    return;
  }

  let accessToken: string;
  let purchaseData: GoogleProductPurchaseResponse;
  try {
    accessToken = await getGoogleAndroidPublisherToken(sa);
    const verifyUrl = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${encodeURIComponent(
      expectedPackage,
    )}/purchases/products/${encodeURIComponent(
      productId,
    )}/tokens/${encodeURIComponent(purchaseToken)}`;

    const verifyRes = await fetch(verifyUrl, {
      method: 'GET',
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!verifyRes.ok) {
      const errBody = await verifyRes.text();
      res.status(502).json({
        error: `Google Play verification rejected (${verifyRes.status}): ${errBody}`,
      });
      return;
    }

    purchaseData = (await verifyRes.json()) as GoogleProductPurchaseResponse;
  } catch (err) {
    res.status(502).json({
      error:
        err instanceof Error
          ? err.message
          : 'Failed to contact Google Play Developer API',
    });
    return;
  }

  if (purchaseData.purchaseState !== 0) {
    res.status(400).json({
      error: `Purchase is not active (purchaseState=${String(purchaseData.purchaseState)})`,
    });
    return;
  }

  // Acknowledge server-side if not yet acknowledged
  if (purchaseData.acknowledgementState === 0) {
    try {
      const ackUrl = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${encodeURIComponent(
        expectedPackage,
      )}/purchases/products/${encodeURIComponent(
        productId,
      )}/tokens/${encodeURIComponent(purchaseToken)}:acknowledge`;
      await fetch(ackUrl, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ developerPayload: user.id }),
      });
    } catch {
      // Client also calls PlayBilling.acknowledgePurchase as belt-and-suspenders
    }
  }

  const supabase = getSupabase();
  const resolvedOrderId =
    (typeof purchaseData.orderId === 'string' && purchaseData.orderId.trim()) ||
    clientOrderId ||
    createHash('sha256').update(purchaseToken).digest('hex').slice(0, 16);
  const outTradeNo = `GP-${resolvedOrderId}`.slice(0, 90);

  const { data: existingOrder } = await supabase
    .from('kine_orders')
    .select('*')
    .eq('out_trade_no', outTradeNo)
    .maybeSingle<DbOrderRow>();

  const { data: latestUserRow } = await supabase
    .from('kine_users')
    .select('*')
    .eq('id', user.id)
    .single<DbUserRow>();

  if (existingOrder && existingOrder.status === 'paid') {
    if (existingOrder.user_id !== user.id) {
      res.status(409).json({
        error: 'This Google Play purchase is already linked to another account.',
      });
      return;
    }
    res.status(200).json({
      ok: true,
      alreadyProcessed: true,
      user: latestUserRow ? mapUserRow(latestUserRow) : user,
      order: mapOrderRow(existingOrder),
    });
    return;
  }

  const tier = mapSkuToPlan(productId);
  const amountRmb = Math.round(tier.amountUsd * 7.2);
  const referralCode = user.referredBy || null;
  const commissionRmb = referralCode
    ? Math.round(amountRmb * AMBASSADOR_COMMISSION_RATE)
    : 0;

  const { plan: nextPlan, planExpiresAt } = computeNextEntitlement(
    latestUserRow,
    tier.plan,
    tier.isSprint14,
  );

  const { data: updatedUserRow, error: userUpdateErr } = await supabase
    .from('kine_users')
    .update({
      plan: nextPlan,
      plan_expires_at: planExpiresAt,
    })
    .eq('id', user.id)
    .select('*')
    .single<DbUserRow>();

  if (userUpdateErr || !updatedUserRow) {
    res.status(500).json({
      error: userUpdateErr?.message || 'Failed to upgrade user entitlement',
    });
    return;
  }

  const nowIso = new Date().toISOString();
  const baseNote = `[Google Play] ${tier.label} | ${productId} | USD $${tier.amountUsd}`;

  let insertedOrder: DbOrderRow | null = null;
  let orderErr: { code?: string; message?: string } | null = null;

  const primaryInsert = await supabase
    .from('kine_orders')
    .insert({
      out_trade_no: outTradeNo,
      user_id: user.id,
      user_email: user.email,
      user_nickname: user.nickname,
      plan: tier.plan,
      amount_rmb: amountRmb,
      currency: 'USD',
      payment_method: 'google_play',
      status: 'paid',
      referral_code: referralCode,
      commission_rmb: commissionRmb,
      note: baseNote,
      paid_at: nowIso,
    })
    .select('*')
    .single<DbOrderRow>();

  insertedOrder = primaryInsert.data;
  orderErr = primaryInsert.error;

  if (orderErr && isPaymentMethodConstraintError(orderErr)) {
    const fallbackInsert = await supabase
      .from('kine_orders')
      .insert({
        out_trade_no: outTradeNo,
        user_id: user.id,
        user_email: user.email,
        user_nickname: user.nickname,
        plan: tier.plan,
        amount_rmb: amountRmb,
        currency: 'USD',
        payment_method: 'stripe',
        status: 'paid',
        referral_code: referralCode,
        commission_rmb: commissionRmb,
        note: baseNote,
        paid_at: nowIso,
      })
      .select('*')
      .single<DbOrderRow>();
    insertedOrder = fallbackInsert.data;
    orderErr = fallbackInsert.error;
  }

  await sendPaidNotification({
    provider: 'google_play',
    outTradeNo,
    userEmail: user.email,
    plan: nextPlan,
    productId,
    amountUsd: tier.amountUsd,
    referralCode,
  });

  if (orderErr || !insertedOrder) {
    res.status(200).json({
      ok: true,
      user: mapUserRow(updatedUserRow),
      warning: orderErr?.message,
    });
    return;
  }

  res.status(200).json({
    ok: true,
    user: mapUserRow(updatedUserRow),
    order: mapOrderRow(insertedOrder),
  });
}
