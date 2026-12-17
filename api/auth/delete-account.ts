import type { VercelRequest, VercelResponse } from '@vercel/node';
import { clearSessionCookie, requireAuth, verifyPassword } from '../_lib/auth.js';
import { applyCors } from '../_lib/cors.js';
import { getSupabase, parseJsonBody, type DbUserRow } from '../_lib/db.js';

interface DeleteAccountBody {
  password?: string;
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

  const body = parseJsonBody<DeleteAccountBody>(req);
  const password = typeof body.password === 'string' ? body.password : '';
  if (!password) {
    res.status(400).json({ error: 'Password confirmation is required' });
    return;
  }

  const supabase = getSupabase();
  const { data: row, error: fetchErr } = await supabase
    .from('kine_users')
    .select('id, password_hash')
    .eq('id', user.id)
    .maybeSingle<Pick<DbUserRow, 'id' | 'password_hash'>>();

  if (fetchErr || !row || !row.password_hash) {
    res.status(404).json({ error: 'Account not found' });
    return;
  }

  if (!verifyPassword(password, row.password_hash)) {
    res.status(401).json({ error: 'Incorrect password' });
    return;
  }

  const { error: deleteErr } = await supabase
    .from('kine_users')
    .delete()
    .eq('id', user.id);

  if (deleteErr) {
    res.status(500).json({ error: deleteErr.message });
    return;
  }

  clearSessionCookie(res);
  res.status(200).json({ ok: true });
}
