-- Member dashboards and contact-request RLS policies need SELECT on the underlying table.
-- Row access remains restricted by the existing member_profiles policies.
grant select on public.member_profiles to authenticated;
