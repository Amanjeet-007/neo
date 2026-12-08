-- ════════════════════════════════════════════════════════════
-- Site settings changed from the admin panel (currently: the colour theme).
-- Run in the Supabase SQL editor, in the dev AND prod projects.
-- ════════════════════════════════════════════════════════════

create table if not exists site_settings (
  key         text primary key,
  value       text not null,
  updated_at  timestamptz not null default now()
);

drop trigger if exists site_settings_updated_at on site_settings;
create trigger site_settings_updated_at before update on site_settings
  for each row execute function set_updated_at();

-- RLS on with NO policies: only the server (secret key) reads and writes this table.
alter table site_settings enable row level security;
