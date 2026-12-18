# Ahirwar Samaj — Admin Console

Admin URLs: `/admin.html` (English) and `/hi/admin.html` (Hindi). Both are `noindex,nofollow` and share the same role-protected data layer.

## Access model

- Sign in with a confirmed Ahirwar Samaj account.
- The console verifies the current user's role from `public.user_roles`.
- `admin` and `moderator` can open the main moderation workspace. Admin-only modules require `admin`.
- Admin role is already assigned to the verified owner account selected in Supabase Auth. Do not copy account addresses or credentials into the public repository.
- The browser never contains a service-role key. The member-account directory is served by the `admin-user-directory` Edge Function with JWT verification enabled; that function independently checks the current database role before returning email/account metadata.

## Available modules

- Overview metrics for profiles, pending moderation, reports, events, directory, stories, contact requests, memberships and payments.
- Matrimonial profile moderation: approve, reject, pause and reopen. Exact date of birth, ownership identifiers and private photo paths are omitted.
- Safety reports: view and update report status.
- Community events and directory: create, edit, publish and unpublish. There are no delete buttons; unpublishing preserves records.
- Community stories: create and edit. Publishing requires the consent flag to be recorded.
- Membership plans: view and edit plan name, price, duration and active status. The existing values remain Free ₹0, Silver ₹99/30 days, Gold ₹199/60 days, Platinum ₹399/90 days unless an Admin changes them.
- Contact/interest requests: Admin-only review and status updates.
- Membership ledger and payment orders: Admin-only, read-only history. Provider order/payment references are not shown and payment state cannot be edited in the browser.
- Legacy member profiles: limited fields only; Admin can update verification/premium flags. Phone, income and other private fields are not displayed.
- Legacy subscription ledger: read-only; purchase tokens are never returned.
- Staff access: Admin-only role management by Supabase Auth user UUID. Admins can manage other staff accounts but cannot change or remove their own role from this console. Confirmations appear before granting Admin access.
- Member accounts: read-only confirmed/unconfirmed account directory with pagination. No account deletion, password reset, ban or bulk export controls are provided.
- Website pages: links to the existing English and Hindi pages for review. Static editorial page copy remains source-controlled in GitHub; this is a page directory, not an in-browser CMS.

## Data deliberately not exposed

- Passwords, recovery tokens, session tokens, service-role credentials and Razorpay secrets.
- Payment provider reference IDs in the browser.
- Private profile photos, signed photo URLs, exact dates of birth, phone numbers and income fields.
- Per-member favourites/browsing activity.
- The panel has no destructive delete control for community content or member profiles.

## Database security

- `private.is_admin()` checks the authoritative `public.user_roles` table and is used by Admin-only RLS policies.
- Admin can manage other `user_roles` rows but the RLS policies prevent changing/removing the current Admin's own role.
- Payment orders, memberships, legacy subscriptions and contact requests have Admin-only read policies. Membership plan changes are Admin-only.
- Authenticated member profile SELECT is granted only with the existing owner/owner-of-profile/staff/published-member RLS rules.
- `admin-user-directory` Edge Function has JWT verification enabled and checks the database role before using server-side Auth Admin APIs.

Never place service-role keys or Razorpay secrets in browser code. Supabase RLS, not hidden UI elements, is the security boundary.

## Payment status

Razorpay checkout remains disabled. The ledger is read-only; no payment, refund, capture, membership activation or order-status action can be initiated from Admin. Do not enable payment processing until merchant onboarding, terms/privacy/refund policy, support contact, test verification and explicit launch approval are complete.

## Verification

GitHub Actions checks the Admin JavaScript syntax, critical Admin files and local site links. Cloudflare Pages deployment must be checked separately; a successful GitHub commit or CI run alone does not mean a deployment is live.
