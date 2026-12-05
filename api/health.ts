import type { VercelRequest, VercelResponse } from '@vercel/node';
import { isSupabaseConfigured } from './_lib/db.js';

export default function handler(req: VercelRequest, res: VercelResponse): void {
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const supabaseConfigured = isSupabaseConfigured();
  res.status(200).json({
    ok: true,
    mode: supabaseConfigured ? 'supabase' : 'demo',
    supabaseConfigured,
  });
}
