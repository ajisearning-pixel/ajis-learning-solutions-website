const test = require("node:test");
const assert = require("node:assert/strict");
const { SupabaseSessionStore } = require("../src/supabase-session-store");

function createSessionDatabase() {
  const rows = new Map();
  const client = {
    from(table) {
      assert.equal(table, "admin_sessions");
      const state = { filters: [] };
      const query = {
        select() { return this; },
        eq(field, value) { state.filters.push([field, value]); return this; },
        maybeSingle() {
          const row = rows.get(state.filters.find(([field]) => field === "sid")?.[1]) || null;
          return Promise.resolve({ data: row, error: null });
        },
        upsert(row) {
          rows.set(row.sid, row);
          return Promise.resolve({ error: null });
        },
        update(values) {
          state.values = values;
          return this;
        },
        delete() {
          state.deleting = true;
          return this;
        },
        then(resolve, reject) {
          const sid = state.filters.find(([field]) => field === "sid")?.[1];
          if (state.deleting) rows.delete(sid);
          else if (state.values && rows.has(sid)) rows.set(sid, { ...rows.get(sid), ...state.values });
          return Promise.resolve({ error: null }).then(resolve, reject);
        }
      };
      return query;
    }
  };
  return { client, rows };
}

function callStore(store, method, ...args) {
  return new Promise((resolve, reject) => {
    store[method](...args, (error, value) => error ? reject(error) : resolve(value));
  });
}

test("Supabase session store persists, touches, reads, and destroys sessions", async () => {
  const database = createSessionDatabase();
  const store = new SupabaseSessionStore(database.client);
  const sessionData = {
    adminId: "admin-id",
    cookie: { expires: new Date(Date.now() + 60_000).toISOString() }
  };

  await callStore(store, "set", "session-id", sessionData);
  assert.equal(database.rows.has("session-id"), true);
  assert.deepEqual(await callStore(store, "get", "session-id"), sessionData);

  const updatedExpiry = new Date(Date.now() + 120_000).toISOString();
  await callStore(store, "touch", "session-id", { cookie: { expires: updatedExpiry } });
  assert.equal(database.rows.get("session-id").expires_at, updatedExpiry);

  await callStore(store, "destroy", "session-id");
  assert.equal(database.rows.has("session-id"), false);
});

test("expired sessions are not returned", async () => {
  const database = createSessionDatabase();
  const store = new SupabaseSessionStore(database.client);
  await callStore(store, "set", "expired-session", {
    adminId: "admin-id",
    cookie: { expires: new Date(Date.now() - 1_000).toISOString() }
  });
  assert.equal(await callStore(store, "get", "expired-session"), null);
});
