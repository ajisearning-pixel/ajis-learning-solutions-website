const test = require("node:test");
const assert = require("node:assert/strict");
const session = require("express-session");
const { randomUUID } = require("node:crypto");
const app = require("../server");
const { NotificationProviderError } = require("../src/tuition-notifications");

const successfulNotificationProviders = {
  async sendEmail() {
    return { providerMessageId: "test-email-message-id" };
  }
};

function validTuitionSubmission(overrides = {}) {
  return {
    programme: "Online Tuition",
    subject: "Maths",
    childFirstName: "Ada",
    childLastName: "Learner",
    gender: "Female",
    yearGroup: "Year 6",
    address: "1 Learning Street",
    childPhone: "07123456789",
    childEmail: "ada@example.com",
    specialNeeds: "Extra time and a quiet learning space",
    guardianName: "Parent",
    guardianPhone: "0123456789",
    guardianEmail: "parent@example.com",
    registrationDate: "2026-12-01",
    acknowledged: true,
    ...overrides
  };
}

class EmptySessionStore extends session.Store {
  get(_sid, callback) {
    callback(null, null);
  }

  set(_sid, _session, callback) {
    callback?.(null);
  }

  destroy(_sid, callback) {
    callback?.(null);
  }
}

class TestSessionStore extends session.Store {
  constructor() {
    super();
    this.sessions = new Map();
  }

  get(sid, callback) {
    callback(null, this.sessions.get(sid) || null);
  }

  set(sid, sessionData, callback) {
    this.sessions.set(sid, sessionData);
    callback?.(null);
  }

  touch(sid, sessionData, callback) {
    this.sessions.set(sid, sessionData);
    callback?.(null);
  }

  destroy(sid, callback) {
    this.sessions.delete(sid);
    callback?.(null);
  }
}

function createTestApp(serviceClient = {
  from() {
    throw new Error("Database access must not occur in these tests.");
  },
  async rpc() {
    return { data: [{ total_hits: 1, reset_at: new Date(Date.now() + 60_000).toISOString() }], error: null };
  },
  storage: {}
}, publicClient = {}, store = new EmptySessionStore(), configOverrides = {}, notificationProviders = successfulNotificationProviders) {
  const config = {
    sessionSecret: "a-test-session-secret-with-at-least-32-characters",
    setupToken: "a-test-one-time-token-with-more-than-32-characters",
    mediaBucket: "ajis-media",
    production: false,
    ...configOverrides
  };
  const clients = { publicClient, serviceClient };
  return app.createApp({ config, clients, sessionStore: store, notificationProviders });
}

