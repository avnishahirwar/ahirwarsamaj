# Razorpay merchant onboarding — readiness and eligibility gate

**Project:** Ahirwar Samaj  
**Reviewed:** 19 December 2026  
**Status:** Not submitted. Written eligibility clearance is required before KYC.

## 1. Eligibility review — critical

Razorpay's current Merchant Terms, section 17 (Prohibited Products and Services), includes websites that promise online matchmaking in its prohibited list. Ahirwar Samaj offers matrimonial profile discovery and member introductions. This is a direct eligibility risk.

Do not hide or misdescribe the matrimonial feature, or select an unrelated business category. Before any application or payment collection, obtain written confirmation from Razorpay that this exact service is eligible, and ask it to confirm the permitted merchant category and applicable restrictions. If Razorpay says the service is prohibited, do not proceed with Razorpay.

Official terms: https://razorpay.com/terms/

## 2. Details that must be confirmed

- The actual legal operator and its legal form (individual, sole proprietorship, registered society/trust, Section 8 company, LLP, partnership or other).
- Exact legal name as shown on PAN and formation/registration records.
- Principal operating address.
- Accurate business description, including adult matrimonial profile discovery, introductions and community services.
- Authorised signatory and evidence of authority.
- Settlement bank account belonging to the actual merchant.
- Named Grievance Officer, designation, public support email and telephone.
- GST position and any other category-specific statutory registration, if applicable.

Do not apply using a fictitious entity, another person's PAN or bank account. Do not send PAN, Aadhaar, bank details, OTPs or passwords in chat. Enter KYC only in Razorpay's official dashboard.

## 3. KYC document categories

Razorpay's current business-type checklist and dashboard prompts are authoritative; CKYC may be used where available and additional proof may be requested if verification cannot be completed.

- **Individual/unregistered business:** PAN, identity/address verification and settlement bank proof/details as requested.
- **Sole proprietorship:** proprietor PAN and identity/address checks, two accepted business proofs in the current permitted combination, and bank details.
- **Society/trust/NGO:** entity PAN, registration certificate/trust deed/governing documents, authorised signatory identity and authority, entity bank details and applicable ownership/beneficial-owner declarations.
- **Partnership/LLP/company:** entity PAN, formation/incorporation documents, signatory KYC and authority, settlement bank details, and applicable partner/director/beneficial-owner information.

Official checklist: https://github.com/razorpay/markdown-docs/blob/master/payments/business-types-kyc-documents.md

## 4. Website readiness

Preview: https://ahirwarsamaj.pages.dev  
Future custom domain: ahirwarsamaj.com (not yet connected).

Prepared policy routes:
- https://ahirwarsamaj.pages.dev/privacy.html
- https://ahirwarsamaj.pages.dev/terms.html
- https://ahirwarsamaj.pages.dev/refund.html
- https://ahirwarsamaj.pages.dev/contact.html

The pages are not launch-final until the real operator identity, principal address, named grievance officer and functioning support contact are published and legally reviewed. Preview remains noindex. Do not turn indexing or checkout on merely to pass a merchant review.

## 5. Fee and activation safeguards

Review Razorpay's live merchant agreement, settlement timing, transaction fees, taxes, chargeback and refund terms inside the official dashboard before accepting. No paid plan, paid upgrade, payment charge, live key or billing feature has been enabled by this work. The website's checkout remains disabled.

## 6. Safe eligibility enquiry to send first

> We operate Ahirwar Samaj, a community platform that includes adult matrimonial profile discovery and member-to-member introductions. We may offer optional one-time fixed-term digital memberships, not auto-renewing subscriptions. Your Merchant Terms section 17 appears to list websites that promise online matchmaking as prohibited. Please confirm in writing whether this exact business model is currently eligible for Razorpay domestic collections. If it is eligible, please identify the permitted merchant category, scope restrictions and applicable KYC documents. We will not submit KYC or enable checkout until your written response is received.

## 7. Activation sequence

1. Obtain written eligibility clearance for the exact service.
2. Confirm the genuine legal operator and its entity type.
3. Publish verified operator, address, grievance and support particulars.
4. Only if accepted, apply in the official dashboard: https://dashboard.razorpay.com/signup
5. Complete the entity-specific KYC directly in Razorpay.
6. Only after approval, configure test credentials in Supabase Edge Function secrets and test orders, signatures, webhooks, refund flow and reconciliation.
7. Keep live checkout disabled until the owner explicitly approves the live activation and associated fee terms.

## 8. Current technical status

- Razorpay Edge Functions exist and require JWT verification.
- Server-side Razorpay credentials are not configured.
- Checkout feature flag remains disabled.
- No Razorpay order, charge, settlement, refund or paid membership has been created.
- This checklist is not evidence of merchant approval or an active merchant account.
