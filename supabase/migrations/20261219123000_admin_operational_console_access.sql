-- Admin-only operations for the bilingual Ahirwar Samaj admin console.
create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1 from public.user_roles r
    where r.user_id = (select auth.uid()) and r.role = 'admin'
  );
$function$;
revoke all on function private.is_admin() from public;
grant execute on function private.is_admin() to authenticated;

grant select, insert, update, delete on public.user_roles to authenticated;
create policy "Admins can read all staff roles" on public.user_roles
  for select to authenticated using (private.is_admin());
create policy "Admins can add other staff roles" on public.user_roles
  for insert to authenticated with check (private.is_admin() and user_id <> (select auth.uid()));
create policy "Admins can update other staff roles" on public.user_roles
  for update to authenticated using (private.is_admin() and user_id <> (select auth.uid()))
  with check (private.is_admin() and user_id <> (select auth.uid()));
create policy "Admins can remove other staff roles" on public.user_roles
  for delete to authenticated using (private.is_admin() and user_id <> (select auth.uid()));

grant select, update on public.membership_plans to authenticated;
create policy "Admins can read all membership plans" on public.membership_plans
  for select to authenticated using (private.is_admin());
create policy "Admins can update membership plans" on public.membership_plans
  for update to authenticated using (private.is_admin()) with check (private.is_admin());

grant select on public.payment_orders to authenticated;
create policy "Admins can read all payment orders" on public.payment_orders
  for select to authenticated using (private.is_admin());
grant select on public.memberships to authenticated;
create policy "Admins can read all memberships" on public.memberships
  for select to authenticated using (private.is_admin());
grant select on public.subscriptions to authenticated;
create policy "Admins can read legacy subscriptions" on public.subscriptions
  for select to authenticated using (private.is_admin());

grant select on public.contact_requests to authenticated;
create policy "Admins can read all contact requests" on public.contact_requests
  for select to authenticated using (private.is_admin());
grant update (status) on public.contact_requests to authenticated;
create policy "Admins can moderate contact requests" on public.contact_requests
  for update to authenticated using (private.is_admin()) with check (private.is_admin());

grant update (is_verified, is_premium) on public.profiles to authenticated;
create policy "Admins can verify legacy profiles" on public.profiles
  for update to authenticated using (private.is_admin()) with check (private.is_admin());
