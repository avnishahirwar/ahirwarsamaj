-- Harden public profile search: never expose exact date of birth or account ownership columns.
alter table public.member_profiles
  add column if not exists age integer check (age is null or age between 18 and 100);

drop policy if exists "Creator and owner can read own profiles" on public.member_profiles;
create policy "Members can read permitted profiles" on public.member_profiles
for select to authenticated
using (
  created_by = (select auth.uid())
  or profile_owner_id = (select auth.uid())
  or private.is_staff()
  or (status = 'published' and visibility = 'members')
);

drop policy if exists "Creator or owner can update own pending profiles" on public.member_profiles;
drop policy if exists "Staff can moderate member profiles" on public.member_profiles;
create policy "Owners and staff can update permitted profiles" on public.member_profiles
for update to authenticated
using (
  private.is_staff()
  or ((created_by = (select auth.uid()) or profile_owner_id = (select auth.uid()))
      and status in ('pending','published','paused'))
)
with check (
  private.is_staff()
  or (created_by = (select auth.uid()) or profile_owner_id = (select auth.uid()))
);

-- Remove broad table-level grants, then grant only non-sensitive profile columns.
revoke select, insert, update on public.member_profiles from authenticated;
grant select (
  id, profile_for, full_name, gender, age, marital_status,
  country, state_region, city, education, occupation, about,
  photo_path, visibility, status, created_at, updated_at
) on public.member_profiles to authenticated;
grant insert (
  created_by, profile_for, full_name, gender, age, marital_status,
  country, state_region, city, education, occupation, about,
  photo_path, visibility, consent_confirmed_at
) on public.member_profiles to authenticated;
grant update (
  full_name, gender, age, marital_status, country, state_region, city,
  education, occupation, about, photo_path, visibility, status, updated_at
) on public.member_profiles to authenticated;

-- A security-invoker view respects the member's table privileges and RLS.
create or replace view public.public_member_profiles
with (security_invoker = true) as
select id, full_name, gender, age, marital_status, country, state_region,
       city, education, occupation, about, photo_path, created_at
from public.member_profiles
where status = 'published' and visibility = 'members';
revoke all on public.public_member_profiles from anon;
grant select on public.public_member_profiles to authenticated;