function createMemoryDatabase() {
  const tables = new Map();
  const client = {
    async rpc(functionName, parameters = {}) {
      if (functionName === "ajis_rate_limit_hit") {
        return { data: [{ total_hits: 1, reset_at: new Date(Date.now() + 60_000).toISOString() }], error: null };
      }
      if (functionName === "ajis_submit_tuition_application") {
        const applications = tables.get("tuition_enquiries") || [];
        let application = applications.find((row) => row.submission_key === parameters.p_submission_key);
        if (!application) {
          application = {
            id: randomUUID(),
            reference: `TEST-${randomUUID().slice(0, 8)}`,
            status: "new",
            created_at: new Date().toISOString(),
            ...parameters.p_payload,
            submission_key: parameters.p_submission_key
          };
          applications.push(application);
          tables.set("tuition_enquiries", applications);
        }
        const deliveries = tables.get("tuition_notification_deliveries") || [];
        for (const channel of ["email"]) {
          if (!deliveries.some((row) => row.application_id === application.id && row.channel === channel)) {
            deliveries.push({
              id: randomUUID(),
              application_id: application.id,
              channel,
              status: "pending",
              attempts: 0,
              last_error: null
            });
          }
        }
        tables.set("tuition_notification_deliveries", deliveries);
        return { data: application, error: null };
      }
      return { data: null, error: { message: "Unknown test RPC." } };
    },
    from(tableName) {
      if (!tables.has(tableName)) tables.set(tableName, []);
      const state = { tableName, operation: "select", filters: [], values: null, orders: [] };
      const run = (single) => Promise.resolve().then(() => {
        const rows = tables.get(state.tableName);
        if (state.operation === "insert" || state.operation === "upsert") {
          const inputs = Array.isArray(state.values) ? state.values : [state.values];
          const inserted = inputs.map((value) => ({
            id: randomUUID(),
            reference: `TEST-${randomUUID().slice(0, 8)}`,
            status: "new",
            created_at: new Date().toISOString(),
            published: false,
            archived: false,
            is_active: true,
            ...value
          }));
          for (const row of inserted) {
            const conflict = state.operation === "upsert" && state.conflictField
              ? rows.find((existing) => existing[state.conflictField] === row[state.conflictField])
              : null;
            if (conflict) Object.assign(conflict, row);
            else rows.push(row);
          }
          return { data: single ? inserted[0] : inserted, error: null };
        }
        const filtered = rows.filter((row) => state.filters.every(([field, value]) => row[field] === value));
        if (state.operation === "update") {
          filtered.forEach((row) => Object.assign(row, state.values, { updated_at: new Date().toISOString() }));
          return { data: single ? filtered[0] || null : filtered, error: null };
        }
        if (state.operation === "delete") {
          tables.set(state.tableName, rows.filter((row) => !filtered.includes(row)));
          return { data: null, error: null };
        }
        let result = filtered;
        for (const [field, ascending] of state.orders) {
          result = result.slice().sort((a, b) => {
            const left = a[field] ?? "";
            const right = b[field] ?? "";
            return (left < right ? -1 : left > right ? 1 : 0) * (ascending ? 1 : -1);
          });
        }
        if (state.limit !== undefined) result = result.slice(0, state.limit);
        return { data: single ? result[0] || null : result, error: null };
      });
      const builder = {
        select() { return this; },
        eq(field, value) { state.filters.push([field, value]); return this; },
        order(field, options = {}) { state.orders.push([field, options.ascending !== false]); return this; },
        limit(count) { state.limit = count; return this; },
        maybeSingle() { return run(true); },
        single() { return run(true); },
        insert(values) { state.operation = "insert"; state.values = values; return this; },
        update(values) { state.operation = "update"; state.values = values; return this; },
        delete() { state.operation = "delete"; return this; },
        upsert(values, options = {}) { state.operation = "upsert"; state.values = values; state.conflictField = options.onConflict; return this; },
        onConflict(field) { state.conflictField = field; return this; },
        then(resolve, reject) { return run(false).then(resolve, reject); }
      };
      return builder;
    },
    storage: {}
  };
  return { client, tables };
}

test("public page routes serve the existing frontend", async (t) => {
  const server = createTestApp().listen(0);
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const origin = `http://127.0.0.1:${server.address().port}`;

  for (const route of ["/", "/tuition", "/training", "/consultation", "/insights", "/our-services", "/about-ajis", "/about-founder", "/testimonials", "/admin"]) {
    const response = await fetch(`${origin}${route}`);
    assert.equal(response.status, 200, route);
    assert.match(response.headers.get("content-type"), /text\/html/);
  }

  const tuitionScript = await fetch(`${origin}/app.js`);
  assert.equal(tuitionScript.status, 200);
  const tuitionSource = await tuitionScript.text();
  for (const sourceText of [
    "AJIS TUITION SERVICES",
    "CLICK TO REGISTER",
    "https://docs.google.com/forms/d/e/1FAIpQLSfo7YT3ZyhEgLpbCTe6orCuCqQblbXHYLRFlg9VoIKtDKLnPw/viewform?usp=header",
    "Face 2 Face Tuition",
    "Special Needs Tuition",
    "GCSE English/Literature",
    "Special Needs(physical, emotional or medical)",
    "I understand the information above"
  ]) {
    assert.ok(tuitionSource.includes(sourceText), `Tuition form is missing ${sourceText}`);
  }
  const subjectSelect = tuitionSource.match(/<select name="subject" required>([\s\S]*?)<\/select>/)?.[1];
  assert.ok(subjectSelect, "Tuition form is missing the subject selector.");
  assert.deepEqual(
    [...subjectSelect.matchAll(/<option>([^<]+)<\/option>/g)].map(([, option]) => option),
    ["English", "Maths /English", "Grammar School Prep", "GCSE English/Literature", "SATs Prep", "Maths"]
  );
});

