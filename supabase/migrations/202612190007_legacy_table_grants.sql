-- Tighten table privileges for the legacy schema while preserving all rows.
-- Personal profile rows remain readable only through the owner/staff RLS policy.
revoke all privileges on table public.profiles from anon, authenticated;
grant select on table public.profiles to authenticated;
grant insert (
  id, name, gender, age, photo_url, bio, caste, sub_caste, gotra, religion,
  mother_tongue, marital_status, height, diet, smoking, drinking, education,
  occupation, income, family_type, father_occupation, mother_occupation,
  siblings, city, state, manglik, horoscope_match, hobbies, additional_photos, phone
) on public.profiles to authenticated;
grant update (
  name, gender, age, photo_url, bio, caste, sub_caste, gotra, religion,
  mother_tongue, marital_status, height, diet, smoking, drinking, education,
  occupation, income, family_type, father_occupation, mother_occupation,
  siblings, city, state, manglik, horoscope_match, hobbies, additional_photos, phone
) on public.profiles to authenticated;

-- Favorites have no need for anonymous access or UPDATE/TRUNCATE privileges.
revoke all privileges on table public.favorites from anon, authenticated;
grant select, insert, delete on table public.favorites to authenticated;

-- Legacy subscription records are read-only to a user. Trusted payment services
-- manage writes with server-side credentials; the client cannot self-upgrade.
revoke all privileges on table public.subscriptions from anon, authenticated;
grant select on table public.subscriptions to authenticated;
