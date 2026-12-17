import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { isAdminUser, type UserProfile, type UserRole } from '../../src/types/auth.js';
import {
  getSupabase,
  isSupabaseConfigured,
  mapUserRow,
  sendDemoFallback,
  type DbUserRow,
} from './db.js';

export const SESSION_COOKIE_NAME = 'anatoflow_session';
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 days
const DEFAULT_ADMIN_INVITE_CODES =
  'ANATOFLOW-FOUNDER-ADMIN:super_admin:founder,KINE-FOUNDER-ADMIN:super_admin:founder,BSU-FANJUNHUA-ADMIN:admin:bsu-fjh';

export interface SessionPayload {
  sub: string;
  email: string;
  role: UserRole;
  sid?: string;
}

export function getMaxConcurrentSessions(
  user: Pick<UserProfile, 'role' | 'plan'>
): number {
  if (user.role === 'admin' || user.role === 'super_admin') {
    return Number.POSITIVE_INFINITY;
  }
  if (user.plan === 'creator') return 2;
  return 1;
}

export interface AdminInviteConfig {
  code: string;
  role: Extract<UserRole, 'admin' | 'super_admin'>;
  referralCode: string;
}

const USER_PUBLIC_COLUMNS =
  'id, email, nickname, role, plan, plan_expires_at, referred_by, referral_code, created_at';

function getJwtSecret(): string {
  return (
    process.env.JWT_SECRET?.trim() ||
    'anatoflow-dev-jwt-secret-change-in-production'
  );
}

export function hashPassword(password: string): string {
  return bcrypt.hashSync(password, 10);
}

export function verifyPassword(password: string, hash: string): boolean {
  return bcrypt.compareSync(password, hash);
}

export function signSessionToken(
  user: Pick<UserProfile, 'id' | 'email' | 'role'>,
  sid?: string
): string {
  const payload: SessionPayload = {
    sub: user.id,
    email: user.email,
    role: user.role,
    ...(sid ? { sid } : {}),
  };
  return jwt.sign(payload, getJwtSecret(), {
    expiresIn: SESSION_MAX_AGE_SECONDS,
  });
}

export function verifySessionToken(token: string): SessionPayload | null {
  try {
    const decoded = jwt.verify(token, getJwtSecret());
    if (typeof decoded === 'string' || !decoded || typeof decoded.sub !== 'string') {
      return null;
    }
    return {
      sub: decoded.sub,
      email: typeof decoded.email === 'string' ? decoded.email : '',
      role: (decoded.role as UserRole) || 'user',
      sid: typeof decoded.sid === 'string' ? decoded.sid : undefined,
    };
  } catch {
    return null;
  }
}

export function parseCookies(req: VercelRequest): Record<string, string> {
  const result: Record<string, string> = {};
  const header = req.headers.cookie;
  if (header && typeof header === 'string') {
    for (const part of header.split(';')) {
      const idx = part.indexOf('=');
      if (idx === -1) continue;
      const key = part.slice(0, idx).trim();
      const val = part.slice(idx + 1).trim();
      if (!key) continue;
      try {
        result[key] = decodeURIComponent(val);
      } catch {
        result[key] = val;
      }
    }
  } else if (req.cookies && typeof req.cookies === 'object') {
    for (const [k, v] of Object.entries(req.cookies)) {
      if (typeof v === 'string') {
        result[k] = v;
      }
    }
  }
  return result;
}

function isSecureCookieEnv(): boolean {
  return process.env.NODE_ENV === 'production' || process.env.VERCEL === '1';
}

