-- Preserve every legacy row, but stop anonymous/public access to personal profiles.
drop policy if exists "Anyone can read profiles" on public.profiles;
drop policy if exists "Users can read own legacy profile" on public.profiles;
create policy "Users can read own legacy profile" on public.profiles
for select to authenticated
using (id = (select auth.uid()) or private.is_staff());

-- Optimise legacy ownership checks by evaluating auth.uid() once per statement.
drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile" on public.profiles
for insert to authenticated
with check (id = (select auth.uid()));

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile" on public.profiles
for update to authenticated
using (id = (select auth.uid()))
with check (id = (select auth.uid()));

drop policy if exists "Users can read own favorites" on public.favorites;
create policy "Users can read own favorites" on public.favorites
for select to authenticated
using (user_id = (select auth.uid()));

drop policy if exists "Users can insert own favorites" on public.favorites;
create policy "Users can insert own favorites" on public.favorites
for insert to authenticated
with check (user_id = (select auth.uid()));

drop policy if exists "Users can delete own favorites" on public.favorites;
create policy "Users can delete own favorites" on public.favorites
for delete to authenticated
using (user_id = (select auth.uid()));

drop policy if exists "Users can read own subscriptions" on public.subscriptions;
create policy "Users can read own subscriptions" on public.subscriptions
for select to authenticated
using (user_id = (select auth.uid()));

-- Subscription creation must be performed only by trusted payment verification.
drop policy if exists "Users can insert own subscriptions" on public.subscriptions;
revoke insert, update, delete on public.subscriptions from anon, authenticated;
