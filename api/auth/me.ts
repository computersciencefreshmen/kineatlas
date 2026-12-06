import type { VercelRequest, VercelResponse } from '@vercel/node';
import { clearSessionCookie, getSessionState } from '../_lib/auth.js';
import { isSupabaseConfigured, sendDemoFallback } from '../_lib/db.js';

export default async function handler(
  req: VercelRequest,
  res: VercelResponse
): Promise<void> {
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

  res.status(200).json({ user, kickedOut });
}
