-- Ahirwar Samaj initial schema. Apply only after reviewing the project and enabling Supabase Auth.
create extension if not exists pgcrypto;

create table if not exists public.member_profiles (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references auth.users(id) on delete cascade,
  profile_owner_id uuid references auth.users(id) on delete set null,
  profile_for text not null check (profile_for in ('self','son','daughter','brother','sister','relative')),
  full_name text not null check (char_length(trim(full_name)) between 2 and 100),
  gender text not null check (gender in ('man','woman','other','prefer_not_to_say')),
  date_of_birth date,
  marital_status text check (marital_status in ('never_married','divorced','widowed','awaiting_divorce','prefer_not_to_say')),
  country text,
  state_region text,
  city text,
  education text,
  occupation text,
  about text check (about is null or char_length(about) <= 2000),
  photo_path text,
  visibility text not null default 'members' check (visibility in ('private','members')),
  status text not null default 'pending' check (status in ('pending','published','paused','rejected')),
  consent_confirmed_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists member_profiles_search_idx on public.member_profiles(status, country, city, gender);
create index if not exists member_profiles_creator_idx on public.member_profiles(created_by);
alter table public.member_profiles enable row level security;
revoke all on public.member_profiles from anon, authenticated;
grant select, insert, update, delete on public.member_profiles to authenticated;

create table if not exists public.user_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('admin','moderator','support')),
  created_at timestamptz not null default now()
);
alter table public.user_roles enable row level security;
revoke all on public.user_roles from anon, authenticated;
grant select on public.user_roles to authenticated;
create policy "Users can read their own role" on public.user_roles for select to authenticated using (user_id = (select auth.uid()));

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated;

create or replace function private.is_staff()
returns boolean language sql stable security definer set search_path = ''
as $func$ select exists (select 1 from public.user_roles r where r.user_id = (select auth.uid()) and r.role in ('admin','moderator','support')); $func$;
grant execute on function private.is_staff() to authenticated;
revoke execute on function private.is_staff() from anon, public;

create policy "Creator and owner can read own profiles" on public.member_profiles
for select to authenticated using (created_by = (select auth.uid()) or profile_owner_id = (select auth.uid()) or private.is_staff());
create policy "Creator can create profile with consent" on public.member_profiles
for insert to authenticated with check (created_by = (select auth.uid()) and consent_confirmed_at is not null and status = 'pending');
create or replace function private.prevent_member_status_self_approval()
returns trigger language plpgsql security definer set search_path = ''
as $func$ begin
  if not private.is_staff() and new.status is distinct from old.status then
    raise exception 'Only authorised moderators can change profile publication status';
  end if;
  return new;
end; $func$;
drop trigger if exists member_profile_status_guard on public.member_profiles;
create trigger member_profile_status_guard before update on public.member_profiles
for each row execute function private.prevent_member_status_self_approval();
revoke execute on function private.prevent_member_status_self_approval() from public, anon, authenticated;

create policy "Creator or owner can update own pending profiles" on public.member_profiles
for update to authenticated using ((created_by = (select auth.uid()) or profile_owner_id = (select auth.uid())) and status in ('pending','published','paused'))
with check (created_by = (select auth.uid()) or profile_owner_id = (select auth.uid()));
create policy "Staff can moderate member profiles" on public.member_profiles for update to authenticated using (private.is_staff()) with check (private.is_staff());

create policy "Creator or owner can delete own profiles" on public.member_profiles
for delete to authenticated using (created_by = (select auth.uid()) or profile_owner_id = (select auth.uid()));

-- Public/member search exposes only non-sensitive profile fields. Direct table access stays revoked.
create or replace view public.public_member_profiles as
select id, full_name, gender,
  case when date_of_birth is not null then date_part('year', age(date_of_birth))::int else null end as age,
  marital_status, country, state_region, city, education, occupation, about, photo_path, created_at
from public.member_profiles
where status = 'published' and visibility = 'members';
grant select on public.public_member_profiles to authenticated;

create table if not exists public.contact_requests (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references auth.users(id) on delete cascade,
  profile_id uuid not null references public.member_profiles(id) on delete cascade,
  message text check (message is null or char_length(message) <= 1000),
  status text not null default 'pending' check (status in ('pending','accepted','declined','closed')),
  created_at timestamptz not null default now(),
  unique(requester_id, profile_id)
);
alter table public.contact_requests enable row level security;
grant select, insert on public.contact_requests to authenticated;
grant update (status) on public.contact_requests to authenticated;
create policy "Participants can read contact requests" on public.contact_requests for select to authenticated
using (requester_id = (select auth.uid()) or exists (select 1 from public.member_profiles p where p.id = profile_id and (p.created_by = (select auth.uid()) or p.profile_owner_id = (select auth.uid()))));
create policy "Members can request contact" on public.contact_requests for insert to authenticated
with check (requester_id = (select auth.uid()) and exists (select 1 from public.member_profiles p where p.id = profile_id and p.status = 'published'));
create policy "Recipient can respond" on public.contact_requests for update to authenticated
using (exists (select 1 from public.member_profiles p where p.id = profile_id and (p.created_by = (select auth.uid()) or p.profile_owner_id = (select auth.uid()))))
with check (status in ('accepted','declined','closed'));

