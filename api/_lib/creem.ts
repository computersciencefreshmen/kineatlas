import { createHmac, timingSafeEqual } from 'node:crypto';
import type { VercelRequest } from '@vercel/node';
import {
  EXAM_SPRINT_PRICING,
  type CreemStatusResponse,
  type PlanTier,
} from '../../src/types/auth.js';

export type CreemTierKey = 'sprint14' | 'pro' | 'creator';

export interface CreemConfig {
  apiKey: string;
  webhookSecret: string;
  products: Record<CreemTierKey, string>;
  testMode: boolean;
  successUrl: string;
}

export function getCreemConfig(): CreemConfig {
  const apiKey = process.env.CREEM_API_KEY?.trim() || '';
  const webhookSecret = process.env.CREEM_WEBHOOK_SECRET?.trim() || '';
  const products: Record<CreemTierKey, string> = {
    sprint14: process.env.CREEM_PRODUCT_SPRINT14?.trim() || '',
    pro: process.env.CREEM_PRODUCT_PRO?.trim() || '',
    creator: process.env.CREEM_PRODUCT_CREATOR?.trim() || '',
  };
  const testMode =
    process.env.CREEM_TEST_MODE?.trim().toLowerCase() === 'true' ||
    apiKey.startsWith('creem_test_');
  const successUrl = process.env.CREEM_SUCCESS_URL?.trim() || '';

  return {
    apiKey,
    webhookSecret,
    products,
    testMode,
    successUrl,
  };
}

export function getCreemPublicStatus(): CreemStatusResponse {
  const cfg = getCreemConfig();
  const plans = {
    sprint14: Boolean(cfg.products.sprint14),
    pro: Boolean(cfg.products.pro),
    creator: Boolean(cfg.products.creator),
  };
  const hasAnyProduct = plans.sprint14 || plans.pro || plans.creator;
  const configured = Boolean(cfg.apiKey) && hasAnyProduct;

  return {
    configured,
    mode: !configured ? 'unconfigured' : cfg.testMode ? 'test' : 'live',
    plans,
  };
}

export function getCreemBaseUrl(apiKey: string): string {
  const isTest =
    process.env.CREEM_TEST_MODE?.trim().toLowerCase() === 'true' ||
    apiKey.trim().startsWith('creem_test_');
  return isTest ? 'https://test-api.creem.io' : 'https://api.creem.io';
}

export function resolveCreemProductId(
  plan: Exclude<PlanTier, 'free'>,
  isSprint14: boolean,
): string | null {
  const cfg = getCreemConfig();
  if (isSprint14) {
    return cfg.products.sprint14 || null;
  }
  if (plan === 'creator') {
    return cfg.products.creator || null;
  }
  return cfg.products.pro || null;
}

export function mapCreemProductToTier(
  product: string | { id?: string | null } | null | undefined,
  metadata?: Record<string, unknown> | null,
): { plan: Exclude<PlanTier, 'free'>; isSprint14: boolean } {
  const cfg = getCreemConfig();
  const productId =
    typeof product === 'string'
      ? product.trim()
      : product && typeof product === 'object' && typeof product.id === 'string'
        ? product.id.trim()
        : '';

  if (productId) {
    if (cfg.products.sprint14 && productId === cfg.products.sprint14) {
      return { plan: 'pro', isSprint14: true };
    }
    if (cfg.products.creator && productId === cfg.products.creator) {
      return { plan: 'creator', isSprint14: false };
    }
    if (cfg.products.pro && productId === cfg.products.pro) {
      return { plan: 'pro', isSprint14: false };
    }
  }

  const metaTier =
    typeof metadata?.tier === 'string' ? metadata.tier.trim().toLowerCase() : '';
  const metaPlan =
    typeof metadata?.plan === 'string' ? metadata.plan.trim().toLowerCase() : '';
  const metaDuration = Number(metadata?.durationDays ?? 0);

  if (
    metaTier === 'sprint14' ||
    (Number.isFinite(metaDuration) &&
      metaDuration === EXAM_SPRINT_PRICING.durationDays)
  ) {
    return { plan: 'pro', isSprint14: true };
  }

  if (metaTier === 'creator' || metaPlan === 'creator') {
    return { plan: 'creator', isSprint14: false };
  }

  return { plan: 'pro', isSprint14: false };
}

