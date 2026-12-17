-- ════════════════════════════════════════════════════════════
-- StepStack referral: "invite a friend, you both get 30 days of Premium".
-- Run in the Supabase SQL editor, in the dev AND prod projects,
-- after 0011_stepstack_launch_offer.sql. Safe to run twice.
-- ════════════════════════════════════════════════════════════

alter table stepstack_accounts add column if not exists referral_code text;          -- this person's invite code
alter table stepstack_accounts add column if not exists referred_by text;            -- user id of who invited them
alter table stepstack_accounts add column if not exists referral_until timestamptz;  -- free Premium earned by referrals
alter table stepstack_accounts add column if not exists referral_count integer not null default 0; -- friends who joined (rewarded)

create unique index if not exists stepstack_accounts_referral_code_idx
  on stepstack_accounts (referral_code) where referral_code is not null;

-- When someone's referral Premium would end if they get p_days more. It starts from whichever is latest:
-- now, what referrals already gave them, or the end of their launch-offer year (so the days add on top).
-- null = they have lifetime launch Premium, nothing to add.
create or replace function stepstack_referral_until(p_user text, p_days int)
returns timestamptz
language plpgsql
as $$
declare
  acc stepstack_accounts%rowtype;
  base timestamptz;
begin
  select * into acc from stepstack_accounts where user_id = p_user;
  if acc.launch_until is not null and acc.launch_until >= timestamptz '9000-01-01' then
    return null;
  end if;
  base := greatest(now(), coalesce(acc.referral_until, now()));
  if acc.launch_until is not null and acc.launch_until > base then
    base := acc.launch_until;
  end if;
  return base + make_interval(days => p_days);
end;
$$;

-- Redeems an invite code for a person who has just connected StepStack for the first time.
-- Returns 'ok', 'invalid', 'self', 'already' (they used a code before) or 'not_new' (they connected before).
-- The friend always gets the days; the inviter gets them too until they have p_cap friends.
create or replace function redeem_stepstack_referral(p_user text, p_code text, p_days int, p_cap int)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  inviter text;
  me stepstack_accounts%rowtype;
  inviter_count int;
  new_until timestamptz;
begin
  select user_id into inviter from stepstack_accounts where referral_code = p_code;
  if inviter is null then return 'invalid'; end if;
  if inviter = p_user then return 'self'; end if;

  -- Lock both rows (always in the same order) so two redemptions cannot both pass the checks.
  perform 1 from stepstack_accounts where user_id in (p_user, inviter) order by user_id for update;

  select * into me from stepstack_accounts where user_id = p_user;
  if not found then return 'invalid'; end if;
  if me.referred_by is not null then return 'already'; end if;
  if me.first_connected_at < now() - interval '1 day' then return 'not_new'; end if;

  new_until := stepstack_referral_until(p_user, p_days);
  update stepstack_accounts
     set referred_by = inviter,
         referral_until = coalesce(new_until, referral_until)
   where user_id = p_user;

  select referral_count into inviter_count from stepstack_accounts where user_id = inviter;
  if inviter_count < p_cap then
    new_until := stepstack_referral_until(inviter, p_days);
    update stepstack_accounts
       set referral_count = referral_count + 1,
           referral_until = coalesce(new_until, referral_until)
     where user_id = inviter;
  end if;

  return 'ok';
end;
$$;

-- Only the server (secret key) may call these.
revoke all on function stepstack_referral_until(text, int) from public, anon, authenticated;
revoke all on function redeem_stepstack_referral(text, text, int, int) from public, anon, authenticated;