export function setSessionCookie(res: VercelResponse, token: string): void {
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'HttpOnly',
    'SameSite=Lax',
    'Path=/',
    `Max-Age=${SESSION_MAX_AGE_SECONDS}`,
  ];
  if (isSecureCookieEnv()) {
    parts.push('Secure');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

export function clearSessionCookie(res: VercelResponse): void {
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    'HttpOnly',
    'SameSite=Lax',
    'Path=/',
    'Max-Age=0',
  ];
  if (isSecureCookieEnv()) {
    parts.push('Secure');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

export async function issueTrackedSession(
  user: UserProfile,
  res: VercelResponse
): Promise<string> {
  const sid = randomUUID();
  const token = signSessionToken(user, sid);
  setSessionCookie(res, token);

  const limit = getMaxConcurrentSessions(user);
  if (!Number.isFinite(limit) || !isSupabaseConfigured()) {
    return token;
  }

  try {
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from('kine_users')
      .select('active_sessions')
      .eq('id', user.id)
      .maybeSingle<{ active_sessions?: unknown }>();

    if (error) {
      // Gracefully ignore if active_sessions migration has not been run yet
      return token;
    }

    const existing = Array.isArray(data?.active_sessions)
      ? data.active_sessions.filter((item): item is string => typeof item === 'string')
      : [];
    const nextSessions = [...existing, sid].slice(-limit);

    await supabase
      .from('kine_users')
      .update({ active_sessions: nextSessions })
      .eq('id', user.id);
  } catch {
    // Do not block sign-in if session column migration is pending
  }

  return token;
}

function extractBearerToken(req: VercelRequest): string | null {
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string') {
    const match = authHeader.match(/^Bearer\s+(.+)$/i);
    if (match && match[1]?.trim()) {
      return match[1].trim();
    }
  }
  return null;
}

export async function getSessionState(
  req: VercelRequest
): Promise<{ user: UserProfile | null; kickedOut: boolean }> {
  if (!isSupabaseConfigured()) {
    return { user: null, kickedOut: false };
  }
  const cookies = parseCookies(req);
  const token = extractBearerToken(req) || cookies[SESSION_COOKIE_NAME];
  if (!token) {
    return { user: null, kickedOut: false };
  }
  const payload = verifySessionToken(token);
  if (!payload) {
    return { user: null, kickedOut: false };
  }

  const supabase = getSupabase();
  const { data, error } = await supabase
    .from('kine_users')
    .select(USER_PUBLIC_COLUMNS)
    .eq('id', payload.sub)
    .maybeSingle<DbUserRow>();

  if (error || !data) {
    return { user: null, kickedOut: false };
  }

  const user = mapUserRow(data);
  const limit = getMaxConcurrentSessions(user);

  if (Number.isFinite(limit) && payload.sid) {
    try {
      const { data: sessionRow, error: sessionErr } = await supabase
        .from('kine_users')
        .select('active_sessions')
        .eq('id', user.id)
        .maybeSingle<{ active_sessions?: unknown }>();

      if (!sessionErr && sessionRow && Array.isArray(sessionRow.active_sessions)) {
        const activeList = sessionRow.active_sessions.filter(
          (item): item is string => typeof item === 'string'
        );
        if (activeList.length > 0 && !activeList.includes(payload.sid)) {
          return { user: null, kickedOut: true };
        }
      }
    } catch {
      // Gracefully skip check if active_sessions column is missing
    }
  }

  return { user, kickedOut: false };
}

export async function getSessionUser(req: VercelRequest): Promise<UserProfile | null> {
  const { user } = await getSessionState(req);
  return user;
}

export async function requireAuth(
  req: VercelRequest,
  res: VercelResponse
): Promise<UserProfile | null> {
  if (!isSupabaseConfigured()) {
    sendDemoFallback(res);
    return null;
  }
  const user = await getSessionUser(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required' });
    return null;
  }
  return user;
}

export async function requireAdmin(
  req: VercelRequest,
  res: VercelResponse
): Promise<UserProfile | null> {
  const user = await requireAuth(req, res);
  if (!user) {
    return null;
  }
  if (!isAdminUser(user)) {
    res.status(403).json({ error: 'Admin access required' });
    return null;
  }
  return user;
}

export function parseAdminInviteCodes(): Map<string, AdminInviteConfig> {
  const raw = process.env.ADMIN_INVITE_CODES?.trim() || DEFAULT_ADMIN_INVITE_CODES;
  const map = new Map<string, AdminInviteConfig>();

  for (const entry of raw.split(',')) {
    const trimmed = entry.trim();
    if (!trimmed) continue;
    const [rawCode, rawRole, rawRef] = trimmed.split(':').map((s) => s.trim());
    if (!rawCode) continue;
    const role: Extract<UserRole, 'admin' | 'super_admin'> =
      rawRole === 'super_admin' ? 'super_admin' : 'admin';
    const referralCode = rawRef || rawCode.toLowerCase();
    map.set(rawCode.toUpperCase(), {
      code: rawCode.toUpperCase(),
      role,
      referralCode,
    });
  }

  return map;
}
