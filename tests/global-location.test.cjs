const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = relative => fs.readFileSync(path.join(root, relative), 'utf8');

test('geoBoundaries selector supports country, ADM1 and ADM2 with parent linking', () => {
  const source = read('assets/js/geography.js');
  assert.ok(source.includes('https://www.geoboundaries.org/api/current/gbOpen'));
  assert.ok(source.includes('/ALL/ADM0/'));
  assert.ok(source.includes("'ADM' + level"));
  assert.ok(source.includes('ADM1_ID'));
  assert.ok(source.includes('ADM1_NAME'));
  assert.ok(source.includes("level === 2"));
  assert.ok(source.includes("countrySelect.addEventListener('change'"));
  assert.ok(source.includes('stateSelect.addEventListener'));
  assert.ok(source.includes('admin2_region'));
});

test('location lookup has explicit manual-entry paths for unsupported or unavailable data', () => {
  const source = read('assets/js/geography.js');
  assert.ok(source.includes('__manual__'));
  assert.ok(source.includes('Manual entry available'));
  assert.ok(source.includes('No first-level data in source'));
  assert.ok(source.includes('Not available for this region'));
  assert.ok(source.includes('setManualVisible(el.stateManual, true'));
  assert.ok(source.includes('setManualVisible(el.districtManual, true'));
  assert.ok(source.includes("if (!visible) input.value = ''"), 'Changing country or region must clear stale manual values');
  assert.ok(source.includes('countryManual'));
  assert.ok(source.includes('admin2RegionManual'));
});

for (const file of ['search.html', 'hi/search.html']) {
  test(file + ' renders the complete global location filter cascade', () => {
    const html = read(file);
    for (const id of ['country', 'stateRegion', 'admin2Region', 'countryManual', 'stateRegionManual', 'admin2RegionManual']) {
      assert.ok(html.includes('id="' + id + '"'), file + ' is missing ' + id);
    }
    assert.ok(html.includes('assets/js/geography.js') || html.includes('../assets/js/geography.js'));
    assert.ok(html.includes('country_iso3'));
    assert.ok(html.includes('admin1_code'));
    assert.ok(html.includes('admin2_code'));
    assert.ok(html.includes('public_member_profiles'));
  });
}

for (const file of ['dashboard.html', 'hi/dashboard.html']) {
  test(file + ' saves country and administrative identifiers with explicit profile consent', () => {
    const html = read(file);
    for (const id of ['country', 'stateRegion', 'admin2Region', 'countryManual', 'stateRegionManual', 'admin2RegionManual']) {
      assert.ok(html.includes('id="' + id + '"'), file + ' is missing ' + id);
    }
    for (const field of ['country_iso3', 'admin1_code', 'admin2_region', 'admin2_code']) {
      assert.ok(html.includes(field), file + ' does not persist ' + field);
    }
    assert.ok(html.includes('consent_confirmed_at'));
    assert.ok(html.includes('assets/js/geography.js') || html.includes('../assets/js/geography.js'));
  });
}

test('membership durations are short fixed terms and payment activation stays disabled', () => {
  const migration = read('supabase/migrations/20261218193125_global_location_filters_and_short_membership_terms.sql');
  const plansEn = read('membership.html');
  const plansHi = read('hi/membership.html');
  const homeEn = read('index.html');
  const homeHi = read('hi/index.html');
  const config = read('assets/js/supabase-config.js');
  for (const code of ["when 'silver' then 30", "when 'gold' then 60", "when 'platinum' then 90"]) {
    assert.ok(migration.includes(code));
  }
  for (const value of ['30 days', '60 days', '90 days']) assert.ok(plansEn.includes(value));
  for (const value of ['30 दिन', '60 दिन', '90 दिन']) assert.ok(plansHi.includes(value));
  for (const value of ['30 days', '60 days', '90 days']) assert.ok(homeEn.includes(value));
  for (const value of ['30 दिन', '60 दिन', '90 दिन']) assert.ok(homeHi.includes(value));
  assert.match(config, /paymentsEnabled:\s*false/);
  assert.ok(!plansEn.includes('<script src="https://checkout.razorpay.com/v1/checkout.js"></script>'));
});

test('public member view remains member-only and excludes contact credentials', () => {
  const migration = read('supabase/migrations/20261218193125_global_location_filters_and_short_membership_terms.sql');
  assert.ok(migration.includes('with (security_invoker = true)'));
  assert.ok(migration.includes("where status = 'published'"));
  assert.ok(migration.includes("and visibility = 'members'"));
  assert.ok(!/select[\s\S]{0,500}\b(phone|email|date_of_birth)\b[\s\S]{0,100}from public\.member_profiles/i.test(migration));
});

test('global location documentation is available in English and Hindi and linked in sitemap', () => {
  const en = read('location-data.html');
  const hi = read('hi/location-data.html');
  const sitemap = read('sitemap.xml');
  assert.ok(en.includes('geoBoundaries'));
  assert.ok(hi.includes('geoBoundaries'));
  assert.ok(en.includes('manual entry'));
  assert.ok(hi.includes('स्थान स्वयं लिखें'));
  assert.ok(sitemap.includes('https://ahirwarsamaj.com/location-data.html'));
  assert.ok(sitemap.includes('https://ahirwarsamaj.com/hi/location-data.html'));
});

test('the same Ahirwar Samaj emblem asset is referenced on both language homepages', () => {
  const logo = read('assets/ahirwar-samaj-logo.svg');
  const css = read('assets/brand.css');
  assert.ok(logo.includes('<svg'));
  assert.ok(css.includes('.as-brand'));
  assert.ok(read('index.html').includes('assets/ahirwar-samaj-logo.svg'));
  assert.ok(read('hi/index.html').includes('../assets/ahirwar-samaj-logo.svg'));
});
