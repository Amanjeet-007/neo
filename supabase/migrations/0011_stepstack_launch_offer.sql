-- ════════════════════════════════════════════════════════════
-- StepStack launch offer: free Premium for the first N people who log in with Neo.
-- Run in the Supabase SQL editor, in the dev AND prod projects,
-- after 0010_stepstack_feedback.sql. Safe to run twice.
-- ════════════════════════════════════════════════════════════

-- When this person's free Premium ends. null = they did not get the offer.
alter table stepstack_accounts add column if not exists launch_until timestamptz;

-- Hands out one spot, never past p_limit, even when many people connect at the same moment
-- (the advisory lock makes the count-then-write one step). Returns true when this person
-- has the offer (now or from before), false when the spots are gone.
create or replace function claim_stepstack_launch_offer(p_user text, p_limit int, p_until timestamptz)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  taken int;
begin
  perform pg_advisory_xact_lock(hashtext('stepstack_launch_offer'));

  if exists (select 1 from stepstack_accounts where user_id = p_user and launch_until is not null) then
    return true;
  end if;

  select count(*) into taken from stepstack_accounts where launch_until is not null;
  if taken >= p_limit then
    return false;
  end if;

  update stepstack_accounts set launch_until = p_until where user_id = p_user;
  return found;
end;
$$;

-- Only the server (secret key) may call it.
revoke all on function claim_stepstack_launch_offer(text, int, timestamptz) from public, anon, authenticated;
