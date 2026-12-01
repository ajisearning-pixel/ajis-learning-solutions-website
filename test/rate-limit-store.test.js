const test = require("node:test");
const assert = require("node:assert/strict");
const { SupabaseRateLimitStore } = require("../src/supabase-rate-limit-store");

test("persistent rate-limit store hashes client keys and returns the database window", async () => {
  const calls = [];
  const store = new SupabaseRateLimitStore({
    async rpc(name, args) {
      calls.push({ name, args });
      return {
        data: [{ total_hits: 3, reset_at: "2026-12-01T21:00:00.000Z" }],
        error: null
      };
    }
  }, {
    windowMs: 60_000,
    secret: "test-secret",
    namespace: "admin-login"
  });

  const result = await store.increment("203.0.113.8");
  assert.equal(calls[0].name, "ajis_rate_limit_hit");
  assert.match(calls[0].args.p_key, /^[a-f0-9]{64}$/);
  assert.equal(calls[0].args.p_key.includes("203.0.113.8"), false);
  assert.equal(calls[0].args.p_window_ms, 60_000);
  assert.equal(result.totalHits, 3);
  assert.equal(result.resetTime.toISOString(), "2026-12-01T21:00:00.000Z");
});