create table if not exists public.membership_plans (
  code text primary key check (code in ('free','silver','gold','platinum')),
  name text not null,
  amount_paise integer not null check (amount_paise >= 0),
  duration_days integer not null check (duration_days > 0),
  active boolean not null default true
);
insert into public.membership_plans(code,name,amount_paise,duration_days) values
('free','Free',0,36500),('silver','Silver',9900,90),('gold','Gold',19900,180),('platinum','Platinum',39900,365)
on conflict (code) do nothing;
alter table public.membership_plans enable row level security;
grant select on public.membership_plans to anon, authenticated;
create policy "Active plans are public" on public.membership_plans for select using (active = true);

create table if not exists public.payment_orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_code text not null references public.membership_plans(code),
  provider text not null default 'razorpay',
  provider_order_id text unique,
  provider_payment_id text unique,
  amount_paise integer not null check (amount_paise >= 0),
  currency text not null default 'INR',
  status text not null default 'created' check (status in ('created','paid','failed','refunded')),
  created_at timestamptz not null default now(),
  paid_at timestamptz
);
alter table public.payment_orders enable row level security;
revoke all on public.payment_orders from anon, authenticated;
grant select on public.payment_orders to authenticated;
create policy "Users can view their own orders" on public.payment_orders for select to authenticated using (user_id = (select auth.uid()));

create table if not exists public.memberships (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_code text not null references public.membership_plans(code),
  payment_order_id uuid references public.payment_orders(id),
  starts_at timestamptz not null default now(),
  ends_at timestamptz not null,
  status text not null default 'active' check (status in ('active','expired','cancelled')),
  created_at timestamptz not null default now()
);
alter table public.memberships enable row level security;
revoke all on public.memberships from anon, authenticated;
grant select on public.memberships to authenticated;
create policy "Users can view own memberships" on public.memberships for select to authenticated using (user_id = (select auth.uid()));

create table if not exists public.community_events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text unique not null,
  summary text not null,
  location text,
  starts_at timestamptz,
  language text not null default 'en' check (language in ('en','hi')),
  published boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.community_events enable row level security;
grant select on public.community_events to anon, authenticated;
create policy "Published events are public" on public.community_events for select using (published = true);

create table if not exists public.community_directory (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null,
  country text,
  region text,
  city text,
  website text,
  description text,
  verified boolean not null default false,
  published boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.community_directory enable row level security;
grant select on public.community_directory to anon, authenticated;
create policy "Published directory listings are public" on public.community_directory for select using (published = true);

create table if not exists public.stories (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text unique not null,
  story text not null,
  consent_confirmed boolean not null default false,
  published boolean not null default false,
  language text not null default 'en' check (language in ('en','hi')),
  created_at timestamptz not null default now()
);
alter table public.stories enable row level security;
grant select on public.stories to anon, authenticated;
create policy "Consented published stories are public" on public.stories for select using (published = true and consent_confirmed = true);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users(id) on delete cascade,
  profile_id uuid references public.member_profiles(id) on delete set null,
  reason text not null check (char_length(reason) between 5 and 1000),
  status text not null default 'open' check (status in ('open','reviewing','resolved','dismissed')),
  created_at timestamptz not null default now()
);
alter table public.reports enable row level security;
grant insert, select on public.reports to authenticated;
create policy "Users can file a report" on public.reports for insert to authenticated with check (reporter_id = (select auth.uid()));
create policy "Users can view their own reports" on public.reports for select to authenticated using (reporter_id = (select auth.uid()));

create or replace function private.set_updated_at()
returns trigger language plpgsql set search_path = ''
as $func$ begin new.updated_at = now(); return new; end; $func$;
drop trigger if exists member_profiles_updated_at on public.member_profiles;
create trigger member_profiles_updated_at before update on public.member_profiles
for each row execute function private.set_updated_at();
revoke execute on function private.set_updated_at() from public, anon, authenticated;

-- Storage bucket is private: profile photos must be delivered through authenticated,
-- consent-aware access. Create the bucket once and add object policies before enabling uploads.
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('member-photos','member-photos',false,5242880,array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;
create policy "Users upload photos to own folder" on storage.objects for insert to authenticated
with check (bucket_id = 'member-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Users manage own photos" on storage.objects for select to authenticated
using (bucket_id = 'member-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Users delete own photos" on storage.objects for delete to authenticated
using (bucket_id = 'member-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
