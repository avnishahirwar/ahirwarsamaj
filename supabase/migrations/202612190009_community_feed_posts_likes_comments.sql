-- Additive community feed foundation: posts, likes and comments.
-- Existing tables and member data are untouched.
create table if not exists public.community_posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(trim(body)) between 1 and 5000),
  status text not null default 'pending' check (status in ('pending','published','hidden')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists community_posts_feed_idx on public.community_posts(status, created_at desc);
create index if not exists community_posts_author_idx on public.community_posts(author_id, created_at desc);
alter table public.community_posts enable row level security;
revoke all on public.community_posts from anon, authenticated;
grant select, insert, update, delete on public.community_posts to authenticated;
create policy "Members read published or own posts" on public.community_posts for select to authenticated
using (status = 'published' or author_id = (select auth.uid()) or private.is_staff());
create policy "Members create pending posts" on public.community_posts for insert to authenticated
with check (author_id = (select auth.uid()) and status = 'pending');
create policy "Authors update own posts" on public.community_posts for update to authenticated
using (author_id = (select auth.uid())) with check (author_id = (select auth.uid()));
create policy "Authors delete own posts" on public.community_posts for delete to authenticated
using (author_id = (select auth.uid()));
create policy "Staff moderate posts" on public.community_posts for update to authenticated
using (private.is_staff()) with check (private.is_staff());
create or replace function private.guard_community_post_status()
returns trigger language plpgsql security definer set search_path = ''
as $func$ begin
 if new.status is distinct from old.status and not private.is_staff() then
   raise exception 'Only staff can change post moderation status';
 end if;
 new.updated_at := now();
 return new;
end; $func$;
drop trigger if exists community_post_status_guard on public.community_posts;
create trigger community_post_status_guard before update on public.community_posts
for each row execute function private.guard_community_post_status();
revoke execute on function private.guard_community_post_status() from public, anon, authenticated;

create table if not exists public.post_likes (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique(post_id, user_id)
);
create index if not exists post_likes_post_idx on public.post_likes(post_id);
alter table public.post_likes enable row level security;
revoke all on public.post_likes from anon, authenticated;
grant select, insert, delete on public.post_likes to authenticated;
create policy "Members read own likes" on public.post_likes for select to authenticated
using (user_id = (select auth.uid()));
create policy "Members like published posts" on public.post_likes for insert to authenticated
with check (user_id = (select auth.uid()) and exists (select 1 from public.community_posts p where p.id = post_id and p.status = 'published'));
create policy "Members unlike own posts" on public.post_likes for delete to authenticated
using (user_id = (select auth.uid()));

create table if not exists public.post_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(trim(body)) between 1 and 2000),
  status text not null default 'published' check (status in ('published','hidden')),
  created_at timestamptz not null default now()
);
create index if not exists post_comments_feed_idx on public.post_comments(post_id, created_at);
alter table public.post_comments enable row level security;
revoke all on public.post_comments from anon, authenticated;
grant select, insert, delete on public.post_comments to authenticated;
create policy "Members read comments on visible posts" on public.post_comments for select to authenticated
using (status = 'published' and exists (select 1 from public.community_posts p where p.id = post_id and (p.status = 'published' or p.author_id = (select auth.uid()) or private.is_staff())));
create policy "Members comment on published posts" on public.post_comments for insert to authenticated
with check (author_id = (select auth.uid()) and exists (select 1 from public.community_posts p where p.id = post_id and p.status = 'published'));
create policy "Authors delete own comments" on public.post_comments for delete to authenticated
using (author_id = (select auth.uid()) or private.is_staff());
