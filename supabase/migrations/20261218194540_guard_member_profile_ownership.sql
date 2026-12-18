-- Protect profile creator/owner assignment from unverified member changes.
-- Family-assisted profiles remain available; owner claiming requires trusted approval.

create or replace function private.guard_member_profile_ownership()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $function$
begin
  if not private.is_staff() then
    if tg_op = 'INSERT' then
      if new.profile_owner_id is not null then
        raise exception 'Profile owner assignment requires moderator approval';
      end if;
    else
      if new.created_by is distinct from old.created_by
         or new.profile_owner_id is distinct from old.profile_owner_id then
        raise exception 'Profile creator and owner cannot be changed by members';
      end if;
    end if;
  end if;
  return new;
end;
$function$;

revoke all on function private.guard_member_profile_ownership() from public;

create trigger member_profile_ownership_guard
before insert or update on public.member_profiles
for each row execute function private.guard_member_profile_ownership();

alter policy "Creator can create profile with consent"
on public.member_profiles
with check (
  created_by = (select auth.uid())
  and consent_confirmed_at is not null
  and status = 'pending'
  and (profile_owner_id is null or private.is_staff())
);
