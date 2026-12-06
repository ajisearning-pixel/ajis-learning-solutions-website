const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const migration = readFileSync(path.join(root, "supabase/migrations/20261201210000_ajis_content_and_enquiries.sql"), "utf8");
const notificationMigration = readFileSync(path.join(root, "supabase/migrations/20261202190000_tuition_notification_outbox.sql"), "utf8");
const migrations = `${migration}\n${notificationMigration}`;
const storageInstructions = readFileSync(path.join(root, "supabase/STORAGE_SETUP.md"), "utf8");
const backend = [
  "server.js",
  "src/supabase-session-store.js",
  "src/supabase-rate-limit-store.js"
].map((file) => readFileSync(path.join(root, file), "utf8")).join("\n");

test("migration defines every database table and RPC used by the backend", () => {
  const tables = new Set([...backend.matchAll(/\.from\("([a-z_]+)"\)/g)].map((match) => match[1]));
  for (const table of tables) {
    assert.match(migrations, new RegExp(`create table if not exists public\\.${table}\\s*\\(`), `${table} table is missing`);
  }

  const functions = new Set([...backend.matchAll(/\.rpc\("([a-z_]+)"/g)].map((match) => match[1]));
  for (const functionName of functions) {
    assert.match(migrations, new RegExp(`create or replace function public\\.${functionName}\\s*\\(`), `${functionName} RPC is missing`);
  }
});

test("migration denies direct client access to private tables despite permissive legacy policies", () => {
  assert.match(migration, /array\['admin_users', 'admin_sessions', 'api_rate_limits', 'tuition_enquiries', 'consultation_enquiries'\]/);
  assert.match(migration, /create policy %I on public\.%I as restrictive for all to anon, authenticated using \(false\) with check \(false\)/);
  assert.match(migration, /revoke all on table[\s\S]+from public, anon, authenticated;/);
  assert.match(migration, /grant select on public\.blog_posts, public\.testimonials, public\.site_content to anon, authenticated;/);
});

test("migrations contain no references to Supabase-managed Storage tables", () => {
  assert.doesNotMatch(migrations, /\bstorage\s*\.\s*objects\b/i);
  assert.doesNotMatch(migrations, /\bstorage\s*\.\s*buckets\b/i);
  assert.match(storageInstructions, /ajis-media/);
  assert.match(storageInstructions, /ajis-private-documents/);
  assert.match(storageInstructions, /do not add `anon` or `authenticated` policies/i);
});

test("tuition submission RPC stores an idempotency key and creates a private email delivery", () => {
  assert.match(notificationMigration, /unique index if not exists tuition_enquiries_submission_key_uidx/);
  assert.match(notificationMigration, /on conflict \(submission_key\) do nothing/i);
  assert.match(notificationMigration, /unique \(application_id, channel\)/i);
  assert.match(notificationMigration, /values \(application_row\.id, 'email'\)/i);
  assert.doesNotMatch(notificationMigration, /values \(application_row\.id, 'email'\), \(application_row\.id, 'whatsapp'\)/i);
  assert.match(notificationMigration, /alter column year_group drop not null/i);
  assert.match(notificationMigration, /alter column registration_date drop not null/i);
  assert.match(notificationMigration, /check \(char_length\(special_needs\) between 1 and 2000\)/i);
  assert.match(notificationMigration, /to anon, authenticated using \(false\) with check \(false\)/i);
});

test("migration contains no table drops or content-row deletion", () => {
  assert.doesNotMatch(migrations, /\bdrop\s+table\b|\btruncate\b/i);
  const deletes = migrations.match(/\bdelete\s+from\s+[^;\n]+/gi) || [];
  assert.ok(deletes.length > 0);
  assert.ok(deletes.every((statement) => /public\.api_rate_limits/i.test(statement)));
});
