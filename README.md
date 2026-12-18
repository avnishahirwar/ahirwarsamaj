# Ahirwar Samaj

Global Ahirwar Samaj Matrimony & Community Platform — English primary, Hindi secondary.

## Live preview
**Cloudflare Pages:** https://ahirwarsamaj.pages.dev

The Cloudflare Pages project `ahirwarsamaj` is connected to this repository's `main` branch. Pushes to `main` trigger production deployments. No custom domain has been purchased yet.

## Website pages
- English: `index.html`
- Hindi: `hi/index.html`
- Matrimony, About, FAQ, membership, directory, events, contact, blog and AI/developer integration pages.
- Auth, member dashboard, profile search and restricted admin console are included in English and Hindi where applicable.

## Backend
An existing Supabase project named `ahirwar-matrimony` was restored. Nine additive migrations create the new family-aware profile system, privacy controls, contact requests, moderation, community content and membership ledger while preserving existing legacy tables. Supabase public URL and publishable key are configured in `assets/js/supabase-config.js`; no service-role key or payment secret is committed.

## Global location filters
- Member profiles support country, first-level administrative region and second-level district/county fields where the country dataset provides them.
- Location lookup uses the free geoBoundaries API lazily, with manual entry fallback when data is missing. Country-level source, license and reference year vary.

## Payments
Draft membership prices: Free ₹0, Silver ₹99/30 days, Gold ₹199/60 days, Platinum ₹399/90 days. Paid plans are fixed-term, one-time purchases, not automatic recurring debits. Razorpay checkout is disabled. The authenticated `create-razorpay-order` and `verify-razorpay-payment` Edge Functions are deployed with JWT verification required. They return a configuration error until Razorpay server-side secrets are set. No payment orders, memberships or charges have been created. Configure provider secrets only in Supabase's secure secret store after merchant onboarding, test-mode verification and explicit launch approval.

## Quality checks and security
GitHub Actions workflow `.github/workflows/deploy-pages.yml` runs HTML metadata, language and local-link validation. Cloudflare Pages performs the actual deployment. `_headers` adds baseline browser security headers. Preview crawling is intentionally blocked by `robots.txt` and `noindex` tags until the custom domain is purchased.

## Product and policy notes
- `docs/GLOBAL-LOCATION-DATA.md` documents the free geoBoundaries source, country-dependent ADM1/ADM2 coverage and manual fallback.
- `docs/COMPETITOR-BENCHMARK.md` records an initial sample benchmark of leading matrimonial products. It is not a completed 1,000-site audit.
- `docs/ADSENSE-READINESS.md` documents the privacy-first ad placement plan and sensitive-data restrictions.

## Setup
See `docs/SETUP.md` and `docs/RAZORPAY_SETUP.md`.

## Important
Sample profile cards are design placeholders, not real members. No user data is seeded. Do not publish any matrimonial profile or photograph without informed consent. Never commit service-role keys, passwords, Razorpay secrets or other credentials.
