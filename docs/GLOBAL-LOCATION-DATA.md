# Global location data

Ahirwar Samaj uses the geoBoundaries public API with the `gbOpen` release for country and administrative-area lists. It requests country/ADM0 metadata first, then country-specific ADM1 and ADM2 layers on demand.

- ADM0: country/territory record.
- ADM1: first administrative level (state, province, region, department, governorate, etc.).
- ADM2: second administrative level (district, county, municipality, etc.) where provided.
- The browser loads only simplified GeoJSON after a member chooses the corresponding country or level; no full-world polygon bundle is required for the form.
- Parent-child associations use GeoBoundaries' ADM1_ID / ADM1_NAME metadata where available. If relationships are missing or the second level is not available, the UI offers manual entry instead of guessing.
- Country metadata may contain different source URLs, reference years and licensing details. Retain per-country attribution and comply with each source's license; do not assume every record has identical provenance.
- The geoBoundaries API receives requests for public location metadata only. Member names, email, phone, photos and profile text are not sent.
- This feature is a profile-discovery aid, not a postal-address or residence validator.

Public user pages: `/location-data.html` and `/hi/location-data.html`.
