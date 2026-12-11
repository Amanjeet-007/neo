-- ════════════════════════════════════════════════════════════
-- Adds Neo's "half" (6-month) plan, and international pricing for Neo's
-- existing plans (year, half, lifetime). Run in the Supabase SQL editor,
-- in the dev AND prod projects, after 0008_stepstack_sync.sql. Safe to run twice.
-- ════════════════════════════════════════════════════════════

alter table purchases drop constraint if exists purchases_plan_check;
alter table purchases add constraint purchases_plan_check check (
  (product = 'neo' and plan in ('half', 'year', 'lifetime'))
  or (product = 'stepstack' and plan in ('ss_month', 'ss_quarter', 'ss_half', 'ss_year', 'ss_lifetime'))
);
