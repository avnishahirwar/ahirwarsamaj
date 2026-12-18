-- Add country-aware second-level location support and shorten displayed membership terms.
-- This migration is additive: existing profile and membership rows are preserved.
alter table public.member_profiles
  add column if not exists district text;

-- Column-level grants preserve the existing least-privilege model.
grant select (district) on public.member_profiles to authenticated;
grant insert (district) on public.member_profiles to authenticated;
grant update (district) on public.member_profiles to authenticated;

create or replace view public.public_member_profiles
with (security_invoker = true) as
select id, full_name, gender, age, marital_status, country, state_region, district,
       city, education, occupation, about, photo_path, created_at
from public.member_profiles
where status = 'published' and visibility = 'members';

revoke all on public.public_member_profiles from anon;
grant select on public.public_member_profiles to authenticated;

-- Approved short-term prices remain proposals; payment checkout stays disabled.
update public.membership_plans set duration_days = 30 where code = 'silver';
update public.membership_plans set duration_days = 60 where code = 'gold';
update public.membership_plans set duration_days = 90 where code = 'platinum';
