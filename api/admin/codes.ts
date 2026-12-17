import type { VercelRequest, VercelResponse } from '@vercel/node';
import type { PlanTier } from '../../src/types/auth.js';
import { requireAdmin } from '../_lib/auth.js';
import { applyCors } from '../_lib/cors.js';
import {
  getSupabase,
  mapCodeRow,
  parseJsonBody,
  type DbRedemptionCodeRow,
} from '../_lib/db.js';

interface CreateCodesBody {
  prefix?: string;
  count?: number;
  codeType?: 'activate' | 'discount';
  plan?: PlanTier;
  durationDays?: number | null;
  discountRmb?: number;
  maxUses?: number;
  channelTag?: string;
}

interface PatchCodeBody {
  codeId?: string;
  isActive?: boolean;
}

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const VALID_PLANS: PlanTier[] = ['free', 'pro', 'creator'];

function randomSegment(length = 6): string {
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  }
  return out;
}

export default async function handler(
  req: VercelRequest,
  res: VercelResponse
): Promise<void> {
  if (applyCors(req, res)) return;
  const admin = await requireAdmin(req, res);
  if (!admin) return;

  const supabase = getSupabase();

  if (req.method === 'GET') {
    const { data, error } = await supabase
      .from('kine_redemption_codes')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(500);

    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }

    const rows = (data || []) as DbRedemptionCodeRow[];
    res.status(200).json({ codes: rows.map(mapCodeRow) });
    return;
  }

  if (req.method === 'POST') {
    const body = parseJsonBody<CreateCodesBody>(req);
    const codeType = body.codeType === 'discount' ? 'discount' : 'activate';
    const plan: PlanTier =
      body.plan && VALID_PLANS.includes(body.plan) ? body.plan : 'pro';

    const rawPrefix = typeof body.prefix === 'string' ? body.prefix.trim().toUpperCase() : '';
    const cleanPrefix = rawPrefix.replace(/[^A-Z0-9-]/g, '') || 'KINE';

    const count = Math.min(100, Math.max(1, Math.floor(Number(body.count) || 1)));
    const maxUses = Math.max(1, Math.floor(Number(body.maxUses) || 1));
    const durationDays =
      codeType === 'activate' && body.durationDays !== null && body.durationDays !== undefined
        ? Math.max(1, Math.floor(Number(body.durationDays)))
        : null;
    const discountRmb =
      codeType === 'discount'
        ? Math.max(0, Math.floor(Number(body.discountRmb) || 0))
        : 0;
    const channelTag =
      typeof body.channelTag === 'string' ? body.channelTag.trim() : '';

    const generated = new Set<string>();
    while (generated.size < count) {
      generated.add(`${cleanPrefix}-${randomSegment(6)}`);
    }

    const rowsToInsert = Array.from(generated).map((code) => ({
      code,
      code_type: codeType,
      plan,
      duration_days: durationDays,
      discount_rmb: discountRmb,
      max_uses: maxUses,
      used_count: 0,
      channel_tag: channelTag,
      created_by: admin.email,
      is_active: true,
    }));

    const { data: inserted, error } = await supabase
      .from('kine_redemption_codes')
      .insert(rowsToInsert)
      .select('*');

    if (error || !inserted) {
      res.status(500).json({ error: error?.message || 'Failed to generate codes' });
      return;
    }

    res.status(201).json({
      codes: (inserted as DbRedemptionCodeRow[]).map(mapCodeRow),
    });
    return;
  }

  if (req.method === 'PATCH') {
    const body = parseJsonBody<PatchCodeBody>(req);
    const codeId = typeof body.codeId === 'string' ? body.codeId.trim() : '';
    if (!codeId || typeof body.isActive !== 'boolean') {
      res.status(400).json({ error: 'codeId and boolean isActive are required' });
      return;
    }

    const { data: updated, error } = await supabase
      .from('kine_redemption_codes')
      .update({ is_active: body.isActive })
      .eq('id', codeId)
      .select('*')
      .maybeSingle<DbRedemptionCodeRow>();

    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }
    if (!updated) {
      res.status(404).json({ error: 'Code not found' });
      return;
    }

    res.status(200).json({ code: mapCodeRow(updated) });
    return;
  }

  res.status(405).json({ error: 'Method not allowed' });
}
