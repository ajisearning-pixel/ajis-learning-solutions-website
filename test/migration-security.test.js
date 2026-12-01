const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const migration = readFileSync(path.join(root, "supabase/migrations/20261201210000_ajis_content_and_enquiries.sql"), "utf8");
const storageInstructions = readFileSync(path.join(root, "supabase/STORAGE_SETUP.md"), "utf8");
const backend = [
  "server.js",
  "src/supabase-session-store.js",
  "src/supabase-rate-limit-store.js"
].map((file) => readFileSync(path.join(root, file), "utf8")).join("\n");

test("migration defines every database table and RPC used by the backend", () => {
  const tables = new Set([...backend.matchAll(/\.from\("([a-z_]+)"\)/g)].map((match) => match[1]));
  for (const table of tables) {
    assert.match(migration, new RegExp(`create table if not exists public\\.${table}\\s*\\(`), `${table} table is missing`);
  }

  const functions = new Set([...backend.matchAll(/\.rpc\("([a-z_]+)"/g)].map((match) => match[1]));
  for (const functionName of functions) {
    assert.match(migration, new RegExp(`create or replace function public\\.${functionName}\\s*\\(`), `${functionName} RPC is missing`);
  }

});

test("migration denies direct client access to private tables despite permissive legacy policies", () => {
  assert.match(migration, /array\['admin_users', 'admin_sessions', 'api_rate_limits', 'tuition_enquiries', 'consultation_enquiries'\]/);
  assert.match(migration, /create policy %I on public\.%I as restrictive for all to anon, authenticated using \(false\) with check \(false\)/);
  assert.match(migration, /revoke all on table[\s\S]+from public, anon, authenticated;/);
  assert.match(migration, /grant select on public\.blog_posts, public\.testimonials, public\.site_content to anon, authenticated;/);
});

test("main migration contains no references to Supabase-managed Storage tables", () => {
  assert.doesNotMatch(migration, /\bstorage\s*\.\s*objects\b/i);
  assert.doesNotMatch(migration, /\bstorage\s*\.\s*buckets\b/i);
  assert.match(storageInstructions, /ajis-media/);
  assert.match(storageInstructions, /ajis-private-documents/);
  assert.match(storageInstructions, /do not add `anon` or `authenticated` policies/i);
});

test("migration contains no table drops or content-row deletion", () => {
  assert.doesNotMatch(migration, /\bdrop\s+table\b|\btruncate\b/i);
  const deletes = migration.match(/\bdelete\s+from\s+[^;\n]+/gi) || [];
  assert.ok(deletes.length > 0);
  assert.ok(deletes.every((statement) => /public\.api_rate_limits/i.test(statement)));
});
