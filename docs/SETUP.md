# Ahirwar Samaj — Free Preview & Backend Setup

## Current architecture
- Static bilingual website: English primary, Hindi secondary.
- Hosting: Cloudflare Pages Free, project `ahirwarsamaj`, repository-connected to `main`.
- Preview URL: https://ahirwarsamaj.pages.dev
- Existing Supabase project: `ahirwar-matrimony` (Free organization, restored and ACTIVE_HEALTHY).
- Additive database migrations preserve the legacy `profiles`, `favorites`, and `subscriptions` tables.
- Supabase Auth, RLS-protected family/self profiles, member-only search, contact requests, moderation, events, directory, reports and membership ledgers.
- Nine additive migrations preserve the legacy tables and provide family/self profiles, privacy controls and membership ledgers. `member_profiles` includes nullable `country_iso3`, `admin1_code`, `admin2_region` and `admin2_code` fields; `public_member_profiles` remains a `security_invoker` view for authenticated members only.
- Global location filters load geoBoundaries country/ADM1/ADM2 data on demand. Country names and administrative levels vary; manual entry is provided when a source level is missing. See `docs/GLOBAL-LOCATION-DATA.md` and the English/Hindi location-data pages.
- Proposed fixed-term plans now use Silver 30 days, Gold 60 days and Platinum 90 days. Free remains ₹0 and recurring auto-renewal is not used.
- Both Razorpay Edge Functions (`create-razorpay-order` and `verify-razorpay-payment`) are deployed with JWT verification required. Payment secrets are not configured, and the website payment feature flag remains false. No payments are accepted.
- GitHub Actions runs static quality validation only. Cloudflare Pages handles automatic deployment from GitHub.

## Cloudflare Pages deployment
1. The Cloudflare Pages project already exists: `ahirwarsamaj`.
2. It is connected to GitHub repository `avnishahirwar/ahirwarsamaj`, production branch `main`.
3. Every push to `main` triggers a Cloudflare production deployment.
4. Preview/production address: https://ahirwarsamaj.pages.dev
5. Project is configured as a static site (build command `exit 0`, output directory `.`); no build service or paid plan was selected.
6. Verify deployment state in Cloudflare Dashboard → Workers & Pages → ahirwarsamaj → Deployments.

GitHub Pages was not used because the GitHub integration could validate the repository but could not create the Pages site (the Pages API returned `Resource not accessible by integration`). The GitHub workflow is now CI validation only; it no longer attempts a GitHub Pages deploy.

## Temporary preview indexing
- `robots.txt` currently disallows crawling of the entire preview.
- HTML pages include `noindex,nofollow` while using the temporary `pages.dev` host.
- Canonical metadata is reserved for the intended future domain. Do not submit the preview URL to Search Console.
- After the custom domain is purchased and verified, remove the temporary noindex directives, update robots.txt to allow crawling, verify canonical URLs and sitemap, and only then submit the sitemap to Search Console.

## Supabase Auth URLs
In Supabase Dashboard → Authentication → URL Configuration:
- Set Site URL to `https://ahirwarsamaj.pages.dev`.
- Add Redirect URL `https://ahirwarsamaj.pages.dev/dashboard.html`.
- Add Redirect URL `https://ahirwarsamaj.pages.dev/hi/dashboard.html`.
- After the custom domain is purchased and verified, update Site URL and allowlist to the exact HTTPS domain and both dashboard routes.

Email confirmation should remain enabled. SMS OTP is not configured; use email/password until a free, secure SMS option is verified.

## Admin bootstrap
1. Open https://ahirwarsamaj.pages.dev/auth.html and register your own account.
2. Confirm the email and sign in once. This requires the Supabase Auth URL configuration above.
3. In Supabase SQL Editor, look up your own Auth user ID:
   `select id, email from auth.users where email = 'YOUR_ACCOUNT_EMAIL';`
4. Insert only your own account as the initial admin:
   `insert into public.user_roles(user_id, role) values ('YOUR_AUTH_USER_UUID','admin') on conflict (user_id) do update set role = excluded.role;`
5. Visit `https://ahirwarsamaj.pages.dev/admin.html`. Do not assign admin to any unverified account.

The public repository does not contain service-role credentials. Never paste service-role keys or Razorpay secrets into browser code, GitHub, chat, or documentation.

## Razorpay
Read `docs/RAZORPAY_SETUP.md`. Payment is not live. The deployed checkout functions require authenticated users plus server-side Razorpay credentials and Supabase service credentials. The frontend is explicitly disabled; no order can be created until secrets and the payment flag are deliberately configured. Only configure them in the provider's secure Edge Function secret store. Complete merchant KYC, test mode, refund terms, support details, and owner review before live mode.

## Security notes
- Matrimonial profile search is authenticated-only.
- Exact date of birth, account owner IDs and payment secrets are not exposed in the public profile view.
- Profile publication is moderator-controlled.
- Photos use a private storage bucket; do not make the bucket public.
- Legacy public profile listing has been restricted; authenticated users can read their own legacy profile row only.
- Legacy users cannot directly create or edit subscription records; payment activation must happen through trusted server-side verification.
- Public directory, event and story content must be reviewed before publication.
- Supabase Security Advisor currently reports no issues; the seven RLS performance warnings and legacy security-definer function warning have been resolved.
