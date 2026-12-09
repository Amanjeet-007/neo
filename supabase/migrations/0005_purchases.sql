-- ════════════════════════════════════════════════════════════
-- Premium purchases (Razorpay). One row per checkout.
-- Run in the Supabase SQL editor, in the dev AND prod projects,
-- after 0001_init.sql.
-- ════════════════════════════════════════════════════════════

create table if not exists purchases (
  id                   uuid primary key default gen_random_uuid(),
  user_id              text not null,                          -- Clerk user id
  plan                 text not null check (plan in ('year', 'lifetime')),
  amount_paise         integer not null check (amount_paise > 0),
  currency             text not null default 'INR',
  status               text not null default 'created' check (status in ('created', 'paid')),
  razorpay_order_id    text not null unique,
  razorpay_payment_id  text unique,
  created_at           timestamptz not null default now(),
  paid_at              timestamptz,
  expires_at           timestamptz                             -- null = never expires (lifetime)
);

create index if not exists purchases_user_status_idx on purchases (user_id, status);

-- RLS on with NO policies: the publishable key cannot read or write this table.
-- Only the server (secret key) creates and reads purchases: checkout actions and the Razorpay webhook.
alter table purchases enable row level security;