test("invalid public submissions are rejected before database access", async (t) => {
  const server = createTestApp().listen(0);
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const origin = `http://127.0.0.1:${server.address().port}`;

  const tuition = await fetch(`${origin}/api/tuition`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ guardianEmail: "not-an-email", status: "accepted", id: "forged" })
  });
  assert.equal(tuition.status, 400);
  assert.match((await tuition.json()).error, /learning program is required/i);

  const consultation = await fetch(`${origin}/api/consultation`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ name: "Client", email: "bad", message: "Hello" })
  });
  assert.equal(consultation.status, 400);
  assert.match((await consultation.json()).error, /valid email/i);
});

test("tuition failure to store does not trigger an email or return a WhatsApp handoff", async (t) => {
  const database = createMemoryDatabase();
  const serviceClient = {
    ...database.client,
    async rpc(functionName, parameters) {
      if (functionName === "ajis_submit_tuition_application") {
        return { data: null, error: { message: "Database unavailable." } };
      }
      return database.client.rpc(functionName, parameters);
    }
  };
  let emailAttempts = 0;
  const server = createTestApp(serviceClient, {}, new EmptySessionStore(), {}, {
    async sendEmail() {
      emailAttempts += 1;
      return { providerMessageId: "should-not-send" };
    }
  }).listen(0);
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const response = await fetch(`http://127.0.0.1:${server.address().port}/api/tuition`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "Idempotency-Key": "f4214e30-72aa-40df-a19d-a5382c9be6e3"
    },
    body: JSON.stringify(validTuitionSubmission())
  });

  assert.equal(response.status, 503);
  assert.equal(emailAttempts, 0);
  assert.equal(database.tables.get("tuition_enquiries")?.length || 0, 0);
  const errorBody = await response.json();
  assert.equal("whatsappHandoff" in errorBody, false);
});

test("admin setup rejects passwords that bcrypt would truncate", async (t) => {
  const database = createMemoryDatabase();
  const server = createTestApp(database.client).listen(0);
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const origin = `http://127.0.0.1:${server.address().port}`;

  const setup = await fetch(`${origin}/api/admin/setup`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      token: "a-test-one-time-token-with-more-than-32-characters",
      password: `${"a".repeat(71)}é`
    })
  });
  assert.equal(setup.status, 400);
  assert.equal(database.tables.get("admin_users")?.length || 0, 0);
});

test("production admin sessions use secure cookies behind the trusted proxy", async (t) => {
  const database = createMemoryDatabase();
  const app = createTestApp(database.client, database.client, new TestSessionStore(), { production: true });
  const server = app.listen(0);
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const origin = `http://127.0.0.1:${server.address().port}`;

  await fetch(`${origin}/api/admin/setup`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      token: "a-test-one-time-token-with-more-than-32-characters",
      password: "a-strong-test-password"
    })
  });
  const login = await fetch(`${origin}/api/admin/login`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-forwarded-proto": "https"
    },
    body: JSON.stringify({ password: "a-strong-test-password" })
  });
  assert.equal(login.status, 200);
  const cookie = login.headers.get("set-cookie");
  assert.match(cookie, /;\s*Secure/i);
  assert.match(cookie, /;\s*HttpOnly/i);
  assert.match(cookie, /;\s*SameSite=Strict/i);
});

test("admin APIs require an authenticated session and private local data is not served", async (t) => {
  const server = createTestApp().listen(0);
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const origin = `http://127.0.0.1:${server.address().port}`;

  const admin = await fetch(`${origin}/api/admin/blog`);
  assert.equal(admin.status, 401);

  const localData = await fetch(`${origin}/data/blog.json`);
  assert.equal(localData.status, 404);
  assert.deepEqual(await localData.json(), { error: "Not found." });

  const headers = await fetch(`${origin}/`);
  assert.equal(headers.headers.get("x-powered-by"), null);
  assert.equal(headers.headers.get("x-content-type-options"), "nosniff");
});

