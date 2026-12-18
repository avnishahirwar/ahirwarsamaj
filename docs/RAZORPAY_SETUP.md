# Razorpay setup (not enabled)
The application currently has no payment credentials and does not collect payments.

Membership prices are draft one-time membership fees: Silver ₹99/90 days, Gold ₹199/180 days, Platinum ₹399/365 days. These are not automatic recurring debits. If recurring auto-renewal is later required, the product and consent flow must be redesigned and approved first.

## Required server-side secrets only
Set these in Supabase Edge Function secrets, never in browser JavaScript or Git:
- RAZORPAY_KEY_ID
- RAZORPAY_KEY_SECRET
- SUPABASE_URL
- SUPABASE_ANON_KEY
- SUPABASE_SERVICE_ROLE_KEY

The create-order and verify-payment functions require authenticated users. Amounts are read from the database plan table, never trusted from the browser. The verify function checks the signature and fetches the payment from Razorpay before activating membership.

Before live payments: complete Razorpay merchant onboarding/KYC, publish final Terms/Privacy/Refund policy and support details, test with test-mode credentials, verify webhook/callback handling, and obtain owner approval to switch to live mode. Never commit secrets.