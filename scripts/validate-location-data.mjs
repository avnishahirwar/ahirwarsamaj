import fs from 'node:fs';

const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const countries = readJson('assets/data/countries.json');
const states = readJson('assets/data/states.json');
const districts = readJson('assets/data/districts.json');
const fail = (message) => { console.error('FAIL: ' + message); process.exitCode = 1; };
const assert = (condition, message) => { if (!condition) fail(message); };
const unique = (items, key) => new Set(items.map(item => String(item[key]))).size;

assert(countries.length >= 240, 'country reference list unexpectedly small');
assert(states.length >= 5000, 'state/region reference list unexpectedly small');
assert(districts.length >= 14000, 'district reference list unexpectedly small');
assert(unique(countries, 'iso2') === countries.length, 'duplicate country ISO2 code');
assert(unique(states, 'id') === states.length, 'duplicate state/region ID');
assert(unique(districts, 'id') === districts.length, 'duplicate district ID');
const countryCodes = new Set(countries.map(item => item.iso2));
const stateIds = new Set(states.map(item => String(item.id)));
assert(states.every(item => countryCodes.has(item.country_code)), 'state/region references an unknown country');
const orphanDistricts = districts.filter(item => !stateIds.has(String(item.state_id)));
assert(orphanDistricts.length <= 20, 'district records with unknown state IDs exceed reviewed tolerance');
const indiaStates = states.filter(item => item.country_code === 'IN');
assert(indiaStates.length === 36, 'India state/UT reference count changed; review source update');
const madhyaPradesh = indiaStates.find(item => item.name === 'Madhya Pradesh');
assert(Boolean(madhyaPradesh), 'Madhya Pradesh state record missing');
const mpDistricts = districts.filter(item => String(item.state_id) === String(madhyaPradesh?.id));
assert(mpDistricts.length === 55, 'Madhya Pradesh district reference count changed; review source update');
assert(mpDistricts.some(item => item.name.toLowerCase() === 'bhopal'), 'Bhopal district missing from Madhya Pradesh');

for (const file of ['dashboard.html', 'hi/dashboard.html', 'search.html', 'hi/search.html']) {
  const html = fs.readFileSync(file, 'utf8');
  assert(html.includes('location-hierarchy.js'), file + ' does not load shared location picker');
}
for (const file of ['dashboard.html', 'hi/dashboard.html']) {
  const html = fs.readFileSync(file, 'utf8');
  assert(!html.includes('maxlength="2000"') && !html.includes("maxlength='2000'"), file + ' reintroduced the 2,000-character About field cap');
  assert(!html.includes('max 2,000 characters') && !html.includes('अधिकतम 2,000 अक्षर'), file + ' reintroduced the removed About field limit label');
}
const picker = fs.readFileSync('assets/js/location-hierarchy.js', 'utf8');
assert(picker.includes('location-picker-search'), 'search input is missing from the dropdown picker');
assert(picker.includes('Search here…') && picker.includes('यहाँ खोजें…'), 'search placeholder is missing in one language');
assert(picker.includes('Other — enter manually') && picker.includes('अन्य — स्वयं लिखें'), 'manual fallback is missing in one language');
assert(picker.includes('panel.append(search, list)'), 'search is not placed inside the opened dropdown panel');
assert(picker.includes('function romanize') && picker.includes('function matchesSearch'), 'keyboard-independent search normalizer is missing');
assert(picker.includes('item.native') && picker.includes('item.iso2') && picker.includes('item.iso3166_2'), 'country/state aliases are missing from searchable options');
assert(picker.includes('item.hi') && picker.includes('phoneticSearchText'), 'Hindi and phonetic aliases are missing from searchable options');
const helperStart = picker.indexOf('  const norm =');
const helperEnd = picker.indexOf('\n  function target', helperStart);
assert(helperStart >= 0 && helperEnd > helperStart, 'search helper block cannot be located for tests');
const searchHelpers = new Function('clean', picker.slice(helperStart, helperEnd) + '\nreturn { norm, romanize, searchKeys, matchesSearch };') (value => String(value || '').trim());
assert(searchHelpers.romanize('भोपाल') === 'bhopal', 'Hindi-to-Latin phonetic conversion failed for Bhopal');
assert(searchHelpers.romanize('मध्य प्रदेश') === 'madhy pradesh', 'Hindi-to-Latin phonetic conversion failed for Madhya Pradesh');
const bhopalOption = { value: 'Bhopal', textContent: 'Bhopal', dataset: { searchText: 'bhopal', phoneticSearchText: 'bhopal' } };
const mpOption = { value: 'Madhya Pradesh', textContent: 'मध्य प्रदेश', dataset: { searchText: 'madhya pradesh मध्य प्रदेश', phoneticSearchText: 'madhy pradesh madhy pradesh' } };
const indiaOption = { value: 'India', textContent: 'भारत', dataset: { searchText: 'india भारत in ind', phoneticSearchText: 'india bharat in ind' } };
assert(searchHelpers.matchesSearch(bhopalOption, 'भोपाल') && searchHelpers.matchesSearch(bhopalOption, 'Bhopal'), 'Bhopal is not searchable in both scripts');
assert(searchHelpers.matchesSearch(mpOption, 'मध्य प्रदेश') && searchHelpers.matchesSearch(mpOption, 'Madhya Pradesh'), 'Madhya Pradesh is not searchable in both scripts');
assert(searchHelpers.matchesSearch(indiaOption, 'भारत') && searchHelpers.matchesSearch(indiaOption, 'India'), 'India is not searchable in both scripts');

if (process.exitCode) process.exit(process.exitCode);
console.log('Location data and bilingual picker checks passed: ' + countries.length + ' countries, ' + states.length + ' regions, ' + districts.length + ' districts; India ' + indiaStates.length + ' states/UTs; Madhya Pradesh ' + mpDistricts.length + ' districts; ' + orphanDistricts.length + ' source records have unmatched state IDs; Hindi/English keyboard matching passed.');

if (process.exitCode) process.exit(process.exitCode);
console.log('Location data and bilingual picker checks passed: ' + countries.length + ' countries, ' + states.length + ' regions, ' + districts.length + ' districts; India ' + indiaStates.length + ' states/UTs; Madhya Pradesh ' + mpDistricts.length + ' districts; ' + orphanDistricts.length + ' source records have unmatched state IDs.');
