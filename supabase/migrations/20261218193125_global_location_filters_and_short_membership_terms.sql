-- Add optional ISO and GeoBoundaries identifiers for global location filtering.
-- Existing country/state/city values and profile rows remain untouched.
alter table public.member_profiles
  add column if not exists country_iso3 text
    check (country_iso3 is null or country_iso3 ~ '^[A-Z]{3}$'),
  add column if not exists admin1_code text,
  add column if not exists admin2_region text
    check (admin2_region is null or char_length(admin2_region) <= 160),
  add column if not exists admin2_code text;

-- Allow authenticated profile owners to write their own selected location values.
-- RLS owner/creator policies continue to control which rows may be changed.
grant insert (country_iso3, admin1_code, admin2_region, admin2_code)
  on public.member_profiles to authenticated;
grant update (country_iso3, admin1_code, admin2_region, admin2_code)
  on public.member_profiles to authenticated;
grant select (country_iso3, admin1_code, admin2_region, admin2_code)
  on public.member_profiles to authenticated;

-- Preserve the secure-invoker view and append the new public, non-contact location fields.
create or replace view public.public_member_profiles
with (security_invoker = true) as
select
  id,
  full_name,
  gender,
  age,
  marital_status,
  country,
  state_region,
  city,
  education,
  occupation,
  about,
  photo_path,
  created_at,
  country_iso3,
  admin1_code,
  admin2_region,
  admin2_code
from public.member_profiles
where status = 'published'
  and visibility = 'members';

alter view public.public_member_profiles set (security_invoker = true);

create index if not exists member_profiles_public_location_filter_idx
  on public.member_profiles (country_iso3, admin1_code, admin2_code)
  where status = 'published' and visibility = 'members';

-- Short fixed-term proposal requested by the founder. Free stays non-expiring.
-- Checkout remains disabled; no charges or membership records are created here.
update public.membership_plans
set duration_days = case code
  when 'silver' then 30
  when 'gold' then 60
  when 'platinum' then 90
  else duration_days
end
where code in ('silver', 'gold', 'platinum')
  and duration_days <> case code
    when 'silver' then 30
    when 'gold' then 60
    when 'platinum' then 90
    else duration_days
  end;
