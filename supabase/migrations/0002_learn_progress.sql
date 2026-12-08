-- ════════════════════════════════════════════════════════════
-- Neo Learn: learner progress (lessons, tasks, quizzes, streaks)
-- Run in the Supabase SQL editor, in the dev AND prod projects,
-- after 0001_init.sql.
-- ════════════════════════════════════════════════════════════

-- One row per learner. `data` is the whole progress document
-- (see src/modules/learn/progress/progress-model.ts). The server
-- merges each upload into it, so two devices never erase each other's work.
create table if not exists learn_progress (
  user_id     text primary key,                 -- Clerk user id
  data        jsonb not null default '{}'::jsonb,
  updated_at  timestamptz not null default now(),
  constraint learn_progress_size check (pg_column_size(data) < 1500000)
);

drop trigger if exists learn_progress_updated_at on learn_progress;
create trigger learn_progress_updated_at before update on learn_progress
  for each row execute function set_updated_at();

-- RLS on with NO policies: the publishable key cannot read or write this table.
-- Only server actions (secret key, after the Clerk check) touch it.
alter table learn_progress enable row level security;
