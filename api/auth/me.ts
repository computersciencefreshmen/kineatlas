import type { VercelRequest, VercelResponse } from '@vercel/node';
import { clearSessionCookie, getSessionState } from '../_lib/auth.js';
import { applyCors } from '../_lib/cors.js';
import { getSupabase, isSupabaseConfigured, sendDemoFallback } from '../_lib/db.js';

export default async function handler(
  req: VercelRequest,
  res: VercelResponse
): Promise<void> {
  if (applyCors(req, res)) return;
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  if (!isSupabaseConfigured()) {
    sendDemoFallback(res);
    return;
  }

  const { user, kickedOut } = await getSessionState(req);
  if (kickedOut) {
    clearSessionCookie(res);
  }

  if (user) {
    const supabase = getSupabase();
    const { count } = await supabase
      .from('kine_users')
      .select('id', { count: 'exact', head: true })
      .ilike('referred_by', user.referralCode);
    user.invitedCount = count ?? 0;
  }

  res.status(200).json({ user, kickedOut });
}
