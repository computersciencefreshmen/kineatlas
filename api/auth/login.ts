import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
  issueTrackedSession,
  verifyPassword,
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

interface LoginBody {
  email?: string;
  password?: string;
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

  const body = parseJsonBody<LoginBody>(req);
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!email || !password) {
    res.status(400).json({ error: 'Email and password are required' });
    return;
  }

  const supabase = getSupabase();
  const { data: row, error } = await supabase
    .from('kine_users')
    .select(
      'id, email, password_hash, nickname, role, plan, plan_expires_at, referred_by, referral_code, created_at'
    )
    .eq('email', email)
    .maybeSingle<DbUserRow>();

  if (error || !row || !row.password_hash) {
    res.status(401).json({ error: 'Invalid email or password' });
    return;
  }

  if (!verifyPassword(password, row.password_hash)) {
    res.status(401).json({ error: 'Invalid email or password' });
    return;
  }

  const user = mapUserRow(row);
  const token = await issueTrackedSession(user, res);

  res.status(200).json({ user, token });
}
