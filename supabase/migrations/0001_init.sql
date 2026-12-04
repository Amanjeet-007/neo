-- ════════════════════════════════════════════════════════════
-- Neo — projects showcase + community chat + (future) plans
-- Run in Supabase SQL editor (dev project AND prod project)
-- ════════════════════════════════════════════════════════════

create extension if not exists pgcrypto;

-- ── Enums ───────────────────────────────────────────────────
do $$ begin
  create type project_kind as enum ('web', 'mobile', 'extension', 'desktop', 'api', 'other');
exception when duplicate_object then null; end $$;

do $$ begin
  create type project_status as enum ('live', 'beta', 'in_development', 'archived');
exception when duplicate_object then null; end $$;

-- ── updated_at helper ───────────────────────────────────────
create or replace function set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ── Projects ────────────────────────────────────────────────
create table if not exists projects (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name          text not null,
  tagline       text not null default '',
  description   text not null default '',
  kind          project_kind   not null default 'web',
  status        project_status not null default 'live',
  logo_image    text,
  cover_image   text,
  gallery       jsonb not null default '[]'::jsonb,  -- [{ url, caption }]
  links         jsonb not null default '[]'::jsonb,  -- [{ label, url, type }]
  features      jsonb not null default '[]'::jsonb,  -- [{ title, description }]
  how_to_use    jsonb not null default '[]'::jsonb,  -- [{ title, body, image }]
  tech_stack    text[] not null default '{}',
  is_featured   boolean not null default false,
  is_published  boolean not null default false,
  sort_order    int not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index if not exists projects_published_idx on projects (is_published, sort_order);

drop trigger if exists projects_updated_at on projects;
create trigger projects_updated_at before update on projects
  for each row execute function set_updated_at();

-- ── Community chat (one global room) ────────────────────────
create table if not exists chat_messages (
  id          uuid primary key default gen_random_uuid(),
  user_id     text not null,                 -- Clerk user id
  user_name   text not null,
  user_image  text,
  content     text not null check (char_length(content) between 1 and 2000),
  mentions    uuid[] not null default '{}',  -- project ids mentioned with @slug
  reply_to    uuid references chat_messages(id) on delete set null,
  is_pinned   boolean not null default false,
  created_at  timestamptz not null default now()
);

create index if not exists chat_messages_created_idx on chat_messages (created_at desc);
create index if not exists chat_messages_mentions_idx on chat_messages using gin (mentions);
create index if not exists chat_messages_user_idx on chat_messages (user_id, created_at desc);

-- ── Plans (future: /projects/[slug]/plans → Pro) ────────────
create table if not exists project_plans (
  id            uuid primary key default gen_random_uuid(),
  project_id    uuid not null references projects(id) on delete cascade,
  name          text not null,
  description   text not null default '',
  price_amount  int  not null default 0,            -- smallest unit (paise)
  currency      text not null default 'INR',
  billing       text not null default 'month' check (billing in ('one_time', 'month', 'year')),
  features      text[] not null default '{}',
  is_highlighted boolean not null default false,
  is_active     boolean not null default false,
  sort_order    int not null default 0,
  created_at    timestamptz not null default now()
);

create index if not exists project_plans_project_idx on project_plans (project_id, sort_order);

-- ── Row Level Security ──────────────────────────────────────
-- Public (publishable key) can only READ. All writes go through
-- server actions using the secret key after Clerk checks.
alter table projects      enable row level security;
alter table chat_messages enable row level security;
alter table project_plans enable row level security;

drop policy if exists "public read published projects" on projects;
create policy "public read published projects" on projects
  for select using (is_published = true);

drop policy if exists "public read chat" on chat_messages;
create policy "public read chat" on chat_messages
  for select using (true);

drop policy if exists "public read active plans" on project_plans;
create policy "public read active plans" on project_plans
  for select using (is_active = true);

-- ── Realtime for the chat room ──────────────────────────────
do $$ begin
  alter publication supabase_realtime add table chat_messages;
exception when duplicate_object then null; end $$;

-- ── Storage bucket for project images ───────────────────────
insert into storage.buckets (id, name, public)
values ('project-media', 'project-media', true)
on conflict (id) do nothing;
