import { EXAM_SPRINT_PRICING, type PlanTier } from '../../src/types/auth.js';
import type { DbUserRow } from './db.js';

export function computeNextEntitlement(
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

export async function sendPaidNotification(
  summary: Record<string, unknown>,
): Promise<void> {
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
