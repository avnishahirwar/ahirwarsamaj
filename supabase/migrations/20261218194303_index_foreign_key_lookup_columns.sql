-- Add indexes for foreign-key lookup and join performance.
-- These are additive: no tables, rows, policies, or existing indexes are removed.

create index if not exists contact_requests_profile_id_idx
  on public.contact_requests (profile_id);

create index if not exists favorites_profile_id_idx
  on public.favorites (profile_id);

create index if not exists member_profiles_profile_owner_id_idx
  on public.member_profiles (profile_owner_id);

create index if not exists memberships_plan_code_idx
  on public.memberships (plan_code);

create index if not exists memberships_user_id_idx
  on public.memberships (user_id);

create index if not exists payment_orders_plan_code_idx
  on public.payment_orders (plan_code);

create index if not exists payment_orders_user_id_idx
  on public.payment_orders (user_id);

create index if not exists reports_profile_id_idx
  on public.reports (profile_id);

create index if not exists reports_reporter_id_idx
  on public.reports (reporter_id);

create index if not exists subscriptions_user_id_idx
  on public.subscriptions (user_id);
