# Ahirwar Samaj

Global Ahirwar Samaj Matrimony & Community Platform — English primary, Hindi secondary.

## Website preview
- English: `index.html`
- Hindi: `hi/index.html`
- Auth: `auth.html`
- Member dashboard: `dashboard.html`
- Matrimony search: `search.html`
- Membership: `membership.html`
- Admin console: `admin.html`
- Community directory, events, guides, FAQs and about pages are included.

## Backend
An existing Supabase project named `ahirwar-matrimony` was restored. Additive migrations create the new family-aware profile system, privacy controls, contact requests, moderation, community content and membership ledger while preserving existing legacy tables. Supabase public URL and publishable key are configured in `assets/js/supabase-config.js`; no secret key is committed.

## Payments
Draft membership prices: Free ₹0, Silver ₹99/90 days, Gold ₹199/180 days, Platinum ₹399/365 days. Paid plans are fixed-term, one-time purchases, not automatic recurring debits. Razorpay checkout is not live. Secure Edge Function source is under `supabase/functions/`; configure provider secrets only in Supabase's secure secret store after merchant onboarding and testing.

## Deployment
GitHub Actions workflow `.github/workflows/deploy-pages.yml` validates pages and deploys to GitHub Pages. Enable Settings → Pages → GitHub Actions. Until a custom domain is purchased, use the GitHub Pages project URL.

## Setup
See `docs/SETUP.md` and `docs/RAZORPAY_SETUP.md`.

## Important
Sample profile imagery is design-only, not real members. No user data is seeded. Do not publish any matrimonial profile or photograph without informed consent. Never commit service-role keys, passwords, Razorpay secrets or other credentials.