test("public enquiry routes persist allowlisted fields and generate private metadata", async (t) => {
  const database = createMemoryDatabase();
  const server = createTestApp(database.client).listen(0);
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const origin = `http://127.0.0.1:${server.address().port}`;

  const tuitionPayload = {
    ...validTuitionSubmission(),
    reference: "FORGED",
    id: "forged-id",
    status: "closed",
    created_at: "2000-01-01T00:00:00.000Z"
  };
  const tuition = await fetch(`${origin}/api/tuition`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "Idempotency-Key": "7ef7c2d0-26b6-4d06-b153-1d3b5176d6a1"
    },
    body: JSON.stringify(tuitionPayload)
  });
  assert.equal(tuition.status, 201);
  const tuitionResult = await tuition.json();
  assert.equal(tuitionResult.stored, true);
  assert.equal(tuitionResult.submittedAt, database.tables.get("tuition_enquiries")[0].created_at);
  assert.equal(tuitionResult.notifications.email, "accepted");
  assert.equal(tuitionResult.whatsappHandoff.url.startsWith("https://wa.me/447882665968?text="), true);
  const whatsappMessage = new URL(tuitionResult.whatsappHandoff.url).searchParams.get("text");
  for (const answer of [
    "Ada",
    "Learner",
    "Online Tuition",
    "Maths",
    "Year 6",
    "1 Learning Street",
    "07123456789",
    "ada@example.com",
    "Extra time and a quiet learning space",
    "Parent",
    "0123456789",
    "parent@example.com",
    "I understand the information above: Yes"
  ]) {
    assert.ok(whatsappMessage.includes(answer), `WhatsApp handoff is missing ${answer}`);
  }
  assert.equal(database.tables.get("tuition_enquiries").length, 1);
  const storedTuition = database.tables.get("tuition_enquiries")[0];
  assert.notEqual(storedTuition.id, tuitionPayload.id);
  assert.notEqual(storedTuition.reference, tuitionPayload.reference);
  assert.equal(storedTuition.status, "new");
  assert.notEqual(storedTuition.created_at, tuitionPayload.created_at);
  assert.equal("id" in storedTuition, true);
  assert.deepEqual(
    database.tables.get("tuition_notification_deliveries").map(({ channel, status, attempts }) => ({ channel, status, attempts })),
    [{ channel: "email", status: "accepted", attempts: 1 }]
  );

  const consultation = await fetch(`${origin}/api/consultation`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      name: "Client",
      email: "client@example.com",
      message: "Please contact AJIS",
      status: "closed",
      created_at: "2000-01-01T00:00:00.000Z"
    })
  });
  assert.equal(consultation.status, 201);
  const storedConsultation = database.tables.get("consultation_enquiries")[0];
  assert.equal(storedConsultation.status, "new");
  assert.notEqual(storedConsultation.created_at, "2000-01-01T00:00:00.000Z");
});

test("tuition retries reuse the stored application and never resend a notification", async (t) => {
  const database = createMemoryDatabase();
  let emailAttempts = 0;
  const providers = {
    async sendEmail(application) {
      emailAttempts += 1;
      assert.equal(database.tables.get("tuition_enquiries")[0].id, application.id);
      throw new NotificationProviderError("failed", "Email provider is not configured.");
    }
  };
  const server = createTestApp(database.client, database.client, new EmptySessionStore(), {}, providers).listen(0);
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const submissionKey = "2acf1454-d16f-49d4-b2cb-6d3db179c8bf";
  const body = validTuitionSubmission({ registrationDate: "" });
  const submit = () => fetch(`${origin}/api/tuition`, {
    method: "POST",
    headers: { "content-type": "application/json", "Idempotency-Key": submissionKey },
    body: JSON.stringify(body)
  });

  const first = await submit();
  const firstResult = await first.json();
  assert.equal(first.status, 201);
  assert.equal(firstResult.stored, true);
  assert.deepEqual(firstResult.notifications, { email: "failed" });
  assert.match(firstResult.message, /registration is saved/i);
  assert.equal(firstResult.whatsappHandoff.url.startsWith("https://wa.me/447882665968?text="), true);

  const retry = await submit();
  const retryResult = await retry.json();
  assert.equal(retry.status, 201);
  assert.equal(retryResult.reference, firstResult.reference);
  assert.deepEqual(retryResult.notifications, { email: "failed" });
  assert.equal(database.tables.get("tuition_enquiries").length, 1);
  assert.equal(emailAttempts, 1);
});

