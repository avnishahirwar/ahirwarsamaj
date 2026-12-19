import fs from 'node:fs';

const migrationPath = 'supabase/migrations/20261219130000_restore_member_profile_column_privacy.sql';
const migration = fs.readFileSync(migrationPath, 'utf8').toLowerCase();
const prior = fs.readFileSync('supabase/migrations/202612190002_secure_profile_search.sql', 'utf8').toLowerCase();
const en = fs.readFileSync('dashboard.html', 'utf8');
const hi = fs.readFileSync('hi/dashboard.html', 'utf8');
const errors = [];

function requireText(source, text, message) {
  if (!source.includes(text.toLowerCase())) errors.push(message);
}

requireText(migration, 'revoke select on table public.member_profiles from authenticated', 'The table-wide SELECT grant must be revoked.');
requireText(migration, 'private.can_request_contact_profile(profile_id)', 'Contact inserts must use the scoped profile helper.');
requireText(migration, 'private.can_read_contact_request(profile_id, requester_id)', 'Contact reads must use the scoped participant helper.');
requireText(migration, 'private.can_respond_to_contact_request(profile_id, requester_id)', 'Contact responses must use the scoped recipient helper.');
requireText(migration, 'cr.status = \'accepted\'', 'The accepted-contact RPC must return accepted requests only.');
requireText(migration, 'cr.requester_id = (select auth.uid())', 'The accepted-contact RPC must be scoped to the signed-in user.');
requireText(migration, 'mp.created_by = (select auth.uid())', 'The accepted-contact RPC must match the profile creator.');
requireText(migration, 'mp.profile_owner_id = (select auth.uid())', 'The accepted-contact RPC must match the profile owner.');
requireText(migration, 'revoke all on function public.get_my_accepted_contact_participants() from public, anon', 'The accepted-contact RPC must not be executable by public or anon.');
requireText(migration, 'grant execute on function public.get_my_accepted_contact_participants() to authenticated', 'The accepted-contact RPC must be executable by authenticated members.');

for (const sensitive of ['date_of_birth', 'consent_confirmed_at', 'created_by', 'profile_owner_id']) {
  if (prior.includes('grant select (' + sensitive)) errors.push('Earlier safe allow-list must not include ' + sensitive + '.');
  const tableGrant = migration.match(/grant\s+select\s+on\s+public\.member_profiles\s+to\s+authenticated/i);
  if (tableGrant) errors.push('New migration must not re-grant table-wide SELECT.');
}
requireText(prior, 'grant select (', 'The original member profile column allow-list must be retained.');
requireText(prior, 'create or replace view public.public_member_profiles', 'The safe member search view must remain available.');

for (const [label, source] of [['English dashboard', en], ['Hindi dashboard', hi]]) {
  requireText(source, "client.rpc('get_my_accepted_contact_participants')", label + ' must use the scoped accepted-contact RPC.');
  if (/from\(['"]member_profiles['"]\)\.select\(['"]created_by,profile_owner_id['"]\)/i.test(source)) {
    errors.push(label + ' must not select creator or profile-owner account IDs.');
  }
}

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log('Validated member profile column privacy, scoped contact-request helpers, and bilingual dashboard RPC usage.');
