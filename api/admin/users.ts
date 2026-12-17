import type { VercelRequest, VercelResponse } from '@vercel/node';
import type { PlanTier, UserRole } from '../../src/types/auth.js';
import { requireAdmin } from '../_lib/auth.js';
import { applyCors } from '../_lib/cors.js';
import {
  getSupabase,
  mapUserRow,
  parseJsonBody,
  type DbUserRow,
} from '../_lib/db.js';

interface PatchUserBody {
  userId?: string;
  role?: UserRole;
  plan?: PlanTier;
  planExpiresAt?: string | null;
}

const VALID_ROLES: UserRole[] = ['user', 'partner', 'admin', 'super_admin'];
const VALID_PLANS: PlanTier[] = ['free', 'pro', 'creator'];

const USER_PUBLIC_COLUMNS =
  'id, email, nickname, role, plan, plan_expires_at, referred_by, referral_code, created_at';

export default async function handler(
  req: VercelRequest,
  res: VercelResponse
): Promise<void> {
  if (applyCors(req, res)) return;
  const admin = await requireAdmin(req, res);
  if (!admin) return;

  const supabase = getSupabase();

  if (req.method === 'GET') {
    const rawQ = req.query.q;
    const q = (Array.isArray(rawQ) ? rawQ[0] : rawQ || '').trim().toLowerCase();

    const { data, error } = await supabase
      .from('kine_users')
      .select(USER_PUBLIC_COLUMNS)
      .order('created_at', { ascending: false })
      .limit(500);

    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }

    const rows = (data || []) as DbUserRow[];
    const filtered = q
      ? rows.filter(
          (row) =>
            row.email.toLowerCase().includes(q) ||
            row.nickname.toLowerCase().includes(q) ||
            row.referral_code.toLowerCase().includes(q) ||
            (row.referred_by || '').toLowerCase().includes(q)
        )
      : rows;

    res.status(200).json({ users: filtered.map(mapUserRow) });
    return;
  }

  if (req.method === 'PATCH') {
    const body = parseJsonBody<PatchUserBody>(req);
    const userId = typeof body.userId === 'string' ? body.userId.trim() : '';
    if (!userId) {
      res.status(400).json({ error: 'userId is required' });
      return;
    }

    const { data: targetRow, error: fetchErr } = await supabase
      .from('kine_users')
      .select(USER_PUBLIC_COLUMNS)
      .eq('id', userId)
      .maybeSingle<DbUserRow>();

    if (fetchErr) {
      res.status(500).json({ error: fetchErr.message });
      return;
    }
    if (!targetRow) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const updates: Record<string, unknown> = {};

    if (body.role !== undefined) {
      if (!VALID_ROLES.includes(body.role)) {
        res.status(400).json({ error: 'Invalid role' });
        return;
      }
      if (
        admin.role !== 'super_admin' &&
        (body.role === 'super_admin' || targetRow.role === 'super_admin')
      ) {
        res.status(403).json({
          error: 'Only super_admin can assign or modify super_admin role',
        });
        return;
      }
      updates.role = body.role;
    }

    if (body.plan !== undefined) {
      if (!VALID_PLANS.includes(body.plan)) {
        res.status(400).json({ error: 'Invalid plan' });
        return;
      }
      updates.plan = body.plan;
    }

    if (body.planExpiresAt !== undefined) {
      updates.plan_expires_at = body.planExpiresAt || null;
    }

    if (Object.keys(updates).length === 0) {
      res.status(400).json({ error: 'No valid update fields provided' });
      return;
    }

    const { data: updated, error: updateErr } = await supabase
      .from('kine_users')
      .update(updates)
      .eq('id', userId)
      .select(USER_PUBLIC_COLUMNS)
      .single<DbUserRow>();

    if (updateErr || !updated) {
      res.status(500).json({ error: updateErr?.message || 'Failed to update user' });
      return;
    }

    res.status(200).json({ user: mapUserRow(updated) });
    return;
  }

  res.status(405).json({ error: 'Method not allowed' });
}