test("admin setup, session, and content APIs use authenticated Supabase-backed records", async (t) => {
  const database = createMemoryDatabase();
  const store = new TestSessionStore();
  const server = createTestApp(database.client, database.client, store).listen(0);
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const setup = await fetch(`${origin}/api/admin/setup`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      token: "a-test-one-time-token-with-more-than-32-characters",
      password: "a-strong-test-password"
    })
  });
  assert.equal(setup.status, 200);

  const login = await fetch(`${origin}/api/admin/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ password: "a-strong-test-password" })
  });
  assert.equal(login.status, 200);
  const cookie = login.headers.get("set-cookie").split(";")[0];

  const createBlog = await fetch(`${origin}/api/admin/blog`, {
    method: "POST",
    headers: { "content-type": "application/json", cookie },
    body: JSON.stringify({
      title: "AJIS learning update",
      published: true,
      id: "forged-blog-id",
      created_at: "2000-01-01T00:00:00.000Z"
    })
  });
  assert.equal(createBlog.status, 201);
  const createdBlog = await createBlog.json();
  assert.notEqual(createdBlog.id, "forged-blog-id");
  assert.notEqual(createdBlog.createdAt, "2000-01-01T00:00:00.000Z");
  const publicBlog = await fetch(`${origin}/api/blog`);
  assert.equal(publicBlog.status, 200);
  assert.equal((await publicBlog.json())[0].id, createdBlog.id);

  const updateBlog = await fetch(`${origin}/api/admin/blog/${createdBlog.id}`, {
    method: "PUT",
    headers: { "content-type": "application/json", cookie },
    body: JSON.stringify({ published: false, id: "forged-again", updated_at: "2000-01-01" })
  });
  assert.equal(updateBlog.status, 200);
  const updatedBlog = await updateBlog.json();
  assert.equal(updatedBlog.title, "AJIS learning update");
  assert.equal(updatedBlog.published, false);
  assert.deepEqual(await (await fetch(`${origin}/api/blog`)).json(), []);

  const createTestimonial = await fetch(`${origin}/api/admin/testimonials`, {
    method: "POST",
    headers: { "content-type": "application/json", cookie },
    body: JSON.stringify({ name: "AJIS client", review: "Helpful support", published: true })
  });
  assert.equal(createTestimonial.status, 201);
  assert.equal((await (await fetch(`${origin}/api/testimonials`)).json()).length, 1);

  const saveContent = await fetch(`${origin}/api/admin/content`, {
    method: "PUT",
    headers: { "content-type": "application/json", cookie },
    body: JSON.stringify({
      homeIntro: "Updated introduction",
      homeImage: "/assets/images/website-updates/classroom.jpg",
      created_at: "2000-01-01"
    })
  });
  assert.equal(saveContent.status, 200);
  assert.deepEqual(await saveContent.json(), {
    homeIntro: "Updated introduction",
    homeImage: "/assets/images/website-updates/classroom.jpg"
  });
  assert.deepEqual(await (await fetch(`${origin}/api/content`)).json(), {
    homeIntro: "Updated introduction",
    homeImage: "/assets/images/website-updates/classroom.jpg"
  });

  const savedTuition = await fetch(`${origin}/api/tuition`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "Idempotency-Key": "09ec99b9-430f-46a2-bc95-50a6b0c1e682"
    },
    body: JSON.stringify(validTuitionSubmission())
  });
  assert.equal(savedTuition.status, 201);
  const savedConsultation = await fetch(`${origin}/api/consultation`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      name: "Client",
      email: "client@example.com",
      message: "Please contact AJIS"
    })
  });
  assert.equal(savedConsultation.status, 201);

  const privateSubmissions = await fetch(`${origin}/api/admin/submissions`, { headers: { cookie } });
  assert.equal(privateSubmissions.status, 200);
  assert.equal((await privateSubmissions.json()).length, 2);

  database.tables.get("admin_users")[0].is_active = false;
  const disabledAccount = await fetch(`${origin}/api/admin/blog`, { headers: { cookie } });
  assert.equal(disabledAccount.status, 401);
  database.tables.get("admin_users")[0].is_active = true;
  const revokedSession = await fetch(`${origin}/api/admin/blog`, { headers: { cookie } });
  assert.equal(revokedSession.status, 401);

  await fetch(`${origin}/api/admin/logout`, { method: "POST", headers: { cookie } });
  const afterLogout = await fetch(`${origin}/api/admin/blog`, { headers: { cookie } });
  assert.equal(afterLogout.status, 401);
});
