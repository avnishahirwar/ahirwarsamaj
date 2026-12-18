-- Harden the legacy auth trigger without changing its insert behavior.
-- The function remains attached to auth.users via its existing trigger.
alter function public.handle_new_user() set search_path = '';
revoke execute on function public.handle_new_user() from public, anon, authenticated;
