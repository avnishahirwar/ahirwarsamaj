-- Restore column-level privacy for member profile rows.
-- Earlier migration 202612190002 intentionally removed table-wide SELECT, but
-- 20261219124000 granted it back so contact-request policies could read owner IDs.
-- SECURITY DEFINER helpers keep those policy checks server-side without exposing
-- date_of_birth, consent timestamps, creator IDs or profile-owner IDs to members.

create or replace function private.can_request_contact_profile(p_profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select (select auth.uid()) is not null
    and exists (
      select 1
      from public.member_profiles mp
      where mp.id = p_profile_id
        and mp.status = 'published'
        and not private.has_member_block_between(
          (select auth.uid()),
          coalesce(mp.profile_owner_id, mp.created_by)
        )
    );
$function$;

create or replace function private.can_read_contact_request(
  p_profile_id uuid,
  p_requester_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select (select auth.uid()) is not null
    and exists (
      select 1
      from public.member_profiles mp
      where mp.id = p_profile_id
        and (
          p_requester_id = (select auth.uid())
          or mp.created_by = (select auth.uid())
          or mp.profile_owner_id = (select auth.uid())
        )
        and not private.has_member_block_between(
          p_requester_id,
          coalesce(mp.profile_owner_id, mp.created_by)
        )
    );
$function$;

create or replace function private.can_respond_to_contact_request(
  p_profile_id uuid,
  p_requester_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select (select auth.uid()) is not null
    and exists (
      select 1
      from public.member_profiles mp
      where mp.id = p_profile_id
        and (
          mp.created_by = (select auth.uid())
          or mp.profile_owner_id = (select auth.uid())
        )
        and not private.has_member_block_between(
          p_requester_id,
          coalesce(mp.profile_owner_id, mp.created_by)
        )
    );
$function$;

revoke all on function private.can_request_contact_profile(uuid) from public, anon, authenticated;
revoke all on function private.can_read_contact_request(uuid, uuid) from public, anon, authenticated;
revoke all on function private.can_respond_to_contact_request(uuid, uuid) from public, anon, authenticated;
grant execute on function private.can_request_contact_profile(uuid) to authenticated;
grant execute on function private.can_read_contact_request(uuid, uuid) to authenticated;
grant execute on function private.can_respond_to_contact_request(uuid, uuid) to authenticated;

-- Only return the other participant for accepted requests involving auth.uid().
-- The frontend no longer needs to select created_by/profile_owner_id from profiles.
create or replace function public.get_my_accepted_contact_participants()
returns table (
  contact_request_id uuid,
  requester_id uuid,
  recipient_id uuid
)
language sql
stable
security definer
set search_path = ''
as $function$
  select
    cr.id,
    cr.requester_id,
    case
      when cr.requester_id = (select auth.uid())
        then coalesce(mp.profile_owner_id, mp.created_by)
      else cr.requester_id
    end as recipient_id
  from public.contact_requests cr
  join public.member_profiles mp on mp.id = cr.profile_id
  where (select auth.uid()) is not null
    and cr.status = 'accepted'
    and (
      cr.requester_id = (select auth.uid())
      or mp.created_by = (select auth.uid())
      or mp.profile_owner_id = (select auth.uid())
    )
    and not private.has_member_block_between(
      cr.requester_id,
      coalesce(mp.profile_owner_id, mp.created_by)
    )
  order by cr.created_at desc
  limit 50;
$function$;

revoke all on function public.get_my_accepted_contact_participants() from public, anon;
grant execute on function public.get_my_accepted_contact_participants() to authenticated;

-- Move contact-request ownership and block checks behind SECURITY DEFINER helpers.
drop policy if exists "Members can request contact" on public.contact_requests;
create policy "Members can request contact"
on public.contact_requests
for insert
to authenticated
with check (
  requester_id = (select auth.uid())
  and private.can_request_contact_profile(profile_id)
);

drop policy if exists "Participants can read contact requests" on public.contact_requests;
create policy "Participants can read contact requests"
on public.contact_requests
for select
to authenticated
using (private.can_read_contact_request(profile_id, requester_id));

drop policy if exists "Recipient can respond" on public.contact_requests;
create policy "Recipient can respond"
on public.contact_requests
for update
to authenticated
using (
  status = 'pending'
  and private.can_respond_to_contact_request(profile_id, requester_id)
)
with check (
  status = any (array['accepted'::text, 'declined'::text])
  and private.can_respond_to_contact_request(profile_id, requester_id)
);

-- Remove the later table-wide SELECT grant. Existing column grants from
-- 202612190002 and 202612190010 remain in place for the app's required fields.
revoke select on table public.member_profiles from authenticated;

-- Fail the migration rather than silently deploying if the sensitive columns
-- are still readable or a required safe field is no longer granted.
do $verification$
begin
  if exists (
    select 1
    from information_schema.table_privileges
    where grantee = 'authenticated'
      and table_schema = 'public'
      and table_name = 'member_profiles'
      and privilege_type = 'SELECT'
  ) then
    raise exception 'member_profiles still has a table-wide SELECT grant';
  end if;

  if has_column_privilege('authenticated', 'public.member_profiles', 'date_of_birth', 'SELECT')
     or has_column_privilege('authenticated', 'public.member_profiles', 'consent_confirmed_at', 'SELECT')
     or has_column_privilege('authenticated', 'public.member_profiles', 'created_by', 'SELECT')
     or has_column_privilege('authenticated', 'public.member_profiles', 'profile_owner_id', 'SELECT') then
    raise exception 'Sensitive member_profiles columns remain selectable';
  end if;

  if not has_column_privilege('authenticated', 'public.member_profiles', 'full_name', 'SELECT')
     or not has_column_privilege('authenticated', 'public.member_profiles', 'district', 'SELECT') then
    raise exception 'Required member_profiles allow-list columns are missing';
  end if;

  if has_function_privilege('anon', 'public.get_my_accepted_contact_participants()', 'EXECUTE')
     or not has_function_privilege('authenticated', 'public.get_my_accepted_contact_participants()', 'EXECUTE') then
    raise exception 'Accepted-contact RPC grants are not restricted to authenticated users';
  end if;
end;
$verification$;
