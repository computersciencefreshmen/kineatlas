import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getSupabase, isSupabaseConfigured } from './_lib/db.js';
import { applyCors } from './_lib/cors.js';

export default async function handler(
  req: VercelRequest,
  res: VercelResponse
): Promise<void> {
  if (applyCors(req, res)) return;
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const supabaseConfigured = isSupabaseConfigured();
  let sessionLockEnabled = false;

  if (supabaseConfigured) {
    try {
      const supabase = getSupabase();
      const { error } = await supabase
        .from('kine_users')
        .select('active_sessions')
        .limit(1);
      sessionLockEnabled = !error;
    } catch {
      sessionLockEnabled = false;
    }
  }

  res.status(200).json({
    ok: true,
    mode: supabaseConfigured ? 'supabase' : 'demo',
    supabaseConfigured,
    sessionLockEnabled,
  });
}
