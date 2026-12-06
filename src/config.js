require("dotenv").config({ quiet: true });

const REQUIRED_ENV = [
  "SUPABASE_URL",
  "SUPABASE_ANON_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
  "SESSION_SECRET",
  "AJIS_SETUP_TOKEN"
];

function loadConfig(env = process.env) {
  const missing = REQUIRED_ENV.filter((key) => !env[key]?.trim());
  if (missing.length) {
    throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
  }

  let supabaseUrl;
  try {
    supabaseUrl = new URL(env.SUPABASE_URL);
  } catch {
    throw new Error("SUPABASE_URL must be a valid absolute URL.");
  }
  if (supabaseUrl.protocol !== "https:" && !["localhost", "127.0.0.1"].includes(supabaseUrl.hostname)) {
    throw new Error("SUPABASE_URL must use HTTPS.");
  }
  if (env.SESSION_SECRET.length < 32) {
    throw new Error("SESSION_SECRET must contain at least 32 characters.");
  }
  if (env.AJIS_SETUP_TOKEN.length < 32) {
    throw new Error("AJIS_SETUP_TOKEN must contain at least 32 characters.");
  }

  const notificationFromEmail = env.AJIS_NOTIFICATION_FROM_EMAIL?.trim() || "";
  if (notificationFromEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(notificationFromEmail)) {
    throw new Error("AJIS_NOTIFICATION_FROM_EMAIL must be a valid email address.");
  }

  return {
    supabaseUrl: supabaseUrl.origin,
    supabaseAnonKey: env.SUPABASE_ANON_KEY,
    supabaseServiceRoleKey: env.SUPABASE_SERVICE_ROLE_KEY,
    sessionSecret: env.SESSION_SECRET,
    setupToken: env.AJIS_SETUP_TOKEN,
    mediaBucket: env.SUPABASE_MEDIA_BUCKET || "ajis-media",
    resendApiKey: env.RESEND_API_KEY || "",
    notificationFromEmail,
    production: env.NODE_ENV === "production"
  };
}

module.exports = { loadConfig, REQUIRED_ENV };
