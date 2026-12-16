-- ════════════════════════════════════════════════════════════
-- Why people uninstalled StepStack (the form at /stepstack/uninstall).
-- Run in the Supabase SQL editor, in the dev AND prod projects. Safe to run twice.
-- ════════════════════════════════════════════════════════════

create table if not exists stepstack_feedback (
  id                 uuid primary key default gen_random_uuid(),
  reason             text not null,
  comment            text not null default '',
  extension_version  text,
  created_at         timestamptz not null default now(),
  constraint stepstack_feedback_length check (char_length(reason) <= 40 and char_length(comment) <= 1000)
);

create index if not exists stepstack_feedback_created_idx on stepstack_feedback (created_at desc);

-- RLS on with NO policies: only the server (secret key) reads and writes this table.
alter table stepstack_feedback enable row level security;
