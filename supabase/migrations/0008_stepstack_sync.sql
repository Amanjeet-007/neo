-- ════════════════════════════════════════════════════════════
-- StepStack sync: a person's roadmaps, notes, tasks, flashcards, focus log, streak and settings,
-- kept on Neo so every browser where they log in to Neo gets the same data.
-- Run in the Supabase SQL editor, in the dev AND prod projects, after 0007_stepstack.sql. Safe to run twice.
-- ════════════════════════════════════════════════════════════

-- One row per roadmap. `updated_at` is the extension's own clock (ms): the newer edit wins.
-- A deleted roadmap stays as a row with deleted = true (and empty data), so the delete reaches every browser.
create table if not exists stepstack_roadmaps (
  user_id     text not null,                   -- Clerk user id
  id          text not null,                   -- the extension's roadmap id
  data        jsonb not null default '{}'::jsonb,
  updated_at  bigint not null default 0,
  deleted     boolean not null default false,
  primary key (user_id, id)
);

-- Everything else, as one document per person: notes, tasks, flashcards, focus log, streak log, goals, bin,
-- and the ids of deleted notes, tasks and cards. `version` goes up by one on every write, so two browsers
-- syncing at the same moment cannot overwrite each other: the second one is told to merge again.
create table if not exists stepstack_state (
  user_id     text primary key,
  data        jsonb not null default '{}'::jsonb,
  version     integer not null default 1,
  updated_at  timestamptz not null default now()
);

-- RLS on with NO policies: only the server (secret key) reads and writes these tables.
alter table stepstack_roadmaps enable row level security;
alter table stepstack_state enable row level security;
