-- ════════════════════════════════════════════════════════════
-- StepStack (the Chrome extension) premium, sold and served by Neo.
-- Run in the Supabase SQL editor, in the dev AND prod projects,
-- after 0006_users_and_chat_edit.sql. Safe to run twice.
-- ════════════════════════════════════════════════════════════

-- 1. Which product a purchase is for. Every existing row is a Neo purchase.
--    A StepStack purchase never unlocks Neo courses, and the other way round
--    (except the 30-day StepStack bonus for Neo Lifetime, see stepstack_accounts.bonus_until).
alter table purchases add column if not exists product text not null default 'neo';

alter table purchases drop constraint if exists purchases_product_check;
alter table purchases add constraint purchases_product_check check (product in ('neo', 'stepstack'));

-- StepStack plan ids start with "ss_" so they never clash with Neo's.
alter table purchases drop constraint if exists purchases_plan_check;
alter table purchases add constraint purchases_plan_check check (
  (product = 'neo' and plan in ('year', 'lifetime'))
  or (product = 'stepstack' and plan in ('ss_month', 'ss_quarter', 'ss_half', 'ss_year', 'ss_lifetime'))
);

create index if not exists purchases_user_product_idx on purchases (user_id, product, status);

-- 2. Everyone who connected StepStack to their Neo account.
create table if not exists stepstack_accounts (
  user_id             text primary key,                 -- Clerk user id
  first_connected_at  timestamptz not null default now(),
  last_seen_at        timestamptz not null default now(),
  extension_version   text,
  -- Neo Lifetime includes 30 days of StepStack premium. They start the first time
  -- the extension checks in while the person has Neo Lifetime. null = not started.
  bonus_until         timestamptz,
  -- Small usage numbers the extension reports (roadmaps, steps done, focus minutes...). Shown in Admin.
  stats               jsonb not null default '{}'::jsonb
);

-- 3. One token per connected browser. Only the SHA-256 of the token is kept.
create table if not exists stepstack_tokens (
  id            uuid primary key default gen_random_uuid(),
  user_id       text not null,
  token_hash    text not null unique,
  label         text,                                   -- e.g. "Chrome on Windows"
  created_at    timestamptz not null default now(),
  last_used_at  timestamptz,
  revoked_at    timestamptz
);

create index if not exists stepstack_tokens_user_idx on stepstack_tokens (user_id);

-- 4. One-time codes from the connect page (OAuth-style, with PKCE). They live 5 minutes.
create table if not exists stepstack_connect_codes (
  code_hash       text primary key,
  user_id         text not null,
  code_challenge  text not null,
  redirect_uri    text not null,
  created_at      timestamptz not null default now(),
  expires_at      timestamptz not null,
  used_at         timestamptz
);

-- RLS on with NO policies: only the server (secret key) reads and writes these tables.
alter table stepstack_accounts enable row level security;
alter table stepstack_tokens enable row level security;
alter table stepstack_connect_codes enable row level security;
