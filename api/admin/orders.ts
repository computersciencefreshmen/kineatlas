import type { VercelRequest, VercelResponse } from '@vercel/node';
import { EXAM_SPRINT_PRICING, type OrderStatus, type PlanTier } from '../../src/types/auth.js';
import { requireAdmin } from '../_lib/auth.js';
import { applyCors } from '../_lib/cors.js';
import {
  getSupabase,
  mapOrderRow,
  parseJsonBody,
  type DbOrderRow,
  type DbUserRow,
} from '../_lib/db.js';

interface PatchOrderBody {
  orderId?: string;
  action?: 'approve' | 'reject';
}

const VALID_STATUSES: OrderStatus[] = ['pending', 'paid', 'rejected', 'refunded'];

export default async function handler(
  req: VercelRequest,
  res: VercelResponse
): Promise<void> {
  if (applyCors(req, res)) return;
  const admin = await requireAdmin(req, res);
  if (!admin) return;

  const supabase = getSupabase();

  if (req.method === 'GET') {
    const rawStatus = req.query.status;
    const statusParam = (
      Array.isArray(rawStatus) ? rawStatus[0] : rawStatus || ''
    ).trim() as OrderStatus;

    let query = supabase
      .from('kine_orders')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(500);

    if (statusParam && VALID_STATUSES.includes(statusParam)) {
      query = query.eq('status', statusParam);
    }

    const { data, error } = await query;
    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }

    const rows = (data || []) as DbOrderRow[];
    res.status(200).json({ orders: rows.map(mapOrderRow) });
    return;
  }

  if (req.method === 'PATCH') {
    const body = parseJsonBody<PatchOrderBody>(req);
    const orderId = typeof body.orderId === 'string' ? body.orderId.trim() : '';
    const action = body.action;

    if (!orderId || (action !== 'approve' && action !== 'reject')) {
      res.status(400).json({ error: "orderId and action ('approve' | 'reject') are required" });
      return;
    }

    const { data: orderRow, error: fetchErr } = await supabase
      .from('kine_orders')
      .select('*')
      .eq('id', orderId)
      .maybeSingle<DbOrderRow>();

    if (fetchErr) {
      res.status(500).json({ error: fetchErr.message });
      return;
    }
    if (!orderRow) {
      res.status(404).json({ error: 'Order not found' });
      return;
    }
    if (orderRow.status !== 'pending') {
      res.status(400).json({ error: 'Only pending orders can be processed' });
      return;
    }

    if (action === 'reject') {
      const { data: rejectedOrder, error: rejectErr } = await supabase
        .from('kine_orders')
        .update({ status: 'rejected' })
        .eq('id', orderId)
        .eq('status', 'pending')
        .select('*')
        .maybeSingle<DbOrderRow>();

      if (rejectErr || !rejectedOrder) {
        res.status(500).json({ error: rejectErr?.message || 'Failed to reject order' });
        return;
      }

      res.status(200).json({ order: mapOrderRow(rejectedOrder) });
      return;
    }

    const nowIso = new Date().toISOString();
    const { data: paidOrder, error: approveErr } = await supabase
      .from('kine_orders')
      .update({
        status: 'paid',
        paid_at: nowIso,
      })
      .eq('id', orderId)
      .eq('status', 'pending')
      .select('*')
      .maybeSingle<DbOrderRow>();

    if (approveErr || !paidOrder) {
      res.status(500).json({ error: approveErr?.message || 'Failed to approve order' });
      return;
    }

    const { data: buyer } = await supabase
      .from('kine_users')
      .select('id, plan, plan_expires_at')
      .eq('id', paidOrder.user_id)
      .maybeSingle<Pick<DbUserRow, 'id' | 'plan' | 'plan_expires_at'>>();

    const isSprint14 = (paidOrder.note || '').includes('Sprint14d');
    const alreadyLifetime =
      (buyer?.plan === 'pro' || buyer?.plan === 'creator') &&
      buyer?.plan_expires_at === null;

    const nextPlan: PlanTier =
      buyer?.plan === 'creator' ? 'creator' : paidOrder.plan;

    let nextExpiresAt: string | null = null;
    if (isSprint14 && !alreadyLifetime) {
      const existingMs = buyer?.plan_expires_at
        ? new Date(buyer.plan_expires_at).getTime()
        : 0;
      const baseMs = Math.max(Date.now(), Number.isFinite(existingMs) ? existingMs : 0);
      nextExpiresAt = new Date(
        baseMs + EXAM_SPRINT_PRICING.durationDays * 24 * 60 * 60 * 1000
      ).toISOString();
    }

    const { error: userUpdateErr } = await supabase
      .from('kine_users')
      .update({
        plan: nextPlan,
        plan_expires_at: nextExpiresAt,
      })
      .eq('id', paidOrder.user_id);

    if (userUpdateErr) {
      res.status(500).json({
        error: `Order marked paid, but failed to upgrade user plan: ${userUpdateErr.message}`,
      });
      return;
    }

    res.status(200).json({ order: mapOrderRow(paidOrder) });
    return;
  }

  res.status(405).json({ error: 'Method not allowed' });
}
