-- Grant authenticated moderators the least privilege needed for community publishing and reports.
grant insert, update, delete on public.community_events to authenticated;
create policy "Staff can create community events" on public.community_events for insert to authenticated with check (private.is_staff());
create policy "Staff can update community events" on public.community_events for update to authenticated using (private.is_staff()) with check (private.is_staff());
create policy "Staff can delete community events" on public.community_events for delete to authenticated using (private.is_staff());

grant insert, update, delete on public.community_directory to authenticated;
create policy "Staff can create directory listings" on public.community_directory for insert to authenticated with check (private.is_staff());
create policy "Staff can update directory listings" on public.community_directory for update to authenticated using (private.is_staff()) with check (private.is_staff());
create policy "Staff can delete directory listings" on public.community_directory for delete to authenticated using (private.is_staff());

grant insert, update, delete on public.stories to authenticated;
create policy "Staff can create stories" on public.stories for insert to authenticated with check (private.is_staff());
create policy "Staff can update stories" on public.stories for update to authenticated using (private.is_staff()) with check (private.is_staff());
create policy "Staff can delete stories" on public.stories for delete to authenticated using (private.is_staff());

drop policy if exists "Users can view their own reports" on public.reports;
create policy "Users and staff can view reports" on public.reports for select to authenticated
using (reporter_id = (select auth.uid()) or private.is_staff());
grant update (status) on public.reports to authenticated;
create policy "Staff can update reports" on public.reports for update to authenticated
using (private.is_staff()) with check (private.is_staff());
