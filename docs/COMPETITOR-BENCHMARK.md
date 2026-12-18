# Matrimonial product benchmark — first review batch

Scope: This is a focused first review of directly relevant matrimonial platforms, not a completed audit of 1,000 websites. The sources below are official product/help pages or current app-store descriptions. No competitor code, logos, photographs or proprietary copy is reused.

## Patterns worth adapting

| Platform | Publicly documented pattern | Ahirwar Samaj adaptation |
|---|---|---|
| Jeevansathi | Profile visibility can be limited to registered members who meet a user's filters; photo visibility can be restricted to members contacted or accepted; contact filters help control who can reach the member. | Add member-level profile visibility, separate photo visibility and partner-preference filters. Keep private defaults and consent-based contact requests. |
| BharatMatrimony | Explains phone verification, hiding a mobile number, photo/horoscope/reference protection and profile blocking/ignoring. | Keep phone/email off all profile cards; provide a verified-contact badge only after a real verification process; add block/ignore and photo access settings. |
| Shaadi.com | Documents profile screening before full display, profile hide controls, field/photo privacy and contact-detail privacy; its product promotes private chat/video without exchanging phone numbers. | Preserve moderation-pending visibility, allow profile pause/hide, and keep early introductions inside controlled contact requests. Do not expose phone numbers by default. |
| Muzz | Documents selfie verification, reporting/blocking, private/blurred photos, safety moderation and an optional chaperone mode. | Adopt free block/report, consent-controlled photo visibility and an optional trusted-family/chaperone preference. Do not require biometric selfie verification until legal review, consent design, retention controls and a genuinely no-cost process exist. |
| ChristianMatrimony | Public app descriptions include filters for age, location, education and occupation, plus verified-profile and communication features. | Keep filters simple and useful; show verification state precisely and do not imply every field or profile is verified. |

## Product requirements derived from the review

### Privacy and safety first
1. Profile visibility controls: members-only, filtered members, hidden/paused. Search-engine indexing stays disabled for private profiles.
2. Separate profile visibility from photo visibility. Photos are private until the profile owner chooses the audience.
3. Keep email, phone, exact address, identity documents and private messages out of public cards, the public sitemap, llms.txt, public APIs and AI crawler responses.
4. Add block and report actions available to all signed-in users, including the free tier. Safety is not a premium upsell.
5. Keep moderation status explicit: pending, approved/published, paused, rejected and removed. Never display a verification badge without a completed check.
6. Family-assisted profile creation is allowed only with the represented adult's informed consent; the represented person can review, correct, pause or delete the profile.
7. Optional family/chaperone support can be a profile preference, not a mandatory disclosure of personal family contact details.

### Matching and discovery
- Country → first administrative region → second administrative region → city filters, with country-aware names and manual fallback when a source does not provide a level.
- Add partner preferences for age range, location radius/administrative area, education and occupation. Keep fields optional and avoid collecting more sensitive data than necessary.
- Add saved searches and favourite profiles only after the member privacy/consent model is tested.
- Provide a profile-completion guide and a clear "last updated" date without false urgency or fake activity labels.

### Trust, service and growth
- Clear help centre, safety guide, grievance route, privacy controls, accessible FAQs and multilingual onboarding.
- Editorial guides should be genuinely useful, attributed and reviewed; community history and claims require credible sources.
- Do not fabricate member counts, success stories, testimonials, verification badges or review scores.
- Subscription tiers may offer convenience such as additional filters or visibility options. Basic registration, profile privacy, reporting and blocking must remain available to free members.

## Deliberate non-adoptions
- No mandatory selfie/face recognition in this implementation pass. It can introduce biometric processing, retention, vendor costs and consent risks.
- No public profile indexing or public phone-number visibility.
- No paywall for core safety controls.
- No copied artwork, logos, page text or source code.

## Source notes
- Jeevansathi privacy settings: https://www.jeevansathi.com/privacy-features
- BharatMatrimony privacy/security: https://www.bharatmatrimony.com/privacy-security.php
- BharatMatrimony profile and mobile privacy FAQs: https://www.bharatmatrimony.com/faq.php
- Shaadi.com profile controls: https://www.shaadi.com/info/customer-relations/faq/profile
- Shaadi.com privacy/safety: https://www.shaadi.com/info/customer-relations/faq/privacy-tips
- Muzz user safety: https://muzz.com/us/en/help/safety-and-privacy/how-does-muzz-keep-users-safe/
- Muzz photo privacy: https://muzz.com/us/en/help/safety-and-privacy/will-you-share-my-photos-with-anyone/
- ChristianMatrimony app description: https://play.google.com/store/apps/details?hl=en-IN&id=com.christianmatrimony

## 1,000-site review plan
A true 1,000-site audit needs a defined, traceable candidate list, date-stamped screenshots/URLs, consistent score criteria and human verification of each product claim. This document is an initial small sample only. Do not describe it as a top-1,000 audit until that dataset and audit trail exist.
