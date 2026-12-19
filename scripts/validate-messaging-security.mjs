import fs from 'node:fs';

const bindingPath = 'supabase/migrations/20261219064821_bind_messaging_participants_and_recipients.sql';
const grantsPath = 'supabase/migrations/20261219065248_tighten_member_messaging_rls_and_grants.sql';
const binding = fs.readFileSync(bindingPath, 'utf8').toLowerCase();
const grants = fs.readFileSync(grantsPath, 'utf8').toLowerCase();
const errors = [];

function requireText(source, text, label) {
  if (!source.includes(text.toLowerCase())) errors.push(label);
}
function section(source, start, end) {
  const from = source.indexOf(start.toLowerCase());
  if (from < 0) return '';
  const to = end ? source.indexOf(end.toLowerCase(), from + start.length) : source.length;
  return source.slice(from, to < 0 ? source.length : to);
}

requireText(binding, "cr.status = 'accepted'", 'Conversation insert must require an accepted contact request.');
requireText(binding, 'member_conversations.requester_id = cr.requester_id', 'Conversation requester must match the accepted request.');
requireText(binding, 'member_conversations.recipient_id = coalesce(mp.profile_owner_id, mp.created_by)', 'Conversation recipient must match the profile owner.');
requireText(binding, 'sender_id = (select auth.uid())', 'Message sender must match the authenticated user.');
requireText(binding, 'c.recipient_id = member_messages.recipient_id', 'Message recipient must match the other conversation participant.');

for (const policy of [
  'Block rule for contact requests',
  'Block rule for conversation visibility',
  'Block rule for message visibility',
  'Block rule for marking messages read'
]) {
  requireText(grants, `drop policy if exists "${policy.toLowerCase()}"`, `Standalone permissive policy must be removed: ${policy}.`);
  if (grants.includes(`create policy "${policy.toLowerCase()}"`)) {
    errors.push(`Standalone permissive policy must not be recreated: ${policy}.`);
  }
}

const contactInsert = section(grants, 'create policy "members can request contact"', 'drop policy if exists "participants can read contact requests"');
requireText(contactInsert, 'requester_id = (select auth.uid())', 'Contact request insert must bind requester to auth.uid().');
requireText(contactInsert, "p.status = 'published'", 'Contact request insert must target a published profile.');
requireText(contactInsert, 'not private.has_member_block_between', 'Contact request insert must enforce block restrictions.');

const conversationRead = section(grants, 'create policy "participants read own conversations"', 'drop policy if exists "participants read conversation messages"');
requireText(conversationRead, 'auth.uid()', 'Conversation reads must be limited to participants.');
requireText(conversationRead, 'not private.has_member_block_between', 'Conversation reads must enforce block restrictions.');

const messageRead = section(grants, 'create policy "participants read conversation messages"', 'drop policy if exists "recipients mark messages read"');
requireText(messageRead, 'member_messages.conversation_id', 'Message reads must be bound to a conversation.');
requireText(messageRead, 'not private.has_member_block_between', 'Message reads must enforce block restrictions.');

const readUpdate = section(grants, 'create policy "recipients mark messages read"', '-- remove broad table privileges');
requireText(readUpdate, 'recipient_id = (select auth.uid())', 'Only the message recipient may mark a message read.');
requireText(readUpdate, 'not private.has_member_block_between', 'Read-status updates must enforce block restrictions.');

requireText(grants, 'revoke all privileges on table', 'Broad table privileges must be revoked.');
requireText(grants, 'from anon, authenticated', 'Public anonymous access must be revoked.');
requireText(grants, 'grant update (status)', 'Only contact-request status should be updateable.');
requireText(grants, 'grant update (read_at)', 'Only message read_at should be updateable.');

const reportMigration = fs.readFileSync('supabase/migrations/20261219071000_revoke_anonymous_report_access.sql', 'utf8').toLowerCase();
requireText(reportMigration, 'revoke all privileges on table public.reports from anon', 'Anonymous report table access must be revoked.');
requireText(grants, 'grant insert (conversation_id, sender_id, recipient_id, body)', 'Message inserts must be limited to application fields.');

// TRUNCATE bypasses RLS; ensure the five moderation-managed tables revoke it
// from the authenticated role while retaining RLS protections.
const truncateMigration = fs.readFileSync('supabase/migrations/20261219154500_revoke_authenticated_truncate_on_content_tables.sql', 'utf8').toLowerCase();
requireText(truncateMigration, 'revoke truncate, references, trigger on table', 'Authenticated destructive privileges must be revoked.');
requireText(truncateMigration, 'from authenticated', 'The TRUNCATE revocation must target authenticated.');
requireText(truncateMigration, 'bool_and(relrowsecurity)', 'The migration must verify RLS remains enabled.');
for (const table of ['community_directory', 'community_events', 'membership_plans', 'reports', 'stories']) {
  requireText(truncateMigration, `public.${table}`, `TRUNCATE revocation must include ${table}.`);
  requireText(truncateMigration, `has_table_privilege('authenticated', 'public.${table}', 'truncate')`, `Migration must verify authenticated TRUNCATE is disabled on ${table}.`);
}
if (/grant\\s+truncate[\\s\\S]*?to\\s+authenticated/i.test(truncateMigration)) {
  errors.push('The security migration must not restore authenticated TRUNCATE privileges.');
}

if (errors.length) {
  console.error(errors.join('\\n'));
  process.exit(1);
}
console.log('Validated participant-bound messaging, block-aware RLS, least-privilege grants, and authenticated TRUNCATE revocations.');
