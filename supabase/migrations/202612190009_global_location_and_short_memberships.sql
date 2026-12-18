-- Add worldwide location code support, a profile district field and shorter proposed membership terms.
-- All changes are additive; existing profiles and memberships are preserved.
-- Keep existing location codes and add the user-facing district field without changing view order.
alter table public.member_profiles
  add column if not exists country_iso3 text,
  add column if not exists admin1_code text,
  add column if not exists admin2_region text,
  add column if not exists admin2_code text,
  add column if not exists district text;

grant select (country_iso3, admin1_code, admin2_region, admin2_code, district)
  on public.member_profiles to authenticated;
grant insert (district) on public.member_profiles to authenticated;
grant update (district) on public.member_profiles to authenticated;

create or replace view public.public_member_profiles
with (security_invoker = true) as
select id, full_name, gender, age, marital_status, country, state_region,
       city, education, occupation, about, photo_path, created_at,
       country_iso3, admin1_code, admin2_region, admin2_code, district
from public.member_profiles
where status = 'published' and visibility = 'members';

revoke all on public.public_member_profiles from anon;
grant select on public.public_member_profiles to authenticated;

-- Proposed membership durations; Razorpay checkout remains disabled until owner setup and approval.
update public.membership_plans set duration_days = 30 where code = 'silver';
update public.membership_plans set duration_days = 60 where code = 'gold';
update public.membership_plans set duration_days = 90 where code = 'platinum';
