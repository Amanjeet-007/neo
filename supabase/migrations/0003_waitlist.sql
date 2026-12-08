-- ════════════════════════════════════════════════════════════
-- "Notify me" list for the planned Pro pack.
-- Run in the Supabase SQL editor, in the dev AND prod projects.
-- ════════════════════════════════════════════════════════════

create table if not exists waitlist (
  email       text primary key,
  source      text not null default 'learn',     -- page the person signed up on
  created_at  timestamptz not null default now(),
  constraint waitlist_email_length check (char_length(email) <= 254)
);

-- RLS on with NO policies: the publishable key cannot read or write this table.
-- Only the server action (secret key) adds rows. Read them in the Supabase table editor.
alter table waitlist enable row level security;
