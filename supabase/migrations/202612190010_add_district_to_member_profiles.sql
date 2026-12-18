-- Complete the district field addition after preserving existing public view column order.
-- This repair is forward-only and does not modify or delete existing profile data.
alter table public.member_profiles
  add column if not exists district text;

grant select (district) on public.member_profiles to authenticated;
grant insert (district) on public.member_profiles to authenticated;
grant update (district) on public.member_profiles to authenticated;

-- Preserve all existing view columns in their current order and append district.
create or replace view public.public_member_profiles
with (security_invoker = true) as
select id, full_name, gender, age, marital_status, country, state_region,
       city, education, occupation, about, photo_path, created_at, district
from public.member_profiles
where status = 'published' and visibility = 'members';

revoke all on public.public_member_profiles from anon;
grant select on public.public_member_profiles to authenticated;
