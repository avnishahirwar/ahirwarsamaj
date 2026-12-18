# AdSense readiness and privacy design

## Current status
- Ahirwar Samaj is a development preview on Cloudflare Pages. The temporary preview is intentionally noindex,nofollow; no public-domain AdSense launch is claimed.
- No AdSense account approval or live ad serving is verified.
- The site has member profiles, authentication, private member search and personal/community information. These are not appropriate initial ad placements.
- The Privacy Policy and Terms remain pre-launch drafts because the legal operating identity, grievance contact, final refund terms and public support route still need to be completed by the owner.

## Sensitive-data and personalised-ad boundary
Ahirwar Samaj is an Ahirwar-community matrimonial service. Do not use a user's community affiliation, caste/ethnic origin, marital status, profile contents, search activity, photos, preferences, precise location or other sensitive profile data to select or personalize ads. Do not create advertising audiences or remarketing lists from member profiles or member-search actions.

Google's personalized advertising policy explicitly treats actual or inferred racial/ethnic origins as sensitive information and gives racially/ethnically oriented dating as an example of a sensitive category. Keep the product's matching functionality separate from advertising targeting. Prefer no ads on matrimonial/profile areas at all.

## Where ads must not appear
Do not load ad code on:
- login, registration, password reset, dashboard and admin pages;
- member profile cards, member search, profile edit/create forms and photo controls;
- private messages, contact-request screens, reports, block lists or moderation queues;
- payment/checkout screens, membership order confirmation or account/billing pages;
- screens with no substantive publisher content, including empty directory/event listings and development placeholders.

Google Publisher Policies prohibit ads on screens where private communication is the primary focus and on non-content pages. Google also makes the publisher responsible for user-generated content on pages where ad code appears.

## Safer future placement model
1. Consider ads only on genuinely public, content-rich editorial guides and general informational resources, after each page has useful original content and has been reviewed.
2. Keep community/member identity and profile data out of ad targeting. Configure non-personalized/contextual ad settings where legally and technically suitable; account-level ad settings and the exact ad treatment need owner review.
3. Keep any ad placement separate from buttons, navigation, profile photos and action controls. Never encourage clicks or use misleading labels.
4. Review all submitted community content on any page where ads may appear. Do not serve ads next to unmoderated profiles, copied content, scams or policy-violating material.
5. Use a Google-certified CMP integrated with the IAB TCF when serving personalized ads to people in the EEA, UK and Switzerland. The owner must configure and publish the applicable consent message in the AdSense account; merely installing client-side code does not prove account-side consent readiness.
6. Publish the final privacy policy, advertising/cookie disclosures, grievance contact, terms, cancellation/refund policy and data-retention/deletion process before launch.
7. Verify ads.txt, site ownership, original content, navigation, indexing, mobile usability and AdSense Policy Center status after the custom domain is live.

## Approval is not guaranteed
AdSense approval is Google's decision and depends on the live site and account review. This project can prepare content, privacy boundaries, navigation, policy pages and technical files, but must not claim approval or revenue before account-side confirmation and real ad-serving evidence.

## Official Google references
- Publisher readiness: https://support.google.com/adsense/answer/7299563
- Publisher Policies: https://support.google.com/adsense/answer/10502938
- User-generated content responsibilities: https://support.google.com/adsense/answer/1355699
- Personalized advertising and sensitive data: https://support.google.com/publisherpolicies/answer/15101728
- EEA/UK/Switzerland CMP requirement: https://support.google.com/adsense/answer/13554020
