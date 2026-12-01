const session = require("express-session");

class SupabaseSessionStore extends session.Store {
  constructor(client, { ttlMs = 8 * 60 * 60 * 1000 } = {}) {
    super();
    this.client = client;
    this.ttlMs = ttlMs;
  }

  get(sid, callback) {
    this.client
      .from("admin_sessions")
      .select("session_data, expires_at")
      .eq("sid", sid)
      .maybeSingle()
      .then(async ({ data, error }) => {
        if (error) return callback(error);
        if (!data) return callback(null, null);
        if (Date.parse(data.expires_at) <= Date.now()) {
          await this.destroy(sid, (destroyError) => {
            if (destroyError) return callback(destroyError);
            callback(null, null);
          });
          return;
        }
        callback(null, data.session_data);
      })
      .catch(callback);
  }

  set(sid, sessionData, callback = () => {}) {
    const expiresAt = this.#expiry(sessionData);
    this.client
      .from("admin_sessions")
      .upsert({ sid, session_data: sessionData, expires_at: expiresAt }, { onConflict: "sid" })
      .then(({ error }) => callback(error || null))
      .catch(callback);
  }

  touch(sid, sessionData, callback = () => {}) {
    this.client
      .from("admin_sessions")
      .update({ expires_at: this.#expiry(sessionData) })
      .eq("sid", sid)
      .then(({ error }) => callback(error || null))
      .catch(callback);
  }

  destroy(sid, callback = () => {}) {
    this.client
      .from("admin_sessions")
      .delete()
      .eq("sid", sid)
      .then(({ error }) => callback(error || null))
      .catch(callback);
  }

  #expiry(sessionData) {
    const cookieExpiry = sessionData?.cookie?.expires;
    const timestamp = cookieExpiry ? Date.parse(cookieExpiry) : NaN;
    return new Date(Number.isFinite(timestamp) ? timestamp : Date.now() + this.ttlMs).toISOString();
  }
}

module.exports = { SupabaseSessionStore };
