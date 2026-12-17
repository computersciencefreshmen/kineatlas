-- AnatoFlow (anatoflow.com) Supabase PostgreSQL Schema
-- Run this script in the Supabase SQL Editor.

create extension if not exists pgcrypto;

-- 1. Users table
create table if not exists kine_users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  password_hash text not null,
  nickname text not null,
  role text not null default 'user' check (role in ('user', 'partner', 'admin', 'super_admin')),
  plan text not null default 'free' check (plan in ('free', 'pro', 'creator')),
  plan_expires_at timestamptz,
  referred_by text,
  referral_code text not null unique,
  active_sessions jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_kine_users_email on kine_users (email);
create index if not exists idx_kine_users_referral_code on kine_users (referral_code);
create index if not exists idx_kine_users_referred_by on kine_users (referred_by);

-- 2. Redemption & discount codes table
create table if not exists kine_redemption_codes (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  code_type text not null check (code_type in ('activate', 'discount')),
  plan text not null default 'pro' check (plan in ('free', 'pro', 'creator')),
  duration_days integer,
  discount_rmb integer not null default 0,
  max_uses integer not null default 1 check (max_uses > 0),
  used_count integer not null default 0 check (used_count >= 0),
  channel_tag text not null default '',
  created_by text not null default 'system',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_kine_redemption_codes_code on kine_redemption_codes (code);
create index if not exists idx_kine_redemption_codes_active on kine_redemption_codes (is_active);

-- 3. Code redemptions (per-user activation tracking)
create table if not exists kine_code_redemptions (
  id uuid primary key default gen_random_uuid(),
  code_id uuid not null references kine_redemption_codes (id) on delete cascade,
  user_id uuid not null references kine_users (id) on delete cascade,
  redeemed_at timestamptz not null default now(),
  unique (code_id, user_id)
);

create index if not exists idx_kine_code_redemptions_user_id on kine_code_redemptions (user_id);
create index if not exists idx_kine_code_redemptions_code_id on kine_code_redemptions (code_id);

-- 4. Orders table
create table if not exists kine_orders (
  id uuid primary key default gen_random_uuid(),
  out_trade_no text not null unique,
  user_id uuid not null references kine_users (id) on delete cascade,
  user_email text not null,
  user_nickname text not null,
  plan text not null check (plan in ('free', 'pro', 'creator')),
  amount_rmb integer not null default 0,
  currency text not null default 'CNY' check (currency in ('CNY', 'USD')),
  payment_method text not null check (payment_method in ('redeem_code', 'wechat_manual', 'afdian', 'ltzf', 'stripe', 'creem', 'google_play')),
  status text not null default 'pending' check (status in ('pending', 'paid', 'rejected', 'refunded')),
  referral_code text,
  commission_rmb integer not null default 0,
  note text not null default '',
  created_at timestamptz not null default now(),
  paid_at timestamptz
);

create index if not exists idx_kine_orders_user_id on kine_orders (user_id);
create index if not exists idx_kine_orders_status on kine_orders (status);
create index if not exists idx_kine_orders_referral_code on kine_orders (referral_code);
create index if not exists idx_kine_orders_out_trade_no on kine_orders (out_trade_no);

-- 5. Seed initial promo & trial codes
insert into kine_redemption_codes (
  code,
  code_type,
  plan,
  duration_days,
  discount_rmb,
  max_uses,
  used_count,
  channel_tag,
  created_by,
  is_active
)
values
  (
    'BSU2026',
    'discount',
    'pro',
    null,
    30,
    500,
    0,
    'bsu-fjh',
    'system',
    true
  ),
  (
    'BSU-TRY7-2026',
    'activate',
    'pro',
    7,
    0,
    100,
    0,
    'bsu-fjh',
    'system',
    true
  )
on conflict (code) do nothing;

-- Idempotent migration for existing deployments (Single-Device Anti-Sharing Session Lock)
alter table kine_users add column if not exists active_sessions jsonb not null default '[]'::jsonb;

-- Idempotent migration for existing deployments (Creem.io + Google Play Billing payment methods)
alter table kine_orders drop constraint if exists kine_orders_payment_method_check;
alter table kine_orders add constraint kine_orders_payment_method_check
  check (payment_method in ('redeem_code', 'wechat_manual', 'afdian', 'ltzf', 'stripe', 'creem', 'google_play'));
