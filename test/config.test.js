const test = require("node:test");
const assert = require("node:assert/strict");
const { loadConfig } = require("../src/config");

const validEnvironment = {
  SUPABASE_URL: "https://example.supabase.co",
  SUPABASE_ANON_KEY: "test-publishable-key",
  SUPABASE_SERVICE_ROLE_KEY: "test-service-role-key",
  SESSION_SECRET: "a-test-session-secret-with-at-least-32-characters",
  AJIS_SETUP_TOKEN: "a-test-one-time-token-with-more-than-32-characters"
};

test("email configuration remains optional for local and test environments", () => {
  const config = loadConfig(validEnvironment);
  assert.equal(config.resendApiKey, "");
  assert.equal(config.notificationFromEmail, "");
});

test("notification configuration validates the email sender", () => {
  assert.throws(() => loadConfig({
    ...validEnvironment,
    AJIS_NOTIFICATION_FROM_EMAIL: "invalid sender"
  }), /AJIS_NOTIFICATION_FROM_EMAIL/);
  const config = loadConfig({
    ...validEnvironment,
    RESEND_API_KEY: "test-key",
    AJIS_NOTIFICATION_FROM_EMAIL: "notifications@example.com"
  });
  assert.equal(config.resendApiKey, "test-key");
  assert.equal(config.notificationFromEmail, "notifications@example.com");
});
