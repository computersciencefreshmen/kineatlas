import type { VercelRequest, VercelResponse } from '@vercel/node';
import type { PlanTier, UserRole } from '../../src/types/auth.js';
import {
  hashPassword,
  issueTrackedSession,
  parseAdminInviteCodes,
} from '../_lib/auth.js';
import { applyCors } from '../_lib/cors.js';
import {
  getSupabase,
  isSupabaseConfigured,
  mapUserRow,
  parseJsonBody,
  sendDemoFallback,
  type DbUserRow,
} from '../_lib/db.js';

interface RegisterBody {
  email?: string;
  password?: string;
  nickname?: string;
  referralCode?: string;
  adminInviteCode?: string;
}

const REFERRAL_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generateReferralCode(prefix = 'KA'): string {
  let suffix = '';
  for (let i = 0; i < 6; i += 1) {
    suffix += REFERRAL_ALPHABET[Math.floor(Math.random() * REFERRAL_ALPHABET.length)];
  }
  return `${prefix}-${suffix}`;
}

async function ensureUniqueReferralCode(preferred?: string): Promise<string> {
  const supabase = getSupabase();

  if (preferred) {
    const { data } = await supabase
      .from('kine_users')
      .select('id')
      .eq('referral_code', preferred)
      .maybeSingle();
    if (!data) return preferred;
  }

  for (let attempt = 0; attempt < 8; attempt += 1) {
    const candidate = preferred
      ? `${preferred}-${generateReferralCode('').slice(1, 5)}`
      : generateReferralCode('KA');
    const { data } = await supabase
      .from('kine_users')
      .select('id')
      .eq('referral_code', candidate)
      .maybeSingle();
    if (!data) return candidate;
  }

  return `${preferred || 'KA'}-${Date.now().toString(36).toUpperCase()}`;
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

  if (!isSupabaseConfigured()) {
    sendDemoFallback(res);
    return;
  }

  const body = parseJsonBody<RegisterBody>(req);
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  const rawNickname = typeof body.nickname === 'string' ? body.nickname.trim() : '';
  const referredBy =
    typeof body.referralCode === 'string' && body.referralCode.trim()
      ? body.referralCode.trim()
      : null;
  const adminInviteCode =
    typeof body.adminInviteCode === 'string' && body.adminInviteCode.trim()
      ? body.adminInviteCode.trim().toUpperCase()
      : '';

  if (!email || !email.includes('@')) {
    res.status(400).json({ error: 'Valid email is required' });
    return;
  }
  if (!password || password.length < 6) {
    res.status(400).json({ error: 'Password must be at least 6 characters' });
    return;
  }

  const nickname = rawNickname || email.split('@')[0] || 'User';
  const supabase = getSupabase();

  const { data: existingUser } = await supabase
    .from('kine_users')
    .select('id')
    .eq('email', email)
    .maybeSingle();

  if (existingUser) {
    res.status(409).json({ error: 'Email already registered' });
    return;
  }

  let role: UserRole = 'user';
  let plan: PlanTier = 'pro';
  let planExpiresAt: string | null = new Date(
    Date.now() + 3 * 24 * 60 * 60 * 1000
  ).toISOString();
  let preferredReferral: string | undefined;

  if (adminInviteCode) {
    const invites = parseAdminInviteCodes();
    const matched = invites.get(adminInviteCode);
    if (!matched) {
      res.status(400).json({ error: 'Invalid admin invite code' });
      return;
    }
    role = matched.role;
    plan = 'pro';
    planExpiresAt = null;
    preferredReferral = matched.referralCode;
  }

  const referralCode = await ensureUniqueReferralCode(preferredReferral);
  const passwordHash = hashPassword(password);

  const { data: inserted, error } = await supabase
    .from('kine_users')
    .insert({
      email,
      password_hash: passwordHash,
      nickname,
      role,
      plan,
      plan_expires_at: planExpiresAt,
      referred_by: referredBy,
      referral_code: referralCode,
    })
    .select(
      'id, email, nickname, role, plan, plan_expires_at, referred_by, referral_code, created_at'
    )
    .single<DbUserRow>();

  if (error || !inserted) {
    if (error?.code === '23505') {
      res.status(409).json({ error: 'Email already registered' });
      return;
    }
    res.status(500).json({ error: error?.message || 'Failed to create account' });
    return;
  }

  // Viral student growth loop: award referrer +3 days Pro trial (capped at 14 days total)
  if (referredBy) {
    const { data: referrer } = await supabase
      .from('kine_users')
      .select('id, plan, plan_expires_at')
      .ilike('referral_code', referredBy)
      .maybeSingle<Pick<DbUserRow, 'id' | 'plan' | 'plan_expires_at'>>();

    if (
      referrer &&
      referrer.id !== inserted.id &&
      (referrer.plan === 'free' || referrer.plan_expires_at !== null)
    ) {
      const nowMs = Date.now();
      const maxCapMs = nowMs + 14 * 86_400_000;
      const currentMs = referrer.plan_expires_at
        ? new Date(referrer.plan_expires_at).getTime()
        : 0;
      const baseMs = Math.max(nowMs, Number.isFinite(currentMs) ? currentMs : 0);
      const nextMs = Math.min(maxCapMs, baseMs + 3 * 86_400_000);
      await supabase
        .from('kine_users')
        .update({
          plan: 'pro',
          plan_expires_at: new Date(nextMs).toISOString(),
        })
        .eq('id', referrer.id);
    }
  }

  const user = mapUserRow(inserted);
  const token = await issueTrackedSession(user, res);

  res.status(201).json({ user, token });
}
