# Ahirwar Samaj — Admin Console

Admin URLs: `/admin.html` (English) and `/hi/admin.html` (Hindi). Both pages are `noindex,nofollow`.

## First owner administrator

1. The owner registers through the normal website form and confirms the email address.
2. In Supabase Dashboard → Authentication → Users, copy the UUID belonging to the owner's own verified account.
3. The owner runs this statement in Supabase SQL Editor, replacing the placeholder with that exact UUID:

```sql
insert into public.user_roles (user_id, role)
values ('<OWNER_AUTH_USER_UUID>'::uuid, 'admin')
on conflict (user_id) do nothing;
```

Do not guess another person's UUID or share credentials. The web console never grants roles; role changes require an explicit owner decision.

## Capabilities

- Review profiles; approve, reject, pause, or reopen moderation. Exact date of birth, user IDs and private photo paths are not displayed.
- Review safety reports and update their status.
- Create/edit/publish/unpublish community events and directory entries. The panel offers no delete action; unpublishing preserves the record.
- Create/edit stories. Publishing requires recorded consent.
- View active membership plan amounts and terms. Plans cannot be edited and payments remain disabled.

Admin and Moderator access is verified by Supabase Auth plus `public.user_roles`; Supabase RLS remains the security boundary. Never place service-role keys or Razorpay secrets in browser code. Complete a test login with the owner's verified Admin account before treating the panel as operational.
