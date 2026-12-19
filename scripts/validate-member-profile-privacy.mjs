import fs from 'node:fs';

const migration = fs.readFileSync('supabase/migrations/20261219130000_restore_member_profile_column_privacy.sql', 'utf8').toLowerCase();
const locationPrivacy = fs.readFileSync('supabase/migrations/202612190010_add_district_to_member_profiles.sql', 'utf8').toLowerCase();
const basePrivacy = fs.readFileSync('supabase/migrations/202612190002_secure_profile_search.sql', 'utf8').toLowerCase();
const en = fs.readFileSync('dashboard.html', 'utf8');
const hi = fs.readFileSync('hi/dashboard.html', 'utf8');
const admin = fs.readFileSync('assets/js/admin-panel.js', 'utf8');
const searchEn = fs.readFileSync('search.html', 'utf8');
const searchHi = fs.readFileSync('hi/search.html', 'utf8');
const errors = [];

function requireText(source, text, message) {
  if (!source.includes(text.toLowerCase())) errors.push(message);
}

requireText(migration, 'revoke select on table public.member_profiles from authenticated', 'The table-wide member_profiles SELECT grant must be revoked.');
requireText(migration, "has_table_privilege(\n    'authenticated', 'public.member_profiles', 'select'", 'The migration must verify that inherited table-wide SELECT is also absent.');
requireText(migration, 'private.can_request_contact_profile(profile_id)', 'Contact-request inserts must use a server-side owner/block helper.');
requireText(migration, 'private.can_read_contact_request(profile_id, requester_id)', 'Contact-request reads must use a server-side participant helper.');
requireText(migration, 'private.can_respond_to_contact_request(profile_id, requester_id)', 'Contact-request responses must use a server-side recipient helper.');
requireText(migration, 'private.is_valid_accepted_contact_pair(contact_request_id, requester_id, recipient_id)', 'Conversation creation must verify the accepted request participant pair.');
requireText(migration, "cr.status = 'accepted'", 'The accepted-contact RPC must return accepted requests only.');
requireText(migration, 'cr.requester_id = (select auth.uid())', 'The accepted-contact RPC must be scoped to the signed-in user.');
requireText(migration, 'mp.created_by = (select auth.uid())', 'The accepted-contact RPC must match the profile creator.');
requireText(migration, 'mp.profile_owner_id = (select auth.uid())', 'The accepted-contact RPC must match the profile owner.');
requireText(migration, 'revoke all on function public.get_my_accepted_contact_participants() from public, anon', 'The accepted-contact RPC must not be executable by public or anon.');
requireText(migration, 'grant execute on function public.get_my_accepted_contact_participants() to authenticated', 'The accepted-contact RPC must be executable by authenticated members.');
requireText(basePrivacy, 'grant select (', 'The original safe member profile column allow-list must remain in place.');
requireText(basePrivacy, 'create or replace view public.public_member_profiles', 'The privacy-safe profile search view must remain available.');

for (const sensitive of ['date_of_birth', 'consent_confirmed_at', 'created_by', 'profile_owner_id']) {
  const allow = basePrivacy.match(/grant\s+select\s*\(([\s\S]*?)\)\s*on\s+public\.member_profiles\s+to\s+authenticated/i);
  if (allow && allow[1].toLowerCase().includes(sensitive)) {
    errors.push('The original SELECT allow-list must exclude ' + sensitive + '.');
  }
}
if (/grant\s+select\s+on\s+public\.member_profiles\s+to\s+authenticated/i.test(migration)) {
  errors.push('The new migration must not re-grant table-wide SELECT.');
}

const baseGrants = [...basePrivacy.matchAll(/grant\s+select\s*\(([\s\S]*?)\)\s*on\s+public\.member_profiles\s+to\s+authenticated/gi)];
const locationGrants = [...locationPrivacy.matchAll(/grant\s+select\s*\(([\s\S]*?)\)\s*on\s+public\.member_profiles\s+to\s+authenticated/gi)];
const allowedColumns = new Set([...baseGrants, ...locationGrants].flatMap(grant => grant[1].split(',')).map(column => column.trim().toLowerCase()).filter(Boolean));
requireText(locationPrivacy, 'grant select (country_iso3, admin1_code, admin2_region, admin2_code, district)', 'The additive location migration must preserve explicitly granted safe district fields.');
for (const [label, source] of [['English dashboard', en], ['Hindi dashboard', hi], ['Admin panel', admin]]) {
  const selects = [...source.matchAll(/\.from\(['"]member_profiles['"]\)\.select\(['"]([^'"]+)['"]\)/gi)];
  if (!selects.length) errors.push(label + ' must retain its expected member_profiles read path.');
  for (const match of selects) {
    const columns = match[1].split(',').map(column => column.trim().toLowerCase());
    if (columns.includes('*') || columns.some(column => !allowedColumns.has(column))) {
      errors.push(label + ' selects a column outside the safe member_profiles allow-list: ' + match[1]);
    }
  }
  if (label !== 'Admin panel') {
    requireText(source, "client.rpc('get_my_accepted_contact_participants')", label + ' must use the scoped accepted-contact RPC.');
  }
  if (/from\(['"]member_profiles['"]\)\.select\(['"]created_by,profile_owner_id['"]\)/i.test(source)) {
    errors.push(label + ' must not select creator or profile-owner account IDs.');
  }
}
requireText(searchEn, ".from('public_member_profiles')", 'English public search must use the privacy-safe profile view.');
requireText(searchHi, ".from('public_member_profiles')", 'Hindi public search must use the privacy-safe profile view.');

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log('Validated private member-profile columns, participant-bound chat RPC and contact-request RLS helpers.');
