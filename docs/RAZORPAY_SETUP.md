# Razorpay setup (not enabled)
The application currently has no payment credentials and does not collect payments.

Displayed proposal prices are Free ₹0, Silver ₹99/30 days, Gold ₹199/60 days and Platinum ₹399/90 days. Paid tiers are fixed-term, one-time purchases, not automatic recurring debits. The website and checkout remain disabled for payments. If recurring auto-renewal is later required, the product, consent flow and terms must be redesigned and approved first.

## Required server-side secrets only
Set these in Supabase Edge Function secrets, never in browser JavaScript or Git:
- RAZORPAY_KEY_ID
- RAZORPAY_KEY_SECRET
- SUPABASE_URL
- SUPABASE_ANON_KEY
- SUPABASE_SERVICE_ROLE_KEY

The create-order and verify-payment functions require authenticated users. Amounts are read from the database plan table, never trusted from the browser. The verify function checks the signature and fetches the payment from Razorpay before activating membership.

Before live payments: complete Razorpay merchant onboarding/KYC, publish final Terms/Privacy/Refund policy and support details, test with test-mode credentials, verify webhook/callback handling, and obtain owner approval to switch to live mode. Never commit secrets.