export function verifyCreemSignature(
  rawBody: string | Buffer,
  signatureHeader: string | undefined,
  secret: string,
): boolean {
  try {
    if (!secret || !signatureHeader || typeof signatureHeader !== 'string') {
      return false;
    }
    const provided = signatureHeader.trim().toLowerCase();
    if (!provided) {
      return false;
    }

    const expected = createHmac('sha256', secret)
      .update(rawBody)
      .digest('hex')
      .toLowerCase();

    const providedBuf = Buffer.from(provided, 'utf8');
    const expectedBuf = Buffer.from(expected, 'utf8');

    if (providedBuf.length !== expectedBuf.length) {
      return false;
    }

    return timingSafeEqual(providedBuf, expectedBuf);
  } catch {
    return false;
  }
}

export function deriveCreemSuccessUrl(
  req?: Pick<VercelRequest, 'headers'>,
): string {
  const configured = process.env.CREEM_SUCCESS_URL?.trim();
  if (configured) {
    try {
      const parsed = new URL(configured);
      if ((parsed.pathname === '/' || parsed.pathname === '') && !parsed.search) {
        parsed.pathname = '/';
        parsed.search = '?creem_checkout=success';
        return parsed.toString();
      }
      return configured;
    } catch {
      return configured;
    }
  }

  const rawProtoHeader = req?.headers?.['x-forwarded-proto'];
  const rawProto = Array.isArray(rawProtoHeader)
    ? rawProtoHeader[0]
    : rawProtoHeader;
  const protoCandidate = (rawProto || '').split(',')[0].trim().toLowerCase();
  const proto =
    protoCandidate === 'http' || protoCandidate === 'https'
      ? protoCandidate
      : 'https';

  const rawHostHeader =
    req?.headers?.['x-forwarded-host'] || req?.headers?.host;
  const rawHost = Array.isArray(rawHostHeader)
    ? rawHostHeader[0]
    : rawHostHeader;
  const host = (rawHost || '').split(',')[0].trim();

  const origin = host ? `${proto}://${host}` : 'https://anatoflow.com';
  return `${origin}/?creem_checkout=success`;
}

export interface CreateCreemCheckoutParams {
  productId: string;
  outTradeNo: string;
  customerEmail: string;
  customerName?: string;
  successUrl: string;
  metadata: Record<string, string | number | null | undefined>;
  apiKey?: string;
}

export interface CreemCheckoutSessionResult {
  id: string;
  checkoutUrl: string;
  status?: string;
}

export async function createCreemCheckoutSession(
  params: CreateCreemCheckoutParams,
): Promise<CreemCheckoutSessionResult> {
  const apiKey = (params.apiKey ?? getCreemConfig().apiKey).trim();
  if (!apiKey) {
    throw new Error('CREEM_API_KEY is not configured');
  }

  const baseUrl = getCreemBaseUrl(apiKey);
  const cleanMetadata: Record<string, string | number> = {};
  for (const [k, v] of Object.entries(params.metadata)) {
    if (typeof v === 'string' && v.trim()) {
      cleanMetadata[k] = v.trim();
    } else if (typeof v === 'number' && Number.isFinite(v)) {
      cleanMetadata[k] = v;
    }
  }

  const payload = {
    product_id: params.productId,
    request_id: params.outTradeNo,
    units: 1,
    customer: {
      email: params.customerEmail,
      ...(params.customerName?.trim()
        ? { name: params.customerName.trim() }
        : {}),
    },
    success_url: params.successUrl,
    metadata: cleanMetadata,
  };

  let res: Response;
  try {
    res = await fetch(`${baseUrl}/v1/checkouts`, {
      method: 'POST',
      headers: {
        'x-api-key': apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(8000),
    });
  } catch (err) {
    const reason =
      err instanceof Error ? err.message : 'Network error calling Creem API';
    throw new Error(`Creem checkout request failed: ${reason}`);
  }

  const rawText = await res.text();
  let json: Record<string, unknown> | null = null;
  try {
    json = rawText ? (JSON.parse(rawText) as Record<string, unknown>) : null;
  } catch {
    json = null;
  }

  if (!res.ok) {
    const apiMessage =
      (typeof json?.message === 'string' && json.message) ||
      (typeof json?.error === 'string' && json.error) ||
      (Array.isArray(json?.message) && json.message.join(', ')) ||
      `HTTP ${res.status}`;
    throw new Error(`Creem API error (${res.status}): ${apiMessage}`);
  }

  const checkoutUrl =
    typeof json?.checkout_url === 'string' ? json.checkout_url.trim() : '';
  const id = typeof json?.id === 'string' ? json.id.trim() : '';
  const status = typeof json?.status === 'string' ? json.status.trim() : undefined;

  if (!checkoutUrl) {
    throw new Error('Creem API response missing checkout_url');
  }

  return { id, checkoutUrl, status };
}
