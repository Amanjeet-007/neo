-- ════════════════════════════════════════════════════════════
-- People who signed in (name, email) for the admin Users tab,
-- and "edited" messages in the community.
-- Run in the Supabase SQL editor, in the dev AND prod projects,
-- after 0005_purchases.sql.
-- ════════════════════════════════════════════════════════════

create table if not exists app_users (
  id            text primary key,                  -- Clerk user id
  name          text not null,
  email         text,
  image         text,
  is_admin      boolean not null default false,
  joined_at     timestamptz,                       -- when the Clerk account was created
  last_seen_at  timestamptz not null default now(),
  created_at    timestamptz not null default now()
);

create index if not exists app_users_joined_idx on app_users (joined_at desc);

-- RLS on with NO policies: emails are private. Only the server (secret key) reads or writes this table.
-- Premium status is not copied here: it is read from `purchases`, so it can never go out of date.
alter table app_users enable row level security;

-- A message edited by its author shows "(edited)".
alter table chat_messages add column if not exists edited_at timestamptz;
