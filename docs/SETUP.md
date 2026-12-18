# Ahirwar Samaj — Free Preview & Backend Setup

## Current architecture
- Static bilingual website: English primary, Hindi secondary.
- GitHub Pages deployment workflow (free hosting preview; no custom domain required).
- Existing Supabase project: `ahirwar-matrimony` (Free organization, restored and active at last check).
- Additive database migrations preserve the legacy `profiles`, `favorites`, and `subscriptions` tables.
- Supabase Auth, RLS-protected family/self profiles, member-only search, contact requests, moderation, events, directory, reports and membership ledgers.
- Razorpay Edge Function source is in GitHub; payment functions are not deployed or live until server-side merchant secrets are configured and tested.

## GitHub Pages
1. Open repository Settings → Pages.
2. Set Build and deployment source to **GitHub Actions**.
3. The workflow `.github/workflows/deploy-pages.yml` validates the static site then deploys it.
4. Preview URL will be `https://avnishahirwar.github.io/ahirwarsamaj/` after a successful deployment.
5. If no deployment starts automatically, open the Actions tab → Deploy Ahirwar Samaj to GitHub Pages → Run workflow → select `main` → Run workflow. Confirm both build and deploy jobs succeed before sharing the preview URL.
5. The temporary GitHub Pages preview is intentionally blocked from search indexing by robots.txt and noindex tags. This avoids indexing the project URL before the real domain exists.
6. Do not add a CNAME until the owner purchases the domain and updates DNS. The current canonical metadata uses the intended future domain and must be verified when it is owned and pointed correctly. At domain launch, remove temporary noindex tags, allow crawling in robots.txt, and verify the sitemap/canonical URLs.

## Supabase Auth URLs
In Supabase Dashboard → Authentication → URL Configuration:
- For the GitHub Pages preview, set Site URL to `https://avnishahirwar.github.io/ahirwarsamaj/`.
- Add Redirect URL `https://avnishahirwar.github.io/ahirwarsamaj/dashboard.html`.
- When the custom domain is purchased and verified, update Site URL and allowlist to the exact HTTPS domain and dashboard redirect.

Email confirmation should remain enabled. SMS OTP is not configured; use email/password until a free, secure SMS option is verified.

## Admin bootstrap
1. Register your own account using the website.
2. Confirm the email and sign in once.
3. In Supabase SQL Editor, look up your own Auth user ID:
   `select id, email from auth.users where email = 'YOUR_ACCOUNT_EMAIL';`
4. Insert only your own account as the initial admin:
   `insert into public.user_roles(user_id, role) values ('YOUR_AUTH_USER_UUID','admin') on conflict (user_id) do update set role = excluded.role;`
5. Visit `/admin.html`. Do not assign admin to any unverified account.

The public repository does not contain service-role credentials. Never paste service-role keys or Razorpay secrets into browser code, GitHub, chat, or documentation.

## Razorpay
Read `docs/RAZORPAY_SETUP.md`. Payment is not live. The checkout UI calls authenticated server functions, and those functions require server-side Razorpay credentials and Supabase service credentials. Only configure them in the provider's secure Edge Function secret store. Complete merchant KYC, test mode, refund terms, support details, and owner review before live mode.

## Security notes
- Matrimonial profile search is authenticated-only.
- Exact date of birth, account owner IDs and payment secrets are not exposed in the public profile view.
- Profile publication is moderator-controlled.
- Photos use a private storage bucket; do not make the bucket public.
- Public directory, event and story content must be reviewed before publication.
- The current database still reports a legacy SECURITY DEFINER function warning for the pre-existing `public.handle_new_user()`. It was not altered because it belongs to the earlier schema and needs separate trigger review.
