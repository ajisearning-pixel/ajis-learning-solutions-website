const { createHmac } = require("node:crypto");

class SupabaseRateLimitStore {
  constructor(client, { windowMs, secret, namespace }) {
    this.client = client;
    this.windowMs = windowMs;
    this.secret = secret;
    this.namespace = namespace;
    this.prefix = `${namespace}:`;
    this.localKeys = false;
  }

  init(options) {
    if (options.windowMs !== this.windowMs) {
      throw new Error("Rate-limit window configuration does not match its store.");
    }
  }

  async increment(key) {
    const { data, error } = await this.client.rpc("ajis_rate_limit_hit", {
      p_key: this.#hash(key),
      p_window_ms: this.windowMs
    });
    if (error) throw new Error("Persistent rate-limit storage is unavailable.");
    const result = Array.isArray(data) ? data[0] : data;
    if (!result) throw new Error("Persistent rate-limit storage returned no result.");
    return {
      totalHits: result.total_hits,
      resetTime: new Date(result.reset_at)
    };
  }

  async decrement(key) {
    const { error } = await this.client.rpc("ajis_rate_limit_decrement", {
      p_key: this.#hash(key)
    });
    if (error) throw new Error("Persistent rate-limit storage is unavailable.");
  }

  async resetKey(key) {
    const { error } = await this.client.rpc("ajis_rate_limit_reset", {
      p_key: this.#hash(key)
    });
    if (error) throw new Error("Persistent rate-limit storage is unavailable.");
  }

  #hash(key) {
    return createHmac("sha256", this.secret)
      .update(`${this.namespace}:${key}`)
      .digest("hex");
  }
}

module.exports = { SupabaseRateLimitStore };
