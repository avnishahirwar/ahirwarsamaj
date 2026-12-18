-- Add staff-only read access for unpublished community content.
-- Applied to live project as admin_staff_content_read_policies.
create policy "Staff can read all community events" on public.community_events for select to authenticated using (private.is_staff());
create policy "Staff can read all community directory entries" on public.community_directory for select to authenticated using (private.is_staff());
create policy "Staff can read all community stories" on public.stories for select to authenticated using (private.is_staff());
